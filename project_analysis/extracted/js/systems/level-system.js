// level-system
(function attachlevelsystem(global) {
  "use strict";

  /**
   * Run timers, level progression, difficulty, buffs and periodic backend pings
   * Auto-split from the former monolithic systems.js.
   */

  function playArcadeSFX(...args) { return global.BCBSDCSystemCore?.playArcadeSFX?.(...args); }
  function rotateArcadeParallaxAfterBoss(...args) { return global.BCBSDCSystemCore?.rotateArcadeParallaxAfterBoss?.(...args); }
  function callModule(moduleName, fnName, args) {
    const fn = global[moduleName]?.[fnName];
    if (typeof fn === "function") return fn(...args);
    return global.Systems?.[fnName]?.(...args);
  }
  function queueArcadeBossEncounter(...args) { return callModule("BCBSDCBossSystem", "queueArcadeBossEncounter", args); }
  function spawnImpact(...args) { return callModule("BCBSDCFxSystem", "spawnImpact", args); }
  function spawnShockwave(...args) { return callModule("BCBSDCFxSystem", "spawnShockwave", args); }
  function spawnFlash(...args) { return callModule("BCBSDCFxSystem", "spawnFlash", args); }
  function spawnFloatText(...args) { return callModule("BCBSDCFxSystem", "spawnFloatText", args); }
  function triggerSplashEvent(...args) { return callModule("BCBSDCFxSystem", "triggerSplashEvent", args); }
  function resetCombo(...args) { return callModule("BCBSDCScoringSystem", "resetCombo", args); }
  function playLevelIntroForParallaxShift(app, shift) {
    if (!app?.run || !shift?.changed || app.run.campaignMode || app.run.gameOver) return false;
    const mode = String(app.gameMode || app.run.mode || "arcade").toLowerCase();
    if (mode !== "arcade") return false;
    if (app.run.levelIntroActive || app.run.bossIntroPreparing || app.run.bossIntroActive || app.run.arcadeBossTransitionActive) return false;
    const key = `${shift.levelBeforeUp || 0}:${shift.nextIndex || 0}:${shift.nextSrc || ""}`;
    if (app.run.levelParallaxIntroLastKey === key) return false;
    const play = global.CombatSystem?.playNextRunIntro;
    if (typeof play !== "function") return false;

    const levelReached = Math.max(1, Math.floor(Number(shift.levelReached || 0)) || (Math.floor(Number(shift.levelBeforeUp || 0)) + 1));
    const stageEpisode = Math.max(2, Math.floor(Number(shift.nextSlot || shift.episode || shift.nextIndex || 2)));

    app.run.levelParallaxIntroLastKey = key;
    app.run.arcadeStageTransitionLevelScheduled = levelReached;
    app.run.arcadeStageTransitionTargetSlot = stageEpisode;
    app.run.levelIntroActive = true;
    app.run.paused = true;
    app.fx = app.fx || {};
    app.fx.cinematicFreezeGameplay = true;
    app.fx.cinematicTimeScale = 0;

    play(app, () => {
      try {
        if (global.SpawnerSystem?.beginArcadeEpisode) {
          global.SpawnerSystem.beginArcadeEpisode(app, stageEpisode, { clearDrops: true, clearEnemies: true, clearProjectiles: true });
        } else if (global.SpawnerSystem?.resetSpawnerAfterParallaxShift) {
          global.SpawnerSystem.resetSpawnerAfterParallaxShift(app, { clearDrops: true, clearEnemies: true, clearProjectiles: true });
        }
      } catch (error) {
        window.BCBSDCConsole?.warn?.("[LEVEL] arcade stage escalation failed", error);
      }
      app.run.arcadeStageTransitionLevelHandled = levelReached;
      app.run.arcadeStageTransitionLevelScheduled = 0;
      app.run.paused = false;
      app.run.levelIntroActive = false;
      app.fx.cinematicFreezeGameplay = false;
      app.fx.cinematicTimeScale = 1;
    }, {
      episode: stageEpisode,
      parallaxSrcOverride: shift.nextSrc,
      parallaxSlot: shift.nextSlot || stageEpisode,
      levelReached
    });
    return true;
  }
  function getCampaignMaxMission(...args) { return global.BCBSDCMissionSystem?.getCampaignMaxMission?.(...args) || 130; }
  function refreshMissionStatus(...args) { return global.BCBSDCMissionSystem?.refreshMissionStatus?.(...args); }
  function completeCampaignMission(...args) { return global.BCBSDCMissionSystem?.completeCampaignMission?.(...args); }

function updateTimers(app, dt) {
	const playRect = app?.playRect;
	if (!playRect) return;
    if (!app.run) return;

    app.run.elapsed += dt;
    app.run.eventTimer += dt;

    /**
     * Level-Up alle 30 Sekunden.
     * nextLevelAt kann angepasst werden für schnellere/langsamere Progression.
     */
    if (app.run.elapsed >= app.run.nextLevelAt) {
      const levelBeforeUp = app.run.level;
      app.run.level += 1;
	  playArcadeSFX("uplevel", 0.85);
      const arcadeRules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
      const levelStepMul = Math.max(0.45, Number(arcadeRules.difficultyLevelStepMul || 1));
      const levelStep = (32 + Math.min(8, Math.max(0, app.run.level - 2) * 0.45)) * levelStepMul;
      app.run.nextLevelAt += levelStep;
      const arcadeVariant = global.BCBSDCArcadeModes?.resolve?.(app);
      const classicArcade = !arcadeVariant || arcadeVariant.key === "classic";
      const parallaxShift = classicArcade ? rotateArcadeParallaxAfterBoss(app, levelBeforeUp, { deferApply: true }) : null;
      if (parallaxShift?.changed) {
        playLevelIntroForParallaxShift(app, parallaxShift);
      }
      if (classicArcade) queueArcadeBossEncounter(app, app.run.level);

      spawnImpact(app, app.net.x, app.net.y - 8, "#FFD700", 1.2);
      spawnShockwave(app, app.net.x, app.net.y - 40, "#FFD700", 140, 3);
      spawnFlash(app, "rgba(255,215,0,0.18)", 0.18, 0.22, "screen");
      spawnFloatText(app, app.net.x, app.net.y - 72, `LEVEL ${app.run.level}`, "#FFD700", 22);
	  const levelSplash = window.CONFIG?.RENDERER?.eventBanners?.levelUp || {};
	  triggerSplashEvent(app, "harvest", {
		  ...levelSplash,
		  text: `LEVEL ${app.run.level}`
		});
    }

    /**
     * Difficulty-Kurve:
     * - Level-Anteil: +0.18 pro Level
     * - Zeit-Anteil: +1 über 180 Sekunden
     */
    if (app.run.campaignMode) {
      const mission = Math.max(1, Math.min(getCampaignMaxMission(), Number(app.run.campaignLevel || 1)));
      app.run.difficulty = (app.run.missionDifficulty || 1) + (app.run.level - 1) * 0.12 + app.run.elapsed / 260 + mission / 220;
      refreshMissionStatus(app);
      completeCampaignMission(app);
    } else {
      const arcadeRules = global.BCBSDCArcadeModes?.spawnRules?.(app) || {};
      const levelMul = Math.max(0.5, Number(arcadeRules.difficultyLevelMul || 1));
      const timeMul = Math.max(0.5, Number(arcadeRules.difficultyTimeMul || 1));
      app.run.difficulty = 1 + (app.run.level - 1) * 0.16 * levelMul + (app.run.elapsed / 210) * timeMul;
    }

    /**
     * Server-Ping ist absichtlich grob getaktet.
     * Er dient nur als Zwischenstand gegen Abbruch/Datenverlust und nicht als
     * XP-/Highscore-Quelle. Das Backend throttelt zusätzlich auf 30 Sekunden.
     */
    app.run.serverPingTimer = (app.run.serverPingTimer || 0) + dt;
    if (app.run.serverPingTimer >= 30) {
      app.run.serverPingTimer = 0;
      if (window.BCBSDC_API?.pingRun) {
        window.BCBSDC_API.pingRun({
          clientDurationMs: Math.floor((app.run.elapsed || 0) * 1000),
          score: Math.floor(app.run.scoreTotal || 0),
          buds: Math.floor(app.run.scoreBuds || 0),
          kills: Math.floor(app.run.scoreKills || 0),
          level: Math.floor(app.run.level || 1),
          comboMax: Math.floor(app.run.comboMax || 0)
        }).catch(() => {});
      }
    }

    /**
     * Combo läuft nach 3 Sekunden ohne Treffer/Pickup aus.
     */
    if (app.run.combo > 0) {
      app.run.comboTimer -= dt;

      if (app.run.comboTimer <= 0) resetCombo(app, "timeout");
    }

    /**
     * Buff-Timer.
     * Alle Buffs laufen sekundengenau runter.
     */
    const buffs = app.combat?.activeBuffs;

    if (buffs) {
      const lockKey = app.boostLock?.key || "";

      buffs.vacMag = Math.max(0, (buffs.vacMag || 0) - dt);
      buffs.pestcontrol = Math.max(0, (buffs.pestcontrol || 0) - dt);
      buffs.rapidFire = Math.max(0, (buffs.rapidFire || 0) - dt);
      buffs.weaponBoost = Math.max(0, (buffs.weaponBoost || 0) - dt);
      buffs.systemClean = Math.max(0, (buffs.systemClean || 0) - dt);

      /**
       * Spezial-Boosts duerfen jetzt parallel sichtbar sein.
       * boostLock bleibt nur noch als optionaler Laufzeitmarker bestehen,
       * greift aber nicht mehr exklusiv in andere Buffs ein.
       */
      if (app.boostLock?.until && performance.now() >= app.boostLock.until) {
        app.boostLock = null;
      }
    }

    /**
     * Legacy-/Run-Shake, falls noch im Renderer genutzt.
     */
    app.run.shake = Math.max(0, (app.run.shake || 0) - dt * 24);
  }



  global.BCBSDCLevelSystem = Object.freeze({
    updateTimers,
    getCampaignMission: (...args) => global.BCBSDCMissionSystem?.getCampaignMission?.(...args)
  });
})(window);
