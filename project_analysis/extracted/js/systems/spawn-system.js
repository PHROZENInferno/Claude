// spawner module

/**
 * =============================================================================
 * SPAWNER MODULE
 * =============================================================================
 * Zuständigkeit:
 * - Drop-Wellen
 * - Drop-Auswahl
 * - Spawn-Lanes
 * - Gegner-Spawning
 *
 * Wichtig:
 * - Keine Canvas-Zeichnung.
 * - Keine DOM-Zugriffe.
 * - Keine Kollisionen.
 * - Keine Pickup-Logik.
 */

(function attachSpawner(global) {
  const BUCA_SPAWNER =  CONFIG.SPAWNER ||  {
	  waveMinPause: 0.35,
	  waveMaxPause: 0.95,

	  baseWaveSize: 3,
	  maxWaveSize: 9,

	  intraWaveDelay: 0.16,
	  intraWaveDelayFast: 0.09,

	  enemyGraceTime: 7.5,
	  dangerGraceTime: 5.0,
	  specialGraceTime: 8.0,

	  enemyBaseCooldown: 2.8,
	  enemyMinCooldown: 0.65,

	  specialBaseCooldown: 5.5,
	  specialMinCooldown: 2.4,

	  maxDropsOnScreen: 26,
	  maxEnemiesOnScreen: 9
	};

  let dropIdCounter = 1;

function getDropTypes() {
  return CONFIG.DROP_TYPES || {};
}

function getEnemyTypes() {
  return CONFIG.ENEMY_TYPES || [];
  
}

  const SpawnProfile = global.BCBSDCSpawnProfile;
  if (!SpawnProfile) throw new Error("BCBSDCSpawnProfile must be loaded before spawn-system.js");
  const {
    getDeviceProgression,
    isUnlockedByProgression,
    getSpawnProfile,
    getSpawnBudget,
    getMobileSpawnTuning,
    random,
    randomInt,
    getArcadeEpisode,
    getArcadeEpisodeElapsed
  } = SpawnProfile;

function getCampaignSelectionRemaining(app, type) {
  const profile = getSpawnProfile(app);
  const key = type === "drone" ? "droneSelection" : "weaponSelection";
  const selection = profile?.[key];

  if (!selection || typeof selection !== "object") return Number.POSITIVE_INFINITY;

  const fallbackSlots = Number(selection.slots || 0);
  const remaining = Number.isFinite(Number(selection.remaining)) ? Number(selection.remaining) : fallbackSlots;
  return Math.max(0, Math.floor(remaining));
}

function applySpawnProfileDropBias(app, weights) {
  const profile = getSpawnProfile(app);
  const bias = profile?.dropBias || {};

  for (const type of Object.keys(weights)) {
    const mul = Number(bias[type]);
    if (Number.isFinite(mul)) weights[type] *= Math.max(0, mul);
  }
}

function getEnemyTypeByKey(key) {
  const target = String(key || "").trim();
  if (!target) return null;
  return getEnemyTypes().find((type) => type?.key === target || type?.spriteKey === target || type?.label === target) || null;
}

function createBossEnemy(app, playRect, bossKey) {
  const key = String(bossKey || "").trim();
  const bossDef = window.CONFIG?.BOSSES?.definitions?.[key];
  const baseEnemyType = getEnemyTypeByKey(key);
  if (!key || !bossDef || !playRect) return null;

  const entityFactory = global.BCBSDCBosses?.create;
  if (typeof entityFactory === "function") {
    const boss = entityFactory({ app, playRect, key, bossKey: key, definition: bossDef, baseEnemyType });
    if (boss) return boss;
  }

  const size = Math.max(96, Math.round(Math.min(playRect.w, playRect.h) * 0.22));
  const phaseCount = Math.max(1, Number(bossDef.phases || 1));
  const hpMax = Math.max(12, Math.round(phaseCount * 24 + Number(app.run?.level || 1) * 2.5));
  return {
    id: `boss-${key}-${Date.now()}`,
    key,
    label: bossDef.label || key,
    behavior: "bossHover",
    x: playRect.x + playRect.w * 0.5,
    y: playRect.y + Math.max(90, playRect.h * 0.22),
    spawnX: playRect.x + playRect.w * 0.5,
    spawnY: playRect.y + Math.max(90, playRect.h * 0.22),
    vx: 0,
    vy: 0,
    age: 0,
    size,
    hp: hpMax,
    hpMax,
    score: Math.max(30, Math.round(hpMax * 0.8)),
    color: "#ff955b",
    isBoss: true,
    bossKey: key,
    spriteKey: baseEnemyType?.spriteKey || baseEnemyType?.key || null,
    bossSprites: bossDef.sprites || null,
    hurtTimer: 0,
    deadTimer: 0
  };
}

function resolveBossIntroConfig(bossKey) {
  const cfg = window.CONFIG?.BOSSES || {};
  const key = String(bossKey || "").trim();
  const pickNumber = (value, fallback) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const keyed = Number(value[key]);
      return Number.isFinite(keyed) ? keyed : fallback;
    }
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  };

  return {
    musicLeadMs: Math.max(0, Math.min(30000, pickNumber(cfg.introMusicLeadMs, 19000))),
    videoLeadMs: Math.max(0, Math.min(1500, pickNumber(cfg.introVideoLeadMs ?? cfg.introLeadMs, 360))),
    crossfadeMs: Math.max(120, Math.min(8000, pickNumber(cfg.introCrossfadeMs, 2800))),
    maxIntroMs: Math.max(3500, pickNumber(cfg.introMaxMs, key === "bugBuddy" ? 21000 : 12000)),
    bgmKey: (cfg.bgmByBoss && cfg.bgmByBoss[key]) || "boss1"
  };
}

function startBossAtmosphereAudio(app, bossKey, introCfg) {
  if (!app?.run) return;
  app.run.bossAtmosphereLeadActive = true;
  app.run.bossAtmosphereBossKey = String(bossKey || "").trim();
  app.run.bossAtmosphereLeadMs = introCfg.musicLeadMs;
  app.run.bossAtmosphereLeadStartedAt = Date.now();
  app.run.bossAtmosphereBgmKey = introCfg.bgmKey;

  const audio = window.BCBSDCAudio;
  try {
    // Audio unlock is owned by system.userGesture; BGM requests no-op/queue until unlocked.
    if (typeof audio?.playBossBGM === "function") {
      audio.playBossBGM(introCfg.bgmKey, { immediate: false, fadeMs: introCfg.crossfadeMs, force: true }).catch?.(() => {});
    } else if (typeof audio?.setBgmTrack === "function") {
      audio.setBgmTrack(introCfg.bgmKey, { immediate: false, fadeMs: introCfg.crossfadeMs, force: true }).catch?.(() => {});
    }
  } catch (_) {}
}

const BOSS_INTRO_VIDEO_SOURCES = Object.freeze({
  bugBuddy: "assets/vid/vid_boss-bugbuddy.mp4",
  shieldBug: "assets/vid/vid_shield-bug.mp4",
  mechamiteOverlord: "assets/vid/vid_eye-plant.mp4",
  eyeplant: "assets/vid/vid_eye-plant.mp4"
});

function getBossIntroVideoSrc(bossKey) {
  const key = String(bossKey || "").trim();
  return BOSS_INTRO_VIDEO_SOURCES[key] || BOSS_INTRO_VIDEO_SOURCES.bugBuddy;
}

function configureInlineVideoElement(video, src, options = {}) {
  if (!video) return null;
  const muted = options.muted !== false;
  if (global.BCBSDCVideoGuard?.configure) {
    return global.BCBSDCVideoGuard.configure(video, { src, muted, autoplay: options.autoplay === true, preload: options.preload || "auto" });
  }
  video.setAttribute("playsinline", "true");
  video.setAttribute("webkit-playsinline", "true");
  video.preload = options.preload || "auto";
  video.autoplay = options.autoplay === true;
  video.muted = muted;
  video.defaultMuted = muted;
  video.controls = false;
  video.playsInline = true;
  if (src) video.src = src;
  return video;
}

