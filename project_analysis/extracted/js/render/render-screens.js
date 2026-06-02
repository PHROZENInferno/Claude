/**
 * render/render-screens.js
 * -----------------------------------------------------------------------------
 * Phase 6 Screen-Renderer-Fassade.
 *
 * Die konkreten Renderer.prototype-Erweiterungen liegen nun in:
 * - render-intro-screen.js
 * - render-menu-screens.js
 * - render-campaign-screens.js
 * - render-gameover-screen.js
 *
 * Diese Datei bleibt als stabiler Ladeanker und Dokumentationspunkt erhalten.
 */
(function (global) {
  "use strict";
  if (!global.Renderer) throw new Error("Renderer must be loaded before render/render-screens.js");
  global.BCBSDCRenderScreenModules = Object.freeze({
    intro: "render-intro-screen",
    menu: "render-menu-screens",
    campaign: "render-campaign-screens",
    gameover: "render-gameover-screen"
  });
})(window);
