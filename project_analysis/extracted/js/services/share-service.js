// services/share-service.js
// 1.4.2: post-run share screen + scorecard PNG generation. Keeps gameplay independent from platform share APIs.
(function installBCBSDCShareService(global) {
  "use strict";

  function variant(app) { return global.BCBSDCArcadeModes?.resolve?.(app) || null; }
  function variantLabel(app) { return String(variant(app)?.label || app?.run?.arcadeVariantLabel || app?.gameMode || "BudCatcher").toUpperCase(); }
  function variantDescription(app) { return String(variant(app)?.description || "Run abgeschlossen."); }
  function variantColor(app) { return String(variant(app)?.accentColor || "#39FF14"); }
  function scoreDevice(app) { return String(app?.run?.scoreDevice || global.BCBSDCArcadeModes?.deviceBucket?.(app) || "desktop").toUpperCase(); }

  function trustLabel(app) {
    const run = app?.run || {};
    const result = run.highscoreSubmittedResult || {};
    if (run.verifiedRun === true && result.accepted !== false && result.localOnly !== true) return "VERIFIED GLOBAL";
    if (run.localScoreSaved || run.offlineLocal || result.localOnly || result.queued) return "LOCAL / QUEUED";
    if (run.highscoreCheckError) return "UNVERIFIED";
    return "PENDING VERIFY";
  }

  function runStats(app) {
    const run = app?.run || {};
    const seconds = Math.max(0, Math.floor(run.elapsed || run.timeSec || 0));
    return {
      score: Math.floor(run.scoreTotal || run.score || 0),
      kills: Math.floor(run.scoreKills || run.enemiesKilled || 0),
      buds: Math.floor(run.scoreBuds || run.budsCollected || 0),
      combo: Math.floor(run.comboMax || run.maxCombo || 0),
      seconds,
      timeText: `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`,
      level: Math.floor(run.level || run.levelReached || 1)
    };
  }

  function buildShareText(app) {
    const player = global.Player?.get?.() || {};
    const name = global.BCBSDCPlayerNames?.displayName?.(player, "Grower") || player.name || "Grower";
    const stats = runStats(app);
    const score = stats.score.toLocaleString("en-US");
    const challenge = app?.run?.challengeTitle ? `\nChallenge: ${app.run.challengeTitle}${app.run.challengeSeed ? ` · Seed ${String(app.run.challengeSeed).slice(-10)}` : ""}` : "";
    return `${name} scored ${score} in ${variantLabel(app)} ${scoreDevice(app)}\n${stats.kills} Kills · ${stats.buds} Buds · Combo ${stats.combo} · ${stats.timeText}\nTrust: ${trustLabel(app)}${challenge}\n#BudCatcher #${variantLabel(app).replace(/\s+/g, "")}`;
  }

  function drawScorecard(app, canvas) {
    const c = canvas || global.document?.createElement?.("canvas");
    if (!c) return null;
    c.width = 1200;
    c.height = 630;
    const ctx = c.getContext("2d");
    const accent = variantColor(app);
    const stats = runStats(app);
    const player = global.Player?.get?.() || {};
    const name = global.BCBSDCPlayerNames?.displayName?.(player, "Grower") || player.name || "Grower";
    ctx.fillStyle = "#020606";
    ctx.fillRect(0, 0, c.width, c.height);
    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, "rgba(57,255,20,.22)");
    g.addColorStop(0.45, "rgba(0,229,255,.11)");
    g.addColorStop(1, "rgba(255,64,128,.16)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, c.width - 48, c.height - 48);
    ctx.fillStyle = "rgba(0,0,0,.44)";
    ctx.fillRect(56, 56, c.width - 112, c.height - 112);
    ctx.fillStyle = accent;
    ctx.font = "900 42px Arial";
    ctx.textAlign = "left";
    ctx.fillText("BUDCATCHER BUDSTORM", 88, 122);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 72px Arial";
    ctx.fillText(variantLabel(app), 88, 215);
    ctx.fillStyle = "#d7fff4";
    ctx.font = "800 27px Arial";
    ctx.fillText(variantDescription(app), 88, 258);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 104px Arial";
    ctx.fillText(stats.score.toLocaleString("en-US"), 88, 390);
    ctx.fillStyle = accent;
    ctx.font = "900 24px Arial";
    ctx.fillText(`${name} · ${scoreDevice(app)} · TRUST: ${trustLabel(app)}`, 90, 438);
    const boxes = [
      ["KILLS", stats.kills], ["BUDS", stats.buds], ["COMBO", stats.combo], ["TIME", stats.timeText]
    ];
    boxes.forEach(([label, value], i) => {
      const x = 88 + i * 255;
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fillRect(x, 478, 220, 82);
      ctx.strokeStyle = "rgba(255,255,255,.24)";
      ctx.strokeRect(x, 478, 220, 82);
      ctx.fillStyle = "#9ee8ff";
      ctx.font = "900 18px Arial";
      ctx.fillText(label, x + 18, 508);
      ctx.fillStyle = "#fff";
      ctx.font = "900 31px Arial";
      ctx.fillText(String(value), x + 18, 545);
    });
    ctx.fillStyle = "rgba(255,255,255,.58)";
    ctx.font = "800 18px Arial";
    ctx.fillText("#BudCatcher  ·  Share your run", 88, 602);
    return c;
  }

  function scorecardDataUrl(app) {
    const c = drawScorecard(app);
    if (!c) return "";
    try { return c.toDataURL("image/png"); } catch (_) { return ""; }
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve) => {
      try { canvas.toBlob((blob) => resolve(blob || null), "image/png", 0.94); } catch (_) { resolve(null); }
    });
  }

  async function downloadScorecard(app) {
    const c = drawScorecard(app);
    if (!c) return false;
    const url = c.toDataURL("image/png");
    const a = global.document.createElement("a");
    a.href = url;
    a.download = `budcatcher-${variant(app)?.key || "run"}-${Date.now()}.png`;
    a.rel = "noopener";
    global.document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  }

  async function shareRun(app) {
    const text = buildShareText(app);
    const title = "BudCatcher Score";
    app.ui ||= {};
    app.ui.lastShareText = text;
    app.ui.lastShareStatus = "ready";
    app.ui.lastScorecardDataUrl = scorecardDataUrl(app);
    try {
      const canvas = drawScorecard(app);
      const blob = canvas ? await canvasToBlob(canvas) : null;
      const file = blob && global.File ? new File([blob], "budcatcher-scorecard.png", { type: "image/png" }) : null;
      if (file && global.navigator?.canShare?.({ files: [file] }) && global.navigator?.share) {
        await global.navigator.share({ title, text, files: [file] });
        app.ui.lastShareStatus = "scorecard-shared";
        return { ok: true, method: "scorecard", text };
      }
      if (global.navigator?.share) {
        await global.navigator.share({ title, text });
        app.ui.lastShareStatus = "shared";
        return { ok: true, method: "native", text };
      }
      if (global.navigator?.clipboard?.writeText) {
        await global.navigator.clipboard.writeText(text);
        app.ui.lastShareStatus = "copied";
        return { ok: true, method: "clipboard", text };
      }
    } catch (err) {
      app.ui.lastShareStatus = "blocked";
      app.ui.lastShareError = String(err?.message || err || "share blocked");
      return { ok: false, method: "blocked", text, error: app.ui.lastShareError };
    }
    app.ui.lastShareStatus = "manual";
    return { ok: true, method: "manual", text };
  }

  global.BCBSDCShare = Object.freeze({ variantLabel, variantDescription, variantColor, scoreDevice, trustLabel, runStats, buildShareText, drawScorecard, scorecardDataUrl, downloadScorecard, shareRun });
})(window);
