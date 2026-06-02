// core/performance-mode.js
// 1.9.8:11 Low-power / Raspberry Pi runtime caps for smoother Canvas gameplay.
(function attachBCBSDCPerformanceMode(global) {
  "use strict";

  const STORAGE_KEY = "bcbsdc.performanceMode"; // auto | on | off
  const ARM_DESKTOP_RE = /(linux).*\b(aarch64|armv[0-9a-z_\-]*|arm64)\b|\b(aarch64|armv[0-9a-z_\-]*|arm64)\b.*(linux)/i;
  const MOBILE_RE = /Android|iPhone|iPad|iPod|Mobile/i;

  function nowMs() { return global.performance?.now?.() || Date.now(); }

  function readOverride() {
    try {
      const value = String(global.localStorage?.getItem?.(STORAGE_KEY) || "auto").toLowerCase();
      return value === "on" || value === "off" ? value : "auto";
    } catch (_) { return "auto"; }
  }

  function uaString() {
    const nav = global.navigator || {};
    return [nav.userAgent || "", nav.platform || "", nav.userAgentData?.platform || ""].join(" ");
  }

  function detect(app) {
    const ua = uaString();
    const cores = Math.max(1, Number(global.navigator?.hardwareConcurrency || 0) || 4);
    const dpr = Math.max(1, Number(global.devicePixelRatio || app?.device?.dpr || 1));
    const w = Math.max(1, Number(app?.renderer?.layoutWidth || app?.device?.viewportW || global.innerWidth || 0));
    const h = Math.max(1, Number(app?.renderer?.layoutHeight || app?.device?.viewportH || global.innerHeight || 0));
    const touch = !!(app?.device?.isMobile || app?.device?.isTouch || MOBILE_RE.test(ua));
    const armDesktop = ARM_DESKTOP_RE.test(ua) && !touch;
    const piLike = armDesktop || !!global.BCBSDC_FORCE_RASPBERRY_PI_PROFILE;
    const smallDesktop = !touch && Math.min(w, h) <= 720 && cores <= 4;
    const lowCoreDesktop = !touch && cores <= 4;
    const forced = readOverride();
    const lowPower = forced === "on" ? true : forced === "off" ? false : (piLike || smallDesktop || lowCoreDesktop);
    const reason = forced !== "auto" ? `override:${forced}` : piLike ? "linux-arm-desktop" : smallDesktop ? "small-desktop" : lowCoreDesktop ? "low-core-desktop" : "default";
    return { piLike, lowPower, armDesktop, cores, dpr, w, h, reason, forced };
  }

  function profileFor(app) {
    const info = detect(app);
    const fps = Number(app?.gameLoop?.fps || app?.core?.frame?.fps || 60);
    const alreadyLowFps = fps > 0 && fps < 47;
    const veryLowFps = fps > 0 && fps < 38;
    const low = info.lowPower || alreadyLowFps;
    const pi = info.piLike;
    const base = {
      enabled: low,
      piLike: pi,
      lowPower: low,
      reason: info.reason,
      cores: info.cores,
      fps,
      dprCap: pi ? 0.82 : low ? 0.92 : 1.25,
      bufferDprCap: pi ? 0.82 : low ? 0.95 : 1.25,
      projectileTrailGapMul: pi ? 1.75 : low ? 1.35 : 1,
      projectileRenderCap: pi ? 82 : low ? 116 : 220,
      simpleProjectileTrails: pi || veryLowFps,
      skipSpriteFilters: pi || low,
      disableShadowBlur: pi || low,
      disableChroma: pi || veryLowFps,
      maxParticles: pi ? 72 : low ? 120 : 260,
      maxParticlesPerFrame: pi ? 12 : low ? 22 : 42,
      maxSmoke: pi ? 4 : low ? 8 : 24,
      maxTrails: pi ? 14 : low ? 32 : 92,
      maxImpactsPerFrame: pi ? 1 : low ? 2 : 5,
      maxHitShaders: pi ? 10 : low ? 18 : 48,
      maxImpacts: pi ? 18 : low ? 36 : 80,
      maxShockwaves: pi ? 6 : low ? 12 : 24,
      maxFloatTexts: pi ? 12 : low ? 24 : 48,
      maxVfxTransient: pi ? 90 : low ? 150 : 360,
      menuFxCap: pi ? 0.25 : low ? 0.45 : 1,
      effectsCap: pi ? 0.62 : low ? 0.72 : 1,
      collisionGrid: true
    };
    if (veryLowFps) {
      base.dprCap = Math.min(base.dprCap, 0.76);
      base.bufferDprCap = Math.min(base.bufferDprCap, 0.76);
      base.projectileTrailGapMul = Math.max(base.projectileTrailGapMul, 2.1);
      base.maxParticlesPerFrame = Math.min(base.maxParticlesPerFrame, 8);
      base.maxTrails = Math.min(base.maxTrails, 10);
      base.disableChroma = true;
    }
    return base;
  }

  function trim(list, max) {
    if (Array.isArray(list) && list.length > max) list.splice(0, list.length - max);
  }

  function shouldKeepPixiGameplay(app, perf) {
    const profile = app?.renderProfile || {};
    return !!(
      profile.pixiVfx === true ||
      profile.vfxRenderer === "pixi" ||
      app?.device?.isMobile === true ||
      perf?.piLike === true
    );
  }

  function applyBudgetCaps(app, perf) {
    if (!app || !perf?.enabled) return perf;
    app.performanceMode = Object.assign(app.performanceMode || {}, perf, { lastAppliedAt: nowMs() });
    const keepPixiGameplay = shouldKeepPixiGameplay(app, perf);

    app.settings ||= {};
    app.settings.video ||= {};
    if (Number.isFinite(Number(app.settings.video.menuFx))) app.settings.video.menuFx = Math.min(Number(app.settings.video.menuFx), perf.menuFxCap);
    if (Number.isFinite(Number(app.settings.video.effects))) app.settings.video.effects = Math.min(Number(app.settings.video.effects), perf.effectsCap);

    app.vfxBudget ||= {};
    Object.assign(app.vfxBudget, {
      lowPowerMode: true,
      raspberryPiMode: !!perf.piLike,
      maxParticles: Math.min(Number(app.vfxBudget.maxParticles || perf.maxParticles), perf.maxParticles),
      maxParticlesPerFrame: perf.maxParticlesPerFrame,
      maxSmoke: Math.min(Number(app.vfxBudget.maxSmoke || perf.maxSmoke), perf.maxSmoke),
      maxTrails: Math.min(Number(app.vfxBudget.maxTrails || perf.maxTrails), perf.maxTrails),
      maxImpactsPerFrame: Math.min(Number(app.vfxBudget.maxImpactsPerFrame || perf.maxImpactsPerFrame), perf.maxImpactsPerFrame),
      maxHitShaders: perf.maxHitShaders,
      maxImpacts: perf.maxImpacts,
      maxShockwaves: perf.maxShockwaves,
      maxFloatTexts: perf.maxFloatTexts,
      maxVfxTransient: perf.maxVfxTransient,
      allowGlow: false,
      allowShadowBlur: false,
      allowSpriteFilter: false,
      fullscreenFx: "off",
      shaderFx: false,
      gpuShaders: false,
      maxGpuShaders: 0,
      pixiVfx: keepPixiGameplay,
      vfxRenderer: keepPixiGameplay ? "pixi" : "canvas2d",
      weatherFx: false,
      heatFx: false,
      distortionFx: false,
      pixelRatio: Math.min(Number(app.vfxBudget.pixelRatio || 1), perf.dprCap)
    });

    if (app.fx) {
      trim(app.fx.particles, perf.maxParticles);
      trim(app.fx.impacts, perf.maxImpacts);
      trim(app.fx.hitShaders, perf.maxHitShaders);
      trim(app.fx.shockwaves, perf.maxShockwaves);
      trim(app.fx.floatTexts, perf.maxFloatTexts);
      trim(app.fx.trails, perf.maxTrails);
      trim(app.fx.podBrakeTrails, 4);
      if (perf.disableChroma) {
        app.fx.chroma = 0;
        app.fx.blur = 0;
      }
      app.fx.screenShake = Math.min(Number(app.fx.screenShake || 0), perf.piLike ? 4 : 7);
    }
    if (app.vfx?.transient) trim(app.vfx.transient, perf.maxVfxTransient);
    return perf;
  }

  function runtime(app) {
    if (!app) return profileFor(app);
    const state = app.performanceMode || (app.performanceMode = {});
    const now = nowMs();
    const stale = !state.lastMeasuredAt || now - Number(state.lastMeasuredAt || 0) > 850;
    if (stale) {
      Object.assign(state, profileFor(app), { lastMeasuredAt: now });
    }
    return state;
  }

  function beginFrame(app) {
    const perf = runtime(app);
    return applyBudgetCaps(app, perf);
  }

  function dprCap(app) { return runtime(app).dprCap || 1.25; }
  function bufferDprCap(app) { return runtime(app).bufferDprCap || dprCap(app); }
  function isLiteRender(app) { return !!runtime(app).enabled; }
  function disableSpriteFilter(app) { return !!runtime(app).skipSpriteFilters || !!app?.vfxBudget?.lowPowerMode; }
  function disableShadowBlur(app) { return !!runtime(app).disableShadowBlur || app?.vfxBudget?.allowShadowBlur === false; }

  const api = { STORAGE_KEY, detect, profileFor, runtime, beginFrame, dprCap, bufferDprCap, isLiteRender, disableSpriteFilter, disableShadowBlur, shouldKeepPixiGameplay };
  global.BCBSDCPerformanceMode = api;
})(window);
