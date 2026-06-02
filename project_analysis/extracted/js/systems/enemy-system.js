// enemy-system
(function attachenemysystem(global) {
  "use strict";

  /**
   * Enemy movement/collision and player damage
   * Auto-split from the former monolithic systems.js.
   */

  function playArcadeSFX(...args) { return global.BCBSDCSystemCore?.playArcadeSFX?.(...args); }
  function callModule(moduleName, fnName, args) {
    const fn = global[moduleName]?.[fnName];
    if (typeof fn === "function") return fn(...args);
    return global.Systems?.[fnName]?.(...args);
  }
  function maybeDowngradeWeaponOnHit(...args) { return callModule("BCBSDCWeaponSystem", "maybeDowngradeWeaponOnHit", args); }
  function triggerSplashEvent(...args) { return callModule("BCBSDCFxSystem", "triggerSplashEvent", args); }
  function resetCombo(...args) { return callModule("BCBSDCScoringSystem", "resetCombo", args); }
  function spawnImpact(...args) { return callModule("BCBSDCFxSystem", "spawnImpact", args); }
  function spawnParticles(...args) { return callModule("BCBSDCFxSystem", "spawnParticles", args); }
  function addScreenShake(...args) { return callModule("BCBSDCFxSystem", "addScreenShake", args); }
  function spawnFlash(...args) { return callModule("BCBSDCFxSystem", "spawnFlash", args); }
  function spawnShockwave(...args) { return callModule("BCBSDCFxSystem", "spawnShockwave", args); }
  function endRun(...args) {
    const result = global.Systems?.endRun?.(...args);
    return result && typeof result.catch === "function" ? result : Promise.resolve(result);
  }

function damagePlayer(app, amount, hitSource = null) {
    if (!app.run || app.run.gameOver) return;

    /**
     * Schild absorbiert zuerst Schaden.
     */
    if ((app.combat.shield || 0) > 0) {
      app.combat.shield -= 1;
      app.combat.shieldCracks = Math.min(3, (app.combat.shieldCracks || 0) + 1);
      app.combat.shieldHitFx = Array.isArray(app.combat.shieldHitFx) ? app.combat.shieldHitFx : [];

      const hitX = Number(hitSource?.x ?? app.net.x);
      const hitY = Number(hitSource?.y ?? (app.net.y - 14));
      const dx = hitX - app.net.x;
      const dy = hitY - (app.net.y - 6);
      const angle = Math.atan2(dy || -0.001, dx || 0.001);
      const now = (global.performance?.now ? global.performance.now() : Date.now());
      app.combat.lastShieldCrackAngle = angle;
      if ((app.combat.shield || 0) <= 0) {
        app.combat.shieldBreakFxUntil = now + 820;
      }
      app.combat.shieldHitFx.push({
        angle,
        createdAt: now,
        ttl: 520,
        pulse: 0.85 + Math.random() * 0.45,
        size: 0.9 + Math.random() * 0.35
      });
      if (app.combat.shieldHitFx.length > 6) {
        app.combat.shieldHitFx.splice(0, app.combat.shieldHitFx.length - 6);
      }

      const rimX = app.net.x + Math.cos(angle) * 64;
      const rimY = app.net.y - 6 + Math.sin(angle) * 46;
      spawnImpact(app, rimX, rimY, "#ff5865", 1.15);
      spawnShockwave(app, rimX, rimY, "#ff6b7b", 92, 2.8);
      global.BCBSDCVFX?.emitShieldBubbleAura?.(app, app.net?.x || 0, (app.net?.y || 0) - 12, Math.max(1.2, Number(app.combat.shieldPower || 1)));
      addScreenShake(app, 5);
	  
	  playArcadeSFX("shielddrop", 0.75);

      return;
    }

    const damage = Math.max(0, Number(amount) || 0);
    if (damage <= 0) return;
	app.run.damageTaken = (app.run.damageTaken || 0) + damage; // *****ANTI CHEAT

    maybeDowngradeWeaponOnHit(app);

    app.run.lives -= damage;
	playArcadeSFX("impact2", 0.8);
	if (app.run.lives === 1 && !app.run.lowLifeWarningShown) {
	  app.run.lowLifeWarningShown = true;

	  triggerSplashEvent(app, "danger", {
		text: "DANGER ZONE",
		glow: "#ff2020",
		color: "#ffffff"
	  });
	}

    resetCombo(app);

    spawnImpact(app, app.net.x, app.net.y - 8, "#FF3B3B", 1.25);
    spawnParticles(app, app.net.x, app.net.y - 8, "#FF3B3B", 16, 1.0);
    addScreenShake(app, 12);
    spawnFlash(app, "rgba(255,59,59,0.28)", 0.28, 0.16, "screen");
    app.fx.damageVignette = Math.max(app.fx.damageVignette || 0, 1);

    if (app.run.lives <= 0) {
      app.run.lives = 0;
      endRun(app).catch(window.BCBSDCConsole.error);
    }
  }


function isFlyLikeBehavior(behavior) {
    return behavior === "screenFly" || behavior === "fastFly" || behavior === "glide";
  }


function ensureFlightState(enemy, behavior, playRect) {
    if (!enemy.flight || typeof enemy.flight !== "object") enemy.flight = {};
    const f = enemy.flight;
    const phase = Number(enemy.phase || 0);
    const fromLeft = enemy.spawnSide === "left" || (enemy.vx || 0) >= 0;
    f.fromLeft = typeof f.fromLeft === "boolean" ? f.fromLeft : fromLeft;
    f.speed = Math.max(40, Number(f.speed || Math.abs(enemy.vx || 120) || 120));
    f.targetVx = Number.isFinite(Number(f.targetVx)) ? Number(f.targetVx) : Number(enemy.vx || (f.fromLeft ? f.speed : -f.speed));
    f.targetVy = Number.isFinite(Number(f.targetVy)) ? Number(f.targetVy) : Number(enemy.vy || 0);
    f.turnTimer = Number.isFinite(Number(f.turnTimer)) ? Number(f.turnTimer) : 0.18;
    f.targetY = Number.isFinite(Number(f.targetY)) ? Number(f.targetY) : (playRect.y + playRect.h * 0.32);
    f.noiseA = Number(f.noiseA || (4.7 + Math.abs(Math.sin(phase)) * 3.4));
    f.noiseB = Number(f.noiseB || (3.4 + Math.abs(Math.cos(phase)) * 2.8));
    f.noiseX = Number(f.noiseX || (behavior === "fastFly" ? 170 : behavior === "glide" ? 70 : 115));
    f.noiseY = Number(f.noiseY || (behavior === "fastFly" ? 120 : behavior === "glide" ? 55 : 86));
    f.burst = Number(f.burst || (behavior === "fastFly" ? 1.24 : behavior === "glide" ? 0.78 : 1.0));
    f.maxAge = Number(f.maxAge || (behavior === "fastFly" ? 7.2 : behavior === "glide" ? 10.5 : 8.8));
    f.flutterDir = Number(f.flutterDir || (enemy.vx >= 0 ? 1 : -1));
    return f;
  }


function pickFlightImpulse(enemy, behavior, playRect) {
    const f = ensureFlightState(enemy, behavior, playRect);
    const base = Math.max(38, f.speed || Math.abs(enemy.vx || 120));
    const forward = f.fromLeft ? 1 : -1;
    const canReverse = behavior !== "fastFly" || Math.random() < 0.18;
    const direction = canReverse && Math.random() < (behavior === "glide" ? 0.32 : 0.20) ? -forward : forward;
    const burstMul = behavior === "fastFly" ? 1.05 + Math.random() * 0.72 : behavior === "glide" ? 0.50 + Math.random() * 0.42 : 0.72 + Math.random() * 0.58;
    const verticalBandTop = playRect.y + playRect.h * (behavior === "glide" ? 0.15 : 0.10);
    const verticalBandBottom = playRect.y + playRect.h * (behavior === "fastFly" ? 0.62 : 0.72);
    f.targetY = verticalBandTop + Math.random() * Math.max(40, verticalBandBottom - verticalBandTop);
    f.targetVx = direction * base * burstMul;
    f.targetVy = (f.targetY - Number(enemy.y || f.targetY)) * (behavior === "fastFly" ? 1.12 : behavior === "glide" ? 0.54 : 0.82);
    f.turnTimer = behavior === "fastFly" ? 0.22 + Math.random() * 0.52 : behavior === "glide" ? 0.72 + Math.random() * 1.15 : 0.34 + Math.random() * 0.86;
  }


function updateFlyBrain(enemy, dt, playRect, behavior) {
    const f = ensureFlightState(enemy, behavior, playRect);
    f.turnTimer -= dt;
    if (f.turnTimer <= 0) pickFlightImpulse(enemy, behavior, playRect);

    const steer = behavior === "fastFly" ? 6.8 : behavior === "glide" ? 2.7 : 4.5;
    const t = Number(enemy.age || 0) + Number(enemy.phase || 0);
    const noiseX = Math.sin(t * f.noiseA) * f.noiseX * dt;
    const noiseY = Math.cos(t * f.noiseB) * f.noiseY * dt;
    const targetVy = Number(f.targetVy || 0) + noiseY;
    const targetVx = Number(f.targetVx || 0) + noiseX;

    enemy.vx += (targetVx - Number(enemy.vx || 0)) * Math.min(1, dt * steer);
    enemy.vy += (targetVy - Number(enemy.vy || 0)) * Math.min(1, dt * steer * 0.82);

    const top = playRect.y + 26;
    const bottom = playRect.y + playRect.h * 0.76;
    if (enemy.y < top) enemy.vy += (top - enemy.y) * dt * 5.0;
    if (enemy.y > bottom) enemy.vy -= (enemy.y - bottom) * dt * 4.6;
    enemy.windShear = Math.max(0, Number(enemy.windShear || 0) - dt * 1.4);
    enemy.windSpin = Number(enemy.windSpin || 0) * Math.max(0, 1 - dt * 1.8);
  }


function updateFlutterBrain(enemy, dt, playRect) {
    const f = ensureFlightState(enemy, "flutterFall", playRect);
    f.turnTimer -= dt;
    if (f.turnTimer <= 0) {
      f.flutterDir = Math.random() < 0.5 ? -1 : 1;
      f.targetVx = f.flutterDir * (28 + Math.random() * 74);
      f.turnTimer = 0.18 + Math.random() * 0.52;
    }
    const t = Number(enemy.age || 0) + Number(enemy.phase || 0);
    const noise = Math.sin(t * Number(f.noiseA || 6.8)) * Number(f.noiseX || 58);
    enemy.vx += ((Number(f.targetVx || 0) + noise) - Number(enemy.vx || 0)) * Math.min(1, dt * 3.7);
    enemy.windShear = Math.max(0, Number(enemy.windShear || 0) - dt * 1.4);
    enemy.windSpin = Number(enemy.windSpin || 0) * Math.max(0, 1 - dt * 1.8);
  }


function updateEnemies(app, dt, playRect) {
    if (!app.run?.active || app.run.paused || app.run.gameOver || !playRect) return;

    const enemies = app.combat.enemies || [];
    let writeIndex = 0;

    for (let i = 0; i < enemies.length; i += 1) {
      const enemy = enemies[i];

      enemy.age = (enemy.age || 0) + dt;

      const behavior = enemy.behavior || "fall";
      const phase = enemy.phase || 0;
      const amp = Number(enemy.amplitude || 12);

      if (isFlyLikeBehavior(behavior)) {
        updateFlyBrain(enemy, dt, playRect, behavior);
        enemy.x += Number(enemy.vx || 0) * dt;
        enemy.y += Number(enemy.vy || 0) * dt;
        if (behavior === "glide") enemy.vx *= Math.max(0.78, 1 - dt * 0.09);
      } else if (behavior === "silkDescend") {
        enemy.x += Math.sin(enemy.age * 1.9 + phase) * 12 * dt + enemy.vx * dt;
        enemy.y += enemy.vy * dt;
        enemy.vx *= Math.max(0, 1 - dt * 0.85);
      } else if (behavior === "flutterFall") {
        updateFlutterBrain(enemy, dt, playRect);
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt + Math.sin(enemy.age * 7.1 + phase) * 8 * dt;
        enemy.vx *= Math.max(0, 1 - dt * 0.25);
      } else if (behavior === "heavyFall" || behavior === "heavyClusterFall") {
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
        enemy.vx *= Math.max(0, 1 - dt * 1.2);
        enemy.windShear = Math.max(0, Number(enemy.windShear || 0) - dt * 1.6);
      } else if (behavior === "bossHover") {
        const centerX = playRect.x + playRect.w * 0.5;
        const targetY = playRect.y + Math.max(84, playRect.h * 0.2);
        enemy.x += (centerX - (enemy.x || centerX)) * Math.min(1, dt * 1.35) + Math.sin(enemy.age * 1.8) * 42 * dt;
        enemy.y += (targetY - (enemy.y || targetY)) * Math.min(1, dt * 1.25) + Math.sin(enemy.age * 2.6) * 18 * dt;
        enemy.hurtTimer = Math.max(0, Number(enemy.hurtTimer || 0) - dt);
        if (enemy.isDying) {
          enemy.deadTimer = Math.max(0, Number(enemy.deadTimer || 0) - dt);
          if (enemy.deadTimer <= 0) continue;
        }
      } else {
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
        enemy.vx *= Math.max(0, 1 - dt * 0.6);
      }

      const hitCfg = window.CONFIG?.MOBILE?.hitbox || {};
      const mobile = !!app?.device?.isMobile;
      const podW = app.net.w * (mobile ? Math.max(0.25, Number(hitCfg.enemyPodWidthMul || 0.58)) : 0.84);
      const podH = app.net.h * (mobile ? Math.max(0.35, Number(hitCfg.enemyPodHeightMul || 0.70)) : 1.24);
      const collideX = Math.abs(enemy.x - app.net.x) < (enemy.size * 0.5 + podW * 0.5);
      const collideY = Math.abs(enemy.y - app.net.y) < (enemy.size * 0.5 + podH * 0.5);

      if (collideX && collideY) {
        damagePlayer(app, 1, enemy);
        spawnImpact(app, enemy.x, enemy.y, enemy.color || "#FF3B3B", 0.8);
        continue;
      }

      const flyLike = isFlyLikeBehavior(behavior);
      if (enemy.y - enemy.size > playRect.y + playRect.h + 90) continue;
      if (flyLike) {
        const maxAge = Number(enemy.flight?.maxAge || 11);
        const outside = enemy.x < playRect.x - 180 || enemy.x > playRect.x + playRect.w + 180;
        if (outside && enemy.age > Math.min(1.4, maxAge * 0.28)) continue;
        if (enemy.age > maxAge + 2.5) continue;
      }

      enemies[writeIndex++] = enemy;
    }

    enemies.length = writeIndex;
    app.combat.enemies = enemies;
  }



  global.BCBSDCEnemySystem = Object.freeze({
    damagePlayer,
    updateEnemies
  });
})(window);
