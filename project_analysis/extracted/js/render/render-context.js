// render/render-context.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-context.js");

Renderer.prototype.initRenderContextState = function initRenderContextState(canvas) {
  this.staticCacheKey = "";
  this._app = null;
  this._perf = {
    lastResizeW: 0,
    lastResizeH: 0,
    lastResizeDpr: 0,
    overlayRectKey: "",
    overlayRect: { x: 0, y: 0, w: canvas.width, h: canvas.height },
    debugState: {},
    debugMeta: { currentScreen: null },
    hudTimeSec: -1,
    hudTimeText: "0:00",
    gameOverTimeSec: -1,
    gameOverTimeText: "0:00"
  };
};


Renderer.prototype.getRenderDpr = function getRenderDpr() {
    const raw = Number(this.dpr || 1);
    return Math.max(0.5, Math.min(4, Number.isFinite(raw) ? raw : 1));
  };
Renderer.prototype.getLogicalCanvasSize = function getLogicalCanvasSize() {
    const w = Math.max(1, Number(this.layoutWidth || this.canvas?.clientWidth || global.innerWidth || (this.canvas?.width ? this.canvas.width / this.getRenderDpr() : 960) || 960));
    const h = Math.max(1, Number(this.layoutHeight || this.canvas?.clientHeight || global.innerHeight || (this.canvas?.height ? this.canvas.height / this.getRenderDpr() : 600) || 600));
    return { width: w, height: h, dpr: this.getRenderDpr() };
  };
Renderer.prototype.markLogicalCanvasMetrics = function markLogicalCanvasMetrics() {
    if (!this.ctx) return null;
    const size = this.getLogicalCanvasSize();
    this._frameLogicalWidth = size.width;
    this._frameLogicalHeight = size.height;
    this._frameDpr = size.dpr;
    this.ctx.__bcbsdcLogicalWidth = size.width;
    this.ctx.__bcbsdcLogicalHeight = size.height;
    this.ctx.__bcbsdcDpr = size.dpr;
    return size;
  };
Renderer.prototype.resetMainCanvasState = function resetMainCanvasState(options = {}) {
    const ctx = this.ctx;
    if (!ctx) return null;
    const clear = options.clear === true;
    const size = this.markLogicalCanvasMetrics();
    const dpr = size?.dpr || 1;

    // Reset in physical pixel space first, because CanvasRenderingContext2D state
    // is sticky across screens and clearRect must not inherit a previous scale.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.shadowBlur = 0;
    ctx.shadowColor = "rgba(0,0,0,0)";
    if ("filter" in ctx) ctx.filter = "none";
    if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);

    if (clear) {
      ctx.clearRect(0, 0, this.canvas?.width || 1, this.canvas?.height || 1);
    }

    // Runtime renderers, UI hitboxes and HUD layout use CSS/logical pixels.
    // The DPR transform maps those logical coordinates to the physical canvas.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return size;
  };
Renderer.prototype.withPhysicalCanvasState = function withPhysicalCanvasState(fn) {
    const ctx = this.ctx;
    if (!ctx || typeof fn !== "function") return undefined;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      return fn(ctx);
    } finally {
      ctx.restore();
      this.markLogicalCanvasMetrics();
    }
  };



Renderer.prototype._isReadyImage = function _isReadyImage(img) {
    return !!(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
  };
Renderer.prototype._writeRect = function _writeRect(target, x, y, w, h) {
    if (!target) {
      return { x, y, w, h };
    }

    target.x = x;
    target.y = y;
    target.w = w;
    target.h = h;
    return target;
  };
Renderer.prototype._titleCase = function _titleCase(value) {
    const s = String(value || "").trim();

    if (!s) return "";

    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  };
Renderer.prototype._normalizeMenuKey = function _normalizeMenuKey(value) {
    const raw = String(value || "").trim();

    const aliases = {
      Play: "play",
      PLAY: "play",
      play: "play",

      Einstellungen: "settings",
      EINSTELLUNGEN: "settings",
      settings: "settings",

      Shop: "shop",
      SHOP: "shop",
      shop: "shop",

      Anleitung: "tutorial",
      ANLEITUNG: "tutorial",
      tutorial: "tutorial",

      HighScores: "scores",
      HIGHSCORES: "scores",
      highscores: "scores",
      scores: "scores"
    };

    return aliases[raw] || raw.toLowerCase();
  };
Renderer.prototype._getCachedTimeText = function _getCachedTimeText(kind, totalSeconds) {
    if (kind === "hud") {
      if (this._perf.hudTimeSec !== totalSeconds) {
        this._perf.hudTimeSec = totalSeconds;

        const mm = Math.floor(totalSeconds / 60);
        const ss = totalSeconds % 60;

        this._perf.hudTimeText = `${mm}:${String(ss).padStart(2, "0")}`;
      }

      return this._perf.hudTimeText;
    }

    if (this._perf.gameOverTimeSec !== totalSeconds) {
      this._perf.gameOverTimeSec = totalSeconds;

      const mm = Math.floor(totalSeconds / 60);
      const ss = totalSeconds % 60;

      this._perf.gameOverTimeText = `${mm}:${String(ss).padStart(2, "0")}`;
    }

    return this._perf.gameOverTimeText;
  };
})(window);