function primeVideoAsset(app, cacheKey, src, options = {}) {
  if (!app?.run || typeof document === "undefined" || !src) return null;
  app.run.mediaPreloadCache = app.run.mediaPreloadCache || {};
  const absoluteSrc = (() => {
    try { return new URL(src, document.baseURI).href; } catch (_) { return src; }
  })();
  const existing = app.run.mediaPreloadCache[cacheKey];
  if (existing?.video && existing.src === absoluteSrc) return existing.video;

  const video = configureInlineVideoElement(document.createElement("video"), src, {
    muted: options.muted !== false,
    preload: "auto",
    autoplay: false
  });
  video.style.display = "none";
  video.addEventListener("error", () => {
    if (app?.run?.mediaPreloadCache?.[cacheKey]?.video === video) delete app.run.mediaPreloadCache[cacheKey];
  }, { once: true });
  try { video.load?.(); } catch (_) {}
  app.run.mediaPreloadCache[cacheKey] = { src: absoluteSrc, video, createdAt: Date.now() };
  return video;
}

function takePrimedVideoAsset(app, cacheKey, src, options = {}) {
  if (typeof document === "undefined") return null;
  const cache = app?.run?.mediaPreloadCache || {};
  const absoluteSrc = (() => {
    try { return new URL(src, document.baseURI).href; } catch (_) { return src; }
  })();
  const entry = cache[cacheKey];
  let video = null;

  if (entry?.video && entry.src === absoluteSrc) {
    video = entry.video;
    delete cache[cacheKey];
  } else {
    video = document.createElement("video");
  }

  if (video.parentNode) video.parentNode.removeChild(video);
  configureInlineVideoElement(video, src, {
    muted: options.muted !== false,
    preload: "auto",
    autoplay: options.autoplay === true
  });
  video.style.display = "";
  try { video.currentTime = 0; } catch (_) {}
  return video;
}

function primeBossEncounterMedia(app, bossKey) {
  if (!app?.run) return;
  const key = String(bossKey || "").trim();
  if (!key) return;
  const src = getBossIntroVideoSrc(key);
  primeVideoAsset(app, `bossIntro:${key}`, src, { muted: true });

  const introCfg = resolveBossIntroConfig(key);
  const audio = window.BCBSDCAudio;
  try {
    const bgm = audio?.getOrCreateBgmElement?.(introCfg.bgmKey);
    bgm?.load?.();
  } catch (_) {}

  if (key === "bugBuddy") {
    app.run.audioPreloadCache = app.run.audioPreloadCache || {};
    app.run.audioPreloadCache.bugbuddyfinal = audio?.preloadMediaSFX?.("assets/audio/bgm_boss-bugbuddy-final.mp3", {
      cacheKey: "bossIntro:bugbuddyfinal",
      volume: 1.0
    }) || app.run.audioPreloadCache.bugbuddyfinal || null;
  }
}

function clearBossTransitionCombat(app, options = {}) {
  if (!app?.combat) return;
  const keepBoss = options.keepBoss === true;
  if (Array.isArray(app.combat.enemies)) {
    app.combat.enemies = keepBoss
      ? app.combat.enemies.filter((enemy) => enemy?.isBoss && !enemy?.isDying)
      : [];
  }
  if (options.clearDrops !== false && Array.isArray(app.combat.drops)) app.combat.drops.length = 0;
  if (options.clearProjectiles !== false && Array.isArray(app.combat.projectiles)) app.combat.projectiles.length = 0;
  const spawner = app.run?.bucaSpawner;
  if (spawner) {
    spawner.waveActive = false;
    spawner.waveBudget = 0;
    spawner.waveDelay = 0;
    spawner.wavePause = Math.max(0.5, Number(BUCA_SPAWNER.waveMinPause || 0.35));
    spawner.enemyCooldown = Math.max(1.2, Number(BUCA_SPAWNER.enemyBaseCooldown || 1.2));
    spawner.specialCooldown = Math.max(2.0, Number(BUCA_SPAWNER.specialBaseCooldown || 3.2));
  }
}

function playBossIntroVideoBubble(app, bossKey) {
  if (!app?.run || !bossKey || typeof document === "undefined") return false;
  const normalizedBossKey = String(bossKey || "").trim();
  const src = getBossIntroVideoSrc(normalizedBossKey);
  if (!src) return false;

  primeBossEncounterMedia(app, normalizedBossKey);

  app.run.bossIntroVideoShown = app.run.bossIntroVideoShown || {};
  if (app.run.bossIntroVideoShown[normalizedBossKey]) {
    app.run.bossAtmosphereLeadActive = false;
    app.run.bossIntroPreparing = false;
    app.run.bossIntroActive = false;
    clearBossTransitionCombat(app, { clearDrops: true, clearProjectiles: true });
    app.run.bossFightActive = normalizedBossKey || null;
    if (!Number.isFinite(Number(app.run.bossFightStartedAt))) {
      app.run.bossFightStartedAt = Number(app.run?.elapsed || 0);
    }
    return true;
  }
  app.run.bossIntroVideoShown[normalizedBossKey] = true;

  const introCfg = resolveBossIntroConfig(normalizedBossKey);
  startBossAtmosphereAudio(app, normalizedBossKey, introCfg);

  app.fx = app.fx || {};
  app.fx.blur = Math.max(app.fx.blur || 0, 1.25);

  /**
   * Phase 8.4:
   * Der 19-Sekunden-Vorlauf ist wieder da, aber nur als Audio-/Atmosphaerenphase.
   * Gameplay und Pod bleiben aktiv. Erst die kurze sichtbare Video-Phase setzt
   * cinematicFreezeGameplay=true. Dadurch entsteht die gewuenschte duestere
   * Boss-Ankuendigung ohne den alten 19-Sekunden-Freeze.
   */
  app.fx.cinematicFreezeGameplay = false;
  app.fx.cinematicTimeScale = 1;
  app.run.bossIntroPreparing = false;
  app.run.bossIntroActive = false;
  app.run.bossFightActive = null;
  app.run.bossIntroMediaFailed = false;
  app.run.bossIntroMediaTimedOut = false;

  global.Systems?.triggerSplashEvent?.(app, "danger", {
    text: "BOSS INBOUND",
    glow: "#8fe6ff",
    color: "#ffffff",
    duration: 2200,
    size: 40,
    shake: 8,
    priority: 8,
    bgVariant: "burst",
    icon: ""
  });

  let overlay = null;
  let video = null;
  let freezeReleased = false;
  let finished = false;
  let startTimer = 0;
  let prepareTimer = 0;
  let maxTimer = 0;
  let stopVideoGuard = null;

  const scheduleIntroWatchdog = (durationMs) => {
    clearTimeout(maxTimer);
    const safeDuration = Math.max(introCfg.maxIntroMs, Number(durationMs) || 0, 12000);
    maxTimer = setTimeout(() => {
      app.run.bossIntroMediaTimedOut = true;
      finish();
    }, safeDuration + 1600);
  };

  const createVideoOverlay = () => {
    overlay = document.createElement("div");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.zIndex = "80";
    overlay.style.pointerEvents = "none";
    overlay.style.background = "rgba(0,0,0,0.18)";
    overlay.style.backdropFilter = "none";
    overlay.style.opacity = "0";
    overlay.style.transition = "opacity 360ms ease";

    video = takePrimedVideoAsset(app, `bossIntro:${normalizedBossKey}`, src, { muted: true, autoplay: false });
    video.style.position = "absolute";
    video.style.inset = "0";
    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "cover";
    video.style.opacity = "0";
    video.style.transition = "opacity 420ms ease";

    overlay.appendChild(video);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => {
      overlay.style.opacity = "1";
    });

    video.addEventListener("loadedmetadata", () => {
      const durationMs = Number(video.duration) * 1000;
      if (Number.isFinite(durationMs) && durationMs > 0) scheduleIntroWatchdog(durationMs);
    }, { once: true });
    video.addEventListener("playing", () => {
      if (!maxTimer) scheduleIntroWatchdog(introCfg.maxIntroMs);
    }, { once: true });
    video.addEventListener("ended", finish, { once: true });
    video.addEventListener("error", () => {
      app.run.bossIntroMediaFailed = true;
      finish();
    }, { once: true });
    if (global.BCBSDCVideoGuard?.watch) {
      stopVideoGuard = global.BCBSDCVideoGuard.watch(video, {
        label: "boss-intro",
        maxMs: introCfg.maxIntroMs,
        stallMs: 6500,
        durationPadMs: 1600,
        onFinish: (reason) => {
          if (reason === "timeout" || reason === "stalled") app.run.bossIntroMediaTimedOut = true;
          finish();
        }
      });
    }
  };

  const releaseFreeze = () => {
    if (freezeReleased) return;
    freezeReleased = true;
    app.fx.cinematicFreezeGameplay = false;
    app.fx.cinematicTimeScale = 1;
    app.fx.blur = Math.max(0, (app.fx.blur || 0) - 4);
  };

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(startTimer);
    clearTimeout(prepareTimer);
    clearTimeout(maxTimer);
    if (stopVideoGuard) {
      const stop = stopVideoGuard;
      stopVideoGuard = null;
      stop();
    }
    releaseFreeze();
    try {
      video?.pause?.();
      if (video) {
        video.removeAttribute("src");
        video.load?.();
      }
    } catch (_) {}
    clearBossTransitionCombat(app, { clearDrops: true, clearProjectiles: true });
    app.run.bossAtmosphereLeadActive = false;
    app.run.bossIntroPreparing = false;
    app.run.bossIntroActive = false;
    app.run.bossFightActive = normalizedBossKey || null;
    app.run.bossFightStartedAt = Number(app.run?.elapsed || 0);
    global.Systems?.triggerSplashEvent?.(app, "danger", {
      text: "BOSS FIGHT",
      glow: "#ff9f5b",
      color: "#ffffff",
      duration: 2200,
      size: 44,
      shake: 9,
      priority: 9,
      bgVariant: "burst",
      icon: ""
    });
    if (overlay) overlay.style.opacity = "0";
    if (video) video.style.opacity = "0";
    setTimeout(() => overlay?.remove?.(), 520);
  }

  const startVideoPhase = () => {
    if (finished) return;
    app.run.bossAtmosphereLeadActive = false;
    app.run.bossIntroPreparing = false;
    app.run.bossIntroActive = true;
    app.fx.cinematicFreezeGameplay = true;
    app.fx.cinematicTimeScale = 0;
    app.fx.blur = Math.max(app.fx.blur || 0, 3.25);
    clearBossTransitionCombat(app, { clearDrops: true, clearProjectiles: true });
    createVideoOverlay();
    if (video) video.style.opacity = "1";
    if (normalizedBossKey === "bugBuddy") {
      try {
        // Audio unlock is owned by system.userGesture; SFX will queue/no-op until unlocked.
        window.BCBSDCAudio?.playSFX?.("bugbuddyfinal", { volume: 1.0, playbackRate: 1.0 });
      } catch (_) {}
    }
    const playPromise = global.BCBSDCVideoGuard?.play
      ? global.BCBSDCVideoGuard.play(video, { mutedRetry: true })
      : (video && typeof video.play === "function" ? video.play() : null);
    if (playPromise && typeof playPromise.then === "function") {
      playPromise.then((ok) => {
        if (ok === false) {
          app.run.bossIntroMediaFailed = true;
          finish();
        }
      }).catch(() => {
        app.run.bossIntroMediaFailed = true;
        finish();
      });
    }
    scheduleIntroWatchdog(introCfg.maxIntroMs);
  };

  const setPreparePhase = () => {
    if (finished) return;
    app.run.bossIntroPreparing = true;
    app.fx.blur = Math.max(app.fx.blur || 0, 3.25);
    clearBossTransitionCombat(app, { clearDrops: true, clearProjectiles: true });
    primeVideoAsset(app, `bossIntro:${normalizedBossKey}`, src, { muted: true });
    prepareTimer = setTimeout(startVideoPhase, introCfg.videoLeadMs);
  };

  startTimer = setTimeout(setPreparePhase, introCfg.musicLeadMs);
  return true;
}

