// input/input-actions.js
// 1.3.93: EventBus-backed input action layer. Input emits semantic actions;
// audio, fullscreen and other subsystems subscribe without direct hotpath calls.
(function (global) {
  "use strict";

  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before input-actions.js");

  const bus = global.BCBEventBus;

  function nowMs() {
    return global.performance?.now?.() || Date.now();
  }

  function emit(type, payload = {}) {
    const eventPayload = Object.assign({
      app: core.app || null,
      renderer: core.renderer || null,
      time: nowMs(),
      source: "input"
    }, payload || {});
    if (bus?.emit) return bus.emit(type, eventPayload);
    return [];
  }

  async function emitAsync(type, payload = {}) {
    const eventPayload = Object.assign({
      app: core.app || null,
      renderer: core.renderer || null,
      time: nowMs(),
      source: "input"
    }, payload || {});
    if (bus?.emitAsync) return bus.emitAsync(type, eventPayload);
    if (bus?.emit) return bus.emit(type, eventPayload);
    return [];
  }

  core.define("emitInputAction", function emitInputAction(type, payload = {}) {
    return emit(type, payload);
  });

  core.define("emitInputActionAsync", function emitInputActionAsync(type, payload = {}) {
    return emitAsync(type, payload);
  });

  core.define("emitUserGesture", function emitUserGesture(event = null, reason = "user-gesture", extra = {}) {
    core.app ||= null;
    const t = nowMs();
    const payload = Object.assign({
      event,
      reason,
      trusted: event?.isTrusted !== false,
      eventType: String(event?.type || extra?.eventType || ""),
      pointerType: String(event?.pointerType || extra?.pointerType || "")
    }, extra || {});
    if (core.app) {
      core.app.input ||= {};
      core.app.input.lastUserGestureAt = t;
      core.app.input.lastUserGestureReason = String(reason || "user-gesture");
      core.app.input.lastUserGestureType = payload.eventType;
    }

    // Emit synchronously first. iOS/Safari audio unlock must happen in the same
    // trusted touch call stack, not after an unrelated awaited action.
    const eventPayload = Object.assign({
      app: core.app || null,
      renderer: core.renderer || null,
      time: t,
      source: "input"
    }, payload);
    const results = bus?.emit ? bus.emit("system.userGesture", eventPayload) : [];
    return Promise.all(results.map((result) => Promise.resolve(result).catch(() => false)));
  });

  core.define("playUiHoverSfx", function playUiHoverSfx(id = "") {
    emit("ui.hover", { id: String(id || core.app?.pointer?.hoverId || "") });
  });

  core.define("playUiClickSfx", function playUiClickSfx(id = "") {
    emit("ui.click", { id: String(id || core.app?.pointer?.downId || core.app?.pointer?.hoverId || "") });
  });

  core.define("requestFullscreenFromGesture", async function requestFullscreenFromGesture(event = null, reason = "fullscreen-request") {
    const results = await emitAsync("system.fullscreenRequested", {
      event,
      reason,
      trusted: event?.isTrusted !== false,
      eventType: String(event?.type || ""),
      pointerType: String(event?.pointerType || "")
    });
    return results.some((value) => value === true);
  });

  if (bus?.on && !global.__BCBSDC_INPUT_ACTION_HANDLERS_BOUND__) {
    global.__BCBSDC_INPUT_ACTION_HANDLERS_BOUND__ = true;

    bus.on("ui.hover", (payload) => {
      const audio = global.BCBSDCAudio;
      if (!audio?.playUiHover) return false;
      try {
        const result = audio.playUiHover(payload || {});
        result?.catch?.((err) => global.BCBSDCConsole?.warn?.("[INPUT/ACTION] UI hover SFX failed", err));
        return true;
      } catch (err) {
        global.BCBSDCConsole?.warn?.("[INPUT/ACTION] UI hover SFX exception", err);
        return false;
      }
    });

    bus.on("ui.click", (payload) => {
      const audio = global.BCBSDCAudio;
      if (!audio?.playUiClick) return false;
      try {
        const result = audio.playUiClick(payload || {});
        result?.catch?.((err) => global.BCBSDCConsole?.warn?.("[INPUT/ACTION] UI click SFX failed", err));
        return true;
      } catch (err) {
        global.BCBSDCConsole?.warn?.("[INPUT/ACTION] UI click SFX exception", err);
        return false;
      }
    });

    bus.on("system.fullscreenRequested", async (payload = {}) => {
      const app = payload.app || core.app;
      const renderer = payload.renderer || core.renderer;
      const trustedGesture = payload.event && payload.event.isTrusted !== false && /^(pointerdown|pointerup|touchstart|touchend|mousedown|mouseup|click|keydown)$/i.test(String(payload.event.type || ""));
      if (global.BCBSDCMobileFullscreen?.requestFromGesture) {
        return global.BCBSDCMobileFullscreen.requestFromGesture(app, renderer, { event: payload.event, reason: payload.reason, shellOnly: !trustedGesture });
      }

      const doc = global.document;
      const root = doc?.documentElement || renderer?.canvas;
      if (!root || doc.fullscreenElement) return true;
      if (!trustedGesture) {
        doc?.body?.classList?.add?.("bc-pwa-fullscreen-mode");
        if (app) app.fullscreenMode = "pwa-fallback";
        renderer?.resize?.(app);
        return true;
      }

      try {
        if (typeof root.requestFullscreen === "function") {
          await root.requestFullscreen({ navigationUI: "hide" });
          renderer?.resize?.(app);
          return true;
        }
      } catch (err) {
        global.BCBSDCConsole?.warn?.("[INPUT/ACTION] Fullscreen request failed; fallback active", err);
      }

      doc?.body?.classList?.add?.("bc-pwa-fullscreen-mode");
      try { global.scrollTo(0, 0); } catch (_) {}
      if (app) app.fullscreenMode = "pwa-fallback";
      renderer?.resize?.(app);
      return true;
    });
  }
})(window);
