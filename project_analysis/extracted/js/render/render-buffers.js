// render/render-buffers.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-buffers.js");

Renderer.prototype.invalidateStaticBuffers = function invalidateStaticBuffers(app) {
    if (!app?.buffers) return;

    if (app.buffers.background) app.buffers.background.dirty = true;
    if (app.buffers.hudFrame) app.buffers.hudFrame.dirty = true;
    if (app.buffers.uiSkin) app.buffers.uiSkin.dirty = true;
    if (app.buffers.spriteAtlas) app.buffers.spriteAtlas.dirty = true;
  };
Renderer.prototype.rebuildBackgroundBuffer = function rebuildBackgroundBuffer(app) {
    const b = app.buffers?.background;
    if (!b) return;

    const ctx = b.ctx;

    ctx.clearRect(0, 0, b.width, b.height);

    const bg = app.assets?.parallaxBg;

    if (this._isReadyImage(bg)) {
      const ratio = bg.naturalWidth / bg.naturalHeight;
      const targetRatio = b.width / b.height;

      let dw = b.width;
      let dh = b.height;

      /**
       * Contain-Logik:
       * Bild wird vollständig gezeigt, ohne Verzerrung.
       */
      if (ratio > targetRatio) {
        dh = dw / ratio;
      } else {
        dw = dh * ratio;
      }

      ctx.drawImage(
        bg,
        (b.width - dw) * 0.5,
        (b.height - dh) * 0.5,
        dw,
        dh
      );
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, b.height);
      grad.addColorStop(0, "#081425");
      grad.addColorStop(0.5, "#0b2038");
      grad.addColorStop(1, "#040a12");

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, b.width, b.height);
    }

    b.dirty = false;
  };
Renderer.prototype.rebuildHudFrameBuffer = function rebuildHudFrameBuffer(app) {
    const b = app.buffers?.hudFrame;
    if (!b) return;

    const ctx = b.ctx;
    const overlay = app.assets?.gameOverlay;
    const rect = this.computeOverlayRect(app);

    ctx.clearRect(0, 0, b.width, b.height);

    if (this._isReadyImage(overlay)) {
      ctx.drawImage(overlay, rect.x, rect.y, rect.w, rect.h);
    }

    b.dirty = false;
  };
Renderer.prototype.rebuildUiSkinBuffer = function rebuildUiSkinBuffer(app) {
    const b = app.buffers?.uiSkin;
    if (!b) return;

    const ctx = b.ctx;
    const x = 20;
    const w = 320;
    const h = 80;

    ctx.clearRect(0, 0, b.width, b.height);

    /**
     * Drei Skin-Zustände übereinander.
     */
    for (let idx = 0; idx < 3; idx += 1) {
      const y = 20 + idx * (h + 12);
      const grad = ctx.createLinearGradient(x, y, x, y + h);

      if (idx === 2) {
        /**
         * hit
         */
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(1, "#4d7ea0");
      } else if (idx === 1) {
        /**
         * hover
         */
        grad.addColorStop(0, "#e7f6ff");
        grad.addColorStop(0.45, "#7fb4d8");
        grad.addColorStop(1, "#2f4d67");
      } else {
        /**
         * normal
         */
        grad.addColorStop(0, "#f2f8ff");
        grad.addColorStop(0.2, "#9fc3de");
        grad.addColorStop(0.5, "#597993");
        grad.addColorStop(0.8, "#b2d6f2");
        grad.addColorStop(1, "#2b4358");
      }

      ctx.fillStyle = grad;
      Utils.roundRect(ctx, x, y, w, h, 12);
      ctx.fill();

      ctx.strokeStyle = "#d9f3ff";
      ctx.lineWidth = 2;
      Utils.roundRect(ctx, x, y, w, h, 12);
      ctx.stroke();
    }

    b.dirty = false;
  };
Renderer.prototype.ensureStaticBuffers = function ensureStaticBuffers(app) {
    this.resizeBuffers(app);

    const overlay = app.assets?.gameOverlay;
    const parallax = app.assets?.parallaxBg;
    const dpr = Math.max(0.5, Math.min(1.5, Number(app?.settings?.video?.dpr || window.devicePixelRatio || 1)));

    const key = [
      this.canvas.width,
      this.canvas.height,
      dpr,
      this._isReadyImage(overlay) ? overlay.naturalWidth : 0,
      this._isReadyImage(overlay) ? overlay.naturalHeight : 0,
      this._isReadyImage(parallax) ? parallax.naturalWidth : 0,
      this._isReadyImage(parallax) ? parallax.naturalHeight : 0
    ].join(":");

    /**
     * Wenn sich der Key ändert, sind statische Darstellungen potenziell veraltet.
     */
    if (key !== this.staticCacheKey) {
      this.staticCacheKey = key;
      this.invalidateStaticBuffers(app);

      /**
       * Auch der Overlay-Rect-Cache ist jetzt ungültig.
       */
      this._perf.overlayRectKey = "";
    }

    if (app.buffers.background?.dirty) this.rebuildBackgroundBuffer(app);
    if (app.buffers.hudFrame?.dirty) this.rebuildHudFrameBuffer(app);
    if (app.buffers.uiSkin?.dirty) this.rebuildUiSkinBuffer(app);
  };
})(window);
