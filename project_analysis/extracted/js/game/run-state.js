// game/run-state.js
// Phase 5: Viewport, adaptive backgrounds, device and play-rect runtime helpers.
(function (global) {
  "use strict";
  const runtime = global.BCBSDCGameRuntime = global.BCBSDCGameRuntime || {};

function getViewportMetrics() {
  const mfState = window.BCBSDCMobileFullscreen?.getState?.() || null;
  const vv = window.visualViewport || null;
  const doc = document.documentElement || null;
  const w = Math.max(1, Math.round(Number(mfState?.viewport?.w || vv?.width || window.innerWidth || doc?.clientWidth || CONFIG.BASE_W || 960)));
  const h = Math.max(1, Math.round(Number(mfState?.viewport?.h || vv?.height || window.innerHeight || doc?.clientHeight || CONFIG.BASE_H || 600)));
  const safeArea = mfState?.safeArea || window.BCBSDCMobileFullscreen?.getSafeArea?.() || { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    w,
    h,
    dpr: Math.max(1, Number(mfState?.viewport?.dpr || window.devicePixelRatio || 1)),
    portrait: h > w,
    landscape: w >= h,
    safeArea
  };
}

function getAdaptiveBgCandidates(kind = "intro") {
  const viewport = getViewportMetrics();
  if (window.BCBSDC_BG?.makeBgCandidates) {
    return window.BCBSDC_BG.makeBgCandidates(kind, viewport.w, viewport.h);
  }
  return [kind === "intro" ? CONFIG.INTRO_BG : CONFIG.MENU_BG];
}

async function loadFirstAvailableImage(candidates = [], fallbackSrc = "") {
  const list = Array.isArray(candidates) ? candidates.filter(Boolean) : [candidates].filter(Boolean);
  if (fallbackSrc) list.push(fallbackSrc);
  const unique = [...new Set(list)];
  const img = new Image();

  for (const src of unique) {
    const ok = await new Promise((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = src;
    });
    if (ok) {
      img._resolvedSrc = src;
      return img;
    }
  }

  return img;
}

async function syncAdaptiveBackgrounds(app, options = {}) {
  app.assets ||= {};
  app._adaptiveBg ||= { lastIntroAspect: "", lastMenuAspect: "" };
  const viewport = getViewportMetrics();
  const aspectKey = window.BCBSDC_BG?.pickAspectKey?.(viewport.w, viewport.h) || "16x9";
  const updateIntro = options.force || app._adaptiveBg.lastIntroAspect !== aspectKey;
  const updateMenu = options.force || app._adaptiveBg.lastMenuAspect !== aspectKey;

  if (updateIntro) {
    const introBg = await loadFirstAvailableImage(getAdaptiveBgCandidates("intro"), CONFIG.INTRO_BG);
    app.assets.introBg = introBg;
    app._adaptiveBg.lastIntroAspect = aspectKey;
  }

  if (updateMenu) {
    const menuBg = await loadFirstAvailableImage(getAdaptiveBgCandidates("menu"), CONFIG.MENU_BG);
    app.assets.menuBg = menuBg;
    app.assets.modesBg = menuBg;
    app.assets.scoresBg = menuBg;
    app.assets.settingsBg = menuBg;
    app.assets.tutorialBg = menuBg;
    app.assets.shopBg = menuBg;
    app._adaptiveBg.lastMenuAspect = aspectKey;
  }
}

async function preloadCriticalIntro(app) {
  const img = await loadFirstAvailableImage(getAdaptiveBgCandidates("intro"), CONFIG.INTRO_BG);

  if (!(img && img.complete && img.naturalWidth > 0)) {
    window.BCBSDCConsole.warn("[BOOT] intro background konnte nicht geladen werden:", getAdaptiveBgCandidates("intro"));
  }

  app.assets ||= {};
  app.assets.introBg = img;
  app.introBgReady = true;
}

/**
 * =============================================================================
 * GERÄTEERKENNUNG
 * =============================================================================
 * Erkennt Touch/Mobile, damit Steuerung und Layout angepasst werden können.
 */
function detectDevice(targetApp = runtime.app || global.app || global.BCBSDCAppState) {
  if (!targetApp) return null;
  targetApp.device ||= {};
  const viewport = getViewportMetrics();
  const touch = (navigator.maxTouchPoints || 0) > 0 || ("ontouchstart" in window);
  const coarsePointer = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const mobileWidth = Math.min(viewport.w, viewport.h) <= 820;
  const mobile = touch || coarsePointer || mobileWidth;

  const mobilePortraitOnly = mobile && window.CONFIG?.MOBILE?.display?.portraitOnly !== false;
  targetApp.device.isTouch = touch || coarsePointer;
  targetApp.device.isMobile = mobile;
  targetApp.device.isPortrait = mobilePortraitOnly ? true : viewport.portrait;
  targetApp.device.isLandscape = mobilePortraitOnly ? false : viewport.landscape;
  targetApp.device.viewportW = viewport.w;
  targetApp.device.viewportH = viewport.h;
  targetApp.device.dpr = viewport.dpr;
  targetApp.device.safeAreaTop = Number(viewport.safeArea?.top || 0);
  targetApp.device.safeAreaRight = Number(viewport.safeArea?.right || 0);
  targetApp.device.safeAreaBottom = Number(viewport.safeArea?.bottom || 0);
  targetApp.device.safeAreaLeft = Number(viewport.safeArea?.left || 0);
  targetApp.device.safeArea = { top: targetApp.device.safeAreaTop, right: targetApp.device.safeAreaRight, bottom: targetApp.device.safeAreaBottom, left: targetApp.device.safeAreaLeft };
  targetApp.safeArea = targetApp.device.safeArea;
  targetApp.device.screen = mobile
    ? (mobilePortraitOnly ? "mobile-portrait" : (viewport.portrait ? "mobile-portrait" : "mobile-landscape"))
    : (viewport.portrait ? "desktop-portrait" : "desktop");

  // 1.3.84: keep top-level compatibility flags in sync. Several mobile
  // startup caches still read app.isMobile instead of app.device.isMobile;
  // when this stayed false, mobile prewarm work used desktop-sized chunks.
  targetApp.isMobile = mobile;
  targetApp.isTouch = touch || coarsePointer;
  if (targetApp.renderer) targetApp.renderer.isMobile = mobile;

  return targetApp.device;
}


function updatePlayRect(app) {
  const layoutW = Number(
    app?.renderer?.layoutWidth ||
    app?.canvas?.width ||
    window.innerWidth ||
    0
  );

  const layoutH = Number(
    app?.renderer?.layoutHeight ||
    app?.canvas?.height ||
    window.innerHeight ||
    0
  );

  const safe = app?.device?.safeArea || app?.safeArea || window.BCBSDCMobileFullscreen?.getSafeArea?.() || { top: 0, right: 0, bottom: 0, left: 0 };
  const safeLeft = Math.max(0, Number(safe.left || 0));
  const safeRight = Math.max(0, Number(safe.right || 0));
  const safeTop = Math.max(0, Number(safe.top || 0));
  const safeBottom = Math.max(0, Number(safe.bottom || 0));
  const safeW = Math.max(1, layoutW - safeLeft - safeRight);
  const safeH = Math.max(1, layoutH - safeTop - safeBottom);

  const insetCfg = (runtime.GAME_TUNING || global.CONFIG?.GAMEPLAY || { playRectInset: { x: 0.06, y: 0.08 } }).playRectInset || { x: 0, y: 0 };
  const insetX = safeW * Number(insetCfg.x || 0);
  const insetY = safeH * Number(insetCfg.y || 0);

  const x = safeLeft + insetX;
  const y = safeTop + insetY;
  const w = Math.max(1, safeW - insetX * 2);
  const h = Math.max(1, safeH - insetY * 2);

  app.playRect = {
    x,
    y,
    w,
    h,
    left: x,
    top: y,
    right: x + w,
    bottom: y + h
  };

  return app.playRect;
}

  Object.assign(runtime, {
    getViewportMetrics,
    getAdaptiveBgCandidates,
    loadFirstAvailableImage,
    syncAdaptiveBackgrounds,
    preloadCriticalIntro,
    detectDevice,
    updatePlayRect
  });

  global.BCBSDCRunState = {
    get current() { return global.BCBSDCAppState?.run || null; },
    reset(app) { return global.Systems?.resetRun?.(app || global.BCBSDCAppState); },
    getViewportMetrics,
    detectDevice,
    updatePlayRect
  };

})(window);
