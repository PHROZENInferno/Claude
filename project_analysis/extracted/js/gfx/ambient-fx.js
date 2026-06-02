/**
 * ambient-fx.js
 * -----------------------------------------------------------------------------
 * Oeffentliche Fassade fuer die gesplitteten Ambient-/Special-FX-Module.
 *
 * Die API bleibt window.BudAmbientFX, damit Renderer und Gameplay unveraendert
 * bleiben. Alle Fachfunktionen werden in ambient-fx-core, ambient-particle-fx,
 * dialog-fx, menu-fx und special-particle-fx geladen.
 */
(function attachBudAmbientFX(global) {
  "use strict";

  /** Nanite-Orbiter einmal initialisieren, sobald alle Spezial-FX-Funktionen geladen sind. */
  if (typeof initNaniteOrbiters === "function") {
    initNaniteOrbiters(12);
  }

  global.BudAmbientFX = Object.freeze({
    updateAmbient,
    drawAmbient,

    triggerCelebration,
    drawCelebration,

    drawLightningArc,
    storeTeslaChain,
    drawTeslaArcs,

    initMenuIdleFx,
    updateMenuIdleFx,
    drawMenuIdleFx,
    resetMenuIdleFx,

    initNaniteOrbiters,
    updateNaniteOrbiters,
    setNaniteTrackTarget,
    drawNaniteOrbit,

    triggerRealityBeam,
    updateRealityBeam,
    drawRealityBeam,

    drawFullscreenRealityFx
  });
})(window);