function consumeMissionDrop(app) {
  const profile = getSpawnProfile(app);
  const script = profile?.missionScript;
  const bursts = Array.isArray(script?.dropBursts) ? script.dropBursts : [];
  const elapsed = getSpawnTimelineElapsed(app);

  for (const burst of bursts) {
    if (!burst || burst.done) continue;
    if (elapsed < Number(burst.at || 0)) continue;

    burst.done = true;
    return String(burst.type || "").trim() || null;
  }

  return null;
}

function consumeMissionEnemy(app) {
  const profile = getSpawnProfile(app);
  const script = profile?.missionScript;
  const bursts = Array.isArray(script?.enemyBursts) ? script.enemyBursts : [];
  const elapsed = getSpawnTimelineElapsed(app);

  for (const burst of bursts) {
    if (!burst || burst.done) continue;
    if (elapsed < Number(burst.at || 0)) continue;

    burst.done = true;
    if (burst?.boss) {
      const bossRaw = typeof burst.boss === "boolean" ? burst.key : burst.boss;
      const bossKey = String(bossRaw || burst.key || "").trim();
      if (bossKey) {
        app.run.pendingBossIntroVideo = bossKey;
      }
    }
    return getEnemyTypeByKey(burst.key);
  }

  return null;
}

function getEnemyLimit(app) {
  const deviceProfile = getDeviceProgression(app);
  const spawnBudget = getSpawnBudget(app);
  const base = Number(BUCA_SPAWNER.maxEnemiesOnScreen || 9);
  const level = getSpawnTimelineLevel(app);
  const ramp = Math.max(0, level - 1);
  const add = Number(deviceProfile.enemyMaxAdd || 0);
  const budgetAdd = Number.isFinite(Number(spawnBudget.enemyMaxAdd)) ? Number(spawnBudget.enemyMaxAdd) : 0;
  return Math.max(1, Math.round(base + budgetAdd + add + Math.min(add, ramp * 1.25)));
}
function getArcadeStageTuning(app, episode = null) {
  const ep = Math.max(1, Math.floor(Number(episode || getArcadeEpisode(app) || 1)));
  const stageIndex = Math.max(0, ep - 1);
  const cfg = window.CONFIG?.BOSSES?.arcade || {};
  const step = Math.max(0.025, Math.min(0.18, Number(cfg.stageDifficultyStep || 0.075)));
  const pressure = Math.min(1.35, stageIndex * step);
  return { episode: ep, stageIndex, step, pressure };
}
function getSpawnTimelineElapsed(app) {
  const absoluteElapsed = Math.max(0, Number(app?.run?.elapsed || 0));
  if (app?.run?.campaignMode) return absoluteElapsed;
  const episode = getArcadeEpisode(app);
  return episode >= 2 ? Math.max(0, getArcadeEpisodeElapsed(app)) : absoluteElapsed;
}

function getSpawnTimelineLevel(app) {
  const absoluteLevel = Math.max(1, Math.floor(Number(app?.run?.level || 1)));
  if (app?.run?.campaignMode) return absoluteLevel;
  const episode = getArcadeEpisode(app);
  if (episode < 2) return absoluteLevel;
  const startLevel = Math.max(1, Math.floor(Number(app?.run?.arcadeEpisodeStartLevel || absoluteLevel)));
  return Math.max(1, absoluteLevel - startLevel + 1);
}

function resetArcadeEventProgression(app, episode = 1) {
  if (!app?.run?.arcadeEvents || typeof app.run.arcadeEvents !== "object") return;
  const elapsed = Math.max(0, Number(app.run.elapsed || 0));
  const ep = Math.max(1, Math.floor(Number(episode || getArcadeEpisode(app) || 1)));
  const stageDelay = ep >= 2 ? 95 : 135;
  app.run.arcadeEvents.active = [];
  app.run.arcadeEvents.nextAt = elapsed + stageDelay + random(app) * 22;
  app.run.arcadeEvents.lastTriggeredAt = elapsed;
  app.run.arcadeEvents.beatStep = 0;
}


  /**
 * Initialisiert fehlende BuCA-Spawner-Werte nachträglich.
 * Dadurch muss defaultRunState() nicht zwingend sofort erweitert werden.
 */

  function ensureBucaSpawnerState(app) {
    if (!app.run) return;

    if (!app.run.bucaSpawner) {
      app.run.bucaSpawner = {
        waveActive: false,
        waveBudget: 0,
        waveDelay: 0,
        wavePause: 0.65,

        enemyCooldown: BUCA_SPAWNER.enemyGraceTime,
        specialCooldown: BUCA_SPAWNER.specialGraceTime,

        lastLane: -1,
        laneRepeat: 0
      };
    }
    const rules = global.BCBSDCArcadeModes?.spawnRules?.(app) || null;
    if (rules?.variant && app.run.bucaSpawner._arcadeVariantPrimed !== rules.variant) {
      if (Number.isFinite(Number(rules.initialEnemyCooldown))) {
        app.run.bucaSpawner.enemyCooldown = Math.min(
          Math.max(0, Number(rules.initialEnemyCooldown)),
          Math.max(0, Number(app.run.bucaSpawner.enemyCooldown || 0))
        );
      }
      app.run.bucaSpawner._arcadeVariantPrimed = rules.variant;
    }
  }


