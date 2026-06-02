// render/render-pause-cache.js
// 1.3.93: Frozen pause backbuffer. Desktop pause/menu overlays must not keep
// re-rendering animated gameplay/HUD layers, otherwise hover/layout changes can
// appear as full-screen flicker on some browsers and GPUs.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-pause-cache.js");

  function physSize(logical, dpr) {
    return Math.max(1, Math.round(Number(logical || 1) * Math.max(0.5, Math.min(4, Number(dpr || 1)))));
  }

  Renderer.prototype._pauseSnapshotKey = function _pauseSnapshotKey(app, canvasW, canvasH, dpr) {
    const rect = this.lastOverlayRect || app?.playRect || {};
    return [
      Math.round(Number(canvasW || 0)),
      Math.round(Number(canvasH || 0)),
      Math.round(Number(dpr || 1) * 100),
      Math.round(Number(rect.x || 0)),
      Math.round(Number(rect.y || 0)),
      Math.round(Number(rect.w || 0)),
      Math.round(Number(rect.h || 0))
    ].join("|");
  };

  Renderer.prototype.invalidatePauseSnapshot = function invalidatePauseSnapshot() {
    this._pauseBackbufferKey = "";
    this._pauseBackbufferValid = false;
  };

  Renderer.prototype._ensurePauseBackbuffer = function _ensurePauseBackbuffer(physW, physH) {
    if (!this._pauseBackbuffer || this._pauseBackbuffer.width !== physW || this._pauseBackbuffer.height !== physH) {
      const canvas = document.createElement("canvas");
      canvas.width = physW;
      canvas.height = physH;
      this._pauseBackbuffer = canvas;
      this._pauseBackbufferCtx = canvas.getContext("2d", { alpha: false, desynchronized: true }) || canvas.getContext("2d", { alpha: false });
      this.invalidatePauseSnapshot();
    }
    return this._pauseBackbuffer;
  };

  Renderer.prototype.capturePauseSnapshot = function capturePauseSnapshot(app, canvasW, canvasH, dpr) {
    if (!this.canvas) return false;
    const physW = physSize(canvasW, dpr);
    const physH = physSize(canvasH, dpr);
    const buffer = this._ensurePauseBackbuffer(physW, physH);
    const bctx = this._pauseBackbufferCtx;
    if (!buffer || !bctx) return false;

    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.globalAlpha = 1;
    bctx.globalCompositeOperation = "source-over";
    if ("filter" in bctx) bctx.filter = "none";
    bctx.clearRect(0, 0, physW, physH);
    bctx.drawImage(this.canvas, 0, 0, physW, physH);
    this._pauseBackbufferKey = this._pauseSnapshotKey(app, canvasW, canvasH, dpr);
    this._pauseBackbufferValid = true;
    return true;
  };

  Renderer.prototype.drawPauseSnapshot = function drawPauseSnapshot(app, canvasW, canvasH, dpr) {
    const buffer = this._pauseBackbuffer;
    if (!buffer || !this._pauseBackbufferValid) return false;
    const physW = physSize(canvasW, dpr);
    const physH = physSize(canvasH, dpr);
    if (buffer.width !== physW || buffer.height !== physH) return false;
    if (this._pauseBackbufferKey !== this._pauseSnapshotKey(app, canvasW, canvasH, dpr)) return false;

    if (typeof this.resetMainCanvasState === "function") {
      this.resetMainCanvasState({ clear: true });
    } else {
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas?.width || physW, this.canvas?.height || physH);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.ctx.drawImage(buffer, 0, 0, canvasW, canvasH);
    return true;
  };
})(window);
