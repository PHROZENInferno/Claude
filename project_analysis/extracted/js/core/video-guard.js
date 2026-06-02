/**
 * core/video-guard.js
 * -----------------------------------------------------------------------------
 * Small DOM-video helper for mobile browsers and cinematic overlays.
 * It keeps videos inline, prevents permanent freezes on stalled media, and
 * supplies a muted autoplay retry when the browser blocks audio playback.
 */
(function attachVideoGuard(global) {
  "use strict";

  function now() {
    return (global.performance && typeof global.performance.now === "function")
      ? global.performance.now()
      : Date.now();
  }

  function toMs(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  }

  function configure(video, options = {}) {
    if (!video) return null;
    const muted = options.muted === true;
    video.setAttribute("playsinline", "true");
    video.setAttribute("webkit-playsinline", "true");
    video.setAttribute("preload", options.preload || "auto");
    video.setAttribute("x-webkit-airplay", "deny");
    video.setAttribute("disablepictureinpicture", "true");
    video.playsInline = true;
    video.preload = options.preload || "auto";
    video.autoplay = options.autoplay === true;
    video.muted = muted;
    video.defaultMuted = muted;
    video.controls = options.controls === true;
    try { video.disablePictureInPicture = true; } catch (_) {}
    if (options.crossOrigin) video.crossOrigin = options.crossOrigin;
    if (options.src) video.src = options.src;
    return video;
  }

  function cleanupVideo(video) {
    if (!video) return;
    try {
      video.pause?.();
      video.removeAttribute("src");
      video.load?.();
    } catch (_) {}
  }

  function watch(video, options = {}) {
    if (!video) return () => {};

    const onFinish = typeof options.onFinish === "function" ? options.onFinish : () => {};
    const minMs = toMs(options.minMs, 1200);
    const fallbackMaxMs = toMs(options.maxMs, 30000);
    const stallMs = toMs(options.stallMs, 2200);
    const durationPadMs = toMs(options.durationPadMs, 900);
    let startedAt = now();
    let lastProgressAt = startedAt;
    let lastTime = Number(video.currentTime || 0);
    let done = false;
    let maxTimer = 0;
    let stallTimer = 0;

    const finish = (reason) => {
      if (done) return;
      done = true;
      clearTimeout(maxTimer);
      clearInterval(stallTimer);
      video.removeEventListener("loadedmetadata", onMetadata);
      video.removeEventListener("durationchange", onMetadata);
      video.removeEventListener("timeupdate", markProgress);
      video.removeEventListener("progress", markProgress);
      video.removeEventListener("canplay", markProgress);
      video.removeEventListener("canplaythrough", markProgress);
      video.removeEventListener("playing", markProgress);
      video.removeEventListener("seeked", markProgress);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
      video.removeEventListener("abort", onError);
      video.removeEventListener("emptied", onError);
      onFinish(reason || "finish");
    };

    const armMax = (durationMs) => {
      clearTimeout(maxTimer);
      const safeDuration = Math.max(minMs, toMs(durationMs, fallbackMaxMs));
      maxTimer = setTimeout(() => finish("timeout"), safeDuration + durationPadMs);
    };

    function markProgress(event) {
      const t = Number(video.currentTime || 0);
      const eventType = typeof event === "string" ? event : String(event?.type || "");

      // Release-hardening 1.3.10:
      // readyState>=2 only means the browser has buffered data. It does NOT prove
      // that playback advances. The old guard refreshed lastProgressAt on every
      // stall interval while readyState stayed high, so a frozen MP4 could keep a
      // gameplay-freezing cinematic open until the long watchdog fired.
      if (t > lastTime + 0.035 || video.ended || eventType === "playing" || eventType === "seeked") {
        lastProgressAt = now();
      }
      lastTime = Math.max(lastTime, t);
    }

    function onMetadata() {
      const durationMs = Number(video.duration) * 1000;
      if (Number.isFinite(durationMs) && durationMs > 0) {
        armMax(durationMs);
      }
    }

    function onEnded() { finish("ended"); }
    function onError() { finish("error"); }

    video.addEventListener("loadedmetadata", onMetadata);
    video.addEventListener("durationchange", onMetadata);
    video.addEventListener("timeupdate", markProgress);
    video.addEventListener("progress", markProgress);
    video.addEventListener("canplay", markProgress);
    video.addEventListener("canplaythrough", markProgress);
    video.addEventListener("playing", markProgress);
    video.addEventListener("seeked", markProgress);
    video.addEventListener("ended", onEnded, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.addEventListener("abort", onError, { once: true });
    video.addEventListener("emptied", onError, { once: true });

    armMax(fallbackMaxMs);
    stallTimer = setInterval(() => {
      if (done || video.ended) return;
      const current = now();
      const t = Number(video.currentTime || 0);
      const duration = Number(video.duration || 0);
      const nearEnd = Number.isFinite(duration) && duration > 0 && t >= duration - 0.20;

      // A cinematic overlay must never keep gameplay frozen permanently, but it
      // also must not abort a level-transition video while the browser is still
      // starting/buffering it. The minMs guard is intentionally honored for
      // both paused and stalled states; otherwise level2.mp4/level3.mp4 can be
      // skipped after ~1.4s on mobile/low-power browsers before playback starts.
      if (current - startedAt < minMs) {
        markProgress("poll");
        return;
      }

      if (video.paused && !nearEnd && current - startedAt > Math.max(minMs, stallMs)) {
        finish("paused");
        return;
      }

      markProgress("poll");
      if (current - lastProgressAt > Math.max(stallMs, minMs)) finish("stalled");
    }, 500);

    return () => finish("cancelled");
  }

  async function play(video, options = {}) {
    if (!video || typeof video.play !== "function") return false;
    try {
      await video.play();
      return true;
    } catch (err) {
      if (options.mutedRetry === false) throw err;
      try {
        video.muted = true;
        video.defaultMuted = true;
        await video.play();
        return true;
      } catch (retryErr) {
        if (options.reject === true) throw retryErr;
        return false;
      }
    }
  }

  global.BCBSDCVideoGuard = Object.freeze({ configure, watch, play, cleanupVideo });
})(window);
