(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  const T = (key, fallback) => global.BCBSDCLanguage?.t?.(key, fallback) || String(fallback || key || "");
  const B = (key, fallback, extra = {}) => Object.assign({
    labelKey: key,
    fallbackLabel: fallback,
    label: T(key, fallback)
  }, extra);
  const D = (labelKey, label, descriptionKey, description, extra = {}) => {
    const tooltipKey = extra.tooltipKey || String(descriptionKey || "").replace(/\.description$/, ".tooltip");
    const fallbackTooltip = extra.fallbackTooltip || description;
    return Object.assign(
      B(labelKey, label, extra),
      {
        descriptionKey,
        fallbackDescription: description,
        description: T(descriptionKey, description),
        tooltipKey,
        fallbackTooltip,
        tooltip: T(tooltipKey, fallbackTooltip)
      }
    );
  };

  root.ui = Object.assign(root.ui || {}, {
  MENU: {
    /**
     * Standardgröße für Menübuttons.
     * ui.js darf diese Werte überschreiben/skaliert anwenden.
     */
    buttonDefaults: {      w: 620,      h: 190    },

    /**
     * Intro-Startbutton.
     * x/y werden nicht hier gespeichert, sondern in ui.js berechnet.
     */
    startButton: Object.assign(D("menu.start.label", "Start Game", "menu.start.description", "Startet Drop Control nach dem Intro und öffnet den aktuellen Spielclient."), {      id: "start:start",      key: "start",      gateId: "intro_start",      w: 260,      h: 24    }),

    /**
     * Globaler Zurück-Button.
     * x/y werden ebenfalls in ui.js berechnet.
     */
    backButton: Object.assign(D("menu.back.label", "Zurück", "menu.back.description", "Zurück zum vorherigen Menü oder Screen."), {      id: "screen:back",      key: "back",      gateId: "menu_back",      w: 230,      h: 56    }),

    /**
     * Hauptmenü.
     */
    main: [
      D("menu.play.label", "PLAY", "menu.play.description", "Spielmodus wählen: Arcade, Campaign, Profil und Daily Events.", {        key: "play",        gateId: "menu_play",        target: "submenu:play"      }),
      D("menu.shop.label", "SHOP", "menu.shop.description", "Öffnet die InfernoHarvest-Shop-Vitrine mit Produkten, Links und Aktionen.", {        key: "shop",        gateId: "menu_shop",        target: "shop"      }),
      D("menu.tutorial.label", "ANLEITUNG", "menu.tutorial.description", "Zeigt Field Briefing, Regeln, Buffs, Debuffs und Spieltipps.", {        key: "tutorial",        gateId: "menu_tutorial",        target: "tutorial"      }),
      D("menu.scores.label", "HALL OF FLAME", "menu.scores.description", "Zeigt Highscores, Leaderboards und Rekorde pro Arcade-Modus.", {        key: "scores",        gateId: "menu_scores",        target: "scores"      }),
      D("menu.settings.label", "EINSTELLUNGEN", "menu.settings.description", "Öffnet Steuerung, Audio/Video, Sprache und weitere Optionen.", {        key: "settings",        gateId: "menu_settings",        target: "submenu:settings"      })
    ],

    /**
     * Untermenüs.
     *
     * Der Name nach submenu: muss hier existieren.
     * Beispiel:
     * target: "submenu:play" sucht CONFIG.MENU.submenus.play
     */
    submenus: {
      play: [
        D("menu.profile.label", "PLAYER PROFILE", "menu.profile.description", "Profil wählen, Konto binden, Social-Funktionen und Spielerstatus verwalten.", {          key: "profile",          gateId: "menu_player",          target: "profile:player"        }),
        D("menu.arcade.label", "ARCADE", "menu.arcade.description", "Öffnet die Arcade-Modi Classic, Bud Bunker, Bug Hunter und Tutorial.", {          key: "arcade",          gateId: "menu_arcade",          target: "submenu:arcade"        }),
        D("menu.campaign.label", "CAMPAIGN", "menu.campaign.description", "Startet die Kapitelkampagne mit Loadout, Progression und Bossphasen.", {          key: "campaign",          gateId: "menu_campaign",          target: "mode:campaign"        }),
        D("menu.infernoevents.label", "INFERNO EVENTS", "menu.infernoevents.description", "Öffnet zeitlich begrenzte Community- und Inferno-Eventläufe.", {          key: "infernoevents",          gateId: "menu_infernoev",          target: "mode:infernoevents"        }),
        D("menu.dayevents.label", "DAILY EVENTS", "menu.dayevents.description", "Öffnet Daily Spin, Quests und tägliche Minigames mit Rewards.", {          key: "dayevents",          gateId: "menu_dayev",          target: "submenu:daily"        })
      ],

      arcade: [
        D("menu.classic.label", "CLASSIC", "menu.classic.description", "Alles zählt. Sammeln, überleben, eskalieren.", {          key: "classic",          accentColor: "#39FF14",          gateId: "menu_arcade_classic",          target: "mode:arcade_classic"        }),
        D("menu.budbunker.label", "BUD BUNKER", "menu.budbunker.description", "Nur Buds. Keine Waffen. Keine Shields. Reine Kontrolle.", {          key: "budbunker",          accentColor: "#00E5FF",          gateId: "menu_bud_bunker",          target: "mode:arcade_bud_bunker"        }),
        D("menu.bughunter.label", "BUG HUNTER", "menu.bughunter.description", "Nur Kills. Starte bewaffnet. Überlebe die Wellen.", {          key: "bughunter",          accentColor: "#FF4FD8",          gateId: "menu_bug_hunter",          target: "mode:arcade_bug_hunter"        }),
        D("menu.tutoriallevel.label", "TUTORIAL", "menu.tutoriallevel.description", "Geführter Trainingslauf. Ruhiger Einstieg zum Üben von Bewegung, Drops und Gegnerdruck.", {          key: "tutoriallevel",          accentColor: "#FFD34D",          gateId: "menu_arcade_tutorial",          target: "mode:arcade_tutorial"        })
      ],

      daily: [
        D("menu.dailyspin.label", "DAILY SPIN", "menu.dailyspin.description", "Ein täglicher Dreh für kleine Sofortbelohnungen und Startbuffs.", {          key: "dailyspin",          gateId: "menu_dailyspin",          target: "daily:spin"        }),
        D("menu.dailydrop.label", "DAILY DROP CONTROL", "menu.dailydrop.description", "Täglicher Drop-Control-Run mit gesichertem Seed und eigener Wertung.", {          key: "dailydrop",          gateId: "menu_dailydrop",          target: "mode:daily_drop_control"        }),
        D("menu.dailyquests.label", "DAILY QUESTS", "menu.dailyquests.description", "Zeigt Tagesziele, Fortschritt und Claim-Belohnungen.", {          key: "dailyquests",          gateId: "menu_dailyquests",          target: "daily:quests"        }),
        D("menu.budsorter.label", "BUD SORTER", "menu.budsorter.description", "Sortiere Buds schnell und korrekt für Score, Streaks und Rewards.", {          key: "budsorter",          gateId: "menu_budsorter",          target: "daily:budsorter"        }),
        D("menu.terpmatch.label", "TERP MATCH", "menu.terpmatch.description", "Memory-Spiel: Terpen-Namen mit den passenden Aroma-Karten verbinden.", {          key: "terpmatch",          gateId: "menu_terpmatch",          target: "daily:terpmatch"        }),
        D("menu.pesttrapper.label", "PEST TRAPPER", "menu.pesttrapper.description", "Fange Schädlinge, meide Fehlgriffe und sammle Tagespunkte.", {          key: "pesttrapper",          gateId: "menu_pesttrapper",          target: "daily:pesttrapper"        })
      ],

      settings: [
        D("menu.controls.label", "STEUERUNG", "menu.controls.description", "Zeigt Tastatur-, Touch- und Gamepad-Steuerung.", {          key: "controls",          gateId: "menu_controls",          target: "controls"        }),
        D("menu.avsetup.label", "AUDIO / VIDEO", "menu.avsetup.description", "Audiopegel, Grafikqualität, Benchmark und Darstellung anpassen.", {          key: "avsetup",          gateId: "menu_avsetup",          target: "avsetup"        }),
        D("menu.language.label", "SPRACHE", "menu.language.description", "Sprache wechseln und Sprachpaket für alle Menüs neu laden.", {          key: "language",          gateId: "menu_language",          target: "submenu:language"        }),
        D("menu.profile.label", "PLAYER PROFILE", "menu.profile.description", "Profil wählen, Konto binden, Social-Funktionen und Spielerstatus verwalten.", {          key: "playerprofile",          gateId: "menu_player",          target: "profile:player"        }),
        D("menu.credits.label", "INFERNO HUB", "menu.credits.description", "Öffnet Credits, Projektinfos, Links und InfernoHarvest-Hub.", {          key: "credits",          gateId: "menu_credits",          target: "credits"        })
      ],

      language: [
        D("menu.language.de.label", "DEUTSCH", "menu.language.de.description", "Schaltet die Oberfläche auf Deutsch und startet die Sprachdaten neu.", {          key: "lang_de",          gateId: "menu_lang_de",          target: "language:de"        }),
        D("menu.language.en.label", "ENGLISH", "menu.language.en.description", "Switches the interface to English and reloads language data.", {          key: "lang_en",          gateId: "menu_lang_en",          target: "language:en"        }),
        D("menu.language.pt.label", "PORTUGUÊS", "menu.language.pt.description", "Muda a interface para português e recarrega os dados de idioma.", {          key: "lang_pt",          gateId: "menu_lang_pt",          target: "language:pt"        }),
        D("menu.language.zh.label", "中文", "menu.language.zh.description", "将界面切换为中文并重新加载语言数据。", {          key: "lang_zh",          gateId: "menu_lang_zh",          target: "language:zh"        }),
        D("menu.language.nl.label", "NEDERLANDS", "menu.language.nl.description", "Zet de interface op Nederlands en laadt de taaldata opnieuw.", {          key: "lang_nl",          gateId: "menu_lang_nl",          target: "language:nl"        })
      ]
    }
  },

  /**
   * ---------------------------------------------------------------------------
   * ENEMY_TYPES
   * ---------------------------------------------------------------------------
   * Einfache Gegner-Basisdaten.
   *
   * spriteKey:
   * Asset-Key aus Content.manifest.images oder Sprite-Atlas.
   *
   * color:
   * Fallback-/FX-Farbe, falls Sprite fehlt oder für Partikeleffekte.
   *
   * hpMul:
   * Multiplikator auf Basis-Lebenspunkte.
   *
   * sizeMul:
   * visuelle Skalierung.
   *
   * scoreMul:
   * Score-Multiplikator beim Kill.
   */
});
})(window);
