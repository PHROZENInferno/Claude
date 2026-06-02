/**
 * drones.js
 * -----------------------------------------------------------------------------
 * Drone-Entity-Fabrik.
 *
 * DroneSystem verwaltet Limits, Orbit, Angriffe, Battery, Heat und Damage. Dieses
 * Modul normalisiert die Runtimeform einer Drohne, damit Drohnenwerte nicht im
 * System versteckt bleiben.
 */
(function attachDroneEntities(window) {
  "use strict";

  function create(options = {}) {
    const kind = options.kind || "atk";
    const tuning = options.tuning || {};
    const rng = typeof options.random === "function" ? options.random : Math.random;
    const rng2 = typeof options.random2 === "function" ? options.random2 : rng;
    const batteryMax = Math.max(1, Number(tuning.batteryMax || 100));
    const heatMax = Math.max(1, Number(tuning.heatMax || 100));
    const hpMax = Math.max(1, Number(tuning.hpMax || 3));

    return {
      id: options.id || `drone-${Date.now()}-${Math.floor(rng() * 9999)}`,
      kind,
      x: Number(options.x || 0),
      y: Number(options.y || 0),
      angle: rng2() * Math.PI * 2,
      orbitRadiusX: tuning.radiusX || 82,
      orbitRadiusY: tuning.radiusY || 34,
      orbitSpeed: tuning.speed || 1,
      cooldown: tuning.cooldown || 0.35,
      accent: tuning.accent || "#4fb6ff",
      range: tuning.range || 270,
      orbitTargetX: Number(options.x || 0),
      orbitTargetY: Number(options.y || 0),
      lastPodX: Number(options.x || 0),
      lastPodY: Number(options.y || 0),
      followLag: 0,
      attackFlash: 0,
      magnetPulse: 0,
      explodeTimer: 0,
      battery: batteryMax,
      batteryMax,
      batteryRegen: Math.max(0, Number(tuning.batteryRegen || 10)),
      batteryDrain: Math.max(0, Number(tuning.batteryDrain || 0)),
      actionCost: Math.max(0, Number(tuning.actionCost || 0)),
      heat: 0,
      heatMax,
      heatPerAction: Math.max(0, Number(tuning.heatPerAction || 0)),
      heatPerSecond: Math.max(0, Number(tuning.heatPerSecond || 0)),
      heatDecay: Math.max(0, Number(tuning.heatDecay || 18)),
      overheatAt: Math.max(1, Number(tuning.overheatAt || heatMax)),
      resumeHeat: Math.max(0, Number(tuning.resumeHeat || 42)),
      overheated: false,
      hp: hpMax,
      hpMax,
      damage: Math.max(0, Number(tuning.damage || 1)),
      contactDamage: Math.max(0, Number(tuning.contactDamage || 0.4)),
      damageTaken: 0,
      disabledTimer: 0,
      damageInvuln: 0,
      energyState: "ready"
    };
  }

  window.BCBSDCDrones = Object.freeze({
    get system() { return window.DroneSystem || null; },
    create
  });
})(window);
