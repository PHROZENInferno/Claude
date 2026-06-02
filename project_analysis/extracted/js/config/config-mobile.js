
(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  root.mobile = Object.assign(root.mobile || {}, {
  MOBILE: {
    arcadePortrait: {
      enabled: true,
      aspectW: 9,
      aspectH: 16,
      ratio: 9 / 16,
      reserveHud: true,
      lockDprTo1: true
    },
    display: {
      // Mobile bleibt logisch im Hochformat. Im Querformat wird kein Landscape-Gameplay gerendert,
      // sondern eine zentrierte Portrait-Flaeche in den sichtbaren Viewport eingepasst.
      portraitOnly: true
    },
    controls: {
      touchUsesFullViewport: true,
      touchEdgeExtensionPx: 0,
      touchEdgeExtensionRatio: 0.095,
      // 1.9.7: Pod darf auf Mobile näher an den sichtbaren Rand.
      // Es bleibt nur eine kleine sichtbare Mindestreserve, damit Safe-Areas nicht anschneiden.
      podEdgeHalfFactor: 0.02,
      podEdgeOverflowPx: 0,
      podEdgeOverflowRatio: 0.105,
      podEdgeVisibleHalfFactor: 0.14,
      // Mobile-Pod nahe am unteren Displayrand halten, aber nicht anschneiden.
      // Kleinerer Offset = Pod sitzt tiefer.
      podBottomOffsetPx: 0,
      podBottomOffsetRatio: 0,
      touchSpeed: 1.18,
      directTouchFollow: 0.68,
      directTouchDownFollow: 0.92,
      doubleTapPauseMs: 320
    },
    scale: {
      playerPod: 0.33,
      drops: 0.55,
      enemies: 0.70,
      projectiles: 0.75,
      fx: 0.75,
      ui: 1.0,
      landscapeEntities: 0.72
    },
    dropPhysics: {
      vyMul: 0.68,
      gravityMul: 0.58,
      terminalMul: 0.72,
      minTravelSec: 2.35
    },
    spawn: {
      maxDropsMul: 0.58,
      waveSizeMul: 0.64,
      wavePauseMul: 1.22,
      intraWaveDelayMul: 1.35,
      heavyRainMaxDropsMul: 0.78
    },
    hitbox: {
      podWidthMul: 0.62,
      podHeightMul: 0.80,
      dropRadiusMul: 0.38,
      enemyPodWidthMul: 0.58,
      enemyPodHeightMul: 0.70
    },
    fullscreen: {
      iosPwaHint: true,
      preferShellOnIOS: true,
      scrollToTopOnGesture: true,
      lockOrientationDuringGameplay: true
    },
    enemyPhysics: {
      fallVyMul: 0.82,
      flightVxMul: 0.88,
      flightVyMul: 0.88
    }
  },

  /**
   * ---------------------------------------------------------------------------
   * RENDERER / HUD / CANVAS UI
   * ---------------------------------------------------------------------------
   * Zentrale Renderer-Konfiguration. Keine Zeichenlogik, nur Maße, Limits,
   * Anker und Defaults. Renderer-/FX-Module sollen diese Werte lesen, damit
   * Magic Numbers nicht in renderer.js, systems.js oder budgfx.js wandern.
   */
});
})(window);
