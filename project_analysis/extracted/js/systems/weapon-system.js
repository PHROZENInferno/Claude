// weapon-system
(function attachweaponsystem(global) {
  "use strict";

  /**
   * Weapon decay, downgrade and timer management
   * Auto-split from the former monolithic systems.js.
   */

  function playArcadeSFX(...args) { return global.BCBSDCSystemCore?.playArcadeSFX?.(...args); }
  function callFx(fnName, args) {
    const fn = global.BCBSDCFxSystem?.[fnName];
    if (typeof fn === "function") return fn(...args);
    return global.Systems?.[fnName]?.(...args);
  }
  function spawnFloatText(...args) { return callFx("spawnFloatText", args); }
  function spawnImpact(...args) { return callFx("spawnImpact", args); }
  function spawnParticles(...args) { return callFx("spawnParticles", args); }
  function addScreenShake(...args) { return callFx("addScreenShake", args); }

function getWeaponDegradeConfig() {
    const cfg = global.CONFIG?.WEAPON_DEGRADE || {};
    const brackets = Array.isArray(cfg.brackets) ? cfg.brackets : [];
    return {
      enabled: cfg.enabled !== false,
      minLevel: Math.max(0, Math.min(15, Math.floor(Number(cfg.minLevel ?? 1)))),
      hitChance: Math.max(0, Math.min(1, Number(cfg.hitChance ?? 0.14))),
      hitCooldown: Math.max(0.3, Number(cfg.hitCooldown ?? 4.0)),
      maxLossPerHit: Math.max(1, Math.floor(Number(cfg.maxLossPerHit ?? 1))),
      maxLossPerDecayTick: Math.max(1, Math.floor(Number(cfg.maxLossPerDecayTick ?? 1))),
      brackets
    };
  }


function getWeaponTimerWindow(level) {
    const cfg = getWeaponDegradeConfig();
    const lv = Math.max(0, Math.min(15, Math.floor(Number(level) || 0)));
    for (const bracket of cfg.brackets) {
      const min = Math.max(0, Math.floor(Number(bracket?.minLevel ?? 0)));
      const max = Math.max(min, Math.floor(Number(bracket?.maxLevel ?? 15)));
      if (lv >= min && lv <= max) {
        return {
          weaponTimer: Math.max(3, Number(bracket.weaponTimer ?? 24)),
          downgradeTimer: Math.max(1.5, Number(bracket.downgradeTimer ?? 6))
        };
      }
    }
    return { weaponTimer: 24, downgradeTimer: 6 };
  }


function refreshWeaponDecay(app, { allowUpgrade = true, source = "drop" } = {}) {
    if (!app?.combat) return;
    const cfg = getWeaponDegradeConfig();
    if (!cfg.enabled) return;
    const current = Math.max(0, Math.min(15, Math.floor(Number(app.combat.weaponLevel || 0))));
    const hadWeaponTimer = app.combat.weaponTimerActive === true;
    const hadDowngradeTimer = app.combat.downgradeTimerActive === true;

    if (current <= 0 && allowUpgrade) {
      app.combat.weaponLevel = 1;
    } else if (allowUpgrade && hadWeaponTimer) {
      app.combat.weaponLevel = Math.min(15, current + 1);
    }

    const nextLevel = Math.max(0, Math.min(15, Math.floor(Number(app.combat.weaponLevel || 0))));
    if (allowUpgrade && nextLevel > current) {
      const isFirstUpgradeToLevelOne = current <= 0 && nextLevel === 1;
      if (!isFirstUpgradeToLevelOne) playArcadeSFX('transform', 0.9);
      // Audio unlock is owned by system.userGesture; transform SFX queues/no-ops until unlocked.
    }
    const timerWindow = getWeaponTimerWindow(nextLevel);
    app.combat.weaponTimer = timerWindow.weaponTimer;
    app.combat.weaponTimerActive = nextLevel >= 1;
    app.combat.downgradeTimer = 0;
    app.combat.downgradeTimerActive = false;
    app.combat.weaponDropResult = source === "combo" ? "combo" : (hadDowngradeTimer ? "saved" : (allowUpgrade ? "up" : "steady"));
    app.combat.weaponDecayTimer = app.combat.weaponTimer;
    app.combat.weaponHitDowngradeCooldown = Math.max(0, app.combat.weaponHitDowngradeCooldown || 0);
    app.combat.weaponLastDropAt = app.run?.elapsed || 0;
  }


function degradeWeaponLevel(app, reason = "decay", loss = 1) {
    if (!app?.combat || !app?.run || app.run.gameOver) return false;

    const cfg = getWeaponDegradeConfig();
    if (!cfg.enabled) return false;

    const current = Math.max(0, Math.min(15, Math.floor(Number(app.combat.weaponLevel || 0))));
    if (current <= cfg.minLevel) return false;

    const next = Math.max(cfg.minLevel, current - Math.max(1, Math.floor(Number(loss) || 1)));
    if (next === current) return false;

    app.combat.weaponLevel = next;
    app.combat.weaponTransform = Math.max(app.combat.weaponTransform || 0, 0.82);
    app.combat.weaponLastDegradeAt = app.run.elapsed || 0;
    app.combat.weaponDegradeFlash = 1;
    app.run.weaponDowngrades = (app.run.weaponDowngrades || 0) + (current - next);

    const label = reason === "hit" ? `WEAPON HIT ${next}` : `WEAPON DECAY ${next}`;
    const color = reason === "hit" ? "#ff8a2a" : "#ffbf3a";
    spawnFloatText(app, app.net.x, app.net.y - 78, label, color, 18);
    spawnImpact(app, app.net.x, app.net.y - 18, color, 0.95);
    spawnParticles(app, app.net.x, app.net.y - 18, color, reason === "hit" ? 14 : 10, 0.85);
    addScreenShake(app, reason === "hit" ? 8 : 4);
    playArcadeSFX("drop", reason === "hit" ? 0.58 : 0.42);

    return true;
  }


function maybeDowngradeWeaponOnHit(app) {
    if (!app?.combat || !app?.run) return false;

    const cfg = getWeaponDegradeConfig();
    if (!cfg.enabled) return false;
    if ((app.combat.weaponLevel || 0) <= cfg.minLevel) return false;
    if ((app.combat.weaponHitDowngradeCooldown || 0) > 0) return false;

    app.combat.weaponHitDowngradeCooldown = cfg.hitCooldown;

    if (Math.random() >= cfg.hitChance) return false;
    return degradeWeaponLevel(app, "hit", cfg.maxLossPerHit);
  }


function updateWeaponDegrade(app, dt) {
    if (!app?.combat || !app?.run || !app.run.active || app.run.paused || app.run.gameOver) return;

    const cfg = getWeaponDegradeConfig();
    if (!cfg.enabled) return;

    app.combat.weaponHitDowngradeCooldown = Math.max(0, (app.combat.weaponHitDowngradeCooldown || 0) - dt);
    app.combat.weaponDegradeFlash = Math.max(0, (app.combat.weaponDegradeFlash || 0) - dt * 2.4);

    if ((app.combat.weaponLevel || 0) <= 0) {
      app.combat.weaponTimer = 0;
      app.combat.downgradeTimer = 0;
      app.combat.weaponTimerActive = false;
      app.combat.downgradeTimerActive = false;
      app.combat.weaponDecayTimer = 0;
      return;
    }

    if (app.combat.weaponTimerActive) {
      app.combat.weaponTimer = Math.max(0, Number(app.combat.weaponTimer || 0) - dt);
      app.combat.weaponDecayTimer = app.combat.weaponTimer;
      if (app.combat.weaponTimer <= 0) {
        const window = getWeaponTimerWindow(app.combat.weaponLevel || 1);
        app.combat.weaponTimer = 0;
        app.combat.weaponTimerActive = false;
        app.combat.downgradeTimer = window.downgradeTimer;
        app.combat.downgradeTimerActive = true;
      }
      return;
    }

    if (app.combat.downgradeTimerActive) {
      app.combat.downgradeTimer = Math.max(0, Number(app.combat.downgradeTimer || 0) - dt);
      if (app.combat.downgradeTimer <= 0) {
        app.combat.downgradeTimer = 0;
        app.combat.downgradeTimerActive = false;
        const current = Math.max(0, Math.min(15, Math.floor(Number(app.combat.weaponLevel || 0))));
        const canDrop = current > cfg.minLevel;
        const changed = canDrop ? degradeWeaponLevel(app, "decay", cfg.maxLossPerDecayTick) : false;
        const window = getWeaponTimerWindow(app.combat.weaponLevel || cfg.minLevel);
        app.combat.weaponTimer = changed || (app.combat.weaponLevel || 0) >= 1 ? window.weaponTimer : 0;
        app.combat.weaponTimerActive = (app.combat.weaponLevel || 0) >= 1;
        app.combat.weaponDecayTimer = app.combat.weaponTimer;
      }
    }
  }



  global.BCBSDCWeaponSystem = Object.freeze({
    getWeaponDegradeConfig,
    getWeaponTimerWindow,
    refreshWeaponDecay,
    degradeWeaponLevel,
    maybeDowngradeWeaponOnHit,
    updateWeaponDegrade
  });
})(window);
