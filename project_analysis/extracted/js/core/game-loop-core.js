// core/game-loop-core.js
// Zentraler Game-Loop-Controller: Timing, Renderprofil, RAF-Lifecycle und Frame-Budgets.
(function (global) {
  "use strict";

  const state = {
    started: false,
    running: false,
    disposed: false,
    pausedByVisibility: false,
    pauseReason: "",
    lastTs: 0,
    frame: 0,
    fps: 60,
    smoothedDt: 1 / 60,
    raf: 0,
    loopFn: null
  };

  function beginFrame(app, ts) {
    state.frame += 1;
    const dt = state.lastTs ? Math.min(0.1, Math.max(0, (ts - state.lastTs) / 1000)) : 1 / 60;
    state.lastTs = ts;
    state.smoothedDt = state.smoothedDt * 0.92 + dt * 0.08;
    state.fps = state.smoothedDt > 0 ? Math.round(1 / state.smoothedDt) : 60;

    if (app) {
      app.frameId = state.frame;
      app.gameLoop = app.gameLoop || {};
      app.gameLoop.frame = state.frame;
      app.gameLoop.fps = state.fps;
      app.gameLoop.dt = dt;
      app.gameLoop.running = state.running;
      app.gameLoop.pauseReason = state.pauseReason;
      if (global.BCBSDCGameCore) {
        // 1.3.93: GameCore owns subsystem beginFrame hooks. Do not also
        // call Quality/VFX here, otherwise those systems run twice per RAF.
        global.BCBSDCGameCore.beginFrame(app, ts, dt, state.fps);
      } else {
        if (global.BCBSDCQualityProfile) global.BCBSDCQualityProfile.beginFrame?.(app) || global.BCBSDCQualityProfile.apply?.(app, { reason: 'legacy-beginFrame' });
        else if (global.BCBSDCRenderProfiles) global.BCBSDCRenderProfiles.apply(app);
        if (global.BCBSDCVFX) global.BCBSDCVFX.beginFrame(app);
      }
    }
    return dt;
  }

  function cancelScheduled() {
    if (!state.raf) return;
    try { global.cancelAnimationFrame?.(state.raf); } catch (_) {}
    state.raf = 0;
  }

  function schedule() {
    if (!state.running || state.disposed || typeof state.loopFn !== "function") return false;
    if (state.raf) return true;
    state.raf = global.requestAnimationFrame(state.loopFn);
    return true;
  }

  function start(loopFn) {
    if (typeof loopFn === "function") state.loopFn = loopFn;
    if (typeof state.loopFn !== "function") return false;
    state.disposed = false;
    state.started = true;
    state.running = true;
    state.pauseReason = "";
    state.lastTs = 0;
    schedule();
    return true;
  }

  function stop(reason = "manual") {
    state.running = false;
    state.pauseReason = String(reason || "manual");
    state.lastTs = 0;
    cancelScheduled();
    return true;
  }

  function pause(reason = "pause") {
    return stop(reason);
  }

  function resume(reason = "resume") {
    if (!state.started || state.disposed || typeof state.loopFn !== "function") return false;
    state.running = true;
    state.pauseReason = "";
    state.lastTs = 0;
    schedule();
    return true;
  }

  function dispose() {
    stop("dispose");
    state.started = false;
    state.disposed = true;
    state.loopFn = null;
    return true;
  }

  function tick(ts, hooks) {
    state.raf = 0;
    if (!state.running || state.disposed) return;

    try {
      const app = hooks.getApp();
      const renderer = hooks.getRenderer();
      const dt = beginFrame(app, ts || performance.now());

      if (app && global.BCBSDCGameCore) global.BCBSDCGameCore.runHook(app, "preLegacyUpdate", dt);
      hooks.update(ts);
      if (app && global.BCBSDCGameCore) global.BCBSDCGameCore.update(app, dt);

      if (renderer && typeof renderer.render === "function" && app) {
        if (global.BCBSDCGameCore) global.BCBSDCGameCore.render(app, renderer, ts);
        else renderer.render(app, ts);
      }
    } finally {
      schedule();
    }
  }

  function reset() {
    state.lastTs = 0;
    state.frame = 0;
    state.smoothedDt = 1 / 60;
    state.fps = 60;
    const app = global.BCBSDCGameRuntime?.app || global.app || global.BCBSDCAppState || null;
    if (app && global.BCBSDCGameCore) global.BCBSDCGameCore.reset(app);
  }

  function handleVisibilityChange() {
    if (!global.document) return;
    if (global.document.visibilityState === "hidden") {
      if (state.running) {
        state.pausedByVisibility = true;
        pause("document-hidden");
      }
      return;
    }
    if (state.pausedByVisibility) {
      state.pausedByVisibility = false;
      resume("document-visible");
    }
  }

  if (global.document?.addEventListener) {
    global.document.addEventListener("visibilitychange", handleVisibilityChange, { passive: true });
    global.addEventListener?.("pagehide", function () {
      if (state.running) {
        state.pausedByVisibility = true;
        pause("pagehide");
      }
    }, { passive: true });
    global.addEventListener?.("pageshow", function () {
      if (state.pausedByVisibility) {
        state.pausedByVisibility = false;
        resume("pageshow");
      }
    }, { passive: true });
  }

  global.BCBSDCGameLoopCore = { state, beginFrame, tick, reset, start, stop, pause, resume, dispose };
})(window);
