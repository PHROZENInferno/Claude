/**
 * ui/attract-video-overlay.js
 * -----------------------------------------------------------------------------
 * DOM video overlay for the 1.9.8:12 idle/attract mode. The highscore sweep is
 * not drawn here; it remains a live canvas overlay so scores stay current.
 */
(function installBCBSDCAttractVideoOverlay(global) {
  "use strict";

  let shell = null;
  let video = null;
  let label = null;
  let hint = null;
  let cleanupWatch = null;
  let pendingResolve = null;
  let activeToken = 0;

  function t(key, fallback) {
    return String(global.BCBSDCLanguage?.t?.(key, fallback) || fallback || key || "");
  }

  function withVersion(src) {
    const value = String(src || "").trim();
    if (!value || /^(?:https?:)?\/\//i.test(value) || /^data:/i.test(value)) return value;
    const version = encodeURIComponent(global.BCBSDC_CODE_CACHE_VERSION || global.BCBSDC_CLIENT_VERSION || "BCBSDC2");
    return value + (value.indexOf("?") >= 0 ? "&" : "?") + "v=" + version;
  }

  function ensure() {
    if (shell && video) return { shell, video, label, hint };
    shell = document.createElement("div");
    shell.id = "bcbsdc-attract-video-overlay";
    shell.setAttribute("data-bc-attract-overlay", "1");
    shell.style.cssText = [
      "position:fixed",
      "inset:0",
      // 1.9.8 hotfix-r26: use central z-index scale (200) instead of MAX_INT.
      // The previous 2147481000 covered every DOM layer including focused
      // text inputs, freezing the on-screen keyboard on iOS when Attract
      // mode triggered during profile creation.
      "z-index:var(--bc-z-attract-overlay, 200)",
      "display:none",
      "align-items:center",
      "justify-content:center",
      "background:#020405",
      "opacity:0",
      "transition:opacity 260ms ease",
      "pointer-events:auto",
      "touch-action:none",
      "overflow:hidden"
    ].join(";");

    video = document.createElement("video");
    video.setAttribute("data-bc-attract-video", "1");
    video.style.cssText = [
      "position:absolute",
      "inset:0",
      "width:100%",
      "height:100%",
      "object-fit:cover",
      "background:#000"
    ].join(";");

    label = document.createElement("div");
    label.setAttribute("data-bc-attract-label", "1");
    label.style.cssText = [
      "position:absolute",
      "left:50%",
      "top:5.6vh",
      "transform:translateX(-50%)",
      "max-width:min(86vw,780px)",
      "padding:10px 18px",
      "border:1px solid rgba(255,214,100,.45)",
      "border-radius:999px",
      "background:rgba(3,9,12,.54)",
      "box-shadow:0 0 28px rgba(255,120,22,.18)",
      "color:#ffe8a8",
      "font:900 clamp(13px,2vw,22px) Arial, sans-serif",
      "letter-spacing:.08em",
      "text-align:center",
      "text-transform:uppercase",
      "text-shadow:0 2px 10px rgba(0,0,0,.85)",
      "pointer-events:none"
    ].join(";");

    hint = document.createElement("div");
    hint.setAttribute("data-bc-attract-hint", "1");
    hint.style.cssText = [
      "position:absolute",
      "left:50%",
      "bottom:max(18px,4.5vh)",
      "transform:translateX(-50%)",
      "max-width:min(90vw,720px)",
      "padding:8px 14px",
      "border-radius:999px",
      "background:rgba(0,0,0,.46)",
      "color:rgba(232,252,255,.88)",
      "font:800 clamp(11px,1.55vw,15px) Arial, sans-serif",
      "letter-spacing:.05em",
      "text-align:center",
      "text-shadow:0 2px 8px #000",
      "pointer-events:none"
    ].join(";");
    hint.textContent = t("attract.skipHint", "Beliebige Eingabe beendet die Vorschau");

    const consume = (event) => {
      try { event.preventDefault?.(); event.stopPropagation?.(); } catch (_) {}
      global.BCBSDCAttractMode?.abort?.("video-overlay-input");
      return false;
    };
    ["pointerdown", "mousedown", "touchstart", "wheel", "click"].forEach((type) => {
      shell.addEventListener(type, consume, { passive: false, capture: true });
    });

    shell.appendChild(video);
    shell.appendChild(label);
    shell.appendChild(hint);
    document.body.appendChild(shell);
    return { shell, video, label, hint };
  }

  function finish(reason) {
    if (!pendingResolve) return;
    const resolve = pendingResolve;
    pendingResolve = null;
    if (cleanupWatch) {
      const stop = cleanupWatch;
      cleanupWatch = null;
      try { stop(); } catch (_) {}
    }
    resolve({ reason: reason || "finish" });
  }

  function hide() {
    if (!shell || !video) return;
    activeToken += 1;
    finish("cancelled");
    try { video.pause?.(); } catch (_) {}
    global.BCBSDCVideoGuard?.cleanupVideo?.(video);
    shell.style.opacity = "0";
    window.setTimeout(() => {
      if (shell && !pendingResolve) shell.style.display = "none";
    }, 280);
  }

  function play(src, options = {}) {
    const nodes = ensure();
    const safeSrc = String(src || "").trim();
    if (!safeSrc) return Promise.resolve({ reason: "missing-src" });
    activeToken += 1;
    const token = activeToken;
    finish("replaced");
    nodes.shell.style.display = "flex";
    nodes.shell.style.opacity = "0";
    nodes.label.textContent = String(options.title || "").trim();
    nodes.label.style.display = nodes.label.textContent ? "block" : "none";
    nodes.hint.textContent = t("attract.skipHint", "Beliebige Eingabe beendet die Vorschau");

    const wantsFullPlayback = options.playFull === true;
    const configuredMaxMs = Number(options.maxMs || 0);
    const configuredFallbackMs = Number(options.fallbackMaxMs || 0);
    // For Attract Mode MP4s the desired behaviour is natural end. maxMs is
    // therefore only a long watchdog fallback until loadedmetadata provides
    // the real video duration to BCBSDCVideoGuard.
    const maxMs = wantsFullPlayback
      ? Math.max(60000, configuredFallbackMs || configuredMaxMs || 1800000)
      : Math.max(1200, configuredMaxMs || 30000);
    const muted = options.muted !== false && !global.BCBSDC_AUDIO_UNLOCKED;
    global.BCBSDCVideoGuard?.configure?.(nodes.video, {
      src: withVersion(safeSrc),
      autoplay: true,
      muted,
      preload: options.preload || "auto",
      controls: false
    });
    nodes.video.loop = false;
    nodes.video.style.objectFit = options.objectFit || "cover";

    return new Promise((resolve) => {
      pendingResolve = resolve;
      cleanupWatch = global.BCBSDCVideoGuard?.watch?.(nodes.video, {
        minMs: 900,
        maxMs,
        stallMs: 2400,
        durationPadMs: 650,
        onFinish: (reason) => {
          if (token !== activeToken) return;
          finish(reason || "video-finished");
        }
      }) || (() => finish("no-watch"));

      window.requestAnimationFrame?.(() => {
        if (token !== activeToken) return;
        nodes.shell.style.opacity = "1";
      });
      global.BCBSDCVideoGuard?.play?.(nodes.video, { mutedRetry: true }).then((ok) => {
        if (token !== activeToken) return;
        if (!ok) finish("play-blocked");
      }).catch(() => {
        if (token !== activeToken) return;
        finish("play-error");
      });
    });
  }

  function isVisible() {
    return !!(shell && shell.style.display !== "none");
  }

  global.BCBSDCAttractVideoOverlay = Object.freeze({ play, hide, isVisible, ensure });
})(window);
