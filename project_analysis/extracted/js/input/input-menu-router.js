/**
 * input/input-menu-router.js
 * -----------------------------------------------------------------------------
 * Phase 6 Router-Split: Titel-, Submenu-, Info-Hub- und Hall-of-Flame-Aktionen. Dieses Modul registriert szenenspezifische
 * Input-Funktionen am gemeinsamen BCBSDCInputCore. Dadurch bleibt die
 * öffentliche API stabil, während große Pointer-/Menü-/Profil-Flows in
 * fachliche Dateien getrennt sind.
 */
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before input-menu-router.js");

  core.define("getTitleButtonById", function getTitleButtonById(id) {
      return UI.titleButtons.find((button) => button.id === id) || null;
    
  });

  core.define("isTitleExitVisible", function isTitleExitVisible() {
      return core.app?.scene === Scenes.TITLE && !UI.isHiddenMenuScreen(core.app.menu?.selectedMain);
    
  });

  core.define("getTitleExitButton", function getTitleExitButton() {
      return core.app?.ui?.titleExitButton || UI?.titleExitButton || null;
    
  });

  core.define("confirmExternalRedirect", function confirmExternalRedirect(url, label = "EXIT") {
      const target = String(url || window.CONFIG?.EXIT_ARCADE_URL || "https://arcade.infernoharvest.com").trim();
      if (!target) return false;

      const ok = window.confirm(
        `${label}: Zum InfernoHarvest Arcade-Portal wechseln?\n\nDer aktuelle Bildschirm wird verlassen.`
      );

      if (!ok) return false;
      window.location.assign(target);
      return true;
    
  });

  core.define("getSubButtonById", function getSubButtonById(id) {
      return UI.subButtons.find((button) => button.id === id) || null;
    
  });

  core.define("normalizeMenuKey", function normalizeMenuKey(value) {
      const raw = String(value || "").trim();

      const aliases = {
        Play: "play",
        PLAY: "play",
        play: "play",
        ARCADE: "arcade",
        Arcade: "arcade",
        arcade: "arcade",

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
        scores: "scores"
      };

      return aliases[raw] || raw.toLowerCase();
    
  });

  core.define("setMenuState", function setMenuState(mainKey = "", subKey = "") {
      core.app.menu = core.app.menu || {};

      core.app.menu.selectedMain = mainKey;
      core.app.menu.activeSubmenu = mainKey;
      core.app.menu.selectedSub = subKey;
    
  });

  core.define("goTitle", function goTitle() {
      core.app.scene = Scenes.TITLE;

      core.app.menu = core.app.menu || {};
      core.app.menu.selectedMain = "";
      core.app.menu.activeSubmenu = "";
      core.app.menu.selectedSub = "";

      UI.activeSubmenu = "play";

      core.relayoutUI();
    
  });

  core.define("openSubmenu", function openSubmenu(key) {
      const submenuKey = core.normalizeMenuKey(key);

      core.setMenuState(submenuKey, "");

      UI.activeSubmenu = submenuKey;

      core.app.scene = Scenes.SUBMENU;

      core.relayoutUI();

      /**
       * Menü-FX nach Layoutwechsel neu initialisieren.
       */
      if (window.BudAmbientFX) {
        const size = core.renderer?.getLayoutSize?.() || { width: window.innerWidth, height: window.innerHeight };
        BudAmbientFX.initMenuIdleFx(
          size.width,
          size.height
        );
      }
    
  });

  core.define("openExternalUrl", function openExternalUrl(url) {
      const targetUrl = String(url || window.CONFIG?.SHOP_URL || "https://www.InfernoHarvest.com/shop/");
      try {
        const opened = window.open(targetUrl, "_blank", "noopener,noreferrer");
        if (opened) return true;
      } catch (err) {
        window.BCBSDCConsole.warn("[INFO BUTTON] window.open failed", err);
      }
      window.location.href = targetUrl;
      return true;
    
  });

  core.define("normalizeTopScoreResponse", function normalizeTopScoreResponse(result) {
      if (!result || typeof result !== "object") return [];
      if (Array.isArray(result.items)) return result.items;
      if (Array.isArray(result.scores)) return result.scores;
      if (Array.isArray(result.data)) return result.data;
      if (Array.isArray(result.data?.items)) return result.data.items;
      if (Array.isArray(result.data?.scores)) return result.data.scores;
      if (Array.isArray(result.data?.data)) return result.data.data;
      return [];
    
  });

  core.define("ensureHallOfFlameLoad", function ensureHallOfFlameLoad(force = false) {
      core.app.hallOfFlame ||= {
        loading: false,
        error: "",
        allTime: [],
        daily: [],
        weekly: [],
        leaderboards: {},
        leaderboardMeta: [],
        loadedAt: 0
      };

      if (core.app.hallOfFlame.loading) return;
      if (!force && core.app.hallOfFlame.loadedAt && Date.now() - core.app.hallOfFlame.loadedAt < 30000) return;

      const api = window.BCBSDC_API;
      if (!api?.loadTopScores) {
        core.app.hallOfFlame.error = "BCBSDC_API.loadTopScores unavailable";
        core.app.hallOfFlame.loading = false;
        return;
      }

      core.app.hallOfFlame.loading = true;
      core.app.hallOfFlame.error = "";

      const leaderboardMeta = (window.BCBSDCArcadeModes?.leaderboardModes?.() || [
        { key: "classic_desktop", label: "CLASSIC DESKTOP", period: "all" },
        { key: "classic_mobile", label: "CLASSIC MOBILE", period: "all" },
        { key: "bud_bunker_desktop", label: "BUD BUNKER DESKTOP", period: "all" },
        { key: "bud_bunker_mobile", label: "BUD BUNKER MOBILE", period: "all" },
        { key: "bug_hunter_desktop", label: "BUG HUNTER DESKTOP", period: "all" },
        { key: "bug_hunter_mobile", label: "BUG HUNTER MOBILE", period: "all" }
      ]);

      Promise.allSettled(leaderboardMeta.map((board) => api.loadTopScores(board.key, 10, board.period || "all"))).then(async (results) => {
        const leaderboards = {};
        const retryAll = [];
        const responseErrors = [];
        results.forEach((entry, index) => {
          const board = leaderboardMeta[index] || {};
          const key = board.key || `board_${index}`;
          if (entry.status === "rejected") {
            responseErrors.push(String(entry.reason?.message || entry.reason || `${key} api failure`));
            leaderboards[key] = [];
            return;
          }
          if (entry.value && entry.value.ok === false) {
            responseErrors.push(String(entry.value.error || entry.value.message || `${key} api error`));
          }
          const rows = core.normalizeTopScoreResponse(entry.value);
          leaderboards[key] = rows;
          if (!rows.length && board.period && board.period !== "all") retryAll.push({ board, index });
        });
        if (retryAll.length) {
          const fallback = await Promise.allSettled(retryAll.map(({ board }) => api.loadTopScores(board.key, 10, "all")));
          fallback.forEach((entry, index) => {
            if (entry.status !== "fulfilled") {
              responseErrors.push(String(entry.reason?.message || entry.reason || "period fallback api failure"));
              return;
            }
            const rows = core.normalizeTopScoreResponse(entry.value);
            if (rows.length) leaderboards[retryAll[index].board.key] = rows;
          });
        }
        // r24 safety net: if an old installation still stores published Classic
        // scores under the generic legacy arcade bucket, show them in the Classic
        // desktop Hall instead of rendering an empty board. The server already
        // aliases this, but this client-side fallback also covers stale endpoints
        // and partially deployed PHP files.
        if (!(leaderboards.classic_desktop || []).length) {
          const legacy = await Promise.allSettled([api.loadTopScores("arcade", 10, "all")]);
          if (legacy[0]?.status === "fulfilled") {
            const rows = core.normalizeTopScoreResponse(legacy[0].value);
            if (rows.length) leaderboards.classic_desktop = rows;
          } else if (legacy[0]?.status === "rejected") {
            responseErrors.push(String(legacy[0].reason?.message || legacy[0].reason || "legacy arcade fallback failed"));
          }
        }
        const totalRows = Object.values(leaderboards).reduce((sum, rows) => sum + (Array.isArray(rows) ? rows.length : 0), 0);
        core.app.hallOfFlame = {
          loading: false,
          error: responseErrors.length ? responseErrors[0].slice(0, 120) : "",
          empty: totalRows <= 0,
          allTime: leaderboards.classic_desktop || [],
          daily: leaderboards.bud_bunker_desktop || [],
          weekly: leaderboards.bug_hunter_desktop || [],
          leaderboards,
          leaderboardMeta,
          loadedAt: Date.now()
        };
      }).catch((err) => {
        core.app.hallOfFlame.loading = false;
        core.app.hallOfFlame.error = String(err?.message || err || "api error");
      });
    
  });

  core.define("refreshRuntimeStatus", function refreshRuntimeStatus() {
      core.app.runtimeStatus ||= {};
      core.app.runtimeStatus.clientVersion = window.CONFIG?.CLIENT_VERSION || window.CONFIG?.VERSION || "unknown";
      core.app.runtimeStatus.apiStatus = window.BCBSDC_API?.BACKEND_URL ? "configured" : "local";
      const status = window.BCBSDC_API?.getApiStatus?.() || {};
      core.app.runtimeStatus.sessionStatus = window.BCBSDC_API?.getSession?.()?.sessionJwt ? "jwt/local" : "guest/local";
      core.app.runtimeStatus.pendingRuns = Number(status.pendingRuns || 0);
      core.app.runtimeStatus.syncMode = status.online === false ? "offline_local" : "online";
      core.app.runtimeStatus.checkedAt = Date.now();

      const api = window.BCBSDC_API;
      if (api?.health) {
        api.health().then((res) => {
          core.app.runtimeStatus.apiStatus = res?.ok === false ? "offline" : "online";
          core.app.runtimeStatus.apiCheckedAt = Date.now();
        }).catch(() => {
          core.app.runtimeStatus.apiStatus = "offline";
          core.app.runtimeStatus.apiCheckedAt = Date.now();
        });
      }

      if (api?.loadInfo) {
        api.loadInfo().then((info) => {
          if (info?.ok) {
            core.app.runtimeStatus.info = info;
            core.app.runtimeStatus.apiStatus = "online";
            core.app.currentEventId = info.currentEventId || info.eventId || core.app.currentEventId;
          }
        }).catch(() => {});
      }


      if (api?.loadProjectStats) {
        const stats = core.app.runtimeStatus.projectStats;
        const now = Date.now();
        const lastStatsAt = Number(stats?.loadedAt || 0);
        const lastAttempt = Number(core.app.runtimeStatus.projectStatsLastAttemptAt || 0);
        if ((!stats || now - lastStatsAt > 60000) && now - lastAttempt > 60000) {
          core.app.runtimeStatus.projectStatsLastAttemptAt = now;
          core.app.runtimeStatus.projectStatsLoading = true;
          api.loadProjectStats().then((res) => {
            if (res?.ok) {
              core.app.runtimeStatus.projectStats = { ...res, loadedAt: Date.now() };
              core.app.runtimeStatus.projectStatsLoading = false;
              core.app.runtimeStatus.projectStatsError = "";
            }
          }).catch((err) => {
            core.app.runtimeStatus.projectStatsLoading = false;
            core.app.runtimeStatus.projectStatsError = String(err?.message || err || "project stats offline");
          });
        }
      }
    
  });

  core.define("openModeWithProfile", function openModeWithProfile(mode) {
      const activeProfile = core.app?.profile || null;
      if (activeProfile?.playerId) {
        core.app.pendingGameMode = mode;
        core.app.selectedProfile = activeProfile;
        Promise.resolve(core.startWithSelectedProfile(core.app, core.renderer)).catch((err) => {
          window.BCBSDCConsole?.warn?.("[PROFILE] active profile start failed", err);
          core.openProfileSelect(core.app, mode);
        });
        return true;
      }
      core.openProfileSelect(core.app, mode);
      return true;
  });

  core.define("openMenuScreen", function openMenuScreen(target) {
      const screenKey = core.normalizeMenuKey(target);

      core.app.scene = Scenes.TITLE;

      core.app.menu = core.app.menu || {};
      core.app.menu.selectedMain = screenKey;
      core.app.menu.activeSubmenu = "";
      core.app.menu.selectedSub = "";

      core.relayoutUI();

      if (screenKey === "scores") {
        core.ensureHallOfFlameLoad(false);
      }

      if (screenKey === "credits") {
        core.refreshRuntimeStatus();
      }

      if (window.BudAmbientFX) {
        const size = core.renderer?.getLayoutSize?.() || { width: window.innerWidth, height: window.innerHeight };
        BudAmbientFX.initMenuIdleFx(
          size.width,
          size.height
        );
      }
    
  });

  core.define("handleTitleButtonAction", function handleTitleButtonAction(button) {
      if (!button) return false;

      const target = String(button.target || button.key || button.label || "").trim();

      /**
       * target: "external:https://..." oder "https://..."
       * Externer Quit-/Exit-Button.
       */
      if (target.startsWith("external:") || /^https?:\/\//i.test(target) || /^www\./i.test(target)) {
        const rawUrl = target.startsWith("external:") ? target.slice("external:".length).trim() : target;
        const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
        return core.confirmExternalRedirect(url, button.label || "EXIT");
      }

      /**
       * target: "submenu:play"
       * Öffnet Untermenü PLAY.
       */
      if (target.startsWith("submenu:")) {
        const submenuKey = target.replace("submenu:", "").trim();
        core.openSubmenu(submenuKey);
        return true;
      }

      /**
       * target: "shop" / "tutorial" / "scores"
       * Öffnet Screen ohne Subbutton-Liste.
       */
      core.openMenuScreen(target);
      return true;
    
  });

  core.define("handleSubButtonAction", function handleSubButtonAction(button) {
      if (!button) return false;

      const target = String(button.target || button.key || button.label || "").trim();
      const selectedMain = core.normalizeMenuKey(core.app.menu?.selectedMain || core.app.menu?.activeSubmenu || "");

      core.app.menu = core.app.menu || {};
      core.app.menu.selectedSub = button.key || button.label || target;

      /**
       * -------------------------------------------------------------------------
       * UNTERMENÜ-WEITERLEITUNG
       * -------------------------------------------------------------------------
       * target: "submenu:daily" öffnet das Daily-Events-Untermenü.
       */
      if (target.startsWith("submenu:")) {
        const submenuKey = target.replace("submenu:", "").trim();
        core.openSubmenu(submenuKey);
        return true;
      }

      /**
       * -------------------------------------------------------------------------
       * LANGUAGE SELECTION
       * -------------------------------------------------------------------------
       * SETTINGS > SPRACHE setzt das aktive Sprachpaket direkt. Keine zentrale
       * Toast-Anzeige, der runde Sprachbutton zeigt den neuen Code sofort.
       */
      if (target.startsWith("language:")) {
        const code = target.replace("language:", "").trim();
        window.BCBSDCLanguage?.setLanguage?.(code, { source: "settings-menu", relayout: false, reloadIntro: true });
        core.relayoutUI?.();
        core.openSubmenu?.("language");
        return true;
      }

      /**
       * -------------------------------------------------------------------------
       * PLAYER PROFILE
       * -------------------------------------------------------------------------
       * PLAY > PLAYER PROFILE nutzt dieselbe Profilauswahl wie ein Run,
       * führt danach aber zur Stats-Seite statt in den Gamescreen.
       */
      if (target === "profile:player" || target === "players") {
        core.openPlayerProfileEntry?.(core.app, core.renderer) || core.openProfileSelect(core.app, "profile");
        return true;
      }

      /**
       * -------------------------------------------------------------------------
       * DAILY INFO SCREENS
       * -------------------------------------------------------------------------
       * Rechtsichere Glücksmechaniken bleiben kostenlose Daily-Mechaniken ohne Einsatz.
       */
      if (target.startsWith("daily:")) {
        const status = window.BCBSDC_API?.getApiStatus?.() || {};
        if (status.online === false || navigator.onLine === false) {
          core.app.runtimeStatus ||= {};
          core.app.runtimeStatus.apiStatus = "offline";
          core.app.runtimeStatus.notice = "Daily Challenges brauchen Online-Verbindung. Campaign/Training bleiben lokal spielbar.";
          core.app.runtimeStatus.noticeUntil = Date.now() + 4200;
          return true;
        }
        const dailyKey = target.replace("daily:", "").trim();
  	  if (  dailyKey === "budsorter" &&	  window.CONFIG?.DAILY_UI?.disableBudSorterButton === true	) {
  		  core.app.runtimeStatus ||= {};
  		  core.app.runtimeStatus.notice = "Bud Sorter wird demnächst aktiviert, seid gespannt.";
  		  core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
  		  return true;
  		}
  	  if (  dailyKey === "terpmatch" &&	  window.CONFIG?.DAILY_UI?.disableTerpMatchButton === true	) {
  		  core.app.runtimeStatus ||= {};
  		  core.app.runtimeStatus.notice = "Das Terp Memory Match wird zur MaryJane 2026 aktiv.";
  		  core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
  		  return true;
  		}
  		 if (  dailyKey === "pesttrapper" &&	  window.CONFIG?.DAILY_UI?.disablePestTrapperButton === true	) {
  		  core.app.runtimeStatus ||= {};
  		  core.app.runtimeStatus.notice = "Der Pest Trapper wird demnächst aktiviert bis dahin fangt euch keine ein!";
  		  core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
  		  return true;
  		}
  		 if (  dailyKey === "daily_drop_control" &&	  window.CONFIG?.DAILY_UI?.disableDailyDropControlButton === true	) {
  		  core.app.runtimeStatus ||= {};
  		  core.app.runtimeStatus.notice = "Bud Sorter wird demnächst aktiviert, seid gespannt.";
  		  core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
  		  return true;
  		}
  		

        if (["spin", "quests", "pesttapper", "pesttrapper", "budsorter", "terpmatch"].includes(dailyKey)) {
          core.openModeWithProfile(dailyKey === "pesttapper" ? "daily_pesttrapper" : `daily_${dailyKey}`);
          return true;
        }

        core.openMenuScreen(`daily_${dailyKey}`);
        return true;
      }

      /**
       * -------------------------------------------------------------------------
       * SPIELMODUS-AUSWAHL
       * -------------------------------------------------------------------------
       * target: "mode:arcade" öffnet Profilselect mit Modus "arcade".
       */
      if (target.startsWith("mode:")) {
        const mode = target.replace("mode:", "").trim();
        if (mode === "infernoevents") {
          core.app.runtimeStatus ||= {};
          core.app.runtimeStatus.notice = "Inferno Events folgt bald mit kommenden Events für Real InfernoHarvest Shop Rewards.";
          core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
          return true;
        }
  	  if(["daily_drop_control"].includes(mode) &&	  window.CONFIG?.DAILY_UI?.disableDailyDropControlButton === true	) {
  		  core.app.runtimeStatus ||= {};
  		  core.app.runtimeStatus.notice = "^Daily Drop Control wird aktiviert wenn der global seed abgesichdert wurde.";
  		  core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
  		  return true;
  		}
  		
        if (["infernoevents", "daily", "dayevents", "daily_drop_control"].includes(mode)) {
          const status = window.BCBSDC_API?.getApiStatus?.() || {};
          if (status.online === false || navigator.onLine === false) {
            core.app.runtimeStatus ||= {};
            core.app.runtimeStatus.apiStatus = "offline";
            core.app.runtimeStatus.notice = "Events/Daily laufen nur online. Campaign und Training sind offline lokal spielbar.";
            core.app.runtimeStatus.noticeUntil = Date.now() + 4200;
            return true;
          }	  
        }
  	  if (mode === "campaign" &&	window.CONFIG?.CAMPAIGN_UI?.disableChapterButton === true		  ) {
  		core.app.runtimeStatus ||= {};
  		core.app.runtimeStatus.notice = "Campaign mode wird bald verfügbar sein .. Gut Ding braucht Weile!.";
  		core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
  		return true;
  	  }

        core.openModeWithProfile(mode);
        return true;
      }

      /**
       * -------------------------------------------------------------------------
       * LEGACY-FALLBACK FÜR PLAY-SUBMENU
       * -------------------------------------------------------------------------
       * Falls ein Button noch keinen mode:-Target besitzt.
       */
      if (selectedMain === "play" || selectedMain === "arcade") {
        const key = core.normalizeMenuKey(button.key || button.label || target);

        if (key === "arcade" || key === "classic") {
          core.openModeWithProfile("arcade_classic");
          return true;
        }

        if (key === "budbunker" || key === "bud_bunker" || key === "budhunter" || key === "bud_hunter") {
          core.openModeWithProfile("arcade_bud_bunker");
          return true;
        }

        if (key === "bughunter" || key === "bug_hunter") {
          core.openModeWithProfile("arcade_bug_hunter");
          return true;
        }

        if (key === "tutorial" || key === "tutoriallevel" || key === "tutorial_level") {
          core.openModeWithProfile("arcade_tutorial");
          return true;
        }

        if (key === "campaign") {
          core.openModeWithProfile("campaign");
          return true;
        }

        if (key === "infernoevents" || key === "dayevents") {
          if (key === "infernoevents") {
            core.app.runtimeStatus ||= {};
            core.app.runtimeStatus.notice = "Inferno Events ist derzeit deaktiviert und folgt mit kommenden Events.";
            core.app.runtimeStatus.noticeUntil = Date.now() + 3200;
            return true;
          }
          const status = window.BCBSDC_API?.getApiStatus?.() || {};
          if (status.online === false || navigator.onLine === false) {
            core.app.runtimeStatus ||= {};
            core.app.runtimeStatus.apiStatus = "offline";
            core.app.runtimeStatus.notice = "Events/Daily laufen nur online. Campaign und Training sind offline lokal spielbar.";
            core.app.runtimeStatus.noticeUntil = Date.now() + 4200;
            return true;
          }
          core.openModeWithProfile(key === "infernoevents" ? "infernoevents" : "dayevents");
          return true;
        }
      }

      /**
       * -------------------------------------------------------------------------
       * SETTINGS-SUBMENU / NORMALE SCREENS
       * -------------------------------------------------------------------------
       * Für Player, Audio/Video, Credits usw.
       */
      core.openMenuScreen(target);
      return true;
    
  });

  core.define("handleInfoButtonAction", function handleInfoButtonAction(button) {
      if (!button) return false;

      const action = String(button.action || "").trim();

      if (action === "play") {
        core.openSubmenu("play");
        return true;
      }

      if (action === "events") {
        core.openSubmenu("daily");
        return true;
      }

      if (action === "hall") {
        core.openMenuScreen("scores");
        return true;
      }

      if (action === "credits") {
        core.openMenuScreen("credits");
        return true;
      }

      if (action === "shop") {
        core.openMenuScreen("shop");
        return true;
      }

      if (action === "shop_external" || action === "shop_product_external") {
        return core.openExternalUrl(window.CONFIG?.SHOP_URL || "https://www.InfernoHarvest.com/shop/");
      }

      if (action === "contact") {
        window.location.href = "mailto:info@infernoharvest.com?subject=BudStorm%20Contact";
        return true;
      }

      return false;
    
  });


})(window);
