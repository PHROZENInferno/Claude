// core/app-start-gate.js
// 1.4.2: single app-start gesture gate for fullscreen-like shell + WebAudio.
(function installBCBSDCAppStartGate(global) {
  "use strict";

  const state = {
    installed: false,
    primed: false,
    lastGestureAt: 0,
    lastReason: "",
    lastAudioOk: false,
    lastFullscreenOk: false,
    lastError: ""
  };

  function nowMs() { return global.performance?.now?.() || Date.now(); }

  function writeStatus(app, payload = {}) {
    if (!app) return;
    app.runtimeStatus ||= {};
    app.runtimeStatus.appStartGate = {
      primed: !!state.primed,
      lastGestureAt: state.lastGestureAt,
      lastReason: state.lastReason,
      audioOk: !!state.lastAudioOk,
      fullscreenOk: !!state.lastFullscreenOk,
      fullscreenLike: !!global.BCBSDCMobileFullscreen?.isFullscreenLike?.(),
      trust: payload?.trusted !== false ? "trusted-user-gesture" : "untrusted-event",
      error: state.lastError || ""
    };
  }

  async function prime(payload = {}) {
    const app = payload.app || global.BCBSDC_APP || null;
    const renderer = payload.renderer || global.BCBSDC_RENDERER || null;
    const event = payload.event || null;
    state.lastGestureAt = nowMs();
    state.lastReason = String(payload.reason || "system.userGesture");
    state.lastError = "";

    try {
      if (global.BCBSDCMobileFullscreen?.primeFromGesture) {
        state.lastFullscreenOk = global.BCBSDCMobileFullscreen.primeFromGesture(event, app, renderer) === true;
      }
      if (global.BCBSDCMobileFullscreen?.requestFromGesture) {
        const ok = await global.BCBSDCMobileFullscreen.requestFromGesture(app, renderer, { event, reason: state.lastReason });
        state.lastFullscreenOk = state.lastFullscreenOk || ok === true;
      }
    } catch (err) {
      state.lastError = String(err?.message || err || "fullscreen gate failed");
    }

    try {
      const audio = global.BCBSDCAudio;
      if (audio?.markAudioUserGesture) audio.markAudioUserGesture(event, state.lastReason);
      if (audio?.unlockFromUserGesture) {
        state.lastAudioOk = await audio.unlockFromUserGesture({ requireGesture: true, event, reason: state.lastReason }) === true;
      }
    } catch (err) {
      state.lastAudioOk = false;
      state.lastError = state.lastError || String(err?.message || err || "audio gate failed");
    }

    state.primed = state.lastAudioOk || state.lastFullscreenOk || state.primed;
    writeStatus(app, payload);
    return state.primed;
  }

  function install() {
    if (state.installed) return state;
    state.installed = true;
    if (global.BCBEventBus?.on) {
      global.BCBEventBus.on("system.userGesture", (payload) => {
        prime(payload).catch((err) => {
          state.lastError = String(err?.message || err || "app start gate failed");
          writeStatus(payload?.app || null, payload);
          return false;
        });
        return true;
      });
    }
    return state;
  }

  global.BCBSDCAppStartGate = Object.freeze({ state, install, prime, getState: () => ({ ...state }) });
  install();
})(window);
