// fx-system
(function attachfxsystem(global) {
  "use strict";

  /**
   * FX lifecycle, transient visual states and fan-gust simulation
   * Auto-split from the former monolithic systems.js.
   */

function defaultFxState() {
    return {
      impacts: [],
      particles: [],
      shockwaves: [],
      hitShaders: [],
      floatTexts: [],
      flashes: [],
      trails: [],
      fanGusts: [],
      podBrakeTrails: [],
      cinematicBubbles: [],
      screenShake: 0,
      chroma: 0,
      blur: 0,
      slowmo: 0,

      /**
       * UV-Laser-Time-Slow-State.
       *
       * Wichtig:
       * timeSlow ist ein Objekt, kein numerischer Decay-Wert.
       * Dadurch kann game.js einen echten 10s-Timer mit performance.now()
       * verwalten und der Renderer kann die Restzeit sauber anzeigen.
       */
      timeSlow: {
        active: false,
        startedAt: 0,
        until: 0,
        durationMs: 10000,
        scale: 0.35,
        intensity: 0
      },
      timeSlowIntensity: 0,
      damageVignette: 0,
      pestVignette: 0,
	  splashBudget: {
        frame: 0,
        particles: 0,
        texts: 0,
        shockwaves: 0
      }
    };
  }


function getFxBudget(app) {
    ensureFx(app);
    const frame = Math.floor((performance.now() || 0) / 16.67);
    const budget = app.fx.splashBudget || (app.fx.splashBudget = {
      frame,
      particles: 0,
      texts: 0,
      shockwaves: 0
    });

    if (budget.frame !== frame) {
      budget.frame = frame;
      budget.particles = 0;
      budget.texts = 0;
      budget.shockwaves = 0;
    }

    return budget;
  }


function ensureFx(app) {
    if (!app.fx) app.fx = defaultFxState();

    app.fx.impacts ||= [];
    app.fx.particles ||= [];
    app.fx.shockwaves ||= [];
    app.fx.hitShaders ||= [];
    app.fx.floatTexts ||= [];
    app.fx.flashes ||= [];
    app.fx.trails ||= [];
    app.fx.fanGusts ||= [];
    app.fx.podBrakeTrails ||= [];
    app.fx.cinematicBubbles ||= [];

    if (!Number.isFinite(app.fx.screenShake)) app.fx.screenShake = 0;
    if (!Number.isFinite(app.fx.chroma)) app.fx.chroma = 0;
    if (!Number.isFinite(app.fx.blur)) app.fx.blur = 0;
    if (!Number.isFinite(app.fx.slowmo)) app.fx.slowmo = 0;
    if (!Number.isFinite(app.fx.damageVignette)) app.fx.damageVignette = 0;
    if (!Number.isFinite(app.fx.pestVignette)) app.fx.pestVignette = 0;

    /**
     * Kompatibilitäts-Reparatur:
     * Ältere Drops/Debug-Tools konnten app.fx.timeSlow als Zahl setzen.
     * Der neue UV-Laser-Time-Slow benötigt aber ein Objekt mit active/until.
     */
    if (!app.fx.timeSlow || typeof app.fx.timeSlow !== "object") {
      app.fx.timeSlow = {
        active: false,
        startedAt: 0,
        until: 0,
        durationMs: 10000,
        scale: 0.35,
        intensity: 0
      };
    }

    if (!Number.isFinite(app.fx.timeSlowIntensity)) {
      app.fx.timeSlowIntensity = app.fx.timeSlow.active
        ? Math.max(0, Math.min(1, app.fx.timeSlow.intensity || 1))
        : 0;
    }

    // Backward-Kompatibilität: keine doppelten Arrays, nur Alias.
    app.combat.impacts = app.fx.impacts;
    app.combat.particles = app.fx.particles;
  }


function clearFx(app) {
    app.fx = defaultFxState();
    app.combat.impacts = app.fx.impacts;
    app.combat.particles = app.fx.particles;
  }


function spawnImpact(app, x, y, color = "#00E5FF", strength = 1, kind = "impact") {
    ensureFx(app);

    const power = strength || 1;

    /**
     * Impact-Merging:
     * Wenn bereits ein Impact in 20px Nähe existiert, wird dieser verstärkt.
     * Verhindert visuelle Überflutung bei Dauerfeuer.
     */
    const existing = app.fx.impacts.find((impact) => {
      const dx = impact.x - x;
      const dy = impact.y - y;
      return (dx * dx + dy * dy) <= 20 * 20;
    });

    if (existing) {
      existing.life = Math.min(1.15, existing.life + 0.16);
      existing.width = Math.min(7.5, existing.width + 0.7);
      existing.kind = existing.kind || kind;
      existing.strength = Math.max(Number(existing.strength || 1), power);
      spawnImpactVfxBundle(app, x, y, color, power * 0.85, kind || existing.kind || "impact");
      global.BCBSDCVFX?.emitImpact?.(app, x, y, kind || existing.kind || "impact", color, power * 0.85);
      return existing;
    }

    const impact = (typeof global.BCBSDCParticles?.createImpact === "function")
      ? global.BCBSDCParticles.createImpact({ x, y, color, strength: power })
      : {
          x,
          y,
          r: 8,
          life: 0.42 + power * 0.18,
          width: 2.5 + power,
          color,
          shards: 6 + Math.floor(power * 4)
        };

	addScreenShake(app, Math.min(10, 2.5 + power * 2));
	app.fx.chroma = Math.max(app.fx.chroma || 0, power * 1.4);
    impact.kind = kind || impact.kind || "impact";
    impact.strength = Math.max(Number(impact.strength || 0), power);
    impact.seed = impact.seed || Math.random() * 9999;
    app.fx.impacts.push(impact);
    spawnImpactVfxBundle(app, x, y, color, power, kind || "impact");
    global.BCBSDCVFX?.emitImpact?.(app, x, y, kind || "impact", color, power);

    /**
     * Limit gegen Speicher-/Performance-Probleme.
     */
    const maxImpacts = Math.max(8, Number(app.vfxBudget?.maxImpacts || 80));
    while (app.fx.impacts.length > maxImpacts) app.fx.impacts.shift();

    return impact;
  }


function spawnHitShader(app, x, y, color = "#00E5FF", strength = 1, kind = "hit") {
    ensureFx(app);
    const budget = getFxBudget(app);
    const maxShadersPerFrame = Math.max(1, Number(app.vfxBudget?.maxImpactsPerFrame || 6));
    if (budget.shockwaves >= maxShadersPerFrame) return null;
    budget.shockwaves += 1;

    const fx = {
      x,
      y,
      color,
      kind,
      strength: Math.max(0.25, Math.min(2.6, Number(strength) || 1)),
      life: 0.46,
      maxLife: 0.46,
      r: 7 + Math.random() * 7,
      angle: Math.random() * Math.PI * 2,
      seed: Math.random() * 9999
    };
    app.fx.hitShaders.push(fx);
    global.BCBSDCVFX?.spawn?.(app, kind && String(kind).indexOf("fire") >= 0 ? "impact.fire" : "impact.basic", x, y, { color, strength, channel: "impact", radius: 10 + strength * 8, life: 0.32 });
    const maxHitShaders = Math.max(4, Number(app.vfxBudget?.maxHitShaders || 48));
    while (app.fx.hitShaders.length > maxHitShaders) app.fx.hitShaders.shift();
    return fx;
  }


function spawnImpactVfxBundle(app, x, y, color = "#00E5FF", strength = 1, kind = "impact") {
    ensureFx(app);
    const type = String(kind || "impact").toLowerCase();
    const power = Math.max(0.45, Math.min(2.8, Number(strength) || 1));
    const lite = app?.vfxBudget?.lowPowerMode === true || global.BCBSDCPerformanceMode?.isLiteRender?.(app) === true;

    spawnHitShader(app, x, y, color, power, type);
    if (lite) {
      const particleCount = type === "rocket" || type === "cluster" || type === "cruise" ? 4 : type === "fire" || type === "flamethrower" ? 3 : 2;
      spawnParticles(app, x, y, color || "#00E5FF", particleCount, Math.min(1, power));
      return;
    }

    if (type === "rocket" || type === "cluster" || type === "cruise") {
      global.BCBSDCVFX?.emitImpact?.(app, x, y, "blast", color || "#ffb04f", power * 1.2);
      global.BCBSDCVFX?.spawn?.(app, "trail.smoke", x, y, { color: "rgba(125,118,105,0.70)", radius: 18 + power * 8, life: 0.72 });
      spawnParticles(app, x, y, "#ffb04f", Math.round(14 * power), 1.45);
      spawnParticles(app, x, y, "rgba(125,118,105,0.72)", Math.round(10 * power), 0.82);
      spawnShockwave(app, x, y, color || "#ffb04f", 58 + power * 46, 2.4 + power * 0.6);
    } else if (type === "flamethrower" || type === "fire") {
      global.BCBSDCVFX?.spawn?.(app, "fire.flamethrower", x, y, { color: color || "rgba(255,104,25,0.88)", radius: 18 + power * 8, life: 0.22, rot: Math.random() * Math.PI * 2 });
      global.BCBSDCVFX?.spawn?.(app, "smoke.puff", x, y, { color: "rgba(96,76,54,0.55)", radius: 12 + power * 7, life: 0.62 });
      spawnParticles(app, x, y, "#ff7a24", Math.round(11 * power), 1.20);
      spawnParticles(app, x, y, "rgba(96,76,54,0.72)", Math.round(6 * power), 0.72);
    } else if (type === "plasma" || type === "tesla" || type === "graviton") {
      global.BCBSDCVFX?.emitAura?.(app, x, y, type, color || "#7df8ff", power * 1.1);
      spawnParticles(app, x, y, color || "#7df8ff", Math.round(16 * power), 1.34);
      spawnShockwave(app, x, y, color || "#7df8ff", 48 + power * 38, 2.0 + power * 0.5);
    } else if (type === "singularity" || type === "implosion" || type === "reality") {
      global.BCBSDCVFX?.emitAura?.(app, x, y, "magic", color || "#c8a0ff", power * 1.25);
      spawnParticles(app, x, y, color || "#c8a0ff", Math.round(18 * power), 1.08);
      spawnShockwave(app, x, y, color || "#c8a0ff", 62 + power * 52, 2.4 + power * 0.7);
      app.fx.chroma = Math.max(app.fx.chroma || 0, 1.6 * power);
    } else {
      spawnParticles(app, x, y, color || "#00E5FF", Math.round(9 * power), 1.0);
    }
  }


function spawnParticles(app, x, y, color = "#00E5FF", count = 10, speed = 1) {
    ensureFx(app);
	const budget = getFxBudget(app);
    const requested = Math.max(0, Math.floor(Number(count) || 0));
    const frameParticleLimit = Math.max(4, Number(app.vfxBudget?.maxParticlesPerFrame || 42));
    const room = Math.max(0, frameParticleLimit - budget.particles);
    const cappedCount = Math.min(requested, room);
    if (cappedCount <= 0) return;
    budget.particles += cappedCount;

    count = cappedCount;

    const total = count ?? 10;
    const speedMul = speed ?? 1;

    const vfxMirrorCount = app.vfxBudget?.lowPowerMode === true ? 0 : Math.min(3, Math.ceil(total / 6));
    for (let m = 0; m < vfxMirrorCount; m += 1) {
      global.BCBSDCVFX?.spawn?.(app, String(color).includes("rgba(96") ? "smoke.puff" : "trail.projectile", x, y, {
        color,
        vx: (Math.random() - 0.5) * 160 * speedMul,
        vy: (Math.random() - 0.5) * 130 * speedMul,
        radius: 7 + Math.random() * 8,
        life: 0.22 + Math.random() * 0.28
      });
    }

    for (let i = 0; i < total; i += 1) {
      app.fx.particles.push(
        typeof global.BCBSDCParticles?.createParticle === "function"
          ? global.BCBSDCParticles.createParticle({ x, y, color, speed: speedMul })
          : {
              x,
              y,
              vx: (Math.random() - 0.5) * 260 * speedMul,
              vy: (Math.random() - 0.5) * 220 * speedMul,
              life: 0.35 + Math.random() * 0.5,
              size: 1.8 + Math.random() * 3,
              color,

              /**
               * screen = additiver Neon-Look.
               * source-over = normaler Partikel.
               */
              blend: Math.random() > 0.4 ? "screen" : "source-over"
            }
      );
    }

    const maxParticles = Math.max(16, Number(app.vfxBudget?.maxParticles || 300));
    while (app.fx.particles.length > maxParticles) app.fx.particles.shift();
  }


function spawnShockwave(app, x, y, color = "#ffffff", maxR = 90, width = 3) {
    ensureFx(app);const budget = getFxBudget(app);
    const maxShockwavesPerFrame = Math.max(1, Number(app.vfxBudget?.maxImpactsPerFrame || 6));
    if (budget.shockwaves >= maxShockwavesPerFrame) return;
    budget.shockwaves += 1;
	
	addScreenShake(app, Math.min(18, maxR * 0.08));
	app.fx.chroma = Math.max(app.fx.chroma || 0, 0.75)

    app.fx.shockwaves.push({x, y, r: 12,  maxR, life: 0.55, color, width});
    global.BCBSDCVFX?.spawn?.(app, "impact.basic", x, y, { color, radius: Math.min(70, maxR * 0.55), life: 0.42, channel: "impact" });

    const maxShockwaves = Math.max(3, Number(app.vfxBudget?.maxShockwaves || 24));
    while (app.fx.shockwaves.length > maxShockwaves) app.fx.shockwaves.shift();
  }


function spawnFloatText(app, x, y, text, color = "#ffffff", size = 18) {
    ensureFx(app);
	const budget = getFxBudget(app);
    const rawText = String(text || "");
    const isCollectAll = rawText.toUpperCase().includes("COLLECT ALL");

    if (!isCollectAll) {
      if (budget.texts >= Math.max(1, Number(app.vfxBudget?.maxSplashTexts || 6))) return;
      budget.texts += 1;
    } else {
      if (app.fx.lastCollectAllTextAt && performance.now() - app.fx.lastCollectAllTextAt < 850) return;
      app.fx.lastCollectAllTextAt = performance.now();
      budget.texts += 1;
    }
    const iconPool = ["☠", "✦", "✹", "🐞", "⚡", "💥", "🕷"];
    const bgVariants = ["burst", "slash", "tag", "shock"];
    const palette = [
      ["#00E6FF", "#315BFF"],
      ["#FF2AD4", "#FF7A00"],
      ["#A7FF2A", "#21E88A"],
      ["#FFE600", "#FF3B6B"]
    ];
    const palettePick = palette[Math.floor(Math.random() * palette.length)];

    app.fx.floatTexts.push({
      x,
      y,
      text,
      color,
      life: 0.85,
      vy: -42,
      size,
      angle: (-14 + Math.random() * 28) * (Math.PI / 180),
      bgVariant: bgVariants[Math.floor(Math.random() * bgVariants.length)],
      accentA: palettePick[0],
      accentB: palettePick[1],
      blinkPhase: Math.random() * Math.PI * 2,
      icon: Math.random() > 0.58 ? iconPool[Math.floor(Math.random() * iconPool.length)] : ""
    });

    const maxFloatTexts = Math.max(4, Number(app.vfxBudget?.maxFloatTexts || 48));
    while (app.fx.floatTexts.length > maxFloatTexts) app.fx.floatTexts.shift();
  }


function ensureContentFx(app) {
  app.fx = app.fx || {};
  app.fx.banners = app.fx.banners || [];
  app.fx.skillChecks = app.fx.skillChecks || [];
}


function pickSplashText(type) {
  const group = window.Content?.text?.splashEvents?.[type];
  if (Array.isArray(group) && group.length) {
    const entry = group[Math.floor(Math.random() * group.length)];
    if (entry && typeof entry === "object") return String(entry.text || type || "EVENT").toUpperCase();
    return String(entry || type || "EVENT").toUpperCase();
  }

  return String(type || "EVENT").toUpperCase();
}


function pickSkillCheckText(type) {
  const group = window.Content?.text?.skillChecks?.[type];
  if (Array.isArray(group) && group.length) {
    return group[Math.floor(Math.random() * group.length)];
  }

  return String(type || "SKILL CHECK").toUpperCase();
}


function resolveSplashFont(type, text = "") {
  const normalizedType = String(type || "").toLowerCase();
  const upperText = String(text || "").toUpperCase();

  if (normalizedType === "pests") return "Broken";
  if (normalizedType === "harvest") return "Urban";
  if (normalizedType === "tech") return "Urban";
  if (normalizedType === "drones") return "Sport";
  if (normalizedType === "danger") return "Sport";
  if (normalizedType === "highimpact") return "Broken";
  if (/^phase/.test(normalizedType)) return "Broken";
  if (/^(dropvanish|dropdeflect|dropclean|dropmini|dropinvisible|dropfast|dropmega|dropheavy|dropglitch|enemymini|enemyfast|enemymega|fans)$/.test(normalizedType)) return "Broken";

  if (upperText.includes("DANGER") || upperText.includes("CRITICAL")) return "Sport";
  if (upperText.includes("DRONE") || upperText.includes("SWARM")) return "Sport";
  if (upperText.includes("HARVEST") || upperText.includes("BUD")) return "Urban";
  if (upperText.includes("SYSTEM") || upperText.includes("LASER") || upperText.includes("UV")) return "Urban";
  return "Broken";
}


function resolveSplashPalette(type) {
  const normalizedType = String(type || "").toLowerCase();
  const palettes = {
    pests:       { accentA: "#9DFF2A", accentB: "#34D399", color: "#f4ffe8", glow: "#8cff2a", bgVariant: "shock" },
    harvest:     { accentA: "#FFE600", accentB: "#21E88A", color: "#fff9cf", glow: "#ffe600", bgVariant: "burst" },
    tech:        { accentA: "#00E6FF", accentB: "#315BFF", color: "#e8fbff", glow: "#00e6ff", bgVariant: "tag" },
    drones:      { accentA: "#4FB6FF", accentB: "#8F7DFF", color: "#eef6ff", glow: "#4fb6ff", bgVariant: "slash" },
    danger:      { accentA: "#FF3B3B", accentB: "#FF7A00", color: "#fff1e8", glow: "#ff3b3b", bgVariant: "shock" },
    highimpact:  { accentA: "#FFD6FF", accentB: "#8F7DFF", color: "#ffffff", glow: "#ff60ff", bgVariant: "shock" },

    // 1.3.84: rare phase splash groups are color-coded so phase events are
    // instantly distinguishable from drop/enemy modifier notices.
    phasebudrain:       { accentA: "#39FF14", accentB: "#FFE600", color: "#ffffff", glow: "#39ff14", bgVariant: "burst" },
    phaseheavydrop:     { accentA: "#050505", accentB: "#FF7A00", color: "#ffffff", glow: "#ff7a00", bgVariant: "shock" },
    phaseinvisibledrops:{ accentA: "#050505", accentB: "#ffffff", color: "#d9ffe8", glow: "#ffffff", bgVariant: "slash" },
    phaseglitchdrops:   { accentA: "#050505", accentB: "#39FF14", color: "#ffffff", glow: "#ff3b3b", bgVariant: "shock" },
    phasegoldenrush:    { accentA: "#FFE600", accentB: "#FF7A00", color: "#ffffff", glow: "#ffe600", bgVariant: "burst" },
    phasebudtornado:    { accentA: "#39FF14", accentB: "#FF7A00", color: "#ffffff", glow: "#39ff14", bgVariant: "slash" },
    phasewindshift:     { accentA: "#050505", accentB: "#39FF14", color: "#ffffff", glow: "#39ff14", bgVariant: "slash" },

    dropvanish:  { accentA: "#050505", accentB: "#ffffff", color: "#ffffff", glow: "#9da5ff", bgVariant: "tag" },
    dropdeflect: { accentA: "#050505", accentB: "#9FEAFF", color: "#ffffff", glow: "#9feaff", bgVariant: "slash" },
    dropclean:   { accentA: "#050505", accentB: "#39FF14", color: "#ffffff", glow: "#34d399", bgVariant: "burst" },
    dropmini:    { accentA: "#050505", accentB: "#39FF14", color: "#ffffff", glow: "#39ff14", bgVariant: "tag" },
    dropinvisible:{ accentA: "#050505", accentB: "#ffffff", color: "#d9ffe8", glow: "#ffffff", bgVariant: "slash" },
    dropfast:    { accentA: "#050505", accentB: "#FF7A00", color: "#ffffff", glow: "#ff7a00", bgVariant: "shock" },
    dropmega:    { accentA: "#050505", accentB: "#FFE600", color: "#ffffff", glow: "#ffe600", bgVariant: "shock" },
    dropheavy:   { accentA: "#050505", accentB: "#FF3B3B", color: "#ffffff", glow: "#ff7a00", bgVariant: "shock" },
    dropglitch:  { accentA: "#050505", accentB: "#FF3B3B", color: "#ffffff", glow: "#39ff14", bgVariant: "slash" },

    enemymini:   { accentA: "#050505", accentB: "#FF3B3B", color: "#ffffff", glow: "#ff3b3b", bgVariant: "tag" },
    enemyfast:   { accentA: "#050505", accentB: "#FF7A00", color: "#ffffff", glow: "#ff7a00", bgVariant: "slash" },
    enemymega:   { accentA: "#050505", accentB: "#FF7A00", color: "#ffffff", glow: "#ff3b3b", bgVariant: "shock" },
    fans:        { accentA: "#9FEAFF", accentB: "#FFFFFF", color: "#effcff", glow: "#9feaff", bgVariant: "slash" }
  };
  return palettes[normalizedType] || { accentA: "#00E6FF", accentB: "#FF2AD4", color: "#ffffff", glow: "#ff7a00", bgVariant: "burst" };
}


function isRareSplashType(type, options = {}) {
  const normalizedType = String(type || "").toLowerCase();
  return Number(options.priority || 0) >= 7 || /^(highimpact|danger|dropmega|dropheavy|dropglitch|enemymega|boss|arcadeevent)$/.test(normalizedType) || /^phase/.test(normalizedType);
}


function resolveSplashStyle(type) {
  const normalizedType = String(type || "").toLowerCase();
  if (normalizedType === "pests" || normalizedType === "tech" || normalizedType === "drones" || normalizedType === "highimpact") {
    return { y: 0.22, tiltDeg: -6, shake: 0, duration: 1200 };
  }
  if (normalizedType === "danger") {
    return { y: 0.22, tiltDeg: -4, shake: 0, duration: 1200 };
  }
  if (/^phase/.test(normalizedType)) {
    return { y: 0.21, tiltDeg: -5, shake: 0.95, duration: 1680 };
  }
  if (normalizedType === "dropvanish") {
    return { y: 0.34, tiltDeg: 5, shake: 0.45, duration: 780 };
  }
  if (normalizedType === "dropdeflect") {
    return { y: 0.30, tiltDeg: -7, shake: 0.55, duration: 840 };
  }
  if (normalizedType === "dropclean") {
    return { y: 0.28, tiltDeg: -5, shake: 0.50, duration: 900 };
  }
  if (normalizedType === "dropmini" || normalizedType === "enemymini") {
    return { y: 0.27, tiltDeg: -4, shake: 0.36, duration: 760 };
  }
  if (normalizedType === "dropinvisible") {
    return { y: 0.29, tiltDeg: 4, shake: 0.42, duration: 780 };
  }
  if (normalizedType === "dropfast" || normalizedType === "enemyfast") {
    return { y: 0.30, tiltDeg: -8, shake: 0.54, duration: 760 };
  }
  if (normalizedType === "dropheavy" || normalizedType === "dropglitch") {
    return { y: 0.25, tiltDeg: -6, shake: 0.66, duration: 940 };
  }
  if (normalizedType === "dropmega" || normalizedType === "enemymega") {
    return { y: 0.25, tiltDeg: -5, shake: 0.62, duration: 920 };
  }
  return { y: 0.22, tiltDeg: -5, shake: 0, duration: 1200 };
}


function triggerSplashEvent(app, type = "event", options = {}) {
  ensureContentFx(app);

  const now = performance.now();
  app.fx._splashLimiter ||= { lastAt: 0, byType: {} };
  const limiter = app.fx._splashLimiter;
  const typeKey = String(type || "event").toLowerCase();
  const dropEventQuietTypes = /^(dropvanish|dropdeflect|dropclean|dropmini|dropinvisible|dropfast|dropmega|dropheavy|dropglitch|enemymini|enemyfast|enemymega)$/;
  const forceSplash = options.force === true || Number(options.priority || 0) >= 5;
  if (!forceSplash && dropEventQuietTypes.test(typeKey)) {
    const chance = Math.max(0, Math.min(1, Number(options.chance ?? 0.25)));
    if (Math.random() > chance) return;
  }
  const bannerCfg = window.CONFIG?.RENDERER?.eventBanners || {};
  const limiterCfg = bannerCfg.limiter || {};
  const globalGapMs = Math.max(0, Number(limiterCfg.globalGapMs ?? 90));
  const typeGapMs = typeKey === "collect"
    ? Math.max(0, Number(limiterCfg.collectGapMs ?? 280))
    : dropEventQuietTypes.test(typeKey)
      ? Math.max(0, Number(limiterCfg.dropEventGapMs ?? 720))
      : Math.max(0, Number(limiterCfg.defaultTypeGapMs ?? 140));
  const prevTypeAt = Number(limiter.byType[typeKey] || 0);
  if ((now - Number(limiter.lastAt || 0)) < globalGapMs || (now - prevTypeAt) < typeGapMs) return;
  limiter.lastAt = now;
  limiter.byType[typeKey] = now;
  const styleDefaults = resolveSplashStyle(type);
  /**
   * Runtime banners are now deterministic by default. The Phase 8.2 path picked
   * random palette/icon/background values at trigger-time, which defeated the
   * loading-screen prewarm cache and caused a short first-use hitch for messages
   * like COMBO x10. Callers can still pass explicit bgVariant/accent/icon values.
   */
  const palette = resolveSplashPalette(type);
  const rareSplash = isRareSplashType(type, options);
  const baseSize = Number(options.size || 34);
  const resolvedSize = rareSplash ? Math.max(baseSize, Math.round(baseSize * 1.34), 46) : baseSize;
  const resolvedDuration = rareSplash
    ? Math.max(Number(options.duration || 0), Number(styleDefaults.duration || 1200) + 420)
    : (options.duration || styleDefaults.duration || 1200);

  const existingBanners = app.fx.banners || [];
  for (let i = 0; i < existingBanners.length; i += 1) {
    const older = existingBanners[i];
    if (!older) continue;
    older.stackIndex = Math.max(1, Number(older.stackIndex || 0));
    older.stackKick = 0;
    older.kickX = 0;
    older.stackLift = Math.max(Number(older.stackLift || 0), 0.08 + older.stackIndex * 0.06);
    older.fadeSlow = true;
    older.duration = Math.max(Number(older.duration || 0), 1550);
  }

  global.BCBSDCVFX?.spawn?.(app, rareSplash ? "splash.rare" : "impact.basic", (options.screenX ?? (window.innerWidth || 960) * 0.5), (options.screenY ?? (window.innerHeight || 600) * 0.28), {
    color: options.color || palette.color || "#ffffff",
    radius: rareSplash ? 34 : 18,
    life: rareSplash ? 0.85 : 0.42,
    channel: "splash"
  });

  app.fx.banners.push({
    type,
    text: options.text || pickSplashText(type),

    createdAt: now,
    age: 0,
    duration: resolvedDuration,

    anchor: options.anchor || styleDefaults.anchor || "overlay",
    x: options.x ?? 0.5,
    y: options.y ?? styleDefaults.y,
    kickX: 0,
    stackKick: 0,
    stackLift: 0,
    stackLiftCurrent: 0,
    stackIndex: 0,
    fadeSlow: false,

    size: resolvedSize,
    color: options.color || palette.color || "#ffffff",
    glow: options.glow || palette.glow || "#ff7a00",

    scale: 0.85,
    alpha: 0,
    shake: Math.max(0.2, Math.min(1.8, Number(options.shake ?? styleDefaults.shake ?? 0.9))),
    tiltDeg: options.tiltDeg ?? styleDefaults.tiltDeg,
    priority: options.priority || 0,
    fontFamily: options.fontFamily || resolveSplashFont(type, options.text || ""),
    bgVariant: options.bgVariant || palette.bgVariant || "burst",
    accentA: options.accentA || palette.accentA || "#00E6FF",
    accentB: options.accentB || palette.accentB || "#FF2AD4",
    blinkPhase: options.blinkPhase ?? 0,
    icon: options.icon ?? ""
  });

  const stinger = String(type).toLowerCase().includes("danger") ? "alarm" : "collect1";
  window.BCBSDCAudio?.playSFX?.(stinger, { volume: 0.7, playbackRate: 1.06 });
}


function triggerSkillCheck(app, type = "survival", options = {}) {
  ensureContentFx(app);

  const now = performance.now();

  app.fx.skillChecks.push({
    type,
    text: options.text || pickSkillCheckText(type),

    createdAt: now,
    age: 0,
    duration: options.duration || 2200,

    x: options.x ?? 0.5,
    y: options.y ?? 0.36,

    size: options.size || 26,
    color: options.color || "#b7ff2a",
    glow: options.glow || "#39ff14",

    scale: 0.9,
    alpha: 0,
    pulse: 0,
    priority: options.priority || 0,
    fontFamily: options.fontFamily || resolveSplashFont(type, options.text || "")
  });

  window.BCBSDCAudio?.playSFX?.("collect1", {
    volume: 0.55,
    playbackRate: 1.08
  });
}


function updateContentFx(app, dt) {
  ensureContentFx(app);

  const deltaMs = Math.max(0, Number(dt) || 0) * 1000;

  function updateList(list) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const fx = list[i];

      fx.age += deltaMs;

      const t = Math.max(0, Math.min(1, fx.age / fx.duration));
      const fadeOutStart = fx.fadeSlow ? 0.66 : 0.78;
      const fadeOutSpan = Math.max(0.12, 1 - fadeOutStart);

      if (t < 0.16) {
        fx.alpha = t / 0.16;
        fx.scale = 0.82 + fx.alpha * 0.22;
      } else if (t > fadeOutStart) {
        fx.alpha = Math.max(0, 1 - (t - fadeOutStart) / fadeOutSpan);
        fx.scale = 1.04 + (t - fadeOutStart) * 0.18;
      } else {
        fx.alpha = 1;
        fx.scale = 1.04;
      }

      fx.stackKick = 0;
      fx.kickX = 0;
      const targetLift = Number(fx.stackLift || 0);
      const currentLift = Number(fx.stackLiftCurrent || 0);
      fx.stackLiftCurrent = currentLift + (targetLift - currentLift) * Math.min(1, deltaMs / 220);
      fx.pulse = Math.sin(t * Math.PI * 6) * 0.5 + 0.5;

      if (fx.age >= fx.duration) {
        list.splice(i, 1);
      }
    }

    /**
     * Schutz gegen Text-Spam.
     */
    const maxVisible = Math.max(1, Number(window.CONFIG?.RENDERER?.eventBanners?.maxVisible ?? 4));
    while (list.length > maxVisible) {
      list.shift();
    }
  }

  updateList(app.fx.banners);
  updateList(app.fx.skillChecks);
}


