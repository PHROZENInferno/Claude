// drones module

/**
 * =============================================================================
 * DRONE MODULE
 * =============================================================================
 * Zuständigkeit:
 * - Drohnen hinzufügen
 * - ATK-/DEF-/Magnet-/Anti-Pest-Drohnen verwalten
 * - Pod-gekoppelter Drohnen-Orbit
 * - Battery-/Heat-/Damage-State für Drohnen-Langzeitbalance
 * - Drohnenangriff über CombatSystem
 *
 * Wichtig:
 * - Keine Canvas-Zeichnung.
 * - Keine DOM-Zugriffe.
 * - Keine direkte Projektil-Physik.
 * - Projektile werden über CombatSystem.spawnProjectile() erzeugt.
 */

(function attachDroneSystem(global) {
  "use strict";

  const DRONE_LIMITS = Object.freeze({ atk: 3, def: 2, magnet: 1, antiPest: 1 });
  const DRONE_TOTAL_LIMIT = 7;
  const SAFE_MAGNET_DROPS = new Set([
    "bud", "primeBud", "goldenBud", "crystalBud", "shield", "medikit", "uvLaser", "pestcontrol",
    "systemClean", "vacMag", "weapons", "drone", "comboSpark", "seedCache", "terpShard"
  ]);

  const DRONE_TUNING = Object.freeze({
    atk: Object.freeze({
      radiusX: 82, radiusY: 34, speed: 1.20, cooldown: 0.35, range: 270, accent: "#4fb6ff",
      batteryMax: 100, batteryRegen: 14, actionCost: 7, heatMax: 100, heatPerAction: 13,
      heatDecay: 22, overheatAt: 100, resumeHeat: 42, hpMax: 1.5, damage: 1.15, contactDamage: 0.90
    }),
    def: Object.freeze({
      radiusX: 116, radiusY: 46, speed: -0.95, cooldown: 0.80, range: 95, accent: "#62ff78",
      batteryMax: 120, batteryRegen: 12, actionCost: 10, heatMax: 100, heatPerAction: 17,
      heatDecay: 19, overheatAt: 100, resumeHeat: 44, hpMax: 2.5, damage: 2.0, contactDamage: 0.70
    }),
    magnet: Object.freeze({
      radiusX: 138, radiusY: 54, speed: 0.82, cooldown: 0.10, range: 330, accent: "#00e5ff",
      batteryMax: 115, batteryRegen: 16, batteryDrain: 13, heatMax: 100, heatPerSecond: 16,
      heatDecay: 18, overheatAt: 100, resumeHeat: 36, hpMax: 2, damage: 0, contactDamage: 0.76
    }),
    antiPest: Object.freeze({
      radiusX: 104, radiusY: 40, speed: -1.34, cooldown: 0.32, range: 360, accent: "#ffb84f",
      batteryMax: 95, batteryRegen: 11, actionCost: 12, heatMax: 100, heatPerAction: 19,
      heatDecay: 21, overheatAt: 100, resumeHeat: 40, hpMax: 1.5, damage: 2.2, contactDamage: 0.96
    })
  });

  function clamp(value, min, max) {
    const numeric = Number(value);
    return Math.max(min, Math.min(max, Number.isFinite(numeric) ? numeric : min));
  }

  function getDroneCounts(drones) {
    return drones.reduce((acc, d) => {
      if (!d || (Number.isFinite(Number(d.hp)) && Number(d.hp) <= 0) || Number(d.disabledTimer || 0) > 0) {
        return acc;
      }
      const kind = normalizeDroneKind(d.kind);
      acc[kind] = (acc[kind] || 0) + 1;
      return acc;
    }, { atk: 0, def: 0, magnet: 0, antiPest: 0 });
  }

  function normalizeDroneKind(kind) {
    const raw = String(kind || "auto");
    if (raw === "anti-pest" || raw === "anti_pest" || raw === "antipest") return "antiPest";
    if (raw === "mag" || raw === "vacMag") return "magnet";
    if (raw === "attack") return "atk";
    if (raw === "shield" || raw === "defense") return "def";
    return raw;
  }

  function pickAutoDroneKind(drones, rng = Math.random) {
    const counts = getDroneCounts(drones);
    const candidates = ["atk", "def", "magnet", "antiPest"].filter((kind) => {
      return (counts[kind] || 0) < DRONE_LIMITS[kind];
    });
    if (!candidates.length) return null;
    const roll = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
    return candidates[Math.floor(roll * candidates.length)] || candidates[0];
  }

  function getDroneTuning(kind) {
    return DRONE_TUNING[kind] || DRONE_TUNING.atk;
  }

  function playDroneSpawnSfx(app) {
    try {
      const cfg = global.CONFIG || global.BCBSDC_CONFIG || {};
      const pool = Array.isArray(cfg.AUDIO_DRONE_SPAWN_SFX_POOL) && cfg.AUDIO_DRONE_SPAWN_SFX_POOL.length
        ? cfg.AUDIO_DRONE_SPAWN_SFX_POOL
        : ["assets/audio/sfx_mech_01.mp3", "assets/audio/sfx_drone_01.mp3", "assets/audio/sfx_drone_02.mp3"];
      const rng = typeof global.SpawnerSystem?.random === "function" ? global.SpawnerSystem.random(app) : Math.random();
      const idx = Math.max(0, Math.min(pool.length - 1, Math.floor(rng * pool.length)));
      const key = pool[idx] || pool[0];
      global.BCBSDCAudio?.playSFX?.(key, { volume: 0.84 });
    } catch (_) {}
  }

  function hydrateDroneRuntime(drone) {
    if (!drone) return null;
    const tuning = getDroneTuning(drone.kind);
    drone.batteryMax = Math.max(1, Number(drone.batteryMax || tuning.batteryMax || 100));
    drone.battery = clamp(drone.battery ?? drone.batteryMax, 0, drone.batteryMax);
    drone.batteryRegen = Math.max(0, Number(drone.batteryRegen || tuning.batteryRegen || 10));
    drone.batteryDrain = Math.max(0, Number(drone.batteryDrain || tuning.batteryDrain || 0));
    drone.actionCost = Math.max(0, Number(drone.actionCost || tuning.actionCost || 0));
    drone.heatMax = Math.max(1, Number(drone.heatMax || tuning.heatMax || 100));
    drone.heat = clamp(drone.heat ?? 0, 0, drone.heatMax);
    drone.heatPerAction = Math.max(0, Number(drone.heatPerAction || tuning.heatPerAction || 0));
    drone.heatPerSecond = Math.max(0, Number(drone.heatPerSecond || tuning.heatPerSecond || 0));
    drone.heatDecay = Math.max(0, Number(drone.heatDecay || tuning.heatDecay || 18));
    drone.overheatAt = Math.max(1, Number(drone.overheatAt || tuning.overheatAt || drone.heatMax));
    drone.resumeHeat = clamp(drone.resumeHeat ?? tuning.resumeHeat ?? 42, 0, drone.overheatAt);
    drone.hpMax = Math.max(1, Number(drone.hpMax || tuning.hpMax || 3));
    drone.hp = clamp(drone.hp ?? drone.hpMax, 0, drone.hpMax);
    drone.damage = Math.max(0, Number(drone.damage || tuning.damage || 1));
    drone.contactDamage = Math.max(0, Number(drone.contactDamage || tuning.contactDamage || 0.4));
    drone.damageTaken = Math.max(0, Number(drone.damageTaken || 0));
    drone.disabledTimer = Math.max(0, Number(drone.disabledTimer || 0));
    drone.damageInvuln = Math.max(0, Number(drone.damageInvuln || 0));
    drone.overheated = drone.overheated === true || drone.heat >= drone.overheatAt;
    drone.energyState = drone.overheated ? "overheated" : (drone.battery <= drone.actionCost ? "low" : "ready");
    return drone;
  }

  function rechargeDrone(drone, dt, multiplier = 1) {
    hydrateDroneRuntime(drone);
    const regen = Math.max(0, Number(drone.batteryRegen || 0)) * Math.max(0, Number(multiplier || 1));
    if (regen > 0) drone.battery = clamp(drone.battery + regen * dt, 0, drone.batteryMax);
  }

  function coolDrone(drone, dt, multiplier = 1) {
    hydrateDroneRuntime(drone);
    const decay = Math.max(0, Number(drone.heatDecay || 0)) * Math.max(0, Number(multiplier || 1));
    if (decay > 0) drone.heat = clamp(drone.heat - decay * dt, 0, drone.heatMax);
    if (drone.overheated && drone.heat <= drone.resumeHeat && drone.battery >= Math.min(drone.batteryMax * 0.35, Math.max(1, drone.actionCost || 1))) {
      drone.overheated = false;
    }
    drone.energyState = drone.overheated ? "overheated" : (drone.battery <= Math.max(1, drone.actionCost || 1) ? "low" : "ready");
  }

  function canUseDroneAction(drone, cost = null) {
    hydrateDroneRuntime(drone);
    const required = Math.max(0, Number(cost ?? drone.actionCost ?? 0));
    return drone.hp > 0 && drone.disabledTimer <= 0 && !drone.overheated && drone.battery >= required;
  }

  function spendDroneEnergy(drone, options = {}) {
    hydrateDroneRuntime(drone);
    const cost = Math.max(0, Number(options.cost ?? drone.actionCost ?? 0));
    const heat = Math.max(0, Number(options.heat ?? drone.heatPerAction ?? 0));
    if (!canUseDroneAction(drone, cost)) return false;
    drone.battery = clamp(drone.battery - cost, 0, drone.batteryMax);
    drone.heat = clamp(drone.heat + heat, 0, drone.heatMax);
    if (drone.heat >= drone.overheatAt || drone.battery <= 0) {
      drone.overheated = true;
      drone.energyState = "overheated";
      drone.attackFlash = Math.max(drone.attackFlash || 0, 0.12);
    }
    return true;
  }

  function tickDroneRuntime(drone, dt) {
    hydrateDroneRuntime(drone);
    drone.attackFlash = Math.max(0, (drone.attackFlash || 0) - dt);
    drone.magnetPulse = Math.max(0, (drone.magnetPulse || 0) - dt * 2.4);
    drone.explodeTimer = Math.max(0, (drone.explodeTimer || 0) - dt);
    drone.disabledTimer = Math.max(0, (drone.disabledTimer || 0) - dt);
    drone.damageInvuln = Math.max(0, (drone.damageInvuln || 0) - dt);
    rechargeDrone(drone, dt, drone.overheated ? 1.35 : 1);
    coolDrone(drone, dt, drone.overheated ? 1.18 : 1);
  }

  function damageDrone(app, drone, amount = 1, reason = "hit") {
    if (!app?.combat || !drone) return false;
    hydrateDroneRuntime(drone);
    if (drone.hp <= 0 || drone.damageInvuln > 0) return false;

    const damage = Math.max(0, Number(amount || 0));
    if (!(damage > 0)) return false;

    drone.hp = clamp(drone.hp - damage, 0, drone.hpMax);
    drone.damageTaken += damage;
    drone.damageInvuln = 0.55;
    drone.attackFlash = Math.max(drone.attackFlash || 0, 0.18);
    drone.energyState = drone.hp <= 0 ? "destroyed" : drone.energyState;

    global.Systems?.spawnImpact?.(app, drone.x, drone.y, drone.accent || "#4fb6ff", 0.85);
    if (drone.hp <= 0) {
      global.BCBSDCVFX?.emitDronePersonality?.(app, drone, "down");
      drone.disabledTimer = 999;
      drone.overheated = true;
      drone.explodeTimer = 1;
      global.Systems?.spawnParticles?.(app, drone.x, drone.y, drone.accent || "#4fb6ff", 18, 1.2);
      global.Systems?.spawnShockwave?.(app, drone.x, drone.y, drone.accent || "#4fb6ff", 46, 1.5);
      global.Systems?.spawnFloatText?.(app, drone.x, drone.y - 20, "DRONE DOWN", drone.accent || "#4fb6ff", 13);
    } else if (reason !== "silent") {
      global.Systems?.spawnFloatText?.(app, drone.x, drone.y - 18, "DRONE HIT", drone.accent || "#4fb6ff", 12);
    }
    return true;
  }

  /**
   * Fügt eine Drohne hinzu.
   *
   * kind:
   * - "auto"      = automatische Verteilung
   * - "atk"       = Angriffsdrohne
   * - "def"       = Verteidigungsdrohne
   * - "magnet"    = zieht sichere Drops zum Pod
   * - "antiPest"  = priorisiert Gegner-Clear mit staerkerem Drone-Projektil
   */
  function addDrone(app, kind = "auto") {
    if (!app?.combat || !app?.net) return null;

    const drones = app.combat.drones || (app.combat.drones = []);
    const counts = getDroneCounts(drones);
    kind = normalizeDroneKind(kind);

    if (kind === "auto") {
      kind = pickAutoDroneKind(drones, () => (typeof global.SpawnerSystem?.random === "function" ? global.SpawnerSystem.random(app) : Math.random()));
      if (!kind) return null;
    }

    if (!Object.prototype.hasOwnProperty.call(DRONE_LIMITS, kind)) return null;
    const activeTotal = Object.values(counts).reduce((acc, n) => acc + Number(n || 0), 0);
    if (activeTotal >= DRONE_TOTAL_LIMIT) return null;
    if ((counts[kind] || 0) >= DRONE_LIMITS[kind]) return null;

    const rng = typeof global.SpawnerSystem?.random === "function" ? global.SpawnerSystem.random(app) : Math.random();
    const rng2 = typeof global.SpawnerSystem?.random === "function" ? global.SpawnerSystem.random(app) : Math.random();
    const tuning = getDroneTuning(kind);

    const drone = (typeof global.BCBSDCDrones?.create === "function")
      ? global.BCBSDCDrones.create({
          id: `drone-${Date.now()}-${Math.floor(rng * 9999)}`,
          kind,
          tuning,
          x: app.net.x,
          y: app.net.y - 30,
          random: () => rng,
          random2: () => rng2
        })
      : {
          id: `drone-${Date.now()}-${Math.floor(rng * 9999)}`,
          kind,
          x: app.net.x,
          y: app.net.y - 30,
          angle: rng2 * Math.PI * 2,
          orbitRadiusX: tuning.radiusX,
          orbitRadiusY: tuning.radiusY,
          orbitSpeed: tuning.speed,
          cooldown: tuning.cooldown,
          accent: tuning.accent,
          range: tuning.range,
          orbitTargetX: app.net.x,
          orbitTargetY: app.net.y - 30,
          lastPodX: app.net.x,
          lastPodY: app.net.y,
          followLag: 0,
          attackFlash: 0,
          magnetPulse: 0,
          explodeTimer: 0
        };

    hydrateDroneRuntime(drone);
    drones.push(drone);
    playDroneSpawnSfx(app);
    global.BCBSDCVFX?.emitDronePersonality?.(app, drone, "spawn");
    return drone;
  }

  function getNearestEnemy(app, x, y, range) {
    if (global.CombatSystem?.getNearestEnemy) {
      return global.CombatSystem.getNearestEnemy(app, x, y, range);
    }

    const enemies = app.combat?.enemies || [];
    const maxDistSq = range * range;
    let nearest = null;
    let nearestDistSq = maxDistSq;

    for (let i = 0; i < enemies.length; i += 1) {
      const enemy = enemies[i];
      const dx = (enemy.x || 0) - x;
      const dy = (enemy.y || 0) - y;
      const distSq = dx * dx + dy * dy;

      if (distSq <= nearestDistSq) {
        nearestDistSq = distSq;
        nearest = enemy;
      }
    }

    return nearest;
  }

  function droneAttack(app, drone, target, options = {}) {
    if (!app?.combat || !drone || !target) return false;
    if (!global.CombatSystem?.spawnProjectile) return false;
    hydrateDroneRuntime(drone);

    const cost = Math.max(0, Number(options.cost ?? drone.actionCost ?? 0));
    const heat = Math.max(0, Number(options.heat ?? drone.heatPerAction ?? 0));
    if (!spendDroneEnergy(drone, { cost, heat })) return false;

    const dx = (target.x || drone.x) - drone.x;
    const dy = (target.y || drone.y) - drone.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const projectileSpeed = Number(options.speed || 560);
    const vx = (dx / dist) * projectileSpeed;
    const vy = (dy / dist) * projectileSpeed;

    drone.attackFlash = 0.16;

    global.CombatSystem.spawnProjectile(
      app,
      drone.x,
      drone.y,
      vx,
      vy,
      options.kind || "drone",
      Number(options.damage ?? drone.damage ?? 1),
      Number(options.size || 2.6),
      Number(options.splash || 0)
    );
    return true;
  }

  function pullSafeDrops(app, drone, dt) {
    const drops = app.combat?.drops || [];
    let pulled = 0;

    for (let i = 0; i < drops.length; i += 1) {
      const drop = drops[i];
      if (!drop || drop.collected || !SAFE_MAGNET_DROPS.has(drop.type || "bud")) continue;

      const dx = app.net.x - drop.x;
      const dy = app.net.y - drop.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const range = drone.range || 330;
      if (dist >= range) continue;

      const normalized = Math.max(0, 1 - dist / range);
      const pullStrength = 220 + normalized * 520;
      const swirlStrength = 18 + normalized * 36;
      const nx = dx / dist;
      const ny = dy / dist;
      const tx = -ny;
      const ty = nx;

      drop.x += (nx * pullStrength + tx * swirlStrength) * dt;
      drop.y += (ny * pullStrength + ty * swirlStrength) * dt;
      drop.vy = Math.max(45, (drop.vy || 0) * (1 - 0.18 * normalized * dt));
      pulled += 1;
    }

    if (pulled > 0) {
      const drain = Math.max(0, Number(drone.batteryDrain || getDroneTuning(drone.kind).batteryDrain || 0)) * dt;
      const heat = Math.max(0, Number(drone.heatPerSecond || getDroneTuning(drone.kind).heatPerSecond || 0)) * dt;
      if (drain > 0) drone.battery = clamp(drone.battery - drain, 0, drone.batteryMax);
      if (heat > 0) drone.heat = clamp(drone.heat + heat, 0, drone.heatMax);
      if (drone.heat >= drone.overheatAt || drone.battery <= 0) drone.overheated = true;
      drone.magnetPulse = Math.min(1, (drone.magnetPulse || 0) + dt * 4);
      drone.attackFlash = Math.max(drone.attackFlash || 0, 0.08);
    }
    return pulled;
  }

  function updateDroneOrbitLag(app, drone, dt, effectiveAngle) {
    const tuning = getDroneTuning(drone.kind);
    const targetX = app.net.x + Math.cos(effectiveAngle) * (drone.orbitRadiusX || tuning.radiusX || 82);
    const targetY = app.net.y - 30 + Math.sin(effectiveAngle) * (drone.orbitRadiusY || tuning.radiusY || 34);
    const prevPodX = Number.isFinite(Number(drone.lastPodX)) ? Number(drone.lastPodX) : app.net.x;
    const prevPodY = Number.isFinite(Number(drone.lastPodY)) ? Number(drone.lastPodY) : app.net.y;
    const safeDt = Math.max(1 / 120, Number(dt) || 1 / 60);
    const podSpeed = Math.hypot(app.net.x - prevPodX, app.net.y - prevPodY) / safeDt;

    /**
     * Drohnen folgen nicht mehr starr der Pod-Umlaufbahn. Bei schnellen Pod-
     * Bewegungen sinkt die Follow-Rate, wodurch sie sichtbar hinterherziehen und
     * danach weich in ihre Zielumlaufbahn zurueckkehren.
     */
    const followRate = podSpeed > 520 ? 4.2 : podSpeed > 260 ? 6.5 : 12.5;
    const alpha = Math.max(0.02, Math.min(1, 1 - Math.exp(-followRate * safeDt)));

    drone.orbitTargetX = targetX;
    drone.orbitTargetY = targetY;
    drone.followLag = Math.max(0, Math.min(1, podSpeed / 760));
    drone.x += (targetX - drone.x) * alpha;
    drone.y += (targetY - drone.y) * alpha;
    drone.lastPodX = app.net.x;
    drone.lastPodY = app.net.y;
  }

  function applyDroneContactDamage(app, drone) {
    if (!drone || drone.hp <= 0 || drone.damageInvuln > 0) return;
    const enemies = app.combat?.enemies || [];
    for (const enemy of enemies) {
      if (!enemy || enemy.isDying) continue;
      const radius = Math.max(18, Number(enemy.size || 28) * 0.36 + 12);
      const dx = Number(enemy.x || 0) - Number(drone.x || 0);
      const dy = Number(enemy.y || 0) - Number(drone.y || 0);
      if ((dx * dx + dy * dy) > radius * radius) continue;
      // 1.3.84: drone durability reduced; contact damage pressure doubled.
      const base = enemy.isBoss ? 1.70 : Number(drone.contactDamage || 0.8);
      damageDrone(app, drone, base, enemy.isBoss ? "boss_contact" : "enemy_contact");
      if (!enemy.isBoss && global.CombatSystem?.damageEnemy) {
        global.CombatSystem.damageEnemy(app, enemy, 0.25);
      }
      break;
    }
  }

  function updateDrones(app, dt) {
    if (!app?.run?.active || app.run.paused || app.run.gameOver) return;
    if (!app?.combat || !app?.net) return;

    const drones = app.combat.drones || [];
    if (!drones.length) return;

    const groups = drones.reduce((acc, d) => {
      const key = d.kind || "atk";
      (acc[key] || (acc[key] = [])).push(d);
      return acc;
    }, {});

    if ((groups.def || []).length > 0 && (app.combat.shield || 0) <= 0) {
      app.combat.shieldPower = Math.max(app.combat.shieldPower || 1, 1.15);
    }

    for (let i = 0; i < drones.length; i += 1) {
      const d = drones[i];
      hydrateDroneRuntime(d);
      tickDroneRuntime(d, dt);

      const sameKindGroup = groups[d.kind || "atk"] || drones;
      const sameKindCount = Math.max(1, sameKindGroup.length);
      const sameKindIndex = Math.max(0, sameKindGroup.indexOf(d));

      d.angle += dt * (d.orbitSpeed || getDroneTuning(d.kind).speed);
      const baseOffset = (Math.PI * 2 * sameKindIndex) / sameKindCount;
      const effectiveAngle = d.angle + baseOffset;
      updateDroneOrbitLag(app, d, dt, effectiveAngle);
      applyDroneContactDamage(app, d);

      if (d.hp <= 0 || d.disabledTimer > 0 || d.overheated) {
        d.cooldown = Math.max(0.08, Number(d.cooldown || 0.08));
        continue;
      }

      if (d.kind === "magnet") {
        const pulled = pullSafeDrops(app, d, dt);
        if (pulled <= 0) rechargeDrone(d, dt, 0.5);
        d.cooldown = Math.max(0.05, (d.cooldown || 0.10) - dt);
        continue;
      }

      if (d.kind === "atk" || d.kind === "antiPest") {
        d.cooldown -= dt;

        if (d.cooldown <= 0) {
          const target = getNearestEnemy(app, d.x, d.y, d.range || (d.kind === "antiPest" ? 360 : 270));

          if (target) {
            const fired = d.kind === "antiPest"
              ? droneAttack(app, d, target, { damage: d.damage || 2.2, size: 3.4, speed: 660, splash: 12 })
              : droneAttack(app, d, target, { damage: d.damage || 1.15 });
            d.cooldown = fired ? (d.kind === "antiPest" ? 0.36 : 0.42) : 0.14;
          } else {
            d.cooldown = d.kind === "antiPest" ? 0.18 : 0.22;
          }
        }
      }

      if (d.kind === "def") {
        d.cooldown -= dt;

        if (d.cooldown <= 0) {
          const nearEnemy = getNearestEnemy(app, d.x, d.y, 38);

          if (nearEnemy && global.CombatSystem?.damageEnemy && spendDroneEnergy(d)) {
            global.CombatSystem.damageEnemy(app, nearEnemy, d.damage || 2);
            d.attackFlash = 0.16;
            global.Systems?.spawnImpact?.(app, d.x, d.y, "#62ff78", 0.9);
            d.cooldown = 0.8;
          } else {
            d.cooldown = 0.22;
          }
        }
      }
    }

    app.combat.drones = drones.filter((drone) => !(drone.hp <= 0 && (drone.explodeTimer || 0) <= 0));
  }

  global.DroneSystem = Object.freeze({
    addDrone,
    updateDrones,
    droneAttack,
    damageDrone,
    rechargeDrone,
    coolDrone,
    canUseDroneAction,
    spendDroneEnergy,
    getNearestEnemy,
    getDroneCounts,
    getDroneTuning,
    hydrateDroneRuntime,
    updateDroneOrbitLag,
    DRONE_LIMITS,
    DRONE_TUNING
  });
})(window);
