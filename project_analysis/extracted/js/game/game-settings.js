// game/game-settings.js
// Phase 5: Persistent audio/video/control settings.
(function (global) {
  "use strict";
  const runtime = global.BCBSDCGameRuntime = global.BCBSDCGameRuntime || {};
function clamp01(value, fallback = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function clampRange(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function loadGameSettings(app) {
  const defaults = app.settings || {};
  let saved = null;
  let savedVideo = null;

  try {
    const raw = localStorage.getItem("BCBSDC_SETTINGS_V1");
    if (raw) {
      saved = JSON.parse(raw);
      savedVideo = saved && typeof saved.video === "object" ? saved.video : null;
      app.settings = {
        audio: Object.assign({}, defaults.audio, saved.audio || {}),
        video: Object.assign({}, defaults.video, saved.video || {}),
        controls: Object.assign({}, defaults.controls, saved.controls || {})
      };
    }
  } catch (err) {
    window.BCBSDCConsole.warn("[SETTINGS] Konnte Settings nicht laden:", err);
  }

  app.settings ||= {};
  app.settings.audio = Object.assign({}, defaults.audio || {}, app.settings.audio || {});
  app.settings.video = Object.assign({}, defaults.video || {}, app.settings.video || {});
  app.settings.controls = Object.assign({}, defaults.controls || {}, app.settings.controls || {});

  app.settings.audio.master = clamp01(app.settings.audio.master, 0.85);
  app.settings.audio.music = clamp01(app.settings.audio.music, 0.70);
  app.settings.audio.sfx = clamp01(app.settings.audio.sfx, 0.80);
  app.settings.video.effects = clamp01(app.settings.video.effects, 0.85);
  app.settings.video.dpr = clampRange(app.settings.video.dpr, 0.5, 1.5, 1.0);
  app.settings.video.menuFx = app.settings.video.menuFx ? 1 : 0;
  app.settings.video.vfxQuality = window.BCBSDCQualityProfile?.normalize?.(app.settings.video.vfxQuality || app.settings.video.fxQuality || app.settings.video.renderProfile || "auto") || "auto";

  // 1.3.84: mobile menus must start cheap before the user ever opens Settings.
  // The lag came from the first boot using AUTO/medium-ish profiles until the
  // Settings screen wrote LOW. If no explicit saved quality exists, mobile now
  // boots directly into LOW, with Menu-FX disabled and capped effect/DPR values.
  if (app.device?.isMobile || app.isMobile) {
    const explicitSavedQuality = !!(savedVideo && (savedVideo.vfxQuality || savedVideo.fxQuality || savedVideo.renderProfile));
    app.settings.video.menuFx = 0;
    if (!explicitSavedQuality || app.settings.video.vfxQuality === "auto") {
      app.settings.video.vfxQuality = "low";
    }
    app.settings.video.effects = Math.min(app.settings.video.effects, 0.60);
    app.settings.video.dpr = Math.min(app.settings.video.dpr, 1.0);
    app.runtimeStatus ||= {};
    app.runtimeStatus.mobileLowFxBoot = true;
  }

  app.settings.video.fxQuality = app.settings.video.vfxQuality;
  app.settings.video.renderProfile = app.settings.video.vfxQuality;
  app.settings.controls.keyboardSpeed = clampRange(app.settings.controls.keyboardSpeed, 0.5, 1.5, 1.0);
  app.settings.controls.mouseSpeed = clampRange(app.settings.controls.mouseSpeed, 0.5, 1.5, 1.0);
  app.settings.controls.gamepadSpeed = clampRange(app.settings.controls.gamepadSpeed, 0.5, 1.5, 1.0);
  app.settings.controls.selectedGamepadIndex = Number.isFinite(Number(app.settings.controls.selectedGamepadIndex))
    ? Number(app.settings.controls.selectedGamepadIndex)
    : -1;

  applyGameSettings(app);
}

function saveGameSettings(app) {
  try {
    localStorage.setItem("BCBSDC_SETTINGS_V1", JSON.stringify(app.settings));
  } catch (err) {
    window.BCBSDCConsole.warn("[SETTINGS] Konnte Settings nicht speichern:", err);
  }

  applyGameSettings(app);
}

function applyGameSettings(app) {
  const audio = window.BCBSDCAudio;
  const s = app.settings || {};

  if (audio) {
    // 1.3.84: gameplay audio uses both WebAudio and direct HTMLAudio/Video media.
    // Sliders must update the audio buses and every registered media element.
    audio.setMasterVolume?.(s.audio?.master ?? 0.85);
    audio.setMusicVolume?.(s.audio?.music ?? 0.70);
    audio.setSfxVolume?.(s.audio?.sfx ?? 0.80);
    audio.applyManagedMediaVolumes?.("all");
  }

  app.state.podControlSpeed = s.controls?.keyboardSpeed ?? 1;
  window.BCBSDCQualityProfile?.markDirty?.(app, "settings");
  window.BCBSDCQualityProfile?.apply?.(app, { reason: "settings" });
  window.BCBEventBus?.emit?.("settings.videoChanged", { app, reason: "settings" });
  window.BCBSDCSettings = {
    app,
    save: () => saveGameSettings(app),
    apply: () => applyGameSettings(app)
  };
}

  Object.assign(runtime, {
    clamp01,
    clampRange,
    loadGameSettings,
    saveGameSettings,
    applyGameSettings
  });

  global.BCBSDCGameSettingsApi = {
    get settings() { return global.BCBSDCAppState?.settings || null; },
    save(app = global.BCBSDCAppState) { return saveGameSettings(app); },
    applyAudio(app = global.BCBSDCAppState) { return applyGameSettings(app); }
  };

})(window);
