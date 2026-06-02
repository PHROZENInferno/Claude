// render/canvas-manager.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/canvas-manager.js");

Renderer.prototype.initCanvasState = function initCanvasState(canvas) {
  this.canvas = canvas;
  this.ctx = this.backend?.getContext?.() || canvas.getContext("2d", { alpha: false, desynchronized: true }) || canvas.getContext("2d");
  this.layoutWidth = Math.max(1, canvas.getBoundingClientRect?.().width || window.innerWidth || canvas.width || 960);
  this.layoutHeight = Math.max(1, canvas.getBoundingClientRect?.().height || window.innerHeight || canvas.height || 600);
  this.dpr = 1;
  this.lastOverlayRect = { x: 0, y: 0, w: canvas.width, h: canvas.height };
};

Renderer.prototype.resize = function resize(app) { 
	  
  const baseW = CONFIG.BASE_W || 960;
  const baseH = CONFIG.BASE_H || 600;

  /**
   * CSS-Größe:
   * Sichtbare Canvas-Größe im Browser.
   * Auf Desktop niemals kleiner als BASE_W / BASE_H.
   */
  // 1.3.93: Canvas resize is a render/layout path and must not mutate
  // MobileFullscreen state. Device/safe-area sync happens in lifecycle handlers;
  // resize only reads the latest snapshot plus browser viewport fallback.
  const mobileFullscreenState = window.BCBSDCMobileFullscreen?.getState?.() || window.BCBSDCMobileFullscreen?.snapshot?.() || null;
  const viewport = window.visualViewport || null;
  const viewportW = Number(mobileFullscreenState?.viewport?.w || viewport?.width || 0);
  const viewportH = Number(mobileFullscreenState?.viewport?.h || viewport?.height || 0);
  const safeArea = mobileFullscreenState?.safeArea || app?.device?.safeArea || app?.safeArea || { top: 0, right: 0, bottom: 0, left: 0 };
  const safeKey = ["top", "right", "bottom", "left"].map((key) => Math.round(Number(safeArea?.[key] || 0))).join(":");
  const rawCssW = Math.max(1, Math.round(viewportW || window.innerWidth || baseW));
  const rawCssH = Math.max(1, Math.round(viewportH || window.innerHeight || baseH));
  let cssW = rawCssW;
  let cssH = rawCssH;
  const mobilePortraitOnly = !!app?.device?.isMobile && window.CONFIG?.MOBILE?.display?.portraitOnly !== false;
  const forcePortraitViewport = mobilePortraitOnly && rawCssW > rawCssH;
  if (forcePortraitViewport) {
    // Mobile Querformat nicht als Landscape-Spiel darstellen: Portrait-Canvas in sichtbare Hoehe einpassen.
    cssH = rawCssH;
    cssW = Math.max(1, Math.round(cssH * 9 / 16));
  }
  const lock = app?.mobileGameplayOrientationLock;
  const runActive = app?.scene === global.Scenes?.GAME && app?.gameplayStarted && app?.run?.active && !app?.run?.gameOver;
  if (runActive && app?.device?.isMobile && lock?.active && Number(lock.width) > 0 && Number(lock.height) > 0) {
    cssW = Math.max(1, Math.round(lock.width));
    cssH = Math.max(1, Math.round(lock.height));
  }

  /**
   * DPR:
   * Render-Auflösung für scharfe Darstellung.
   */
  const profileDpr = Number(app?.renderProfile?.pixelRatio || app?.vfxBudget?.pixelRatio || 1);
  const perfDprCap = Number(window.BCBSDCPerformanceMode?.dprCap?.(app) || 1.5);
  const dprLimit = Math.min(
    Number(app?.settings?.video?.dpr || 1),
    Number.isFinite(profileDpr) && profileDpr > 0 ? profileDpr : 1,
    Number.isFinite(perfDprCap) && perfDprCap > 0 ? perfDprCap : 1.5
  );
  const mobilePortrait = !!app?.device?.isMobile && cssH > cssW;
  const dpr = mobilePortrait ? Math.min(1, dprLimit) : Math.min(
    window.devicePixelRatio || 1,
    CONFIG.MAX_DPR || 2,
    Math.max(0.5, Math.min(1.5, dprLimit))
  );

  /**
   * Interne Pixelgröße:
   * Das ist die echte Canvas-Auflösung.
   */
  const pixelW = Math.round(cssW * dpr);
  const pixelH = Math.round(cssH * dpr);

  /**
   * Früh raus:
   * Kein unnötiger Buffer-Rebuild, wenn sich nichts geändert hat.
   */
  if (
    this.canvas.width === pixelW &&
    this.canvas.height === pixelH &&
    this._perf.lastResizeW === cssW &&
    this._perf.lastResizeH === cssH &&
    this._perf.lastResizeDpr === dpr &&
    this._perf.lastResizeSafeKey === safeKey
  ) {
    return;
  }

  this.canvas.style.width = `${cssW}px`;
  this.canvas.style.height = `${cssH}px`;
  if (forcePortraitViewport) {
    this.canvas.style.left = `${Math.max(0, Math.round((rawCssW - cssW) * 0.5))}px`;
    this.canvas.style.top = "0px";
    this.canvas.style.right = "auto";
    this.canvas.style.bottom = "auto";
  } else {
    this.canvas.style.left = "0px";
    this.canvas.style.top = "0px";
    this.canvas.style.right = "auto";
    this.canvas.style.bottom = "auto";
  }

  this.layoutWidth = cssW;
  this.layoutHeight = cssH;
  this.dpr = dpr;

  this.canvas.width = pixelW;
  this.canvas.height = pixelH;

  /**
   * Wichtig:
   * Danach arbeitet der Renderer wieder in CSS-Pixeln,
   * nicht in DPR-Pixeln.
   */
  this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  this._perf.lastResizeW = cssW;
  this._perf.lastResizeH = cssH;
  this._perf.lastResizeDpr = dpr;
  this._perf.lastResizeSafeKey = safeKey;

  /**
   * Overlay-Rect-Cache ist jetzt veraltet.
   */
  this._perf.overlayRectKey = "";

  this.resizeBuffers(app);
  this.invalidateStaticBuffers(app);

  UI.updateLayout(cssW, cssH, app);
  window.BCBEventBus?.emit?.("device.viewportChanged", {
    app,
    width: cssW,
    height: cssH,
    dpr,
    safeArea,
    source: "renderer.resize"
  });
};
Renderer.prototype.getLayoutSize = function getLayoutSize() {
    return {
      width: Math.max(1, this.layoutWidth || this.canvas.getBoundingClientRect?.().width || window.innerWidth || this.canvas.width),
      height: Math.max(1, this.layoutHeight || this.canvas.getBoundingClientRect?.().height || window.innerHeight || this.canvas.height)
    };
  };
