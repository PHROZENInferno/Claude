/**
 * js/game/arcade-variants.js
 * 1.4.2: Arcade family naming finalized as Classic, Bud Bunker and Bug Hunter.
 *
 * The runtime can keep using gameMode="arcade" for legacy gameplay hooks while
 * score publication and leaderboards use a stable bucket:
 *   <variant>_<desktop|mobile>
 */
(function installBCBSDCArcadeVariants(global) {
  "use strict";

  const VARIANTS = Object.freeze({
    classic: Object.freeze({
      key: "classic",
      menuMode: "arcade_classic",
      runtimeMode: "arcade",
      label: "Classic",
      shortLabel: "Classic",
      description: "Alles zählt. Sammeln, überleben, eskalieren.",
      accentColor: "#39FF14",
      menuColor: "#39FF14",
      sfxStart: "collect2",
      sfxHighlight: "uplevel",
      allowDrops: true,
      allowEnemies: true,
      allowWeaponDrops: true,
      allowDroneDrops: true,
      arcadeEvents: true,
      startWeaponLevel: 0
    }),
    bud_bunker: Object.freeze({
      key: "bud_bunker",
      menuMode: "arcade_bud_bunker",
      runtimeMode: "arcade",
      label: "Bud Bunker",
      shortLabel: "Bud Bunker",
      description: "Nur Buds. Keine Waffen. Keine Shields. Reine Kontrolle.",
      accentColor: "#00E5FF",
      menuColor: "#00E5FF",
      sfxStart: "vacmag",
      sfxHighlight: "collect1",
      allowDrops: true,
      allowEnemies: false,
      allowWeaponDrops: false,
      allowDroneDrops: false,
      allowShieldDrops: false,
      blockedDropTypes: ["pestcontrol", "shield", "weapons", "drone"],
      budBunkerNegativeBias: 1.95,
      difficultyLevelStepMul: 0.74,
      difficultyLevelMul: 1.34,
      difficultyTimeMul: 1.42,
      dropWaveSizeMul: 1.12,
      dropWavePauseMul: 0.82,
      arcadeEvents: true,
      startWeaponLevel: 0
    }),
    bug_hunter: Object.freeze({
      key: "bug_hunter",
      menuMode: "arcade_bug_hunter",
      runtimeMode: "arcade",
      label: "Bug Hunter",
      shortLabel: "Bug Hunter",
      description: "Nur Kills. Starte bewaffnet. Überlebe die Wellen.",
      accentColor: "#FF4FD8",
      menuColor: "#FF4FD8",
      sfxStart: "laser",
      sfxHighlight: "impact1",
      allowDrops: true,
      allowEnemies: true,
      allowWeaponDrops: true,
      allowDroneDrops: false,
      allowShieldDrops: true,
      bugHunterSupportDrops: true,
      bugHunterDropSpawnChance: 0.14,
      dropWaveSizeMul: 0.32,
      dropWavePauseMul: 2.85,
      maxDropsMul: 0.22,
      difficultyLevelStepMul: 0.70,
      difficultyLevelMul: 1.42,
      difficultyTimeMul: 1.55,
      arcadeEvents: false,
      startWeaponLevel: 1,
      enemyGraceSec: 0,
      initialEnemyCooldown: 0.18,
      enemyCooldownMul: 0.64,
      enemyLimitAdd: 3
    }),
    tutorial: Object.freeze({
      key: "tutorial",
      menuMode: "arcade_tutorial",
      runtimeMode: "arcade",
      label: "Tutorial",
      shortLabel: "Tutorial",
      description: "Geführter Trainingslauf. Ruhiger Einstieg zum Üben von Bewegung, Drops und Gegnerdruck.",
      accentColor: "#FFD34D",
      menuColor: "#FFD34D",
      sfxStart: "collect1",
      sfxHighlight: "hover1",
      allowDrops: true,
      allowEnemies: true,
      allowWeaponDrops: true,
      allowDroneDrops: false,
      allowShieldDrops: true,
      tutorialRun: true,
      dropWaveSizeMul: 0.62,
      dropWavePauseMul: 1.35,
      maxDropsMul: 0.58,
      difficultyLevelStepMul: 0.55,
      difficultyLevelMul: 0.52,
      difficultyTimeMul: 0.42,
      arcadeEvents: false,
      startWeaponLevel: 0,
      enemyGraceSec: 8,
      initialEnemyCooldown: 3.25,
      enemyCooldownMul: 1.35,
      enemyLimitAdd: -2,
      // 1.9.8:5: Arcade-Tutorial zeigt aktiv neue Enemy-Familien statt nur die alten Standardpests.
      tutorialEnemyOrder: Object.freeze([
        "whitefly", "spiderMite", "thrips", "fungusGnat", "caterpillar", "whiteflySwarm",
        "crystalCarapace", "sporeCupLarva", "infernoMicrodrone",
        "organicRootLeech", "bloomCoreParasite",
        "glasswingFlyby", "riftSkaterDronebug",
        "jammerDrone", "nullSignalDrone",
        "mealybug", "scaleInsect", "aphidSwarm"
      ])
    })
  });

  const SCORE_DEVICE_BUCKETS = Object.freeze(["desktop", "mobile"]);
  const SCORE_MODES = Object.freeze([
    "classic_desktop",
    "classic_mobile",
    "bud_bunker_desktop",
    "bud_bunker_mobile",
    "bug_hunter_desktop",
    "bug_hunter_mobile",
    "tutorial_desktop",
    "tutorial_mobile"
  ]);

  const BUD_DROP_TYPES = new Set([
    "bud",
    "primeBud",
    "goldenBud",
    "crystalBud",
    "dryBud",
    "moldBud",
    "infectedBud",
    "blackBud",
    "glitchDrop",
    "giantBud"
  ]);

  const UTILITY_ITEM_TYPES = new Set([
    "medikit",
    "uvLaser",
    "pestcontrol",
    "systemClean",
    "vacMag",
    "comboSpark",
    "seedCache",
    "terpShard",
    "neroTerpBooster"
  ]);

  const ALIASES = Object.freeze({
    "": "classic",
    arcade: "classic",
    classic: "classic",
    arcade_classic: "classic",
    classic_arcade: "classic",
    budbunker: "bud_bunker",
    bud_bunker: "bud_bunker",
    arcade_bud_bunker: "bud_bunker",
    arcade_budbunker: "bud_bunker",
    bunker_bud: "bud_bunker",
    // Legacy 1.3.93 names resolve to the renamed Bud Bunker variant.
    budhunter: "bud_bunker",
    bud_hunter: "bud_bunker",
    arcade_bud_hunter: "bud_bunker",
    arcade_budhunter: "bud_bunker",
    hunter_bud: "bud_bunker",
    bughunter: "bug_hunter",
    bug_hunter: "bug_hunter",
    arcade_bug_hunter: "bug_hunter",
    arcade_bughunter: "bug_hunter",
    hunter_bug: "bug_hunter",
    tutorial: "tutorial",
    tutoriallevel: "tutorial",
    tutorial_level: "tutorial",
    arcade_tutorial: "tutorial",
    arcade_tutorial_level: "tutorial"
  });

  function cleanMode(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/^(?:mode|submenu):/i, "")
      .replace(/[\s-]+/g, "_")
      .replace(/__+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function stripDeviceSuffix(value) {
    return cleanMode(value).replace(/_(mobile|desktop)$/, "");
  }

  function normalizeVariant(value) {
    const raw = stripDeviceSuffix(value);
    return ALIASES[raw] || "classic";
  }

  function isArcadeFamilyMode(value) {
    const raw = stripDeviceSuffix(value);
    if (!raw) return false;
    return Object.prototype.hasOwnProperty.call(ALIASES, raw) || Object.prototype.hasOwnProperty.call(VARIANTS, raw);
  }

  function deviceBucket(app) {
    const mobile = !!(
      app?.device?.isMobile ||
      app?.device?.screen === "mobile" ||
      app?.isMobile ||
      (typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(String(navigator.userAgent || "")))
    );
    return mobile ? "mobile" : "desktop";
  }

  function resolve(appOrMode) {
    if (typeof appOrMode === "string") return VARIANTS[normalizeVariant(appOrMode)] || VARIANTS.classic;
    const app = appOrMode || {};
    const requested =
      app.arcadeVariant ||
      app.run?.arcadeVariant ||
      app.pendingGameMode ||
      app.arcadeRequestedMode ||
      app.run?.scoreMode ||
      app.scoreMode ||
      app.gameMode ||
      app.run?.mode ||
      "classic";
    return VARIANTS[normalizeVariant(requested)] || VARIANTS.classic;
  }

  function runtimeMode(value) {
    return isArcadeFamilyMode(value) ? "arcade" : cleanMode(value || "arcade") || "arcade";
  }

  function menuMode(value) {
    return resolve(value).menuMode;
  }

  function scoreMode(app, variantValue) {
    if (typeof app === "string" && !variantValue) {
      variantValue = app;
      app = null;
    }
    const variant = normalizeVariant(variantValue || app?.arcadeVariant || app?.run?.arcadeVariant || app?.pendingGameMode || app?.scoreMode || app?.run?.scoreMode || app?.gameMode || "classic");
    return `${variant}_${deviceBucket(app)}`;
  }

  function displayLabelForScoreMode(mode) {
    const raw = cleanMode(mode || "classic_desktop");
    const variant = resolve(raw);
    const device = raw.endsWith("_mobile") ? "Mobile" : "Desktop";
    return `${variant.shortLabel || variant.label} ${device}`.toUpperCase();
  }


  function variantStyle(value) {
    const mode = resolve(value);
    return {
      key: mode.key,
      label: mode.label,
      description: mode.description,
      accentColor: mode.accentColor || "#39FF14",
      menuColor: mode.menuColor || mode.accentColor || "#39FF14",
      sfxStart: mode.sfxStart || "collect2",
      sfxHighlight: mode.sfxHighlight || "uplevel"
    };
  }

  function playModeSfx(value, reason = "highlight") {
    const style = variantStyle(value);
    const key = reason === "start" ? style.sfxStart : style.sfxHighlight;
    try { global.BCBSDCAudio?.playSFX?.(key, { volume: reason === "start" ? 0.82 : 0.62 }); } catch (_) {}
    return key;
  }

  function leaderboardContextFor(key) {
    const raw = cleanMode(key);
    const variant = normalizeVariant(raw);
    const device = raw.endsWith("_mobile") ? "mobile" : "desktop";
    // Hall-of-Flame boards are persistent leaderboards, not rotating daily/weekly
    // challenge panels. 1.9.8:9 accidentally requested period-scoped boards
    // here, so existing/all-time SQL rows vanished once a new day/week started.
    const scope = "all";
    const period = "all";
    const title = variant === "classic" ? "All-Time Classic" : variant === "bud_bunker" ? "All-Time Bud Bunker" : variant === "tutorial" ? "Tutorial Training" : "All-Time Bug Hunter";
    const trust = "Verified global runs only; local/offline scores stay local until validated.";
    return { key: raw, variant, device, scope, period, title, trust };
  }

  function leaderboardModes() {
    return SCORE_MODES.map((key) => {
      const context = leaderboardContextFor(key);
      return {
        key,
        label: displayLabelForScoreMode(key),
        variant: context.variant,
        device: context.device,
        scope: context.scope,
        period: context.period,
        contextTitle: context.title,
        trust: context.trust
      };
    });
  }

  function prepareAppForMode(app, requestedMode) {
    if (!app) return resolve(requestedMode);
    const requested = cleanMode(requestedMode || app.pendingGameMode || app.gameMode || "arcade");
    if (!isArcadeFamilyMode(requested)) {
      app.arcadeVariant = "";
      app.arcadeRequestedMode = requested;
      app.scoreMode = "";
      app.gameMode = requested || "arcade";
      return { arcade: false, variant: null, runtimeMode: app.gameMode, scoreMode: app.gameMode };
    }

    const variant = resolve(requested);
    app.arcadeVariant = variant.key;
    app.arcadeRequestedMode = variant.menuMode;
    app.gameMode = "arcade";
    app.scoreMode = scoreMode(app, variant.key);
    return { arcade: true, variant, runtimeMode: "arcade", scoreMode: app.scoreMode };
  }

  function applyVariantState(app) {
    if (!app?.run) return resolve(app);
    const variant = resolve(app);
    app.arcadeVariant = variant.key;
    app.arcadeRequestedMode = variant.menuMode;
    app.gameMode = "arcade";
    app.scoreMode = scoreMode(app, variant.key);
    app.run.mode = "arcade";
    app.run.arcadeVariant = variant.key;
    app.run.arcadeVariantLabel = variant.label;
    app.run.scoreMode = app.scoreMode;
    app.run.scoreDevice = deviceBucket(app);

    if (app.combat) {
      if (variant.allowDrops === false) app.combat.drops = [];
      if (variant.allowDroneDrops === false) app.combat.drones = [];
      if (variant.key === "bud_bunker") {
        app.combat.weaponLevel = 0;
        app.combat.projectiles = [];
        app.combat.weaponTimer = 0;
        app.combat.weaponTimerActive = false;
        app.combat.downgradeTimer = 0;
        app.combat.downgradeTimerActive = false;
        app.combat.weaponDecayTimer = 0;
        app.combat.shield = 0;
        app.combat.shieldCracks = 0;
        app.combat.shieldHitFx = [];
      } else if (Number(variant.startWeaponLevel || 0) > 0) {
        app.combat.weaponLevel = Math.max(Number(variant.startWeaponLevel || 0), Number(app.combat.weaponLevel || 0));
        app.combat.weaponTimer = 0;
        app.combat.weaponTimerActive = false;
        app.combat.downgradeTimer = 0;
        app.combat.downgradeTimerActive = false;
        app.combat.weaponDecayTimer = 0;
      }
    }
    return variant;
  }

  function spawnRules(app) {
    const variant = resolve(app);
    return {
      variant: variant.key,
      label: variant.label,
      allowDrops: variant.allowDrops !== false,
      allowEnemies: variant.allowEnemies !== false,
      allowWeaponDrops: variant.allowWeaponDrops !== false,
      allowDroneDrops: variant.allowDroneDrops !== false,
      allowShieldDrops: variant.allowShieldDrops !== false,
      blockedDropTypes: Array.isArray(variant.blockedDropTypes) ? variant.blockedDropTypes.slice() : [],
      budBunkerNegativeBias: Number.isFinite(Number(variant.budBunkerNegativeBias)) ? Number(variant.budBunkerNegativeBias) : 1,
      bugHunterSupportDrops: variant.bugHunterSupportDrops === true,
      bugHunterDropSpawnChance: Number.isFinite(Number(variant.bugHunterDropSpawnChance)) ? Math.max(0, Math.min(1, Number(variant.bugHunterDropSpawnChance))) : 1,
      dropWaveSizeMul: Number.isFinite(Number(variant.dropWaveSizeMul)) ? Math.max(0.05, Number(variant.dropWaveSizeMul)) : 1,
      dropWavePauseMul: Number.isFinite(Number(variant.dropWavePauseMul)) ? Math.max(0.2, Number(variant.dropWavePauseMul)) : 1,
      maxDropsMul: Number.isFinite(Number(variant.maxDropsMul)) ? Math.max(0.05, Number(variant.maxDropsMul)) : 1,
      difficultyLevelStepMul: Number.isFinite(Number(variant.difficultyLevelStepMul)) ? Math.max(0.45, Number(variant.difficultyLevelStepMul)) : 1,
      difficultyLevelMul: Number.isFinite(Number(variant.difficultyLevelMul)) ? Math.max(0.5, Number(variant.difficultyLevelMul)) : 1,
      difficultyTimeMul: Number.isFinite(Number(variant.difficultyTimeMul)) ? Math.max(0.5, Number(variant.difficultyTimeMul)) : 1,
      arcadeEvents: variant.arcadeEvents !== false,
      tutorialRun: variant.tutorialRun === true,
      startWeaponLevel: Number(variant.startWeaponLevel || 0),
      enemyGraceSec: Number.isFinite(Number(variant.enemyGraceSec)) ? Number(variant.enemyGraceSec) : null,
      initialEnemyCooldown: Number.isFinite(Number(variant.initialEnemyCooldown)) ? Number(variant.initialEnemyCooldown) : null,
      enemyCooldownMul: Number.isFinite(Number(variant.enemyCooldownMul)) ? Number(variant.enemyCooldownMul) : 1,
      enemyLimitAdd: Number.isFinite(Number(variant.enemyLimitAdd)) ? Number(variant.enemyLimitAdd) : 0,
      tutorialEnemyOrder: Array.isArray(variant.tutorialEnemyOrder) ? variant.tutorialEnemyOrder.slice() : []
    };
  }

  function allowsDropType(app, type) {
    const rules = spawnRules(app);
    const key = String(type || "").trim();
    if (!key || rules.allowDrops === false) return false;
    if (Array.isArray(rules.blockedDropTypes) && rules.blockedDropTypes.includes(key)) return false;
    if (rules.variant === "classic" || rules.variant === "tutorial") return true;
    if (rules.variant === "bud_bunker") {
      if (key === "weapons" || key === "drone" || key === "shield" || key === "pestcontrol") return false;
      return BUD_DROP_TYPES.has(key) || UTILITY_ITEM_TYPES.has(key);
    }
    if (rules.variant === "bug_hunter") {
      return key === "shield" || key === "weapons" || key === "uvLaser";
    }
    return false;
  }

  function filterDropWeights(app, weights) {
    if (!weights || typeof weights !== "object") return weights;
    Object.keys(weights).forEach((type) => {
      if (!allowsDropType(app, type)) weights[type] = 0;
    });

    const rules = spawnRules(app);
    if (rules.variant === "bud_bunker") {
      const bias = Math.max(1, Number(rules.budBunkerNegativeBias || 1));
      if (Number(weights.moldBud || 0) > 0) weights.moldBud *= bias;
      if (Number(weights.infectedBud || 0) > 0) weights.infectedBud *= bias * 1.25;
      if (Number(weights.blackBud || 0) > 0) weights.blackBud *= bias * 1.55;
      if (Number(weights.glitchDrop || 0) > 0) weights.glitchDrop *= 1.20;
      weights.pestcontrol = 0;
      weights.shield = 0;
    } else if (rules.variant === "bug_hunter") {
      Object.keys(weights).forEach((type) => { weights[type] = 0; });
      weights.shield = 0.70;
      weights.weapons = 0.42;
      weights.uvLaser = 0.055;
    }
    return weights;
  }

  function isArcadeFamilyApp(app) {
    if (!app) return false;
    const explicit = cleanMode(app.gameMode || app.pendingGameMode || app.run?.mode || "");
    if (explicit && explicit !== "arcade" && !isArcadeFamilyMode(explicit)) return false;
    return explicit === "arcade" || isArcadeFamilyMode(explicit) || isArcadeFamilyMode(app.arcadeVariant || app.run?.arcadeVariant || app.scoreMode || app.run?.scoreMode || "");
  }

  global.BCBSDCArcadeModes = Object.freeze({
    VARIANTS,
    SCORE_MODES,
    SCORE_DEVICE_BUCKETS,
    normalizeVariant,
    isArcadeFamilyMode,
    isArcadeFamilyApp,
    resolve,
    runtimeMode,
    menuMode,
    deviceBucket,
    scoreMode,
    displayLabelForScoreMode,
    variantStyle,
    playModeSfx,
    leaderboardContextFor,
    leaderboardModes,
    prepareAppForMode,
    applyVariantState,
    spawnRules,
    allowsDropType,
    filterDropWeights
  });
})(window);
