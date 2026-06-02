// render/sprites.js
// Compatibility adapter: sprite-atlas.js owns sprite drawing; this file keeps
// the legacy global drawSpriteFromAtlas entrypoint explicit and documented.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/sprites.js");

  Renderer.__spriteCompatibilityMarker = Object.freeze({
    compatibilityOnly: true,
    owner: "js/render/sprite-atlas.js",
    global: "drawSpriteFromAtlas"
  });

  global.drawSpriteFromAtlas = function drawSpriteFromAtlas(ctx, app, key, img, x, y, w, h) {
    return global.BCBSDCSpriteAtlas?.drawAsset?.(ctx, app, img, key, x, y, w, h) || false;
  };
})(window);
