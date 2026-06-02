// render/render-debug.js
// Compatibility marker: renderer debug hooks are intentionally reserved here so
// the manifest slot remains stable while active debug UI lives in js/debug/*.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-debug.js");

  Renderer.__debugCompatibilityMarker = Object.freeze({
    compatibilityOnly: true,
    owner: "js/debug/*",
    module: "render-debug"
  });
})(window);
