// game/progression.js
// Phase 5: progression helpers, boss-level schedule and UV time-slow.
(function (global) {
  "use strict";
  const runtime = global.BCBSDCGameRuntime = global.BCBSDCGameRuntime || {};

const DEFAULT_ARCADE_BOSS_LEVELS = [13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123];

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

/**
 * Aktiviert den UV-Laser-Time-Slow-Effekt.
 *
 * durationMs:
 * Laufzeit in echter Zeit, Standard 10 Sekunden.
 *
 * scale:
 * Gameplay-Zeitmultiplikator.
 * 0.35 = Gegner/Drops/Projektile laufen mit 35 % Geschwindigkeit.
 */
function triggerUvLaserTimeSlow(app, durationMs = 10000, scale = 0.30) {
  app.fx = app.fx || {};

  /**
   * performance.now() genau einmal lesen.
   * Dadurch sind startedAt und until garantiert konsistent.
   */
  const now = performance.now();
  const safeDurationMs = Math.max(1, Number(durationMs) || 10000);
  const safeScale = Math.max(0.12, Math.min(1, Number(scale) || 0.30));
  const currentScale = Number.isFinite(app.timeScale) ? app.timeScale : 1;

  /**
   * Weicher TimeSlow-State.
   * app.timeScale wird hier NICHT mehr hart gesetzt.
   * updateTimeSlow() faehrt currentScale/intensity weich ein und aus.
   */
  app.fx.timeSlow = {
    active: true,
    startedAt: now,
    until: now + safeDurationMs,
    durationMs: safeDurationMs,
    scale: safeScale,
    currentScale,
    intensity: 0,
    fadeInMs: 260,
    fadeOutMs: 1450
  };

  app.fx.timeSlowIntensity = 0;

  /**
   * Visuelle Zusatz-FX bewusst gedeckelt.
   * Hohe Chroma-/Shake-Werte killen auf schwachen Geraeten FPS.
   */
  app.fx.chroma = Math.max(app.fx.chroma || 0, 0.12);
  app.fx.screenShake = Math.max(app.fx.screenShake || 0, 0.22);

  if (app.debug?.logFx || app.state?.debugFx) {
    window.BCBSDCConsole.log("[UV LASER] TimeSlow gestartet:", {
      durationMs: safeDurationMs,
      scale: safeScale
    });
  }
}

/**
 * Aktualisiert den UV-Laser-Time-Slow-State.
 *
 * Wichtig:
 * Diese Funktion benutzt performance.now() und nicht dt fuer die echte Laufzeit.
 * Der sichtbare Zeitfaktor selbst wird aber weich mit dt gerampt.
 */
function updateTimeSlow(app, dt = 0) {
  const fx = app.fx || (app.fx = {});
  const slow = fx.timeSlow;
  const safeDt = Math.max(0, Math.min(0.05, Number(dt) || 0));

  /**
   * Falls timeSlow aus Altcode noch eine Zahl ist,
   * wird sie hier als nicht aktiv behandelt.
   */
  if (!slow || typeof slow !== "object" || !slow.active) {
    const current = Number.isFinite(app.timeScale) ? app.timeScale : 1;
    app.timeScale = current + (1 - current) * Math.min(1, safeDt * 10);
    if (Math.abs(app.timeScale - 1) < 0.001) app.timeScale = 1;
    fx.timeSlowIntensity = 0;
    return;
  }

  const now = performance.now();
  const elapsedMs = Math.max(0, now - (slow.startedAt || now));
  const remainingMs = Math.max(0, slow.until - now);
  const targetScale = Number.isFinite(slow.scale) ? slow.scale : 0.42;
  const fadeInMs = Math.max(1, Number(slow.fadeInMs) || 260);
  const fadeOutMs = Math.max(1, Number(slow.fadeOutMs) || 1450);
  const fadeIn = Math.min(1, elapsedMs / fadeInMs);
  const fadeOut = Math.min(1, remainingMs / fadeOutMs);
  const intensity = Math.max(0, Math.min(1, fadeIn, fadeOut));

  /**
   * Effekt abgelaufen: nicht hart springen, sondern neutral auslaufen lassen.
   */
  if (remainingMs <= 0 || intensity <= 0.0001) {
    slow.active = false;
    slow.intensity = 0;
    slow.until = 0;
    fx.timeSlowIntensity = 0;
    app.timeScale += (1 - app.timeScale) * Math.min(1, safeDt * 10);
    if (Math.abs(app.timeScale - 1) < 0.001) app.timeScale = 1;
    return;
  }

  slow.intensity = intensity;
  fx.timeSlowIntensity = intensity;

  /**
   * Gameplay-Zeit weich skalieren.
   * Keine harte Umschaltung auf 0.35 mehr.
   */
  const desiredScale = 1 - (1 - targetScale) * intensity;
  const current = Number.isFinite(slow.currentScale)
    ? slow.currentScale
    : (Number.isFinite(app.timeScale) ? app.timeScale : 1);
  const follow = Math.min(1, safeDt * 9);
  slow.currentScale = current + (desiredScale - current) * follow;
  app.timeScale = Math.max(0.12, Math.min(1, slow.currentScale));
}

/**
 * Gibt den Gameplay-dt zurück.
 *
 * rawDt:
 * echte Framezeit.
 *
 * gameDt:
 * verlangsamte Gameplay-Zeit.
 */
function getScaledGameDt(app, rawDt) {
  const uvScale = Number.isFinite(app.timeScale) ? app.timeScale : 1;
  const cinematicScale = Number.isFinite(app.fx?.cinematicTimeScale)
    ? app.fx.cinematicTimeScale
    : 1;
  const minScale = app.fx?.cinematicFreezeGameplay ? 0 : 0.12;
  const scale = Math.max(minScale, Math.min(1, uvScale, cinematicScale));
  return rawDt * scale;
}

/**
 * Für andere Module global verfügbar machen.
 *
 * Damit kannst du den Effekt z. B. aus Systems/Waffenlogik starten mit:
 * window.triggerUvLaserTimeSlow(app, 10000, 0.30);
 */
window.triggerUvLaserTimeSlow = triggerUvLaserTimeSlow;
window.BudTriggerUvLaserTimeSlow = triggerUvLaserTimeSlow;

  Object.assign(runtime, {
    getArcadeBossLevels,
    triggerUvLaserTimeSlow,
    updateTimeSlow,
    getScaledGameDt
  });

  global.BCBSDCProgression = {
    getCampaignMission(level) { return global.Systems?.getCampaignMission?.(level) || null; },
    get campaignLevel() { return Number(global.BCBSDCAppState?.campaignLevel || 1); },
    getArcadeBossLevels,
    triggerUvLaserTimeSlow,
    getScaledGameDt
  };

})(window);
