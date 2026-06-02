// game/game-loop.js
// Phase 5: Runtime update loop and gameplay-frame helpers.
(function (global) {
  "use strict";
  const runtime = global.BCBSDCGameRuntime = global.BCBSDCGameRuntime || {};
/**
 * =============================================================================
 * UPDATE LOOP
 * =============================================================================
 * Fortschritt/State-Updates pro Frame.
 *
 * Diese Funktion wird von requestAnimationFrame() aufgerufen.
 * ts = RAF-Zeitstempel in Millisekunden.
 */
const UPDATE_MAX_DT = 1 / 20;
const DEVICE_DETECT_INTERVAL_MS = 250;
const DEFAULT_ARCADE_BOSS_LEVELS = [13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123];
const ARCADE_BOSS_BGM = ["boss1", "boss2", "boss3", "boss4", "boss5"];

const AUDIO_MIX_INTERVAL_MS = 1000 / 15;
const MIN_DT_DIVISOR = 0.0001;

function getApp() { return runtime.app || global.app || global.BCBSDCAppState || null; }
function getRenderer() { return runtime.renderer || global.BCBSDC_RENDERER || null; }
function getGameTuning() { return runtime.GAME_TUNING || global.CONFIG?.GAMEPLAY || { podControl: {}, playRectInset: { x: 0.06, y: 0.08 } }; }
function getViewportMetrics() { return runtime.getViewportMetrics?.() || { w: global.innerWidth || 960, h: global.innerHeight || 600, dpr: global.devicePixelRatio || 1 }; }
function detectDevice() { return runtime.detectDevice?.(); }
function updateTimeSlow(app, dt) { return runtime.updateTimeSlow?.(app, dt); }
function getScaledGameDt(app, rawDt) { return runtime.getScaledGameDt?.(app, rawDt) ?? rawDt; }
function getArcadeBossLevels() { return runtime.getArcadeBossLevels?.() || DEFAULT_ARCADE_BOSS_LEVELS; }

function getUpdateCache(app) {
  if (!app._updateCache) {
    app._updateCache = {
      playRect: { x: 0, y: 0, w: 0, h: 0 },
      lastDeviceDetectTs: -Infinity,
      lastAudioMixTs: 0,
      audioMixState: {
        running: false,
        combo: 0,
        lives: 0,
        maxLives: 5,
        level: 1,
        overdrive: false,
        danger: false
      }
    };
  }
  return app._updateCache;
}

function maybeDetectDevice(app, now, cache) {
  if (now - cache.lastDeviceDetectTs < DEVICE_DETECT_INTERVAL_MS) return;
  detectDevice();
  cache.lastDeviceDetectTs = now;
}

function updateIntroLoading(app, now) {
  if (app.scene !== Scenes.INTRO || app.readyToStart) return;

  const effectivelyComplete = app.loadingProgress >= 0.999;
  // Start freigeben, sobald Initialisierung sauber beendet ist und Progress praktisch voll ist.
  if (effectivelyComplete && !app.isInitializing) {
    app.readyToStart = true;
  }
}

function updateFxDecay(app, dt) {
  const fx = app.fx || (app.fx = {});

  /**
   * Allgemeine Partikel-/Impact-FX aktualisieren.
   */
  Systems.updateFx(app, dt);

  /**
   * WICHTIG:
   * timeSlow ist jetzt ein Objekt und darf hier NICHT mehr wie eine Zahl
   * heruntergerechnet werden.
   *
   * Alt/Falsch:
   * fx.timeSlow = Math.max(0, (fx.timeSlow || 0) - dt * 0.8);
   *
   * Neu:
   * updateTimeSlow() verwaltet active/until/intensity/timeScale.
   */
  updateTimeSlow(app, dt);

  /**
   * Visuelle Zusatz-FX dürfen weiterhin normal auslaufen.
   */
  fx.chroma = Math.max(0, (fx.chroma || 0) - dt * 6);
  fx.screenShake = Math.max(0, (fx.screenShake || 0) - dt * 10);
  fx.blur = Math.max(0, (fx.blur || 0) - dt * 4);
}

function updateDeathWarningAudio(app, running, lives) {
  const active = Boolean(running && app?.run?.active && !app?.run?.paused && !app?.run?.gameOver && Number(lives) < 3);
  const audio = window.BCBSDCAudio;
  if (audio?.setLoopingSFX) {
    const beat = window.CONFIG?.AUDIO_DEATH_WARNING_HEARTBEAT || window.BCBSDC_CONFIG_SECTIONS?.audio?.AUDIO_DEATH_WARNING_HEARTBEAT || {};
    const volume = Number.isFinite(Number(beat.volume)) ? Number(beat.volume) : 1.0;
    const playbackRate = Number.isFinite(Number(beat.playbackRate)) ? Number(beat.playbackRate) : 1.0;
    audio.setLoopingSFX("death-warning-heartbeat", beat.src || "assets/audio/sfx_heartbeat.mp3", active, { volume, playbackRate });
    return;
  }
  if (!active) audio?.stopLoopingSFX?.("death-warning-heartbeat");
}

function maybeUpdateAudioMix(app, now, dt, cache, running) {
  const run = app.run || {};
  const state = cache.audioMixState;

  const combo = run.combo || 0;
  const lives = run.lives || 0;
  const maxLives = run.maxLives || 5;
  const level = run.level || 1;
  const overdrive = !!run.specialFlowActive || !!app.state?.specialFlowActive;
  const danger = lives < 3;


  updateDeathWarningAudio(app, running, lives);

  const changed =
    state.running !== running ||
    state.combo !== combo ||
    state.lives !== lives ||
    state.maxLives !== maxLives ||
    state.level !== level ||
    state.overdrive !== overdrive ||
    state.danger !== danger;

  if (!changed && now - cache.lastAudioMixTs < AUDIO_MIX_INTERVAL_MS) {
    return;
  }

  const mixDt = cache.lastAudioMixTs
    ? Math.min((now - cache.lastAudioMixTs) / 1000, UPDATE_MAX_DT)
    : dt;

  if (window.BCBSDCAudio && running) {
    /**
     * Hintergrundmusik folgt jetzt der Levelphase, nicht mehr sofort Danger/
     * Combo/Overdrive. Dadurch startet jeder Run sauber mit arcadeslow1.mp3 und
     * wechselt erst bei hoeheren Leveln auf intensivere BGM.
     */
    let targetBgm =
      level >= 20 ? "arcadefast1" :
      level >= 10 ? "arcademid1" :
      "arcadeslow1";

    const arcadeBossLevels = getArcadeBossLevels();
    const bossIndex = arcadeBossLevels.indexOf(Math.floor(level));
    const arcadeVariant = window.BCBSDCArcadeModes?.resolve?.(app);
    const classicArcade = !arcadeVariant || arcadeVariant.key === "classic";
    const arcadeBossesEnabled = classicArcade && window.CONFIG?.BOSSES?.arcade?.enabled !== false;
    if (arcadeBossesEnabled && bossIndex >= 0) {
      targetBgm = ARCADE_BOSS_BGM[bossIndex % ARCADE_BOSS_BGM.length];
    }

    window.BCBSDCAudio.setBgmTrack(targetBgm).catch(() => {});
  }

  state.running = running;
  state.combo = combo;
  state.lives = lives;
  state.maxLives = maxLives;
  state.level = level;
  state.overdrive = overdrive;
  state.danger = danger;
  cache.lastAudioMixTs = now;
}

function writePlayRect(app, out, overlayRect) {
  const viewport = getViewportMetrics();
  const rawX = Number(overlayRect?.x ?? 0);
  const rawY = Number(overlayRect?.y ?? 0);
  const rawW = Math.max(1, Number(overlayRect?.w ?? viewport.w));
  const rawH = Math.max(1, Number(overlayRect?.h ?? viewport.h));

  const insetCfg = getGameTuning().playRectInset || { x: 0, y: 0 };
  const insetX = rawW * Number(insetCfg.x || 0);
  const insetY = rawH * Number(insetCfg.y || 0);

  let x = rawX + insetX;
  let y = rawY + insetY;
  let w = Math.max(1, rawW - insetX * 2);
  let h = Math.max(1, rawH - insetY * 2);

  const isArcade = String(app?.gameMode || app?.run?.mode || "arcade").toLowerCase() === "arcade" || window.BCBSDCArcadeModes?.isArcadeFamilyApp?.(app) === true;
  const isPortraitGameplay = rawH > rawW || !!app?.device?.isPortrait;

  if (isArcade && isPortraitGameplay) {
    // Mobile Top-HUD nutzt top_hud_only.png. Die Reserve folgt der nativen
    // 1536x178-Leiste statt pauschal 11.8% der Höhe, damit die Ausgabe nicht
    // zu tief ins Spielfeld rutscht.
    const hudTopPx = Math.max(42, Math.min(96, Math.round(rawW * (178 / 1536))));
    y += hudTopPx;
    h = Math.max(1, h - hudTopPx);

    const targetRatio = 9 / 16;
    const currentRatio = w / h;
    if (currentRatio > targetRatio) {
      const fittedW = h * targetRatio;
      x += (w - fittedW) * 0.5;
      w = fittedW;
    } else {
      const fittedH = w / targetRatio;
      y += Math.max(0, (h - fittedH) * 0.5);
      h = fittedH;
    }
  }

  out.x = x;
  out.y = y;
  out.w = w;
  out.h = h;
  out.left = x;
  out.top = y;
  out.right = x + w;
  out.bottom = y + h;

  return out;
}



function getPodEdgeClampBounds(app, playRect) {
  const net = app?.net || {};
  const halfW = Math.max(1, Number(net.w || 112) * 0.5);
  const mobilePortrait = !!app?.device?.isMobile && (!!app?.device?.isPortrait || playRect.h > playRect.w);
  const gameplayControl = getGameTuning().podControl || {};
  const mobileCfg = window.CONFIG?.MOBILE?.controls || {};

  // 1.3.93: Pod movement gets its own edge policy instead of being clamped
  // to the fully visible sprite box. That keeps spawn/playfield layout stable
  // while allowing the player pod to travel farther left and right.
  const readFinite = (value, fallback) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  };
  const baseFactor = readFinite(gameplayControl.podEdgeHalfFactor, 0);
  const baseOverflowPx = readFinite(gameplayControl.podEdgeOverflowPx, 0);
  const baseOverflowRatio = readFinite(gameplayControl.podEdgeOverflowRatio, 0);

  let factor = baseFactor;
  let overflowPx = baseOverflowPx;
  let overflowRatio = baseOverflowRatio;

  if (mobilePortrait) {
    factor = readFinite(mobileCfg.podEdgeHalfFactor, factor);
    overflowPx = Math.max(overflowPx, readFinite(mobileCfg.podEdgeOverflowPx, 0));
    overflowRatio = Math.max(overflowRatio, readFinite(mobileCfg.podEdgeOverflowRatio, 0));
  }

  const safeFactor = Math.max(0, Math.min(1, factor));
  const overflow = Math.max(0, overflowPx, playRect.w * Math.max(0, overflowRatio));
  const maxOut = Math.max(0, Math.min(playRect.w * 0.35, overflow || 0));
  const effectiveHalfW = Math.max(-maxOut, halfW * safeFactor - overflow);

  const viewport = getViewportMetrics();
  const renderer = getRenderer?.();
  const layoutW = Math.max(1, Number(renderer?.layoutWidth || renderer?.canvas?.clientWidth || viewport.w || playRect.x + playRect.w));
  const visibleFactorBase = readFinite(gameplayControl.podEdgeVisibleHalfFactor, 0.35);
  const visibleFactorMobile = mobilePortrait ? readFinite(mobileCfg.podEdgeVisibleHalfFactor, visibleFactorBase) : visibleFactorBase;
  const visibleInset = halfW * Math.max(0, Math.min(1, visibleFactorMobile));
  const safeLeft = Math.max(0, Number(app?.device?.safeAreaLeft || app?.device?.safeArea?.left || 0));
  const safeRight = Math.max(0, Number(app?.device?.safeAreaRight || app?.device?.safeArea?.right || 0));
  const hardLeft = safeLeft + visibleInset;
  const hardRight = Math.max(hardLeft + 1, layoutW - safeRight - visibleInset);

  const minX = Math.max(hardLeft, playRect.x + effectiveHalfW);
  const maxX = Math.min(hardRight, playRect.x + playRect.w - effectiveHalfW);
  if (maxX < minX) {
    const mid = Utils.clamp(playRect.x + playRect.w * 0.5, hardLeft, hardRight);
    return { minX: mid, maxX: mid, halfW, effectiveHalfW, overflow };
  }
  return { minX, maxX, halfW, effectiveHalfW, overflow };
}

function pollGamepadControl(app, dt, playRect) {
  if (!app.scene || app.scene !== Scenes.GAME || !app.gameplayStarted) return;
  if (typeof navigator.getGamepads !== "function") return;

  const pads = Array.from(navigator.getGamepads()).filter(Boolean);
  app.connectedGamepads = pads.map((pad) => ({
    index: pad.index,
    id: pad.id || `Gamepad ${pad.index}`,
    buttons: pad.buttons?.length || 0,
    axes: pad.axes?.length || 0
  }));

  const selected = Number(app.settings?.controls?.selectedGamepadIndex ?? -1);
  const pad = selected >= 0
    ? pads.find((p) => p.index === selected)
    : pads[0];

  if (!pad) return;

  const axis = Math.abs(pad.axes?.[0] || 0) > 0.16 ? pad.axes[0] : 0;
  const dpadLeft = !!pad.buttons?.[14]?.pressed;
  const dpadRight = !!pad.buttons?.[15]?.pressed;
  const digital = dpadLeft && !dpadRight ? -1 : dpadRight && !dpadLeft ? 1 : 0;
  const dir = axis || digital;

  if (!dir) return;

  const speedMul = app.settings?.controls?.gamepadSpeed ?? 1;
  const baseSpeed = Number.isFinite(app.net?.speed) ? app.net.speed : 2200;
  const { minX, maxX } = getPodEdgeClampBounds(app, playRect);

  app.state.hasPointerInput = true;
  app.state.podControlSpeed = speedMul;
  app.input.targetX = Utils.clamp((app.input.targetX || app.net.x) + dir * baseSpeed * speedMul * dt, minX, maxX);
}

function updatePodMovement(app, dt, playRect) {
  const control = getGameTuning().podControl || {};
  const input = app.input;
  const net = app.net;
  const state = app.state;
  const isMobile = !!app.device?.isMobile;
  const freezeActive =
    !!app.debugFrozen ||
    !!state?.debugFrozen ||
    !!app.run?.bossIntroActive ||
    Number(app.timeScale) <= 0 ||
    Number(state?.inputLockedUntil || 0) > performance.now();

  if (!Number.isFinite(net.x)) {net.x = playRect.x + playRect.w * 0.5;  }
  if (!Number.isFinite(net.vx)) { net.vx = 0;  }
  if (!Number.isFinite(net.angle)) {net.angle = 0;  }
  if (!Number.isFinite(net.angVel)) {net.angVel = 0;  }
  if (!Number.isFinite(state.meshLag)) {state.meshLag = 0;  }
  if (!Number.isFinite(state.pointerX)) {state.pointerX = net.x;  }
  if (!Number.isFinite(input.velocity)) {input.velocity = 0;  }
  if (!Number.isFinite(input.targetX)) {input.targetX = net.x;  }

  if (freezeActive) {
    state.pointerX = net.x;
    input.targetX = net.x;
    input.velocity = 0;
    net.vx = 0;
    return;
  }

  const controlSpeedMul = Number.isFinite(state.podControlSpeed) ? state.podControlSpeed : 1;
  const baseSpeed = Number.isFinite(net.speed) ? net.speed : 0;
  const activeSpeed = baseSpeed * controlSpeedMul;

  let targetX = input.targetX;

  if (input.left) targetX -= activeSpeed * dt;
  if (input.right) targetX += activeSpeed * dt;

  const { minX, maxX } = getPodEdgeClampBounds(app, playRect);

  targetX = Utils.clamp(targetX, minX, maxX);

  if (!state.hasPointerInput && !input.left && !input.right) {
    targetX = net.x;
  }

  input.targetX = targetX;

  const spring = isMobile ? 68 : 92;
  const damping = isMobile ? 13 : 15;
  const followGain = isMobile
    ? control.mobileNetFollowGain
    : control.desktopNetFollowGain;

  input.velocity += (targetX - state.pointerX) * spring * dt;
  input.velocity *= Math.max(0, 1 - damping * dt);

  let pointerX = state.pointerX + input.velocity * dt;
  const clampedPointerX = Utils.clamp(pointerX, minX, maxX);

  if (clampedPointerX !== pointerX) {
    input.velocity *= 0.25;
    pointerX = clampedPointerX;
  }

  state.pointerX = pointerX;

  const prevX = net.x;
  const prevVx = Number.isFinite(net.vx) ? net.vx : 0;
  net.x += (pointerX - net.x) * Math.min(1, dt * followGain);
  net.x = Utils.clamp(net.x, minX, maxX);

  net.vx = (net.x - prevX) / Math.max(dt, MIN_DT_DIVISOR);
  state.podBrakeTrailCooldown = Math.max(0, Number(state.podBrakeTrailCooldown || 0) - dt);
  const changedDirection = Math.sign(prevVx) !== Math.sign(net.vx) && Math.abs(prevVx) > 360 && Math.abs(net.vx) > 220;
  const hardBrake = Math.abs(prevVx) > 640 && Math.abs(net.vx) < Math.abs(prevVx) * 0.42;
  if ((changedDirection || hardBrake) && state.podBrakeTrailCooldown <= 0) {
    const dir = net.vx >= 0 ? -1 : 1;
    const intensity = Math.min(1.6, Math.max(0.7, Math.abs(prevVx - net.vx) / 1200));
    globalThis.BCBSDCFxSystem?.spawnPodBrakeTrail?.(app, net.x, net.y, dir, intensity);
    state.podBrakeTrailCooldown = 0.09;
  }

  const targetAngle = Utils.clamp(
    -net.vx / control.velocityToAngle,
    -control.angleMax,
    control.angleMax
  );

  net.angVel += (targetAngle - net.angle) * control.angleSpring * dt;
  net.angVel *= Math.max(0, 1 - control.angleDamping * dt);

  if (
    Math.abs(net.vx) < control.stopVelocityThreshold &&
    Math.abs(targetAngle) < control.stopAngleThreshold
  ) {
    net.angVel *= Math.max(0, 1 - control.stopAngVelBrake * dt);
    net.angle *= Math.max(0, 1 - control.stopAngleBrake * dt);
  }

  net.angle += net.angVel * dt * 6;
  state.meshLag += (net.angle - state.meshLag) * Math.min(1, dt * control.meshLagFollow);
}

function updateOptionalGameplayFx(app, dt, now) {
  const renderer = getRenderer();
  const ambientFx = globalThis.BudAmbientFX;
  if (ambientFx) {
    const canvas = renderer.canvas;
    ambientFx.updateAmbient(
      app.combat,
      dt,
      now,
      canvas.width,
      canvas.height,
      app.device?.isMobile
    );

    ambientFx.updateNaniteOrbiters(
      app.net.x,
      app.net.y,
      dt,
      now,
      app.combat.weaponLevel || 0
    );

    ambientFx.updateRealityBeam(dt);
  }

  if (globalThis.BudFX?.updateCinematic && app.fx) {
    globalThis.BudFX.updateCinematic(app.fx, null, now, dt);
  }

  const gameplayFx = globalThis.BudGameplayFX;
  if (gameplayFx && app.fx) {
    gameplayFx.updateGameplayFxState(app.fx, dt);
  }
}

function isMenuMusicScene(scene) {
  return scene === Scenes.TITLE ||
    scene === Scenes.SUBMENU ||
    scene === Scenes.CAMPAIGN_SELECT ||
    scene === Scenes.DAILY ||
    scene === Scenes.PROFILE_SELECT ||
    scene === Scenes.PROFILE_CREATE ||
    scene === Scenes.PROFILE_CONFIRM ||
    scene === Scenes.PROFILE_BIND ||
    scene === Scenes.PROFILE_BIND_CODE ||
    scene === Scenes.PROFILE_LOGIN ||
    scene === Scenes.PROFILE_STATS ||
    scene === Scenes.PROFILE_MESSAGES;
}

function updateMenuMusic(app) {
  const scene = app.scene;
  const prevScene = app.prevScene;

  const isMenuScene = isMenuMusicScene(scene);
  const wasMenuScene = isMenuMusicScene(prevScene);
  const introVideoActive =
    app.introStartPending === true ||
    app.introVideoPlaying === true ||
    (typeof document !== "undefined" && !!document.querySelector?.('[data-bc-intro-video="1"]'));

  const startMenuMusicOnce = () => {
    if (app.menuMusicStarted === true) return;
    app.menuMusicStarted = true;
    app.menuMusicDeferredUntilIntroDone = false;
    window.BCBSDCAudio?.startIntroBGM?.().catch(() => {
      app.menuMusicStarted = false;
    });
  };

  if (isMenuScene && !wasMenuScene) {
    if (introVideoActive) {
      app.menuMusicDeferredUntilIntroDone = true;
      window.BCBSDCAudio?.stopIntroBGM?.();
    } else {
      startMenuMusicOnce();
    }
  }

  if (isMenuScene && app.menuMusicDeferredUntilIntroDone === true) {
    if (introVideoActive) {
      window.BCBSDCAudio?.stopIntroBGM?.();
    } else {
      startMenuMusicOnce();
    }
  }

  if (!isMenuScene && wasMenuScene) {
    app.menuMusicStarted = false;
    app.menuMusicDeferredUntilIntroDone = false;
    window.BCBSDCAudio?.stopIntroBGM?.();
  }

  app.prevScene = scene;
}

function update(ts) {
  const app = getApp();
  const renderer = getRenderer();
  if (!app) return;
  const now = ts ?? performance.now();
  const lastTs = app.lastTs;
  const rawDt = lastTs ? (now - lastTs) / 1000 : 0;
  const dt = rawDt > 0 ? Math.min(rawDt, UPDATE_MAX_DT) : 0;

  app.lastTs = now;

  if (globalThis.BudDebug) {
    BudDebug.updateFrameStats(app.state, now, rawDt);
  }

  const cache = getUpdateCache(app);
  const scene = app.scene;
  const gameplayStarted = !!app.gameplayStarted;
  const isGameScene = scene === Scenes.GAME;
  const run = app.run;
  const runActive =
    isGameScene &&
    gameplayStarted &&
    !!run?.active &&
    !run?.paused &&
    !run?.gameOver;

  maybeDetectDevice(app, now, cache);
  updateIntroLoading(app, now);
  window.InputSystem?.syncCursorVisibility?.();

  // 1.9.8:9 Attract Mode: menu idle video/leaderboard loop.
  // Runs before gameplay hotpaths and never advances simulation state.
  window.BCBSDCAttractMode?.update?.(app, renderer, now, dt);

  if (scene === Scenes.DAILY && window.BudDaily?.update) {
    window.BudDaily.update(app, dt);
  }

  /**
   * Debug-Freeze ohne Pause-MenÃ¼.
   * Renderer und Debug-Overlay laufen weiter, aber Gameplay-Update, Timer,
   * Spawns, Physics und FX-Decay bleiben stehen.
   */
  if (app.debugFrozen || app.state?.debugFrozen) {
    maybeUpdateAudioMix(app, now, dt, cache, false);
    updateMenuMusic(app);
    return;
  }

  if (isGameScene && gameplayStarted) {

    updateFxDecay(app, dt);
  }

  if (runActive) {
	  /**
	   * rawDt = echte Framezeit.
	   * gameDt = verlangsamte Gameplay-Zeit.
	   *
	   * Beispiel:
	   * dt = 0.016 bei 60 FPS
	   * app.timeScale = 0.35
	   * gameDt = 0.0056
	   */
	  const gameDt = getScaledGameDt(app, dt);

	  const playRect = writePlayRect(app, cache.playRect, renderer?.lastOverlayRect);

	  /**
	   * Arcade-Tutorial-Fokus:
	   * Wenn ein neues Item/Drop/Enemy erklärt wird, bleibt die Simulation stehen.
	   * Rendering, Audio-Mix und Overlay laufen weiter, damit der herangezoomte
	   * Erklärscreen sauber angezeigt und per Tap/Klick/Taste quittiert werden kann.
	   */
	  if (globalThis.BCBSDCTutorialFocus?.update?.(app, dt, playRect) === true) {
	    maybeUpdateAudioMix(app, now, dt, cache, true);
	    updateOptionalGameplayFx(app, dt, now);
	    updateMenuMusic(app);
	    return;
	  }

	  /**
	   * app.state.time kann für Gameplay-FX skaliert laufen.
	   * Falls du UI/Uhrzeit unskaliert brauchst, nutze dort raw dt.
	   */
	  app.state.time += gameDt * 1000;

	  /**
	   * Audio-Mix lieber mit echtem dt laufen lassen,
	   * damit Musik/Übergänge nicht langsamer werden.
	   */
	  maybeUpdateAudioMix(app, now, dt, cache, true);

	  const isMobileDevice = !!app.device?.isMobile;
	  const mobilePortrait = isMobileDevice && playRect.h > playRect.w;
	  const mobileLandscape = isMobileDevice && playRect.w >= playRect.h;
	  const refWidth = 576; // 9:16 portrait gameplay reference width
	  const relative = Math.max(0.52, Math.min(1, playRect.w / refWidth));
	  const mobileScaleCfg = window.CONFIG?.MOBILE?.scale || {};
	  const safeScale = (value, fallback, min, max) => {
	    const n = Number(value);
	    return Math.max(min, Math.min(max, Number.isFinite(n) && n > 0 ? n : fallback));
	  };
	  const mobileEntityScale = mobilePortrait
	    ? relative
	    : mobileLandscape
	      ? safeScale(mobileScaleCfg.landscapeEntities, 0.72, 0.5, 1)
	      : 1;
	  app.runtimeScale = app.runtimeScale || {};
	  app.runtimeScale.entities = isMobileDevice ? mobileEntityScale : 1;
	  app.runtimeScale.playerPod = isMobileDevice ? safeScale(mobileScaleCfg.playerPod, 0.33, 0.25, 0.84) : 1;
	  app.runtimeScale.drops = isMobileDevice ? safeScale(mobileScaleCfg.drops, 0.55, 0.42, 0.9) : app.runtimeScale.entities;
	  app.runtimeScale.enemies = isMobileDevice ? safeScale(mobileScaleCfg.enemies, 0.7, 0.5, 1) : 1;
	  app.runtimeScale.projectiles = isMobileDevice ? safeScale(mobileScaleCfg.projectiles, 0.75, 0.5, 1) : 1;
	  app.runtimeScale.fx = isMobileDevice ? safeScale(mobileScaleCfg.fx, 0.75, 0.5, 1) : 1;

      pollGamepadControl(app, dt, playRect);

	  /**
	   * Empfehlung:
	   * Pod-Steuerung NICHT verlangsamen.
	   *
	   * Warum?
	   * Der Spieler soll während Slow-Mo noch direkt reagieren können.
	   */
	  updatePodMovement(app, dt, playRect);

	

	  /**
	   * Gameplay wird verlangsamt:
	   * Gegner, Drops, Projektile, Kollisionen, Waffenintervalle usw.
	   */
	  app.playRect = playRect;
	  Systems.updateRun(app, gameDt, playRect);
	  globalThis.BCBSDCTutorialFocus?.scan?.(app, playRect);

	  /**
	   * Content-FX ebenfalls langsam, sofern sie gameplaybezogen sind.
	   */
	  Systems.updateContentFx?.(app, gameDt);

      // Neues VFX-Subsystem laeuft im isolierten GameCore postUpdate-Hook.

	  /**
	   * Ambient/Render-FX können normal laufen,
	   * damit der UV-Tunnel flüssig bleibt.
	   */
	  updateOptionalGameplayFx(app, dt, now);
	} else if (isGameScene && gameplayStarted) {
    maybeUpdateAudioMix(app, now, dt, cache, false);
  }

  updateMenuMusic(app);
}
/**
 * Haupt-Renderloop (startet vor await initialize gemäß Rulez).
 */
function gameLoop(ts) {
  if (global.BCBSDCGameLoopCore?.tick) {
    return global.BCBSDCGameLoopCore.tick(ts, { update, getApp, getRenderer });
  }
  const app = getApp();
  const renderer = getRenderer();
  update(ts);
  if (app && renderer?.render) renderer.render(app, ts);
  requestAnimationFrame(gameLoop);
}

  Object.assign(runtime, {
    UPDATE_MAX_DT,
    getUpdateCache,
    maybeDetectDevice,
    updateIntroLoading,
    updateFxDecay,
    maybeUpdateAudioMix,
    updateDeathWarningAudio,
    writePlayRect,
    getPodEdgeClampBounds,
    pollGamepadControl,
    updatePodMovement,
    updateOptionalGameplayFx,
    updateMenuMusic,
    update,
    gameLoop
  });

  global.BCBSDCGameLoop = Object.assign(global.BCBSDCGameLoop || {}, {
    update,
    gameLoop,
    getUpdateCache
  });

})(window);
