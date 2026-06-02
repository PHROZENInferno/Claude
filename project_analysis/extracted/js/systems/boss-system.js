// boss-system
(function attachbosssystem(global) {
  "use strict";

  /**
   * Arcade boss queue and boss cinematic helpers
   * Auto-split from the former monolithic systems.js.
   */

function getArcadeTransitionLevels(arcadeBossCfg = {}, missionBosses = {}) {
    const configured = Array.isArray(arcadeBossCfg.stageTransitionLevels) ? arcadeBossCfg.stageTransitionLevels : [];
    const stageLevels = configured.map((value) => Math.floor(Number(value))).filter((value) => Number.isFinite(value) && value > 0);
    if (stageLevels.length) return Array.from(new Set(stageLevels)).sort((a, b) => a - b);
    return Object.keys(missionBosses || {}).map((value) => Math.floor(Number(value))).filter((value) => Number.isFinite(value) && value > 0).sort((a, b) => a - b);
  }

function queueArcadeBossEncounter(app, level) {
    if (!app?.run || app.run.campaignMode) return false;
    if (window.BCBSDCArcadeModes?.spawnRules?.(app)?.allowEnemies === false) return false;
    const safeLevel = Math.floor(Number(level || 0));
    const bossCfg = window.CONFIG?.BOSSES || {};
    const arcadeBossCfg = bossCfg.arcade || {};
    const missionBosses = bossCfg.missions || {};
    const arcadeBossesEnabled = arcadeBossCfg.enabled !== false;

    if (!arcadeBossesEnabled && arcadeBossCfg.transitionInsteadOfBoss !== false) {
      const transitionLevels = getArcadeTransitionLevels(arcadeBossCfg, missionBosses);
      const transitionIndex = transitionLevels.indexOf(safeLevel);
      if (transitionIndex < 0) return false;
      if (Math.floor(Number(app.run.arcadeStageTransitionLevelScheduled || 0)) === safeLevel) return false;
      if (Math.floor(Number(app.run.arcadeStageTransitionLevelHandled || 0)) === safeLevel) return false;

      const episode = Math.max(2, transitionIndex + 2);
      const bossKey = missionBosses[safeLevel]
        || bossCfg.arcadeEpisodeBosses?.[episode]
        || bossCfg.arcadeEpisodeBosses?.[String(episode)]
        || "shieldBug";

      app.run.bossLevelQueue = app.run.bossLevelQueue || {};
      const queueKey = `${bossKey}:${safeLevel}:stage${episode}`;
      if (app.run.bossLevelQueue[queueKey]) return false;
      app.run.bossLevelQueue[queueKey] = true;
      app.run.arcadeBossSkipped = app.run.arcadeBossSkipped || {};
      app.run.arcadeBossSkipped[queueKey] = true;
      if (window.CombatSystem?.skipArcadeBossLevelTransition) {
        return window.CombatSystem.skipArcadeBossLevelTransition(app, { level: safeLevel, bossKey, episode });
      }
      window.SpawnerSystem?.beginArcadeEpisode?.(app, episode, { clearDrops: true, clearEnemies: true, clearProjectiles: true });
      return true;
    }

    const bossKey = missionBosses[safeLevel];
    if (!bossKey) return false;

    app.run.bossLevelQueue = app.run.bossLevelQueue || {};
    const queueKey = `${bossKey}:${safeLevel}`;
    if (app.run.bossLevelQueue[queueKey]) return false;
    app.run.bossLevelQueue[queueKey] = true;

    app.run.pendingBossIntroVideo = bossKey;
    try {
      window.SpawnerSystem?.primeBossEncounterMedia?.(app, bossKey);
      // Audio unlock is owned by system.userGesture; boss media only primes assets here.
    } catch (_) {}
    return true;
  }


function playBossDefeatFinalVideo(app, bossKey) {
    if (!app?.run || typeof document === "undefined") return false;
    const key = String(bossKey || "").trim();
    if (!key) return false;
    const sources = { bugBuddy: "assets/vid/vid_boss-bugbuddy-final.mp4" };
    const src = sources[key];
    if (!src) return false;

    app.run.bossFinalVideoShown = app.run.bossFinalVideoShown || {};
    if (app.run.bossFinalVideoShown[key]) return false;
    app.run.bossFinalVideoShown[key] = true;

    app.fx = app.fx || {};
    app.fx.cinematicFreezeGameplay = true;
    app.fx.cinematicTimeScale = 0;
    app.fx.blur = Math.max(app.fx.blur || 0, 4);

    const overlay = document.createElement("div");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.zIndex = "90";
    overlay.style.background = "rgba(0,0,0,0.65)";
    overlay.style.opacity = "0";
    overlay.style.transition = "opacity 300ms ease";

    const video = document.createElement("video");
    if (global.BCBSDCVideoGuard?.configure) {
      global.BCBSDCVideoGuard.configure(video, { src, muted: true, autoplay: true, preload: "auto" });
    } else {
      video.setAttribute("playsinline", "true");
      video.setAttribute("webkit-playsinline", "true");
      video.preload = "auto";
      video.autoplay = true;
      video.muted = true;
      video.defaultMuted = true;
      video.controls = false;
      video.playsInline = true;
      video.src = src;
    }
    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "cover";
    overlay.appendChild(video);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => { overlay.style.opacity = "1"; });

    let cleared = false;
    let watchdog = 0;
    let stopVideoGuard = null;
    const scheduleWatchdog = (durationMs) => {
      clearTimeout(watchdog);
      const safeDuration = Math.max(12000, Number(durationMs) || 0);
      watchdog = setTimeout(() => {
        app.run.bossFinalVideoTimedOut = true;
        clear();
      }, safeDuration + 1800);
    };
    const clear = () => {
      if (cleared) return;
      cleared = true;
      clearTimeout(watchdog);
      if (stopVideoGuard) {
        const stop = stopVideoGuard;
        stopVideoGuard = null;
        stop();
      }
      app.fx.cinematicFreezeGameplay = false;
      app.fx.cinematicTimeScale = 1;
      app.fx.blur = Math.max(0, (app.fx.blur || 0) - 4);
      try {
        video.pause();
        video.removeAttribute("src");
        video.load?.();
      } catch (_) {}
      overlay.style.opacity = "0";
      setTimeout(() => overlay.remove(), 420);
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
        label: "boss-final",
        maxMs: 45000,
        stallMs: 6500,
        durationPadMs: 1800,
        onFinish: (reason) => {
          if (reason === "timeout" || reason === "stalled") app.run.bossFinalVideoTimedOut = true;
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
    return true;
  }



  global.BCBSDCBossSystem = Object.freeze({
    queueArcadeBossEncounter,
    playBossDefeatFinalVideo
  });
})(window);
