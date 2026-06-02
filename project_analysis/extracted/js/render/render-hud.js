// render/render-hud.js
// 1.3.93 compatibility marker: HUD renderer implementation was split into js/render/hud/*.js.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-hud.js");
  Renderer.prototype.__hudRendererModules = Object.freeze([
    "hud-assets",
    "hud-primitives",
    "hud-panel",
    "hud-overlay-canvas",
    "hud-main"
  ]);
})(window);