/**
 * Gewichtete Auswahl mit dynamischer BuCA-Logik.
 *
 * Unterschied zu alter Logik:
 * - Nicht alle DROP_TYPES haben dauerhaft gleiche Chance.
 * - Run-Zeit, Level und Difficulty steuern Risiko/Specials.
 * - Am Anfang fast nur Buds.
 */
  function pickDropType(app, forceSpecial = false) {
    const DROP_TYPES = getDropTypes();

    const elapsed = getSpawnTimelineElapsed(app);
    const level = getSpawnTimelineLevel(app);
    const difficulty = app.run?.difficulty || 1;

    const allowDanger = elapsed >= BUCA_SPAWNER.dangerGraceTime;
    const allowSpecial = elapsed >= BUCA_SPAWNER.specialGraceTime;
    const allowHighTier = elapsed >= Math.max(BUCA_SPAWNER.specialGraceTime + 18, 45) || level >= 4;
    const allowHardmode = elapsed >= 95 || level >= 8 || difficulty >= 2.4;
    const allowWeaponUpgrade = allowSpecial && isUnlockedByProgression(app, "weapons") && getCampaignSelectionRemaining(app, "weapon") > 0;
    const allowDroneDrop = allowSpecial && isUnlockedByProgression(app, "drone") && getCampaignSelectionRemaining(app, "drone") > 0;

    const weights = {
      bud: 64,
      primeBud: allowSpecial ? 5.5 + Math.min(3, level * 0.25) : 0,
      goldenBud: allowHighTier ? 1.7 + Math.min(1.4, level * 0.12) : 0,
      crystalBud: allowHighTier ? 1.2 + Math.min(1.2, difficulty * 0.22) : 0,
      dryBud: 7 + Math.min(8, level * 0.7),
      moldBud: allowDanger ? 3.8 + Math.min(9, difficulty * 0.75) : 0,
      infectedBud: allowDanger && level >= 3 ? 1.6 + Math.min(5, difficulty * 0.45) : 0,
      blackBud: allowHardmode ? 0.45 + Math.min(1.5, difficulty * 0.18) : 0,
      glitchDrop: allowHardmode ? 0.35 + Math.min(1.2, level * 0.06) : 0,

      shield: allowSpecial ? 3 : 0,
      medikit: allowSpecial && app.run.lives < app.run.maxLives ? 3 : 0,
      uvLaser: allowSpecial ? 2 : 0,
      pestcontrol: allowSpecial ? 1.5 : 0,
      systemClean: allowDanger ? 1.4 : 0,
      vacMag: allowSpecial ? 2.5 : 0,
      weapons: allowWeaponUpgrade ? 3 : 0,
      drone: allowDroneDrop ? 1.8 : 0,
      comboSpark: allowSpecial ? 2.7 : 0,
      seedCache: allowHighTier ? 1.1 : 0,
      terpShard: allowHighTier ? 0.45 : 0,
      neroTerpBooster: allowHighTier ? 0.42 + Math.min(0.65, difficulty * 0.08) : 0,
      giantBud: 0
    };

    if (forceSpecial && allowSpecial) {
      weights.bud = 0;
      weights.moldBud = 0;
      weights.infectedBud = allowDanger ? Math.max(0, weights.infectedBud - 1) : 0;
      weights.dryBud += 6;
      weights.primeBud += 6;
      weights.goldenBud += allowHighTier ? 4 : 0;
      weights.crystalBud += allowHighTier ? 3 : 0;
      weights.shield += 5;
      weights.medikit += app.run.lives < app.run.maxLives ? 5 : 0;
      weights.uvLaser += 5;
      weights.comboSpark += 5;
      weights.seedCache += allowHighTier ? 3 : 0;
      weights.terpShard += allowHighTier ? 1.2 : 0;
      weights.neroTerpBooster += allowHighTier ? 1.8 : 0;
      weights.systemClean += allowDanger ? 3 : 0;
      if (allowWeaponUpgrade) weights.weapons += 6;
      weights.vacMag += 4;
      weights.pestcontrol += 3;
      if (allowDroneDrop) weights.drone += 3;
    }

    applySpawnProfileDropBias(app, weights);
    const arcadeRules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
    if (arcadeRules.arcadeEvents !== false) global.BCBSDCArcadeEvents?.applyDropBias?.(app, weights);
    global.BCBSDCArcadeModes?.filterDropWeights?.(app, weights);

    const entries = Object.entries(weights).filter(([type, weight]) => {
      return DROP_TYPES[type] && weight > 0;
    });

    const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0);
    if (!entries.length || totalWeight <= 0) return arcadeRules.allowDrops === false ? "" : "bud";

    let roll = random(app) * totalWeight;

    for (let i = 0; i < entries.length; i += 1) {
      const [type, weight] = entries[i];
      roll -= weight;

      if (roll <= 0) return type;
    }

    return "bud";
  }

/**
 * Ermittelt eine Spawn-Lane.
 *
 * BuCA-Feeling:
 * - Nicht komplett random-chaotisch.
 * - Drops sollen lesbare Bahnen haben.
 * - Gleiche Lane darf vorkommen, aber nicht endlos.
 */
  function pickSpawnLane(app, playRect, laneCount = 7) {
    ensureBucaSpawnerState(app);

    const spawner = app.run.bucaSpawner;
    const safeLaneCount = Math.max(3, laneCount | 0);

    let lane = Math.floor(random(app) * safeLaneCount);

    if (lane === spawner.lastLane) {
      spawner.laneRepeat += 1;

      if (spawner.laneRepeat >= 2) {
        lane = (lane + 1 + Math.floor(random(app) * (safeLaneCount - 1))) % safeLaneCount;
        spawner.laneRepeat = 0;
      }
    } else {
      spawner.laneRepeat = 0;
    }

    spawner.lastLane = lane;

    const laneW = playRect.w / safeLaneCount;
    const laneCenter = playRect.x + laneW * lane + laneW * 0.5;
    const jitter = (random(app) - 0.5) * laneW * 0.42;

    return Utils.clamp(
      laneCenter + jitter,
      playRect.x + 36,
      playRect.x + playRect.w - 36
    );
  }

  function getEarlyDropTempoScale(app) {
    const difficulty = Math.max(0, Number(app?.run?.difficulty || 0));
    const level = Math.max(1, Number(app?.run?.level || app?.state?.level || 1));
    // 1.9.8:16: Early buds must be readable. Ramp up through difficulty/level
    // instead of starting with late-game gravity and terminal velocity.
    return Math.max(0.70, Math.min(1, 0.70 + difficulty * 0.028 + Math.max(0, level - 1) * 0.012));
  }

  function getMobileDropPhysics(app, playRect, cfg) {
    const mobile = !!app?.device?.isMobile;
    const tuning = window.CONFIG?.MOBILE?.dropPhysics || {};
    if (!mobile && tuning.applyToDesktop !== true) {
      return { vyMul: 1, gravityMul: 1, terminalMul: 1, minTravelSec: 0 };
    }
    const safe = (value, fallback, min, max) => {
      const n = Number(value);
      return Math.max(min, Math.min(max, Number.isFinite(n) && n > 0 ? n : fallback));
    };
    return {
      vyMul: safe(tuning.vyMul, 0.68, 0.35, 1.05),
      gravityMul: safe(tuning.gravityMul, 0.58, 0.25, 1.05),
      terminalMul: safe(tuning.terminalMul, 0.72, 0.35, 1.05),
      minTravelSec: safe(tuning.minTravelSec, 2.35, 0, 5)
    };
  }


function shouldSpawnArcadeSupportDrop(app, forcedType) {
    const rules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
    if (rules.variant !== "bug_hunter") return true;
    const chance = Math.max(0, Math.min(1, Number(rules.bugHunterDropSpawnChance || 0)));
    if (chance >= 1) return true;
    // Even forced special ticks stay rare in Bug Hunter; UV/weapon/shield are support drops, not wave filler.
    const roll = random(app);
    if (roll <= chance) return true;
    return false;
  }

