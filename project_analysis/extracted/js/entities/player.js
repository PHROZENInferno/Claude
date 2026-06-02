/**
 * player.js
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm - Drop Control
 * Aktiver Player-/Runtime-State.
 *
 * Wichtige Trennung:
 * - profile.js verwaltet lokale Save-Slots / Identität.
 * - player.js verwaltet den aktuell aktiven Spieler im Runtime-State.
 * - Server/PHP bleibt Wahrheit für XP, Seeds, Skills, Premium, Unlocks usw.
 *
 * LocalStorage darf niemals als vertrauenswürdige Quelle für Fortschritt gelten.
 */

window.Player = (() => {
  "use strict";

  /**
   * Aktiver Spieler im laufenden Spiel.
   * Ist null, solange kein Profil gewählt wurde.
   */
  let state = null;

  const LOCAL_PROGRESS_KEY = "bcbsdc_player_progress_v1";

  const MAX_ACCOUNT_LEVEL = 100;

  function visibleNameFrom(name, fallback = "Grower") {
    return window.BCBSDCPlayerNames?.displayName?.(name, fallback) || String(name || fallback).replace(/\s*#\s*\d{4,8}\s*$/, "").trim() || fallback;
  }

  function tagFrom(value, fallback = "0000") {
    return window.BCBSDCPlayerNames?.tagFrom?.(value, fallback) || String(value || fallback).replace(/[^\d]/g, "").slice(0, 4).padStart(4, "0");
  }

  function internalNameFrom(name, tag) {
    return window.BCBSDCPlayerNames?.internalName?.(name, tag) || `${visibleNameFrom(name)}#${tagFrom(tag)}`;
  }

  /**
   * Muss mit server/storage.php::bc_account_xp_for_level() identisch bleiben.
   * Der Wert ist die XP-Anforderung innerhalb des aktuellen Levels, nicht
   * kumulierte Gesamt-XP.
   */
  function accountXpForLevel(level) {
    const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
    return Math.round(500 + safeLevel * 220 + Math.pow(safeLevel, 1.85) * 95);
  }

  /**
   * Normalisiert XP/Level nach Server-Schema.
   * Der Client nutzt das nur für Anzeige/Fallback, nicht als Wahrheit.
   */
  function normalizeAccountProgress(rawLevel, rawXp) {
    let level = Math.max(1, Math.min(MAX_ACCOUNT_LEVEL, Math.floor(Number(rawLevel) || 1)));
    let xp = Math.max(0, Math.floor(Number(rawXp) || 0));

    while (level < MAX_ACCOUNT_LEVEL) {
      const need = accountXpForLevel(level);
      if (xp < need) break;
      xp -= need;
      level += 1;
    }

    if (level >= MAX_ACCOUNT_LEVEL) {
      level = MAX_ACCOUNT_LEVEL;
      xp = Math.min(xp, accountXpForLevel(level));
    }

    return {
      level,
      xp,
      xpNext: accountXpForLevel(level),
      ratio: Math.max(0, Math.min(1, xp / Math.max(1, accountXpForLevel(level))))
    };
  }

  /**
   * Liefert ein UI-fertiges Progressionsobjekt.
   */
  function getLevelInfo() {
    if (!state) {
      return normalizeAccountProgress(1, 0);
    }

    return {
      ...normalizeAccountProgress(state.level, state.xp),
      totalXp: Number(state.totalXp || state.stats?.lifetimeXp || 0),
      seeds: Number(state.seeds || 0),
      terps: Number(state.terps || 0)
    };
  }

  /**
   * Erstellt einen vollständigen leeren Default-State.
   *
   * Diese Werte sind Client-Fallbacks.
   * Sobald der Server synchronisiert wurde, überschreibt applyServerData()
   * die echten Progressionsdaten.
   */
  function emptyState() {
    return {
      /**
       * Lokale Identität.     * playerId kommt nach dem ersten Sync vom Server als bcg_* ID.
     * Der Server speichert intern zusätzlich einen Hash.
       */
      playerId: "",
      name: "",
      tag: "",
      displayName: "",
      nameDetail: "",
      internalDisplayName: "",

      /**
       * Account-Progression.
       * Diese Werte dürfen clientseitig nur angezeigt werden.
       */
      level: 1,
      xp: 0,
      xpNext: accountXpForLevel(1),
      totalXp: 0,

      /**
       * Economy.
       * seeds = kostenlose Upgrade-Währung.
       * terps = zweite Spezial-/Event-Währung.
       */
      seeds: 0,
      terps: 0,

      /**
       * Skilltree.
       * Beispiel:
       * skills.harvest.budValue = 2
       */
      skills: {},

      /**
       * Aktives Loadout.
       * primary = Hauptwaffe
       * passive = passiver Bonus
       * active = aktive Fähigkeit
       */
      loadout: {
        primary: "basic",
        passive: "",
        active: ""
      },

      /**
       * Mehrere Loadout-Slots.
       * Später nutzbar für Presets.
       */
      loadouts: [
        {
          name: "Default",
          primary: "basic",
          passive: "",
          active: ""
        }
      ],

      /**
       * Aktuell gewählter Loadout-Slot.
       */
      activeLoadoutIndex: 0,

      /**
       * Freischaltungen.
       * Steuert, was im Loadout-/Shop-/Skill-UI auswählbar ist.
       */
      unlocks: {
        weapons: ["basic"],
        passives: [],
        actives: [],
        drones: [],
        events: ["budstorm"],
        skins: ["default"],
        uiThemes: ["dark_lab"]
      },

      /**
       * Dauerhafte Spielerstatistik.
       * Wichtig für Achievements, Highscores, "One more run"-Feedback.
       */
      stats: {
        totalRuns: 0,
        totalScore: 0,
        bestScore: 0,
        totalKills: 0,
        totalBuds: 0,
        bestCombo: 0,
        bossesKilled: 0,
        eventsCompleted: 0,
        playtimeMs: 0,
        lifetimeXp: 0,
        highestLevel: 1
      },

      /**
       * Kosmetische Auswahl.
       * Monetarisierungsfreundlich, ohne Pay-to-Win.
       */
      cosmetics: {
        podSkin: "default",
        laserColor: "green",
        droneSkin: "default",
        uiTheme: "dark_lab"
      },

      /**
       * Campaign-/Event-Fortschritt.
       */
      progress: {
        campaignLevel: 1,
        campaignCompleted: false,
        infernoUnlocked: false,
        lastEventPlayed: ""
      },

      /**
       * Premium-Bereich.
       * Wichtig: Premium-Werte dürfen nur serverseitig verändert werden.
       */
      premium: {
        infernoCores: 0,
        ownedPacks: [],
        battlePassLevel: 0
      },

      /**
       * Daily-/Retention-System.
       */
      daily: {
        lastLoginDay: 0,
        streak: 0,
        completedTasks: []
      },

      /**
       * Badge-/Achievement-Anzeige.
       * unlocked wird fuer UI-Feedback gespiegelt; produktive Rewards bleiben
       * serverseitig zu validieren.
       */
      badges: {
        unlocked: [],
        badgeRewards: { xp: 0, seeds: 0, terps: 0 },
        lastUnlocks: []
      },

      /**
       * Zeitpunkt des letzten Server-Syncs.
       */
      lastSync: 0
    };
  }

  function safeParseJson(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function readLocalProgressStore() {
    try {
      return safeParseJson(localStorage.getItem(LOCAL_PROGRESS_KEY) || "{}", {});
    } catch {
      return {};
    }
  }

  function writeLocalProgressStore(store) {
    try {
      localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(store || {}));
    } catch {}
  }

  function sanitizeLocalProgress(raw) {
    const data = raw && typeof raw === "object" ? raw : {};
    const normalized = normalizeAccountProgress(data.level, data.xp);
    const stats = data.stats && typeof data.stats === "object" ? data.stats : {};

    return {
      level: normalized.level,
      xp: normalized.xp,
      xpNext: normalized.xpNext,
      totalXp: Math.max(0, Math.floor(Number(data.totalXp ?? stats.lifetimeXp ?? 0))),
      seeds: Math.max(0, Math.floor(Number(data.seeds || 0))),
      terps: Math.max(0, Math.floor(Number(data.terps || 0))),
      daily: data.daily && typeof data.daily === "object" ? data.daily : null,
      stats: {
        lifetimeXp: Math.max(0, Math.floor(Number(stats.lifetimeXp ?? data.totalXp ?? 0))),
        highestLevel: Math.max(1, Math.floor(Number(stats.highestLevel || normalized.level || 1))),
        totalRuns: Math.max(0, Math.floor(Number(stats.totalRuns || 0))),
        totalScore: Math.max(0, Math.floor(Number(stats.totalScore || 0))),
        bestScore: Math.max(0, Math.floor(Number(stats.bestScore || 0))),
        totalKills: Math.max(0, Math.floor(Number(stats.totalKills || 0))),
        totalBuds: Math.max(0, Math.floor(Number(stats.totalBuds || 0))),
        bestCombo: Math.max(0, Math.floor(Number(stats.bestCombo || 0))),
        playtimeMs: Math.max(0, Math.floor(Number(stats.playtimeMs || 0)))
      },
      progress: data.progress && typeof data.progress === "object" ? {
        campaignLevel: Math.max(1, Math.floor(Number(data.progress.campaignLevel || 1))),
        campaignCompleted: data.progress.campaignCompleted === true,
        campaignStars: data.progress.campaignStars && typeof data.progress.campaignStars === "object" ? data.progress.campaignStars : {},
        lastCampaignLevel: Math.max(0, Math.floor(Number(data.progress.lastCampaignLevel || 0))),
        lastCampaignStars: Math.max(0, Math.min(3, Math.floor(Number(data.progress.lastCampaignStars || 0))))
      } : null,
      badges: data.badges && typeof data.badges === "object" ? {
        unlockedLocal: Array.isArray(data.badges.unlockedLocal) ? data.badges.unlockedLocal.slice(0, 500) : [],
        unlockedVerified: Array.isArray(data.badges.unlockedVerified) ? data.badges.unlockedVerified.slice(0, 500) : []
      } : null,
      syncState: data.syncState || "local",
      verified: data.verified === true,
      updatedAt: Math.max(0, Number(data.updatedAt || 0))
    };
  }

  function loadLocalProgress(playerId) {
    const pid = String(playerId || "").trim();
    if (!pid) return null;
    const store = readLocalProgressStore();
    return sanitizeLocalProgress(store[pid]);
  }

  function saveLocalProgress(playerId = state?.playerId) {
    const pid = String(playerId || "").trim();
    if (!pid || !state) return;
    const store = readLocalProgressStore();
    store[pid] = sanitizeLocalProgress({
      level: state.level,
      xp: state.xp,
      xpNext: state.xpNext,
      totalXp: state.totalXp,
      seeds: state.seeds,
      terps: state.terps,
      daily: state.daily,
      stats: state.stats,
      progress: state.progress,
      badges: state.badges,
      syncState: state.syncState || "local",
      verified: state.verified === true,
      updatedAt: Date.now()
    });
    writeLocalProgressStore(store);
  }

  function migrateLocalProgress(oldPlayerId, newPlayerId) {
    const oldId = String(oldPlayerId || "").trim();
    const newId = String(newPlayerId || "").trim();
    if (!oldId || !newId || oldId === newId) return;
    const store = readLocalProgressStore();
    const oldData = store[oldId];
    if (!oldData) return;
    const next = sanitizeLocalProgress({ ...(store[newId] || {}), ...oldData, updatedAt: Date.now() });
    store[newId] = next;
    delete store[oldId];
    writeLocalProgressStore(store);
  }

  function applyCachedProgressToState(playerId) {
    if (!state) return;
    const cached = loadLocalProgress(playerId);
    if (!cached || !cached.updatedAt) return;
    state.level = cached.level;
    state.xp = cached.xp;
    state.xpNext = cached.xpNext;
    state.totalXp = cached.totalXp;
    state.seeds = cached.seeds;
    state.terps = cached.terps;
    if (cached.daily) state.daily = cached.daily;
    if (cached.progress) state.progress = { ...(state.progress || {}), ...cached.progress };
    if (cached.badges) state.badges = { ...(state.badges || {}), ...cached.badges };
    state.syncState = cached.syncState || "local";
    state.verified = cached.verified === true;
    state.stats = state.stats && typeof state.stats === "object" ? state.stats : {};
    state.stats.lifetimeXp = Math.max(Number(state.stats.lifetimeXp || 0), Number(cached.stats?.lifetimeXp || cached.totalXp || 0));
    state.stats.highestLevel = Math.max(Number(state.stats.highestLevel || 1), Number(cached.stats?.highestLevel || cached.level || 1));
    for (const key of ["totalRuns", "totalScore", "bestScore", "totalKills", "totalBuds", "bestCombo", "playtimeMs"]) {
      state.stats[key] = Math.max(Number(state.stats[key] || 0), Number(cached.stats?.[key] || 0));
    }
  }

  function applyLocalReward(reward = {}) {
    if (!state || !reward || typeof reward !== "object") return null;

    const xp = Math.max(0, Math.floor(Number(reward.xp || (reward.type === "xp" ? reward.amount : 0) || 0)));
    const seeds = Math.max(0, Math.floor(Number(reward.seeds || (reward.type === "seeds" ? reward.amount : 0) || 0)));
    const terps = Math.max(0, Math.floor(Number(reward.terps || (reward.type === "terps" ? reward.amount : 0) || 0)));

    const progress = normalizeAccountProgress(state.level, Number(state.xp || 0) + xp);
    state.level = progress.level;
    state.xp = progress.xp;
    state.xpNext = progress.xpNext;
    state.totalXp = Math.max(0, Number(state.totalXp || 0) + xp);
    state.seeds = Math.max(0, Number(state.seeds || 0) + seeds);
    state.terps = Math.max(0, Number(state.terps || 0) + terps);
    state.stats = state.stats && typeof state.stats === "object" ? state.stats : {};
    state.stats.lifetimeXp = Math.max(0, Number(state.stats.lifetimeXp || 0) + xp);
    state.stats.highestLevel = Math.max(Number(state.stats.highestLevel || 1), Number(state.level || 1));
    state.daily = state.daily && typeof state.daily === "object" ? state.daily : { lastLoginDay: 0, streak: 0, completedTasks: [] };
    state.syncState = "synced";
    state.verified = true;
    state.lastSync = Date.now();
    if (!state.remoteOnly) saveLocalProgress();
    return state;
  }

  /**
   * Setzt den aktiven Spieler anhand eines lokalen Save-Slots.
   *
   * Diese Funktion lädt noch KEINE echten Progressionsdaten.
   * Danach sollte syncFromServer() aufgerufen werden.
   *
   * @param {object} profile Profil aus PlayerProfile.
   */
  function setProfile(profile) {
    state = emptyState();

    state.playerId = profile.playerId || "";
    state.name = visibleNameFrom(profile.playerName || profile.displayName || "Grower");
    state.tag = tagFrom(profile.playerTag || profile.tag || profile.displayName || "0000");
    state.displayName = visibleNameFrom(profile.displayName || state.name);
    state.nameDetail = window.BCBSDCPlayerNames?.nameDetail?.(state) || `#${state.tag}`;
    state.internalDisplayName = internalNameFrom(state.name, state.tag);
    state.remoteOnly = profile.remoteOnly === true;
    if (!state.remoteOnly) applyCachedProgressToState(state.playerId);
  }

  /**
   * Wendet Serverdaten auf den aktiven Player-State an.
   *
   * Das ist die zentrale Stelle, an der echte XP, Seeds, Skills,
   * Unlocks, Cosmetics und Progression in den Client gespiegelt werden.
   *
   * Wichtig:
   * Diese Funktion addiert nichts.
   * Sie übernimmt nur den autoritativen Serverstand.
   *
   * @param {object} serverData Profilantwort von /api/profiles/sync.
   */
  function applyServerData(serverData) {
    if (!state || !serverData) return;

    /**
     * Anzeige-Identität.
     */
    state.playerId = serverData.playerId ?? state.playerId;
    state.name = visibleNameFrom(serverData.playerName ?? serverData.displayName ?? state.name);
    state.tag = tagFrom(serverData.playerTag ?? serverData.tag ?? serverData.displayName ?? state.tag);
    state.displayName = visibleNameFrom(serverData.displayName ?? state.name);
    state.nameDetail = window.BCBSDCPlayerNames?.nameDetail?.(state) || `#${state.tag}`;
    state.internalDisplayName = internalNameFrom(state.name, state.tag);

    /**
     * Account-Progression.
     */
    state.level = serverData.level ?? state.level;
    state.xp = serverData.xp ?? state.xp;
    state.xpNext = serverData.xpNext ?? state.xpNext;
    state.totalXp = serverData.totalXp ?? serverData.stats?.lifetimeXp ?? state.totalXp;

    /**
     * Economy.
     */
    state.seeds = serverData.seeds ?? state.seeds;
    state.terps = serverData.terps ?? state.terps;

    /**
     * Skilltree.
     */
    state.skills = serverData.skills ?? state.skills;

    /**
     * Loadout-System.
     */
    state.loadout = serverData.loadout ?? state.loadout;
    state.loadouts = serverData.loadouts ?? state.loadouts;
    state.activeLoadoutIndex =
      serverData.activeLoadoutIndex ?? state.activeLoadoutIndex;

    /**
     * Unlocks und Meta-Systeme.
     */
    state.unlocks = serverData.unlocks ?? state.unlocks;
    state.stats = serverData.stats ?? state.stats;
    state.cosmetics = serverData.cosmetics ?? state.cosmetics;
    state.progress = serverData.progress ?? state.progress;
    state.premium = serverData.premium ?? state.premium;
    state.daily = serverData.daily ?? state.daily;
    state.badges = serverData.badges ?? state.badges;

    const normalized = normalizeAccountProgress(state.level, state.xp);
    state.level = normalized.level;
    state.xp = normalized.xp;
    state.xpNext = normalized.xpNext;

    if (!state.stats || typeof state.stats !== "object") state.stats = {};
    state.stats.lifetimeXp = Number(state.stats.lifetimeXp || state.totalXp || 0);
    state.stats.highestLevel = Math.max(Number(state.stats.highestLevel || 1), state.level);

    state.lastSync = Date.now();
    saveLocalProgress();
  }

  /**
   * Gibt den aktuellen Player-State zurück.
   * Kann null sein.
   */
  function get() {
    return state;
  }

  /**
   * Gibt den aktuellen Player-State zurück oder wirft Fehler.
   * Für Stellen verwenden, an denen ein Player zwingend existieren muss.
   */
  function require() {
    if (!state) {
      throw new Error("[PLAYER] Not initialized");
    }

    return state;
  }

  /**
   * Prüft, ob ein aktiver Spieler gesetzt ist.
   */
  function hasActivePlayer() {
    return Boolean(state?.playerId);
  }

  /**
   * Gibt den Anzeigenamen zurück.
   */
  function getDisplayName() {
    return visibleNameFrom(state?.displayName || state?.name || "Grower");
  }

  function getInternalDisplayName() {
    return state?.internalDisplayName || internalNameFrom(state?.name || "Grower", state?.tag || "0000");
  }

  function getNameDetail() {
    return state?.nameDetail || window.BCBSDCPlayerNames?.nameDetail?.(state || {}) || "#0000";
  }

  /**
   * Gibt das aktive Loadout zurück.
   *
   * Fallback:
   * - zuerst loadouts[activeLoadoutIndex]
   * - danach loadout
   * - sonst null
   */
  function getActiveLoadout() {
    if (!state) return null;

    if (
      Array.isArray(state.loadouts) &&
      state.loadouts[state.activeLoadoutIndex]
    ) {
      return state.loadouts[state.activeLoadoutIndex];
    }

    return state.loadout || null;
  }


  function applyLocalRunResult(result = {}) {
    if (!state || !result || typeof result !== "object") return null;
    const score = Math.max(0, Math.floor(Number(result.score || 0)));
    const kills = Math.max(0, Math.floor(Number(result.kills || result.enemiesKilled || 0)));
    const buds = Math.max(0, Math.floor(Number(result.buds || result.dropsCollected || 0)));
    const combo = Math.max(0, Math.floor(Number(result.comboMax || result.combo || 0)));
    const timeMs = Math.max(0, Math.floor(Number(result.timeMs || 0)));

    state.stats = state.stats && typeof state.stats === "object" ? state.stats : {};
    state.stats.totalRuns = Math.max(0, Number(state.stats.totalRuns || 0) + 1);
    state.stats.totalScore = Math.max(0, Number(state.stats.totalScore || 0) + score);
    state.stats.bestScore = Math.max(Number(state.stats.bestScore || 0), score);
    state.stats.totalKills = Math.max(0, Number(state.stats.totalKills || 0) + kills);
    state.stats.totalBuds = Math.max(0, Number(state.stats.totalBuds || 0) + buds);
    state.stats.bestCombo = Math.max(Number(state.stats.bestCombo || 0), combo);
    state.stats.playtimeMs = Math.max(0, Number(state.stats.playtimeMs || 0) + timeMs);

    if (result.mode === "campaign" || result.campaignMode) {
      state.progress = state.progress && typeof state.progress === "object" ? state.progress : { campaignLevel: 1 };
      const submitted = Math.max(1, Math.floor(Number(result.campaignLevel || state.progress.campaignLevel || 1)));
      const stars = Math.max(0, Math.min(3, Math.floor(Number(result.missionStars || 0))));
      const starMap = state.progress.campaignStars && typeof state.progress.campaignStars === "object" ? state.progress.campaignStars : {};
      starMap[String(submitted)] = Math.max(Number(starMap[String(submitted)] || 0), stars);
      state.progress.campaignStars = starMap;
      state.progress.lastCampaignLevel = submitted;
      state.progress.lastCampaignStars = stars;
      if (result.missionSuccess === true) {
        state.progress.campaignLevel = Math.max(Number(state.progress.campaignLevel || 1), Math.min(130, submitted + 1));
        state.progress.campaignCompleted = submitted >= 130;
      }
    }

    state.syncState = "localPending";
    state.verified = false;
    state.lastSync = Date.now();
    saveLocalProgress();
    return state;
  }

  /**
   * Synchronisiert den aktiven Spieler mit dem Server.
   *
   * Ablauf:
   * - sendet playerId, playerName, playerTag an /api/profiles/sync
   * - Server erstellt/lädt Profil
   * - Server gibt autoritativen Fortschritt zurück
   * - Client übernimmt diesen Stand
   *
   * Wichtig:
   * Der Client sendet KEINE XP/Seeds/Skills an den Server.
   */
  async function syncFromServer() {
    if (!state?.playerId || !window.BCBSDC_API?.syncProfile) {
      window.BCBSDCConsole.warn("[PLAYER] Sync nicht möglich: playerId oder API fehlt.");
      return null;
    }

    const res = await BCBSDC_API.syncProfile({
      playerId: state.playerId,
      playerName: state.name,
      playerTag: state.tag
    });

    if (res?.ok && res.profile) {
      const oldPlayerId = state.playerId;
      applyServerData(res.profile);
      migrateLocalProgress(oldPlayerId, res.profile.playerId);
      window.PlayerProfile?.updateFromServer?.(oldPlayerId, res.profile);
      return state;
    }

    window.BCBSDCConsole.warn("[PLAYER] Server-Sync fehlgeschlagen:", res);
    return null;
  }

  /**
   * Löscht den aktiven Runtime-Player.
   * Lokale Profile aus profile.js werden dadurch NICHT gelöscht.
   */
  function clear() {
    state = null;
  }

  return {
    emptyState,
    accountXpForLevel,
    normalizeAccountProgress,
    getLevelInfo,

    setProfile,
    applyServerData,
    applyLocalReward,
    applyLocalRunResult,
    saveLocalProgress,
    syncFromServer,

    get,
    require,
    clear,

    hasActivePlayer,
    getDisplayName,
    getActiveLoadout
  };
})();