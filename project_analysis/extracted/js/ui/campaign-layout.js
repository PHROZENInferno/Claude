/**
 * ui/campaign-layout.js
 * -----------------------------------------------------------------------------
 * Campaign-Layout Extension-Point.
 *
 * Campaign-spezifische Canvas-Geometrie wird derzeit primaer vom Campaign-Mode
 * und den Screen-GFX-Modulen berechnet. updateLayout() ruft diese Datei trotzdem
 * bewusst auf, damit spaetere Campaign-Dialoge/Loadouts ohne erneuten Core-Split
 * hier landen koennen.
 */
(function attachCampaignLayout(global) {
  "use strict";

  const UI = global.UI;
  if (!UI) throw new Error("UI must be loaded before campaign-layout.js");

  Object.assign(UI, {
    /**
     * Stabiler Hook fuer Campaign-spezifische Layoutrechtecke.
     * Gibt app.ui zurueck, damit Smoke-Tests und Debug-Editor den Hook pruefen
     * koennen, ohne dass derzeit vorhandene Campaign-Flows veraendert werden.
     */
    updateCampaignLayout(width, height, app, context = {}) {
      void width;
      void height;
      void context;
      return app?.ui || null;
    }
  });
})(window);