/**
 * Spawnt einen einzelnen Drop oberhalb des Spielbereichs.
 */
  function spawnDrop(app, playRect, forcedType) {
    if (!playRect) return null;
    const arcadeRules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
    if (arcadeRules.allowDrops === false) return null;

    const DROP_TYPES = getDropTypes();

    if (!shouldSpawnArcadeSupportDrop(app, forcedType)) return null;

    const forcedAllowed = forcedType && DROP_TYPES[forcedType] && global.BCBSDCArcadeModes?.allowsDropType?.(app, forcedType) !== false;
    const type = forcedAllowed ? forcedType : pickDropType(app);

    const cfg = DROP_TYPES[type];
    if (!cfg || global.BCBSDCArcadeModes?.allowsDropType?.(app, type) === false) return null;

    const laneCount = playRect.w < 520 ? 5 : 7;
    const dropPhysics = getMobileDropPhysics(app, playRect, cfg);
    const earlyTempo = getEarlyDropTempoScale(app);
    const baseDropVy = cfg.vy * (1 + app.run.difficulty * 0.038) * 0.34 * earlyTempo;
    const baseDropGravity = (315 + cfg.vy * 0.48) * (0.82 + earlyTempo * 0.18);
    const baseDropTerminalVy = (430 + app.run.difficulty * 46) * (0.86 + earlyTempo * 0.14);
    const maxMobileTravelVy = dropPhysics.minTravelSec > 0
      ? Math.max(160, Number(playRect.h || 0) / dropPhysics.minTravelSec)
      : Infinity;

    const drop = (typeof global.BCBSDCDrops?.create === "function")
      ? global.BCBSDCDrops.create({
          app,
          playRect,
          type,
          config: cfg,
          laneCount,
          id: `drop-${dropIdCounter++}`,
          random: () => random(app),
          pickSpawnLane: (laneApp, rect, lanes) => pickSpawnLane(app, rect, lanes)
        })
      : {
          id: `drop-${dropIdCounter++}`,
          type,

          x: pickSpawnLane(app, playRect, laneCount),
          y: playRect.y - 40,
          vx: 0,

          vy: baseDropVy * dropPhysics.vyMul,
          gravity: baseDropGravity * dropPhysics.gravityMul,
          terminalVy: Math.min(baseDropTerminalVy * dropPhysics.terminalMul, maxMobileTravelVy),

          size: cfg.size,
          rot: random(app) * Math.PI * 2,
          rotSpeed: (random(app) - 0.5) * 2.4,
          windShear: 0,
          windSide: "",
          windSpin: 0,
          value: cfg.value,
          spriteKey: cfg.spriteKey,
          collected: false
        };

    if (!drop) return null;
    if (arcadeRules.arcadeEvents !== false) global.BCBSDCArcadeEvents?.applySpawnDrop?.(app, drop, playRect);
    app.combat.drops.push(drop);
    return drop;
  }

/**
 * Spawn-Logik mit BuCA-kompatibler Benennung.
 */
  function spawnItem(app, playRect, forcedType) {
    return spawnDrop(app, playRect, forcedType);
  }

