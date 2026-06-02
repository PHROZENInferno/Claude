// ui/hud-state-api.js
// Normalized HUD read-model. Renderers consume this instead of spelunking app/run/combat directly.
(function installBCBSDCHudState(global) {
  "use strict";

  const EMPTY_ARRAY = Object.freeze([]);

  function toFiniteNumber(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function toInt(value, fallback = 0) {
    return Math.floor(toFiniteNumber(value, fallback));
  }

  function clamp(value, min, max, fallback = min) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function formatTime(seconds) {
    const total = Math.max(0, toInt(seconds, 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function isGameplayHudReady(app) {
    return !!(
      app &&
      app.scene === global.Scenes?.GAME &&
      app.gameplayStarted === true &&
      app.run?.active &&
      !app.run?.gameOver &&
      !app.run?.paused
    );
  }

  function collect(app) {
    const run = app?.run || {};
    const combat = app?.combat || {};
    const drones = Array.isArray(combat.drones) ? combat.drones : EMPTY_ARRAY;
    const elapsedWhole = Math.max(0, toInt(run.elapsed, 0));
    const weaponLevel = Math.max(0, toInt(combat.weaponLevel, 0));
    const shieldCharges = Math.max(0, toInt(combat.shield, 0));
    const shieldPower = Math.max(1, toFiniteNumber(combat.shieldPower, 1));
    const shieldLevel = shieldCharges > 0
      ? shieldCharges
      : Math.max(0, Math.round((shieldPower - 1) * 10));
    const droneLevel = Math.max(
      0,
      toInt(run.droneLevel || combat.droneLevel || drones.length || 0, 0)
    );
    const apiOnline = global.BCBSDC_API?.getApiStatus?.()?.online;
    const version = String(
      global.BCBSDC_BUILD_MARKER?.PATCH_VERSION ||
      global.CONFIG?.PATCH_VERSION ||
      global.BCBSDC_PATCH_VERSION ||
      global.BCBSDC_BUILD_MARKER?.SOURCE_VERSION ||
      global.CONFIG?.SOURCE_VERSION ||
      global.BCBSDC_SOURCE_VERSION ||
      global.BCBSDC_BUILD_MARKER?.CLIENT_VERSION ||
      global.CONFIG?.CLIENT_VERSION ||
      global.BCBSDC_CLIENT_VERSION ||
      global.CONFIG?.VERSION ||
      "dev"
    );

    return Object.freeze({
      ready: isGameplayHudReady(app),
      values: Object.freeze({
        buds: Math.max(0, toInt(run.scoreBuds, 0)),
        kills: Math.max(0, toInt(run.scoreKills, 0)),
        level: Math.max(1, toInt(run.level, 1)),
        elapsedWhole,
        timeText: formatTime(elapsedWhole),
        lives: Math.max(0, toInt(run.lives, 0)),
        weaponLevel,
        shieldLevel,
        droneLevel,
        combo: Math.max(0, toInt(run.combo, 0)),
        specialName: String(run.specialName || "-"),
        revision: version
      }),
      timers: Object.freeze({
        weaponTimer: Math.max(0, toFiniteNumber(combat.weaponTimer, 0)),
        downgradeTimer: Math.max(0, toFiniteNumber(combat.downgradeTimer, 0)),
        weaponPct: clamp(combat.weaponTimerPct, 0, 1, 0),
        downgradePct: clamp(combat.downgradeTimerPct, 0, 1, 0)
      }),
      flags: Object.freeze({
        mobile: !!(app?.device?.isMobile || app?.isMobile),
        paused: !!run.paused,
        offline: !!(run.offlineLocal || app?.runtimeStatus?.apiStatus === "offline" || apiOnline === false)
      }),
      drones,
      meta: Object.freeze({
        version,
        buildHash: String(global.BCBSDC_BUILD_MARKER?.BUILD_HASH || global.BCBSDC_BUILD_HASH || ""),
        gitHash: String(global.BCBSDC_BUILD_MARKER?.GIT_HASH || global.BCBSDC_GIT_HASH || "")
      })
    });
  }

  global.BCBSDCHudState = Object.freeze({
    collect,
    isGameplayHudReady,
    formatTime
  });
})(window);
