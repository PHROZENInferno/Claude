// core/pwa-update-manager.js
// 1.4.2: PWA offline/update manager with versioned cache registration and debug controls.
(function installBCBSDCPWAUpdateManager(global) {
  "use strict";

  const VERSION = global.BCBSDC_CODE_CACHE_VERSION || global.BCBSDC_CODE_VERSION || global.BCBSDC_CLIENT_VERSION || global.CONFIG?.CODE_CACHE_VERSION || global.CONFIG?.CLIENT_VERSION || "BCBSDC2-1.4.2";
  const SW_URL = `service-worker.js?v=${encodeURIComponent(VERSION)}`;
  const VERSION_STORAGE_KEY = "bcbsdc_last_code_cache_version_v1";
  try {
    const previousVersion = global.localStorage?.getItem?.(VERSION_STORAGE_KEY) || "";
    if (previousVersion && previousVersion !== String(VERSION) && global.caches?.keys) {
      global.caches.keys().then((keys) => Promise.all(keys.filter((key) => /^bcbsdc-/i.test(key)).map((key) => global.caches.delete(key)))).catch(() => {});
    }
    global.localStorage?.setItem?.(VERSION_STORAGE_KEY, String(VERSION));
  } catch (_) {}
  const state = {
    supported: false,
    registered: false,
    installing: false,
    waiting: false,
    active: false,
    offlineReady: false,
    updateAvailable: false,
    lastError: "",
    cacheName: `bcbsdc-${VERSION}`,
    swUrl: SW_URL,
    checkedAt: 0
  };

  function emit(type, detail = {}) {
    try { global.dispatchEvent?.(new CustomEvent(type, { detail: { ...state, ...detail } })); } catch (_) {}
  }

  function getOverlay() {
    let el = global.document?.getElementById?.("bcbsdc-update-overlay");
    if (el) return el;
    if (!global.document?.body) return null;
    el = global.document.createElement("div");
    el.id = "bcbsdc-update-overlay";
    el.style.cssText = [
      "position:fixed", "z-index:2147483000", "left:50%", "bottom:calc(18px + env(safe-area-inset-bottom,0px))", "transform:translateX(-50%)",
      "max-width:min(92vw,560px)", "padding:12px 14px", "border-radius:16px", "background:rgba(4,12,16,.96)",
      "border:1px solid rgba(57,255,20,.65)", "box-shadow:0 12px 42px rgba(0,0,0,.55),0 0 22px rgba(57,255,20,.18)",
      "font:800 13px Arial,sans-serif", "color:#eafff7", "display:none", "gap:10px", "align-items:center", "pointer-events:auto"
    ].join(";");
    el.innerHTML = '<span data-role="msg">BudCatcher update available.</span><button data-action="reload">Reload</button><button data-action="clear">Clear cache</button><button data-action="debug">Debug</button>';
    for (const btn of el.querySelectorAll("button")) {
      btn.style.cssText = "margin-left:8px;border:1px solid rgba(255,255,255,.35);background:#071a18;color:#fff;border-radius:10px;padding:7px 10px;font:900 11px Arial;";
    }
    el.addEventListener("click", (event) => {
      const action = event.target?.getAttribute?.("data-action");
      if (action === "reload") activateUpdate();
      if (action === "clear") clearCaches(true);
      if (action === "debug") global.location.assign("runtime-diagnostics.html?source=pwa-update&v=" + encodeURIComponent(VERSION));
    });
    global.document.body.appendChild(el);
    return el;
  }

  function showOverlay(message = "BudCatcher update available.") {
    const el = getOverlay();
    if (!el) return;
    const msg = el.querySelector('[data-role="msg"]');
    if (msg) msg.textContent = message;
    el.style.display = "flex";
  }

  function hideOverlay() {
    const el = global.document?.getElementById?.("bcbsdc-update-overlay");
    if (el) el.style.display = "none";
  }

  async function clearCaches(reload = false) {
    try {
      if (global.caches?.keys) {
        const keys = await global.caches.keys();
        await Promise.all(keys.filter((key) => /^bcbsdc-/i.test(key)).map((key) => global.caches.delete(key)));
      }
      try { global.localStorage?.removeItem?.("bcbsdc_api_status_v1"); } catch (_) {}
      state.offlineReady = false;
      emit("bcbsdc:pwa-cache-cleared", { reload });
      if (reload) global.location.reload();
      return true;
    } catch (err) {
      state.lastError = String(err?.message || err || "cache clear failed");
      return false;
    }
  }

  function activateUpdate() {
    const reg = state.registration;
    if (reg?.waiting) {
      reg.waiting.postMessage({ type: "SKIP_WAITING", version: VERSION });
      return true;
    }
    global.location.reload();
    return false;
  }

  async function register() {
    state.supported = !!(global.navigator?.serviceWorker && /^https?:$|^file:$/.test(global.location.protocol));
    if (!state.supported || global.location.protocol === "file:") return { ...state, skipped: true };
    try {
      const registration = await global.navigator.serviceWorker.register(SW_URL, { scope: "./", updateViaCache: "none" });
      state.registration = registration;
      state.registered = true;
      state.active = !!registration.active;
      state.waiting = !!registration.waiting;
      state.checkedAt = Date.now();
      if (registration.waiting) {
        state.updateAvailable = true;
        showOverlay("BudCatcher update available. Reload after this run.");
      }
      registration.addEventListener("updatefound", () => {
        state.installing = true;
        const worker = registration.installing;
        worker?.addEventListener?.("statechange", () => {
          if (worker.state === "installed" && global.navigator.serviceWorker.controller) {
            state.updateAvailable = true;
            state.waiting = true;
            showOverlay("New BudCatcher build cached. Reload when ready.");
            emit("bcbsdc:pwa-update-available", { workerState: worker.state });
          }
        });
      });
      global.navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (state._reloading) return;
        state._reloading = true;
        global.location.reload();
      });
      return { ...state };
    } catch (err) {
      state.lastError = String(err?.message || err || "service worker register failed");
      return { ...state, ok: false };
    }
  }

  function installOfflineListeners() {
    global.addEventListener?.("online", () => { state.offlineReady = true; hideOverlay(); emit("bcbsdc:online", {}); });
    global.addEventListener?.("offline", () => { state.offlineReady = true; showOverlay("Offline shell active. Scores stay local until verified."); emit("bcbsdc:offline", {}); });
  }

  function getState() { return { ...state, registration: undefined }; }

  global.BCBSDCPWA = Object.freeze({ state, register, clearCaches, activateUpdate, showOverlay, hideOverlay, getState });
  installOfflineListeners();
  if (global.document?.readyState === "loading") global.document.addEventListener("DOMContentLoaded", () => register().catch(() => {}), { once: true });
  else register().catch(() => {});
})(window);
