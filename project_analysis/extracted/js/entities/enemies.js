/**
 * enemies.js
 * -----------------------------------------------------------------------------
 * Enemy-Entity-Fabrik und Enemy-Datenzugriff.
 *
 * Die Datenquelle bleibt CONFIG.ENEMY_TYPES bzw. data/enemy-data.js. SpawnSystem
 * entscheidet Spawnzeitpunkt und RNG; dieses Modul definiert die kanonische
 * Runtimeform eines Gegners. Dadurch sind Entity-Daten nicht mehr in leeren
 * Adapterdateien versteckt und Systems bleiben Orchestratoren.
 */
(function attachEnemyEntities(window) {
  "use strict";

  function getTypes() {
    return Array.isArray(window.CONFIG?.ENEMY_TYPES) ? window.CONFIG.ENEMY_TYPES : [];
  }

  function getTypeByKey(key) {
    const target = String(key || "").trim();
    if (!target) return null;
    return getTypes().find((type) => type?.key === target || type?.spriteKey === target || type?.label === target) || null;
  }

  function clamp(value, min, max) {
    if (window.Utils?.clamp) return window.Utils.clamp(value, min, max);
    return Math.max(min, Math.min(max, value));
  }

  function getMobileEnemyPhysics(app) {
    const cfg = window.CONFIG?.MOBILE?.enemyPhysics || {};
    if (!app?.device?.isMobile && cfg.applyToDesktop !== true) {
      return { apply: false, fallVyMul: 1, flightVxMul: 1, flightVyMul: 1 };
    }
    const safe = (value, fallback, min, max) => {
      const n = Number(value);
      return Math.max(min, Math.min(max, Number.isFinite(n) && n > 0 ? n : fallback));
    };
    return {
      apply: true,
      fallVyMul: safe(cfg.fallVyMul, 0.82, 0.45, 1.05),
      flightVxMul: safe(cfg.flightVxMul, 0.88, 0.45, 1.05),
      flightVyMul: safe(cfg.flightVyMul, 0.88, 0.45, 1.05)
    };
  }

  /**
   * Erzeugt ein vollständiges Enemy-Runtimeobjekt aus Typdaten.
   *
   * @param {object} options.app Laufender App-State.
   * @param {object} options.playRect Aktiver Spielbereich.
   * @param {object} options.type Enemy-Konfiguration.
   * @param {Function} options.random Deterministisches RNG aus SpawnSystem.
   * @param {Function} options.pickSpawnLane Spawnlane-Helfer aus SpawnSystem.
   */
  function createFromType(options = {}) {
    const app = options.app;
    const playRect = options.playRect;
    const type = options.type;
    if (!app?.run || !playRect || !type) return null;

    const rng = typeof options.random === "function" ? options.random : Math.random;
    const pickSpawnLane = typeof options.pickSpawnLane === "function"
      ? options.pickSpawnLane
      : ((laneApp, rect) => rect.x + rect.w * (0.12 + rng() * 0.76));
    const groupIndex = Math.max(0, Math.floor(Number(options.groupIndex || 0)));
    const groupCount = Math.max(1, Math.floor(Number(options.groupCount || 1)));
    const originX = Number.isFinite(Number(options.originX)) ? Number(options.originX) : null;

    const missionPressure = app.run?.campaignMode
      ? Math.max(0, Math.min(Number(window.CONFIG?.CAMPAIGN_UI?.totalMissions || 130), Number(app.run.campaignLevel || 1)))
      : 0;
    const effectiveLevel = (app.run?.level || 1) + Math.floor(missionPressure / 8);
    const profile = options.deviceProfile || {};
    const difficulty = Math.max(1, Number(app.run?.difficulty || 1)) * Number(profile.enemyDifficultyMul || 1);
    const behavior = type.behavior || "fall";
    const baseSize = (26 + rng() * 14) * (type.sizeMul || 1) * (1 + missionPressure * 0.0015);
    const baseHp = (1 + Math.floor(effectiveLevel / 4)) * (type.hpMul || 1);
    const phase = rng() * Math.PI * 2;
    const spread = Number(type.spread || 0);
    const slotOffset = groupCount > 1
      ? (groupIndex - (groupCount - 1) * 0.5) * (spread / Math.max(1, groupCount - 1))
      : 0;

    let x = originX ?? pickSpawnLane(app, playRect, playRect.w < 520 ? 5 : 8);
    let y = playRect.y - 58 - rng() * 50;
    let vx = (rng() - 0.5) * (type.speedX || 24);
    let vy = (type.speedY || 100) * (1 + difficulty * 0.045);
    let anchorX = x;
    let fromLeft = null;
    let flight = null;

    if (behavior === "screenFly" || behavior === "fastFly" || behavior === "glide") {
      fromLeft = rng() < 0.5;
      x = fromLeft ? playRect.x - 46 - rng() * 42 : playRect.x + playRect.w + 46 + rng() * 42;
      y = playRect.y + playRect.h * (0.12 + rng() * 0.45) + slotOffset * 0.35;
      vx = (fromLeft ? 1 : -1) * (type.speedX || 130) * (1 + difficulty * 0.025);
      vy = ((rng() - 0.35) * (type.speedY || 20));
      anchorX = x;
    } else {
      x = clamp(x + slotOffset + (rng() - 0.5) * 18, playRect.x + 24, playRect.x + playRect.w - 24);
      y -= rng() * 24 + groupIndex * 6;
      anchorX = x;
    }

    if (behavior === "heavyFall" || behavior === "heavyClusterFall") {
      vy *= 1.08 + Math.min(0.22, difficulty * 0.018);
      vx *= 0.45;
    }

    if (behavior === "silkDescend") {
      vy *= 0.62;
      vx *= 0.28;
      y = playRect.y - 24 - groupIndex * 18 - rng() * 20;
    }

    if (behavior === "screenFly" || behavior === "fastFly" || behavior === "glide") {
      const speed = Math.max(40, Number(type.speedX || 120));
      flight = {
        fromLeft,
        targetVx: vx,
        targetVy: vy,
        turnTimer: 0.18 + rng() * 0.44,
        targetY: y,
        noiseA: 4.8 + rng() * 3.6,
        noiseB: 3.2 + rng() * 3.0,
        noiseX: (behavior === "fastFly" ? 190 : behavior === "glide" ? 76 : 130) * (0.72 + rng() * 0.42),
        noiseY: (behavior === "fastFly" ? 135 : behavior === "glide" ? 58 : 96) * (0.70 + rng() * 0.50),
        burst: behavior === "fastFly" ? 1.18 + rng() * 0.46 : behavior === "glide" ? 0.74 + rng() * 0.24 : 0.92 + rng() * 0.34,
        maxAge: behavior === "fastFly" ? 6.6 + rng() * 2.6 : behavior === "glide" ? 9.5 + rng() * 3.4 : 8.0 + rng() * 3.0,
        speed
      };
    } else if (behavior === "flutterFall") {
      flight = {
        targetVx: vx,
        turnTimer: 0.16 + rng() * 0.42,
        flutterDir: rng() < 0.5 ? -1 : 1,
        noiseA: 5.8 + rng() * 3.8,
        noiseX: 42 + rng() * 46
      };
    }

    const mobilePhysics = getMobileEnemyPhysics(app);
    if (mobilePhysics.apply) {
      if (behavior === "screenFly" || behavior === "fastFly" || behavior === "glide") {
        vx *= mobilePhysics.flightVxMul;
        vy *= mobilePhysics.flightVyMul;
        if (flight) {
          if (Number.isFinite(Number(flight.targetVx))) flight.targetVx *= mobilePhysics.flightVxMul;
          if (Number.isFinite(Number(flight.targetVy))) flight.targetVy *= mobilePhysics.flightVyMul;
          if (Number.isFinite(Number(flight.speed))) flight.speed *= mobilePhysics.flightVxMul;
        }
      } else {
        vy *= mobilePhysics.fallVyMul;
        if (flight && Number.isFinite(Number(flight.targetVx))) flight.targetVx *= 0.94;
      }
    }

    return {
      id: `e-${Date.now()}-${Math.floor(rng() * 9999)}-${groupIndex}`,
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
      wobble: 0.7 + rng() * 0.9,
      amplitude: behavior === "fastFly" ? 34 : behavior === "screenFly" ? 24 : behavior === "glide" ? 42 : 12,
      size: baseSize,
      hp: Math.max(1, Math.round(baseHp)),
      score: Math.max(1, Math.round((2 + Math.floor(effectiveLevel * 0.5)) * (type.scoreMul || 1))),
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

  window.BCBSDCEnemies = Object.freeze({
    get types() { return getTypes(); },
    getTypes,
    getTypeByKey,
    createFromType
  });
})(window);
