// systems core module
(function attachSystems(global) {
  "use strict";

  /**
   * SYSTEMS CORE
   *
   * Responsibilities after Phase 3 split:
   * - shared run/combat defaults
   * - app lifecycle orchestration
   * - public Systems facade
   *
   * Simulation details live in the dedicated *-system.js modules.
   */

  const DEFAULT_ARCADE_BOSS_LEVELS = [13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123];
  const ARCADE_PARALLAX_ROTATION = [
    { slot: 1, desktop: "assets/img/backgnd/bg_parallax_01.png" },
    { slot: 2, desktop: "assets/img/backgnd/bg_arcade-parallax_03.png" },
    { slot: 3, desktop: "assets/img/backgnd/bg_parallax_05.png" },
    { slot: 4, desktop: "assets/img/backgnd/bg_parallax_10.png", mobile: "assets/img/backgnd/bg_parallax_10-vertical.png" },
    { slot: 5, desktop: "assets/img/backgnd/bg_arcade-parallax_02.png" },
    { slot: 6, desktop: "assets/img/backgnd/bg_parallax_04.png" },
    { slot: 7, desktop: "assets/img/backgnd/bg_parallax_06.png" },
    { slot: 8, desktop: "assets/img/backgnd/bg_parallax_07.png" },
    { slot: 9, desktop: "assets/img/backgnd/bg_parallax_08.png" },
    { slot: 10, desktop: "assets/img/backgnd/bg_parallax_12.png", mobile: "assets/img/backgnd/bg_parallax_12-vertical.png" },
    { slot: 11, desktop: "assets/img/backgnd/bg_parallax_13.png", mobile: "assets/img/backgnd/bg_parallax_13-vertical.png" },
    { slot: 12, desktop: "assets/img/backgnd/bg_parallax_09.png" },
    { slot: 13, desktop: "assets/img/backgnd/bg_parallax_11.png" }
  ];
  const VERIFIED_BADGE_REASON = "run_submit_verified";

function getArcadeBossLevels() {
    const arcadeCfg = window.CONFIG?.BOSSES?.arcade || {};
    const configured = Array.isArray(arcadeCfg.stageTransitionLevels) ? arcadeCfg.stageTransitionLevels : [];
    const stageLevels = configured.map((k) => Math.floor(Number(k))).filter((n) => Number.isFinite(n) && n > 0);
    if (stageLevels.length) return Array.from(new Set(stageLevels)).sort((a, b) => a - b);

    const missionMap = window.CONFIG?.BOSSES?.missions;
    const levels = missionMap
      ? Object.keys(missionMap).map((k) => Math.floor(Number(k))).filter((n) => Number.isFinite(n) && n > 0)
      : [];
    return levels.length ? levels.sort((a, b) => a - b) : DEFAULT_ARCADE_BOSS_LEVELS;
  }


function evaluateBadges(app, reason) {
    try {
      global.BudBadges?.evaluate?.(app, reason);
    } catch (err) {
      window.BCBSDCConsole.warn("[BADGES] evaluation failed", err);
    }
  }


function rotateArcadeParallaxAfterBoss(app, levelBeforeUp, options = {}) {
    if (!app?.run || app.run.campaignMode) return null;
    const mode = String(app.gameMode || app.run.mode || "arcade").toLowerCase();
    if (mode !== "arcade") return null;
    const arcadeVariant = global.BCBSDCArcadeModes?.resolve?.(app);
    if (arcadeVariant && arcadeVariant.key !== "classic") return null;

    const levelReached = Math.floor(Number(levelBeforeUp || 0)) + 1;
    const transitionLevels = getArcadeBossLevels();
    const transitionIndex = transitionLevels.indexOf(levelReached);
    if (transitionIndex < 0) return null;
    if (Math.floor(Number(app.run.arcadeStageTransitionLevelScheduled || 0)) === levelReached) return null;
    if (Math.floor(Number(app.run.arcadeStageTransitionLevelHandled || 0)) === levelReached) return null;

    const layoutW = Number(app?.renderer?.layoutWidth || window.innerWidth || 0);
    const layoutH = Number(app?.renderer?.layoutHeight || window.innerHeight || 0);
    const portrait = layoutH > layoutW;
    const currentSrc = String(app.assets?.parallaxBg?._resolvedSrc || app.assets?.parallaxBg?.src || window.CONFIG?.PARALLAX_BG || "");
    const normalizeSrc = (src) => String(src || "").replace(/^\.\//, "").replace(/^\.\.\//, "").replace(/\?.*$/, "");
    const currentNormalized = normalizeSrc(currentSrc);
    const storedSlot = Math.floor(Number(app.run.arcadeParallaxSlot || 0));
    const matchedEntry = ARCADE_PARALLAX_ROTATION.find((entry) => {
      const desktop = normalizeSrc(entry.desktop);
      const mobile = normalizeSrc(entry.mobile || entry.desktop);
      return currentNormalized.endsWith(desktop) || currentNormalized.endsWith(mobile);
    });
    const currentIndex = matchedEntry?.slot || (storedSlot >= 1 && storedSlot <= ARCADE_PARALLAX_ROTATION.length ? storedSlot : 1);
    const targetSlot = Math.max(2, Math.min(ARCADE_PARALLAX_ROTATION.length, transitionIndex + 2));
    if (currentIndex >= targetSlot) return null;
    const nextEntry = ARCADE_PARALLAX_ROTATION[targetSlot - 1] || ARCADE_PARALLAX_ROTATION[ARCADE_PARALLAX_ROTATION.length - 1];
    const nextSrc = String((portrait && nextEntry.mobile) ? nextEntry.mobile : nextEntry.desktop);
    if (!nextSrc || normalizeSrc(nextSrc) === currentNormalized) return null;

    const shift = {
      changed: true,
      currentSrc,
      nextSrc,
      currentIndex,
      nextIndex: targetSlot,
      currentSlot: currentIndex,
      nextSlot: targetSlot,
      portrait,
      levelBeforeUp: Math.floor(Number(levelBeforeUp || 0)),
      levelReached,
      transitionIndex,
      episode: Math.max(2, targetSlot)
    };

    app.run.lastParallaxShift = shift;
    app.run.arcadeStageTransitionLevelScheduled = levelReached;
    app.run.arcadeStageTransitionTargetSlot = targetSlot;
    if (options.deferApply === true) return shift;

    const img = new Image();
    img.onload = () => {
      app.assets ||= {};
      img._resolvedSrc = nextSrc;
      app.assets.parallaxBg = img;
      app.run.arcadeParallaxSlot = targetSlot;
      if (app.buffers?.background) app.buffers.background.dirty = true;
      if (window.SpawnerSystem?.beginArcadeEpisode) {
        window.SpawnerSystem.beginArcadeEpisode(app, targetSlot, { clearDrops: true, clearEnemies: true, clearProjectiles: true });
      } else if (window.SpawnerSystem?.resetSpawnerAfterParallaxShift) {
        window.SpawnerSystem.resetSpawnerAfterParallaxShift(app, { clearDrops: true, clearEnemies: true, clearProjectiles: true });
      }
      if (Array.isArray(app.combat?.enemies)) {
        app.combat.enemies = app.combat.enemies.filter((enemy) => !enemy?.isBoss);
      }
      app.run.arcadeStageTransitionLevelHandled = levelReached;
      app.run.arcadeStageTransitionLevelScheduled = 0;
    };
    img.onerror = () => { app.run.arcadeStageTransitionLevelScheduled = 0; };
    img.src = nextSrc;
    return shift;
  }

function defaultRunState() {
    return {
      active: false,
      paused: false,
      gameOver: false,
      elapsed: 0,
      level: 1,
      difficulty: 1,
      scoreBuds: 0,
      scoreKills: 0,
      scoreTotal: 0,
      combo: 0,
      comboMax: 0,
      comboTimer: 0,
      chainBreaks: 0,
      lives: 3,
      maxLives: 5,
      spawnTimer: 0.55,
      spawnClock: 0.55,
      enemySpawnTimer: 0,
      enemySpawnClock: 1.2,
      shotTimer: 0,
      eventTimer: 0,
      nextLevelAt: 30,
      runSeed: Date.now(),
      mode: "arcade",
      arcadeVariant: "classic",
      arcadeVariantLabel: "Classic",
      scoreMode: "",
      scoreDevice: "",
      spawnProfile: null,
      dailyMode: false,
      dailySeed: "",
      dailyLabel: "",
      quitConfirm: false,
      shake: 0.9,
	  
	  damageTaken: 0,
	  shotsFired: 0,
	  hitsLanded: 0,
	  weaponDowngrades: 0,
	  dropsCollected: 0,
	  enemiesKilled: 0,
	  runStartedAt: Date.now(),
	  runEndedAt: 0,
	  serverPingTimer: 0,
	  antiCheatFlags: [],
      missionSuccess: false,
      missionFailed: false,
      missionStars: 0,
      campaignMode: false,
      campaignLevel: 1,
      campaignChapter: "",
      missionName: "",
      missionObjectives: null,
      missionObjectiveStatus: null,
      missionDifficulty: 1,
      missionRank: "",
      fanGust: null,
      deathWarningHeartbeatActive: false
    };
  }


function defaultCombatState() {
    return {
      projectiles: [],
      impacts: [],
      particles: [],
      drones: [],
      enemies: [],
      drops: [],
      weaponLevel: 0,
      shield: 0,
      shieldPower: 1,
      shieldCracks: 0,
      shieldHitFx: [],
      weaponTransform: 0,
      weaponTimer: 0,
      downgradeTimer: 0,
      weaponTimerActive: false,
      downgradeTimerActive: false,
      weaponDecayTimer: 0,
      weaponHitDowngradeCooldown: 0,
      weaponLastDropAt: 0,
      weaponLastDegradeAt: 0,
      weaponDegradeFlash: 0,
      activeBuffs: {
        vacMag: 0,
        pestcontrol: 0,
        rapidFire: 0,
        weaponBoost: 0,
        systemClean: 0
      }
    };
  }



  function playArcadeSFX(key, volume = 0.75) {
    global.BCBSDCAudio?.playSFX?.(key, { volume });
  }


  function updateDeathWarningHeartbeat(app) {
    const run = app?.run || null;
    const shouldLoop = !!(
      run &&
      run.active === true &&
      run.gameOver !== true &&
      run.paused !== true &&
      Number(run.lives || 0) > 0 &&
      Number(run.lives || 0) < 3
    );

    if (run) run.deathWarningHeartbeatActive = shouldLoop;

    try {
      const cfg = global.CONFIG || global.BCBSDC_CONFIG || {};
      const beat = cfg.AUDIO_DEATH_WARNING_HEARTBEAT || {};
      const key = beat.key || "heart";
      global.BCBSDCAudio?.ensureLoopingSFX?.(key, shouldLoop, {
        loopKey: "death-warning-heartbeat",
        src: beat.src || "assets/audio/sfx_heartbeat.mp3",
        volume: Number.isFinite(Number(beat.volume)) ? Number(beat.volume) : 1.0,
        playbackRate: Number.isFinite(Number(beat.playbackRate)) ? Number(beat.playbackRate) : 1.0
      });
    } catch (_) {}
  }

  function stopDeathWarningHeartbeat(app) {
    if (app?.run) app.run.deathWarningHeartbeatActive = false;
    try { global.BCBSDCAudio?.stopLoopingSFX?.("death-warning-heartbeat"); } catch (_) {}
  }

  const Core = {
    defaultRunState,
    defaultCombatState,
    evaluateBadges,
    playArcadeSFX,
    getArcadeBossLevels,
    rotateArcadeParallaxAfterBoss
  };

  global.BCBSDCSystemCore = Object.freeze(Core);


  function registerRuntimeSystems(app) {
    const core = global.BCBSDCGameCore;
    if (!app || !core?.registerSystem) return;

    core.ensure(app);
    core.registerSystem(app, "quality", {
      order: 5,
      beginFrame: (target) => global.BCBSDCQualityProfile?.beginFrame?.(target)
    });
    core.registerSystem(app, "performance", {
      order: 8,
      beginFrame: (target) => global.BCBSDCPerformanceMode?.beginFrame?.(target)
    });
    core.registerSystem(app, "vfx", {
      order: 60,
      beginFrame: (target) => global.BCBSDCVFX?.beginFrame?.(target),
      postUpdate: (target, dt) => global.BCBSDCVFX?.update?.(target, dt),
      reset: (target) => global.BCBSDCVFX?.clear?.(target)
    });
    core.registerSystem(app, "assetPipeline", {
      order: 90,
      beginFrame: (target) => {
        if (target?._assetPipelineCollected) return;
        target._assetPipelineCollected = true;
        global.BCBSDCAssetPipeline?.collectFromGlobals?.();
      }
    });
  }

  function call(moduleName, fnName, args, fallback) {
    const mod = global[moduleName];
    const fn = mod && mod[fnName];
    if (typeof fn === "function") return fn(...args);
    if (typeof fallback === "function") return fallback(...args);
    return undefined;
  }

  function callAsync(moduleName, fnName, args, fallback) {
    try {
      const result = call(moduleName, fnName, args, fallback);
      return result && typeof result.then === "function" ? result : Promise.resolve(result);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function isArcadeRunContext(app) {
    const modes = global.BCBSDCArcadeModes;
    if (!app) return false;
    const explicit = String(app.gameMode || app.pendingGameMode || app.run?.mode || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (explicit && explicit !== "arcade" && modes?.isArcadeFamilyMode?.(explicit) !== true) return false;
    return explicit === "arcade" || modes?.isArcadeFamilyMode?.(explicit) === true || modes?.isArcadeFamilyMode?.(app.arcadeVariant || app.run?.arcadeVariant || app.scoreMode || app.run?.scoreMode || "") === true;
  }

  function applyArcadeVariantIfNeeded(app) {
    const modes = global.BCBSDCArcadeModes;
    if (!modes || !isArcadeRunContext(app)) return null;
    return modes.applyVariantState?.(app) || null;
  }

  function getRunScoreMode(app) {
    if (!app) return "arcade";
    const modes = global.BCBSDCArcadeModes;
    if (modes && isArcadeRunContext(app)) {
      return modes.scoreMode?.(app) || app.run?.scoreMode || app.scoreMode || "classic_desktop";
    }
    return app.gameMode || app.run?.mode || app.run?.scoreMode || "arcade";
  }


  function resetRun(app) {
    if (!app) return;
    app.run = defaultRunState();
    app.combat = defaultCombatState();
    applyArcadeVariantIfNeeded(app);

    call("BCBSDCFxSystem", "clearFx", [app]);
    call("BCBSDCFxSystem", "ensureFx", [app]);

    stopDeathWarningHeartbeat(app);

    app.state ||= {};
    app.input ||= {};
    app.state.time = 0;
    app.state.hasPointerInput = false;
    app.input.velocity = 0;
    app.mobileGameplayOrientationLock = null;
    registerRuntimeSystems(app);
    global.BCBSDCQualityProfile?.markDirty?.(app, "run-reset");
    global.BCBSDCQualityProfile?.apply?.(app, { reason: "run-reset" });
  }

  async function startRun(app) {
    if (!app) return;
    registerRuntimeSystems(app);
    if (!app.run || app.run.gameOver) resetRun(app);
    app.run ||= defaultRunState();
    if (global.BCBSDCArcadeModes?.isArcadeFamilyMode?.(app.pendingGameMode || app.arcadeVariant || app.gameMode || app.run?.scoreMode || "")) {
      global.BCBSDCArcadeModes.prepareAppForMode(app, app.pendingGameMode || app.arcadeVariant || app.gameMode || "arcade_classic");
    }
    applyArcadeVariantIfNeeded(app);

    call("BCBSDCMissionSystem", "configureCampaignRun", [app]);
    call("BCBSDCMissionSystem", "configureSpawnProfile", [app]);

    let apiRun = { ok: false, localOnly: true, offline: true };
    if (global.BCBSDC_API?.startRun) {
      try {
        const challenge = global.BCBSDCCommunityChallenges?.forMode?.(app.run?.arcadeVariant || app.arcadeVariant || "classic")?.[0] || null;
        if (challenge?.seed) {
          app.run.challengeId = challenge.id;
          app.run.challengeSeed = challenge.seed;
          app.run.challengeTitle = challenge.title;
        }
        apiRun = await global.BCBSDC_API.startRun({
          mode: getRunScoreMode(app),
          arcadeVariant: app.run?.arcadeVariant || app.arcadeVariant || "classic",
          scoreDevice: app.run?.scoreDevice || global.BCBSDCArcadeModes?.deviceBucket?.(app) || "desktop",
          campaignLevel: app.gameMode === "campaign" ? call("BCBSDCMissionSystem", "getCampaignLevel", [app], () => 1) : 0,
          challengeId: challenge?.id || "",
          challengeSeed: challenge?.seed || "",
          challengeTitle: challenge?.title || "",
          clientVersion: global.CONFIG?.CLIENT_VERSION || global.BCBSDC_CLIENT_VERSION || global.CONFIG?.VERSION || "0.99"
        });
      } catch (err) {
        global.BCBSDCConsole?.warn?.("[RUN] Backend-Run nicht gestartet:", err);
        apiRun = { ok: false, localOnly: true, offline: true };
      }
    }

    app.run.offlineLocal = apiRun?.localOnly === true || apiRun?.offline === true;
    app.run.verifiedRun = apiRun?.verified === true && !app.run.offlineLocal;
    app.run.syncState = app.run.offlineLocal ? "local" : "online";
    app.run.serverRun = app.run.offlineLocal ? null : {
      runId: apiRun?.runId || "",
      nonce: apiRun?.nonce || "",
      seed: apiRun?.seed || "",
      seedHash: apiRun?.seedHash || "",
      serverProof: apiRun?.serverProof || "",
      startedAt: apiRun?.startedAt || 0,
      clientStartedAt: Date.now(),
      serverStartedAt: apiRun?.startedAt || 0,
      expiresAt: apiRun?.expiresAt || 0,
      mode: apiRun?.mode || getRunScoreMode(app),
      runtimeMode: app.gameMode || app.run.mode || "arcade",
      arcadeVariant: app.run?.arcadeVariant || app.arcadeVariant || "",
      scoreDevice: app.run?.scoreDevice || global.BCBSDCArcadeModes?.deviceBucket?.(app) || "desktop",
      verified: apiRun?.verified === true,
      used: false
    };
    app.run.serverRunStatus = app.run.offlineLocal ? "local" : (app.run.serverRun?.runId && app.run.serverRun?.nonce ? "online_token" : "missing_token");
    app.runtimeStatus ||= {};
    app.runtimeStatus.apiStatus = app.run.offlineLocal ? "offline" : "online";
    app.runtimeStatus.syncMode = app.run.offlineLocal ? "offline_local" : "verified_online";
    global.BCBSDCArcadeModes?.playModeSfx?.(app.run.arcadeVariant || app.arcadeVariant || "classic", "start");

    if (!apiRun?.ok && !apiRun?.localOnly) {
      global.BCBSDCConsole?.warn?.("[RUN] Backend-Run nicht gestartet:", apiRun);
    }

    app.run.active = true;
    app.run.paused = false;
    app.run.gameOver = false;
    app.run.scoreSubmitted = false;
    app.run.highscoreEligible = false;
    app.run.highscoreSubmitReady = false;
    app.run.highscoreSubmitInFlight = false;
    app.run.highscoreRank = 0;
    app.run.highscoreCheckPending = false;
    app.run.highscoreCheckError = "";
    app.run.highscoreSubmitWarning = "";
    app.run.highscoreSubmittedResult = null;
    app.run.quitConfirm = false;
    if (isArcadeRunContext(app)) {
      applyArcadeVariantIfNeeded(app);
    } else {
      app.run.mode = app.gameMode || app.run.mode || "arcade";
      app.run.scoreMode = app.run.mode;
    }
    app.run.runSeed = app.run.spawnProfile?.seed || Date.now();
    app.run.runStartedAt = Date.now();
    stopDeathWarningHeartbeat(app);

    app.gameplayStarted = true;
  }

  async function endRun(app, reason = "defeat") {
    if (!app?.run) return;
    if (app.run.gameOver) return;

    if (app.run.campaignMode) {
      call("BCBSDCMissionSystem", "refreshMissionStatus", [app]);
      if (reason === "mission_success" || app.run.missionSuccess) {
        app.run.missionSuccess = true;
        app.run.missionFailed = false;
        app.run.missionStars = call("BCBSDCMissionSystem", "calculateMissionStars", [app], () => 0) || 0;
        app.run.missionRank = call("BCBSDCMissionSystem", "calculateMissionRank", [app], () => "") || "";
      } else {
        app.run.missionSuccess = false;
        app.run.missionFailed = true;
        app.run.missionStars = 0;
        app.run.missionRank = "";
      }
    }

    stopDeathWarningHeartbeat(app);
    playArcadeSFX(app.run.missionSuccess ? "uplevel" : "gameover", 0.85);
    app.run.runEndedAt = Date.now();

    const browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    const hasPublishableServerRun = !!(app.run.serverRun?.runId && app.run.serverRun?.nonce && app.run.verifiedRun === true && app.run.offlineLocal !== true);
    if (app.run.offlineLocal || (browserOffline && !hasPublishableServerRun)) {
      global.Player?.applyLocalRunResult?.({
        mode: getRunScoreMode(app),
        runtimeMode: app.gameMode || app.run.mode || "arcade",
        arcadeVariant: app.run.arcadeVariant || app.arcadeVariant || "",
        scoreDevice: app.run.scoreDevice || global.BCBSDCArcadeModes?.deviceBucket?.(app) || "desktop",
        campaignMode: app.run.campaignMode === true,
        campaignLevel: Math.floor(app.run.campaignLevel || app.campaignLevel || 1),
        missionSuccess: app.run.missionSuccess === true,
        missionStars: Math.floor(app.run.missionStars || 0),
        score: Math.floor(app.run.scoreTotal || 0),
        buds: Math.floor(app.run.scoreBuds || 0),
        kills: Math.floor(app.run.scoreKills || 0),
        comboMax: Math.floor(app.run.comboMax || 0),
        timeMs: Math.floor((app.run.elapsed || 0) * 1000)
      });
      app.run.localScoreSaved = true;
      app.run.syncState = "localPending";
    }

    app.run.active = false;
    app.run.gameOver = true;
    app.run.paused = false;
    app.mobileGameplayOrientationLock = null;
    if (global.Scenes?.GAME_OVER) app.scene = global.Scenes.GAME_OVER;
    app.gameplayStarted = false;

    callAsync("BCBSDCAnticheatSystem", "checkHighscoreEligibility", [app]).catch((err) => {
      global.BCBSDCConsole?.warn?.("[SCORE] Highscore eligibility check failed:", err);
      if (app.run) {
        app.run.highscoreCheckPending = false;
        app.run.highscoreCheckError = err?.message || "Highscore check failed";
      }
    });

    app.input ||= {};
    app.net ||= { x: 0, y: 0 };
    app.input.velocity = 0;
    app.net.vx = 0;

    call("BCBSDCFxSystem", "spawnShockwave", [app, app.net.x, app.net.y - 20, "#FF3B3B", 220, 5]);
    call("BCBSDCFxSystem", "spawnFlash", [app, "rgba(255,0,0,0.35)", 0.35, 0.3, "screen"]);
    call("BCBSDCFxSystem", "addScreenShake", [app, 18]);
  }

  function updateRun(app, dt, playRect) {
    if (!app?.run || !app.run.active || app.run.paused || app.run.gameOver) {
      stopDeathWarningHeartbeat(app);
      return;
    }

    applyArcadeVariantIfNeeded(app);
    const arcadeRules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
    const variantKey = String(arcadeRules.variant || app.run.arcadeVariant || app.arcadeVariant || "classic");
    const allowWeaponRuntime = variantKey !== "bud_bunker";
    const allowShieldRuntime = arcadeRules.allowShieldDrops !== false && variantKey !== "bud_bunker";
    const allowDroneRuntime = arcadeRules.allowDroneDrops !== false && variantKey !== "bud_bunker" && variantKey !== "bug_hunter";

    call("BCBSDCLevelSystem", "updateTimers", [app, dt]);
    if (allowWeaponRuntime) {
      call("BCBSDCWeaponSystem", "updateWeaponDegrade", [app, dt]);
    } else if (app.combat) {
      app.combat.weaponLevel = 0;
      app.combat.projectiles = [];
      app.combat.weaponTimer = 0;
      app.combat.weaponTimerActive = false;
      app.combat.downgradeTimer = 0;
      app.combat.downgradeTimerActive = false;
      app.combat.weaponDecayTimer = 0;
    }
    if (!allowShieldRuntime && app.combat) {
      app.combat.shield = 0;
      app.combat.shieldCracks = 0;
      app.combat.shieldHitFx = [];
    }
    call("BCBSDCFxSystem", "updateFanGusts", [app, dt, playRect]);

    if (playRect && app.net) {
      const mobile = !!app.device?.isMobile;
      const cfg = window.CONFIG?.MOBILE?.controls || {};
      const mobileOffset = Math.max(
        0,
        Number(cfg.podBottomOffsetPx || 0),
        Number(playRect.h || 0) * Number(cfg.podBottomOffsetRatio || 0)
      );
      // Mobile: Pod-Mitte darf bis direkt an den unteren Playfield-Rand.
      // Rendering/Hitbox skalieren ohnehin um das Zentrum; kein zusätzlicher Sicherheitsabstand.
      app.net.y = playRect.y + playRect.h - (mobile ? mobileOffset : 3);
    }

    global.BCBSDCSpawnHotpath?.update?.(app, dt, playRect);
    global.BCBSDCDropHotpath?.update?.(app, dt, playRect);
    call("BCBSDCEnemySystem", "updateEnemies", [app, dt, playRect]);
    if (allowDroneRuntime) {
      global.DroneSystem?.updateDrones?.(app, dt);
    } else if (app.combat) {
      app.combat.drones = [];
    }

    if (allowWeaponRuntime) {
      global.BCBSDCCombatHotpath?.updateWeapons?.(app, dt, playRect);
      global.BCBSDCCombatHotpath?.updateProjectiles?.(app, dt, playRect);
    }

    updateDeathWarningHeartbeat(app);

    if (app.run.lives <= 0) {
      endRun(app).catch(global.BCBSDCConsole?.error || console.error);
    }
  }

  function submitScore(...args) {
    return callAsync("BCBSDCAnticheatSystem", "submitRunScore", args);
  }

  global.Systems = {
    resetRun,
    startRun,
    endRun,
    registerRuntimeSystems,
    updateRun,

    defaultRunState,
    defaultCombatState,

    updateTimers: (...args) => call("BCBSDCLevelSystem", "updateTimers", args),

    scoreMultiplier: (...args) => call("BCBSDCScoringSystem", "scoreMultiplier", args, () => 1),
    addScore: (...args) => call("BCBSDCScoringSystem", "addScore", args),
    addKill: (...args) => call("BCBSDCScoringSystem", "addKill", args),
    addCombo: (...args) => call("BCBSDCScoringSystem", "addCombo", args),
    resetCombo: (...args) => call("BCBSDCScoringSystem", "resetCombo", args),

    damagePlayer: (...args) => call("BCBSDCEnemySystem", "damagePlayer", args),
    updateEnemies: (...args) => call("BCBSDCEnemySystem", "updateEnemies", args),

    refreshWeaponDecay: (...args) => call("BCBSDCWeaponSystem", "refreshWeaponDecay", args),
    degradeWeaponLevel: (...args) => call("BCBSDCWeaponSystem", "degradeWeaponLevel", args),
    maybeDowngradeWeaponOnHit: (...args) => call("BCBSDCWeaponSystem", "maybeDowngradeWeaponOnHit", args),
    updateWeaponDegrade: (...args) => call("BCBSDCWeaponSystem", "updateWeaponDegrade", args),

    updateFanGusts: (...args) => call("BCBSDCFxSystem", "updateFanGusts", args),
    spawnFanGust: (...args) => call("BCBSDCFxSystem", "spawnFanGust", args),

    spawnDrop: (...args) => global.BCBSDCSpawnHotpath?.spawnDrop?.(...args),
    spawnItem: (...args) => global.BCBSDCSpawnHotpath?.spawnItem?.(...args),
    spawnEnemy: (...args) => global.BCBSDCSpawnHotpath?.spawnEnemy?.(...args),
    updateSpawning: (...args) => global.BCBSDCSpawnHotpath?.update?.(...args),
    pickDropType: (...args) => global.BCBSDCSpawnHotpath?.pickDropType?.(...args),

    updateDrops: (...args) => global.BCBSDCDropHotpath?.update?.(...args),
    collectDrop: (...args) => global.BCBSDCDropHotpath?.collect?.(...args),
    isDropCaughtByNet: (...args) => global.BCBSDCDropHotpath?.isCaughtByNet?.(...args),

    addDrone: (...args) => global.DroneSystem?.addDrone?.(...args),
    updateDrones: (...args) => global.DroneSystem?.updateDrones?.(...args),
    droneAttack: (...args) => global.DroneSystem?.droneAttack?.(...args),

    get DROP_TYPES() { return global.CONFIG?.DROP_TYPES || {}; },
    get WEAPON_LEVELS() { return global.BCBSDCCombatHotpath?.WEAPON_LEVELS || global.CombatSystem?.WEAPON_LEVELS || {}; },
    get DRONE_TYPES() { return global.CONFIG?.gameplay?.drones?.types || {}; },

    getNearestEnemy: (...args) => global.BCBSDCCombatHotpath?.getNearestEnemy?.(...args),
    updateWeapons: (...args) => global.BCBSDCCombatHotpath?.updateWeapons?.(...args),
    fireWeapon: (...args) => global.BCBSDCCombatHotpath?.fireWeapon?.(...args),
    spawnProjectile: (...args) => global.BCBSDCCombatHotpath?.spawnProjectile?.(...args),
    updateProjectiles: (...args) => global.BCBSDCCombatHotpath?.updateProjectiles?.(...args),
    checkProjectileEnemyCollision: (...args) => global.BCBSDCCombatHotpath?.checkProjectileEnemyCollision?.(...args),
    damageEnemy: (...args) => global.BCBSDCCombatHotpath?.damageEnemy?.(...args),

    spawnImpact: (...args) => call("BCBSDCFxSystem", "spawnImpact", args),
    spawnHitShader: (...args) => call("BCBSDCFxSystem", "spawnHitShader", args),
    spawnParticles: (...args) => call("BCBSDCFxSystem", "spawnParticles", args),
    spawnShockwave: (...args) => call("BCBSDCFxSystem", "spawnShockwave", args),
    spawnFloatText: (...args) => call("BCBSDCFxSystem", "spawnFloatText", args),
    spawnFlash: (...args) => call("BCBSDCFxSystem", "spawnFlash", args),
    addScreenShake: (...args) => call("BCBSDCFxSystem", "addScreenShake", args),
    updateFx: (...args) => call("BCBSDCFxSystem", "updateFx", args),
    clearFx: (...args) => call("BCBSDCFxSystem", "clearFx", args),
    ensureFx: (...args) => call("BCBSDCFxSystem", "ensureFx", args),
    updateImpacts: (...args) => call("BCBSDCFxSystem", "updateImpacts", args),
    updateParticles: (...args) => call("BCBSDCFxSystem", "updateParticles", args),
    triggerSplashEvent: (...args) => call("BCBSDCFxSystem", "triggerSplashEvent", args),
    triggerSkillCheck: (...args) => call("BCBSDCFxSystem", "triggerSkillCheck", args),
    updateContentFx: (...args) => call("BCBSDCFxSystem", "updateContentFx", args),

    checkHighscoreEligibility: (...args) => callAsync("BCBSDCAnticheatSystem", "checkHighscoreEligibility", args),
    submitRunScore: (...args) => callAsync("BCBSDCAnticheatSystem", "submitRunScore", args),
    submitScore,
    validateScorePayload: (...args) => call("BCBSDCAnticheatSystem", "validateScorePayload", args),

    configureCampaignRun: (...args) => call("BCBSDCMissionSystem", "configureCampaignRun", args),
    configureSpawnProfile: (...args) => call("BCBSDCMissionSystem", "configureSpawnProfile", args),
    getCampaignMission: (...args) => call("BCBSDCMissionSystem", "getCampaignMission", args),
    getCampaignLevel: (...args) => call("BCBSDCMissionSystem", "getCampaignLevel", args),
    refreshMissionStatus: (...args) => call("BCBSDCMissionSystem", "refreshMissionStatus", args),
    calculateMissionStars: (...args) => call("BCBSDCMissionSystem", "calculateMissionStars", args),
    calculateMissionRank: (...args) => call("BCBSDCMissionSystem", "calculateMissionRank", args),

    queueArcadeBossEncounter: (...args) => call("BCBSDCBossSystem", "queueArcadeBossEncounter", args),
    playBossDefeatFinalVideo: (...args) => call("BCBSDCBossSystem", "playBossDefeatFinalVideo", args)
  };
})(window);
