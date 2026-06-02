
(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  root.assets = Object.assign(root.assets || {}, {
  ASSET_PATHS: {
    backgnd: "assets/img/backgnd/",
    background: "assets/img/backgnd/",
    enemy: "assets/img/enemy/",
    endboss: "assets/img/endboss/",
    drone: "assets/img/drone/",
    hud: "assets/img/hud/",
    items: "assets/img/items/",
    badges: "assets/img/badges/",
    minigame: "assets/img/minigame/",
    pod: "assets/img/pod/",
    projectile: "assets/img/projectile/",
    content: "assets/img/content/"
  },

  /**
   * ---------------------------------------------------------------------------
   * DEVICE-SPECIFIC GAMEPLAY PROGRESSION
   * ---------------------------------------------------------------------------
   * Desktop hat mehr horizontale Spielflaeche und vertraeglich mehr Pest-Druck.
   * Mobile bleibt am Anfang lesbarer und bekommt Auto-Combat spaeter.
   */
  INTRO_BG: "assets/img/backgnd/intro-bg.png",
  FALLBACK_BG: "assets/img/backgnd/fallback.png",
  MENU_BG: "assets/img/backgnd/menu-bg.png",
  MODES_BG: "assets/img/backgnd/modes-bg.png",
  SCORES_BG: "assets/img/backgnd/scores-bg.png",
  SETTINGS_BG: "assets/img/backgnd/settings-bg.png",
  TUTORIAL_BG: "assets/img/backgnd/tutorial-bg.png",
  SHOP_BG: "assets/img/backgnd/shop-bg.png",

  /**
   * Overlay über dem Spielbereich.
   * Version-Query erzwingt Cache-Refresh nach Designänderungen.
   */
  GAME_OVERLAY: "assets/img/backgnd/game-overlay.png",

  /**
   * ---------------------------------------------------------------------------
   * SPRITE POST-FX
   * ---------------------------------------------------------------------------
   * Globale optische Korrekturen für Sprite-Rendering.
   *
   * Achtung:
   * - SPRITE_GLOW_BLUR war vorher doppelt vorhanden.
   * - Doppelte Keys in JS-Objekten überschreiben sich still.
   * - Daher bleibt nur der finale Wert 8 erhalten.
   */
});
})(window);
