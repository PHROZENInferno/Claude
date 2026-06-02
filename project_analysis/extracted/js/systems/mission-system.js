// mission-system
(function attachmissionsystem(global) {
  "use strict";

  /**
   * Campaign mission resolution and run spawn-profile configuration
   * Auto-split from the former monolithic systems.js.
   */

  function endRun(...args) {
    const result = global.Systems?.endRun?.(...args);
    return result && typeof result.catch === "function" ? result : Promise.resolve(result);
  }

function getCampaignMaxMission() {
    return Math.max(1, Math.floor(Number(window.CONFIG?.CAMPAIGN_UI?.totalMissions || 130)));
  }


function clampCampaignLevel(value) {
    const n = Math.floor(Number(value) || 1);
    return Math.max(1, Math.min(getCampaignMaxMission(), n));
  }


function getCampaignLevel(app) {
    const progress = app?.profile?.progress || app?.player?.progress || window.Player?.get?.()?.progress || {};
    return clampCampaignLevel(app?.campaignLevel || progress.campaignLevel || 1);
  }


function getCampaignDefinitionForMission(mission) {
    const chapters = Array.isArray(window.CONFIG?.CAMPAIGN_UI?.chapters) ? window.CONFIG.CAMPAIGN_UI.chapters : [];
    for (let i = chapters.length - 1; i >= 0; i -= 1) {
      const chapter = chapters[i];
      const firstMission = Math.max(1, Math.floor(Number(chapter?.firstMission || 1)));
      if (mission >= firstMission) return chapter;
    }
    return { index: 1, firstMission: 1, missionCount: 24, label: "CHAPTER I" };
  }


function getCampaignMission(level) {
    const mission = clampCampaignLevel(level);
    const chapter = getCampaignDefinitionForMission(mission);
    const chapterIndex = Math.max(1, Math.floor(Number(chapter.index || 1)));
    const step = Math.max(1, mission - Math.max(1, Math.floor(Number(chapter.firstMission || 1))) + 1);
    const chapterNames = [
      "Storm Control Protocol",
      "Protocol II: Root Signal",
      "Protocol III: Static Bloom",
      "Protocol IV: Black Canopy",
      "Protocol V: Thunder Lattice",
      "Protocol VI: Final Countdown"
    ];
    const buds = 18 + mission * 4 + step * 3;
    const kills = Math.max(2, Math.floor(2 + mission * 0.55 + step * 0.6));
    const survive = Math.min(95, 18 + Math.floor(mission * 0.75));
    const par = Math.max(survive + 8, Math.min(140, survive + 28 - Math.floor(mission / 8)));
    const chapterName = chapterNames[chapterIndex - 1] || chapter.label || "Storm Control Protocol";
    const chapterKey = `chapter${chapterIndex}`;
    const localLevel = Math.max(1, step);
    const chapterEvents = window.CONFIG?.BOSSES?.chapterEvents?.[chapterKey] || {};
    const mainEventDef = chapterEvents?.mainLevels?.[localLevel] || null;
    const legacyBossKey = window.CONFIG?.BOSSES?.missions?.[mission] || null;
    const bossKey = mainEventDef?.boss || legacyBossKey || null;
    const bossDef = bossKey ? window.CONFIG?.BOSSES?.definitions?.[bossKey] : null;
    const eventLabel = mainEventDef?.label || "";
    const eventType = mainEventDef?.type || null;
    const specialBranches = Object.values(chapterEvents?.specialBranches || {})
      .filter((def) => Number(def?.unlockAfterLevel || 0) === localLevel)
      .map((def) => ({ ...def }));
    let name = `Mission ${mission}: ${chapterName} ${chapterIndex}.${step}`;
    if (eventLabel) {
      name = `Level ${localLevel}: ${eventLabel}`;
    } else if (bossDef) {
      name = `Boss ${mission}: ${bossDef.label}`;
    }
    return {
      level: mission,
      mainLevel: localLevel,
      chapterKey,
      chapter: chapterName,
      chapterIndex,
      step,
      name,
      objectives: { buds, kills, survive, par },
      difficulty: 0.85 + mission * 0.075,
      eventType,
      event: mainEventDef ? { ...mainEventDef } : null,
      specialBranches,
      boss: bossDef ? { ...bossDef, encounter: mainEventDef?.encounter || null, eventType } : null
    };
  }


function hashMissionState(value) {
    const text = JSON.stringify(value || {});
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

function buildCampaignMissionKey(mission) {
    const objectives = mission?.objectives || {};
    return `campaign-v1.3.5:${mission?.level || 1}:${hashMissionState({ level: mission?.level, step: mission?.step, objectives })}`;
  }

function createCampaignMissionState(app, mission) {
    const objectives = { ...(mission?.objectives || {}) };
    return {
      schema: "campaign-mission-state-v1.3.5",
      missionKey: buildCampaignMissionKey(mission),
      level: Math.max(1, Math.floor(Number(mission?.level || 1))),
      chapterKey: mission?.chapterKey || "",
      name: mission?.name || `Mission ${mission?.level || 1}`,
      objectives,
      startedAt: Date.now(),
      status: { buds: 0, budsTarget: objectives.buds || 0, kills: 0, killsTarget: objectives.kills || 0, survive: 0, surviveTarget: objectives.survive || 0, par: objectives.par || 0, complete: false },
      counters: { buds: 0, kills: 0, seconds: 0, score: 0, damageTaken: 0, chainBreaks: 0 },
      complete: false,
      completedAt: 0
    };
  }

function missionStatusFromRun(app, objectives) {
    const o = objectives || app?.run?.missionObjectives || {};
    const buds = Math.floor(app?.run?.dropsCollected || app?.run?.scoreBuds || 0);
    const kills = Math.floor(app?.run?.scoreKills || app?.run?.enemiesKilled || 0);
    const survive = Math.floor(app?.run?.elapsed || 0);
    return {
      buds,
      budsTarget: Math.floor(Number(o.buds || 0)),
      kills,
      killsTarget: Math.floor(Number(o.kills || 0)),
      survive,
      surviveTarget: Math.floor(Number(o.survive || 0)),
      par: Math.floor(Number(o.par || 0)),
      complete: buds >= Number(o.buds || 0) && kills >= Number(o.kills || 0) && survive >= Number(o.survive || 0)
    };
  }

function updateCampaignMissionState(app) {
    if (!app?.run?.campaignMode) return null;
    const state = app.run.missionState && typeof app.run.missionState === "object"
      ? app.run.missionState
      : createCampaignMissionState(app, getCampaignMission(app.run.campaignLevel || getCampaignLevel(app)));
    const status = missionStatusFromRun(app, state.objectives || app.run.missionObjectives || {});
    state.status = status;
    state.counters = {
      buds: status.buds,
      kills: status.kills,
      seconds: status.survive,
      score: Math.floor(app.run.scoreTotal || 0),
      damageTaken: Math.floor(app.run.damageTaken || 0),
      chainBreaks: Math.floor(app.run.chainBreaks || 0)
    };
    if (status.complete && !state.complete) {
      state.complete = true;
      state.completedAt = Date.now();
    }
    app.run.missionState = state;
    app.run.missionObjectiveStatus = status;
    return state;
  }

function getMissionSubmitPayload(app) {
    const state = updateCampaignMissionState(app);
    if (!state) return null;
    return {
      schema: state.schema,
      missionKey: state.missionKey,
      level: state.level,
      chapterKey: state.chapterKey,
      objectives: state.objectives,
      status: state.status,
      counters: state.counters,
      complete: state.complete === true,
      startedAt: state.startedAt,
      completedAt: state.completedAt || 0
    };
  }


function refreshMissionStatus(app) {
    if (!app?.run?.campaignMode || !app.run.missionObjectives) return null;
    const state = updateCampaignMissionState(app);
    app.run.missionSuccess = state?.complete === true;
    return state?.status || null;
  }


function calculateMissionStars(app) {
    if (!app?.run?.campaignMode) return 0;
    const state = updateCampaignMissionState(app);
    if (!state?.complete) return 0;
    const status = state.status || {};
    const o = state.objectives || app.run.missionObjectives || {};
    let stars = 1;
    if ((state.counters?.damageTaken || app.run.damageTaken || 0) === 0) stars += 1;
    if (Number(status.survive || 0) <= Number(o.par || status.par || 0)) stars += 1;
    return Math.max(1, Math.min(3, stars));
  }


function calculateMissionRank(app) {
    const stars = Math.max(0, Math.min(3, Math.floor(Number(app.run?.missionStars || 0))));
    if (stars < 3) return `${stars} STAR`;
    const noDamage = (app.run?.damageTaken || 0) === 0;
    const perfectChain = app.run?.perfectChainBroken !== true;
    if (!(noDamage || perfectChain)) return "3 STAR";
    const mode = String(app.run?.mode || "").toLowerCase();
    if (mode.includes("nightmare")) return "NIGHTMARE-RANK";
    if (mode.includes("inferno")) return "INFERNO-RANK";
    return "S-RANK";
  }


function getUtcDateKey(date = new Date()) {
    return date.toISOString().slice(0, 10);
  }


function isSeededEventMode(mode) {
    return /daily|event|inferno/.test(String(mode || "").toLowerCase());
  }


function rotateChoices(list, offset, count) {
    const source = Array.isArray(list) && list.length ? list : [];
    const out = [];
    if (!source.length) return out;

    for (let i = 0; i < count; i += 1) {
      out.push(source[(offset + i) % source.length]);
    }

    return out;
  }


function pickCampaignEnemyKey1985(level, role = "early") {
    const current = Math.max(1, Number(level || 1));
    if (role === "early") {
      if (current >= 108) return "nullSignalDrone";
      if (current >= 96) return "infernoMicrodrone";
      if (current >= 82) return "shieldedCyberDrone";
      if (current >= 70) return "voidNeedleMite";
      if (current >= 58) return "bloomCoreParasite";
      if (current >= 46) return "warpwingPest";
      if (current >= 34) return "crystalCarapace";
      if (current >= 22) return "whiteflySwarm";
      if (current >= 12) return "leafMinerFly";
      return current >= 5 ? "thrips" : "spiderMite";
    }
    if (role === "support") {
      if (current >= 118) return "rotorGuardDrone";
      if (current >= 102) return "aquaPulseMaggot";
      if (current >= 88) return "teslaDrone";
      if (current >= 74) return "hollowShellParasite";
      if (current >= 62) return "resinMawGrub";
      if (current >= 50) return "needleDashWasp";
      if (current >= 38) return "scaleInsect";
      if (current >= 26) return "aphidSwarm";
      return current >= 7 ? "mealybug" : "fungusGnat";
    }
    if (current >= 124) return "infernoMicrodrone";
    if (current >= 112) return "nullSignalDrone";
    if (current >= 98) return "nanoHunterDrone";
    if (current >= 84) return "thornEggCrawler";
    if (current >= 72) return "petalThornImp";
    if (current >= 60) return "riftSkaterDronebug";
    if (current >= 48) return "hornetRaider";
    if (current >= 36) return "ironHuskGrub";
    if (current >= 24) return "glasswingFlyby";
    return current >= 10 ? "hornetRaider" : current >= 7 ? "mealybug" : "fungusGnat";
  }

function buildCampaignMissionScript(mission) {
    const level = Math.max(1, Number(mission?.level || 1));
    const step = Math.max(1, Number(mission?.step || 1));
    const earlyEnemyKey = pickCampaignEnemyKey1985(level, "early");
    const supportEnemyKey = pickCampaignEnemyKey1985(level, "support");
    const lateEnemyKey = pickCampaignEnemyKey1985(level, "late");

    return {
      name: mission?.name || `Mission ${level}`,
      budgetMode: "mission_script_plus_spawn_budget",
      dropBursts: [
        { at: 2.8, type: "bud" },
        { at: 7.5, type: "dryBud" },
        { at: 13.0 + step * 0.15, type: "weapons" },
        { at: 21.0 + step * 0.18, type: "drone" },
        { at: 28.0 + step * 0.16, type: "weapons" },
        { at: 31.0 + step * 0.12, type: "shield" },
        { at: 39.0 + step * 0.20, type: "drone" },
        { at: 47.0 + step * 0.18, type: "weapons" }
      ],
      enemyBursts: [
        { at: Math.max(8, 12 - level * 0.035), key: earlyEnemyKey },
        { at: 24 + step * 0.22, key: supportEnemyKey },
        { at: 42 + step * 0.18, key: lateEnemyKey }
      ]
    };
  }


function buildCampaignSpawnProfile(mission) {
    const level = Math.max(1, Number(mission?.level || 1));
    const weaponPool = [
      { key: "sprayer", label: "Sprayer" },
      { key: "flamethrower", label: "Flame" },
      { key: "tesla", label: "Tesla" },
      { key: "laser", label: "Laser" }
    ];
    const dronePool = ["atk", "def"];
    const weaponChoices = rotateChoices(weaponPool, level % weaponPool.length, 3)
      .filter((item, idx, arr) => arr.findIndex((x) => x?.key === item?.key) === idx)
      .slice(0, 3);
    const droneChoices = dronePool.filter((item, idx, arr) => arr.indexOf(item) === idx).slice(0, 2);

    return {
      mode: "campaign",
      profileType: "campaign_mission_script_budget",
      budgetMode: "mission_script_plus_spawn_budget",
      seeded: false,
      seed: "",
      missionLevel: level,
      missionScript: buildCampaignMissionScript(mission),
      spawnBudget: {
        waveMul: 0.92 + Math.min(0.42, level * 0.004),
        waveAdd: Math.min(3, Math.floor(level / 42)),
        enemyMaxAdd: Math.min(5, Math.floor(level / 28)),
        specialMul: 1,
        enemyFamilyBias: {
          standard_growbox: 1.00,
          horizontal_flyby: 1.00 + Math.min(0.34, level / 220),
          organic: level >= 30 ? 1.00 + Math.min(0.28, level / 260) : 0.72,
          mutated: level >= 34 ? 1.00 + Math.min(0.38, level / 240) : 0.62,
          cyber_drone: level >= 70 ? 1.00 + Math.min(0.45, level / 230) : 0.48,
          raider_special: level >= 40 ? 1.04 : 0.70
        }
      },
      weaponSelection: {
        slots: 3,
        remaining: 3,
        choices: weaponChoices,
        selected: []
      },
      droneSelection: {
        slots: 2,
        remaining: 2,
        choices: droneChoices,
        selected: []
      },
      dropBias: {
        weapons: 1.15,
        drone: 1.10,
        shield: 1.06
      }
    };
  }


function buildDailyEventSpawnProfile(app, mode) {
    const eventId = window.CONFIG?.CURRENT_EVENT_ID || "daily";
    const dayKey = String(app?.run?.dailyLabel || getUtcDateKey());
    const seed = String(app?.run?.dailySeed || `${mode}:${eventId}:${dayKey}`);

    if (app?.run) {
      app.run.dailyMode = true;
      app.run.dailySeed = seed;
      app.run.dailyLabel = dayKey;
    }

    return {
      mode,
      profileType: "daily_event_seeded_profile",
      budgetMode: "seeded_spawn_profile_budget",
      seeded: true,
      seed,
      seedLabel: dayKey,
      rngState: 0,
      spawnBudget: {
        waveMul: 1,
        waveAdd: 0,
        enemyMaxAdd: 1,
        specialMul: 1
      },
      dropBias: {
        bud: 1,
        dryBud: 1.12,
        moldBud: 1.06,
        shield: 0.92,
        weapons: 1.0,
        drone: 1.0
      }
    };
  }


function buildArcadeSpawnProfile(mode = "arcade") {
    return {
      mode,
      profileType: "arcade_dynamic_budget",
      budgetMode: "dynamic_spawn_budget",
      seeded: false,
      seed: "",
      spawnBudget: {
        waveMul: 1,
        waveAdd: 0,
        enemyMaxAdd: 0,
        specialMul: 1
      },
      dropBias: {}
    };
  }


function configureSpawnProfile(app) {
    if (!app?.run) return null;

    const mode = String(app.gameMode || app.run.mode || "arcade").toLowerCase();
    app.run.mode = mode;

    if (mode === "campaign" || app.run.campaignMode) {
      const mission = getCampaignMission(app.run.campaignLevel || getCampaignLevel(app));
      app.run.spawnProfile = buildCampaignSpawnProfile(mission);
      applyCampaignLoadoutToSpawnProfile(app);
      return app.run.spawnProfile;
    }

    if (isSeededEventMode(mode)) {
      app.run.spawnProfile = buildDailyEventSpawnProfile(app, mode);
      return app.run.spawnProfile;
    }

    app.run.dailyMode = false;
    app.run.dailySeed = "";
    app.run.dailyLabel = "";
    app.run.spawnProfile = buildArcadeSpawnProfile(mode || "arcade");
    return app.run.spawnProfile;
  }


function configureCampaignRun(app) {
    if (!app?.run || app.gameMode !== "campaign") return;
    const mission = getCampaignMission(getCampaignLevel(app));
    const cfg = window.CONFIG?.CAMPAIGN || {};
    app.campaignLevel = mission.level;
    app.run.campaignMode = true;
    app.run.campaignLevel = mission.level;
    app.run.campaignChapter = mission.chapter;
    app.run.missionName = mission.name;
    app.run.missionObjectives = mission.objectives;
    app.run.missionState = createCampaignMissionState(app, mission);
    app.run.missionObjectiveStatus = null;
    app.run.missionSuccess = false;
    app.run.missionFailed = false;
    app.run.missionStars = 0;
    app.run.missionRank = "";
    app.run.missionDifficulty = mission.difficulty;
    app.run.activeBoss = mission.boss ? { ...mission.boss, spawned: false, hp: 1, hpMax: 1 } : null;
    app.run.lives = Math.max(1, Number(cfg.LIVES_START || 3));
    app.run.maxLives = Math.max(app.run.lives, Number(cfg.LIVES_MAX || 7));
    app.run.spawnClock = Math.max(0.22, 0.62 - mission.level * 0.0035);
    app.run.spawnTimer = app.run.spawnClock;
    app.run.enemySpawnClock = Math.max(0.45, 1.7 - mission.level * 0.009);
    app.run.enemySpawnTimer = Math.min(app.run.enemySpawnClock, 0.85);
    app.run.nextLevelAt = Math.max(18, 32 - Math.floor(mission.level / 8));
    app.run.difficulty = mission.difficulty;
    applyCampaignLoadoutToSpawnProfile(app);
    refreshMissionStatus(app);
  }


function applyCampaignLoadoutToSpawnProfile(app) {
    if (!app?.run?.spawnProfile || app.run.spawnProfile.mode !== "campaign") return;
    const loadout = app.campaignLoadout || { weaponSlots: [], droneSlots: [] };
    const chosenWeapons = (loadout.weaponSlots || []).filter(Boolean).slice(0, 3).map((key) => ({ key, label: String(key).toUpperCase() }));
    const chosenDrones = (loadout.droneSlots || []).filter(Boolean).slice(0, 2);
    if (app.run.spawnProfile.weaponSelection) {
      app.run.spawnProfile.weaponSelection.choices = chosenWeapons.length ? chosenWeapons : app.run.spawnProfile.weaponSelection.choices;
      app.run.spawnProfile.weaponSelection.slots = 3;
      app.run.spawnProfile.weaponSelection.remaining = 3;
      app.run.spawnProfile.weaponSelection.selected = [];
    }
    if (app.run.spawnProfile.droneSelection) {
      app.run.spawnProfile.droneSelection.choices = chosenDrones.length ? chosenDrones : app.run.spawnProfile.droneSelection.choices;
      app.run.spawnProfile.droneSelection.slots = 2;
      app.run.spawnProfile.droneSelection.remaining = 2;
      app.run.spawnProfile.droneSelection.selected = [];
    }
  }


function completeCampaignMission(app) {
    if (!app?.run?.campaignMode || app.run.gameOver || app.run.missionSuccess) return false;
    const status = refreshMissionStatus(app);
    if (!status?.complete) return false;
    app.run.missionSuccess = true;
    app.run.missionFailed = false;
    updateCampaignMissionState(app);
    app.run.missionStars = calculateMissionStars(app);
    app.run.missionRank = calculateMissionRank(app);
    endRun(app, "mission_success").catch(window.BCBSDCConsole.error);
    return true;
  }



  global.BCBSDCMissionSystem = Object.freeze({
    getCampaignMaxMission,
    clampCampaignLevel,
    getCampaignLevel,
    getCampaignDefinitionForMission,
    getCampaignMission,
    hashMissionState,
    buildCampaignMissionKey,
    createCampaignMissionState,
    updateCampaignMissionState,
    getMissionSubmitPayload,
    refreshMissionStatus,
    calculateMissionStars,
    calculateMissionRank,
    getUtcDateKey,
    isSeededEventMode,
    rotateChoices,
    buildCampaignMissionScript,
    buildCampaignSpawnProfile,
    buildDailyEventSpawnProfile,
    buildArcadeSpawnProfile,
    configureSpawnProfile,
    configureCampaignRun,
    applyCampaignLoadoutToSpawnProfile,
    completeCampaignMission,
    getMission: getCampaignMission
  });
})(window);