/**
 * Gegner erzeugen.
 *
 * BuCA-ähnlich:
 * - Gegner kommen nicht sofort.
 * - Gegner laufen in Bursts/Intervallen.
 * - Schwierigkeit erhöht HP, Speed und Spawnrate.
 */
  function pickEnemyType(app) {
    const ENEMY_TYPES = getEnemyTypes();
    const level = getSpawnTimelineLevel(app);
    const difficulty = Math.max(1, Number(app.run?.difficulty || 1));
    const missionPressure = app.run?.campaignMode
      ? Math.max(0, Math.min(Number(window.CONFIG?.CAMPAIGN_UI?.totalMissions || 130), Number(app.run.campaignLevel || 1)))
      : 0;
    const episode = getArcadeEpisode(app);
    const episodePressure = episode >= 2 ? 2 + Math.min(4, Math.floor(getArcadeEpisodeElapsed(app) / 75)) : 0;
    const episodeUnlockOffset = episode >= 2 ? Math.min(10, Math.max(0, episode - 1) * 3) : 0;
    const effectiveLevel = level + Math.floor(missionPressure / 8) + episodePressure + episodeUnlockOffset;
    const spawnBudget = getSpawnBudget(app);
    const episodeBias = spawnBudget.episodeEnemyBias || null;
    const familyBias = spawnBudget.enemyFamilyBias || null;

    const arcadeRules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
    const tutorialOrder = arcadeRules.tutorialRun === true && Array.isArray(arcadeRules.tutorialEnemyOrder)
      ? arcadeRules.tutorialEnemyOrder.filter(Boolean)
      : [];
    if (tutorialOrder.length && app?.run) {
      const start = Math.max(0, Math.floor(Number(app.run.tutorialEnemyOrderIndex || 0)));
      for (let attempt = 0; attempt < tutorialOrder.length; attempt += 1) {
        const key = String(tutorialOrder[(start + attempt) % tutorialOrder.length] || "");
        const type = ENEMY_TYPES.find((candidate) => candidate && candidate.key === key);
        if (type) {
          app.run.tutorialEnemyOrderIndex = start + attempt + 1;
          return type;
        }
      }
    }

    const entries = ENEMY_TYPES
      .filter((type) => type && effectiveLevel >= (type.minLevel || 1))
      .map((type) => {
        const growth = Number(type.weightGrowth || 0);
        const base = Number(type.baseWeight || 1);
        const unlockedFor = Math.max(0, effectiveLevel - (type.minLevel || 1));
        const latePressure = type.key === "fungusGnat" ? Math.min(8, difficulty * 0.55) : 0;
        const bias = episodeBias && Number.isFinite(Number(episodeBias[type.key])) ? Math.max(0, Number(episodeBias[type.key])) : 1;
        const familyKey = String(type.taxonomy || type.family || type.enemyClass || "").toLowerCase();
        const familyMul = familyBias && Number.isFinite(Number(familyBias[familyKey])) ? Math.max(0, Number(familyBias[familyKey])) : 1;
        const weight = Math.max(0.1, (base + growth * unlockedFor + latePressure) * bias * familyMul);
        return [type, weight];
      });

    if (!entries.length) return ENEMY_TYPES[0] || null;

    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = random(app) * total;

    for (let i = 0; i < entries.length; i += 1) {
      const [type, weight] = entries[i];
      roll -= weight;
      if (roll <= 0) return type;
    }

    return entries[entries.length - 1][0];
  }

  function getEnemyGroupSize(app, type, difficulty) {
    const min = Math.max(1, Number(type.groupMin || 1) | 0);
    const max = Math.max(min, Number(type.groupMax || min) | 0);
    const difficultyBonus = Math.min(2, Math.floor(Math.max(0, difficulty - 5) / 4));
    return Utils.clamp(
      min + Math.floor(random(app) * (max - min + 1)) + difficultyBonus,
      min,
      max + difficultyBonus
    );
  }

  function createEnemyFromType(app, playRect, type, groupIndex = 0, groupCount = 1, originX = null) {
    const entityFactory = global.BCBSDCEnemies?.createFromType;
    if (typeof entityFactory === "function") {
      const created = entityFactory({
        app,
        playRect,
        type,
        groupIndex,
        groupCount,
        originX,
        random: () => random(app),
        pickSpawnLane: (laneApp, rect, lanes) => pickSpawnLane(app, rect, lanes),
        deviceProfile: getDeviceProgression(app)
      });
      if (created) return created;
    }

    const missionPressure = app.run?.campaignMode ? Math.max(0, Math.min(Number(window.CONFIG?.CAMPAIGN_UI?.totalMissions || 130), Number(app.run.campaignLevel || 1))) : 0;
    const stageTuning = getArcadeStageTuning(app);
    const effectiveLevel = (app.run?.level || 1) + Math.floor(missionPressure / 8) + Math.floor(stageTuning.stageIndex * 0.75);
    const profile = getDeviceProgression(app);
    const difficulty = Math.max(1, Number(app.run?.difficulty || 1)) * Number(profile.enemyDifficultyMul || 1) * (1 + Math.min(0.35, stageTuning.pressure * 0.22));
    const behavior = type.behavior || "fall";
    const baseSize = (26 + random(app) * 14) * (type.sizeMul || 1) * (1 + missionPressure * 0.0015) * (1 + Math.min(0.10, stageTuning.pressure * 0.05));
    const baseHp = (1 + Math.floor(effectiveLevel / 4)) * (type.hpMul || 1) * (1 + Math.min(0.30, stageTuning.pressure * 0.18));
    const phase = random(app) * Math.PI * 2;
    const spread = Number(type.spread || 0);
    const slotOffset = groupCount > 1
      ? (groupIndex - (groupCount - 1) * 0.5) * (spread / Math.max(1, groupCount - 1))
      : 0;

    let x = originX ?? pickSpawnLane(app, playRect, playRect.w < 520 ? 5 : 8);
    let y = playRect.y - 58 - random(app) * 50;
    let vx = (random(app) - 0.5) * (type.speedX || 24);
    let vy = (type.speedY || 100) * (1 + difficulty * 0.045);
    let anchorX = x;
    let fromLeft = null;
    let flight = null;

    if (behavior === "screenFly" || behavior === "fastFly" || behavior === "glide") {
      fromLeft = random(app) < 0.5;
      x = fromLeft ? playRect.x - 46 - random(app) * 42 : playRect.x + playRect.w + 46 + random(app) * 42;
      y = playRect.y + playRect.h * (0.12 + random(app) * 0.45) + slotOffset * 0.35;
      vx = (fromLeft ? 1 : -1) * (type.speedX || 130) * (1 + difficulty * 0.025);
      vy = ((random(app) - 0.35) * (type.speedY || 20));
      anchorX = x;
    } else {
      x = Utils.clamp(x + slotOffset + (random(app) - 0.5) * 18, playRect.x + 24, playRect.x + playRect.w - 24);
      y -= random(app) * 24 + groupIndex * 6;
      anchorX = x;
    }

    if (behavior === "heavyFall" || behavior === "heavyClusterFall") {
      vy *= 1.08 + Math.min(0.22, difficulty * 0.018);
      vx *= 0.45;
    }

    if (behavior === "silkDescend") {
      vy *= 0.62;
      vx *= 0.28;
      y = playRect.y - 24 - groupIndex * 18 - random(app) * 20;
    }

    if (behavior === "screenFly" || behavior === "fastFly" || behavior === "glide") {
      const speed = Math.max(40, Number(type.speedX || 120));
      flight = {
        fromLeft,
        targetVx: vx,
        targetVy: vy,
        turnTimer: 0.18 + random(app) * 0.44,
        targetY: y,
        noiseA: 4.8 + random(app) * 3.6,
        noiseB: 3.2 + random(app) * 3.0,
        noiseX: (behavior === "fastFly" ? 190 : behavior === "glide" ? 76 : 130) * (0.72 + random(app) * 0.42),
        noiseY: (behavior === "fastFly" ? 135 : behavior === "glide" ? 58 : 96) * (0.70 + random(app) * 0.50),
        burst: behavior === "fastFly" ? 1.18 + random(app) * 0.46 : behavior === "glide" ? 0.74 + random(app) * 0.24 : 0.92 + random(app) * 0.34,
        maxAge: behavior === "fastFly" ? 6.6 + random(app) * 2.6 : behavior === "glide" ? 9.5 + random(app) * 3.4 : 8.0 + random(app) * 3.0,
        speed
      };
    } else if (behavior === "flutterFall") {
      flight = {
        targetVx: vx,
        turnTimer: 0.16 + random(app) * 0.42,
        flutterDir: random(app) < 0.5 ? -1 : 1,
        noiseA: 5.8 + random(app) * 3.8,
        noiseX: 42 + random(app) * 46
      };
    }

    return {
      id: `e-${Date.now()}-${Math.floor(random(app) * 9999)}-${groupIndex}`,
      key: type.key || type.spriteKey || "enemy",
      label: type.label || type.key || "Pest",
      behavior,
      x,
      y,
      spawnX: x,
      spawnY: y,
      anchorX,
      vx,
      vy,
      windShear: 0,
      windSide: "",
      windSpin: 0,
      age: 0,
      phase,
      wobble: 0.7 + random(app) * 0.9,
      amplitude: behavior === "fastFly" ? 34 : behavior === "screenFly" ? 24 : behavior === "glide" ? 42 : 12,
      size: baseSize,
      hp: Math.max(1, Math.round(baseHp)),
      score: Math.max(
        1,
        Math.round((2 + Math.floor(effectiveLevel * 0.5)) * (type.scoreMul || 1))
      ),
      color: type.color,
      spriteKey: type.spriteKey,
      spriteFrames: Array.isArray(type.spriteFrames) ? type.spriteFrames.slice() : [],
      assetFacing: type.assetFacing || window.BCBSDCEnemyData?.enemyAssetFacingFor?.(type.assetNr) || "U",
      assetFacingCodes: Array.isArray(type.assetFacingCodes) ? type.assetFacingCodes.slice() : window.BCBSDCEnemyData?.enemyAssetFacingCodes?.(type.assetFacing || window.BCBSDCEnemyData?.enemyAssetFacingFor?.(type.assetNr) || "U") || ["U"],
      assetFacingPrimary: type.assetFacingPrimary || (Array.isArray(type.assetFacingCodes) && type.assetFacingCodes[0]) || "U",
      assetKey: type.assetKey || "",
      assetNr: type.assetNr || 0,
      taxonomy: type.taxonomy || "",
      family: type.family || type.enemyClass || "",
      enemyClass: type.enemyClass || type.family || "",
      descriptionDe: type.descriptionDe || "",
      spawnSide: fromLeft === null ? "" : (fromLeft ? "left" : "right"),
      flightProfile: type.flightProfile || "",
      flight
    };
  }

  /**
   * Gegner erzeugen.
   * Levelprogression:
   * - Spinnenmilben/Schildlaeuse/Thripse kommen in Gruppen.
   * - Trauermuecken fliegen haeufiger quer durch den Bildschirm.
   * - Minierfliegen, Raupen und Wolllaeuse bleiben vereinzelte Bedrohungen.
   */
  function spawnEnemy(app, playRect, forcedType = null) {
    if (!playRect) return null;

    const type = forcedType || pickEnemyType(app);
    if (!type) return null;

    const profile = getDeviceProgression(app);
    const difficulty = Math.max(1, Number(app.run?.difficulty || 1)) * Number(profile.enemyDifficultyMul || 1);
    const extraGroup = (app.device?.screen === "desktop" && (app.run?.level || 1) >= 2) ? Number(profile.enemyGroupBonus || 0) : 0;
    const groupCount = getEnemyGroupSize(app, type, difficulty) + extraGroup;
    const originX = pickSpawnLane(app, playRect, playRect.w < 520 ? 5 : 8);
    const spawned = [];

    for (let i = 0; i < groupCount; i += 1) {
      if ((app.combat.enemies?.length || 0) >= getEnemyLimit(app)) break;
      const enemy = createEnemyFromType(app, playRect, type, i, groupCount, originX);
      if (enemy && global.BCBSDCArcadeEvents?.triggerModifierSplash) {
        if (enemy.behavior === "fastFly") global.BCBSDCArcadeEvents.triggerModifierSplash(app, "enemyFast", enemy, playRect, { chance: i === 0 ? 0.25 : 0.08 });
        else if (Number(enemy.size || 0) <= 17) global.BCBSDCArcadeEvents.triggerModifierSplash(app, "enemyMini", enemy, playRect, { chance: i === 0 ? 0.18 : 0.06 });
        else if (Number(enemy.size || 0) >= 42 || enemy.behavior === "heavyFall") global.BCBSDCArcadeEvents.triggerModifierSplash(app, "enemyMega", enemy, playRect, { chance: i === 0 ? 0.22 : 0.07 });
      }
      app.combat.enemies.push(enemy);
      spawned.push(enemy);
    }

    return spawned[0] || null;
  }