Renderer.prototype.createBuffer = function createBuffer(w, h, dprOverride) {
    const logicalW = Math.max(1, Math.round(Number(w) || 1));
    const logicalH = Math.max(1, Math.round(Number(h) || 1));
    const canvasCfg = window.CONFIG?.RENDERER?.canvas || {};
    const minDpr = Number(canvasCfg.desktopMinDpr || window.CONFIG?.RENDERER?.buffers?.minDpr || 0.5);
    const maxDpr = Number(canvasCfg.desktopMaxDpr || window.CONFIG?.RENDERER?.buffers?.maxDpr || window.CONFIG?.MAX_DPR || 1.5);
    const perfCap = Number(window.BCBSDCPerformanceMode?.bufferDprCap?.(this._app) || maxDpr);
    const requestedDpr = Number(dprOverride ?? this.dpr ?? window.devicePixelRatio ?? 1);
    const dpr = Math.max(minDpr, Math.min(maxDpr, perfCap, Number.isFinite(requestedDpr) ? requestedDpr : 1));
    const realW = Math.max(1, Math.round(logicalW * dpr));
    const realH = Math.max(1, Math.round(logicalH * dpr));

    let canvas;
    if (typeof OffscreenCanvas !== "undefined") {
      canvas = new OffscreenCanvas(realW, realH);
    } else {
      canvas = document.createElement("canvas");
      canvas.width = realW;
      canvas.height = realH;
    }

    let ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
    if (!ctx) ctx = canvas.getContext("2d");

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    return {
      canvas,
      ctx,
      width: logicalW,
      height: logicalH,
      pixelWidth: realW,
      pixelHeight: realH,
      dpr,
      dirty: true
    };
  };
Renderer.prototype.resizeBuffers = function resizeBuffers(app) {
    if (!app) return;

    const size = this.getLayoutSize ? this.getLayoutSize() : {
      width: this.layoutWidth || window.innerWidth || 960,
      height: this.layoutHeight || window.innerHeight || 600
    };

    const w = Math.max(1, Math.round(Number(size.width) || 1));
    const h = Math.max(1, Math.round(Number(size.height) || 1));
    const canvasCfg = window.CONFIG?.RENDERER?.canvas || {};
    const minDpr = Number(canvasCfg.desktopMinDpr || window.CONFIG?.RENDERER?.buffers?.minDpr || 0.5);
    const maxDpr = Number(canvasCfg.desktopMaxDpr || window.CONFIG?.RENDERER?.buffers?.maxDpr || window.CONFIG?.MAX_DPR || 1.5);
    const profileDpr = Number(app?.renderProfile?.pixelRatio || app?.vfxBudget?.pixelRatio || 1);
    const perfCap = Number(window.BCBSDCPerformanceMode?.bufferDprCap?.(app) || maxDpr);
    const requestedDpr = Number(this.dpr ?? app?.settings?.video?.dpr ?? window.devicePixelRatio ?? 1);
    const dpr = Math.max(minDpr, Math.min(maxDpr, perfCap, profileDpr || maxDpr, Number.isFinite(requestedDpr) ? requestedDpr : 1));

    if (!app.buffers) {
      app.buffers = {
        background: null,
        hudFrame: null,
        uiSkin: null,
        spriteAtlas: null,
        fx: null
      };
    }

    const keys = window.CONFIG?.RENDERER?.buffers?.keys || ["background", "hudFrame", "uiSkin", "spriteAtlas", "fx"];

    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[i];
      const buf = app.buffers[key];

      if (!buf || buf.width !== w || buf.height !== h || buf.dpr !== dpr) {
        app.buffers[key] = this.createBuffer(w, h, dpr);
      }
    }
  };
})(window);
