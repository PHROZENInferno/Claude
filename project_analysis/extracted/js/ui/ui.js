/**
 * ui.js
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm Drop Control
 * -----------------------------------------------------------------------------
 *
 * Phase-4 Refactor:
 * - ui.js hält nur noch UI-Basiszustand und gemeinsam genutzte Rechtecke.
 * - Layout-, Menü-, Button-, Screen- und Hit-Test-Methoden hängen sich über die
 *   Fachdateien an window.UI an.
 */

window.UI = {
  /**
     * ---------------------------------------------------------------------------
     * START BUTTON
     * ---------------------------------------------------------------------------
     * Button auf dem Intro-Screen.
     *
     * Werte werden aus CONFIG.MENU.startButton + CONFIG.UI_LAYOUT.startButton
     * erzeugt und in updateLayout() positioniert.
     */
    startButton: {    id: "start:start",    gateId: "intro_start",    label: "Start Game",    target: "start",    x: 0,    y: 0,    w: 260,    h: 24  },
  /**
     * ---------------------------------------------------------------------------
     * TITLE BUTTONS
     * ---------------------------------------------------------------------------
     * Hauptmenü-Buttons.
     *
     * Werden NICHT mehr hardcoded gepflegt.
     * updateLayout() baut sie aus CONFIG.MENU.main.
     */
    titleButtons: [],
  /**
     * ---------------------------------------------------------------------------
     * SUB BUTTONS
     * ---------------------------------------------------------------------------
     * Untermenü-Buttons.
     *
     * Werden NICHT mehr hardcoded gepflegt.
     * updateLayout() baut sie aus CONFIG.MENU.submenus[activeSubmenu].
     */
    subButtons: [],
  /**
     * ---------------------------------------------------------------------------
     * BACK BUTTON
     * ---------------------------------------------------------------------------
     * Globaler Zurück-Button für Untermenüs / Screens.
     */
    backButton: {    id: "screen:back",    gateId: "menu_back",    label: "Zurück",    target: "back",    x: 0,    y: 0,    w: 230,    h: 56  },
  /**
     * ---------------------------------------------------------------------------
     * TITLE EXIT BUTTON
     * ---------------------------------------------------------------------------
     * Nur im Haupt-Titlescreen sichtbar. Position und Größe folgen bewusst dem
     * Backbutton, damit keine zusätzliche Menüzeile entsteht.
     */
    titleExitButton: {    id: "title:exit",    gateId: "menu_exit",    label: "EXIT",    target: "external:https://arcade.infernoharvest.com",    x: 0,    y: 0,    w: 230,    h: 56  },
  /**
     * ---------------------------------------------------------------------------
     * HIDDEN MENU SCREENS
     * ---------------------------------------------------------------------------
     * Screens ohne sichtbare Buttonliste.
     *
     * Beispiel:
     * - Shop zeigt später Shop-Inhalt, aber nicht die normale Menübuttonliste.
     * - Anleitung zeigt Tutorial-Inhalt.
     * - HighScores zeigt Scoreliste.
     *
     * Diese Keys müssen zu button.target oder app.menu.selectedMain passen.
     */
    hiddenMenuScreens: new Set([
      "shop", "tutorial", "scores", "avsetup", "controls", "gamepad_select", "credits",
      "Shop", "Anleitung", "HighScores",
      "daily_spin", "daily_quests", "daily_budsorter", "daily_terpmatch", "daily_pesttrapper"
    ]),
  /**
     * Einheitliche Start-Höhe für Menü-Slots.
     * Wird in updateLayout() neu berechnet.
     */
    menuStartY: 0,
  /**
     * Aktives Untermenü.
     *
     * Fallback, falls app.menu.activeSubmenu noch nicht existiert.
     * Normalerweise sollte input/scenes.js diesen Wert setzen.
     */
    activeSubmenu: "play"
};
