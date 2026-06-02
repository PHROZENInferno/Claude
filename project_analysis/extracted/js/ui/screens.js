// ui/screens.js - hidden menu screen classification
(function (global) {
  "use strict";
  const UI = global.UI;
  if (!UI) throw new Error("UI must be loaded before screens.js");

  Object.assign(UI, {
    /**
       * ---------------------------------------------------------------------------
       * isHiddenMenuScreen(mainKey)
       * ---------------------------------------------------------------------------
       * Prüft, ob ein Menüscreen keine normale Menübuttonliste zeigen soll.
       *
       * Unterstützt:
       * - alte Labels: "Shop", "Anleitung", "HighScores"
       * - neue Targets: "shop", "tutorial", "scores"
       */
      isHiddenMenuScreen(mainKey) {
        if (!mainKey) return false;

        const raw = String(mainKey).trim();

        const aliases = {
          Shop: "shop",
          SHOP: "shop",
          shop: "shop",

          Anleitung: "tutorial",
          ANLEITUNG: "tutorial",
          tutorial: "tutorial",

          HighScores: "scores",
          HIGHSCORES: "scores",
          highscores: "scores",
          scores: "scores",

          avsetup: "avsetup",
          controls: "controls",
          gamepad_select: "gamepad_select",
          credits: "credits",

          daily_spin: "daily_spin",
          daily_quests: "daily_quests",
          daily_budsorter: "daily_budsorter",
          daily_terpmatch: "daily_terpmatch",
          daily_pesttrapper: "daily_pesttrapper"
        };

        const normalized = aliases[raw] || raw.toLowerCase();

        return this.hiddenMenuScreens.has(raw) || this.hiddenMenuScreens.has(normalized);
      }
  });
})(window);