function spawnFlash(app, color = "rgba(255,255,255,0.25)", alpha = 0.25, life = 0.16, blend = "screen") {
    ensureFx(app);

    app.fx.flashes.push({
      color,
      alpha,
      life,
      blend
    });

    while (app.fx.flashes.length > 8) app.fx.flashes.shift();
  }


function addScreenShake(app, amount) {
    ensureFx(app);
    app.fx.screenShake = Math.max(app.fx.screenShake || 0, amount || 0);
  }


function spawnPodBrakeTrail(app, x, y, dir = 1, intensity = 1) {
    ensureFx(app);
    const power = Math.max(0.35, Math.min(1.8, Number(intensity) || 1));
    const side = Math.max(-1, Math.min(1, Number(dir) || 1));
    const baseY = Number(y || 0) + 12;
    for (let i = 0; i < 3; i += 1) {
      const trail = {
        x: Number(x || 0) + (Math.random() - 0.5) * 34,
        y: baseY + i * 8 + Math.random() * 8,
        vx: side * (80 + Math.random() * 120) * power,
        vy: 22 + Math.random() * 42,
        len: 34 + Math.random() * 48,
        width: 2.2 + Math.random() * 2.2,
        life: 0.34 + Math.random() * 0.18,
        maxLife: 0.46,
        color: i === 0 ? "rgba(0,229,255,0.92)" : (i === 1 ? "rgba(255,79,216,0.82)" : "rgba(255,255,255,0.70)")
      };
      app.fx.podBrakeTrails.push(trail);
      global.BCBSDCVFX?.emitBrakeTrail?.(app, trail.x, trail.y, {
        vx: trail.vx,
        vy: trail.vy,
        rot: Math.atan2(trail.vy, trail.vx || 0.0001),
        radius: Math.max(10, trail.width * 7.5),
        life: trail.life,
        color: trail.color,
        strength: power
      });
    }
    while (app.fx.podBrakeTrails.length > 42) app.fx.podBrakeTrails.shift();
  }


