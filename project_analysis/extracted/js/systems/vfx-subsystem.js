// systems/vfx-subsystem.js
// Zentrales VFX-Subsystem mit Presets, Budget, Pooling und Renderer-agnostischer Ausgabe.
(function (global) {
  "use strict";

  const pools = Object.create(null);
  const frameBudget = { frame: 0, particles: 0, smoke: 0, trails: 0, impacts: 0, splashes: 0 };

  const PRESETS = {
    "impact.basic": { channel: "impact", shape: "impact", life: 0.36, radius: 18, color: "rgba(90,230,255,0.9)", layers: 2 },
    "impact.fire": { channel: "impact", shape: "fireImpact", life: 0.44, radius: 24, color: "rgba(255,116,34,0.95)", layers: 3 },
    "impact.energy": { channel: "impact", shape: "energyImpact", life: 0.48, radius: 28, color: "rgba(122,248,255,0.92)", layers: 3 },
    "impact.magic": { channel: "impact", shape: "magicImpact", life: 0.54, radius: 32, color: "rgba(197,134,255,0.94)", layers: 4 },
    "impact.blast": { channel: "impact", shape: "blastImpact", life: 0.52, radius: 38, color: "rgba(255,176,79,0.92)", layers: 4 },

    "trail.projectile": { channel: "trail", shape: "projectileTrail", life: 0.26, radius: 16, color: "rgba(120,240,255,0.72)", stretch: 2.8 },
    "trail.energy": { channel: "trail", shape: "energyTrail", life: 0.30, radius: 19, color: "rgba(122,248,255,0.72)", stretch: 3.3 },
    "trail.fire": { channel: "trail", shape: "fireTrail", life: 0.36, radius: 22, color: "rgba(255,95,27,0.80)", stretch: 3.6 },
    "trail.smoke": { channel: "smoke", shape: "smoke", life: 0.72, radius: 20, color: "rgba(118,112,104,0.42)", stretch: 1.2 },
    "trail.vortex": { channel: "trail", shape: "vortexTrail", life: 0.36, radius: 22, color: "rgba(197,134,255,0.80)", stretch: 2.8 },
    "trail.brake": { channel: "trail", shape: "brakeTrail", life: 0.44, radius: 24, color: "rgba(118,230,255,0.68)", stretch: 3.2 },

    "fire.flamethrower": { channel: "trail", shape: "flame", life: 0.34, radius: 38, color: "rgba(255,104,25,0.90)", stretch: 4.4, layers: 7 },
    "smoke.puff": { channel: "smoke", shape: "smoke", life: 0.78, radius: 18, color: "rgba(118,112,104,0.42)", layers: 3 },
    "aura.energy": { channel: "particle", shape: "aura", life: 0.58, radius: 34, color: "rgba(120,240,255,0.55)", layers: 3 },
    "field.magic": { channel: "particle", shape: "magicField", life: 0.72, radius: 42, color: "rgba(197,134,255,0.56)", layers: 4 },
    "wind.cornerGust": { channel: "trail", shape: "windGust", life: 0.68, radius: 58, color: "rgba(180,245,255,0.58)", layers: 5 },
    "wind.cornerField": { channel: "trail", shape: "windField", life: 0.86, radius: 92, color: "rgba(176,246,255,0.46)", layers: 7, stretch: 2.6 },
    "shockwave.ring": { channel: "particle", shape: "shockwave", life: 0.46, radius: 42, color: "rgba(255,255,255,0.62)", layers: 3 },
    "spark.burst": { channel: "particle", shape: "sparkBurst", life: 0.34, radius: 22, color: "rgba(255,236,142,0.92)", layers: 8 },
    "ember.field": { channel: "particle", shape: "emberField", life: 0.52, radius: 24, color: "rgba(255,116,34,0.82)", layers: 7 },
    "arc.electric": { channel: "particle", shape: "electricArc", life: 0.32, radius: 34, color: "rgba(125,248,255,0.86)", layers: 5 },
    "heat.haze": { channel: "particle", shape: "heatHaze", life: 0.42, radius: 34, color: "rgba(255,170,74,0.32)", layers: 3 },
    "smoke.ring": { channel: "smoke", shape: "smokeRing", life: 0.88, radius: 28, color: "rgba(124,118,112,0.36)", layers: 3 },
    "bubble.videoRim": { channel: "particle", shape: "videoBubbleRim", life: 0.76, radius: 54, color: "rgba(134,255,210,0.46)", layers: 3 },
    "bubble.videoDeluxe": { channel: "particle", shape: "videoBubbleDeluxe", life: 1.08, radius: 74, color: "rgba(134,255,210,0.50)", layers: 5 },
    "distort.heat": { channel: "particle", shape: "heatDistortion", life: 0.52, radius: 48, color: "rgba(255,166,76,0.30)", layers: 5, stretch: 1.9 },
    "distort.shockwave": { channel: "particle", shape: "shockwaveDistort", life: 0.58, radius: 72, color: "rgba(255,255,255,0.56)", layers: 4 },
    "arc.chain": { channel: "particle", shape: "arcChain", life: 0.28, radius: 62, color: "rgba(125,248,255,0.88)", layers: 6 },
    "warp.portal": { channel: "particle", shape: "portalWarp", life: 0.82, radius: 72, color: "rgba(190,116,255,0.58)", layers: 6 },
    "screen.glitch": { channel: "particle", shape: "screenGlitch", life: 0.34, radius: 1, color: "rgba(255,96,255,0.42)", layers: 8 },
    "screen.bgPulse": { channel: "particle", shape: "backgroundPulse", life: 0.48, radius: 1, color: "rgba(125,248,255,0.20)", layers: 3 },
    "screen.danger": { channel: "particle", shape: "dangerOverlay", life: 0.42, radius: 1, color: "rgba(255,55,64,0.34)", layers: 3 },
    "weather.atmosphere": { channel: "trail", shape: "weatherAtmosphere", life: 1.25, radius: 1, color: "rgba(182,248,255,0.24)", layers: 8 },
    "pod.comboAura": { channel: "particle", shape: "comboAura", life: 0.48, radius: 36, color: "rgba(255,98,217,0.24)", layers: 3 },
    "shield.bubbleAura": { channel: "particle", shape: "shieldAura", life: 0.82, radius: 86, color: "rgba(132,244,255,0.68)", layers: 7 },
    "drone.personality": { channel: "particle", shape: "dronePersonality", life: 0.62, radius: 26, color: "rgba(79,182,255,0.66)", layers: 4 },
    "drop.collectionBurst": { channel: "particle", shape: "collectionBurst", life: 0.48, radius: 26, color: "rgba(255,236,142,0.88)", layers: 7 },
    "shader.shieldBubble": { channel: "particle", shape: "shaderShieldBubble", life: 0.84, radius: 88, color: "rgba(116,236,255,0.58)", layers: 1 },
    "shader.heatField": { channel: "particle", shape: "shaderHeatField", life: 0.55, radius: 58, color: "rgba(255,170,74,0.32)", layers: 1 },
    "shader.shockwaveRipple": { channel: "particle", shape: "shaderShockwaveRipple", life: 0.62, radius: 88, color: "rgba(255,255,255,0.55)", layers: 1 },
    "shader.portalWarp": { channel: "particle", shape: "shaderPortalWarp", life: 0.88, radius: 90, color: "rgba(190,116,255,0.58)", layers: 1 },
    "shader.electricChains": { channel: "particle", shape: "shaderElectricChains", life: 0.32, radius: 72, color: "rgba(125,248,255,0.86)", layers: 1 },
    "shader.windField": { channel: "trail", shape: "shaderWindField", life: 1.08, radius: 156, color: "rgba(176,246,255,0.50)", layers: 1, stretch: 4.8 },
    "shader.windTrail": { channel: "trail", shape: "shaderWindTrail", life: 1.18, radius: 170, color: "rgba(190,250,255,0.56)", layers: 1, stretch: 5.6 },
    "shader.videoBubble": { channel: "particle", shape: "shaderVideoBubble", life: 1.02, radius: 90, color: "rgba(134,255,210,0.46)", layers: 1 },
    "shader.auraRing": { channel: "particle", shape: "shaderAuraRing", life: 0.72, radius: 64, color: "rgba(255,98,217,0.48)", layers: 1 },
    "shader.flamethrowerColumn": { channel: "trail", shape: "shaderFlamethrowerColumn", life: 0.12, radius: 38, color: "rgba(255,104,25,0.82)", layers: 1, stretch: 5.8 },
    "shader.vacMagSuction": { channel: "particle", shape: "vacMagSuction", life: 1.05, radius: 156, color: "rgba(96,238,255,0.92)", layers: 1, stretch: 1.0 },
    "splash.rare": { channel: "splash", shape: "splash", life: 0.82, radius: 28, color: "rgba(255,231,92,0.93)", layers: 2 }
  };

  function pool(type) {
    return pools[type] || (pools[type] = []);
  }

  function acquire(type) {
    const p = pool(type);
    for (let i = 0; i < p.length; i += 1) {
      if (!p[i].active) return p[i];
    }
    const item = { active: false, type };
    p.push(item);
    return item;
  }

  function budget(app) {
    return app?.vfxBudget || {
      maxParticles: 180,
      maxSmoke: 32,
      maxTrails: 80,
      maxImpactsPerFrame: 4,
      maxSplashTexts: 3,
      allowGlow: true,
      allowShadowBlur: true,
      fullscreenFx: "limited",
      pixiVfx: false
    };
  }

  function beginFrame(app) {
    const frame = app?.frameId || 0;
    if (frameBudget.frame !== frame) {
      frameBudget.frame = frame;
      frameBudget.particles = 0;
      frameBudget.smoke = 0;
      frameBudget.trails = 0;
      frameBudget.impacts = 0;
      frameBudget.splashes = 0;
    }
  }

  function canSpawn(app, channel) {
    const b = budget(app);
    if (channel === "impact") return frameBudget.impacts++ < b.maxImpactsPerFrame;
    if (channel === "splash") return frameBudget.splashes++ < b.maxSplashTexts;
    if (channel === "smoke") return frameBudget.smoke++ < b.maxSmoke;
    if (channel === "trail") return frameBudget.trails++ < b.maxTrails;
    return frameBudget.particles++ < b.maxParticles;
  }

  function inferChannel(type, spec) {
    if (spec.channel) return spec.channel;
    if (type.indexOf("smoke") >= 0) return "smoke";
    if (type.indexOf("impact") >= 0) return "impact";
    if (type.indexOf("trail") >= 0 || type.indexOf("wind") >= 0 || type.indexOf("fire") >= 0) return "trail";
    if (type.indexOf("splash") >= 0) return "splash";
    return "particle";
  }

  function spawn(app, preset, x, y, options = {}) {
    if (!app) return null;
    beginFrame(app);
    const type = String(preset || "particle");
    const base = PRESETS[type] || {};
    const spec = Object.assign({}, base, options || {});
    const channel = inferChannel(type, spec);
    const b = budget(app);
    if (/^shader\./.test(type) && (b.gpuShaders === false || b.shaderFx === false || Number(b.maxGpuShaders || 0) <= 0)) return null;
    if (!canSpawn(app, channel)) return null;

    const fx = acquire(type);
    const life = Math.max(0.05, Number(spec.life || 0.45));
    Object.assign(fx, {
      active: true,
      preset: type,
      shape: spec.shape || base.shape || type,
      x: Number(x) || 0,
      y: Number(y) || 0,
      vx: Number(spec.vx) || 0,
      vy: Number(spec.vy) || 0,
      ax: Number(spec.ax) || 0,
      ay: Number(spec.ay) || 0,
      life,
      maxLife: life,
      radius: Math.max(1, Number(spec.radius || 12)),
      color: spec.color || "rgba(120,240,255,0.85)",
      alpha: Number(spec.alpha ?? 1),
      rot: Number(spec.rot ?? Math.random() * Math.PI * 2),
      spin: Number(spec.spin || 0),
      power: Number(spec.power || spec.strength || 1),
      stretch: Number(spec.stretch || 1),
      layers: Math.max(1, Math.floor(Number(spec.layers || 1))),
      seed: Number(spec.seed ?? Math.random() * 9999),
      text: spec.text || "",
      channel
    });

    app.vfx = app.vfx || { transient: [] };
    app.vfx.transient = app.vfx.transient || [];
    app.vfx.transient.push(fx);
    const maxTransient = Math.max(16, Number(b.maxVfxTransient || b.maxParticles || 180));
    while (app.vfx.transient.length > maxTransient) {
      const old = app.vfx.transient.shift();
      if (old) old.active = false;
    }
    return fx;
  }

  function update(app, dt) {
    updateAmbient(app, dt);
    const list = app?.vfx?.transient;
    if (!Array.isArray(list) || !list.length) return;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const fx = list[i];
      fx.vx += (fx.ax || 0) * dt;
      fx.vy += (fx.ay || 0) * dt;
      fx.life -= dt;
      fx.x += fx.vx * dt;
      fx.y += fx.vy * dt;
      fx.rot += fx.spin * dt;
      if (fx.life <= 0) {
        fx.active = false;
        list.splice(i, 1);
      }
    }
  }

  function emit(app, name, payload = {}) {
    if (!app) return null;
    const x = Number(payload.x ?? payload.pos?.x ?? 0);
    const y = Number(payload.y ?? payload.pos?.y ?? 0);
    const power = Math.max(0.25, Math.min(3.5, Number(payload.power || payload.strength || 1)));
    const preset = PRESETS[name] ? name : String(name || "impact.basic");
    return spawn(app, preset, x, y, Object.assign({}, payload, {
      radius: Number(payload.radius || PRESETS[preset]?.radius || 16) * power,
      power
    }));
  }

  function emitImpact(app, x, y, kind = "basic", color, strength = 1) {
    const key = String(kind || "basic").toLowerCase();
    const power = Math.max(0.3, Math.min(3.5, Number(strength || 1)));
    let preset = "impact.basic";
    if (/flame|fire/.test(key)) preset = "impact.fire";
    else if (/rocket|cluster|cruise|blast/.test(key)) preset = "impact.blast";
    else if (/plasma|tesla|graviton|energy|atomizer|nanite/.test(key)) preset = "impact.energy";
    else if (/singularity|implosion|reality|magic|vortex/.test(key)) preset = "impact.magic";

    const main = emit(app, preset, { x, y, color, strength: power });
    if (!app) return main;

    // Kleine Sekundär-FX machen Impacts sichtbarer, bleiben aber im zentralen Budget.
    if (/flame|fire/.test(key)) {
      spawn(app, "ember.field", x, y, { color: color || "rgba(255,116,34,0.82)", strength: power, radius: 18 * power });
      if (power >= 0.65) spawn(app, "heat.haze", x, y, { strength: power, radius: 24 * power });
      if (power >= 0.8) spawn(app, "shader.heatField", x, y, { strength: power, radius: 46 * power, color: color || "rgba(255,166,76,0.30)" });
    } else if (/rocket|cluster|cruise|blast/.test(key)) {
      spawn(app, "shockwave.ring", x, y, { color: color || "rgba(255,214,124,0.62)", strength: power, radius: 34 * power });
      spawn(app, "shader.shockwaveRipple", x, y, { color: color || "rgba(255,214,124,0.50)", strength: power, radius: 72 * power });
      spawn(app, "smoke.ring", x, y, { strength: power, radius: 25 * power });
      spawn(app, "spark.burst", x, y, { color: color || "rgba(255,236,142,0.92)", strength: power, radius: 20 * power });
    } else if (/tesla|plasma|laser|graviton|energy|atomizer|nanite/.test(key)) {
      spawn(app, "arc.electric", x, y, { color: color || "rgba(125,248,255,0.86)", strength: power, radius: 28 * power });
      spawn(app, "shader.electricChains", x, y, { color: color || "rgba(125,248,255,0.74)", strength: power, radius: 56 * power });
      spawn(app, "spark.burst", x, y, { color: color || "rgba(122,248,255,0.82)", strength: power, radius: 18 * power });
    } else if (/singularity|implosion|reality|magic|vortex/.test(key)) {
      emitAura(app, x, y, "magic", color || "rgba(197,134,255,0.56)", power);
      spawn(app, "shockwave.ring", x, y, { color: color || "rgba(197,134,255,0.52)", strength: power, radius: 38 * power, spin: 2.5 });
      spawn(app, "shader.portalWarp", x, y, { color: color || "rgba(197,134,255,0.48)", strength: power, radius: 72 * power, spin: 2.8 });
    } else if (power >= 0.9) {
      spawn(app, "spark.burst", x, y, { color: color || "rgba(255,255,255,0.8)", strength: power, radius: 16 * power });
    }
    return main;
  }

  function emitProjectileTrail(app, projectile, fallbackKind = "projectile") {
    if (!app || !projectile) return null;
    const kind = String(projectile.kind || fallbackKind || "projectile").toLowerCase();
    // 1.9.8:5: Flame weapons emit per-projectile trails; no fixed column shortcut.
    let preset = "trail.projectile";
    if (/flame|fire|flamethrower/.test(kind)) preset = kind === "flamethrower" ? "fire.flamethrower" : "trail.fire";
    else if (/rocket|cruise/.test(kind)) preset = "trail.smoke";
    else if (/plasma|tesla|graviton|laser|atomizer|nanite/.test(kind)) preset = "trail.energy";
    else if (/singularity|implosion|reality|vortex/.test(kind)) preset = "trail.vortex";
    const vx = Number(projectile.vx || 0);
    const vy = Number(projectile.vy || 0);
    const rot = Math.atan2(vy, vx || 0.0001);
    const backX = Number(projectile.x || 0) - Math.cos(rot) * Math.max(4, Number(projectile.r || 4));
    const backY = Number(projectile.y || 0) - Math.sin(rot) * Math.max(4, Number(projectile.r || 4));
    const trail = spawn(app, preset, backX, backY, {
      color: projectile.trailColor || projectile.color,
      vx: -Math.cos(rot) * 24,
      vy: -Math.sin(rot) * 24,
      rot,
      radius: Math.max(5, Number(projectile.trailWidth || projectile.r || 4) * 6),
      strength: Number(projectile.impactStrength || 0.75),
      life: preset === "fire.flamethrower" ? 0.30 : undefined
    });
    if (/flame|fire|flamethrower/.test(kind) && Math.random() < 0.55) {
      spawn(app, "ember.field", backX, backY, { rot, radius: Math.max(10, Number(projectile.r || 4) * 4), life: 0.30, color: projectile.trailColor || projectile.color || "rgba(255,116,34,0.76)" });
      if (kind === "flamethrower" && Math.random() < 0.70) {
        spawn(app, "heat.haze", backX, backY, { rot, radius: Math.max(26, Number(projectile.r || 4) * 7), life: 0.42, stretch: 2.4 });
        spawn(app, "distort.heat", backX, backY, { rot, radius: Math.max(30, Number(projectile.r || 4) * 8), life: 0.46, stretch: 2.8 });
        spawn(app, "shader.heatField", backX, backY, { rot, radius: Math.max(38, Number(projectile.r || 4) * 9), life: 0.38, stretch: 2.4, color: projectile.trailColor || projectile.color || "rgba(255,166,76,0.28)" });
      }
    } else if (/tesla|plasma|laser|graviton/.test(kind) && Math.random() < 0.50) {
      spawn(app, "arc.electric", backX, backY, { rot, radius: Math.max(15, Number(projectile.r || 4) * 5), life: 0.24, color: projectile.trailColor || projectile.color });
      if (/tesla|plasma/.test(kind)) {
        spawn(app, "arc.chain", backX, backY, { rot, radius: Math.max(30, Number(projectile.r || 4) * 8), life: 0.22, color: projectile.trailColor || projectile.color });
        spawn(app, "shader.electricChains", backX, backY, { rot, radius: Math.max(36, Number(projectile.r || 4) * 8), life: 0.20, color: projectile.trailColor || projectile.color });
      }
    } else if (/singularity|implosion|reality|vortex/.test(kind) && Math.random() < 0.45) {
      spawn(app, "warp.portal", backX, backY, { rot, radius: Math.max(28, Number(projectile.r || 4) * 8), life: 0.50, color: projectile.trailColor || projectile.color });
      spawn(app, "shader.portalWarp", backX, backY, { rot, radius: Math.max(38, Number(projectile.r || 4) * 9), life: 0.54, color: projectile.trailColor || projectile.color });
      if (/reality/.test(kind)) spawn(app, "screen.glitch", backX, backY, { strength: 0.55, life: 0.18 });
    }
    return trail;
  }


  function emitFlamethrowerColumn(app, origin, target, options = {}) {
    if (!app || !origin || !target) return null;
    const ox = Number(origin.x || 0);
    const oy = Number(origin.y || 0);
    const tx = Number(target.x || ox);
    const ty = Number(target.y || oy - 120);
    const dx = tx - ox;
    const dy = ty - oy;
    const len = Math.max(24, Math.hypot(dx, dy));
    const midX = ox + dx * 0.5;
    const midY = oy + dy * 0.5;
    const rot = Math.atan2(dy, dx);
    return spawn(app, "shader.flamethrowerColumn", midX, midY, {
      color: options.color || "rgba(255,104,25,0.82)",
      radius: Math.max(18, Number(options.width || 26)),
      stretch: Math.max(2.5, len / Math.max(18, Number(options.width || 26))),
      life: Math.max(0.08, Number(options.life || 0.12)),
      rot,
      strength: Math.max(0.45, Math.min(2.4, Number(options.power || 1))),
      seed: Number(options.seed ?? Math.random() * 9999),
      alpha: Number(options.alpha ?? 1)
    });
  }

  function emitAura(app, x, y, kind = "energy", color, strength = 1) {
    const key = String(kind || "energy").toLowerCase();
    const preset = /magic|vortex|singularity|implosion|reality/.test(key) ? "field.magic" : "aura.energy";
    const aura = emit(app, preset, { x, y, color, strength, spin: /magic|vortex/.test(key) ? 2.2 : 1.25 });
    if (/magic|vortex|singularity|implosion|reality/.test(key)) spawn(app, "shader.portalWarp", x, y, { color, strength, radius: 56 * Math.max(0.7, strength || 1), life: 0.60 });
    else spawn(app, "shader.auraRing", x, y, { color, strength, radius: 48 * Math.max(0.7, strength || 1), life: 0.48 });
    return aura;
  }

  function emitWindGust(app, x, y, options = {}) {
    const gust = spawn(app, "wind.cornerGust", x, y, Object.assign({
      radius: Math.max(70, Math.min(260, Number(options.radius || 120))),
      life: 0.72,
      color: "rgba(186,246,255,0.62)",
      stretch: 2.4,
      layers: 6
    }, options));
    spawn(app, "wind.cornerField", x, y, Object.assign({
      radius: Math.max(130, Math.min(420, Number(options.radius || 160) * 1.45)),
      life: 1.02,
      color: "rgba(176,246,255,0.44)",
      stretch: 4.0,
      layers: 9
    }, options));
    spawn(app, "shader.windTrail", x, y, Object.assign({
      radius: Math.max(170, Math.min(560, Number(options.radius || 180) * 1.85)),
      life: 1.15,
      color: "rgba(190,250,255,0.50)",
      stretch: 5.8,
      strength: Math.max(0.7, Number(options.strength || 1.0)),
      rot: Number(options.rot || 0)
    }, options));
    return gust;
  }

  function emitBrakeTrail(app, x, y, options = {}) {
    return spawn(app, "trail.brake", x, y, Object.assign({
      radius: 22,
      life: 0.42,
      color: "rgba(118,230,255,0.68)",
      stretch: 3.1
    }, options));
  }


  function emitShockwave(app, x, y, options = {}) {
    const power = Math.max(0.35, Math.min(3.5, Number(options.strength || options.power || 1)));
    spawn(app, "shockwave.ring", x, y, Object.assign({ radius: 54 * power, life: 0.48 + power * 0.04, color: "rgba(255,255,255,0.58)", strength: power }, options));
    return spawn(app, "distort.shockwave", x, y, Object.assign({ radius: 74 * power, life: 0.52 + power * 0.05, color: "rgba(255,255,255,0.38)", strength: power }, options));
  }

  function emitRealityEvent(app, x, y, strength = 1) {
    const power = Math.max(0.45, Math.min(3.2, Number(strength || 1)));
    spawn(app, "warp.portal", x, y, { radius: 78 * power, life: 0.86, color: "rgba(197,134,255,0.64)", strength: power, spin: 3.6 });
    spawn(app, "screen.glitch", x, y, { strength: power, life: 0.32, color: "rgba(255,86,255,0.42)" });
    emitShockwave(app, x, y, { strength: power, radius: 88 * power, color: "rgba(255,122,255,0.38)" });
    emitBackgroundPulse(app, "reality", power);
  }

  function purgeVacMagTransient(app) {
    const list = app?.vfx?.transient;
    if (!Array.isArray(list) || !list.length) return;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const fx = list[i];
      if (/vacMagSuction|shader\.vacMagSuction|shaderVacMag/i.test(String(fx?.shape || fx?.preset || fx?.type || ""))) {
        fx.active = false;
        list.splice(i, 1);
      }
    }
  }

  function emitVacMagWarp(app, x, y, strength = 1) {
    // 1.3.84: VAC-MAG bleibt reiner Wasserstrudel/Flow-Field, aber ohne transienten shader/pixi warp.
    // Root cause for the remaining echo/glitch was the second source of truth:
    // drawVacMagVortex() rendered the live whirlpool while this subsystem spawned
    // a separate vacMagSuction sprite/shader every few frames. Keep the public
    // hook for callers, but make it a cleanup-only no-op.
    purgeVacMagTransient(app);
    if (app?.vfx) app.vfx.nextVacWarpAt = Infinity;
    return null;
  }

  function emitBackgroundPulse(app, kind = "energy", strength = 1) {
    const color = /reality|magic|singularity|implosion/.test(String(kind)) ? "rgba(255,96,255,0.24)" : (/fire|rocket|blast/.test(String(kind)) ? "rgba(255,132,54,0.20)" : "rgba(125,248,255,0.18)");
    return spawn(app, "screen.bgPulse", 0, 0, { color, strength, radius: 1, life: 0.42 + Math.min(0.3, strength * 0.1), channel: "particle" });
  }

  function emitPodComboAura(app, x, y, combo = 1) {
    // Combo-Pod-Aura ist bewusst deaktiviert: keine blinkenden Pod-Overlays,
    // keine periodischen Echo-Spawns und keine mobile Overdraw-Spitzen.
    return false;
  }

  function emitShieldBubbleAura(app, x, y, strength = 1) {
    // 1.3.84: shield bubble aura boosted on explicit shield events only.
    // No periodic pod spam: pickup / shield-hit triggers may spawn one controlled Pixi/GPU bubble.
    const power = Math.max(0.45, Math.min(2.4, Number(strength || 1)));
    spawn(app, "shield.bubbleAura", x, y, {
      radius: 74 * power,
      life: 0.62 + Math.min(0.26, power * 0.10),
      color: "rgba(132,244,255,0.64)",
      strength: power,
      layers: 6
    });
    return spawn(app, "shader.shieldBubble", x, y, {
      radius: 86 * power,
      life: 0.56 + Math.min(0.22, power * 0.075),
      color: "rgba(142,246,255,0.58)",
      strength: power * 1.10
    });
  }

  function emitCollectionBurst(app, x, y, kind = "basic", color, strength = 1) {
    const power = Math.max(0.35, Math.min(2.4, Number(strength || 1)));
    const key = String(kind || "basic");
    const tint = color || (/vortex|reality/.test(key) ? "rgba(197,134,255,0.86)" : (/energy/.test(key) ? "rgba(125,248,255,0.86)" : "rgba(255,236,142,0.88)"));
    spawn(app, "drop.collectionBurst", x, y, { color: tint, radius: 22 * power, strength: power, layers: 7 });
    if (/vortex|reality/.test(key)) spawn(app, "warp.portal", x, y, { color: tint, radius: 34 * power, life: 0.46, strength: power });
    else if (/energy/.test(key)) spawn(app, "arc.chain", x, y, { color: tint, radius: 28 * power, life: 0.22, strength: power });
    return true;
  }

  function emitDronePersonality(app, drone, reason = "pulse") {
    if (!drone) return null;
    const kind = String(drone.kind || "atk");
    const colors = { atk: "rgba(79,182,255,0.72)", def: "rgba(98,255,120,0.68)", magnet: "rgba(0,229,255,0.72)", antiPest: "rgba(255,184,79,0.72)" };
    const color = colors[kind] || drone.accent || "rgba(79,182,255,0.72)";
    const fx = spawn(app, "drone.personality", drone.x || 0, drone.y || 0, { color, radius: reason === "down" ? 42 : 26, life: reason === "spawn" ? 0.82 : 0.56, strength: reason === "down" ? 1.7 : 1, text: kind, layers: kind === "def" ? 5 : 4 });
    if (kind === "magnet") spawn(app, "warp.portal", drone.x || 0, drone.y || 0, { color, radius: 32, life: 0.42, strength: 0.8 });
    if (kind === "atk" || kind === "antiPest") spawn(app, "arc.chain", drone.x || 0, drone.y || 0, { color, radius: 34, life: 0.20, strength: 0.75 });
    return fx;
  }

  function emitVideoBubbleDeluxe(app, x, y, strength = 1) {
    spawn(app, "bubble.videoDeluxe", x, y, { strength, radius: 78 * strength, life: 1.05, color: "rgba(134,255,210,0.54)" });
    spawn(app, "shader.videoBubble", x, y, { strength, radius: 92 * strength, life: 1.08, color: "rgba(134,255,210,0.42)" });
    spawn(app, "distort.shockwave", x, y, { strength: strength * 0.8, radius: 84 * strength, life: 0.48, color: "rgba(134,255,210,0.28)" });
    return true;
  }

  function emitDynamicDanger(app, strength = 1) {
    // Dynamic Danger Overlay entfernt: Warnvignette war visuell nervig und
    // verdeckte besonders mobil wichtige Lesbarkeit. Die API bleibt als No-Op
    // erhalten, damit bestehende Calls keine Runtime-Regression erzeugen.
    return null;
  }

  function updateAmbient(app, dt) {
    if (!app || !app.run?.active || app.run.paused || app.run.gameOver) return;
    app.vfx ||= {}; app.vfx.ambientClock = (app.vfx.ambientClock || 0) + dt;
    const now = app.vfx.ambientClock;
    if (!app.vfx.nextWeatherAt || now >= app.vfx.nextWeatherAt) {
      app.vfx.nextWeatherAt = now + (app.device?.isMobile ? 0.95 : 0.55);
      spawn(app, "weather.atmosphere", 0, 0, { life: app.device?.isMobile ? 0.9 : 1.25, strength: app.device?.isMobile ? 0.55 : 1, radius: 1 });
    }
    // 1.3.65: no periodic pod-centered aura/shield shader spam.

    const playBottom = Number(app.playRect?.y || 0) + Number(app.playRect?.h || app.height || global.innerHeight || 600);
    const podX = Number(app.net?.x || 0);
    const podY = Number(app.net?.y || playBottom);
    let danger = 0;
    const drops = app.combat?.drops || [];
    for (let i = 0; i < drops.length; i += 1) {
      const d = drops[i];
      const nearBottom = playBottom - Number(d.y || 0);
      const nearPod = Math.hypot(Number(d.x || 0) - podX, Number(d.y || 0) - podY);
      if (nearBottom < 105 || nearPod < 95) danger = Math.max(danger, nearBottom < 70 ? 1.25 : 0.85);
    }
    const enemies = app.combat?.enemies || [];
    for (let i = 0; i < enemies.length; i += 1) {
      const e = enemies[i];
      const nearPod = Math.hypot(Number(e.x || 0) - podX, Number(e.y || 0) - podY);
      if (nearPod < 125) danger = Math.max(danger, 1.1);
    }
    if (false && danger > 0 && (!app.vfx.nextDangerAt || now >= app.vfx.nextDangerAt)) {
      app.vfx.nextDangerAt = now + 0.44;
      emitDynamicDanger(app, danger);
    }
    const drones = app.combat?.drones || [];
    if (drones.length && (!app.vfx.nextDronePulseAt || now >= app.vfx.nextDronePulseAt)) {
      app.vfx.nextDronePulseAt = now + (app.device?.isMobile ? 1.8 : 1.15);
      const drone = drones[Math.floor(Math.random() * drones.length)];
      emitDronePersonality(app, drone, "pulse");
    }
    if (app.combat?.activeBuffs?.vacMag > 0) {
      // 1.3.84: active VAC-MAG is drawn only by BudGfx.drawVacMagVortex().
      // Do not spawn periodic shader/pixi pulses; those were perceived as echo.
      purgeVacMagTransient(app);
      app.vfx.nextVacWarpAt = Infinity;
    }
  }

  function clear(app) {
    Object.keys(pools).forEach((key) => pools[key].forEach((fx) => { fx.active = false; }));
    if (app?.vfx?.transient) app.vfx.transient.length = 0;
  }

  function bindCanvas(ctx, canvas, profile) {
    return { ctx, canvas, profile };
  }

  function drawOne(ctx, fx, b) {
    const p = Math.max(0, Math.min(1, fx.life / Math.max(0.001, fx.maxLife)));
    const inv = 1 - p;
    ctx.save();
    ctx.globalAlpha = fx.alpha * p;
    ctx.translate(fx.x, fx.y);
    ctx.rotate(fx.rot || 0);
    if (b.allowGlow && b.allowShadowBlur) {
      ctx.shadowColor = fx.color;
      ctx.shadowBlur = fx.channel === "smoke" ? 10 : 18;
    }
    if (fx.shape === "backgroundPulse" || fx.shape === "dangerOverlay" || fx.shape === "screenGlitch" || fx.shape === "weatherAtmosphere") {
      ctx.restore();
      ctx.save();
      const W = ctx.canvas?.width || window.innerWidth || 960;
      const H = ctx.canvas?.height || window.innerHeight || 600;
      ctx.globalAlpha = fx.alpha * p;
      ctx.globalCompositeOperation = fx.shape === "dangerOverlay" ? "source-over" : "lighter";
      if (fx.shape === "weatherAtmosphere") {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 10; i += 1) {
          const y = (fx.seed * 53 + i * 73 + inv * 120) % H;
          const x = (fx.seed * 29 + i * 137 + inv * 240) % W;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 8, x + 110, y + 2); ctx.stroke();
        }
      } else if (fx.shape === "dangerOverlay") {
        ctx.fillStyle = fx.color; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(255,35,56,0.22)"; ctx.fillRect(0, H - 54, W, 54);
      } else if (fx.shape === "screenGlitch") {
        ctx.fillStyle = fx.color; ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 8; i += 1) { ctx.fillStyle = i % 2 ? "rgba(0,245,255,0.18)" : "rgba(255,70,255,0.18)"; ctx.fillRect((i % 2 ? 16 : -16), (fx.seed * 71 + i * 47) % H, W * 0.35, 3 + (i % 3)); }
      } else {
        const grad = ctx.createRadialGradient(W * 0.5, H * 0.52, 1, W * 0.5, H * 0.52, Math.max(W,H) * 0.72);
        grad.addColorStop(0, fx.color); grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      }
    } else if (fx.shape === "windGust") {
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = Math.max(1, 3 * p);
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-fx.radius * 0.35, i * 9);
        ctx.quadraticCurveTo(fx.radius * 0.35, -fx.radius * 0.38 + i * 8, fx.radius * (1.35 + inv), i * 12);
        ctx.stroke();
      }
    } else if (fx.shape === "flame") {
      ctx.fillStyle = fx.color;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-fx.radius * 0.2 + i * fx.radius * 0.18, (i - 1.5) * 4, fx.radius * (0.42 - i * 0.04), fx.radius * (0.18 + inv * 0.22), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fx.shape.indexOf("Impact") >= 0 || fx.shape === "impact") {
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = Math.max(1, 4 * p);
      for (let ring = 0; ring < Math.min(4, fx.layers || 1); ring += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, fx.radius * (0.35 + inv * (1.55 + ring * 0.22)), 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.shape === "smoke") {
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.arc(0, 0, fx.radius * (0.5 + inv * 1.25), 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.shape.indexOf("Trail") >= 0 || fx.preset.indexOf("trail") >= 0) {
      ctx.fillStyle = fx.color;
      ctx.fillRect(-fx.radius * (fx.stretch || 2), -2, fx.radius * (2.1 + inv * 2), 4 + inv * 6);
    } else {
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.arc(0, 0, fx.radius * (0.45 + inv), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCanvasOverlay(app, ctx) {
    const list = app?.vfx?.transient;
    if (!Array.isArray(list) || !list.length) return;
    const b = budget(app);
    ctx.save();
    ctx.globalCompositeOperation = b.allowGlow ? "lighter" : "source-over";
    for (let i = 0; i < list.length; i += 1) drawOne(ctx, list[i], b);
    ctx.restore();
  }

  global.BCBSDCVFX = {
    PRESETS, pools, frameBudget, beginFrame, canSpawn, spawn, emit, emitImpact,
    emitProjectileTrail, emitFlamethrowerColumn, emitAura, emitWindGust, emitBrakeTrail,
    emitShockwave, emitRealityEvent, emitVacMagWarp, emitBackgroundPulse, emitPodComboAura,
    emitCollectionBurst, emitDronePersonality, emitVideoBubbleDeluxe, emitDynamicDanger,
    updateAmbient, update, clear, bindCanvas, drawCanvasOverlay
  };
})(window);
