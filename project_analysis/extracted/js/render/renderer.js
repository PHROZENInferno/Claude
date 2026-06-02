// render/renderer.js
// Phase-4 Renderer-Core: Klasse/Fassade. Initialisierung und Fachmethoden liegen in den render/*-Modulen.
const EMPTY_ARRAY = [];

class Renderer {
  constructor(canvas) {
    if (!canvas) throw new Error("Renderer requires a canvas");
    this.backend = window.BCBSDCCanvas2DRendererBackend
      ? new window.BCBSDCCanvas2DRendererBackend(canvas)
      : null;
    this.backendType = this.backend?.id || "canvas2d";
    this.nextBackend = this.backend?.nextBackend || "webgl";
    this.initCanvasState(canvas);
    this.initRenderContextState(canvas);
  }

  getBackendInfo() {
    return {
      active: this.backendType || "canvas2d",
      next: this.nextBackend || "webgl",
      supportsWebGL: !!this.backend?.supportsWebGL
    };
  }
}

window.Renderer = Renderer;