function updateImpacts(app, dt) {
    const next = [];

    for (let i = 0; i < app.fx.impacts.length; i += 1) {
      const impact = app.fx.impacts[i];

      impact.r += dt * 110;
      impact.life -= dt * 1.55;
      impact.width *= Math.max(0.92, 1 - dt * 0.85);

      if (impact.life > 0) next.push(impact);
    }

    app.fx.impacts = next;
    app.combat.impacts = app.fx.impacts;
  }


function updateParticles(app, dt) {
    const next = [];

    for (let i = 0; i < app.fx.particles.length; i += 1) {
      const p = app.fx.particles[i];

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.vx *= Math.max(0, 1 - dt * 2.4);
      p.vy *= Math.max(0, 1 - dt * 2.2);

      p.life -= dt * 1.45;

      if (p.life > 0) next.push(p);
    }

    app.fx.particles = next;
    app.combat.particles = app.fx.particles;
  }


function updateFx(app, dt) {
    ensureFx(app);

    app.fx.screenShake *= Math.max(0, 1 - dt * 7.5);
    app.fx.chroma *= Math.max(0, 1 - dt * 4.2);
    app.fx.blur *= Math.max(0, 1 - dt * 5.0);
    app.fx.slowmo *= Math.max(0, 1 - dt * 3.0);
    app.fx.damageVignette *= Math.max(0, 1 - dt * 4.8);
    app.fx.pestVignette *= Math.max(0, 1 - dt * 4.6);

    updateImpacts(app, dt);
    updateParticles(app, dt);

    const nextBrakeTrails = [];
    for (let i = 0; i < app.fx.podBrakeTrails.length; i += 1) {
      const t = app.fx.podBrakeTrails[i];
      t.x += Number(t.vx || 0) * dt;
      t.y += Number(t.vy || 0) * dt;
      t.vx *= Math.max(0, 1 - dt * 3.6);
      t.vy *= Math.max(0, 1 - dt * 2.4);
      t.life -= dt * 1.8;
      if (t.life > 0) nextBrakeTrails.push(t);
    }
    app.fx.podBrakeTrails = nextBrakeTrails;

    const nextHitShaders = [];
    for (let i = 0; i < app.fx.hitShaders.length; i += 1) {
      const fx = app.fx.hitShaders[i];
      fx.r += dt * (105 + fx.strength * 85);
      fx.life -= dt * 2.8;
      fx.angle += dt * (3.5 + fx.strength);
      if (fx.life > 0) nextHitShaders.push(fx);
    }
    app.fx.hitShaders = nextHitShaders;

    const nextShockwaves = [];

    for (let i = 0; i < app.fx.shockwaves.length; i += 1) {
      const w = app.fx.shockwaves[i];

      w.r += dt * w.maxR * 2.2;
      w.life -= dt * 1.35;
      w.width *= Math.max(0.9, 1 - dt);

      if (w.life > 0 && w.r < w.maxR) nextShockwaves.push(w);
    }

    app.fx.shockwaves = nextShockwaves;

    const nextTexts = [];

    for (let i = 0; i < app.fx.floatTexts.length; i += 1) {
      const f = app.fx.floatTexts[i];

      f.y += f.vy * dt;
      f.vy *= Math.max(0, 1 - dt * 1.8);
      f.life -= dt * 1.1;

      if (f.life > 0) nextTexts.push(f);
    }

    app.fx.floatTexts = nextTexts;

    const nextFlashes = [];

    for (let i = 0; i < app.fx.flashes.length; i += 1) {
      const fl = app.fx.flashes[i];

      fl.life -= dt * 5.5;
      fl.alpha *= Math.max(0, 1 - dt * 8);

      if (fl.life > 0 && fl.alpha > 0.01) nextFlashes.push(fl);
    }

    app.fx.flashes = nextFlashes;
  }


