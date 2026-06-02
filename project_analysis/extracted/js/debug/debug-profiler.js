(function installBCBSDCProfiler(global) {
  "use strict";

  var active = false;
  var frames = [];
  var startedAt = 0;
  var lastTs = 0;
  var label = "";
  var stopAt = 0;
  var rafId = 0;
  var lastResult = null;

  function percentile(values, p) {
    if (!values.length) return 0;
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return sorted[idx];
  }

  function orientationName() {
    if (global.screen && global.screen.orientation && global.screen.orientation.type) {
      return global.screen.orientation.type;
    }
    return global.innerWidth >= global.innerHeight ? "landscape" : "portrait";
  }

  function canvasInfo() {
    var canvas = global.document && global.document.getElementById("gameCanvas");
    if (!canvas) return { width: 0, height: 0, clientWidth: 0, clientHeight: 0 };
    return {
      width: canvas.width || 0,
      height: canvas.height || 0,
      clientWidth: canvas.clientWidth || 0,
      clientHeight: canvas.clientHeight || 0
    };
  }

  function summarize(now) {
    var durationMs = Math.max(0, now - startedAt);
    var validFrames = frames.filter(function (ms) { return ms > 0 && isFinite(ms); });
    var fpsValues = validFrames.map(function (ms) { return 1000 / ms; });
    var sumFps = fpsValues.reduce(function (sum, value) { return sum + value; }, 0);
    var avgFps = fpsValues.length ? sumFps / fpsValues.length : 0;
    var minFps = fpsValues.length ? Math.min.apply(Math, fpsValues) : 0;
    var maxFrameMs = validFrames.length ? Math.max.apply(Math, validFrames) : 0;
    var over33 = validFrames.filter(function (ms) { return ms > 33.34; }).length;
    var over50 = validFrames.filter(function (ms) { return ms > 50; }).length;

    return {
      label: label,
      build: global.BCBSDC_CLIENT_VERSION || (global.CONFIG && global.CONFIG.CLIENT_VERSION) || "unknown",
      version: global.BCBSDC_VERSION || (global.CONFIG && global.CONFIG.VERSION) || "unknown",
      startedAtIso: new Date(startedAt || Date.now()).toISOString(),
      stoppedAtIso: new Date(now || Date.now()).toISOString(),
      durationMs: Math.round(durationMs),
      frames: validFrames.length,
      avgFps: Math.round(avgFps * 100) / 100,
      minFps: Math.round(minFps * 100) / 100,
      p95FrameMs: Math.round(percentile(validFrames, 95) * 100) / 100,
      maxFrameMs: Math.round(maxFrameMs * 100) / 100,
      longFramesOver33ms: over33,
      longFramesOver50ms: over50,
      canvas: canvasInfo(),
      viewport: { width: global.innerWidth || 0, height: global.innerHeight || 0 },
      devicePixelRatio: global.devicePixelRatio || 1,
      orientation: orientationName(),
      userAgent: global.navigator ? global.navigator.userAgent : "unknown"
    };
  }

  function tick(ts) {
    if (!active) return;
    if (lastTs > 0) frames.push(ts - lastTs);
    lastTs = ts;

    if (stopAt && performance.now() >= stopAt) {
      stop();
      return;
    }

    rafId = global.requestAnimationFrame(tick);
  }

  function start(options) {
    options = options || {};
    active = true;
    frames = [];
    startedAt = performance.now();
    lastTs = 0;
    label = String(options.label || "bcbsdc-profile");
    stopAt = options.durationMs ? startedAt + Math.max(1000, Number(options.durationMs) || 0) : 0;

    if (rafId) global.cancelAnimationFrame(rafId);
    rafId = global.requestAnimationFrame(tick);

    window.BCBSDCConsole.info("[BCBSDCProfiler] started", { label: label, durationMs: options.durationMs || 0 });
    return { ok: true, label: label, startedAt: startedAt };
  }

  function stop() {
    if (!active && lastResult) return lastResult;
    active = false;
    if (rafId) global.cancelAnimationFrame(rafId);
    rafId = 0;
    lastResult = summarize(performance.now());
    window.BCBSDCConsole.info("[BCBSDCProfiler] result", lastResult);
    return lastResult;
  }

  function copyLastResult() {
    var result = lastResult || stop();
    var text = JSON.stringify(result, null, 2);
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text).then(function () {
        window.BCBSDCConsole.info("[BCBSDCProfiler] copied result to clipboard");
        return result;
      });
    }
    window.BCBSDCConsole.info("[BCBSDCProfiler] clipboard unavailable; copy manually:", text);
    return result;
  }

  global.BCBSDCProfiler = {
    start: start,
    stop: stop,
    copyLastResult: copyLastResult,
    get active() { return active; },
    get lastResult() { return lastResult; }
  };
})(window);
