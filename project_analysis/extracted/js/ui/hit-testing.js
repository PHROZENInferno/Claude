// ui/hit-testing.js - UI hit testing
(function (global) {
  "use strict";
  const UI = global.UI;
  if (!UI) throw new Error("UI must be loaded before hit-testing.js");

  Object.assign(UI, {
    /**
       * ---------------------------------------------------------------------------
       * hitButton(button, x, y)
       * ---------------------------------------------------------------------------
       * Einheitlicher Rechteck-Hittest.
       */
      hitButton(button, x, y) {
        if (!button) return false;

        return (
          x >= button.x &&
          x <= button.x + button.w &&
          y >= button.y &&
          y <= button.y + button.h
        );
      },
    /**
       * Startbutton-Hittest.
       */
      hitStartButton(x, y) {
        return this.hitButton(this.startButton, x, y);
      },
    /**
       * Hauptmenü-Button unter Koordinate finden.
       */
      findTitleButton(x, y) {
        return this.titleButtons.find((button) => this.hitButton(button, x, y)) || null;
      },
    /**
       * Untermenü-Button unter Koordinate finden.
       */
      findSubButton(x, y) {
        return this.subButtons.find((button) => this.hitButton(button, x, y)) || null;
      },
    /**
       * Backbutton-Hittest.
       *
       * Rückgabe:
       * - Buttonobjekt bei Treffer
       * - null bei keinem Treffer
       */
      hitBackButton(x, y) {
        return this.hitButton(this.backButton, x, y) ? this.backButton : null;
      },
      shouldShowProfileTopButton(app) {
        if (!app || !this.profileTopButton || this.profileTopButton.visible === false) return false;
        const scene = app.scene;
        const selectedMain = String(app.menu?.selectedMain || "").toLowerCase();
        const allowedSubMenus = new Set(["", "play", "start", "main", "modes"]);
        if (scene === global.Scenes?.TITLE) {
          return !this.isHiddenMenuScreen?.(app.menu?.selectedMain);
        }
        if (scene === global.Scenes?.SUBMENU) {
          return allowedSubMenus.has(selectedMain);
        }
        return false;
      },
    /**
       * Aktives Profil oben rechts.
       */
      hitProfileTopButton(x, y, app = null) {
        if (app && !this.shouldShowProfileTopButton(app)) return null;
        return this.hitButton(this.profileTopButton, x, y) ? this.profileTopButton : null;
      }
  });
})(window);
