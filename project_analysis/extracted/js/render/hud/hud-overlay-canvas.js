// render/hud/hud-overlay-canvas.js
// 1.3.93: split from render/render-hud.js; attaches HUD hud-overlay-canvas methods to Renderer.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/hud/hud-overlay-canvas.js");

  Renderer.prototype._ensureHudOverlayCanvas = function _ensureHudOverlayCanvas(kind, logicalW, logicalH, dpr, zIndex) {
    if (!global.document?.createElement || !global.document?.body || !this.canvas) return null;
    const safeKind = String(kind || 'static');
    const realW = Math.max(1, Math.round(Number(logicalW || 1) * Math.max(0.5, Number(dpr || 1))));
    const realH = Math.max(1, Math.round(Number(logicalH || 1) * Math.max(0.5, Number(dpr || 1))));
    this._bcbsdcHudOverlayCanvases ||= {};
    let entry = this._bcbsdcHudOverlayCanvases[safeKind];
    if (!entry?.canvas) {
      const canvas = global.document.createElement('canvas');
      canvas.id = `bcbsdc-hud-${safeKind}-overlay`;
      canvas.setAttribute?.('aria-hidden', 'true');
      canvas.style.position = 'fixed';
      canvas.style.pointerEvents = 'none';
      canvas.style.touchAction = 'none';
      canvas.style.contain = 'strict';
      canvas.style.background = 'transparent';
      canvas.style.zIndex = String(zIndex || (safeKind === 'dynamic' ? 6 : 5));
      canvas.style.display = 'none';
      global.document.body.appendChild(canvas);
      entry = this._bcbsdcHudOverlayCanvases[safeKind] = {
        canvas,
        ctx: canvas.getContext?.('2d', { alpha: true, desynchronized: true }) || canvas.getContext?.('2d'),
        key: '',
        sourceKey: ''
      };
    }
    if (!entry.ctx) return null;

    if (entry.canvas.width !== realW || entry.canvas.height !== realH) {
      entry.canvas.width = realW;
      entry.canvas.height = realH;
      entry.sourceKey = '';
    }

    const rect = this.canvas.getBoundingClientRect?.() || { left: 0, top: 0, width: logicalW, height: logicalH };
    const left = Number(rect.left || 0);
    const top = Number(rect.top || 0);
    entry.canvas.style.left = `${Math.round(left)}px`;
    entry.canvas.style.top = `${Math.round(top)}px`;
    entry.canvas.style.width = `${Math.max(1, Math.round(Number(logicalW || rect.width || 1)))}px`;
    entry.canvas.style.height = `${Math.max(1, Math.round(Number(logicalH || rect.height || 1)))}px`;
    entry.canvas.style.display = 'block';
    entry.dpr = Math.max(0.5, Number(dpr || 1));
    entry.logicalW = Math.max(1, Math.round(Number(logicalW || 1)));
    entry.logicalH = Math.max(1, Math.round(Number(logicalH || 1)));
    return entry;
  };

  Renderer.prototype._hideHudOverlay = function _hideHudOverlay() {
    const overlays = this._bcbsdcHudOverlayCanvases;
    if (!overlays) return;
    for (const entry of Object.values(overlays)) {
      if (entry?.canvas?.style) entry.canvas.style.display = 'none';
      if (entry && entry.kind === 'dynamic' && entry.ctx) {
        try {
          entry.ctx.setTransform?.(1, 0, 0, 1, 0, 0);
          entry.ctx.clearRect?.(0, 0, entry.canvas.width || 1, entry.canvas.height || 1);
        } catch (_) {}
      }
    }
  };

  Renderer.prototype._presentHudStaticOverlay = function _presentHudStaticOverlay(hudStatic) {
    if (!hudStatic?.canvas) return false;
    const entry = this._ensureHudOverlayCanvas('static', hudStatic.logicalW, hudStatic.logicalH, hudStatic.dpr, 5);
    if (!entry?.ctx) return false;

    // 1.3.84: static HUD artwork is painted to a DOM overlay only when the cache key changes.
    // The gameplay canvas no longer re-blits the HUD frame every frame.
    if (entry.sourceKey !== hudStatic.key) {
      entry.ctx.setTransform?.(1, 0, 0, 1, 0, 0);
      entry.ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
      entry.ctx.drawImage(hudStatic.canvas, 0, 0, entry.canvas.width, entry.canvas.height);
      entry.sourceKey = hudStatic.key;
    }
    return true;
  };

  Renderer.prototype._beginHudDynamicOverlay = function _beginHudDynamicOverlay(hudStatic) {
    if (!hudStatic?.canvas) return null;
    const entry = this._ensureHudOverlayCanvas('dynamic', hudStatic.logicalW, hudStatic.logicalH, hudStatic.dpr, 6);
    if (!entry?.ctx) return null;
    entry.kind = 'dynamic';
    entry.ctx.setTransform?.(hudStatic.dpr, 0, 0, hudStatic.dpr, 0, 0);
    entry.ctx.clearRect(0, 0, hudStatic.logicalW, hudStatic.logicalH);
    return entry.ctx;
  };

})(window);