function getFanGustConfig() {
    const cfg = global.CONFIG?.FAN_GUSTS || {};
    return {
      enabled: cfg.enabled !== false,
      unlockLevel: Math.max(1, Math.floor(Number(cfg.unlockLevel || 3))),
      unlockMission: Math.max(0, Math.floor(Number(cfg.unlockMission || 3))),
      firstCooldown: Math.max(0.4, Number(cfg.firstCooldown || 2.2)),
      minCooldown: Math.max(1.6, Number(cfg.minCooldown || 4.5)),
      maxCooldown: Math.max(2.2, Number(cfg.maxCooldown || 9.5)),
      duration: Math.max(0.45, Number(cfg.duration || 1.65)),
      radius: Math.max(240, Number(cfg.radius || 540)),
      force: Math.max(120, Number(cfg.force || 520)),
      maxActive: Math.max(1, Math.floor(Number(cfg.maxActive || 2))),
      coneBase: Math.max(24, Number(cfg.coneBase || 58)),
      coneSpread: Math.max(0.18, Number(cfg.coneSpread || 0.48)),
      cornerPadding: Math.max(0, Number(cfg.cornerPadding || 26)),
      swingAmp: Math.max(0, Number(cfg.swingAmp || 0.38)),
      swingSpeedMin: Math.max(0.2, Number(cfg.swingSpeedMin || 2.2)),
      swingSpeedMax: Math.max(0.3, Number(cfg.swingSpeedMax || 3.8)),
      lineCount: Math.max(8, Math.floor(Number(cfg.lineCount || 18))),
      particleCount: Math.max(6, Math.floor(Number(cfg.particleCount || 24))),
      bossForceMul: Math.max(0, Number(cfg.bossForceMul || 0.12)),
      dropForceMul: Math.max(0, Number(cfg.dropForceMul || 1.18)),
      enemyForceMul: Math.max(0, Number(cfg.enemyForceMul || 1.0))
    };
  }


