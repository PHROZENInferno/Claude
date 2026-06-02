/**
 * drops.js
 * -----------------------------------------------------------------------------
 * Drop-Entity-Fabrik und Drop-Konfigzugriff.
 *
 * DropSystem sammelt und belohnt Drops; SpawnSystem entscheidet Spawnzeitpunkt.
 * Dieses Modul kapselt die konkrete Drop-Runtimeform.
 */
(function attachDropEntities(window) {
  "use strict";

  function getTypes() {
    return window.CONFIG?.DROP_TYPES || {};
  }

  function getConfig(type) {
    return getTypes()[String(type || "")] || null;
  }

  function getEarlyDropTempoScale(app) {
    const difficulty = Math.max(0, Number(app?.run?.difficulty || 0));
    const level = Math.max(1, Number(app?.run?.level || app?.state?.level || 1));
    // 1.9.8:16: Buds no longer start at late-game fall speed. The ramp
    // reaches full pace gradually instead of overwhelming the first seconds.
    return Math.max(0.70, Math.min(1, 0.70 + difficulty * 0.028 + Math.max(0, level - 1) * 0.012));
  }

  function getDropPhysicsScale(app, playRect) {
    const isMobile = !!app?.device?.isMobile;
    const cfg = window.CONFIG?.MOBILE?.dropPhysics || {};
    if (!isMobile && cfg.applyToDesktop !== true) {
      return { vyMul: 1, gravityMul: 1, terminalMul: 1, minTravelSec: 0 };
    }
    const safe = (value, fallback, min, max) => {
      const n = Number(value);
      return Math.max(min, Math.min(max, Number.isFinite(n) && n > 0 ? n : fallback));
    };
    return {
      vyMul: safe(cfg.vyMul, 0.68, 0.35, 1.05),
      gravityMul: safe(cfg.gravityMul, 0.58, 0.25, 1.05),
      terminalMul: safe(cfg.terminalMul, 0.72, 0.35, 1.05),
      minTravelSec: safe(cfg.minTravelSec, 2.35, 0, 5)
    };
  }

  function create(options = {}) {
    const app = options.app;
    const playRect = options.playRect;
    const type = String(options.type || "");
    const cfg = options.config || getConfig(type);
    if (!app?.run || !playRect || !type || !cfg) return null;

    const rng = typeof options.random === "function" ? options.random : Math.random;
    const pickSpawnLane = typeof options.pickSpawnLane === "function"
      ? options.pickSpawnLane
      : ((laneApp, rect) => rect.x + rect.w * (0.1 + rng() * 0.8));
    const laneCount = Math.max(1, Math.floor(Number(options.laneCount || (playRect.w < 520 ? 5 : 7))));
    const id = options.id || `drop-${Date.now()}-${Math.floor(rng() * 9999)}`;

    const physics = getDropPhysicsScale(app, playRect);
    const earlyTempo = getEarlyDropTempoScale(app);
    const baseVy = cfg.vy * (1 + app.run.difficulty * 0.038) * 0.34 * earlyTempo;
    const baseGravity = (315 + cfg.vy * 0.48) * (0.82 + earlyTempo * 0.18);
    const baseTerminalVy = (430 + app.run.difficulty * 46) * (0.86 + earlyTempo * 0.14);
    const maxTravelVy = physics.minTravelSec > 0
      ? Math.max(160, Number(playRect.h || 0) / physics.minTravelSec)
      : Infinity;
    const terminalVy = Math.min(baseTerminalVy * physics.terminalMul, maxTravelVy);

    return {
      id,
      type,
      x: pickSpawnLane(app, playRect, laneCount),
      y: playRect.y - 40,
      vx: 0,
      vy: baseVy * physics.vyMul,
      gravity: baseGravity * physics.gravityMul,
      terminalVy,
      size: cfg.size,
      rot: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 2.4,
      windShear: 0,
      windSide: "",
      windSpin: 0,
      value: cfg.value,
      spriteKey: cfg.spriteKey,
      collected: false
    };
  }

  window.BCBSDCDrops = Object.freeze({
    get system() { return window.DropSystem || null; },
    getTypes,
    getConfig,
    create
  });
})(window);
