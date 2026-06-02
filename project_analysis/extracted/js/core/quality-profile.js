// core/quality-profile.js
// Fuenf waehlbare Grafikqualitaetsmodi plus Auto-Profil, mobil/desktop getrennt gemappt.
// 1.3.93: apply() ist nicht mehr ein per-frame Hotpath. beginFrame() misst FPS,
// wendet Profile aber nur bei Events, Device-/Mode-Fingerprint-Wechsel oder Auto-FPS-Thresholds an.
(function attachQualityProfile(global) {
  "use strict";

  const STORAGE_KEY = "bcbsdc.graphicsQuality";
  const LEGACY_STORAGE_KEY = "bcbsdc.vfxQuality";
  const FPS_DOWNGRADE_MS = 1600;
  const FPS_UPGRADE_MS = 4200;
  const MIN_REAPPLY_MS = 320;

  const MODES = ["auto", "eco", "low", "medium", "high", "ultra"];
  const SELECTABLE_MODES = ["auto", "low", "medium", "high", "ultra"];
  const LABELS = {
    auto: "AUTO",
    eco: "ECO",
    low: "LOW",
    medium: "MEDIUM",
    high: "HIGH",
    ultra: "ULTRA"
  };

  function nowMs() {
    return global.performance?.now?.() || Date.now();
  }

  function normalize(value) {
    const v = String(value || "auto").toLowerCase();
    if (v === "minimal" || v === "battery") return "eco";
    if (v === "moderate" || v === "normal") return "medium";
    return MODES.includes(v) ? v : "auto";
  }

  function readStoredMode() {
    try {
      return normalize(global.localStorage?.getItem?.(STORAGE_KEY) || global.localStorage?.getItem?.(LEGACY_STORAGE_KEY));
    } catch (_) { return "auto"; }
  }

  function writeStoredMode(mode) {
    const normalized = normalize(mode);
    try {
      global.localStorage?.setItem?.(STORAGE_KEY, normalized);
      global.localStorage?.setItem?.(LEGACY_STORAGE_KEY, normalized);
    } catch (_) {}
  }

  function currentMode(app) {
    const configured = normalize(app?.settings?.video?.vfxQuality || app?.settings?.video?.fxQuality || app?.settings?.video?.renderProfile || "auto");
    const stored = readStoredMode();
    return configured !== "auto" ? configured : stored;
  }

  function ensureState(app) {
    app.quality ||= {
      mode: currentMode(app),
      effective: "auto",
      profileId: "desktopHigh",
      fpsLowSince: 0,
      fpsHighSince: 0,
      adaptiveScale: 1,
      adaptiveBucket: 10,
      lastAppliedAt: 0,
      lastMeasuredAt: 0,
      lastApplyReason: "init",
      lastFingerprint: "",
      dirtyReason: "init",
      applyCount: 0
    };
    return app.quality;
  }

  function fingerprint(app) {
    const mode = currentMode(app);
    const device = app?.device || {};
    const renderer = app?.renderer || app?.core?.renderer || null;
    const width = Math.round(Number(renderer?.layoutWidth || global.innerWidth || 0));
    const height = Math.round(Number(renderer?.layoutHeight || global.innerHeight || 0));
    const mobile = device.isMobile === true || device.screen === "mobile";
    const profileId = global.BCBSDCRenderProfiles?.detectProfile?.(app) || app?.renderProfile?.id || "unknown";
    return [mode, profileId, mobile ? "mobile" : "desktop", width, height, Math.round(Number(global.devicePixelRatio || 1) * 100)].join("|");
  }

  function measure(app) {
    const q = ensureState(app);
    const fps = Number(app?.gameLoop?.fps || q.fps || 60);
    const now = nowMs();
    q.fps = fps;
    q.lastMeasuredAt = now;

    if (q.mode !== "auto") {
      q.adaptiveScale = 1;
      q.adaptiveBucket = 10;
      q.fpsLowSince = 0;
      q.fpsHighSince = 0;
      return q;
    }

    if (fps < 45) {
      q.fpsLowSince = q.fpsLowSince || now;
      q.fpsHighSince = 0;
      if (now - q.fpsLowSince > FPS_DOWNGRADE_MS) q.adaptiveScale = Math.max(0.45, Number(q.adaptiveScale || 1) - 0.12);
    } else if (fps > 57) {
      q.fpsHighSince = q.fpsHighSince || now;
      q.fpsLowSince = 0;
      if (now - q.fpsHighSince > FPS_UPGRADE_MS) q.adaptiveScale = Math.min(1, Number(q.adaptiveScale || 1) + 0.08);
    } else {
      q.fpsLowSince = 0;
      q.fpsHighSince = 0;
    }

    q.adaptiveBucket = Math.round(Math.max(0.45, Math.min(1, Number(q.adaptiveScale || 1))) * 10);
    return q;
  }

  function applyBudgetScale(app, q) {
    if (!app?.vfxBudget) return;
    const scale = q.mode === "auto" ? Math.max(0.45, Math.min(1, Number(q.adaptiveScale || 1))) : 1;
    app.vfxBudget.maxParticles = Math.max(12, Math.floor(Number(app.vfxBudget.maxParticles || 0) * scale));
    app.vfxBudget.maxSmoke = Math.max(3, Math.floor(Number(app.vfxBudget.maxSmoke || 0) * scale));
    app.vfxBudget.maxTrails = Math.max(6, Math.floor(Number(app.vfxBudget.maxTrails || 0) * scale));
    app.vfxBudget.maxGpuShaders = Math.max(0, Math.floor(Number(app.vfxBudget.maxGpuShaders || 0) * scale));
    if (scale < 0.72) {
      app.vfxBudget.allowShadowBlur = false;
      app.vfxBudget.fullscreenFx = app.vfxBudget.fullscreenFx === "on" ? "limited" : app.vfxBudget.fullscreenFx;
    }
    if (scale < 0.55) {
      app.vfxBudget.gpuShaders = false;
      app.vfxBudget.shaderFx = false;
    }
  }

  function apply(app, options = {}) {
    if (!app) return null;
    const q = ensureState(app);
    q.mode = currentMode(app);
    measure(app);

    const profile = global.BCBSDCRenderProfiles?.apply?.(app);
    q.profileId = profile?.id || q.profileId || "desktopHigh";
    applyBudgetScale(app, q);
    q.effective = q.mode === "auto" ? `${q.profileId}@${Math.round((q.adaptiveScale || 1) * 100)}%` : LABELS[q.mode];
    q.lastAppliedAt = nowMs();
    q.lastApplyReason = String(options.reason || q.dirtyReason || "manual");
    q.lastFingerprint = fingerprint(app);
    q.lastAdaptiveBucket = q.adaptiveBucket;
    q.dirtyReason = "";
    q.applyCount = Number(q.applyCount || 0) + 1;
    return q;
  }

  function markDirty(app, reason = "event") {
    if (!app) return null;
    const q = ensureState(app);
    q.dirtyReason = String(reason || "event");
    return q;
  }

  function shouldApply(app, reason = "frame") {
    if (!app) return false;
    const q = ensureState(app);
    q.mode = currentMode(app);
    measure(app);
    const now = nowMs();
    const fp = fingerprint(app);

    if (!q.lastAppliedAt || !q.lastFingerprint) return true;
    if (q.dirtyReason) return true;
    if (reason !== "frame" && reason !== "beginFrame") return true;
    if (fp !== q.lastFingerprint) return true;

    if (q.mode === "auto") {
      const bucketChanged = q.adaptiveBucket !== q.lastAdaptiveBucket;
      if (bucketChanged && now - Number(q.lastAppliedAt || 0) >= MIN_REAPPLY_MS) return true;
    }

    q.effective = q.mode === "auto" ? `${q.profileId}@${Math.round((q.adaptiveScale || 1) * 100)}%` : LABELS[q.mode];
    return false;
  }

  function beginFrame(app) {
    if (!app) return null;
    return shouldApply(app, "beginFrame") ? apply(app, { reason: ensureState(app).dirtyReason || "threshold" }) : ensureState(app);
  }

  function setMode(app, mode) {
    const normalized = normalize(mode);
    writeStoredMode(normalized);
    if (app) {
      app.settings ||= {}; app.settings.video ||= {};
      app.settings.video.vfxQuality = normalized;
      app.settings.video.fxQuality = normalized;
      app.settings.video.renderProfile = normalized;
      ensureState(app).mode = normalized;
      markDirty(app, "mode");
      apply(app, { reason: "mode" });
      global.BCBEventBus?.emit?.("quality.changed", { app, mode: normalized, reason: "mode" });
    }
    return normalized;
  }

  function cycle(app) {
    const current = currentMode(app);
    const idx = SELECTABLE_MODES.indexOf(current);
    return setMode(app, SELECTABLE_MODES[(idx + 1 + SELECTABLE_MODES.length) % SELECTABLE_MODES.length]);
  }

  function get(app) { return LABELS[currentMode(app)] || "AUTO"; }
  function getBudget(app) {
    if (!app?.vfxBudget) apply(app, { reason: "budget-init" });
    return app?.vfxBudget || null;
  }

  if (global.BCBEventBus?.on && !global.__BCBSDC_QUALITY_EVENTS_BOUND__) {
    global.__BCBSDC_QUALITY_EVENTS_BOUND__ = true;
    const mark = (payload = {}, reason) => {
      const app = payload.app || global.BCBSDC_APP || null;
      if (app) markDirty(app, reason || payload.reason || "event");
    };
    global.BCBEventBus.on("device.viewportChanged", (payload) => mark(payload, "viewport"));
    global.BCBEventBus.on("settings.videoChanged", (payload) => mark(payload, "settings"));
    global.BCBEventBus.on("scene.changed", (payload) => mark(payload, "scene"));
  }

  const api = {
    MODES, SELECTABLE_MODES, LABELS,
    normalize, apply, beginFrame, shouldApply, markDirty,
    setMode, cycle, get, currentMode, getBudget, measure, fingerprint
  };
  global.BCBSDCQualityProfile = api;
  global.BCBSDCFxQuality = api;
})(window);