function isFanGustUnlocked(app) {
    const cfg = getFanGustConfig();
    if (!cfg.enabled || !app?.run?.active) return false;
    const runLevel = Math.max(1, Math.floor(Number(app.run.level || 1)));
    const mission = Math.max(0, Math.floor(Number(app.run.campaignLevel || app.campaignLevel || 0)));
    return runLevel >= cfg.unlockLevel || mission >= cfg.unlockMission;
  }


function nextFanCooldown(cfg, state) {
    if (state && !state.hasSpawned && Number.isFinite(Number(cfg.firstCooldown))) {
      return cfg.firstCooldown;
    }
    return cfg.minCooldown + Math.random() * Math.max(0.1, cfg.maxCooldown - cfg.minCooldown);
  }


function ensureFanGustState(app) {
    if (!app.run) return null;
    const cfg = getFanGustConfig();
    app.run.fanGust = app.run.fanGust || {
      unlocked: false,
      activatedSplashShown: false,
      cooldown: cfg.firstCooldown,
      hasSpawned: false,
      lastSide: "right"
    };
    if (!Number.isFinite(app.run.fanGust.cooldown)) {
      app.run.fanGust.cooldown = nextFanCooldown(cfg, app.run.fanGust);
    }
    ensureFx(app);
    app.fx.fanGusts = app.fx.fanGusts || [];
    return app.run.fanGust;
  }


