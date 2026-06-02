// core/mobile-fullscreen.js
// Mobile/PWA fullscreen shell, safe-area sync and gesture-gated fullscreen helper.
(function installBCBSDCMobileFullscreen(global) {
  "use strict";

  const ZERO_SAFE = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });
  const state = {
    installed: false,
    fallback: false,
    browserFullscreen: false,
    nativeFullscreen: false,
    shellFullscreen: false,
    fullscreenLike: false,
    standalone: false,
    iosStandalone: false,
    displayMode: "browser",
    platform: "unknown",
    safeArea: { top: 0, right: 0, bottom: 0, left: 0 },
    viewport: { w: 0, h: 0, dpr: 1 },
    lastGestureAt: 0,
    lastRequestAt: 0,
    lastRequestResult: "idle",
    lastRequestOk: false,
    lastRequestError: "",
    nativeSupported: false
  };

  let probe = null;
  let installedApp = null;
  let installedRenderer = null;

  function canUseDom() {
    return !!(global.document && global.document.documentElement && global.document.body);
  }

  function matchDisplayMode(mode) {
    try {
      return typeof global.matchMedia === "function" && global.matchMedia(`(display-mode: ${mode})`).matches;
    } catch (_) {
      return false;
    }
  }

  function getDisplayMode() {
    if (matchDisplayMode("fullscreen")) return "fullscreen";
    if (matchDisplayMode("standalone")) return "standalone";
    if (matchDisplayMode("minimal-ui")) return "minimal-ui";
    if (global.navigator?.standalone === true) return "standalone";
    return "browser";
  }

  function isAppleTouchDevice() {
    const nav = global.navigator || {};
    const ua = String(nav.userAgent || "");
    const platform = String(nav.platform || "");
    return /iP(hone|ad|od)/i.test(`${ua} ${platform}`)
      || (platform === "MacIntel" && Number(nav.maxTouchPoints || 0) > 1);
  }

  function isTouchLike(app) {
    return !!(app?.device?.isMobile || app?.isMobile || Number(global.navigator?.maxTouchPoints || 0) > 0 || ("ontouchstart" in global));
  }

  function detectPlatform() {
    if (isAppleTouchDevice()) {
      const ua = String(global.navigator?.userAgent || "");
      return /iPhone|iPod/i.test(ua) ? "ios-iphone" : "ios";
    }
    if (/Android/i.test(String(global.navigator?.userAgent || ""))) return "android";
    return isTouchLike() ? "touch" : "desktop";
  }

  function getFullscreenRoot(renderer) {
    const doc = global.document;
    return doc?.documentElement || renderer?.canvas || doc?.body || null;
  }

  function hasNativeFullscreenMethod(root) {
    return !!(root && (typeof root.requestFullscreen === "function" || typeof root.webkitRequestFullscreen === "function"));
  }

  function ensureProbe() {
    if (!canUseDom() || probe || !global.document.createElement) return probe;
    probe = global.document.createElement("div");
    probe.setAttribute?.("aria-hidden", "true");
    Object.assign(probe.style || {}, {
      position: "fixed",
      left: "0",
      top: "0",
      width: "0",
      height: "0",
      visibility: "hidden",
      pointerEvents: "none",
      paddingTop: "env(safe-area-inset-top, 0px)",
      paddingRight: "env(safe-area-inset-right, 0px)",
      paddingBottom: "env(safe-area-inset-bottom, 0px)",
      paddingLeft: "env(safe-area-inset-left, 0px)"
    });
    global.document.body.appendChild?.(probe);
    return probe;
  }

  function cssPx(value) {
    const n = Number.parseFloat(String(value || "0"));
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  }

  function readSafeArea() {
    const el = ensureProbe();
    if (!el || typeof global.getComputedStyle !== "function") return { ...ZERO_SAFE };
    try {
      const cs = global.getComputedStyle(el);
      return {
        top: cssPx(cs.paddingTop),
        right: cssPx(cs.paddingRight),
        bottom: cssPx(cs.paddingBottom),
        left: cssPx(cs.paddingLeft)
      };
    } catch (_) {
      return { ...ZERO_SAFE };
    }
  }

  function viewportMetrics() {
    const vv = global.visualViewport || null;
    const doc = global.document?.documentElement || null;
    return {
      w: Math.max(1, Math.round(Number(vv?.width || global.innerWidth || doc?.clientWidth || 1))),
      h: Math.max(1, Math.round(Number(vv?.height || global.innerHeight || doc?.clientHeight || 1))),
      dpr: Math.max(1, Number(global.devicePixelRatio || 1))
    };
  }

  function writeCssVars(metrics, safe) {
    const rootStyle = global.document?.documentElement?.style;
    if (!rootStyle || typeof rootStyle.setProperty !== "function") return;
    rootStyle.setProperty("--bc-vw", `${metrics.w}px`);
    rootStyle.setProperty("--bc-vh", `${metrics.h}px`);
    rootStyle.setProperty("--bc-safe-top", `${safe.top}px`);
    rootStyle.setProperty("--bc-safe-right", `${safe.right}px`);
    rootStyle.setProperty("--bc-safe-bottom", `${safe.bottom}px`);
    rootStyle.setProperty("--bc-safe-left", `${safe.left}px`);
  }

  function shellShouldBeActive(app) {
    const mode = state.displayMode || getDisplayMode();
    const mobile = isTouchLike(app);
    return state.fallback || state.shellFullscreen || mode === "fullscreen" || mode === "standalone" || (mobile && /fallback|shell/i.test(String(app?.fullscreenMode || "")));
  }

  function updateFullscreenKinds(app) {
    state.browserFullscreen = !!(global.document?.fullscreenElement || global.document?.webkitFullscreenElement);
    state.nativeFullscreen = state.browserFullscreen;
    state.displayMode = state.displayMode || getDisplayMode();
    state.standalone = state.displayMode === "standalone" || global.navigator?.standalone === true;
    state.iosStandalone = global.navigator?.standalone === true;
    state.shellFullscreen = !!(state.fallback || global.document?.documentElement?.classList?.contains?.("bc-fullscreen-shell-active"));
    state.fullscreenLike = !!(state.browserFullscreen || state.standalone || state.iosStandalone || state.shellFullscreen || shellShouldBeActive(app));
    return state.fullscreenLike;
  }

  function markFullscreenLike(app) {
    return updateFullscreenKinds(app);
  }

  function applyShellClass(active) {
    const body = global.document?.body;
    const root = global.document?.documentElement;
    if (!body?.classList || !root?.classList) return;
    const method = active ? "add" : "remove";
    root.classList[method]("bc-pwa-fullscreen-mode");
    body.classList[method]("bc-pwa-fullscreen-mode");
    if (active) {
      root.classList.add("bc-fullscreen-shell-active");
      if (isAppleTouchDevice()) {
        root.classList.add("bc-ios-fullscreen-shell");
        body.classList.add("bc-ios-fullscreen-shell");
      }
    } else {
      root.classList.remove("bc-fullscreen-shell-active", "bc-ios-fullscreen-shell");
      body.classList.remove("bc-ios-fullscreen-shell");
    }
  }

  function writeAppDevice(app, metrics, safe) {
    if (!app) return;
    app.device ||= {};
    app.device.viewportW = metrics.w;
    app.device.viewportH = metrics.h;
    app.device.dpr = metrics.dpr;
    app.device.safeAreaTop = safe.top;
    app.device.safeAreaRight = safe.right;
    app.device.safeAreaBottom = safe.bottom;
    app.device.safeAreaLeft = safe.left;
    app.device.safeArea = { ...safe };
    app.safeArea = app.device.safeArea;
  }

  function writeFullscreenStatus(app) {
    if (!app) return;
    app.runtimeStatus ||= {};
    app.runtimeStatus.fullscreen = {
      active: !!state.fullscreenLike,
      fullscreenLike: !!state.fullscreenLike,
      browserFullscreen: !!state.browserFullscreen,
      native: !!state.nativeFullscreen,
      fallback: !!state.fallback,
      shellFullscreen: !!state.shellFullscreen,
      standalone: !!state.standalone,
      iosStandalone: !!state.iosStandalone,
      displayMode: state.displayMode,
      platform: state.platform || detectPlatform(),
      nativeSupported: !!state.nativeSupported,
      lastRequestResult: state.lastRequestResult,
      lastRequestOk: !!state.lastRequestOk,
      lastRequestError: state.lastRequestError || ""
    };
  }

  function scrollToTopIfConfigured() {
    if (global.CONFIG?.MOBILE?.fullscreen?.scrollToTopOnGesture === false) return;
    try { global.scrollTo?.(0, 0); } catch (_) {}
  }

  function sync(app = installedApp, renderer = installedRenderer) {
    if (!canUseDom()) return state;
    installedApp = app || installedApp;
    installedRenderer = renderer || installedRenderer;

    state.displayMode = getDisplayMode();
    state.standalone = state.displayMode === "standalone" || global.navigator?.standalone === true;
    state.iosStandalone = global.navigator?.standalone === true;
    state.platform = detectPlatform();
    state.browserFullscreen = !!(global.document.fullscreenElement || global.document.webkitFullscreenElement);
    state.nativeFullscreen = state.browserFullscreen;
    state.nativeSupported = hasNativeFullscreenMethod(getFullscreenRoot(installedRenderer));
    state.viewport = viewportMetrics();
    state.safeArea = readSafeArea();

    writeCssVars(state.viewport, state.safeArea);
    applyShellClass(shellShouldBeActive(installedApp));
    updateFullscreenKinds(installedApp);
    writeAppDevice(installedApp, state.viewport, state.safeArea);
    writeFullscreenStatus(installedApp);

    return state;
  }

  function applyFallbackShell(app = installedApp, renderer = installedRenderer, reason = "fallback") {
    if (!canUseDom()) return false;
    installedApp = app || installedApp;
    installedRenderer = renderer || installedRenderer;
    state.fallback = true;
    state.lastRequestResult = String(reason || "fallback");
    state.lastRequestOk = true;
    state.lastRequestError = "";
    if (installedApp) installedApp.fullscreenMode = isAppleTouchDevice() ? "ios-shell" : "pwa-fallback";
    scrollToTopIfConfigured();
    sync(installedApp, installedRenderer);
    applyShellClass(true);
    markFullscreenLike(installedApp);
    writeFullscreenStatus(installedApp);
    try { installedRenderer?.resize?.(installedApp); } catch (_) {}
    return true;
  }

  function primeFromGesture(event = null, app = installedApp, renderer = installedRenderer) {
    state.lastGestureAt = (global.performance?.now?.() || Date.now());
    installedApp = app || installedApp;
    installedRenderer = renderer || installedRenderer;
    // iPhone/iPad Safari cannot be forced into native browser fullscreen for the
    // root document; the reliable game behaviour is a viewport-locked PWA shell.
    if (isAppleTouchDevice() || !global.document?.documentElement?.requestFullscreen) {
      return applyFallbackShell(installedApp, installedRenderer, "gesture-shell");
    }
    return sync(installedApp, installedRenderer).fullscreenLike === true;
  }

  async function requestFromGesture(app = installedApp, renderer = installedRenderer, opts = {}) {
    installedApp = app || installedApp;
    installedRenderer = renderer || installedRenderer;
    if (!canUseDom()) return false;

    const doc = global.document;
    const root = getFullscreenRoot(renderer);
    if (!root) return false;

    state.lastRequestAt = global.performance?.now?.() || Date.now();
    state.lastGestureAt = state.lastRequestAt;
    scrollToTopIfConfigured();
    sync(app, renderer);

    const appleTouch = isAppleTouchDevice();
    const activation = global.navigator?.userActivation;
    const event = opts?.event || null;
    const trustedGesture = !!event && event.isTrusted !== false && /^(pointerdown|pointerup|touchstart|touchend|mousedown|mouseup|click|keydown)$/i.test(String(event.type || ""));
    const hasBrowserActivation = !activation || activation.isActive === true;
    const forceShell = opts?.shellOnly === true || !trustedGesture || !hasBrowserActivation || (appleTouch && global.CONFIG?.MOBILE?.fullscreen?.preferShellOnIOS !== false);
    if (forceShell) {
      applyFallbackShell(app, renderer, appleTouch ? "ios-shell" : "shell-only");
      return true;
    }

    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      state.nativeFullscreen = true;
      state.fallback = false;
      state.lastRequestResult = "native";
      state.lastRequestOk = true;
      state.lastRequestError = "";
      sync(app, renderer);
      renderer?.resize?.(app);
      return true;
    }

    try {
      if (typeof root.requestFullscreen === "function") {
        await root.requestFullscreen({ navigationUI: "hide" });
        state.nativeFullscreen = true;
        state.fallback = false;
        state.lastRequestResult = "native";
        state.lastRequestOk = true;
        state.lastRequestError = "";
        sync(app, renderer);
        renderer?.resize?.(app);
        return true;
      }
      if (typeof root.webkitRequestFullscreen === "function") {
        root.webkitRequestFullscreen();
        state.nativeFullscreen = true;
        state.fallback = false;
        state.lastRequestResult = "webkit-native";
        state.lastRequestOk = true;
        state.lastRequestError = "";
        sync(app, renderer);
        renderer?.resize?.(app);
        return true;
      }
    } catch (err) {
      state.lastRequestOk = false;
      state.lastRequestError = String(err?.message || err || "native fullscreen blocked");
      global.BCBSDCConsole?.warn?.("[MOBILE] Native Fullscreen blockiert; PWA-Fallback aktiv.", err);
    }

    applyFallbackShell(app, renderer, "native-blocked-shell");
    return true;
  }

  function lockOrientation(app = installedApp) {
    const mobile = !!(app?.device?.isMobile || app?.isMobile);
    if (!mobile || global.CONFIG?.MOBILE?.fullscreen?.lockOrientationDuringGameplay === false) return false;
    const portraitOnly = global.CONFIG?.MOBILE?.display?.portraitOnly !== false;
    try {
      const lock = global.screen?.orientation?.lock;
      if (typeof lock === "function") {
        const result = lock.call(global.screen.orientation, portraitOnly ? "portrait-primary" : "any");
        result?.catch?.(() => {});
        return true;
      }
    } catch (_) {}
    return false;
  }

  function snapshot() {
    return {
      installed: state.installed,
      fallback: state.fallback,
      browserFullscreen: state.browserFullscreen,
      nativeFullscreen: state.nativeFullscreen,
      shellFullscreen: state.shellFullscreen,
      fullscreenLike: state.fullscreenLike,
      standalone: state.standalone,
      iosStandalone: state.iosStandalone,
      displayMode: state.displayMode,
      platform: state.platform,
      nativeSupported: state.nativeSupported,
      safeArea: { ...state.safeArea },
      viewport: { ...state.viewport },
      lastGestureAt: state.lastGestureAt,
      lastRequestAt: state.lastRequestAt,
      lastRequestResult: state.lastRequestResult,
      lastRequestOk: state.lastRequestOk,
      lastRequestError: state.lastRequestError
    };
  }

  function install(app, renderer) {
    installedApp = app || installedApp;
    installedRenderer = renderer || installedRenderer;
    sync(installedApp, installedRenderer);
    if (state.installed || !canUseDom()) return state;
    state.installed = true;

    let viewportRaf = 0;
    let lastViewportSizeKey = "";
    const readViewportSizeKey = () => {
      const vv = global.visualViewport || null;
      return [
        Math.round(Number(global.innerWidth || 0)),
        Math.round(Number(global.innerHeight || 0)),
        Math.round(Number(vv?.width || 0)),
        Math.round(Number(vv?.height || 0)),
        Math.round(Number((vv?.scale || 1) * 1000))
      ].join(":");
    };
    const flushViewportChange = () => {
      viewportRaf = 0;
      sync(installedApp, installedRenderer);
      try { installedRenderer?.resize?.(installedApp); } catch (_) {}
    };
    const onChange = (event) => {
      const nextKey = readViewportSizeKey();
      // 1.9.8: visualViewport scroll fires continuously while mobile menus are
      // dragged. Ignore pure offset-only scroll events; only size/orientation
      // changes are allowed to trigger expensive sync+resize.
      if (event?.type === "scroll" && nextKey === lastViewportSizeKey) return;
      lastViewportSizeKey = nextKey;
      if (viewportRaf) return;
      viewportRaf = global.requestAnimationFrame
        ? global.requestAnimationFrame(flushViewportChange)
        : global.setTimeout(flushViewportChange, 16);
    };
    lastViewportSizeKey = readViewportSizeKey();

    const onFirstMobileGesture = (event) => {
      if (!isTouchLike(installedApp) && event?.pointerType !== "touch" && event?.type !== "touchstart") return;
      try { primeFromGesture(event, installedApp, installedRenderer); } catch (_) {}
    };

    global.addEventListener?.("resize", onChange, { passive: true });
    global.addEventListener?.("orientationchange", onChange, { passive: true });
    global.visualViewport?.addEventListener?.("resize", onChange, { passive: true });
    global.visualViewport?.addEventListener?.("scroll", onChange, { passive: true });
    global.document.addEventListener?.("fullscreenchange", onChange, { passive: true });
    global.document.addEventListener?.("webkitfullscreenchange", onChange, { passive: true });
    global.document.addEventListener?.("pointerdown", onFirstMobileGesture, { passive: true, capture: true });
    global.document.addEventListener?.("touchstart", onFirstMobileGesture, { passive: true, capture: true });

    state.dispose = function dispose() {
      global.removeEventListener?.("resize", onChange);
      global.removeEventListener?.("orientationchange", onChange);
      global.visualViewport?.removeEventListener?.("resize", onChange);
      global.visualViewport?.removeEventListener?.("scroll", onChange);
      global.document.removeEventListener?.("fullscreenchange", onChange);
      global.document.removeEventListener?.("webkitfullscreenchange", onChange);
      global.document.removeEventListener?.("pointerdown", onFirstMobileGesture, { capture: true });
      global.document.removeEventListener?.("touchstart", onFirstMobileGesture, { capture: true });
      if (viewportRaf) {
        try { (global.cancelAnimationFrame || global.clearTimeout)(viewportRaf); } catch (_) {}
        viewportRaf = 0;
      }
      state.installed = false;
    };

    return state;
  }

  global.BCBSDCMobileFullscreen = {
    state,
    install,
    sync,
    requestFromGesture,
    applyFallbackShell,
    primeFromGesture,
    lockOrientation,
    snapshot,
    getState: snapshot,
    getSafeArea() { return { ...state.safeArea }; },
    getViewport() { return { ...state.viewport }; },
    isFullscreenLike() { return markFullscreenLike(installedApp); },
    isAppleTouchDevice,
    isStandalone() { return state.standalone || getDisplayMode() === "standalone"; }
  };
})(window);
