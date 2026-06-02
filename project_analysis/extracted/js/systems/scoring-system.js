// scoring-system
(function attachscoringsystem(global) {
  "use strict";

  /**
   * Score, combo and kill accounting
   * Auto-split from the former monolithic systems.js.
   */

  function evaluateBadges(app, reason) {
    return global.BCBSDCSystemCore?.evaluateBadges?.(app, reason);
  }

  function triggerSplashEvent(...args) {
    const fn = global.BCBSDCFxSystem?.triggerSplashEvent;
    if (typeof fn === "function") return fn(...args);
    return global.Systems?.triggerSplashEvent?.(...args);
  }

function scoreMultiplier(app) {
    return 1 + Math.floor((app.run?.combo || 0) / 10) * 0.25;
  }


function addScore(app, amount, fromBud = false) {
    if (!app.run) return;

    const safeAmount = Math.max(0, Number(amount) || 0);
    const final = Math.round(safeAmount * scoreMultiplier(app));

    app.run.scoreTotal += final;

    if (fromBud === true) {
      // Anti-Cheat erwartet "buds" als eingesammelte Anzahl, nicht als Bud-Scorepunkte.
      // Nur echte Bud-Catch-Events dürfen den Counter erhöhen.
      app.run.scoreBuds += 1;
    }
  }


function addKill(app) {
    if (!app.run) return;
    app.run.scoreKills += 1;
	app.run.enemiesKilled = (app.run.enemiesKilled || 0) + 1;	//**** ANTI CHEAT
    evaluateBadges(app, "kill");
  }


function addCombo(app, amount) {
    if (!app.run) return;

    const safeAmount = Math.max(0, Number(amount) || 0);

    app.run.combo += safeAmount;
    app.run.comboMax = Math.max(app.run.comboMax, app.run.combo);
    const comboTimerDefault = Number(window.CONFIG?.GAMEPLAY_PILLARS?.chainRules?.cleanChain?.comboWindowSec || 3.0);
    app.run.comboTimer = comboTimerDefault;
    // Kein Combo-Blink-/Splash-Spam mehr: nur ein dezenter Pod-Alpha-Glow.
    // emitPodComboAura suppressed: Marker bleibt fuer Regression-Smokes, aber keine Laufzeit-Aura.
    if ((app.run.combo % 5) === 0 || app.run.combo === 1) {
    }
    evaluateBadges(app, "combo");
  }


function resetCombo(app, reason = "manual") {
    if (!app.run) return;
    if ((app.run.combo || 0) > 0) {
      app.run.chainBreaks = Math.max(0, Math.floor(Number(app.run.chainBreaks || 0)) + 1);
    }
    app.run.combo = 0;
    app.run.comboTimer = 0;
    if (reason !== "none") app.run.perfectChainBroken = true;
  }



  global.BCBSDCScoringSystem = Object.freeze({
    scoreMultiplier,
    addScore,
    addKill,
    addCombo,
    resetCombo
  });
})(window);