function updateFanGustVector(gust) {
    if (!gust) return gust;
    const sideSign = gust.side === "left" ? 1 : -1;
    const progress = Math.max(0, Math.min(1, Number(gust.age || 0) / Math.max(0.001, Number(gust.duration || 1))));
    const swing = Math.sin((Number(gust.age || 0) * Number(gust.swingSpeed || 2.8)) + Number(gust.phase || 0)) * Number(gust.swingAmp || 0.34);
    const baseAngle = Number(gust.baseAngle || (gust.side === "left" ? Math.PI * 0.31 : Math.PI * 0.69));
    const angle = baseAngle + swing * (0.72 + 0.28 * Math.sin(progress * Math.PI));
    gust.angle = angle;
    gust.dirX = Math.cos(angle);
    gust.dirY = Math.sin(angle);
    gust.normalX = -gust.dirY;
    gust.normalY = gust.dirX;
    gust.edgeSign = sideSign;
    return gust;
  }


function spawnFanGust(app, playRect, forcedSide = null) {
    if (!playRect) return null;
    const cfg = getFanGustConfig();
    ensureFx(app);
    app.fx.fanGusts = app.fx.fanGusts || [];
    if (app.fx.fanGusts.length >= cfg.maxActive) return null;

    const state = app.run?.fanGust || null;
    const side = forcedSide || (state?.lastSide === "left" ? "right" : Math.random() < 0.5 ? "left" : "right");
    const fromLeft = side === "left";
    if (state) {
      state.lastSide = side;
      state.hasSpawned = true;
    }

    const pad = cfg.cornerPadding;
    const gust = {
      id: `fan-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      side,
      x: fromLeft ? playRect.x + pad : playRect.x + playRect.w - pad,
      y: playRect.y + Math.max(14, pad * 0.72),
      dirX: fromLeft ? 0.48 : -0.48,
      dirY: 0.96,
      normalX: 0,
      normalY: 0,
      age: 0,
      duration: cfg.duration,
      radius: cfg.radius,
      force: cfg.force,
      coneBase: cfg.coneBase,
      coneSpread: cfg.coneSpread,
      swingAmp: cfg.swingAmp,
      swingSpeed: cfg.swingSpeedMin + Math.random() * Math.max(0.1, cfg.swingSpeedMax - cfg.swingSpeedMin),
      baseAngle: fromLeft ? Math.PI * (0.27 + Math.random() * 0.08) : Math.PI * (0.65 + Math.random() * 0.08),
      lineCount: cfg.lineCount,
      bossForceMul: cfg.bossForceMul,
      dropForceMul: cfg.dropForceMul,
      enemyForceMul: cfg.enemyForceMul,
      phase: Math.random() * Math.PI * 2
    };
    gust.nextTrailAt = 0;
    updateFanGustVector(gust);
    app.fx.fanGusts.push(gust);

    // 1.3.84: the old generic wind VFX layer is intentionally disabled here.
    // Fan gusts now render as canvas-based bezier aura trails instead of the
    // former shader/plate overlay, which looked too synthetic for this effect.
    spawnShockwave(app, gust.x, gust.y, "#9feaff", 96, 2.7);
    spawnParticles(app, gust.x, gust.y + 18, "#9feaff", cfg.particleCount, 1.18);
    spawnFlash(app, "rgba(155,234,255,0.11)", 0.16, 0.10, "screen");
    addScreenShake(app, 3.2);
    return gust;
  }


function applyFanGustToEntity(app, entity, gust, dt, playRect) {
    if (!entity || !gust || !playRect) return;
    updateFanGustVector(gust);

    const ex = Number(entity.x || 0);
    const ey = Number(entity.y || 0);
    const dx = ex - gust.x;
    const dy = ey - gust.y;
    const along = dx * gust.dirX + dy * gust.dirY;
    if (along < -34 || along > gust.radius) return;

    const cross = dx * gust.normalX + dy * gust.normalY;
    const cone = Number(gust.coneBase || 58) + Math.max(0, along) * Number(gust.coneSpread || 0.48);
    if (Math.abs(cross) > cone) return;

    const distFade = Math.max(0, 1 - Math.max(0, along) / Math.max(1, gust.radius));
    const coneFade = Math.max(0, 1 - Math.abs(cross) / Math.max(1, cone));
    const life = Math.sin(Math.min(1, gust.age / Math.max(0.001, gust.duration)) * Math.PI);
    const oscillation = Math.abs(Math.sin((Number(gust.age || 0) * Number(gust.swingSpeed || 2.8)) + Number(gust.phase || 0)));
    const forceMul = entity.isBoss ? Number(gust.bossForceMul || 0.12) : (entity.type ? Number(gust.dropForceMul || 1.18) : Number(gust.enemyForceMul || 1));
    const massMul = entity.behavior === "heavyFall" || entity.behavior === "heavyClusterFall" ? 0.58 : 1;
    const strength = gust.force * distFade * coneFade * Math.max(0.16, life) * forceMul * massMul;
    if (!(strength > 0)) return;

    entity.vx = Number(entity.vx || 0) + gust.dirX * strength * dt * (0.96 + oscillation * 0.38) + gust.normalX * cross * -0.18 * dt;
    entity.vy = Number(entity.vy || 0) + gust.dirY * strength * dt * (entity.type ? 0.46 : 0.32);
    entity.x = Utils.clamp(
      ex + gust.dirX * strength * dt * 0.075,
      playRect.x - Math.max(40, Number(entity.size || 32)),
      playRect.x + playRect.w + Math.max(40, Number(entity.size || 32))
    );
    entity.windShear = Math.max(Number(entity.windShear || 0), Math.min(1.4, strength / Math.max(1, gust.force)));
    entity.windSide = gust.side;
    entity.windSpin = Number(entity.windSpin || 0) + (gust.side === "left" ? 1 : -1) * strength * dt * 0.055;


    const budLike = /bud/i.test(String(entity.type || ""));
    const oscillatingBudBlow = budLike && oscillation > 0.78 && strength > gust.force * 0.26 && distFade > 0.18 && coneFade > 0.34;

    if (entity.type && (strength > gust.force * 0.44 || oscillatingBudBlow)) {
      if (oscillatingBudBlow) {
        entity.vx = Number(entity.vx || 0) + gust.dirX * gust.force * dt * 2.6;
        entity.vy = Number(entity.vy || 0) - Math.abs(gust.force) * dt * 0.18;
        entity.windShear = Math.max(Number(entity.windShear || 0), 1.55);
      }
      const margin = Math.max(24, Number(entity.size || 32) * 0.55);
      const blownSide = entity.x < playRect.x - margin || entity.x > playRect.x + playRect.w + margin;
      const blownUp = entity.y < playRect.y - margin;
      if (blownSide || blownUp) {
        entity.fanGustBlownAway = true;
        entity.collected = true;
        entity._fanDeflectSplashShown = true;
        triggerSplashEvent(app, "dropDeflect", {
          text: "FAN SAID: BYE!",
          x: Math.max(0.16, Math.min(0.84, (Number(entity.x || 0) - playRect.x) / Math.max(1, playRect.w))),
          y: 0.28,
          size: 34,
          duration: 1050,
          glow: "#9FEAFF",
          color: "#ffffff",
          accentA: "#9FEAFF",
          accentB: "#FF4FD8",
          shake: 1.3,
          priority: 6
        });
        spawnParticles(app, entity.x, entity.y, "#9FEAFF", 9, 0.75);
        return;
      }
    }
    if (entity.type && !entity._fanDeflectSplashShown && strength > gust.force * 0.34) {
      entity._fanDeflectSplashShown = true;
      triggerSplashEvent(app, "dropDeflect", {
        text: undefined,
        x: Math.max(0.18, Math.min(0.82, (Number(entity.x || 0) - playRect.x) / Math.max(1, playRect.w))),
        y: 0.30,
        size: 30,
        duration: 980,
        glow: "#FF4FD8",
        color: "#ffffff",
        accentA: "#FF4FD8",
        accentB: "#00E5FF",
        shake: 0.9
      });
    }
  }


function updateFanGusts(app, dt, playRect) {
    if (!app?.run || !playRect) return;
    const cfg = getFanGustConfig();
    if (!cfg.enabled) return;

    const state = ensureFanGustState(app);
    const unlocked = isFanGustUnlocked(app);
    state.unlocked = unlocked;

    if (unlocked && !state.activatedSplashShown) {
      state.activatedSplashShown = true;
      triggerSplashEvent(app, "fans", {
        text: "! OSCILLATING FANS !",
        x: 0.5,
        y: 0.38,
        size: 44,
        duration: 2450,
        glow: "#9feaff",
        color: "#ffffff",
        shake: 9,
        priority: 9
      });
      spawnFlash(app, "rgba(155,234,255,0.16)", 0.18, 0.20, "screen");
      state.cooldown = Math.min(Number(state.cooldown || cfg.firstCooldown), cfg.firstCooldown);
    }

    app.fx.fanGusts = app.fx.fanGusts || [];

    if (unlocked) {
      state.cooldown -= dt;
      if (state.cooldown <= 0) {
        spawnFanGust(app, playRect);
        state.cooldown = nextFanCooldown(cfg, state);
      }
    }

    const next = [];
    for (const gust of app.fx.fanGusts) {
      gust.age += dt;
      updateFanGustVector(gust);
      if (gust.age < gust.duration) {
        if (!Number.isFinite(gust.nextTrailAt) || gust.age >= gust.nextTrailAt) {
          // 1.3.84: keep a cadence marker for the bezier-trail animation only.
          gust.nextTrailAt = gust.age + 0.18;
        }
        for (const drop of app.combat?.drops || []) applyFanGustToEntity(app, drop, gust, dt, playRect);
        for (const enemy of app.combat?.enemies || []) applyFanGustToEntity(app, enemy, gust, dt, playRect);
        next.push(gust);
      }
    }
    app.fx.fanGusts = next;
  }


  global.BCBSDCFxSystem = Object.freeze({
    defaultFxState,
    getFxBudget,
    ensureFx,
    clearFx,
    spawnImpact,
    spawnHitShader,
    spawnImpactVfxBundle,
    spawnParticles,
    spawnShockwave,
    spawnFloatText,
    ensureContentFx,
    pickSplashText,
    pickSkillCheckText,
    resolveSplashFont,
    resolveSplashStyle,
    resolveSplashPalette,
    triggerSplashEvent,
    triggerSkillCheck,
    updateContentFx,
    spawnFlash,
    addScreenShake,
    spawnPodBrakeTrail,
    updateImpacts,
    updateParticles,
    updateFx,
    getFanGustConfig,
    isFanGustUnlocked,
    ensureFanGustState,
    spawnFanGust,
    updateFanGustVector,
    applyFanGustToEntity,
    updateFanGusts
  });
})(window);
