
(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  root.renderer = Object.assign(root.renderer || {}, {
  BASE_W: 960,
  BASE_H: 600,
  SCALE_MODE: "fit",

  /**
   * ---------------------------------------------------------------------------
   * SCREEN BACKGROUNDS / OVERLAYS
   * ---------------------------------------------------------------------------
   * Pfade zu den Haupt-Hintergründen.
   * Diese Keys sollten mit dem Asset-Loader / Content-Manifest abgestimmt sein.
   */
  SPRITE_GLOW_BLUR: 8,
  SPRITE_GLOW_ALPHA: 0.25,
  SPRITE_SATURATION: 1.05,
  SPRITE_CONTRAST: 1.08,
  SPRITE_BRIGHTNESS: 0.98,
  SPRITE_EDGE_BLUR: 0,

  /**
   * ---------------------------------------------------------------------------
   * GLOBAL FX SETTINGS
   * ---------------------------------------------------------------------------
   * Allgemeine Verstärker für Partikel, Glow und Effektlaufzeiten.
   */
  FX_INTENSITY: 1.35,
  FX_GLOW: 1.6,
  FX_DURATION: 1.2,

  /**
   * ---------------------------------------------------------------------------
   * PARALLAX BACKGROUND
   * ---------------------------------------------------------------------------
   * Parameter für Menü-/Game-Hintergrundbewegung.
   *
   * PARALLAX_BOOST:
   * Globaler Multiplikator für die gesamte Parallax-Bewegung.
   *
   * PARALLAX_X / PARALLAX_Y:
   * Grundverschiebung in X/Y.
   *
   * PARALLAX_BASE_ZOOM:
   * Immer aktiver Hintergrundzoom.
   *
   * PARALLAX_EDGE_ZOOM:
   * Zusätzlicher Zoom bei Bewegung zum Rand.
   */
  PARALLAX_BG: "assets/img/backgnd/bg_parallax_01.png",
  PARALLAX_BOOST: 5,
  PARALLAX_X: 0.05,
  PARALLAX_Y: 0.025,
  PARALLAX_BASE_ZOOM: 1.5,
  PARALLAX_EDGE_ZOOM: 0.2,
  PARALLAX_ROTATION: 0.02,
  PARALLAX_SKEW: 0.004,

  /**
   * ---------------------------------------------------------------------------
   * UI_LAYOUT
   * ---------------------------------------------------------------------------
   * Rein geometrische Layout-Vorgaben.
   *
   * Wichtig:
   * - Hier stehen keine konkreten Menüeinträge.
   * - Hier stehen nur Maße, Faktoren, Abstände und Positionsregeln.
   * - Die eigentlichen Buttons stehen in CONFIG.MENU.
   */
  UI_LAYOUT: {
    /**
     * Startbutton im Intro.
     *
     * y:
     * relativer Y-Anker.
     * 0.81 bedeutet 81% der Canvas-Höhe.
     */
    startButton: {
      w: 260,
      h: 24,
      y: 0.81
    },

    /**
     * Hauptmenü-Layout.
     *
     * baseWMax:
     * maximale Grundbreite vor Skalierung.
     *
     * baseWFactor:
     * Anteil der Canvas-Breite.
     *
     * baseH:
     * Grundhöhe eines Buttons.
     *
     * titleWScale/titleHScale:
     * optische Skalierung der Hauptmenübuttons.
     *
     * gap:
     * Abstand zwischen Menüeinträgen.
     *
     * slotCount:
     * Anzahl vertikaler Slots.
     *
     * yOffset:
     * vertikale Verschiebung des Menüblocks.
     */
    menu: {
      baseWMax: 470,
      baseWFactor: 0.5,
      baseH: 56,
      titleWScale: 1.065,
      titleHScale: 1.3,
      gap: 14,
      slotCount: 5,
      yOffset: 138
    },

    /**
     * Untermenü-Layout.
     * Wird z. B. für Play/Einstellungen-Untermenüs genutzt.
     */
    submenu: {
      /**
       * Submenues bleiben 1:1 auf Title-Menue-Groesse.
       */
      playWScale: 1.0,
      playHScale: 1.0
    },

    /**
     * Zurück-Button.
     *
     * bottom:
     * Abstand vom unteren Canvas-Rand.
     */
    backButton: {
      w: 230,
      h: 56,
      bottom: 18
    },

    /**
     * Profil-/Bestätigungsdialoge.
     */
    profileDialog: {
      maxW: 620,
      maxH: 430,
      widthFactor: 0.88,
      heightFactor: 0.68,
      padX: 48
    }
  },

  /**
   * ---------------------------------------------------------------------------
   * MENU
   * ---------------------------------------------------------------------------
   * Zentrale Menüdefinition.
   *
   * Diese Struktur ersetzt:
   * - titleButtons hardcoded in ui.js
   * - subButtons hardcoded in ui.js
   * - titleEntries
   * - subMenus
   *
   * Vorteil:
   * - keine doppelte Pflege
   * - kein Auseinanderlaufen von Labels, Gate-IDs und Targets
   * - UI kann Buttons automatisch daraus bauen
   *
   * Feldbedeutung:
   *
   * key:
   * interner kurzer Name.
   *
   * label:
   * sichtbarer Button-Text.
   *
   * gateId:
   * ID für Button-Grafik / Gate-Asset / Skin.
   *
   * target:
   * logisches Ziel für Scene/Input-System.
   *
   * Beispiele:
   * "submenu:play" öffnet ein Untermenü.
   * "mode:arcade" startet/selektiert einen Spielmodus.
   * "shop" öffnet den Shop-Screen.
   */
  RENDERER: {
    overlay: {
      designW: 1536,
      designH: 1024,
      portraitRatio: 9 / 16,
      hudTopH: 178,
      hudTopRatio: 178 / 1024
    },
    buffers: {
      keys: ["background", "hudFrame", "uiSkin", "spriteAtlas", "fx"],
      minDpr: 0.5,
      maxDpr: 1.5
    },
    canvas: {
      dprMode: "css-logical",
      desktopMinDpr: 0.5,
      desktopMaxDpr: 1.5,
      mobilePortraitDpr: 1
    },
    pixi: {
      enabled: true,
      vfxOnly: false,
      gameplaySprites: true,
      compositeGameplayToCanvas: true,
      local: "vendor/pixi/pixi.min.js",
      cdn: "vendor/pixi/pixi.min.js",
      fallbackCdn: "",
      maxGraphicsDesktop: 260,
      maxGraphicsMobile: 96,
      maxTextsDesktop: 6,
      maxTextsMobile: 3
    },
    gpuShaders: {
      enabled: true,
      maxDesktop: 40,
      maxMobile: 14,
      zIndex: 3,
      additive: true
    },
    parallax: {
      asset: "assets/img/backgnd/bg_parallax_01.png",
      fitMode: "cover",
      mobilePortrait: {
        asset: "",
        fitMode: "height-cover",
        alignX: 0.5,
        alignY: 0.5,
        baseZoom: 1.0,
        edgeZoom: 0.06,
        shiftX: 0.035,
        shiftY: 0.012,
        rotation: 0,
        skew: 0
      }
    },
    eventBanners: {
      maxVisible: 4,
      limiter: {
        globalGapMs: 90,
        defaultTypeGapMs: 140,
        collectGapMs: 280
      },
      levelUp: {
        /**
         * Koordinaten sind relativ zum OverlayRect, nicht relativ zu
         * canvas.width/height. Dadurch bleibt der Level-Splash auch bei DPR,
         * Mobile-9:16 und letterboxed Canvas innerhalb des HUD-Overlays.
         */
        anchor: "overlay",
        x: 0.82,
        y: 0.20,
        size: 30,
        duration: 900,
        tiltDeg: 17,
        shake: 0.35,
        glow: "#ffd000",
        color: "#ffffff",
        bgVariant: "burst",
        icon: ""
      }
    }
  },

  /**
   * ---------------------------------------------------------------------------
   * INTRO / LOADING
   * ---------------------------------------------------------------------------
   * Mindestdauer für Intro-/Loadingphase.
   */
  INTRO_LOAD_MS: 3000,

  /**
   * ---------------------------------------------------------------------------
   * CORE COLORS
   * ---------------------------------------------------------------------------
   * Globale Hauptfarben.
   */
  COLORS: {
    BUD: "#39FF14",
    ENEMY: "#FF3B3B",
    TECH: "#00E5FF"
  },

  /**
   * ---------------------------------------------------------------------------
   * GLOBAL ENTITY SCALE
   * ---------------------------------------------------------------------------
   * Einheitliche Größenmultiplikatoren.
   */
});
})(window);
