// anticheat-system
(function attachanticheatsystem(global) {
  "use strict";

  /**
   * Local score validation, highscore eligibility and submit bridge
   * Auto-split from the former monolithic systems.js.
   */

function validateScorePayload(p) {
  const flags = [];

  const score = Number(p.score) || 0;
  const buds = Number(p.buds) || 0;
  const kills = Number(p.kills) || 0;
  const level = Number(p.level) || 1;
  const timeMs = Number(p.timeMs) || 0;
  const comboMax = Number(p.comboMax) || 0;
  const shotsFired = Number(p.shotsFired) || 0;
  const hitsLanded = Number(p.hitsLanded) || 0;
  const dropsCollected = Number(p.dropsCollected) || 0;
  const enemiesKilled = Number(p.enemiesKilled) || 0;

  const seconds = timeMs / 1000;

  if (timeMs < 3000) flags.push("RUN_TOO_SHORT");
  if (score < 0) flags.push("NEGATIVE_SCORE");
  if (score > seconds * 900) flags.push("SCORE_PER_SECOND_TOO_HIGH");
  if (buds > score) flags.push("BUDS_GREATER_THAN_SCORE");
  if (kills !== enemiesKilled) flags.push("KILL_MISMATCH");
  if (hitsLanded > shotsFired * 3) flags.push("IMPOSSIBLE_HIT_RATE");
  if (comboMax > dropsCollected + enemiesKilled + 5) flags.push("IMPOSSIBLE_COMBO");
  if (level > 1 + Math.floor(seconds / 25) + 2) flags.push("LEVEL_TOO_HIGH");
  if (dropsCollected > seconds * 12) flags.push("DROPS_PER_SECOND_TOO_HIGH");
  if (enemiesKilled > seconds * 6) flags.push("KILLS_PER_SECOND_TOO_HIGH");

  return {
    ok: flags.length === 0,
    flags
  };
}

function getRunScoreMode(app) {
  const modes = window.BCBSDCArcadeModes;
  if (modes?.isArcadeFamilyApp?.(app) || String(app?.gameMode || app?.run?.mode || "").toLowerCase() === "arcade") {
    return modes?.scoreMode?.(app) || app?.run?.scoreMode || app?.scoreMode || "classic_desktop";
  }
  return app?.gameMode || app?.run?.mode || app?.run?.scoreMode || "arcade";
}


async function checkHighscoreEligibility(app) {
  if (!app?.run) return false;

  const mode = getRunScoreMode(app);
  const score = Math.floor(app.run.scoreTotal || 0);

  app.run.highscoreEligible = false;
  app.run.highscoreRank = 0;
  app.run.highscoreCheckPending = true;
  app.run.highscoreCheckError = "";

  const tokenState = window.BCBSDC_API?.canSubmitGlobalScore?.(app.run.serverRun || {}) || null;
  const browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  if (score <= 0 || !window.BCBSDC_API?.loadTopScores || app.run.offlineLocal || browserOffline || tokenState?.ok === false) {
    app.run.highscoreCheckPending = false;
    app.run.highscoreEligible = false;
    app.run.highscoreSubmitReady = false;
    app.run.highscoreCheckError = app.run.offlineLocal
      ? "Offline/local gespeichert — globale Veröffentlichung erst mit Online-Run-Token."
      : browserOffline
        ? "Browser ist offline — globale Veröffentlichung erst mit Online-Verbindung."
        : tokenState?.error || "";
    return false;
  }

  try {
    const result = await window.BCBSDC_API.loadTopScores(mode, 100);
    const rows = Array.isArray(result?.items) ? result.items : [];
    const sorted = rows
      .map((row) => Number(row?.score || row?.serverScore || 0))
      .filter((value) => Number.isFinite(value))
      .sort((a, b) => b - a);
    const rank = sorted.filter((value) => value > score).length + 1;
    const eligible = sorted.length < 100 || rank <= 100;

    const ready = eligible && tokenState?.ok === true && app.run.verifiedRun === true && !app.run.offlineLocal;
    app.run.highscoreEligible = eligible;
    app.run.highscoreSubmitReady = ready;
    app.run.highscoreRank = eligible ? rank : 0;
    app.run.highscoreCutoff = sorted.length >= 100 ? sorted[99] : 0;
    app.run.highscoreCheckPending = false;
    app.run.highscoreCheckError = ready || !eligible ? "" : (tokenState?.error || (app.run.verifiedRun !== true ? "Online-Run ist nicht serververifiziert." : "Globaler Submit aktuell nicht möglich."));
    return ready;
  } catch (err) {
    app.run.highscoreCheckPending = false;
    app.run.highscoreEligible = false;
    app.run.highscoreSubmitReady = false;
    app.run.highscoreCheckError = err?.message || "Highscore check failed";
    return false;
  }
}

function hasPreservedPublishableRun(app) {
  const run = app?.run || null;
  const serverRun = run?.serverRun || null;
  const priorResult = run?.highscoreSubmittedResult || null;
  const rejectedOrAccepted = !!(priorResult && (priorResult.rejected === true || priorResult.accepted === false || priorResult.accepted === true));
  return !!(run
    && run.gameOver === true
    && run.verifiedRun === true
    && run.offlineLocal !== true
    && run.scoreSubmitted !== true
    && run.highscoreSubmitInFlight !== true
    && serverRun?.runId
    && serverRun?.nonce
    && serverRun.used !== true
    && !rejectedOrAccepted);
}

async function recheckPreservedHighscoreEligibility(app, reason = "reconnect") {
  if (!hasPreservedPublishableRun(app)) return false;
  const browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  if (browserOffline) return false;

  // A verified server token is stronger than an older local-pending marker that
  // may have been set while the browser was offline at Game Over. Clear only the
  // local mirror state; the one-shot server token remains the publish source.
  if (app.run.localScoreSaved === true || app.run.syncState === "localPending") {
    app.run.localScoreSaved = false;
    app.run.syncState = "online";
  }
  app.run.highscoreSubmitWarning = "";
  app.run.highscoreRecheckReason = reason;
  return checkHighscoreEligibility(app);
}

function bindPreservedRunRecheck() {
  if (global.__BCBSDC_HIGHSCORE_RECHECK_BOUND__) return;
  global.__BCBSDC_HIGHSCORE_RECHECK_BOUND__ = true;

  const schedule = (reason) => {
    const app = global.BCBSDCAppState || global.BCBSDC_APP || global.app;
    if (!hasPreservedPublishableRun(app)) return;
    Promise.resolve()
      .then(() => recheckPreservedHighscoreEligibility(app, reason))
      .catch((err) => {
        global.BCBSDCConsole?.warn?.("[SCORE] Preserved highscore token recheck failed:", err);
      });
  };

  global.addEventListener?.("online", () => schedule("browser_online"));
  global.addEventListener?.("bcbsdc:online", () => schedule("pwa_online"));
  global.addEventListener?.("bcbsdc:api-status", (event) => {
    if (event?.detail?.online === true) schedule("api_online");
  });
  global.document?.addEventListener?.("visibilitychange", () => {
    if (!global.document?.hidden && global.navigator?.onLine !== false) schedule("visibility_online");
  }, { passive: true });
}


async function submitRunScore(app) {
  if (!window.BCBSDC_API || !app?.run) return;
  if (app.run.scoreSubmitted || app.run.highscoreSubmitInFlight) return;

  const activePlayer = window.Player?.get?.() || {};
  const missionPayload = window.BCBSDCMissionSystem?.getMissionSubmitPayload?.(app) || null;

  const payload = {	
	  playerId: activePlayer.playerId || "",
	  playerName: activePlayer.name || activePlayer.playerName || "Grower",
	  score: Math.floor(app.run.scoreTotal || 0),
	  buds: Math.floor(app.run.scoreBuds || 0),
	  kills: Math.floor(app.run.scoreKills || 0),
	  level: Math.floor(app.run.level || 1),
	  timeMs: Math.floor((app.run.elapsed || 0) * 1000),
	  comboMax: Math.floor(app.run.comboMax || 0),

	  damageTaken: Math.floor(app.run.damageTaken || 0),
	  shotsFired: Math.floor(app.run.shotsFired || 0),
	  enemiesKilled: Math.floor(app.run.enemiesKilled || 0),
	  hitsLanded: Math.floor(app.run.hitsLanded || 0),
	  dropsCollected: Math.floor(app.run.dropsCollected || 0),

	  accuracy: app.run.shotsFired > 0
		? app.run.hitsLanded / app.run.shotsFired
		: 0,

	  mode: getRunScoreMode(app),
      runtimeMode: app.gameMode || app.run.mode || "arcade",
      arcadeVariant: app.run.arcadeVariant || app.arcadeVariant || "",
      scoreDevice: app.run.scoreDevice || window.BCBSDCArcadeModes?.deviceBucket?.(app) || "desktop",
      missionSuccess: app.run.missionSuccess === true,
      missionStars: Math.floor(app.run.missionStars || 0),
      campaignLevel: Math.floor(app.run.campaignLevel || app.campaignLevel || 1),
      missionObjectives: missionPayload?.objectives || app.run.missionObjectives || null,
      missionObjectiveStatus: missionPayload?.status || app.run.missionObjectiveStatus || null,
      missionState: missionPayload,
	  clientVersion: window.CONFIG?.CLIENT_VERSION || window.BCBSDC_CLIENT_VERSION || window.CONFIG?.VERSION || "0.99",
      runId: app.run.serverRun?.runId || "",
      nonce: app.run.serverRun?.nonce || "",
      seed: app.run.serverRun?.seed || "",
      seedHash: app.run.serverRun?.seedHash || "",
      serverProof: app.run.serverRun?.serverProof || "",
      startedAtClient: app.run.serverRun?.clientStartedAt || app.run.runStartedAt || 0,
      serverStartedAt: app.run.serverRun?.serverStartedAt || 0,
      serverRun: app.run.serverRun || null,
      localOnly: app.run.offlineLocal === true,
      offlineLocal: app.run.offlineLocal === true,
      verified: app.run.verifiedRun === true
	};

  const tokenState = window.BCBSDC_API?.canSubmitGlobalScore?.(payload) || { ok: false, error: "Submit-API nicht bereit." };
  const priorResult = app.run.highscoreSubmittedResult || null;
  const rejectedBefore = !!(priorResult && (priorResult.rejected === true || priorResult.accepted === false));
  const ready = !!app.run.highscoreEligible
    && app.run.highscoreSubmitReady === true
    && app.run.verifiedRun === true
    && !rejectedBefore
    && !app.run.highscoreCheckPending
    && !app.run.highscoreSubmitInFlight
    && app.run.offlineLocal !== true
    && tokenState.ok === true;
  if (!ready) {
    app.run.scoreSubmitted = false;
    app.run.highscoreSubmitInFlight = false;
    app.run.highscoreCheckPending = false;
    app.run.highscoreCheckError = rejectedBefore
      ? (priorResult?.error || "Globaler Submit wurde vom Server abgelehnt. Starte eine neue Runde.")
      : (tokenState?.error || (app.run.verifiedRun !== true ? "Online-Run ist nicht serververifiziert." : (!app.run.highscoreEligible ? "Dieser Run ist nicht für globale Top-100-Veröffentlichung qualifiziert." : "Submit aktuell nicht möglich.")));
    app.run.highscoreSubmitWarning = app.run.highscoreCheckError;
    app.run.highscoreSubmitReady = false;
    return;
  }

  app.run.highscoreSubmitInFlight = true;
  app.run.highscoreSubmitWarning = "Submit läuft…";
	const validation = validateScorePayload(payload);

	if (validation.ok && window.BudDaily?.recordProgress) {
	  window.BudDaily.recordProgress({
	    buds: payload.buds,
	    kills: payload.kills,
	    score: payload.score,
	    seconds: Math.floor(payload.timeMs / 1000),
	    combo: payload.comboMax
	  });
	}

	if (!validation.ok) {
		// Client validation is advisory only. The server-side run token and anti-cheat
		// are authoritative; hard-returning here made the Submit button look active
		// while silently doing nothing for legitimate edge-case runs.
		window.BCBSDCConsole.warn("[ANTI-CHEAT] Local plausibility warning; submitting for server verification:", validation.flags);
		app.run.highscoreSubmitWarning = `Lokale Plausibilitätswarnung: ${validation.flags.join(", ")}. Server prüft trotzdem.`;
		payload.clientValidationOk = false;
		payload.clientValidationFlags = validation.flags.slice();
	} else {
		app.run.highscoreSubmitWarning = "";
		payload.clientValidationOk = true;
		payload.clientValidationFlags = [];
	}
	
	app.run.scoreSubmitted = false;
  app.run.highscoreCheckPending = false;
  app.run.highscoreCheckError = "";

  try {
    const result = await window.BCBSDC_API.submitScore(payload);
    app.run.highscoreSubmittedResult = result || null;
	if (result?.ok && result.accepted === true && result.entry && result.localOnly !== true && result.queued !== true) {
      app.run.highscoreSubmitInFlight = false;
      app.run.scoreSubmitted = true;
      app.run.highscoreSubmitReady = false;
      app.run.syncState = "synced";
      app.run.offlineLocal = false;
      app.run.verifiedRun = result.verified !== false;
      app.run.highscoreRank = result.rank || result.entry?.rank || app.run.highscoreRank || 0;
      app.run.highscoreEligible = false;
      app.run.highscoreCheckPending = false;
      app.run.highscoreCheckError = "";
      if (result.profile && window.Player?.applyServerData) {
        window.Player.applyServerData(result.profile);
      }
      app.progression = app.progression || {};
      app.progression.lastRunRewards = result.rewards || null;
      global.BudBadges?.evaluate?.(app, "run_submit_verified");
      if (app.run.serverRun) app.run.serverRun.used = true;
      window.BCBSDC_API.clearRun();
      app.hallOfFlame = Object.assign({}, app.hallOfFlame || {}, { loadedAt: 0, loading: false, error: "" });
      try { global.BCBSDCInputCore?.ensureHallOfFlameLoad?.(true); } catch (_) {}
      return;
	}

    app.run.scoreSubmitted = false;
    app.run.highscoreSubmitInFlight = false;
    app.run.highscoreCheckPending = false;
    app.run.highscoreSubmitReady = false;
    app.run.highscoreEligible = false;
    if (app.run.serverRun) app.run.serverRun.used = true;
    window.BCBSDC_API?.markCurrentRunUsed?.(app.run.serverRun?.runId || payload.runId || "", result?.code || "submit_rejected");
    if (result?.queued || result?.localOnly) {
      app.run.syncState = "localPending";
      app.run.offlineLocal = true;
      app.run.localScoreSaved = true;
      app.run.verifiedRun = false;
      app.run.highscoreCheckError = result?.error || "Offline/lokal gespeichert — keine globale Veröffentlichung.";
      app.run.highscoreSubmitWarning = app.run.highscoreCheckError;
      window.Player?.applyLocalRunResult?.(payload);
      return;
    }

    app.run.syncState = "rejected";
    app.run.verifiedRun = false;
    app.run.highscoreCheckError = result?.error || "Highscore wurde nicht veröffentlicht.";
    app.run.highscoreSubmitWarning = app.run.highscoreCheckError;
    window.BCBSDCConsole.warn("[SCORE] Submit abgelehnt:", result);
  } catch (err) {
    app.run.scoreSubmitted = false;
    app.run.highscoreSubmitInFlight = false;
    app.run.localScoreSaved = true;
    app.run.syncState = "localPending";
    app.run.verifiedRun = false;
    app.run.highscoreCheckPending = false;
    app.run.highscoreSubmitReady = false;
    app.run.highscoreEligible = false;
    if (app.run.serverRun) app.run.serverRun.used = true;
    app.run.highscoreCheckError = err?.message || "Offline/lokal gespeichert — Submit fehlgeschlagen.";
    app.run.highscoreSubmitWarning = app.run.highscoreCheckError;
    window.Player?.applyLocalRunResult?.(payload);
    window.BCBSDCConsole.warn("[BACKEND] offline / submit failed:", err);
  }
}



  bindPreservedRunRecheck();

  global.BCBSDCAnticheatSystem = Object.freeze({
    validateScorePayload,
    checkHighscoreEligibility,
    recheckPreservedHighscoreEligibility,
    submitRunScore
  });
})(window);
