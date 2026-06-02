// ui/menu-layout.js - menu key resolution + submenu data
(function (global) {
  "use strict";
  const UI = global.UI;
  if (!UI) throw new Error("UI must be loaded before menu-layout.js");

  Object.assign(UI, {
    /**
       * ---------------------------------------------------------------------------
       * getMenuDefaults()
       * ---------------------------------------------------------------------------
       * Standardwerte für Buttongrößen aus CONFIG.MENU.buttonDefaults.
       */
      getMenuDefaults() {
        const { menu } = this.getConfig();

        return menu.buttonDefaults || {
          w: 620,
          h: 190
        };
      },
    /**
     * ---------------------------------------------------------------------------
     * normalizeMenuKey(value)
     * ---------------------------------------------------------------------------
     * Normalisiert alte Labels, neue Keys und gemischte Schreibweisen.
     */
    normalizeMenuKey(value) {
      const raw = String(value || "").trim();

      const aliases = {
        Play: "play",
        PLAY: "play",
        play: "play",

        Daily: "daily",
        DAILY: "daily",
        daily: "daily",
        dayevents: "daily",
        "daily events": "daily",

        Einstellungen: "settings",
        EINSTELLUNGEN: "settings",
        settings: "settings",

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

        Quit: "quit",
        QUIT: "quit",
        "QUIT GAME": "quit",
        "Quit Game": "quit",
        quit: "quit"
      };

      return aliases[raw] || raw.toLowerCase();
    },
    /**
     * ---------------------------------------------------------------------------
     * getSelectedMainKey()
     * ---------------------------------------------------------------------------
     * Ermittelt den aktuell ausgewählten Menü-/Submenü-Key.
     *
     * Priorität:
     * 1. app.menu.activeSubmenu, wenn explizit gesetzt
     * 2. app.menu.selectedMain
     * 3. UI.activeSubmenu
     * 4. "play"
     *
     * Wichtig:
     * - selectedMain kann bei normalen Screens "shop", "tutorial", "scores" sein.
     * - Für echte Untermenüs muss der Key in CONFIG.MENU.submenus existieren.
     */
    getSelectedMainKey(app) {
      const { menu } = this.getConfig();
      const submenus = menu.submenus || {};

      const active = String(app?.menu?.activeSubmenu || "").trim();
      const selectedMain = String(app?.menu?.selectedMain || "").trim();
      const fallback = String(this.activeSubmenu || "play").trim();

      /**
       * Nur Werte verwenden, die wirklich ein Submenü besitzen.
       * Dadurch verhindert man, dass "shop" oder "" versehentlich
       * das Play-Submenü überschreiben.
       */
      const candidates = [active, selectedMain, fallback, "play"];

      for (const value of candidates) {
        const normalized = this.normalizeMenuKey(value);

        if (submenus[normalized]) {
          return normalized;
        }
      }

      return "play";
    },
    /**
     * ---------------------------------------------------------------------------
     * resolveSubmenuEntries()
     * ---------------------------------------------------------------------------
     * Holt die Untermenüeinträge aus CONFIG.MENU.submenus.
     *
     * Falls kein passendes Untermenü existiert, wird bewusst [] geliefert.
     * Kein Fake-/Fallback-Menü, damit Fehler sichtbar bleiben.
     */
    resolveSubmenuEntries(app) {
      const { menu } = this.getConfig();
      const submenus = menu.submenus || {};
      const key = this.getSelectedMainKey(app);

      const entries = submenus[key];

      if (!entries) {
        window.BCBSDCConsole.warn("[UI] Kein Submenü für Key:", key, {
          selectedMain: app?.menu?.selectedMain,
          activeSubmenu: app?.menu?.activeSubmenu,
          availableSubmenus: Object.keys(submenus)
        });

        return [];
      }

      return entries;
    }
,
    /**
     * ---------------------------------------------------------------------------
     * updateMenuLayout(width, height, app)
     * ---------------------------------------------------------------------------
     * Berechnet Intro-Startbutton, Hauptmenue, Submenues, Backbutton und
     * Titlescreen-Exit. Die Methode spiegelt die finalen Rechtecke nach app.ui,
     * damit Renderer, Input und Debug-Editor denselben Runtime-State nutzen.
     */
    updateMenuLayout(width, height, app) {
        const { ui, menu } = this.getConfig();

        /**
         * -------------------------------------------------------------------------
         * CONFIG-FALLBACKS
         * -------------------------------------------------------------------------
         * Diese Defaults entsprechen den bisherigen Hardcoded-Werten.
         */
        const layoutStart = ui.startButton || {};
        const layoutMenu = ui.menu || {};
        const layoutSubmenu = ui.submenu || {};
        const layoutBack = ui.backButton || {};
        const layoutDialog = ui.profileDialog || {};
        const defaults = this.getMenuDefaults();
        const nativeSafe = this.getSafeAreaInsets?.(app) || { top: 0, right: 0, bottom: 0, left: 0 };
        const contentLeft = Math.max(0, Math.round(Number(nativeSafe.left || 0)));
        const contentRightInset = Math.max(0, Math.round(Number(nativeSafe.right || 0)));
        const contentTopInset = Math.max(0, Math.round(Number(nativeSafe.top || 0)));
        const contentBottomInset = Math.max(0, Math.round(Number(nativeSafe.bottom || 0)));
        const contentW = Math.max(1, width - contentLeft - contentRightInset);
        const centerXInSafe = (boxW) => Math.round(contentLeft + (contentW - Number(boxW || 0)) * 0.5);
        const clampXInSafe = (x, boxW, pad = 8) => Math.round(Math.max(contentLeft + pad, Math.min(width - contentRightInset - Number(boxW || 0) - pad, Number(x || 0))));
        const clampYInSafe = (y, boxH, pad = 8) => Math.round(Math.max(contentTopInset + pad, Math.min(height - contentBottomInset - Number(boxH || 0) - pad, Number(y || 0))));

        /**
         * -------------------------------------------------------------------------
         * START BUTTON AUS CONFIG BAUEN
         * -------------------------------------------------------------------------
         * Inhalt kommt aus CONFIG.MENU.startButton.
         * Position wird hier berechnet.
         */
        const cfgStart = menu.startButton || {};
        const startLabelKey = cfgStart.labelKey || "menu.start.label";
        const startFallbackLabel = cfgStart.fallbackLabel || cfgStart.label || "Start Game";
        const startDescriptionKey = cfgStart.descriptionKey || "menu.start.description";
        const startFallbackDescription = cfgStart.fallbackDescription || cfgStart.description || "Startet Drop Control nach dem Intro.";
        const startTooltipKey = cfgStart.tooltipKey || "menu.start.tooltip";
        const startFallbackTooltip = cfgStart.fallbackTooltip || cfgStart.tooltip || startFallbackDescription;

        this.startButton = {
    	  id: cfgStart.id || "start:start",
    	  key: cfgStart.key || "start",
    	  gateId: cfgStart.gateId || "intro_start",
    	  label: global.BCBSDCLanguage?.t?.(startLabelKey, startFallbackLabel) || startFallbackLabel,
    	  labelKey: startLabelKey,
    	  fallbackLabel: startFallbackLabel,
    	  descriptionKey: startDescriptionKey,
    	  fallbackDescription: startFallbackDescription,
    	  description: global.BCBSDCLanguage?.t?.(startDescriptionKey, startFallbackDescription) || startFallbackDescription,
          tooltipKey: startTooltipKey,
          fallbackTooltip: startFallbackTooltip,
          tooltip: global.BCBSDCLanguage?.t?.(startTooltipKey, startFallbackTooltip) || startFallbackTooltip,
    	  target: cfgStart.target || "start",

    	  /**
    	   * Skin-Key-Kette für den Intro-Startbutton.
    	   * Dadurch findet der Renderer auch alte Cache-IDs.
    	   */
    	  skinKeys: [
    		cfgStart.gateId || "intro_start",
    		cfgStart.id || "start:start",
    		"intro_start",
    		"start:start",
    		"start",
    		"Start Game"
    	  ],

    	  lastResolvedGateId: "",
    	  lastTriedGateIds: [],

    	  x: 0,
    	  y: 0,
    	  w: cfgStart.w || layoutStart.w || 300,
    	  h: cfgStart.h || layoutStart.h || 56
    	};

        const START_REF_W = (global.BCBSDCDesignRef?.MENU?.w) || 2724;
        const START_REF_H = (global.BCBSDCDesignRef?.MENU?.h) || 1440;
        // Referenzwerte aus dem exportierten Intro-Layout (2724x1440).
        const START_REF_BTN_W = 325;
        const START_REF_BTN_H = 25;

        const sx = width / START_REF_W;
        const sy = height / START_REF_H;
        const mobileIntroGate = !!app?.device?.isMobile || width < 620 || height < 620;
        const refStartW = Math.round(START_REF_BTN_W * sx);
        const refStartH = Math.round(START_REF_BTN_H * sy);

        // 1.9.7 Mobile-Hotfix:
        // Das exportierte Intro-Rechteck ist nur 25px hoch auf 1440px Referenz.
        // Auf 9:16-Geraeten fiel der Button dadurch auf ~14-16px und war kaum
        // antippbar. Der visuelle Skin darf schmal bleiben, die Runtime-Hitbox
        // muss aber mindestens Mobile-Touchgroesse haben.
        if (mobileIntroGate) {
          this.startButton.w = Math.round(Math.max(196, Math.min(contentW - 28, width * 0.68, 330)));
          this.startButton.h = Math.round(Math.max(52, Math.min(66, height * 0.072)));
        } else {
          this.startButton.w = Math.max(180, Math.round(refStartW));
          this.startButton.h = Math.max(44, Math.round(refStartH));
        }

        // Intro-Startbutton: unten am Bildrand mit minimalem Abstand, horizontal zentriert.
        //const startBottomMargin = Math.max(2, Math.round(height * 0.004));
        //this.startButton.x = Math.round((width - this.startButton.w) * 0.5);
        //this.startButton.y = Math.max(0, Math.round(height - this.startButton.h - startBottomMargin));
        const startBottomMargin = contentBottomInset + Math.max(8, Math.round(height * 0.005));
    	this.startButton.x = clampXInSafe(centerXInSafe(this.startButton.w), this.startButton.w, 0);
    	this.startButton.y = clampYInSafe(Math.round(height - this.startButton.h - startBottomMargin), this.startButton.h, 0);

       //this.applyFixedProjectRect(this.startButton, "ui.startButton");
        //this.applyDebugLockedRect(this.startButton, app?.ui?.startButton, "ui.startButton");


        /**
         * -------------------------------------------------------------------------
         * HAUPTMENÜ-GEOMETRIE
         * -------------------------------------------------------------------------
         * Die Größe bleibt kompatibel zu deiner alten Version:
         * - baseWMax 470
         * - baseWFactor 0.5
         * - baseH 56
         * - titleWScale 1.065
         * - titleHScale 1.30
         * - gap 20
         * - yOffset 75
         */
        const shortSide = Math.min(width, height);
        const isSmallScreen = width < 720 || height < 620;

        const baseWMax = layoutMenu.baseWMax ?? (isSmallScreen ? 430 : 520);
        const baseWFactor = layoutMenu.baseWFactor ?? (isSmallScreen ? 0.78 : 0.46);
        const baseH = layoutMenu.baseH ?? 56;

        const titleWScale = layoutMenu.titleWScale ?? 1.065;
        const titleHScale = layoutMenu.titleHScale ?? 1.3;

        const titleW = Math.round(
          Math.max(
            Math.min(Math.max(1, contentW - 32), isSmallScreen ? 260 : 360),
            Math.min(baseWMax, contentW * baseWFactor) * titleWScale
          )
        );
        const titleH = Math.round(
          Math.max(
            isSmallScreen ? 50 : 60,
            Math.min(isSmallScreen ? 68 : 78, baseH * titleHScale * Math.min(1.08, Math.max(0.82, shortSide / 720)))
          )
        );

        const gap = Math.round(layoutMenu.gap ?? Math.max(12, Math.min(24, height * 0.018)));
        const yOffset = layoutMenu.yOffset ?? 0;

        /**
         * Slotanzahl kommt bevorzugt aus CONFIG.MENU.main.length.
         * Fallback: layoutMenu.slotCount oder 5.
         */
        const mainEntries = Array.isArray(menu.main) ? menu.main : [];
    	if (!mainEntries.length) {  window.BCBSDCConsole.warn("[UI] CONFIG.MENU.main ist leer oder fehlt. Hauptmenü kann nicht aus Config gebaut werden.", {	CONFIG_MENU: menu	});}
    	
        const slotCount = mainEntries.length || layoutMenu.slotCount || 5;

        const slotBlockH = slotCount * titleH + Math.max(0, slotCount - 1) * gap;
        const safeTopMenu = Math.round(contentTopInset + Math.max(28, Math.min(110, height * 0.12)));
        const safeBottomMenu = Math.round(contentBottomInset + Math.max(82, Math.min(150, height * 0.14)));
        const centeredMenuY = Math.round((height - slotBlockH) / 2) + yOffset;
        this.menuStartY = Math.max(
          safeTopMenu,
          Math.min(centeredMenuY, Math.max(safeTopMenu, height - safeBottomMenu - slotBlockH))
        );

        const slotY = (index, hVal) => {
          return this.menuStartY + index * (hVal + gap);
        };

        /**
         * -------------------------------------------------------------------------
         * TITLE BUTTONS AUS CONFIG.MENU.main
         * -------------------------------------------------------------------------
         * Keine Labels/Gate-IDs mehr in ui.js hardcoden.
         */
        this.titleButtons = mainEntries.map((entry, index) => {
    	  const btn = this.buildButtonFromEntry(
    		entry,
    		"title",
    		clampXInSafe(centerXInSafe(titleW), titleW, 8),
    		Math.round(slotY(index, titleH)),
    		titleW,
    		titleH,
    		"main"
    	  );

          this.applyFixedProjectRect(btn, `ui.titleButtons.${index}`);
          this.applyDebugLockedRect(btn, app?.ui?.titleButtons?.[index], `ui.titleButtons.${index}`);
          btn.debugLocked = false;
          return btn;
    	});

        /**
         * -------------------------------------------------------------------------
         * SUBMENU AUS AKTIVEM MAIN-KEY AUFLÖSEN
         * -------------------------------------------------------------------------
         * Beispiel:
         * app.menu.selectedMain = "Play" -> key "play"
         * CONFIG.MENU.submenus.play wird verwendet.
         */
        const currentKey = this.getSelectedMainKey(app);
        const subs = this.resolveSubmenuEntries(app);
    	if (app?.debugMode || app?.state?.debugMode) {
    	  window.BCBSDCConsole.log("[UI] Submenu resolve", {
    		currentKey,
    		selectedMain: app?.menu?.selectedMain,
    		activeSubmenu: app?.menu?.activeSubmenu,
    		subs
    	  });
    	}
        /**
         * -------------------------------------------------------------------------
         * SUBMENU-GEOMETRIE
         * -------------------------------------------------------------------------
         * Submenues verwenden exakt dieselbe Button-Geometrie wie das Title-Menue.
         * Dadurch sind ARCADE/CAMPAIGN/INFERNO/DAILY nicht mehr groesser und starten
         * auf derselben X-/Y-Basis wie PLAY/SHOP/ANLEITUNG/HIGHSCORES/EINSTELLUNGEN.
         */
        const cfgBack = menu.backButton || {};
        const arcadeSubmenuLayout = String(currentKey || app?.menu?.activeSubmenu || "").toLowerCase() === "arcade";
        const subW = arcadeSubmenuLayout ? Math.min(titleW, Math.round(width * 0.68)) : titleW;
        const subCount = subs.length;
        const backButtonH = Math.round(Math.max(46, Math.min(58, cfgBack.h || layoutBack.h || defaults.backH || 56)));
        const backBottomInset = contentBottomInset + Math.max(14, Math.min(34, layoutBack.bottom ?? height * 0.025));
        const backTop = height - backButtonH - backBottomInset;
        const subTop = safeTopMenu;
        const subBottom = Math.max(subTop + 120, backTop - 16);
        const subAvailableH = Math.max(120, subBottom - subTop);

        let subGap = arcadeSubmenuLayout ? Math.max(gap + 18, Math.round(height * 0.045)) : gap;
        let subH = arcadeSubmenuLayout ? Math.max(54, Math.round(titleH * 0.82)) : titleH;
        if (subCount > 1) {
          const maxBlock = subCount * subH + (subCount - 1) * subGap;
          if (maxBlock > subAvailableH) {
            const targetGap = Math.max(6, Math.floor(subAvailableH * 0.016));
            const targetH = Math.floor((subAvailableH - (subCount - 1) * targetGap) / subCount);
            subGap = Math.max(arcadeSubmenuLayout ? 14 : 6, Math.min(subGap, targetGap));
            subH = Math.max(arcadeSubmenuLayout ? 48 : 38, Math.min(subH, targetH));
          }
        }

        const subBlockH = subCount > 0 ? (subCount * subH + Math.max(0, subCount - 1) * subGap) : 0;
        const subStartY = Math.max(subTop, Math.min(this.menuStartY, subBottom - subBlockH));

        /**
         * -------------------------------------------------------------------------
         * SUB BUTTONS AUS CONFIG.MENU.submenus bauen
         * -------------------------------------------------------------------------
         * Jeder Button enthält target.
         * input.js kann dadurch ohne Label-Vergleich arbeiten.
         */
        this.subButtons = subs.map((entry, index) => {
    	  const btn = this.buildButtonFromEntry(
    		entry,
    		"sub",
    		clampXInSafe(centerXInSafe(titleW), titleW, 8),
    		Math.round(subStartY + index * (subH + subGap)),
    		subW,
    		subH,
    		currentKey
    	  );

          this.applyFixedProjectRect(btn, `ui.subButtons.${index}`);
          this.applyDebugLockedRect(btn, app?.ui?.subButtons?.[index], `ui.subButtons.${index}`);
          btn.debugLocked = false;
          return btn;
    	});

        /**
         * -------------------------------------------------------------------------
         * BACK BUTTON AUS CONFIG BAUEN
         * -------------------------------------------------------------------------
         * Inhalt aus CONFIG.MENU.backButton.
         * Position unten mittig.
         */

       const backLabelKey = cfgBack.labelKey || "menu.back.label";
       const backFallbackLabel = cfgBack.fallbackLabel || cfgBack.label || "Zurück";
       const backDescriptionKey = cfgBack.descriptionKey || "menu.back.description";
       const backFallbackDescription = cfgBack.fallbackDescription || cfgBack.description || "Zurück zum vorherigen Menü oder Screen.";
       const backTooltipKey = cfgBack.tooltipKey || "menu.back.tooltip";
       const backFallbackTooltip = cfgBack.fallbackTooltip || cfgBack.tooltip || backFallbackDescription;

       this.backButton = {
    	  id: cfgBack.id || "screen:back",
    	  key: cfgBack.key || "back",
    	  gateId: cfgBack.gateId || "menu_back",
    	  label: global.BCBSDCLanguage?.t?.(backLabelKey, backFallbackLabel) || backFallbackLabel,
    	  labelKey: backLabelKey,
    	  fallbackLabel: backFallbackLabel,
    	  descriptionKey: backDescriptionKey,
    	  fallbackDescription: backFallbackDescription,
    	  description: global.BCBSDCLanguage?.t?.(backDescriptionKey, backFallbackDescription) || backFallbackDescription,
          tooltipKey: backTooltipKey,
          fallbackTooltip: backFallbackTooltip,
          tooltip: global.BCBSDCLanguage?.t?.(backTooltipKey, backFallbackTooltip) || backFallbackTooltip,
    	  target: cfgBack.target || "back",

    	  /**
    	   * Skin-Key-Kette für den Zurück-Button.
    	   */
    	  skinKeys: [
    		cfgBack.gateId || "menu_back",
    		cfgBack.id || "screen:back",
    		"menu_back",
    		"screen:back",
    		"back",
    		"Zurück"
    	  ],

    	  lastResolvedGateId: "",
    	  lastTriedGateIds: [],

    	  x: 0,
    	  y: 0,
    	  w: cfgBack.w || layoutBack.w || defaults.backW || 230,
    	  h: cfgBack.h || layoutBack.h || defaults.backH || 56
    	};

        this.backButton.w = Math.round(Math.max(180, Math.min(260, width * 0.34, this.backButton.w)));
        this.backButton.h = Math.round(Math.max(46, Math.min(58, this.backButton.h)));
        this.backButton.x = clampXInSafe(centerXInSafe(this.backButton.w), this.backButton.w, 8);
        this.backButton.y = clampYInSafe(
          Math.round(height - this.backButton.h - (contentBottomInset + Math.max(14, Math.min(34, layoutBack.bottom ?? height * 0.025)))),
          this.backButton.h,
          8
        );
        this.applyFixedProjectRect(this.backButton, "ui.backButton");
        this.applyDebugLockedRect(this.backButton, app?.ui?.backButton, "ui.backButton");

        const activeProfile = app?.profile || null;
        const profileName = activeProfile
          ? (window.BCBSDCPlayerNames?.profileName?.(activeProfile, "NO PROFILE") || String(activeProfile.displayName || activeProfile.playerName || "NO PROFILE").replace(/\s*#\s*\d{4,8}\s*$/, ""))
          : "NO PROFILE";
        const selectedMain = String(app?.menu?.selectedMain || "").toLowerCase();
        const playerButtonAllowedScreens = new Set(["", "play", "start", "main", "modes"]);
        const allowPlayerTopButton =
          app?.scene === Scenes.SUBMENU
            ? playerButtonAllowedScreens.has(selectedMain)
            : app?.scene === Scenes.TITLE && !this.isHiddenMenuScreen(app?.menu?.selectedMain);
        const menuButtonH = app?.scene === Scenes.SUBMENU ? subH : titleH;
        const isMobileMenu = !!app?.device?.isMobile || width < 620 || height < 720;
        const safeTop = Math.max(8, contentTopInset + 8);
        const anchorButton = app?.scene === Scenes.SUBMENU ? (this.subButtons?.[0] || null) : (this.titleButtons?.[0] || null);
        const topGap = Math.max(8, Math.round(gap * 0.62));
        const topW = isMobileMenu
          ? Math.round(Math.max(42, Math.min(54, Math.min(width, height) * 0.11)))
          : Math.round(Math.max(176, Math.min(340, width * 0.32)));
        const topH = isMobileMenu
          ? topW
          : Math.round(Math.max(24, Math.min(36, menuButtonH * 0.5)));
        const iconX = clampXInSafe(contentLeft + contentW - topW - Math.max(10, Math.min(18, width * 0.035)), topW, 8);
        const iconY = clampYInSafe(safeTop, topH, 0);
        this.profileTopButton = {
          id: "profile:top",
          key: "profile_top",
          gateId: "menu_player",
          label: isMobileMenu ? "👤" : (activeProfile ? `PLAYER: ${profileName}` : "PLAYER: SELECT"),
          ariaLabel: activeProfile ? `PLAYER: ${profileName}` : "PLAYER: SELECT",
          labelKey: "menu.profile.label",
          fallbackLabel: activeProfile ? `PLAYER: ${profileName}` : "PLAYER PROFILE",
          tooltipKey: "menu.profile_top.tooltip",
          fallbackTooltip: "Aktuelles Profil öffnen oder wechseln.",
          tooltip: global.BCBSDCLanguage?.t?.("menu.profile_top.tooltip", "Aktuelles Profil öffnen oder wechseln.") || "Aktuelles Profil öffnen oder wechseln.",
          target: "profile:player",
          screen: "MENU",
          kind: "button",
          // Central invariant: desktop Player button is always centered over the first visible menu row,
          // mobile Player button is always the top-right icon. No per-menu/debug drift.
          x: 0,
          y: 0,
          w: topW,
          h: topH,
          visible: true,
          enabled: true,
          compact: true,
          iconOnly: isMobileMenu,
          palette: "playerProfileTop",
          skinKeys: ["menu_player", "profile:top", "player_profile", "profile"],
          lastResolvedGateId: "",
          lastTriedGateIds: []
        };

        this.profileTopButton.visible = !!allowPlayerTopButton;


        const placeProfileTopButton = () => {
          const b = this.profileTopButton;
          if (!b) return;
          const first = app?.scene === Scenes.SUBMENU ? (this.subButtons?.[0] || null) : (this.titleButtons?.[0] || null);
          const cx = first ? (first.x + first.w / 2) : width / 2;
          b.x = isMobileMenu ? iconX : Math.round(cx - b.w / 2);
          b.y = isMobileMenu ? iconY : Math.round(Math.max(safeTop, (first ? first.y : this.menuStartY) - b.h - topGap));
          b.x = clampXInSafe(b.x, b.w, 8);
          b.y = clampYInSafe(b.y, b.h, 8);
        };
        placeProfileTopButton();
        /**
         * -------------------------------------------------------------------------
         * TITLESCREEN-EXIT-BUTTON
         * -------------------------------------------------------------------------
         * Der Exit-Button sitzt im Hauptmenü an der Backbutton-Position, wird aber
         * nur im normalen Titlescreen gerendert und angeklickt.
         */
        const exitUrl = window.CONFIG?.EXIT_ARCADE_URL || "https://arcade.infernoharvest.com";
        const exitLabelKey = "menu.exit.label";
        const exitFallbackLabel = "EXIT";
        this.titleExitButton = {
          id: "title:exit",
          key: "exit",
          gateId: "menu_exit",
          label: global.BCBSDCLanguage?.t?.(exitLabelKey, exitFallbackLabel) || exitFallbackLabel,
          labelKey: exitLabelKey,
          fallbackLabel: exitFallbackLabel,
          tooltipKey: "menu.exit.tooltip",
          fallbackTooltip: "Zur InfernoHarvest Arcade zurückkehren.",
          tooltip: global.BCBSDCLanguage?.t?.("menu.exit.tooltip", "Zur InfernoHarvest Arcade zurückkehren.") || "Zur InfernoHarvest Arcade zurückkehren.",
          target: `external:${exitUrl}`,
          screen: "TITLE",
          kind: "button",
          x: this.backButton.x,
          y: this.backButton.y,
          w: this.backButton.w,
          h: this.backButton.h,
          visible: true,
          enabled: true,
          skinKeys: ["menu_exit", "title:exit", "exit", "EXIT"],
          lastResolvedGateId: "",
          lastTriedGateIds: []
        };


        /**
         * -------------------------------------------------------------------------
         * APP.UI SYNC
         * -------------------------------------------------------------------------
         * Wichtig für Debug-Editor:
         * Der Debug-Editor scannt app.ui.
         * Deshalb spiegeln wir die finalen UI-Rechtecke nach app.ui.
         */
        if (app) {
          app.ui = app.ui || {};

          app.ui.startButton = this.startButton;
          app.ui.titleButtons = this.titleButtons;
          app.ui.subButtons = this.subButtons;
          app.ui.backButton = this.backButton;
          app.ui.titleExitButton = this.titleExitButton;
          placeProfileTopButton();
          app.ui.profileTopButton = this.profileTopButton;
          UI.profileTopButton = this.profileTopButton;

          /**
           * Debug-generierte Elemente aus project-config.json behalten.
           * Diese Arrays werden nicht vom normalen MenÃ¼-Layout berechnet.
           */
          app.ui.debugButtons = app.ui.debugButtons || [];
          app.ui.debugFrames = app.ui.debugFrames || [];
          app.ui.debugBackgrounds = app.ui.debugBackgrounds || [];

        }

      return { ui, menu, layoutBack, layoutDialog, defaults };
    }
  });
})(window);
