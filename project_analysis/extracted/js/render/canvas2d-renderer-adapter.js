// render/canvas2d-renderer-adapter.js
// Renderer-Trennung: aktuelle Canvas2D-Backend-Fassade, WebGL/Godot kann spaeter dieselbe Schnittstelle bedienen.
(function (global) {
  "use strict";

  class Canvas2DRendererBackend {
    constructor(canvas) {
      this.id = "canvas2d";
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false, desynchronized: true }) || canvas.getContext("2d");
      this.supportsWebGL = !!global.PIXI;
      this.nextBackend = "pixi-webgl";
    }

    beginFrame(app, renderer) {
      const profile = app?.renderProfile || global.BCBSDCRenderProfiles?.apply?.(app);
      renderer.backendProfile = profile || null;
      if (global.BCBSDCVFX) global.BCBSDCVFX.bindCanvas(renderer.ctx, renderer.canvas, profile);
    }

    endFrame(app, renderer) {
      let pixiRendered = false;
      try {
        pixiRendered = global.BCBSDCPixiVfxLayer?.render?.(app, renderer) === true;
      } catch (err) {
        pixiRendered = false;
        try {
          global.BCBSDCPixiVfxLayer?.clearGameplay?.();
          if (global.BCBSDCPixiVfxLayer?.state) {
            global.BCBSDCPixiVfxLayer.state.failed = true;
            global.BCBSDCPixiVfxLayer.state.reason = `render overlay failed: ${err?.message || err}`;
          }
        } catch (_) {}
      }
      if (!pixiRendered && global.BCBSDCVFX) global.BCBSDCVFX.drawCanvasOverlay(app, renderer.ctx, renderer);
      try {
        global.BCBSDCGpuShaderLayer?.render?.(app, renderer);
      } catch (err) {
        if (global.BCBSDCGpuShaderLayer?.state) {
          global.BCBSDCGpuShaderLayer.state.failed = true;
          global.BCBSDCGpuShaderLayer.state.reason = err?.message || String(err);
        }
      }
    }

    getContext() {
      return this.ctx;
    }
  }

  global.BCBSDCCanvas2DRendererBackend = Canvas2DRendererBackend;
})(window);
