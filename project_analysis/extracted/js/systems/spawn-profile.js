// systems/spawn-profile.js
// Shared spawn profile, deterministic RNG and arcade episode helpers.
(function attachSpawnProfileHelpers(global) {
  "use strict";

function getDeviceProgression(app) {
  const key = app.device?.screen === "mobile" || app.device?.isMobile ? "mobile" : "desktop";
  const table = global.CONFIG?.DEVICE_PROGRESSION || {};
  return table[key] || table.desktop || {};
}

function isUnlockedByProgression(app, kind) {
  const profile = getDeviceProgression(app);
  const level = Math.max(1, Number(app.run?.level || 1));
  const elapsed = Math.max(0, Number(app.run?.elapsed || 0));

  if (kind === "weapons") {
    return level >= (profile.weaponUnlockLevel || 3) && elapsed >= (profile.weaponUnlockElapsed || 25);
  }

  if (kind === "drone") {
    return level >= (profile.droneUnlockLevel || 5) && elapsed >= (profile.droneUnlockElapsed || 45);
  }

  return true;
}


function getSpawnProfile(app) {
  let profile = app?.run?.spawnProfile;

  if (!profile || typeof profile !== "object") {
    const mode = String(app?.gameMode || app?.run?.mode || "arcade").toLowerCase();
    profile = {
      mode,
      profileType: /daily|event|inferno/.test(mode) ? "daily_event_seeded_profile" : "arcade_dynamic_budget",
      budgetMode: /daily|event|inferno/.test(mode) ? "seeded_spawn_profile" : "dynamic_spawn_budget",
      seeded: false,
      spawnBudget: {}
    };

    if (app?.run) app.run.spawnProfile = profile;
  }

  return profile;
}


function getMobileSpawnTuning(app) {
  const cfg = window.CONFIG?.MOBILE?.spawn || {};
  if (!app?.device?.isMobile) {
    return { maxDropsMul: 1, waveSizeMul: 1, wavePauseMul: 1, intraWaveDelayMul: 1 };
  }
  const safe = (value, fallback, min, max) => {
    const n = Number(value);
    return Math.max(min, Math.min(max, Number.isFinite(n) && n > 0 ? n : fallback));
  };
  const hasHeavyRain = !!global.BCBSDCArcadeEvents?.has?.(app, "heavyRain");
  return {
    maxDropsMul: safe(hasHeavyRain ? (cfg.heavyRainMaxDropsMul || cfg.maxDropsMul) : cfg.maxDropsMul, hasHeavyRain ? 0.78 : 0.58, 0.35, 1.15),
    waveSizeMul: safe(cfg.waveSizeMul, 0.64, 0.35, 1),
    wavePauseMul: safe(cfg.wavePauseMul, 1.22, 0.75, 2.4),
    intraWaveDelayMul: safe(cfg.intraWaveDelayMul, 1.35, 0.8, 2.5)
  };
}

function getSpawnBudget(app) {
  const profile = getSpawnProfile(app);
  const base = profile.spawnBudget && typeof profile.spawnBudget === "object" ? profile.spawnBudget : {};

  if (
    profile?.budgetMode === "dynamic_spawn_budget" ||
    profile?.profileType === "arcade_dynamic_budget" ||
    /^arcade_episode\d+/.test(String(profile?.budgetMode || "")) ||
    /^arcade_episode\d+/.test(String(profile?.profileType || ""))
  ) {
    const episode = getArcadeEpisode(app);
    const absoluteElapsed = Math.max(0, Number(app?.run?.elapsed || 0));
    const absoluteLevel = Math.max(1, Math.floor(Number(app?.run?.level || 1)));
    const episodeStartLevel = Math.max(1, Math.floor(Number(app?.run?.arcadeEpisodeStartLevel || absoluteLevel)));
    // 1.9.8:12: Stage videos start a new arcade episode. Spawn-budget ramps
    // must therefore use the episode-local timeline, otherwise stage 2 resumes
    // with the old pre-transition pressure immediately after level2.mp4.
    const elapsed = episode >= 2 ? getArcadeEpisodeElapsed(app) : absoluteElapsed;
    const level = episode >= 2 ? Math.max(1, absoluteLevel - episodeStartLevel + 1) : absoluteLevel;
    const difficulty = Math.max(1, Number(app?.run?.difficulty || 1));
    const elapsedRamp = Math.min(1, elapsed / 420);
    const levelRamp = Math.min(1, Math.max(0, level - 1) / 18);
    const diffRamp = Math.min(1, difficulty / 18);

    const dynamicBudget = {
      ...base,
      waveMul: Number(base.waveMul || 1) * (1 + elapsedRamp * 0.28 + levelRamp * 0.18),
      waveAdd: Number(base.waveAdd || 0) + Math.min(4, Math.floor(elapsed / 95)) + Math.min(2, Math.floor(difficulty / 8)),
      enemyMaxAdd: Number(base.enemyMaxAdd || 0) + Math.min(5, Math.floor(elapsed / 80)) + Math.min(3, Math.floor(level / 7)),
      specialMul: Number(base.specialMul || 1) * (1 + diffRamp * 0.16)
    };

    if (episode >= 2) {
      const stageIndex = Math.max(1, episode - 1);
      const stageStep = Math.max(0.025, Math.min(0.18, Number(global.CONFIG?.BOSSES?.arcade?.stageDifficultyStep || 0.075)));
      const stagePressure = Math.min(1.35, stageIndex * stageStep);
      const episodeElapsed = getArcadeEpisodeElapsed(app);
      const episodeRamp = Math.min(1, episodeElapsed / 240);

      // 1.9.7: Jede Arcade-Parallax-Stage eskaliert eigenstaendig.
      // Vorher war episode>=2 fast konstant, wodurch Stage 2/3 trotz neuer Kulisse
      // identisch weiterliefen.
      dynamicBudget.waveMul *= 1.07 + stagePressure + episodeRamp * 0.10;
      dynamicBudget.waveAdd += 1 + Math.min(8, Math.floor(stageIndex * 0.75)) + Math.floor(episodeRamp * 2);
      dynamicBudget.enemyMaxAdd += 2 + Math.min(12, stageIndex) + Math.floor(episodeRamp * 3);
      dynamicBudget.specialMul *= 1.08 + Math.min(0.55, stageIndex * 0.045) + episodeRamp * 0.10;
      dynamicBudget.enemyCooldownMul = Math.max(0.58, Number(dynamicBudget.enemyCooldownMul || 1) * (1 - Math.min(0.28, stageIndex * 0.025)));
      dynamicBudget.intraWaveDelayMul = Math.max(0.62, Number(dynamicBudget.intraWaveDelayMul || 1) * (1 - Math.min(0.22, stageIndex * 0.018)));
      dynamicBudget.stagePressure = stagePressure;
      dynamicBudget.stageIndex = stageIndex;
      dynamicBudget.episodeEnemyBias = Object.assign(
        {
          whitefly: Math.max(0.75, 0.95 - stagePressure * 0.10),
          spiderMite: Math.max(0.55, 0.76 - stagePressure * 0.18),
          thrips: 1.05 + stagePressure * 0.16,
          fungusGnat: 1.14 + stagePressure * 0.22,
          leafMiner: 1.28 + stagePressure * 0.42,
          caterpillar: 1.16 + stagePressure * 0.32,
          scaleInsect: 1.25 + stagePressure * 0.36,
          mealybug: 1.18 + stagePressure * 0.36,
          aphidSwarm: 1.30 + stagePressure * 0.45,
          hornetRaider: 1.42 + stagePressure * 0.56
        },
        base.episodeEnemyBias || {}
      );
      dynamicBudget.enemyFamilyBias = Object.assign(
        {
          standard_growbox: 1.00,
          mutated: 1.04 + Math.min(0.34, stagePressure * 0.22),
          organic: 1.02 + Math.min(0.28, stagePressure * 0.18),
          horizontal_flyby: 1.08 + Math.min(0.44, stagePressure * 0.30),
          cyber_drone: 1.10 + Math.min(0.50, stagePressure * 0.34),
          raider_special: 1.12 + Math.min(0.38, stagePressure * 0.26)
        },
        base.enemyFamilyBias || {}
      );
    }

    return dynamicBudget;
  }

  return base;
}

function hashSpawnSeed(seed) {
  const source = String(seed || "spawn-seed");
  let h = 2166136261 >>> 0;

  for (let i = 0; i < source.length; i += 1) {
    h ^= source.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }

  return h || 0x6d2b79f5;
}

function random(app) {
  const profile = getSpawnProfile(app);

  if (profile?.seeded) {
    const current = Number(profile.rngState);
    if (!Number.isFinite(current) || current === 0) {
      profile.rngState = hashSpawnSeed(profile.seed || app?.run?.runSeed || "seeded-run");
    }

    profile.rngState = (Math.imul(profile.rngState >>> 0, 1664525) + 1013904223) >>> 0;
    return profile.rngState / 4294967296;
  }

  return Math.random();
}

function randomInt(app, max) {
  return Math.floor(random(app) * Math.max(1, Number(max) || 1));
}

function getArcadeEpisode(app) {
  if (app?.run?.campaignMode) return 1;
  const mode = String(app?.gameMode || app?.run?.mode || "arcade").toLowerCase();
  if (mode !== "arcade" && global.BCBSDCArcadeModes?.isArcadeFamilyApp?.(app) !== true) return 1;
  return Math.max(1, Math.floor(Number(app?.run?.arcadeEpisode || 1)));
}

function getArcadeEpisodeElapsed(app) {
  const startedAt = Number(app?.run?.arcadeEpisodeStartedAt || 0);
  const elapsed = Number(app?.run?.elapsed || 0);
  return Math.max(0, elapsed - startedAt);
}


  global.BCBSDCSpawnProfile = Object.freeze({
    getDeviceProgression,
    isUnlockedByProgression,
    getSpawnProfile,
    getSpawnBudget,
    getMobileSpawnTuning,
    hashSpawnSeed,
    random,
    randomInt,
    getArcadeEpisode,
    getArcadeEpisodeElapsed
  });
})(window);
