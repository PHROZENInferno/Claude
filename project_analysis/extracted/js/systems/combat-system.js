// combat module

/**
 * =============================================================================
 * COMBAT MODULE
 * =============================================================================
 * Zuständigkeit:
 * - Waffen-Level-Konfiguration
 * - automatisches Waffenfeuer
 * - Projektile
 * - Projektil/Gegner-Kollision
 * - Splash-Damage
 * - Enemy-Damage/Kill-Credit
 *
 * Wichtig:
 * - Keine Canvas-Zeichnung.
 * - Keine DOM-Zugriffe.
 * - Kein Spawning.
 * - Keine Drop-Pickup-Logik.
 */

(function attachCombat(global) {
  
  /**
   * ---------------------------------------------------------------------------
   * WEAPON_LEVELS
   * ---------------------------------------------------------------------------
   * Weapon-Konfigurationen (BuCA-Referenz) pro Level für Auto-Fire.
   *
   * Einstelloptionen:
   * - interval: Sekunden zwischen Schüssen
   * - damage: Basisschaden pro Projektil
   * - splash: Radius für Flächenschaden
   * - kind: Projektiltyp für Rendering/Verhalten
   * - size: Projektilgröße
   * - speed: Projektilgeschwindigkeit
   * - hardpoints: horizontale Startpunkte relativ zur Pod-Mitte
   */
  const WEAPON_LEVELS = {
    1: { name: "Seed Popper Gun - SPG1", 				ingameName: "Seed Popper Gun", 							codename: "SPG1", interval: 0.34, damage: 1, splash: 0, kind: "bullet", size: 3.0, speed: 640, hardpoints: [0] },
    2: { name: "Resin Tapper Machine Gun - ResT MG",	ingameName: "Resin Tapper Machine Gun", 				codename: "ResT MG", interval: 0.22, damage: 1, splash: 0, kind: "machinegun", size: 2.8, speed: 720, hardpoints: [-8, 8] },
    3: { name: "Sticky Needle Laser", 					ingameName: "Sticky Needle Laser", 						codename: "SNL", interval: 0.20, damage: 2, splash: 0, kind: "laser", size: 3.2, speed: 900, hardpoints: [-6, 6] },
    4: { name: "Nug Cannon", 							ingameName: "Nug Cannon", 								codename: "NUG", interval: 0.44, damage: 3, splash: 53, kind: "rocket", size: 4.8, speed: 520, hardpoints: [-12, 12] },
    5: { name: "Bud Splitter", 							ingameName: "Bud Splitter", 							codename: "BSP", interval: 0.52, damage: 3, splash: 90, kind: "cluster", size: 5.2, speed: 500, hardpoints: [-16, -6, 6, 16] },
    6: { name: "Flame Ball Purger", 					ingameName: "Flame Ball Purger", 					codename: "FPG", interval: 0.165, damage: 1.25, splash: 26, kind: "fire", size: 6.4, speed: 570, hardpoints: [-18, -6, 6, 18], projectileMode: "flameballs", burnImpact: true },
    7: { name: "Plasma Blaster", 						ingameName: "Plasma Blaster", 							codename: "PLB", interval: 0.24, damage: 4, splash: 12, kind: "plasma", size: 4.6, speed: 690, hardpoints: [-14, 0, 14] },
    8: { name: "Pollen Shredder", 						ingameName: "Pollen Shredder", 							codename: "PSH", interval: 0.62, damage: 6, splash: 105, kind: "cruise", size: 6.0, speed: 455, hardpoints: [-18, 18] },
    9: { name: "Spore Breaker", 						ingameName: "Spore Breaker", 							codename: "SPB", interval: 0.58, damage: 5, splash: 118, kind: "implosion", size: 6.2, speed: 480, hardpoints: [-14, 0, 14] },
    10: { name: "Atomizer Trichome Blaster - ATB", 		ingameName: "Atomizer Trichome Blaster", 				codename: "ATB", interval: 0.20, damage: 4.9, splash: 28, kind: "atomizer", size: 5.6, speed: 790, hardpoints: [-16, 0, 16] },
    11: { name: "Singularity Gun - Terpene Cycler", 	ingameName: "Singularity Gun", 							codename: "Terpene Cycler", interval: 0.82, damage: 12, splash: 150, kind: "singularity", size: 8.5, speed: 420, hardpoints: [0] },
    12: { name: "Tezla Arc", 							ingameName: "Tezla Arc", 								codename: "TA", interval: 0.26, damage: 5.5, splash: 42, kind: "tesla", size: 5.0, speed: 820, hardpoints: [-16, 0, 16] },
    13: { name: "Graviton Pulse Cannon - GPC Plasma Pruner", 	ingameName: "Graviton Pulse Cannon", 			codename: "GPC", alias: "Plasma Pruner", interval: 0.50, damage: 8.5, splash: 135, kind: "graviton", size: 7.4, speed: 540, hardpoints: [-10, 10] },
    14: { name: "Beneficial Nanite Swarm Launcher - BeNS", 		ingameName: "Beneficial Nanite Swarm Launcher", codename: "BeNS", interval: 0.68, damage: 7.2, splash: 24, kind: "nanite", size: 10.2, speed: 620, hardpoints: [-14, 0, 14] },
    15: { name: "Reality Eraser", 								ingameName: "Reality Eraser", 					codename: "RE", interval: 0.74, damage: 18, splash: 190, kind: "reality", size: 10.0, speed: 460, hardpoints: [0] }
  };

  let projectileIdCounter = 1;
  const FLAMETHROWER_PROJECTILE_LIFE = 0.88; // 1.3.65: doppelte Reichweite/Lebensdauer beibehalten
  const FLAMETHROWER_SFX_COOLDOWN_MS = 1200;

  function getPodVisualOffsetY() {
    const raw = global.CONFIG?.gameplay?.playerPod?.visualOffsetY;
    return Number.isFinite(Number(raw)) ? Number(raw) : -10;
  }

  const PROJECTILE_PROFILES = {
    // 1.3.84: L1 should fire green glowing elongated short laser bursts.
    bullet:      { color: "#b9ffb8", trailColor: "rgba(96,255,118,0.88)", glow: 16, shape: "beamBurst", trail: "beam", trailWidth: 1.55, impactColor: "#72ff8d", impactStrength: 0.62 },
    machinegun:  { color: "#dffaff", trailColor: "rgba(94,233,255,0.58)", glow: 5,  shape: "needle",    trail: "streak",  trailWidth: 0.8, impactColor: "#7df8ff", impactStrength: 0.42 },
    laser:       { color: "#d9a6ff", trailColor: "rgba(176,38,255,0.86)", glow: 13, shape: "beam",      trail: "beam",    trailWidth: 1.35, impactColor: "#b026ff", impactStrength: 0.72 },
    rocket:      { color: "#ffd86a", trailColor: "rgba(255,122,79,0.80)", glow: 12, shape: "rocket",    trail: "smoke",   trailWidth: 1.6, impactColor: "#ffb84f", impactStrength: 1.05 },
    cluster:     { color: "#ffed9a", trailColor: "rgba(255,215,0,0.72)", glow: 13, shape: "grenade",   trail: "spark",   trailWidth: 1.4, impactColor: "#ffd700", impactStrength: 1.18 },
    fire:        { color: "#fff1a6", trailColor: "rgba(255,78,32,0.76)", glow: 15, shape: "flame",     trail: "flame",   trailWidth: 1.7, impactColor: "#ff6a32", impactStrength: 0.75 },
    flamethrower:{ color: "#fff3ad", trailColor: "rgba(255,86,20,0.82)", glow: 22, shape: "flame",     trail: "flame",   trailWidth: 3.2, impactColor: "#ff7a24", impactStrength: 0.92 },
    plasma:      { color: "#7df8ff", trailColor: "rgba(125,248,255,0.78)", glow: 16, shape: "orb",       trail: "plasma",  trailWidth: 1.5, impactColor: "#7df8ff", impactStrength: 0.86 },
    cruise:      { color: "#eef5ff", trailColor: "rgba(215,221,228,0.78)", glow: 10, shape: "missile",   trail: "smoke",   trailWidth: 1.6, impactColor: "#d7dde4", impactStrength: 1.20 },
    implosion:   { color: "#8f7dff", trailColor: "rgba(143,125,255,0.78)", glow: 17, shape: "vortex",    trail: "vortex",  trailWidth: 1.8, impactColor: "#8f7dff", impactStrength: 1.12 },
    atomizer:    { color: "#c2f5ff", trailColor: "rgba(194,245,255,0.82)", glow: 18, shape: "ion",       trail: "spark",   trailWidth: 1.8, impactColor: "#c2f5ff", impactStrength: 1.24 },
    singularity: { color: "#d4a8ff", trailColor: "rgba(120,62,255,0.86)", glow: 22, shape: "singularity", trail: "vortex", trailWidth: 2.1, impactColor: "#c8a0ff", impactStrength: 1.55 },
    graviton:    { color: "#a0ff80", trailColor: "rgba(160,255,128,0.80)", glow: 18, shape: "graviton",  trail: "wave",    trailWidth: 1.9, impactColor: "#a0ff80", impactStrength: 1.38 },
    nanite:      { color: "#86ffd2", trailColor: "rgba(134,255,210,0.72)", glow: 12, shape: "nanite",    trail: "swarm",   trailWidth: 1.1, impactColor: "#86ffd2", impactStrength: 0.80 },
    reality:     { color: "#ffd6ff", trailColor: "rgba(255,96,255,0.84)", glow: 26, shape: "fracture",  trail: "reality", trailWidth: 2.3, impactColor: "#ffd6ff", impactStrength: 1.85 },
    drone:       { color: "#4fb6ff", trailColor: "rgba(0,229,255,0.70)", glow: 7,  shape: "round",     trail: "line",    trailWidth: 1.0, impactColor: "#00e5ff", impactStrength: 0.52 }
  };

  function getProjectileProfile(kind) {
    return PROJECTILE_PROFILES[kind] || PROJECTILE_PROFILES.bullet;
  }

  function playArcadeSFX(key, volume = 0.75) {
    global.BCBSDCAudio?.playSFX?.(key, { volume });
  }

  function isFireSource(sourceKind) {
    return /flame|fire|flamethrower/i.test(String(sourceKind || ""));
  }

  function spawnBurnToAshImpact(app, enemy, sourceKind = "flamethrower") {
    const ex = Number(enemy?.x || app?.net?.x || 0);
    const ey = Number(enemy?.y || app?.net?.y || 0);
    const size = Math.max(18, Number(enemy?.size || 26));
    global.Systems?.spawnImpact?.(app, ex, ey, "#ff7a24", 1.18, "flamethrower-ash");
    global.Systems?.spawnParticles?.(app, ex, ey, "rgba(255,104,32,0.88)", 11, 0.72);
    global.BCBSDCVFX?.emitImpact?.(app, ex, ey, "fire", "rgba(255,118,34,0.92)", 1.22);
    global.BCBSDCVFX?.spawn?.(app, "smoke.ring", ex, ey, { radius: size * 1.15, life: 0.72, strength: 0.9, color: "rgba(72,66,58,0.46)", channel: "impact" });
    global.BCBSDCVFX?.spawn?.(app, "ember.field", ex, ey, { radius: size * 1.05, life: 0.82, strength: 1.05, color: "rgba(255,135,45,0.88)", channel: "impact" });
    global.BCBSDCVFX?.spawn?.(app, "heat.haze", ex, ey, { radius: size * 1.35, life: 0.46, strength: 0.84, channel: "impact" });
    global.BCBSDCFxSystem?.triggerSplashEvent?.(app, "fire", {
      text: "ASH",
      screenX: ex,
      screenY: ey,
      color: "#ffb86a",
      force: false,
      priority: 2
    });
    if (app?.run) app.run.burnToAshKills = Math.max(0, Math.floor(Number(app.run.burnToAshKills || 0))) + 1;
  }

// Liefert den nächsten Gegner im angegebenen Suchradius.
  function getNearestEnemy(app, x, y, range) {
    const enemies = app.combat.enemies || [];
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

// Erstellt ein Projektil-Objekt mit der standardisierten Struktur.
  function spawnProjectile(app, x, y, vx, vy, kind, damage, size, splash = 0, meta = null) {
    const profile = getProjectileProfile(kind);
    const projectile = (typeof global.BCBSDCProjectiles?.create === "function")
      ? global.BCBSDCProjectiles.create({
          id: `p-${projectileIdCounter++}`,
          kind,
          x,
          y,
          vx,
          vy,
          size,
          damage,
          splash,
          meta,
          profile,
          flamethrowerLife: FLAMETHROWER_PROJECTILE_LIFE
        })
      : {
          id: `p-${projectileIdCounter++}`,
          kind,
          x,
          y,
          px: x,
          py: y,
          ox: x,
          oy: y,
          vx,
          vy,
          size,
          damage,
          life: kind === "flamethrower" ? FLAMETHROWER_PROJECTILE_LIFE : (kind === "singularity" || kind === "reality" ? 1.45 : 1),
          maxLife: kind === "flamethrower" ? FLAMETHROWER_PROJECTILE_LIFE : (kind === "singularity" || kind === "reality" ? 1.45 : 1),
          age: 0,
          color: profile.color,
          trailColor: profile.trailColor,
          glow: profile.glow,
          shape: profile.shape,
          trail: profile.trail,
          trailWidth: profile.trailWidth,
          impactColor: profile.impactColor,
          impactStrength: profile.impactStrength,
          piercing: kind === "laser" || kind === "flamethrower",
          splash,
          distanceTraveled: 0,
          minHitDistance: kind === "flamethrower" ? 2 : 0,
          seed: Math.random() * 9999
        };

    if (!projectile) return null;
    if (meta && typeof meta === "object" && typeof global.BCBSDCProjectiles?.create !== "function") Object.assign(projectile, meta);

    // Pixi-/zentraler VFX-Layer: direkt beim Spawn ein kurzes Muzzle-/Aura-Signal erzeugen.
    if (global.BCBSDCVFX) {
      global.BCBSDCVFX.emitProjectileTrail?.(app, projectile, kind);
      if (/plasma|tesla|graviton|singularity|implosion|reality|atomizer|nanite/i.test(String(kind || ""))) {
        global.BCBSDCVFX.emitAura?.(app, x, y, kind, projectile.impactColor || projectile.color, Math.min(1.4, projectile.impactStrength || 0.85));
      }
    }

    app.combat.projectiles.push(projectile);
    return projectile;
  }

  // Reduziert Gegner-Leben und entfernt besiegte Gegner inkl. Kill-Credit.
  function damageEnemy(app, enemy, amount, sourceKind = "") {
    if (!app?.run || !enemy) return;
    if (enemy.isDying) return;

    enemy.hp = (enemy.hp ?? 1) - Math.max(0, Number(amount) || 0);
    enemy.hurtTimer = Math.max(Number(enemy.hurtTimer || 0), 0.22);

    /**
     * Anti-Cheat / Statistik:
     * Jeder echte Damage-Aufruf auf einen Enemy zählt als Hit.
     */
    app.run.hitsLanded = (app.run.hitsLanded || 0) + 1;

    if (enemy.hp > 0) {
      const ex = enemy.x || app.net.x;
      const ey = enemy.y || app.net.y - 48;
      if (isFireSource(sourceKind)) {
        enemy.burnTimer = Math.max(Number(enemy.burnTimer || 0), 0.85);
        enemy.ashScorch = Math.max(Number(enemy.ashScorch || 0), 0.45);
        global.BCBSDCVFX?.spawn?.(app, "ember.field", ex, ey, { radius: Math.max(18, Number(enemy.size || 24) * 0.72), life: 0.42, strength: 0.66, color: "rgba(255,132,42,0.74)", channel: "impact" });
      }
      global.Systems?.spawnHitShader?.(app, ex, ey, enemy.color || "#FF3B3B", Math.min(1.25, 0.35 + Math.max(0, Number(amount) || 0) * 0.08), isFireSource(sourceKind) ? "fire" : "hit");
      return false;
    }

    if (isFireSource(sourceKind)) {
      enemy.burnTimer = Math.max(Number(enemy.burnTimer || 0), 1.2);
      enemy.ashScorch = 1;
      spawnBurnToAshImpact(app, enemy, sourceKind);
    }

    if (enemy.isBoss) {
      enemy.hp = 0;
      enemy.isDying = true;
      enemy.deadTimer = Math.max(1.4, Number(enemy.deadTimer || 0));
      app.run.bossFightActive = null;
      app.run.lastDefeatedBossKey = enemy.bossKey || enemy.key || "";
      app.run.bossesKilled = Math.max(0, Math.floor(Number(app.run.bossesKilled || 0))) + 1;
      triggerBossDeathCinematic(app, enemy);
    } else {
      enemy.__removed = true;
      const idx = app.combat.enemies.indexOf(enemy);
      if (idx >= 0) app.combat.enemies.splice(idx, 1);
    }

    if (global.Systems?.addKill) {
      global.Systems.addKill(app);
    }

    playArcadeSFX(isFireSource(sourceKind) ? "flame" : "impact2", isFireSource(sourceKind) ? 0.48 : 0.65);
    return true;

    const ex = enemy.x || app.net.x;
    const ey = enemy.y || app.net.y - 48;

    global.Systems?.spawnImpact?.(app, ex, ey, enemy.color || "#FF3B3B", 0.9);
    global.Systems?.spawnParticles?.(app, ex, ey, enemy.color || "#FF3B3B", 12, 1.0);
    global.Systems?.spawnFloatText?.(app, ex, ey - 24, `+${enemy.score || 1}`, "#FFD700", 16);

    if (enemy && global.BudAmbientFX?.storeTeslaChain && Number(app.combat.weaponLevel || 0) === 12) {
      global.BudAmbientFX.storeTeslaChain([
        { x: app.net.x, y: app.net.y - 24 },
        { x: enemy.x, y: enemy.y }
      ]);
    }
  }

  function triggerBossDeathCinematic(app, enemy) {
    if (!app?.run || !app.run.active || typeof document === "undefined" || !enemy?.isBoss) return;
    const bossKey = String(enemy.bossKey || enemy.key || "").trim().toLowerCase();
    if (bossKey !== "bugbuddy") return;
    app.run.bossDeathVideoShown = app.run.bossDeathVideoShown || {};
    if (app.run.bossDeathVideoShown[enemy.bossKey]) return;
    app.run.bossDeathVideoShown[enemy.bossKey] = true;
    app.run.bossDeathCinematicActive = true;
    app.fx = app.fx || {};
    app.fx.cinematicFreezeGameplay = true;
    app.fx.cinematicTimeScale = 0;
    app.fx.blur = Math.max(app.fx.blur || 0, 3.5);
    primeStageTransitionMedia(app);

    const overlay = document.createElement("div");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.pointerEvents = "none";
    overlay.style.zIndex = "95";
    overlay.style.background = "rgba(0,0,0,0)";

    const video = document.createElement("video");
    video.setAttribute("playsinline", "true");
    video.setAttribute("webkit-playsinline", "true");
    video.preload = "auto";
    video.autoplay = true;
    video.muted = true;
    video.defaultMuted = true;
    video.controls = false;
    video.playsInline = true;
    video.src = "assets/vid/vid_boss-bugbuddy-dead.mp4";
    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "cover";
    video.style.opacity = "0";
    video.style.transition = "opacity 280ms ease";
    video.style.mixBlendMode = "screen";
    overlay.appendChild(video);
    document.body.appendChild(overlay);

    const audio = global.BCBSDCAudio?.playMediaFileSFX?.("assets/vid/vid_boss-bugbuddy-dead.mp3", {
      cacheKey: "bossDeath:bugbuddy",
      volume: 0.92
    }) || null;

    requestAnimationFrame(() => { video.style.opacity = "0.82"; });
    let didClear = false;
    let watchdog = 0;
    let stopVideoGuard = null;
    const scheduleWatchdog = (durationMs) => {
      clearTimeout(watchdog);
      const safeDuration = Number.isFinite(Number(durationMs)) && Number(durationMs) > 0
        ? Number(durationMs)
        : 45000;
      watchdog = setTimeout(() => {
        app.run.bossDeathVideoTimedOut = true;
        clear();
      }, safeDuration + 1600);
    };
    const clear = () => {
      if (didClear) return;
      didClear = true;
      clearTimeout(watchdog);
      if (stopVideoGuard) {
        const stop = stopVideoGuard;
        stopVideoGuard = null;
        stop();
      }
      app.run.bossDeathCinematicActive = false;
      app.fx.cinematicFreezeGameplay = false;
      app.fx.cinematicTimeScale = 1;
      app.fx.blur = Math.max(0, (app.fx.blur || 0) - 3.5);
      try {
        video.pause();
        video.removeAttribute("src");
        video.load?.();
        audio?.pause?.();
      } catch (_) {}
      video.style.opacity = "0";
      setTimeout(() => {
        overlay.remove();
        showStageClearedDialog(app);
      }, 300);
    };
    video.addEventListener("loadedmetadata", () => {
      const durationMs = Number(video.duration) * 1000;
      if (Number.isFinite(durationMs) && durationMs > 0) scheduleWatchdog(durationMs);
    }, { once: true });
    video.addEventListener("playing", () => {
      if (!watchdog) scheduleWatchdog(45000);
    }, { once: true });
    video.addEventListener("ended", clear, { once: true });
    video.addEventListener("error", clear, { once: true });
    if (global.BCBSDCVideoGuard?.watch) {
      stopVideoGuard = global.BCBSDCVideoGuard.watch(video, {
        label: "boss-death",
        maxMs: 45000,
        stallMs: 6500,
        durationPadMs: 1800,
        onFinish: (reason) => {
          if (reason === "timeout" || reason === "stalled") app.run.bossDeathVideoTimedOut = true;
          clear();
        }
      });
    }
    scheduleWatchdog(45000);
    if (global.BCBSDCVideoGuard?.play) {
      global.BCBSDCVideoGuard.play(video, { mutedRetry: true }).then((ok) => { if (!ok) clear(); });
    } else {
      Promise.resolve(video.play?.()).catch(clear);
    }
  }

  function configureStageVideo(video, src, options = {}) {
    if (!video) return null;
    const muted = options.muted === true;
    const baseVolume = Math.max(0, Math.min(1, Number(options.volume ?? global.CONFIG?.AUDIO_LEVEL_INTRO_VIDEO_VOLUME ?? global.CONFIG?.AUDIO_CINEMATIC_VIDEO_VOLUME ?? 1)));
    const guard = global.BCBSDCVideoGuard || null;
    if (guard?.configure) {
      guard.configure(video, { src, muted, autoplay: options.autoplay === true, preload: options.preload || "auto" });
    } else {
      video.setAttribute("playsinline", "true");
      video.setAttribute("webkit-playsinline", "true");
      video.preload = options.preload || "auto";
      video.autoplay = options.autoplay === true;
      video.muted = muted;
      video.defaultMuted = muted;
      video.controls = false;
      video.playsInline = true;
      video.src = src;
    }
    if (!muted) {
      global.BCBSDCAudio?.registerMediaElement?.(video, "sfx", baseVolume)
        || global.BCBSDCAudio?.applyMediaElementVolume?.(video, "sfx", baseVolume);
      if (!global.BCBSDCAudio?.applyMediaElementVolume) {
        try { video.volume = baseVolume; } catch (_) {}
      }
    }
    return video;
  }

  function getArcadeTransitionConfig() {
    const cfg = global.CONFIG?.BOSSES?.arcade || {};
    const pickBool = (value, fallback) => {
      if (typeof value === "boolean") return value;
      if (value === 0 || value === "0" || String(value).toLowerCase() === "false") return false;
      if (value === 1 || value === "1" || String(value).toLowerCase() === "true") return true;
      return fallback;
    };
    return {
      // 1.9.8:12: Level-transition MP4s must run to the media ended event.
      // maxMs is only a broken-media fallback and intentionally no longer
      // clamps metadata durations to 12s.
      playFull: pickBool(cfg.transitionPlayFull, true),
      allowSkip: pickBool(cfg.transitionAllowSkip, false),
      maxMs: Math.max(15000, Math.min(180000, Number(cfg.transitionMaxMs) || 90000)),
      minMs: Math.max(1800, Math.min(30000, Number(cfg.transitionMinMs) || 2600)),
      skipGraceMs: Math.max(700, Math.min(30000, Number(cfg.transitionSkipGraceMs) || 1400)),
      fallbackHoldMs: Math.max(300, Math.min(4000, Number(cfg.transitionFallbackHoldMs) || 900)),
      stallMs: Math.max(2500, Math.min(30000, Number(cfg.transitionStallMs) || 12000)),
      durationPadMs: Math.max(900, Math.min(12000, Number(cfg.transitionDurationPadMs) || 2200)),
      videos: cfg.videos || {},
      parallax: cfg.parallax || {},
      parallaxMobile: cfg.parallaxMobile || {}
    };
  }

  function getNextArcadeEpisode(app, options = {}) {
    const explicit = Math.floor(Number(options.episode || 0));
    if (explicit > 0) return explicit;
    return Math.max(2, Math.floor(Number(app?.run?.arcadeEpisode || 1)) + 1);
  }

  function resolveArcadeTransitionVideoSrc(app, episode) {
    const cfg = getArcadeTransitionConfig();
    const ep = Math.max(2, Math.floor(Number(episode || getNextArcadeEpisode(app))));
    const mapped = cfg.videos?.[ep] || cfg.videos?.[String(ep)];
    return String(mapped || `assets/vid/level${ep}.mp4`).replace(/\\/g, "/").replace(/,+mp4$/i, ".mp4");
  }

  function resolveArcadeParallaxSrc(app, episode) {
    const cfg = getArcadeTransitionConfig();
    const ep = Math.max(1, Math.floor(Number(episode || getNextArcadeEpisode(app))));
    const layoutW = Number(app?.renderer?.layoutWidth || window.innerWidth || 0);
    const layoutH = Number(app?.renderer?.layoutHeight || window.innerHeight || 0);
    const portrait = layoutH > layoutW;
    if (portrait && cfg.parallaxMobile?.[ep]) return String(cfg.parallaxMobile[ep]);
    return String(cfg.parallax?.[ep] || `assets/img/backgnd/arcadeparallax${ep + 1}.png`);
  }

  function primeStageTransitionMedia(app, episode) {
    if (!app?.run || typeof document === "undefined") return;
    const ep = Math.max(2, Math.floor(Number(episode || getNextArcadeEpisode(app))));
    const videoSrc = resolveArcadeTransitionVideoSrc(app, ep);
    const imageSrc = resolveArcadeParallaxSrc(app, ep);
    const videoKey = `level${ep}Video`;
    const imageKey = `parallax${ep + 1}Image`;

    app.run.stageMediaPreload = app.run.stageMediaPreload || {};
    if (!app.run.stageMediaPreload[videoKey]) {
      try {
        const video = configureStageVideo(document.createElement("video"), videoSrc, { muted: false, autoplay: false, preload: "auto" });
        video.style.position = "fixed";
        video.style.left = "-2px";
        video.style.top = "-2px";
        video.style.width = "1px";
        video.style.height = "1px";
        video.style.opacity = "0";
        video.style.pointerEvents = "none";
        video.setAttribute("aria-hidden", "true");
        if (document.body && !video.parentNode) document.body.appendChild(video);
        video.load?.();
        app.run.stageMediaPreload[videoKey] = video;
      } catch (_) {}
    }
    if (!app.run.stageMediaPreload[imageKey]) {
      try {
        const img = new Image();
        img.src = imageSrc;
        app.run.stageMediaPreload[imageKey] = img;
      } catch (_) {}
    }
  }

  function takeStageTransitionVideo(app, episode) {
    if (typeof document === "undefined") return null;
    const ep = Math.max(2, Math.floor(Number(episode || getNextArcadeEpisode(app))));
    const videoSrc = resolveArcadeTransitionVideoSrc(app, ep);
    const cache = app?.run?.stageMediaPreload;
    const videoKey = `level${ep}Video`;
    let video = cache?.[videoKey] || null;
    if (cache?.[videoKey]) cache[videoKey] = null;
    if (!video) video = document.createElement("video");
    if (video.parentNode) video.parentNode.removeChild(video);
    configureStageVideo(video, videoSrc, { muted: false, autoplay: true, preload: "auto" });
    video.style.display = "";
    try { video.currentTime = 0; } catch (_) {}
    return video;
  }

  function applyArcadeParallax(app, episode, options = {}) {
    if (!app?.assets || typeof Image === "undefined") return;
    const ep = Math.max(2, Math.floor(Number(episode || getNextArcadeEpisode(app))));
    const src = String(options.parallaxSrcOverride || options.parallaxSrc || resolveArcadeParallaxSrc(app, ep));
    const imageKey = `parallax${ep + 1}Image`;
    const cached = app.run?.stageMediaPreload?.[imageKey];
    if (cached?.complete && cached.naturalWidth > 0) {
      cached._resolvedSrc = src;
      app.assets.parallaxBg = cached;
      if (app.run && options.parallaxSlot) app.run.arcadeParallaxSlot = Math.floor(Number(options.parallaxSlot));
      if (app.buffers?.background) app.buffers.background.dirty = true;
      return;
    }
    const img = cached || new Image();
    img.onload = () => {
      img._resolvedSrc = src;
      app.assets.parallaxBg = img;
      if (app.run && options.parallaxSlot) app.run.arcadeParallaxSlot = Math.floor(Number(options.parallaxSlot));
      if (app.buffers?.background) app.buffers.background.dirty = true;
    };
    img.onerror = () => {};
    if (!img.src) img.src = src;
  }

  function resetSpawnerAfterBossTransition(app, episode) {
    if (!app?.run) return;
    const ep = Math.max(2, Math.floor(Number(episode || getNextArcadeEpisode(app))));
    if (global.SpawnerSystem?.beginArcadeEpisode) {
      global.SpawnerSystem.beginArcadeEpisode(app, ep, { clearDrops: true, clearEnemies: true, clearProjectiles: true });
      return;
    }
    if (!app.run.bucaSpawner) return;
    const spawner = app.run.bucaSpawner;
    spawner.waveActive = false;
    spawner.waveBudget = 0;
    spawner.waveDelay = 0;
    spawner.wavePause = 0.5;
    spawner.enemyCooldown = 1.2;
    spawner.specialCooldown = 2.0;
  }

  function showStageClearedDialog(app) {
    if (!app?.run || !app.run.active || app.run.gameOver || typeof document === "undefined") return;
    const nextEpisode = getNextArcadeEpisode(app);
    primeStageTransitionMedia(app, nextEpisode);
    if (app.run.stageClearedDialogOpen) return;
    app.run.stageClearedDialogOpen = true;
    app.run.paused = true;
    app.fx = app.fx || {};
    app.fx.cinematicFreezeGameplay = true;

    const root = document.createElement("div");
    root.style.position = "fixed";
    root.style.inset = "0";
    root.style.zIndex = "96";
    root.style.display = "flex";
    root.style.alignItems = "center";
    root.style.justifyContent = "center";
    root.style.background = "rgba(2,6,14,0.78)";

    const panel = document.createElement("div");
    panel.style.width = "min(540px, 92vw)";
    panel.style.border = "1px solid rgba(150,230,255,0.55)";
    panel.style.borderRadius = "14px";
    panel.style.padding = "20px 22px";
    panel.style.background = "linear-gradient(180deg, rgba(14,24,38,0.96), rgba(7,12,22,0.96))";
    panel.style.color = "#eaf6ff";
    panel.style.fontFamily = "system-ui, Segoe UI, Arial, sans-serif";

    const stats = app.run;
    panel.innerHTML = `
      <div style="font-size:30px;font-weight:900;letter-spacing:.04em;color:#9dff9b;text-align:center;text-shadow:0 0 14px rgba(95,255,120,.45)">STAGE CLEARED</div>
      <div style="margin-top:14px;font-size:15px;line-height:1.7">
        <div>Level: <b>${Math.max(1, Math.floor(Number(stats.level || 1)))}</b></div>
        <div>Kills: <b>${Math.floor(Number(stats.scoreKills || 0))}</b></div>
        <div>Buds: <b>${Math.floor(Number(stats.scoreBuds || 0))}</b></div>
        <div>Score: <b>${Math.floor(Number(stats.scoreTotal || 0))}</b></div>
        <div>Accuracy: <b>${Math.round(((Number(stats.hitsLanded || 0) / Math.max(1, Number(stats.shotsFired || 0))) * 100))}%</b></div>
      </div>
    `;

    const btn = document.createElement("button");
    btn.textContent = "Next Run";
    btn.style.marginTop = "16px";
    btn.style.width = "100%";
    btn.style.padding = "12px 14px";
    btn.style.border = "1px solid rgba(180,255,190,0.65)";
    btn.style.borderRadius = "10px";
    btn.style.fontWeight = "800";
    btn.style.cursor = "pointer";
    btn.style.background = "linear-gradient(180deg,#2bcf5f,#1c8f45)";
    btn.style.color = "#f6fff9";
    panel.appendChild(btn);
    root.appendChild(panel);
    document.body.appendChild(root);

    btn.addEventListener("click", () => {
      btn.disabled = true;
      app.run.level = Math.max(1, Math.floor(Number(app.run.level || 1)) + 1);
      app.run.nextLevelAt = Math.max(Number(app.run.nextLevelAt || 0), (Number(app.run.elapsed || 0) + 30));
      playNextRunIntro(app, () => {
        resetSpawnerAfterBossTransition(app, nextEpisode);
        window.BCBSDCAudio?.setBgmTrack?.("arcademid1", { immediate: false, fadeMs: 2200, force: true }).catch?.(() => {});
        root.remove();
        app.run.stageClearedDialogOpen = false;
        app.run.paused = false;
        app.fx.cinematicFreezeGameplay = false;
        app.fx.cinematicTimeScale = 1;
      }, { episode: nextEpisode });
    }, { once: true });
  }

  function playNextRunIntro(app, done, options = {}) {
    const episode = getNextArcadeEpisode(app, options);
    const transitionCfg = getArcadeTransitionConfig();
    if (app?.run) {
      app.run.stageTransitionVideoTimedOut = false;
      app.run.stageTransitionFinishReason = "pending";
      app.run.stageTransitionExpectedDurationMs = 0;
    }
    primeStageTransitionMedia(app, episode);
    const overlay = document.createElement("div");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.zIndex = "97";
    overlay.style.background = "rgba(0,0,0,0.18)";
    overlay.style.opacity = "1";
    overlay.style.cursor = "default";
    overlay.style.touchAction = "manipulation";
    overlay.style.overflow = "hidden";
    const video = takeStageTransitionVideo(app, episode);
    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "cover";
    video.style.background = "transparent";
    video.style.opacity = "0";
    video.style.transition = "opacity 180ms ease";
    overlay.appendChild(video);
    document.body.appendChild(overlay);

    const startedAt = (global.performance && typeof global.performance.now === "function") ? global.performance.now() : Date.now();
    let finished = false;
    let finishing = false;
    let watchdog = 0;
    let stopVideoGuard = null;
    let playbackStarted = false;
    const nowMs = () => (global.performance && typeof global.performance.now === "function") ? global.performance.now() : Date.now();
    const elapsedMs = () => Math.max(0, nowMs() - startedAt);
    const scheduleWatchdog = (durationMs) => {
      clearTimeout(watchdog);
      const metadataDuration = Number(durationMs);
      const hasDuration = Number.isFinite(metadataDuration) && metadataDuration > 0;
      const safeDuration = hasDuration && transitionCfg.playFull
        ? Math.max(metadataDuration, transitionCfg.minMs)
        : hasDuration
          ? Math.min(Math.max(metadataDuration, transitionCfg.minMs), transitionCfg.maxMs)
          : transitionCfg.maxMs;
      app.run.stageTransitionExpectedDurationMs = Math.round(safeDuration);
      watchdog = setTimeout(() => {
        app.run.stageTransitionVideoTimedOut = true;
        finish("watchdog");
      }, safeDuration + transitionCfg.durationPadMs);
    };
    const skipEnabled = options.allowSkip === true || transitionCfg.allowSkip === true;
    const canSkip = () => skipEnabled && elapsedMs() >= transitionCfg.skipGraceMs;
    const onSkip = (event) => {
      if (!canSkip()) {
        try { event?.preventDefault?.(); } catch (_) {}
        return;
      }
      finish("skip");
    };
    const onKey = (event) => {
      if (!canSkip()) {
        try { event?.preventDefault?.(); } catch (_) {}
        return;
      }
      finish("key");
    };
    const cleanup = () => {
      clearTimeout(watchdog);
      overlay.removeEventListener("pointerdown", onSkip, true);
      overlay.removeEventListener("click", onSkip, true);
      window.removeEventListener?.("keydown", onKey, true);
      if (stopVideoGuard) {
        const stop = stopVideoGuard;
        stopVideoGuard = null;
        stop();
      }
      try {
        video.pause();
        video.removeAttribute("src");
        video.load?.();
      } catch (_) {}
    };
    const complete = (reason) => {
      if (finished) return;
      finished = true;
      cleanup();
      app.run.stageTransitionFinishReason = reason;
      applyArcadeParallax(app, episode, options);
      overlay.remove();
      if (typeof done === "function") done(reason, episode);
    };
    const finish = (reason = "done") => {
      if (finished || finishing) return;
      const softFail = reason === "play-blocked" || reason === "error" || reason === "stalled" || reason === "paused";
      const requiredMs = playbackStarted ? transitionCfg.minMs : (softFail ? Math.min(transitionCfg.fallbackHoldMs, 700) : transitionCfg.fallbackHoldMs);
      const remaining = Math.max(0, requiredMs - elapsedMs());
      if (remaining > 0) {
        finishing = true;
        app.run.stageTransitionFinishReason = `${reason}-hold`;
        setTimeout(() => { finishing = false; finish(reason); }, remaining);
        return;
      }
      complete(reason);
    };

    if (skipEnabled) {
      overlay.addEventListener("pointerdown", onSkip, { passive: false, capture: true });
      overlay.addEventListener("click", onSkip, { passive: false, capture: true });
      window.addEventListener?.("keydown", onKey, true);
      setTimeout(() => { if (!finished) overlay.style.cursor = "pointer"; }, transitionCfg.skipGraceMs);
    }
    video.addEventListener("loadedmetadata", () => {
      const durationMs = Number(video.duration) * 1000;
      if (Number.isFinite(durationMs) && durationMs > 0) scheduleWatchdog(durationMs);
    }, { once: true });
    const markVideoVisible = () => { try { video.style.opacity = "1"; } catch (_) {} };
    video.addEventListener("loadeddata", markVideoVisible, { once: true });
    video.addEventListener("canplay", markVideoVisible, { once: true });
    video.addEventListener("playing", () => {
      playbackStarted = true;
      markVideoVisible();
      if (!watchdog) scheduleWatchdog(transitionCfg.maxMs);
    }, { once: true });
    video.addEventListener("timeupdate", () => { playbackStarted = true; markVideoVisible(); }, { once: true });
    video.addEventListener("ended", () => finish("ended"), { once: true });
    video.addEventListener("error", () => finish("error"), { once: true });
    if (global.BCBSDCVideoGuard?.watch) {
      stopVideoGuard = global.BCBSDCVideoGuard.watch(video, {
        label: `level${episode}-transition`,
        maxMs: transitionCfg.maxMs,
        minMs: transitionCfg.minMs,
        stallMs: transitionCfg.stallMs,
        durationPadMs: transitionCfg.durationPadMs,
        onFinish: (reason) => {
          if (reason === "timeout" || reason === "stalled" || reason === "paused") app.run.stageTransitionVideoTimedOut = true;
          finish(reason);
        }
      });
    }
    scheduleWatchdog(transitionCfg.maxMs);
    if (global.BCBSDCVideoGuard?.play) {
      global.BCBSDCVideoGuard.play(video, { mutedRetry: false }).then((ok) => { if (!ok) finish("play-blocked"); }).catch(() => finish("play-blocked"));
    } else {
      const playPromise = video.play?.();
      Promise.resolve(playPromise).catch(() => finish("play-blocked"));
    }
  }

  function skipArcadeBossLevelTransition(app, options = {}) {
    if (!app?.run || app.run.campaignMode || app.run.gameOver || typeof document === "undefined") return false;
    if (app.run.arcadeBossTransitionActive) return false;
    const episode = getNextArcadeEpisode(app, options);
    app.run.arcadeBossTransitionActive = true;
    app.run.paused = true;
    app.run.bossIntroPreparing = false;
    app.run.bossIntroActive = false;
    app.run.bossAtmosphereLeadActive = false;
    app.run.bossFightActive = null;
    app.fx = app.fx || {};
    app.fx.cinematicFreezeGameplay = true;
    app.fx.cinematicTimeScale = 0;

    playNextRunIntro(app, () => {
      resetSpawnerAfterBossTransition(app, episode);
      window.BCBSDCAudio?.setBgmTrack?.("arcademid1", { immediate: false, fadeMs: 1800, force: true }).catch?.(() => {});
      app.run.paused = false;
      app.run.arcadeBossTransitionActive = false;
      app.run.nextLevelAt = Math.max(Number(app.run.nextLevelAt || 0), Number(app.run.elapsed || 0) + 30);
      app.fx.cinematicFreezeGameplay = false;
      app.fx.cinematicTimeScale = 1;
    }, { episode });
    return true;
  }

  // Prüft Projektil gegen alle Gegner, meldet Trefferstatus zurück.
  function applySplashDamage(app, x, y, radius, damage, primaryEnemy, sourceKind = "splash") {
    if (!(radius > 0)) return;

    const snapshot = (app.combat.enemies || []).slice();

    for (let i = 0; i < snapshot.length; i += 1) {
      const enemy = snapshot[i];

      if (!enemy || !(app.combat.enemies || []).includes(enemy)) continue;
      if (enemy === primaryEnemy) continue;

      const dx = (enemy.x || 0) - x;
      const dy = (enemy.y || 0) - y;

      if ((dx * dx + dy * dy) <= radius * radius) {
        damageEnemy(app, enemy, Math.max(1, damage * 0.65), sourceKind);
      }
    }

    global.Systems?.spawnShockwave?.(app, x, y, "#ffcc66", Math.max(40, radius), 2.2);
  }

  function buildEnemyCollisionGrid(app, playRect) {
    const enemies = app?.combat?.enemies || [];
    const perf = global.BCBSDCPerformanceMode?.runtime?.(app) || null;
    const enabled = perf?.collisionGrid !== false && enemies.length >= 8;
    if (!enabled) {
      if (app?.combat) app.combat._enemyCollisionGrid = null;
      return null;
    }
    const cell = 96;
    const originX = Number(playRect?.x || 0) - 128;
    const originY = Number(playRect?.y || 0) - 128;
    const map = Object.create(null);
    for (let i = 0; i < enemies.length; i += 1) {
      const enemy = enemies[i];
      if (!enemy || enemy.isDying || enemy.__removed) continue;
      const r = Math.max(18, Number(enemy.size || 26) * 0.75);
      const minCx = Math.floor((Number(enemy.x || 0) - r - originX) / cell);
      const maxCx = Math.floor((Number(enemy.x || 0) + r - originX) / cell);
      const minCy = Math.floor((Number(enemy.y || 0) - r - originY) / cell);
      const maxCy = Math.floor((Number(enemy.y || 0) + r - originY) / cell);
      for (let cy = minCy; cy <= maxCy; cy += 1) {
        for (let cx = minCx; cx <= maxCx; cx += 1) {
          const key = `${cx},${cy}`;
          (map[key] || (map[key] = [])).push(enemy);
        }
      }
    }
    const grid = { map, cell, originX, originY, visit: 0, frame: app?.frameId || 0 };
    app.combat._enemyCollisionGrid = grid;
    return grid;
  }

  function getProjectileCollisionCandidates(app, projectile) {
    const grid = app?.combat?._enemyCollisionGrid;
    if (!grid || !grid.map) return app?.combat?.enemies || [];
    const radius = Math.max(42, Number(projectile?.size || 4) + 46);
    const minCx = Math.floor((Number(projectile?.x || 0) - radius - grid.originX) / grid.cell);
    const maxCx = Math.floor((Number(projectile?.x || 0) + radius - grid.originX) / grid.cell);
    const minCy = Math.floor((Number(projectile?.y || 0) - radius - grid.originY) / grid.cell);
    const maxCy = Math.floor((Number(projectile?.y || 0) + radius - grid.originY) / grid.cell);
    const visit = (grid.visit = (grid.visit || 0) + 1);
    const out = [];
    for (let cy = minCy; cy <= maxCy; cy += 1) {
      for (let cx = minCx; cx <= maxCx; cx += 1) {
        const list = grid.map[`${cx},${cy}`];
        if (!list) continue;
        for (let i = 0; i < list.length; i += 1) {
          const enemy = list[i];
          if (!enemy || enemy.__removed || enemy._projectileGridVisit === visit) continue;
          enemy._projectileGridVisit = visit;
          out.push(enemy);
        }
      }
    }
    return out;
  }


  function pointSegmentDistanceSq(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const lenSq = vx * vx + vy * vy;
    if (lenSq <= 0.0001) {
      const dx = px - bx;
      const dy = py - by;
      return dx * dx + dy * dy;
    }
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
    const cx = ax + vx * t;
    const cy = ay + vy * t;
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy;
  }

  function getProjectileEnemyHitRadius(enemy, projectile) {
    // 1.9.8.18: Pixi makes tiny enemies visually cleaner, but the old point-only
    // projectile collision used only ~48% of enemy.size. Since enemies are drawn
    // at size*2, this made gnats/flies/mini pests feel almost unhittable.
    // Keep bosses conservative, but give small/fast enemies a sane minimum body.
    const es = Math.max(8, Number(enemy?.size || 26));
    const ps = Math.max(1, Number(projectile?.size || 3));
    const behavior = String(enemy?.behavior || "");
    const kind = String(projectile?.kind || "");
    const fastEnemyAssist = /fast|fly|screen|swoop|zigzag|swarm/i.test(behavior) ? 2.0 : 0;
    const smallEnemyAssist = Math.max(0, 24 - es) * 0.55;
    const enemyRadius = enemy?.isBoss
      ? es * 0.52
      : Math.max(10, es * 0.56 + smallEnemyAssist + fastEnemyAssist);
    const projectileRadius = ps * (/beam|laser|needle|plasma/i.test(kind) ? 1.20 : 1.08);
    const minTotal = enemy?.isBoss ? 0 : (es <= 18 ? 17 : es <= 24 ? 16 : 0);
    return Math.max(enemyRadius + projectileRadius, minTotal);
  }

  function checkProjectileEnemyCollision(app, projectile) {
    const enemies = getProjectileCollisionCandidates(app, projectile);

    for (let i = 0; i < enemies.length; i += 1) {
      const enemy = enemies[i];
      if (!enemy || enemy.isDying) continue;
      const ex = enemy.x || 0;
      const ey = enemy.y || 0;
      const es = enemy.size || 26;
      if ((projectile.distanceTraveled || 0) < (projectile.minHitDistance || 0)) continue;
      const hitRadius = getProjectileEnemyHitRadius(enemy, projectile);
      const ax = Number.isFinite(Number(projectile.px)) ? Number(projectile.px) : Number(projectile.x || 0);
      const ay = Number.isFinite(Number(projectile.py)) ? Number(projectile.py) : Number(projectile.y || 0);
      const bx = Number(projectile.x || 0);
      const by = Number(projectile.y || 0);
      const distSq = pointSegmentDistanceSq(ex, ey, ax, ay, bx, by);

      if (distSq <= hitRadius * hitRadius) {
        damageEnemy(app, enemy, projectile.damage, projectile.kind || "projectile");

        applySplashDamage(
          app,
          enemy.x || projectile.x,
          enemy.y || projectile.y,
          projectile.splash || 0,
          projectile.damage,
          enemy,
          projectile.kind || "projectile"
        );

        global.Systems?.spawnImpact?.(
          app,
          enemy.x || projectile.x,
          enemy.y || projectile.y,
          projectile.impactColor || enemy.color || "#FF3B3B",
          projectile.impactStrength || 0.55,
          projectile.kind || "impact"
        );

        return true;
      }
    }

    return false;
  }

  // Bewegt Projektile, baut Trails auf und entfernt alte/außerhalb liegende Trefferkörper.
  function updateProjectiles(app, dt, playRect) {
    if (!app.run?.active || app.run.paused || app.run.gameOver) return;
    if (!playRect) return;

    const projectiles = app.combat.projectiles || [];
    let writeIndex = 0;
    buildEnemyCollisionGrid(app, playRect);
    const perf = global.BCBSDCPerformanceMode?.runtime?.(app) || null;
    const trailGapMul = Math.max(1, Number(perf?.projectileTrailGapMul || 1));

    for (let i = 0; i < projectiles.length; i += 1) {
      const p = projectiles[i];

      p.px = p.x;
      p.py = p.y;
      p.age = (p.age || 0) + dt;
      if (p.kind === "rocket" || p.kind === "cruise") {
        p.vy -= 120 * dt;
      } else if (p.kind === "cluster") {
        p.vx += Math.sin((p.age || 0) * 18 + i) * 16 * dt;
      } else if (p.kind === "implosion" || p.kind === "singularity" || p.kind === "graviton") {
        p.vx += Math.sin((p.age || 0) * 10 + i) * 24 * dt;
      } else if (p.kind === "nanite") {
        p.vx += Math.sin((p.age || 0) * 28 + i * 1.7) * 55 * dt;
      } else if (p.kind === "flamethrower") {
        p.vx += Math.sin((p.age || 0) * 20 + i * 0.7) * 34 * dt;
        p.vy *= Math.max(0.82, 1 - dt * 1.8);
        p.size = Math.min(7.8, (p.size || 4) + dt * 6.5);
      } else if (p.kind === "reality") {
        p.vx += Math.sin((p.age || 0) * 15) * 20 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.distanceTraveled = (p.distanceTraveled || 0) + Math.hypot(p.x - (p.px || p.x), p.y - (p.py || p.y));
      p.life -= dt * (p.kind === "flamethrower" ? 0.92 : 0.55);

      // 1.9.8:5: Flame trails are emitted per projectile. No fixed L6 flame column.
      p.vfxTrailAcc = Number(p.vfxTrailAcc || 0) + dt;
      const trailGap = (/rocket|cruise|singularity|reality|plasma|tesla|graviton/.test(String(p.kind || "")) ? 0.045 : 0.075) * trailGapMul;
      if (p.vfxTrailAcc >= trailGap) {
        p.vfxTrailAcc = 0;
        global.BCBSDCVFX?.emitProjectileTrail?.(app, p, p.kind);
      }

      const hit = checkProjectileEnemyCollision(app, p);

      if (hit && !p.piercing) {
        continue;
      }

      if (p.y < playRect.y - 80) continue;
      if (p.x < playRect.x - 80) continue;
      if (p.x > playRect.x + playRect.w + 80) continue;
      if (p.life <= 0) continue;

      projectiles[writeIndex++] = p;
    }

    // 1.9.8:5: Fixed flamethrower column disabled; fire visuals stay attached to projectiles.

    projectiles.length = writeIndex;
    app.combat.projectiles = projectiles;
    if (app.combat) app.combat._enemyCollisionGrid = null;
  }
  
  function countProjectilesByKind(app, kind) {
    const list = app?.combat?.projectiles || [];
    let count = 0;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i]?.kind === kind) count += 1;
    }
    return count;
  }

  function fireTeslaArcChain(app, cfg) {
    const baseX = app.net.x;
    const baseY = app.net.y + getPodVisualOffsetY() - 26;
    const enemies = (app.combat.enemies || [])
      .filter(Boolean)
      .map((enemy) => {
        const dx = (enemy.x || 0) - baseX;
        const dy = (enemy.y || 0) - baseY;
        return { enemy, distSq: dx * dx + dy * dy };
      })
      .filter((entry) => entry.distSq <= 360 * 360)
      .sort((a, b) => a.distSq - b.distSq)
      .slice(0, Math.max(2, (cfg.hardpoints || []).length + 1));

    if (!enemies.length) {
      global.BudAmbientFX?.storeTeslaChain?.([
        { x: baseX - 20, y: baseY + 10 },
        { x: baseX - 7, y: baseY - 54 },
        { x: baseX + 10, y: baseY - 96 },
        { x: baseX + 22, y: baseY + 8 }
      ], { maxLife: 0.26, amp: 34, seg: 13 });
      return;
    }

    const chain = [{ x: baseX, y: baseY }];
    for (let i = 0; i < enemies.length; i += 1) {
      const enemy = enemies[i].enemy;
      chain.push({ x: enemy.x || baseX, y: enemy.y || baseY - 80 });
      damageEnemy(app, enemy, Math.max(1, cfg.damage * (i === 0 ? 1 : 0.58)), "tesla");
      global.Systems?.spawnImpact?.(app, enemy.x || baseX, enemy.y || baseY - 80, "#5EE9FF", 0.72);
    }

    global.BudAmbientFX?.storeTeslaChain?.(chain, { maxLife: 0.26, amp: 38, seg: 14 });
  }

    // Löst einen einzelnen Waffen-Schusszyklus aus (je nach Barrel-Anzahl mehrere Projektile).
  function fireWeapon(app, playRect) {
    if (!playRect) return;

    const level = Math.max(1, Math.min(15, Math.round(app.combat.weaponLevel || 1)));
    const cfg = WEAPON_LEVELS[level] || WEAPON_LEVELS[1];

    if (cfg.kind === "reality" && global.BudAmbientFX?.triggerRealityBeam) {
      global.BudAmbientFX.triggerRealityBeam();
    }
    if (global.BCBSDCVFX && cfg.kind === "reality") {
      global.BCBSDCVFX.emitRealityEvent?.(app, app.net?.x || 0, (app.net?.y || 0) - 92, 1.45);
    }

    const weaponSfx = {
      bullet: "cannon",
      machinegun: "machinegun",
      laser: "laser",
      rocket: "rocket",
      cluster: "grenade",
      fire: "flame",
      fireball: "flame",
      flamethrower: "flame",
      plasma: "laser2",
      cruise: "missile",
      implosion: "laser3",
      atomizer: "laser3",
      singularity: "graviton",

      /**
       * Fix:
       * kind ist "tesla", nicht "tezla".
       */
      tesla: "tezla",

      graviton: "graviton",
      nanite: "uzi",
      reality: "transform",
      drone: "laser"
    };

    if (cfg.kind === "flamethrower") {
      const nowMs = performance.now();
      const nextAllowedAt = Number(app.combat?.flamethrowerSfxNextAt || 0);
      if (nowMs >= nextAllowedAt) {
        playArcadeSFX(weaponSfx[cfg.kind] || "laser", 0.35);
        app.combat.flamethrowerSfxNextAt = nowMs + FLAMETHROWER_SFX_COOLDOWN_MS;
      }
    } else {
      playArcadeSFX(weaponSfx[cfg.kind] || "laser", 0.35);
    }

    if (cfg.kind === "tesla") {
      fireTeslaArcChain(app, cfg);
      app.run.shotsFired = (app.run.shotsFired || 0) + 1;
      return;
    }

    const baseX = app.net.x;
    const baseY = app.net.y + getPodVisualOffsetY() - 24;
    if (global.BCBSDCVFX && level >= 15) {
      global.BCBSDCVFX.emitShockwave?.(app, baseX, baseY - 80, { strength: 1.55, radius: 92, color: "rgba(255,106,255,0.48)", distortion: true });
      global.BCBSDCVFX.emitBackgroundPulse?.(app, "reality", 0.85);
    } else if (global.BCBSDCVFX && (cfg.kind === "rocket" || cfg.kind === "cluster" || cfg.kind === "cruise" || cfg.kind === "graviton" || cfg.kind === "singularity")) {
      global.BCBSDCVFX.emitBackgroundPulse?.(app, cfg.kind, 0.45);
    }
    if (global.BCBSDCVFX && cfg.kind === "atomizer") {
      global.BCBSDCVFX.emit?.(app, "shader.electricChains", { x: baseX, y: baseY - 64, radius: 76, life: 0.24, color: "rgba(194,245,255,0.74)", strength: 1.05 });
      global.BCBSDCVFX.emit?.(app, "aura.energy", { x: baseX, y: baseY - 58, radius: 42, life: 0.30, color: "rgba(194,245,255,0.42)", strength: 0.95 });
    }
    const maxActiveFlameProjectiles = 26;
    const hardpoints = Array.isArray(cfg.hardpoints) && cfg.hardpoints.length
      ? cfg.hardpoints
      : [0];

    for (let i = 0; i < hardpoints.length; i += 1) {
      if (cfg.kind === "flamethrower" && countProjectilesByKind(app, "flamethrower") >= maxActiveFlameProjectiles) break;
      const hpX = hardpoints[i];
      let vx = hpX * 2.2;
      let vy = -Math.abs(cfg.speed || 620);
      let spawnY = baseY;
      let size = cfg.size;

      if (cfg.kind === "flamethrower") {
        const spread = (i - (hardpoints.length - 1) * 0.5) * 22;
        const flicker = (Math.random() - 0.5) * 14;
        vx = spread + flicker + hpX * 0.68;
        vy = -Math.abs(cfg.speed || 455) * (0.88 + Math.random() * 0.10);
        spawnY = baseY - 5 - Math.random() * 5;
        size = cfg.size * (0.78 + Math.random() * 0.30);
        global.Systems?.spawnParticles?.(app, baseX + hpX, spawnY + 8, "rgba(255,104,32,0.58)", 1, 0.42);
      }

      const isLevel6FlameBall = Number(app.combat?.weaponLevel || 0) === 6 && cfg.kind === "fire";
      if (isLevel6FlameBall && cfg.projectileMode === "flameballs") {
        const lane = i - (hardpoints.length - 1) * 0.5;
        vx = lane * 44 + hpX * 1.35 + (Math.random() - 0.5) * 18;
        vy = -Math.abs(cfg.speed || 570) * (0.92 + Math.random() * 0.10);
        spawnY = baseY - 10 - Math.random() * 8;
        size = cfg.size * (0.88 + Math.random() * 0.22);
        global.Systems?.spawnParticles?.(app, baseX + hpX, spawnY + 8, "rgba(255,104,32,0.68)", 2, 0.48);
      }

      const isNaniteTri = cfg.kind === "nanite" && hardpoints.length === 3;
      const isCenterNanite = isNaniteTri && i === 1;
      const isSeedPopperBurst = Number(app.combat?.weaponLevel || 0) === 1 && cfg.kind === "bullet";
      const naniteSize = isNaniteTri ? (isCenterNanite ? size * 1.22 : size * 0.92) : size;
      let projectileMeta = isNaniteTri ? { naniteSlot: i, naniteAnimOffset: i * 0.19 } : null;
      if (isLevel6FlameBall) {
        const lane = i - (hardpoints.length - 1) * 0.5;
        projectileMeta = Object.assign({}, projectileMeta || {}, {
          flameBall: true,
          weaponLevel: 6,
          burnImpact: true,
          flameBallLane: lane,
          flameBallSpin: lane * 0.18
        });
      }
      if (isSeedPopperBurst) {
        const podW = Math.max(24, Number(app.net?.w || 112));
        projectileMeta = Object.assign({}, projectileMeta || {}, {
          beamBurst: true,
          beamLength: Math.max(44, podW * 2),
          beamWidth: Math.max(4, podW * 0.09)
        });
      }
      spawnProjectile(
        app,
        baseX + hpX,
        spawnY,
        vx,
        vy,
        cfg.kind,
        cfg.damage,
        naniteSize,
        cfg.splash || 0,
        projectileMeta
      );
    }

    /**
     * Anti-Cheat / Statistik:
     * Ein Fire-Cycle zählt als ein Schuss-Event.
     */
    app.run.shotsFired = (app.run.shotsFired || 0) + 1;
  }
  
    // Verarbeitet automatisches Waffenfeuer auf Basis des aktuellen Weapon-Levels.
  function updateWeapons(app, dt, playRect) {
    if (!app.run?.active || app.run.paused || app.run.gameOver) return;
    if ((app.combat.weaponLevel || 0) < 1) return;

    const level = Math.max(1, Math.min(15, Math.round(app.combat.weaponLevel || 1)));
    const cfg = WEAPON_LEVELS[level] || WEAPON_LEVELS[1];

    app.run.shotTimer -= dt;

    let interval = cfg.interval;

    if ((app.combat.activeBuffs?.rapidFire || 0) > 0) {
      interval *= 0.6;
    }

    if (app.run.shotTimer <= 0) {
      fireWeapon(app, playRect);
      app.run.shotTimer = interval;
    }
  }

  global.CombatSystem = Object.freeze({
    WEAPON_LEVELS,
    getNearestEnemy,
    updateWeapons,
    fireWeapon,
    spawnProjectile,
    updateProjectiles,
    checkProjectileEnemyCollision,
    applySplashDamage,
    damageEnemy,
    primeStageTransitionMedia,
    playNextRunIntro,
    skipArcadeBossLevelTransition
  });
})(window);
