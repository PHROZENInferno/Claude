/** arcade-mode.js */
(function (global) {
  "use strict";

  const DEFAULT_ARCADE_BOSS_LEVELS = [13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123];
  const ARCADE_BOSS_BGM = ["boss1", "boss2", "boss3", "boss4", "boss5"];

  function getArcadeBossLevels() {
    const arcadeCfg = global.CONFIG?.BOSSES?.arcade || {};
    const configured = Array.isArray(arcadeCfg.stageTransitionLevels) ? arcadeCfg.stageTransitionLevels : [];
    const stageLevels = configured.map((k) => Math.floor(Number(k))).filter((n) => Number.isFinite(n) && n > 0);
    if (stageLevels.length) return Array.from(new Set(stageLevels)).sort((a, b) => a - b);

    const missionMap = global.CONFIG?.BOSSES?.missions;
    const levels = missionMap
      ? Object.keys(missionMap).map((k) => Math.floor(Number(k))).filter((n) => Number.isFinite(n) && n > 0)
      : [];
    return levels.length ? levels.sort((a, b) => a - b) : DEFAULT_ARCADE_BOSS_LEVELS;
  }

  function getArcadeBgmForLevel(level = 1) {
    const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
    const arcadeBossesEnabled = global.CONFIG?.BOSSES?.arcade?.enabled !== false;
    const bossIndex = getArcadeBossLevels().indexOf(safeLevel);
    if (arcadeBossesEnabled && bossIndex >= 0) return ARCADE_BOSS_BGM[bossIndex % ARCADE_BOSS_BGM.length];
    if (safeLevel >= 20) return "arcadefast1";
    if (safeLevel >= 10) return "arcademid1";
    return "arcadeslow1";
  }



  const ARCADE_EVENT_DEFS = Object.freeze({
    windShift: {
      key: "windShift",
      label: "WIND SHIFT",
      splashType: "phaseWindShift",
      duration: 8.5,
      weight: 1.02,
      glow: "#39FF14",
      color: "#ffffff",
      accentA: "#060606",
      accentB: "#39FF14",
      spawnBias: { bud: 1.03, primeBud: 1.04, dryBud: 1.10, moldBud: 1.08 }
    },
    blackout: {
      key: "blackout",
      label: "INVISIBLE DROPS",
      splashType: "phaseInvisibleDrops",
      duration: 7.2,
      weight: 0.86,
      glow: "#ffffff",
      color: "#ffffff",
      accentA: "#050505",
      accentB: "#b6ff3b",
      spawnBias: { goldenBud: 1.18, crystalBud: 1.16, moldBud: 1.08 }
    },
    heavyRain: {
      key: "heavyRain",
      label: "BUD RAIN",
      splashType: "phaseBudRain",
      duration: 9.5,
      weight: 1.02,
      glow: "#39FF14",
      color: "#ffffff",
      accentA: "#39FF14",
      accentB: "#FFE600",
      spawnBias: { bud: 1.35, primeBud: 1.18, dryBud: 1.25, moldBud: 1.10 },
      waveMul: 1.72,
      waveAdd: 4,
      maxDropMul: 1.58,
      delayMul: 0.58
    },
    heavyDrops: {
      key: "heavyDrops",
      label: "HEAVY DROP",
      splashType: "phaseHeavyDrop",
      duration: 8.2,
      weight: 0.72,
      glow: "#FF7A00",
      color: "#ffffff",
      accentA: "#0A0A0A",
      accentB: "#FF7A00",
      spawnBias: { bud: 0.92, dryBud: 1.45, moldBud: 1.32, blackBud: 1.72, primeBud: 1.08 },
      waveMul: 0.88,
      maxDropMul: 0.92,
      delayMul: 1.12
    },
    glitchDrops: {
      key: "glitchDrops",
      label: "GLITCH DROPS",
      splashType: "phaseGlitchDrops",
      duration: 7.8,
      weight: 0.68,
      glow: "#FF3B3B",
      color: "#ffffff",
      accentA: "#050505",
      accentB: "#39FF14",
      spawnBias: { glitchDrop: 10.5, comboSpark: 1.35, shield: 1.12, moldBud: 1.2, infectedBud: 1.28, blackBud: 1.22 },
      specialMul: 1.58,
      waveAdd: 1
    },
    goldenRush: {
      key: "goldenRush",
      label: "GOLDEN RUSH",
      splashType: "phaseGoldenRush",
      duration: 8.6,
      weight: 0.92,
      glow: "#ffd166",
      color: "#fff4be",
      accentA: "#FFE600",
      accentB: "#FF7A00",
      spawnBias: { goldenBud: 8.5, primeBud: 2.1, crystalBud: 2.0, moldBud: 2.4, infectedBud: 1.65, glitchDrop: 1.35 },
      specialMul: 1.45
    },
    budTornado: {
      key: "budTornado",
      label: "BUD TORNADO",
      splashType: "phaseBudTornado",
      duration: 8.8,
      weight: 0.84,
      glow: "#39ff14",
      color: "#ffffff",
      accentA: "#39FF14",
      accentB: "#FF7A00",
      spawnBias: { bud: 1.18, primeBud: 1.14, dryBud: 1.18, goldenBud: 1.25 },
      waveMul: 1.18,
      waveAdd: 1,
      maxDropMul: 1.18
    }
  });

  function arcadeEventRandom(app) {
    if (typeof global.SpawnerSystem?.random === "function") return global.SpawnerSystem.random(app);
    return Math.random();
  }

  function isArcadeEventAllowed(app) {
    const mode = String(app?.gameMode || app?.run?.mode || "").toLowerCase();
    const isArcade = mode === "arcade" || global.BCBSDCArcadeModes?.isArcadeFamilyApp?.(app) === true;
    const rules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
    return !!app?.run?.active && isArcade && rules.arcadeEvents !== false && !app.run.gameOver && !app.run.paused;
  }

  function ensureArcadeEventState(app) {
    if (!app?.run) return null;
    if (!app.run.arcadeEvents || typeof app.run.arcadeEvents !== "object") {
      app.run.arcadeEvents = {
        active: [],
        history: [],
        nextAt: Math.max(115, Number(app.run.elapsed || 0) + 135 + arcadeEventRandom(app) * 45),
        beatStep: 0,
        lastTriggeredAt: -999,
        totalTriggered: 0
      };
    }
    const state = app.run.arcadeEvents;
    if (!Array.isArray(state.active)) state.active = [];
    if (!Array.isArray(state.history)) state.history = [];
    if (!Number.isFinite(Number(state.nextAt))) state.nextAt = Number(app.run.elapsed || 0) + 135 + arcadeEventRandom(app) * 45;
    return state;
  }

  function scheduleNextArcadeEvent(app, state) {
    const elapsed = Number(app?.run?.elapsed || 0);
    // Arcade mode shifts bleiben selten: zufällig ca. alle 2.25-3 Minuten,
    // ohne hektisches Invisible/Heavy/Normal/BudRain/Glitch-Hopping.
    const base = 135 + arcadeEventRandom(app) * 45;
    const jitter = (arcadeEventRandom(app) - 0.5) * 8;
    state.beatStep = (Number(state.beatStep || 0) + 1) % 9999;
    state.nextAt = elapsed + Math.max(125, base + jitter);
  }

  function chooseArcadeEventKey(app, state) {
    const defs = Object.values(ARCADE_EVENT_DEFS);
    const recent = new Set((state.history || []).slice(-2));
    const elapsed = Math.max(0, Number(app?.run?.elapsed || 0));
    const entries = defs.map((def) => {
      let weight = Number(def.weight || 1);
      if (recent.has(def.key)) weight *= 0.25;
      if (def.key === "blackout" && elapsed < 24) weight *= 0.45;
      if (def.key === "goldenRush" && elapsed < 32) weight *= 0.55;
      if ((def.key === "heavyDrops" || def.key === "glitchDrops") && elapsed < 115) weight *= 0.50;
      return [def, Math.max(0.05, weight)];
    });
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = arcadeEventRandom(app) * total;
    for (const [def, weight] of entries) {
      roll -= weight;
      if (roll <= 0) return def.key;
    }
    return entries[0]?.[0]?.key || "windShift";
  }

  function triggerArcadeEvent(app, key) {
    const state = ensureArcadeEventState(app);
    const def = ARCADE_EVENT_DEFS[key] || ARCADE_EVENT_DEFS.windShift;
    if (!state || !def) return null;
    const elapsed = Number(app?.run?.elapsed || 0);
    const active = {
      key: def.key,
      label: def.label,
      startedAt: elapsed,
      endsAt: elapsed + Number(def.duration || 8),
      phase: arcadeEventRandom(app) * Math.PI * 2,
      strength: 0.86 + arcadeEventRandom(app) * 0.28
    };
    state.active.push(active);
    state.history.push(def.key);
    state.history = state.history.slice(-8);
    state.lastTriggeredAt = elapsed;
    state.totalTriggered = Math.max(0, Number(state.totalTriggered || 0)) + 1;
    app.fx = app.fx || {};
    app.fx.arcadeEventPulse = Math.max(app.fx.arcadeEventPulse || 0, 1);
    global.Systems?.triggerSplashEvent?.(app, def.splashType || "arcadeEvent", {
      text: def.label,
      glow: def.glow,
      color: def.color,
      accentA: def.accentA,
      accentB: def.accentB,
      duration: 1640,
      size: 42,
      shake: def.key === "heavyRain" || def.key === "budTornado" || def.key === "heavyDrops" || def.key === "glitchDrops" ? 7 : 4,
      priority: 7,
      bgVariant: def.key === "blackout" || def.key === "glitchDrops" || def.key === "heavyDrops" ? "shock" : "burst"
    });
    try { global.BCBSDCAudio?.playSFX?.("transform", { volume: 0.55 }); } catch (_) {}
    return active;
  }

  function updateArcadeEvents(app, dt, playRect) {
    if (!isArcadeEventAllowed(app) || !playRect) return;
    const state = ensureArcadeEventState(app);
    if (!state) return;
    const elapsed = Number(app.run.elapsed || 0);
    state.active = state.active.filter((event) => event && Number(event.endsAt || 0) > elapsed);
    if (app.run.bossIntroPreparing || app.run.bossIntroActive || app.run.bossFightActive || app.fx?.cinematicFreezeGameplay) {
      scheduleNextArcadeEvent(app, state);
      return;
    }
    const earlyGate = elapsed >= 95;
    const overlapAllowed = false;
    if (earlyGate && elapsed >= Number(state.nextAt || 0) && (state.active.length === 0 || overlapAllowed)) {
      triggerArcadeEvent(app, chooseArcadeEventKey(app, state));
      scheduleNextArcadeEvent(app, state);
    }
  }

  function hasArcadeEvent(app, key) {
    const elapsed = Number(app?.run?.elapsed || 0);
    const active = app?.run?.arcadeEvents?.active || [];
    return active.some((event) => event?.key === key && Number(event.endsAt || 0) > elapsed);
  }

  function getArcadeEventIntensity(app, key) {
    const elapsed = Number(app?.run?.elapsed || 0);
    const active = app?.run?.arcadeEvents?.active || [];
    let best = 0;
    for (const event of active) {
      if (!event || event.key !== key || Number(event.endsAt || 0) <= elapsed) continue;
      const duration = Math.max(0.1, Number(event.endsAt || 0) - Number(event.startedAt || elapsed));
      const age = Math.max(0, elapsed - Number(event.startedAt || elapsed));
      const edge = Math.min(1, age / 0.75, (Number(event.endsAt || 0) - elapsed) / 0.75);
      best = Math.max(best, Math.max(0, edge) * Number(event.strength || 1));
    }
    return best;
  }



  const ARCADE_MODIFIER_SPLASHES = Object.freeze({
    dropMini:      { glow: "#39FF14", accentA: "#050505", accentB: "#39FF14", color: "#ffffff", size: 27, y: 0.27, bgVariant: "tag" },
    dropInvisible: { glow: "#ffffff", accentA: "#050505", accentB: "#ffffff", color: "#d9ffe8", size: 28, y: 0.29, bgVariant: "slash" },
    dropFast:      { glow: "#FF7A00", accentA: "#050505", accentB: "#FF7A00", color: "#ffffff", size: 28, y: 0.30, bgVariant: "shock" },
    dropMega:      { glow: "#FFE600", accentA: "#050505", accentB: "#FFE600", color: "#ffffff", size: 32, y: 0.25, bgVariant: "shock" },
    dropHeavy:     { glow: "#FF7A00", accentA: "#050505", accentB: "#FF3B3B", color: "#ffffff", size: 34, y: 0.25, bgVariant: "shock" },
    dropGlitch:    { glow: "#39FF14", accentA: "#050505", accentB: "#FF3B3B", color: "#ffffff", size: 31, y: 0.28, bgVariant: "slash" },
    enemyMini:     { glow: "#FF3B3B", accentA: "#050505", accentB: "#FF3B3B", color: "#ffffff", size: 27, y: 0.27, bgVariant: "tag" },
    enemyFast:     { glow: "#FF7A00", accentA: "#050505", accentB: "#FF7A00", color: "#ffffff", size: 28, y: 0.30, bgVariant: "slash" },
    enemyMega:     { glow: "#FF3B3B", accentA: "#050505", accentB: "#FF7A00", color: "#ffffff", size: 34, y: 0.25, bgVariant: "shock" }
  });

  function triggerModifierSplash(app, type, entity, playRect, options = {}) {
    if (!app || !playRect) return;
    const style = ARCADE_MODIFIER_SPLASHES[type] || {};
    global.Systems?.triggerSplashEvent?.(app, type, {
      x: Math.max(0.18, Math.min(0.82, (Number(entity?.x || 0) - playRect.x) / Math.max(1, playRect.w))),
      y: style.y || 0.30,
      size: style.size || 28,
      duration: 760,
      glow: style.glow || "#ffffff",
      color: style.color || "#ffffff",
      accentA: style.accentA || style.glow || "#ffffff",
      accentB: style.accentB || "#00E5FF",
      bgVariant: style.bgVariant || "burst",
      shake: options.shake ?? 0.42,
      chance: options.chance ?? 0.16
    });
  }

  function applyDropBias(app, weights) {
    if (!weights || typeof weights !== "object") return weights;
    const elapsed = Number(app?.run?.elapsed || 0);
    const active = app?.run?.arcadeEvents?.active || [];
    for (const event of active) {
      if (!event || Number(event.endsAt || 0) <= elapsed) continue;
      const def = ARCADE_EVENT_DEFS[event.key];
      const bias = def?.spawnBias || {};
      for (const [type, mul] of Object.entries(bias)) {
        if (Object.prototype.hasOwnProperty.call(weights, type)) weights[type] *= Math.max(0, Number(mul) || 1);
      }
    }
    return weights;
  }

  function mutateSpawnBudget(app, budget) {
    const next = Object.assign({}, budget || {});
    const elapsed = Number(app?.run?.elapsed || 0);
    const active = app?.run?.arcadeEvents?.active || [];
    for (const event of active) {
      if (!event || Number(event.endsAt || 0) <= elapsed) continue;
      const def = ARCADE_EVENT_DEFS[event.key] || {};
      if (def.waveMul) next.waveMul = Number(next.waveMul || 1) * Number(def.waveMul);
      if (def.waveAdd) next.waveAdd = Number(next.waveAdd || 0) + Number(def.waveAdd);
      if (def.specialMul) next.specialMul = Number(next.specialMul || 1) * Number(def.specialMul);
      if (def.delayMul) next.intraWaveDelayMul = Number(next.intraWaveDelayMul || 1) * Number(def.delayMul);
      if (def.maxDropMul) next.maxDropMul = Math.max(Number(next.maxDropMul || 1), Number(def.maxDropMul));
    }
    return next;
  }

  function getMaxDrops(app, baseMax) {
    const budget = mutateSpawnBudget(app, {});
    return Math.max(1, Math.round(Number(baseMax || 1) * Math.max(1, Number(budget.maxDropMul || 1))));
  }

  function pickForcedDrop(app) {
    if (hasArcadeEvent(app, "glitchDrops")) {
      const r = arcadeEventRandom(app);
      if (r < 0.24) return "glitchDrop";
      if (r < 0.30) return "blackBud";
    }
    if (hasArcadeEvent(app, "goldenRush")) {
      const r = arcadeEventRandom(app);
      if (r < 0.18) return "goldenBud";
      if (r < 0.24) return "moldBud";
      if (r < 0.29) return "infectedBud";
    }
    if (hasArcadeEvent(app, "heavyDrops")) {
      const r = arcadeEventRandom(app);
      if (r < 0.22) return "dryBud";
      if (r < 0.35) return "moldBud";
      if (r < 0.40) return "blackBud";
    }
    if (hasArcadeEvent(app, "heavyRain")) {
      const r = arcadeEventRandom(app);
      if (r < 0.33) return "bud";
      if (r < 0.43) return "dryBud";
      if (r < 0.49) return "primeBud";
    }
    return "";
  }

  function applySpawnDrop(app, drop, playRect) {
    if (!drop) return drop;
    const rng = () => arcadeEventRandom(app);
    if (hasArcadeEvent(app, "windShift")) {
      const dir = rng() < 0.5 ? -1 : 1;
      drop.vx = Number(drop.vx || 0) + dir * (70 + rng() * 95);
      drop.windShear = Math.max(drop.windShear || 0, 1.2 + rng() * 0.8);
      drop.windSpin = Number(drop.windSpin || 0) + dir * (1.8 + rng() * 1.5);
      drop.windSide = dir < 0 ? "left" : "right";
    }
    if (hasArcadeEvent(app, "heavyRain")) {
      drop.size = Math.max(14, Number(drop.size || 28) * (0.58 + rng() * 0.22));
      drop.vy = Number(drop.vy || 120) * (1.08 + rng() * 0.16);
      drop.terminalVy = Number(drop.terminalVy || 600) * 1.08;
      drop.arcadeModifier = "mini";
      if (Number(drop.size || 0) <= 42) triggerModifierSplash(app, "dropMini", drop, playRect, { chance: 0.25 });
      if (Number(drop.vy || 0) > 75) triggerModifierSplash(app, "dropFast", drop, playRect, { chance: 0.18 });
    }
    if (hasArcadeEvent(app, "heavyDrops")) {
      drop.size = Math.max(18, Number(drop.size || 58) * (1.22 + rng() * 0.28));
      drop.vy = Number(drop.vy || 120) * (1.10 + rng() * 0.15);
      drop.terminalVy = Number(drop.terminalVy || 620) * 1.10;
      drop.arcadeModifier = drop.arcadeModifier || "heavy";
      triggerModifierSplash(app, "dropHeavy", drop, playRect, { chance: 0.12, shake: 0.58 });
    }
    if (drop.type === "glitchDrop" || hasArcadeEvent(app, "glitchDrops")) {
      drop.arcadeModifier = drop.arcadeModifier || "glitch";
      if (drop.type === "glitchDrop") triggerModifierSplash(app, "dropGlitch", drop, playRect, { chance: hasArcadeEvent(app, "glitchDrops") ? 0.26 : 0.10, shake: 0.55 });
    }
    if (hasArcadeEvent(app, "budTornado")) {
      drop.tornado = {
        anchorX: Number(drop.x || 0),
        phase: rng() * Math.PI * 2,
        radius: 18 + rng() * 52,
        spin: (rng() < 0.5 ? -1 : 1) * (2.2 + rng() * 2.8)
      };
      drop.vy = Number(drop.vy || 120) * 0.92;
    }
    if (hasArcadeEvent(app, "blackout")) {
      drop.blackoutPhase = rng() * Math.PI * 2;
      drop.arcadeModifier = drop.arcadeModifier || "invisible";
      triggerModifierSplash(app, "dropInvisible", drop, playRect, { chance: 0.22 });
    }
    if (hasArcadeEvent(app, "goldenRush") && (drop.type === "goldenBud" || drop.type === "crystalBud" || drop.type === "primeBud")) {
      drop.arcadeModifier = drop.arcadeModifier || "mega";
      drop.size = Math.max(Number(drop.size || 0), Number(drop.size || 64) * 1.10);
      triggerModifierSplash(app, "dropMega", drop, playRect, { chance: 0.28, shake: 0.55 });
    }
    return drop;
  }

  function applyDropMotion(app, drop, dt, playRect) {
    if (!drop || !playRect) return;
    const elapsed = Number(app?.run?.elapsed || 0);
    const wind = getArcadeEventIntensity(app, "windShift");
    if (wind > 0) {
      const side = drop.windSide === "left" ? -1 : drop.windSide === "right" ? 1 : Math.sin(elapsed * 1.7 + Number(drop.rot || 0)) >= 0 ? 1 : -1;
      drop.vx = Number(drop.vx || 0) + side * (62 + 42 * wind) * wind * dt;
      drop.windShear = Math.max(drop.windShear || 0, wind);
    }
    const tornado = getArcadeEventIntensity(app, "budTornado");
    if (tornado > 0) {
      if (!drop.tornado) {
        drop.tornado = { anchorX: Number(drop.x || 0), phase: Number(drop.rot || 0), radius: 26, spin: 3.4 };
      }
      const t = drop.tornado;
      t.phase = Number(t.phase || 0) + Number(t.spin || 3) * dt * tornado;
      const drift = Math.sin(elapsed * 0.9 + Number(t.phase || 0)) * 18 * tornado;
      t.anchorX = Utils.clamp(Number(t.anchorX || drop.x) + drift * dt, playRect.x + 22, playRect.x + playRect.w - 22);
      drop.x = t.anchorX + Math.sin(t.phase) * Number(t.radius || 28) * tornado;
      drop.rotSpeed = Number(drop.rotSpeed || 0) + 2.8 * tornado * dt;
    }
  }

  function getDropVisibility(app, drop) {
    const blackout = getArcadeEventIntensity(app, "blackout");
    if (blackout <= 0) return 1;
    const elapsed = Number(app?.run?.elapsed || 0);
    const pulse = Math.sin(elapsed * 8.6 + Number(drop?.blackoutPhase || 0));
    return pulse > 0.46 ? 1 : 0.12 + 0.18 * Math.max(0, pulse + 1) * 0.5;
  }

  function getActiveLabels(app) {
    const elapsed = Number(app?.run?.elapsed || 0);
    return (app?.run?.arcadeEvents?.active || [])
      .filter((event) => event && Number(event.endsAt || 0) > elapsed)
      .map((event) => ({ key: event.key, label: event.label, remaining: Math.max(0, Number(event.endsAt || 0) - elapsed) }));
  }

  global.BCBSDCArcadeEvents = Object.freeze({
    definitions: ARCADE_EVENT_DEFS,
    ensure: ensureArcadeEventState,
    update: updateArcadeEvents,
    trigger: triggerArcadeEvent,
    has: hasArcadeEvent,
    intensity: getArcadeEventIntensity,
    applyDropBias,
    mutateSpawnBudget,
    getMaxDrops,
    pickForcedDrop,
    applySpawnDrop,
    applyDropMotion,
    getDropVisibility,
    getActiveLabels,
    triggerModifierSplash
  });


  global.BCBSDCArcadeMode = Object.assign(global.BCBSDCArcadeMode || {}, {
    key: "arcade",
    start(app, variant = "arcade_classic") {
      app = app || global.BCBSDCAppState;
      global.BCBSDCArcadeModes?.prepareAppForMode?.(app, variant);
      if (!global.BCBSDCArcadeModes) app.gameMode = "arcade";
      return global.Systems?.startRun?.(app, app?.scoreMode || "classic_desktop");
    },
    getBossLevels: getArcadeBossLevels,
    getBgmForLevel: getArcadeBgmForLevel
  });
})(window);