function resetSpawnerAfterParallaxShift(app, options = {}) {
  if (!app?.run) return;
  ensureBucaSpawnerState(app);
  const spawner = app.run.bucaSpawner;
  const episode = getArcadeEpisode(app);
  const stageTuning = getArcadeStageTuning(app, episode);
  const stageMul = 1 + Math.max(0, stageTuning.stageIndex) * 0.045;
  const arcadeCfg = window.CONFIG?.BOSSES?.arcade || {};
  const stageEnemyGrace = Math.max(0.5, Number(arcadeCfg.stageEnemyGraceSec || 6.0));
  const stageSpecialGrace = Math.max(stageEnemyGrace, Number(arcadeCfg.stageSpecialGraceSec || 8.0));
  spawner.waveActive = false;
  spawner.waveBudget = 0;
  spawner.waveDelay = 0;
  spawner.wavePause = episode >= 2
    ? Math.max(0.50, Number(BUCA_SPAWNER.waveMinPause || 0.65) * 1.20)
    : Math.max(0.30, Number(BUCA_SPAWNER.waveMinPause || 0.65) * (1 - Math.min(0.18, stageTuning.stageIndex * 0.012)));
  spawner.enemyCooldown = episode >= 2
    ? Math.max(stageEnemyGrace, Number(BUCA_SPAWNER.enemyBaseCooldown || 1.2) / stageMul)
    : Math.max(BUCA_SPAWNER.enemyGraceTime, Number(BUCA_SPAWNER.enemyBaseCooldown || 1.2));
  spawner.specialCooldown = episode >= 2
    ? Math.max(stageSpecialGrace, Number(BUCA_SPAWNER.specialBaseCooldown || 3.2) / Math.max(1, stageMul * 0.95))
    : Math.max(BUCA_SPAWNER.specialGraceTime, Number(BUCA_SPAWNER.specialBaseCooldown || 3.2));
  spawner.lastLane = -1;
  spawner.laneRepeat = 0;
  spawner._episode = episode;
  spawner._resetAtElapsed = Math.max(0, Number(app.run.elapsed || 0));
  spawner._timelineElapsedAtReset = getSpawnTimelineElapsed(app);

  const script = getSpawnProfile(app)?.missionScript;
  if (script) {
    const bursts = []
      .concat(Array.isArray(script.dropBursts) ? script.dropBursts : [])
      .concat(Array.isArray(script.enemyBursts) ? script.enemyBursts : []);
    bursts.forEach((burst) => { if (burst) burst.done = false; });
  }

  if (options?.clearDrops && Array.isArray(app.combat?.drops)) app.combat.drops.length = 0;
  if (options?.clearEnemies && Array.isArray(app.combat?.enemies)) app.combat.enemies.length = 0;
  if (options?.clearProjectiles && Array.isArray(app.combat?.projectiles)) app.combat.projectiles.length = 0;
}

function beginArcadeEpisode(app, episode = 2, options = {}) {
  if (!app?.run) return;
  const normalizedEpisode = Math.max(1, Math.floor(Number(episode || 1)));
  const stageTuning = getArcadeStageTuning(app, normalizedEpisode);
  const pressure = stageTuning.pressure;
  const stageIndex = stageTuning.stageIndex;
  app.run.arcadeEpisode = normalizedEpisode;
  app.run.arcadeStage = `episode${normalizedEpisode}`;
  app.run.arcadeStageIndex = stageIndex;
  app.run.arcadeStageDifficulty = pressure;
  app.run.arcadeEpisodeStartedAt = Number(app.run.elapsed || 0);
  app.run.arcadeEpisodeStartLevel = Math.max(1, Math.floor(Number(app.run.level || 1)));
  app.run.arcadeEpisodeResetSerial = Math.max(0, Number(app.run.arcadeEpisodeResetSerial || 0)) + 1;
  app.run.arcadeEpisodeBossTarget = window.CONFIG?.BOSSES?.arcadeEpisodeBosses?.[normalizedEpisode] || (normalizedEpisode === 2 ? "shieldBug" : "");
  app.run.pendingBossIntroVideo = null;
  app.run.bossIntroPreparing = false;
  app.run.bossIntroActive = false;
  app.run.bossAtmosphereLeadActive = false;
  const previous = getSpawnProfile(app);
  const stageBudget = normalizedEpisode >= 2 ? {
    waveMul: 1.06 + pressure,
    waveAdd: 1 + Math.min(8, Math.floor(stageIndex * 0.75)),
    enemyMaxAdd: 2 + Math.min(10, stageIndex),
    specialMul: 1.08 + Math.min(0.55, stageIndex * 0.045),
    enemyCooldownMul: Math.max(0.58, 1 - Math.min(0.28, stageIndex * 0.025)),
    intraWaveDelayMul: Math.max(0.62, 1 - Math.min(0.22, stageIndex * 0.018)),
    stagePressure: pressure,
    stageIndex,
    episodeEnemyBias: {
      whitefly: Math.max(0.75, 0.95 - pressure * 0.10),
      spiderMite: Math.max(0.55, 0.76 - pressure * 0.18),
      thrips: 1.05 + pressure * 0.16,
      fungusGnat: 1.14 + pressure * 0.22,
      leafMiner: 1.28 + pressure * 0.42,
      caterpillar: 1.16 + pressure * 0.32,
      scaleInsect: 1.25 + pressure * 0.36,
      mealybug: 1.18 + pressure * 0.36,
      aphidSwarm: 1.30 + pressure * 0.45,
      hornetRaider: 1.42 + pressure * 0.56
    },
    enemyFamilyBias: {
      standard_growbox: 1.00,
      mutated: 1.04 + Math.min(0.34, pressure * 0.22),
      organic: 1.02 + Math.min(0.28, pressure * 0.18),
      horizontal_flyby: 1.08 + Math.min(0.44, pressure * 0.30),
      cyber_drone: 1.10 + Math.min(0.50, pressure * 0.34),
      raider_special: 1.12 + Math.min(0.38, pressure * 0.26)
    }
  } : {};

  app.run.spawnProfile = Object.assign({}, previous, {
    mode: "arcade",
    profileType: normalizedEpisode >= 2 ? `arcade_episode${normalizedEpisode}_escalation` : "arcade_dynamic_budget",
    budgetMode: normalizedEpisode >= 2 ? `arcade_episode${normalizedEpisode}_until_boss` : "dynamic_spawn_budget",
    seeded: previous?.seeded === true,
    seed: previous?.seed || app.run.runSeed || Date.now(),
    // Do not merge the previous episode budget. It can carry old enemy caps,
    // event multipliers or bias from the pre-video stage and was the source of
    // the apparent non-reset after level2.mp4.
    spawnBudget: Object.assign({}, stageBudget)
  });
  resetArcadeEventProgression(app, normalizedEpisode);
  resetSpawnerAfterParallaxShift(app, Object.assign({ clearDrops: true, clearEnemies: true, clearProjectiles: true }, options));
}

