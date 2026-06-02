// render/render-profiles.js
// Zentrale Grafik-/Renderprofile fuer Canvas2D + PixiJS + GPU-Shader.
(function (global) {
  "use strict";

  const BASE_PROFILES = {
    mobileEco: {
      id: "mobileEco", label: "MOBILE ECO", renderer: "canvas2d", vfxRenderer: "canvas2d",
      pixelRatio: 0.85, particles: 36, smoke: 4, trails: 10, impactsPerFrame: 1, splashTexts: 1,
      glow: false, shadowBlur: false, fullscreenFx: "off", shaderFx: false, gpuShaders: false, maxGpuShaders: 0,
      pixiVfx: false, weatherFx: false, heatFx: false, distortionFx: false, menuCanvasUi: true
    },
    mobileLow: {
      id: "mobileLow", label: "MOBILE LOW", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 1, particles: 64, smoke: 8, trails: 20, impactsPerFrame: 2, splashTexts: 2,
      glow: false, shadowBlur: false, fullscreenFx: "rare", shaderFx: false, gpuShaders: false, maxGpuShaders: 0,
      pixiVfx: true, weatherFx: false, heatFx: false, distortionFx: false, menuCanvasUi: true
    },
    mobileMedium: {
      id: "mobileMedium", label: "MOBILE MEDIUM", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 1.05, particles: 92, smoke: 12, trails: 30, impactsPerFrame: 2, splashTexts: 2,
      glow: true, shadowBlur: false, fullscreenFx: "rare", shaderFx: true, gpuShaders: true, maxGpuShaders: 5,
      pixiVfx: true, weatherFx: true, heatFx: true, distortionFx: false, menuCanvasUi: true
    },
    mobileHigh: {
      id: "mobileHigh", label: "MOBILE HIGH", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 1.15, particles: 126, smoke: 18, trails: 44, impactsPerFrame: 3, splashTexts: 3,
      glow: true, shadowBlur: false, fullscreenFx: "limited", shaderFx: true, gpuShaders: true, maxGpuShaders: 10,
      pixiVfx: true, weatherFx: true, heatFx: true, distortionFx: true, menuCanvasUi: true
    },
    mobileUltra: {
      id: "mobileUltra", label: "MOBILE ULTRA", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 1.25, particles: 158, smoke: 24, trails: 60, impactsPerFrame: 4, splashTexts: 3,
      glow: true, shadowBlur: false, fullscreenFx: "limited", shaderFx: true, gpuShaders: true, maxGpuShaders: 14,
      pixiVfx: true, weatherFx: true, heatFx: true, distortionFx: true, menuCanvasUi: true
    },

    desktopPi: {
      id: "desktopPi", label: "RASPBERRY PI / SBC", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 0.82, particles: 72, smoke: 4, trails: 14, impactsPerFrame: 1, splashTexts: 1,
      glow: false, shadowBlur: false, fullscreenFx: "off", shaderFx: false, gpuShaders: false, maxGpuShaders: 0,
      pixiVfx: true, weatherFx: false, heatFx: false, distortionFx: false, menuCanvasUi: true,
      lowPowerMode: true, allowSpriteFilter: false
    },

    desktopEco: {
      id: "desktopEco", label: "DESKTOP ECO", renderer: "canvas2d", vfxRenderer: "canvas2d",
      pixelRatio: 1, particles: 70, smoke: 8, trails: 24, impactsPerFrame: 2, splashTexts: 2,
      glow: false, shadowBlur: false, fullscreenFx: "rare", shaderFx: false, gpuShaders: false, maxGpuShaders: 0,
      pixiVfx: false, weatherFx: false, heatFx: false, distortionFx: false, menuCanvasUi: true
    },
    desktopLow: {
      id: "desktopLow", label: "DESKTOP LOW", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 1.15, particles: 130, smoke: 22, trails: 58, impactsPerFrame: 4, splashTexts: 3,
      glow: true, shadowBlur: false, fullscreenFx: "rare", shaderFx: false, gpuShaders: false, maxGpuShaders: 0,
      pixiVfx: true, weatherFx: false, heatFx: false, distortionFx: false, menuCanvasUi: true
    },
    desktopMedium: {
      id: "desktopMedium", label: "DESKTOP MEDIUM", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 1.35, particles: 210, smoke: 40, trails: 92, impactsPerFrame: 5, splashTexts: 4,
      glow: true, shadowBlur: false, fullscreenFx: "limited", shaderFx: true, gpuShaders: true, maxGpuShaders: 14,
      pixiVfx: true, weatherFx: true, heatFx: true, distortionFx: true, menuCanvasUi: true
    },
    desktopHigh: {
      id: "desktopHigh", label: "DESKTOP HIGH", renderer: "canvas2d", vfxRenderer: "pixi",
      pixelRatio: 1.5, particles: 280, smoke: 56, trails: 128, impactsPerFrame: 6, splashTexts: 4,
      glow: true, shadowBlur: true, fullscreenFx: "on", shaderFx: true, gpuShaders: true, maxGpuShaders: 24,
      pixiVfx: true, weatherFx: true, heatFx: true, distortionFx: true, menuCanvasUi: true
    },
    desktopUltra: {
      id: "desktopUltra", label: "DESKTOP ULTRA", renderer: "canvas2d", vfxRenderer: "pixi", nextRenderer: "webgl",
      pixelRatio: 2, particles: 440, smoke: 88, trails: 190, impactsPerFrame: 8, splashTexts: 5,
      glow: true, shadowBlur: true, fullscreenFx: "on", shaderFx: true, gpuShaders: true, maxGpuShaders: 40,
      pixiVfx: true, weatherFx: true, heatFx: true, distortionFx: true, menuCanvasUi: true
    }
  };

  const MODE_TO_PROFILE = {
    eco: { mobile: "mobileEco", desktop: "desktopEco" },
    low: { mobile: "mobileLow", desktop: "desktopLow" },
    medium: { mobile: "mobileMedium", desktop: "desktopMedium" },
    high: { mobile: "mobileHigh", desktop: "desktopHigh" },
    ultra: { mobile: "mobileUltra", desktop: "desktopUltra" }
  };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function isMobile(app) { return !!app?.device?.isMobile || Math.min(global.innerWidth || 0, global.innerHeight || 0) < 620; }
  function isArmDesktopLike(app) {
    if (global.BCBSDCPerformanceMode?.detect) return !!global.BCBSDCPerformanceMode.detect(app).piLike;
    const nav = global.navigator || {};
    const ua = [nav.userAgent || "", nav.platform || "", nav.userAgentData?.platform || ""].join(" ");
    const mobile = !!app?.device?.isMobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    return !mobile && (/(linux).*\b(aarch64|armv[0-9a-z_\-]*|arm64)\b/i.test(ua) || /\b(aarch64|armv[0-9a-z_\-]*|arm64)\b.*(linux)/i.test(ua) || !!global.BCBSDC_FORCE_RASPBERRY_PI_PROFILE);
  }
  function normalizeMode(value) {
    const v = String(value || "auto").toLowerCase();
    if (v === "minimal" || v === "battery") return "eco";
    if (v === "moderate" || v === "normal") return "medium";
    return ["auto", "eco", "low", "medium", "high", "ultra"].includes(v) ? v : "auto";
  }

  function detectProfile(app) {
    const mode = normalizeMode(app?.settings?.video?.vfxQuality || app?.settings?.video?.fxQuality || app?.settings?.video?.renderProfile || "auto");
    const mobile = isMobile(app);
    if (mode !== "auto") return MODE_TO_PROFILE[mode]?.[mobile ? "mobile" : "desktop"] || (mobile ? "mobileMedium" : "desktopHigh");

    const dpr = Number(global.devicePixelRatio || 1);
    const maxEdge = Math.max(global.innerWidth || 0, global.innerHeight || 0);
    const cores = Number(global.navigator?.hardwareConcurrency || 4);
    if (mobile) {
      // 1.3.84: AUTO on mobile must be safe for the first menu frames.
      // Users can still choose MEDIUM/HIGH manually, but the default no longer
      // starts in a profile that stutters before Settings are reachable.
      if (cores <= 3 || maxEdge < 720) return "mobileEco";
      return "mobileLow";
    }
    if (isArmDesktopLike(app)) return "desktopPi";
    if (cores <= 4) return "desktopLow";
    if (dpr >= 1.75 && cores >= 8) return "desktopUltra";
    if (cores >= 8) return "desktopHigh";
    return "desktopMedium";
  }

  function resolve(app) {
    const id = detectProfile(app);
    const profile = clone(BASE_PROFILES[id] || BASE_PROFILES.desktopHigh);
    profile.isMobile = isMobile(app);
    profile.isDesktop = !profile.isMobile;
    profile.version = global.BCBSDC_VERSION || "dev";
    return profile;
  }

  function apply(app) {
    const profile = resolve(app);
    app.renderProfile = profile;
    app.vfxBudget = {
      maxParticles: profile.particles,
      maxSmoke: profile.smoke,
      maxTrails: profile.trails,
      maxImpactsPerFrame: profile.impactsPerFrame,
      maxSplashTexts: profile.splashTexts,
      allowGlow: !!profile.glow,
      allowShadowBlur: !!profile.shadowBlur,
      fullscreenFx: profile.fullscreenFx,
      renderer: profile.renderer,
      vfxRenderer: profile.vfxRenderer || "canvas2d",
      pixiVfx: !!profile.pixiVfx,
      gpuShaders: !!profile.gpuShaders,
      shaderFx: !!profile.shaderFx,
      maxGpuShaders: Number(profile.maxGpuShaders || 0),
      weatherFx: !!profile.weatherFx,
      heatFx: !!profile.heatFx,
      distortionFx: !!profile.distortionFx,
      pixelRatio: Number(profile.pixelRatio || 1),
      lowPowerMode: !!profile.lowPowerMode,
      allowSpriteFilter: profile.allowSpriteFilter !== false,
      maxParticlesPerFrame: Math.max(8, Math.floor(Number(profile.particles || 80) * 0.22)),
      maxHitShaders: Math.max(8, Math.floor(Number(profile.impactsPerFrame || 2) * 8)),
      maxImpacts: Math.max(14, Math.floor(Number(profile.particles || 80) * 0.32)),
      maxShockwaves: Math.max(6, Math.floor(Number(profile.impactsPerFrame || 2) * 8)),
      maxFloatTexts: Math.max(8, Math.floor(Number(profile.splashTexts || 2) * 10)),
      maxVfxTransient: Math.max(48, Math.floor(Number(profile.particles || 80) * 1.25))
    };
    return profile;
  }

  global.BCBSDCRenderProfiles = { BASE_PROFILES, MODE_TO_PROFILE, detectProfile, resolve, apply, normalizeMode };
})(window);