/**
 * ---------------------------------------------------------------------------
 * updateSpawning(app, dt, playRect)
 * ---------------------------------------------------------------------------
 * BuCA-ähnlicher Ablauf:
 *
 * 1. Drop-Welle vorbereiten.
 * 2. Innerhalb der Welle Drops einzeln ausgeben.
 * 3. Danach kurze Pause.
 * 4. Specials über Cooldown einstreuen.
 * 5. Gegner separat, verzögert und begrenzt spawnen.
 */
  function updateSpawning(app, dt, playRect) {
    if (!app.run?.active || app.run.paused || app.run.gameOver || !playRect) return;

    ensureBucaSpawnerState(app);

    const spawner = app.run.bucaSpawner;
    const elapsed = getSpawnTimelineElapsed(app);
    if (app.run?.pendingBossIntroVideo) {
      const started = playBossIntroVideoBubble(app, app.run.pendingBossIntroVideo);
      if (!started) app.run.bossIntroMediaFailed = true;
      app.run.pendingBossIntroVideo = null;
    }

    // Boss-Atmosphere-Lead ist nur Audio/Visual-Stimmung und darf den Spawn-Flow
    // nicht fuer 19-30 Sekunden leeren. Pausiert wird erst im Prepare-/Video-Freeze.
    if (app.run?.bossIntroPreparing || app.run?.bossIntroActive || app.fx?.cinematicFreezeGameplay || Number(app.fx?.cinematicTimeScale) === 0) {
      return;
    }
    const difficulty = app.run.difficulty || 1;
    const deviceProfile = getDeviceProgression(app);
    const arcadeRules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
    const allowDrops = arcadeRules.allowDrops !== false;
    const allowEnemies = arcadeRules.allowEnemies !== false;
    if (arcadeRules.arcadeEvents !== false) global.BCBSDCArcadeEvents?.update?.(app, dt, playRect);
    const spawnBudgetBase = getSpawnBudget(app);
    const spawnBudget = arcadeRules.arcadeEvents !== false && global.BCBSDCArcadeEvents?.mutateSpawnBudget
      ? global.BCBSDCArcadeEvents.mutateSpawnBudget(app, spawnBudgetBase)
      : spawnBudgetBase;
    const mobileSpawnTuning = getMobileSpawnTuning(app);
    const baseMaxDropsOnScreen = global.BCBSDCArcadeEvents?.getMaxDrops
      ? global.BCBSDCArcadeEvents.getMaxDrops(app, BUCA_SPAWNER.maxDropsOnScreen)
      : BUCA_SPAWNER.maxDropsOnScreen;
    const variantMaxDropsMul = Math.max(0.05, Number(arcadeRules.maxDropsMul || 1));
    const maxDropsOnScreen = Math.max(1, Math.round(baseMaxDropsOnScreen * mobileSpawnTuning.maxDropsMul * variantMaxDropsMul));
    const enemyLimit = getEnemyLimit(app);

    const dropsOnScreen = app.combat.drops?.length || 0;
    const enemiesOnScreen = app.combat.enemies?.length || 0;

    spawner.enemyCooldown -= dt;
    if (allowDrops) spawner.specialCooldown -= dt;

    if (app.run?.bossFightActive) {
      spawner.enemyCooldown = Math.max(spawner.enemyCooldown, 0.75);
      spawner.waveActive = false;
      spawner.waveBudget = 0;
      const activeBossKey = String(app.run.bossFightActive || "").trim();
      const hasBoss = (app.combat.enemies || []).some((enemy) => enemy?.isBoss && enemy?.bossKey === activeBossKey && !enemy?.isDying);
      if (!hasBoss) {
        clearBossTransitionCombat(app, { clearDrops: true, clearProjectiles: true });
        const bossEntity = createBossEnemy(app, playRect, activeBossKey);
        if (bossEntity) app.combat.enemies.push(bossEntity);
      } else if (Array.isArray(app.combat.enemies)) {
        app.combat.enemies = app.combat.enemies.filter((enemy) => enemy?.isBoss || enemy?.isDying);
      }
      return;
    }

    if (!allowDrops) {
      spawner.waveActive = false;
      spawner.waveBudget = 0;
      spawner.waveDelay = 0;
      spawner.wavePause = Math.max(spawner.wavePause || 0, 0.4);
    } else {
      if (!spawner.waveActive) {
        spawner.wavePause -= dt;

        if (spawner.wavePause <= 0) {
          const waveMul = Number.isFinite(Number(spawnBudget.waveMul)) ? Math.max(0.25, Number(spawnBudget.waveMul)) : 1;
          const waveAdd = Number.isFinite(Number(spawnBudget.waveAdd)) ? Number(spawnBudget.waveAdd) : 0;
          const rawWaveSize = BUCA_SPAWNER.baseWaveSize +
            Math.floor(difficulty * 0.65) +
            randomInt(app, 3);
          const variantWaveSizeMul = Math.max(0.05, Number(arcadeRules.dropWaveSizeMul || 1));
          const mobileWaveSize = Math.max(1, Math.round((rawWaveSize * waveMul + waveAdd) * mobileSpawnTuning.waveSizeMul * variantWaveSizeMul));
          const waveCap = Math.max(1, Math.round((BUCA_SPAWNER.maxWaveSize + Math.max(0, Math.floor(waveAdd))) * mobileSpawnTuning.maxDropsMul * variantWaveSizeMul));
          const waveSize = Math.min(waveCap, mobileWaveSize);

          spawner.waveActive = true;
          spawner.waveBudget = waveSize;
          spawner.waveDelay = 0;
          if (waveSize >= 5) {
            global.Systems?.triggerSplashEvent?.(app, "pests", {
              text: arcadeRules.allowEnemies === false ? "BUD WAVE" : "PEST WAVE",
              fontFamily: "Broken",
              glow: "#ff7a00",
              color: "#ffffff",
              size: 42,
              duration: 1900,
              shake: 8
            });
          }
        }
      }

      if (spawner.waveActive && dropsOnScreen < maxDropsOnScreen) {
        spawner.waveDelay -= dt;

        // 1.9.7: Guard gegen negative Delay-Spiralen auf langsamen Mobile-Frames.
        // Pro Frame werden nur begrenzt Drops materialisiert; Restbudget bleibt in der Wave.
        const spawnLoopCap = Math.max(1, Math.min(8, maxDropsOnScreen));
        let spawnLoopCount = 0;
        while (
          spawner.waveDelay <= 0 &&
          spawner.waveBudget > 0 &&
          (app.combat.drops?.length || 0) < maxDropsOnScreen &&
          spawnLoopCount < spawnLoopCap
        ) {
          spawnLoopCount += 1;
          let forcedType = consumeMissionDrop(app) || (arcadeRules.arcadeEvents !== false ? global.BCBSDCArcadeEvents?.pickForcedDrop?.(app) : null);
          if (forcedType && global.BCBSDCArcadeModes?.allowsDropType?.(app, forcedType) === false) forcedType = null;

          if (!forcedType && spawner.specialCooldown <= 0 && elapsed >= BUCA_SPAWNER.specialGraceTime) {
            forcedType = pickDropType(app, true);

            const specialMul = Math.max(0.35, Number(spawnBudget.specialMul || 1));
            spawner.specialCooldown = Math.max(
              BUCA_SPAWNER.specialMinCooldown,
              (BUCA_SPAWNER.specialBaseCooldown - difficulty * 0.18) / specialMul
            );
          }

          const drop = spawnItem(app, playRect, forcedType);
          spawner.waveBudget -= drop ? 1 : Math.max(1, spawner.waveBudget);

          const fastFactor = Utils.clamp(difficulty / 12, 0, 1);

          const eventDelayMul = Math.max(0.25, Number(spawnBudget.intraWaveDelayMul || 1)) * mobileSpawnTuning.intraWaveDelayMul;
          spawner.waveDelay += (
            BUCA_SPAWNER.intraWaveDelay * (1 - fastFactor) +
            BUCA_SPAWNER.intraWaveDelayFast * fastFactor
          ) * eventDelayMul * Math.max(0.2, Number(arcadeRules.dropWavePauseMul || 1));
        }

        if (spawner.waveBudget <= 0) {
          spawner.waveActive = false;

          const pauseBase = BUCA_SPAWNER.waveMaxPause - difficulty * 0.035;
          const pauseRandom = random(app) * 0.32;

          const variantWavePauseMul = Math.max(0.2, Number(arcadeRules.dropWavePauseMul || 1));
          spawner.wavePause = Utils.clamp(
            (pauseBase + pauseRandom) * mobileSpawnTuning.wavePauseMul * variantWavePauseMul,
            BUCA_SPAWNER.waveMinPause,
            BUCA_SPAWNER.waveMaxPause * Math.max(1, mobileSpawnTuning.wavePauseMul) * Math.max(1, variantWavePauseMul)
          );
        }
      }
    }

    const enemyGrace = Number.isFinite(Number(arcadeRules.enemyGraceSec))
      ? Number(arcadeRules.enemyGraceSec)
      : BUCA_SPAWNER.enemyGraceTime * Number(deviceProfile.enemyGraceMul || 1);
    const effectiveEnemyLimit = enemyLimit + Math.max(0, Math.floor(Number(arcadeRules.enemyLimitAdd || 0)));
    if (
      allowEnemies &&
      elapsed >= enemyGrace &&
      spawner.enemyCooldown <= 0 &&
      enemiesOnScreen < effectiveEnemyLimit
    ) {
      spawnEnemy(app, playRect, consumeMissionEnemy(app));

      spawner.enemyCooldown = Math.max(
        BUCA_SPAWNER.enemyMinCooldown,
        (BUCA_SPAWNER.enemyBaseCooldown - difficulty * 0.2) * Number(deviceProfile.enemyCooldownMul || 1) * Math.max(0.25, Number(spawnBudget.enemyCooldownMul || 1)) * Math.max(0.25, Number(arcadeRules.enemyCooldownMul || 1))
      );

      spawner.enemyCooldown += random(app) * 0.34;
    }
  }

  global.SpawnerSystem = Object.freeze({
    BUCA_SPAWNER,
    ensureBucaSpawnerState,
    pickDropType,
    pickEnemyType,
    pickSpawnLane,
    getSpawnProfile,
    getSpawnBudget,
    getMobileSpawnTuning,
    getArcadeStageTuning,
    getArcadeEpisode,
    getArcadeEpisodeElapsed,
    random,
    spawnDrop,
    spawnItem,
    spawnEnemy,
    getEnemyLimit,
    primeBossEncounterMedia,
    clearBossTransitionCombat,
    resetSpawnerAfterParallaxShift,
    beginArcadeEpisode,
    updateSpawning
  });
})(window);
