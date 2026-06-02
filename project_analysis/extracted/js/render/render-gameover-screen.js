/**
 * render/render-gameover-screen.js
 * -----------------------------------------------------------------------------
 * Game-Over-/Mission-Result-Screen inklusive Submit-Status.
 *
 * Phase 6 Screen-Renderer-Split: Diese Datei erweitert Renderer.prototype mit
 * einer fachlich abgegrenzten Screen-Gruppe. Die Render-Pipeline ruft weiterhin
 * dieselben Methodennamen auf.
 */
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-gameover-screen.js");

  function fitGameOverText(ctx, text, maxW, font) {
    const source = String(text ?? "");
    const raw = String(global.BCBSDCLanguage?.literal?.(source) || source);
    const limit = Math.max(12, Number(maxW || 0));
    if (!raw || !ctx || typeof ctx.measureText !== "function") return raw;
    const previousFont = ctx.font;
    if (font) ctx.font = font;
    try {
      if (ctx.measureText(raw).width <= limit) return raw;
      const ellipsis = "…";
      let lo = 0;
      let hi = raw.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        const candidate = raw.slice(0, mid).trimEnd() + ellipsis;
        if (ctx.measureText(candidate).width <= limit) lo = mid;
        else hi = mid - 1;
      }
      return raw.slice(0, Math.max(0, lo)).trimEnd() + ellipsis;
    } finally {
      if (font) ctx.font = previousFont;
    }
  }

Renderer.prototype.renderGameOver = function renderGameOver(app) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: canvas.width, height: canvas.height };
    const canvasW = Math.max(1, Number(size.width || canvas.width));
    const canvasH = Math.max(1, Number(size.height || canvas.height));

    if (!app.ui) app.ui = {};

    this.ensureStaticBuffers(app);

    ctx.fillStyle = "#03080f";
    ctx.fillRect(0, 0, canvasW, canvasH);

    const playRect = this.computeOverlayRect(app);
    this.lastOverlayRect = playRect;
    this.drawBackgroundLayer(app, playRect);

    const isMobile = !!app.device?.isMobile;
    const compactGameOver = isMobile || canvasW < 700 || canvasH < 620;
    const shortGameOver = compactGameOver && canvasH < 520;
    const isCampaign = app.gameMode === "campaign" || app.run?.campaignMode;
    const success = isCampaign && app.run?.missionSuccess === true;
    const margin = compactGameOver ? (shortGameOver ? 10 : 14) : 26;
    const panelW = Math.max(280, Math.min(canvasW - margin * 2, compactGameOver ? 760 : 980));
    const panelH = Math.max(280, Math.min(canvasH - margin * 2, compactGameOver ? canvasH - margin * 2 : 700));
    const panelX = Math.round((canvasW - panelW) * 0.5);
    const panelY = Math.round((canvasH - panelH) * 0.5);
    const columns = compactGameOver && !(shortGameOver && canvasW > canvasH + 80) ? 1 : 2;
    // 1.9.7: Game-Over-Dialog verteilt Kopf, Result-Listen, Status und Buttonblock in getrennte Kollisionszonen.
    // 1.9.7: Game-Over-Dialog hat einen eigenen Scrollbereich für Result-Listen.
    // Dadurch bleiben Kopfzeile, Hinweis/Status und Buttonblock auf 320px/360px-Mobile getrennt.
    const headerH = compactGameOver ? (shortGameOver ? 96 : 132) : 142;
    const footerH = compactGameOver ? (shortGameOver ? 204 : 222) : 146;
    const sectionGap = compactGameOver ? (shortGameOver ? 10 : 12) : 16;
    const contentX = panelX + (compactGameOver ? 14 : 18);
    const contentY = panelY + headerH;
    const contentW = Math.max(1, panelW - (compactGameOver ? 28 : 36));
    const contentH = Math.max(30, panelH - headerH - footerH);
    const sectionW = columns === 1 ? contentW : (contentW - sectionGap) * 0.5;
    const sectionH = columns === 1 ? (shortGameOver ? 154 : 170) : Math.max(136, Math.floor((contentH - sectionGap) / 2));
    const contentFullH = columns === 1 ? sectionH * 3 + sectionGap * 2 : sectionH * 2 + sectionGap;
    const contentMaxScroll = Math.max(0, Math.ceil(contentFullH - contentH));
    app.ui.scroll = app.ui.scroll || {};
    const gameoverContentScroll = Math.max(0, Math.min(contentMaxScroll, Number(app.ui.scroll.gameover || 0)));
    app.ui.scroll.gameover = gameoverContentScroll;
    const gameOverContentArea = {
      key: "gameover",
      x: contentX,
      y: contentY,
      w: contentW,
      h: contentH,
      maxScroll: contentMaxScroll,
      scrollbarWidth: 6,
      scrollbarOutside: true,
      scrollbarOutsideGap: 6,
      scrollbarMaxX: panelX + panelW - 12
    };
    app.ui.gameOverContentArea = gameOverContentArea;

    const elapsedWhole = Math.max(0, Math.floor(app.run?.elapsed || 0));
    const timeText = this._getCachedTimeText("gameOver", elapsedWhole);
    const score = Math.floor(app.run?.scoreTotal || 0);
    const buds = Math.floor(app.run?.scoreBuds || 0);
    const kills = Math.floor(app.run?.scoreKills || 0);
    const level = Math.max(1, Math.floor(app.run?.level || 1));
    const combo = Math.floor(app.run?.comboMax || 0);
    const player = window.Player?.get?.() || {};
    const bestScoreBefore = Math.max(0, Number(player.stats?.bestScore || 0));
    const bestDelta = score - bestScoreBefore;
    const xpReward = Math.max(20, Math.floor(score / 40) + level * 12 + kills * 2);
    const seedsReward = Math.max(6, Math.floor(buds / 8) + Math.floor(kills / 5) + level * 2);
    const terpsReward = Math.max(0, Math.floor(combo / 35) + (isCampaign && success ? 1 : 0) + (level >= 12 ? 1 : 0));
    const dailyScoreSync = Math.max(0, Math.floor(score / 500));
    const campaignProgressText = isCampaign ? (success ? "+1 Mission" : "Retry") : `Stage ${Math.max(1, Math.floor(player.progress?.campaignLevel || app.campaignLevel || 1))}`;

    const teasePool = window.Content?.text?.oneMoreRun?.scoreClose || [];
    let tease = "Noch ein Run bringt mehr Rewards.";
    if (bestDelta > 0) tease = `NEUER BESTWERT  +${bestDelta}`;
    else if (bestScoreBefore > 0 && score >= bestScoreBefore * 0.98 && teasePool.length) tease = teasePool[(score + combo + level) % teasePool.length];
    else if (bestScoreBefore > 0) tease = `Abstand zum Bestwert: ${Math.max(0, bestScoreBefore - score)}`;

    const submitResult = app.run?.highscoreSubmittedResult || null;
    const submitAccepted = !!(submitResult && submitResult.accepted === true && submitResult.entry && submitResult.localOnly !== true && submitResult.queued !== true && submitResult.rejected !== true);
    const submitDone = !!app.run?.scoreSubmitted && submitAccepted;
    const submitRejected = !!(submitResult && (submitResult.rejected === true || submitResult.accepted === false));
    const localSaved = !!app.run?.localScoreSaved || app.run?.syncState === "localPending" || !!app.run?.offlineLocal || !!submitResult?.queued || !!submitResult?.localOnly;
    const tokenState = global.BCBSDC_API?.canSubmitGlobalScore?.(app.run?.serverRun || {}) || { ok: false, error: "Submit-API nicht bereit." };
    const submitPending = !!app.run?.highscoreCheckPending || !!app.run?.highscoreSubmitInFlight;
    const submitPossible = !!app.run?.highscoreEligible
      && app.run?.highscoreSubmitReady === true
      && app.run?.verifiedRun === true
      && !app.run?.offlineLocal
      && !localSaved
      && !submitRejected
      && !submitDone
      && tokenState?.ok === true
      && !submitPending;
    const submitVisible = submitPossible;
    const submitRank = Math.floor(app.run?.highscoreRank || 0);
    const shareText = global.BCBSDCShare?.buildShareText?.(app) || "";
    const trustLabel = global.BCBSDCShare?.trustLabel?.(app) || (app.run?.verifiedRun ? "VERIFIED GLOBAL" : app.run?.offlineLocal ? "LOCAL / QUEUED" : "PENDING VERIFY");
    const shareStatus = String(app.ui?.lastShareStatus || "");

    const drawSectionBox = (x, y, w, h, title, tint = "rgba(120,220,255,0.82)") => {
      ctx.save();
      ctx.fillStyle = "rgba(8,18,30,0.84)";
      Utils.roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
      ctx.strokeStyle = tint;
      ctx.lineWidth = 1.45;
      Utils.roundRect(ctx, x, y, w, h, 14);
      ctx.stroke();
      ctx.fillStyle = "#dff7ff";
      ctx.font = `${isMobile ? 800 : 900} ${isMobile ? 14 : 15}px Arial`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(title, x + 14, y + 20);
      ctx.restore();
    };

    const drawGlyphIcon = (x, y, icon) => {
      const r = 12;
      ctx.save();
      const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      grad.addColorStop(0, "rgba(35,90,145,0.95)");
      grad.addColorStop(1, "rgba(115,230,255,0.95)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(235,250,255,0.95)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = "#041018";
      ctx.font = `900 ${isMobile ? 9 : 10}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(icon || "?"), x, y + 0.5);
      ctx.restore();
    };

    const drawImageIcon = (imgKey, x, y, fallback) => {
      const img = app.assets?.[imgKey];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.fillStyle = "rgba(22,38,56,0.92)";
        ctx.beginPath();
        ctx.arc(x, y, 13, 0, Math.PI * 2);
        ctx.fill();
        if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, img, imgKey, x - 11, y - 11, 22, 22)) {
          ctx.drawImage(img, x - 11, y - 11, 22, 22);
        }
        ctx.restore();
        return;
      }
      drawGlyphIcon(x, y, fallback);
    };

    const drawRow = (x, y, w, row) => {
      ctx.save();
      ctx.fillStyle = row.ok === true ? "rgba(32,80,40,0.34)" : row.ok === false ? "rgba(92,35,35,0.28)" : "rgba(17,28,44,0.24)";
      Utils.roundRect(ctx, x, y - 17, w, 26, 10);
      ctx.fill();
      if (row.img) drawImageIcon(row.img, x + 16, y - 4, row.icon);
      else drawGlyphIcon(x + 16, y - 4, row.icon);
      const valueText = row.value !== undefined ? String(row.value) : "";
      let valueW = 0;
      if (valueText) {
        ctx.font = `900 ${isMobile ? 12 : 14}px Arial`;
        valueW = Math.min(Math.max(46, ctx.measureText(valueText).width + 16), Math.max(46, w * 0.42));
      }
      ctx.fillStyle = row.ok === true ? "#c5ffbd" : row.ok === false ? "#ffd5d5" : "#e9f7ff";
      ctx.font = `700 ${isMobile ? 12 : 14}px Arial`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const labelMaxW = Math.max(24, w - 48 - valueW - 8);
      ctx.fillText(fitGameOverText(ctx, row.label, labelMaxW, ctx.font), x + 36, y - 4);
      if (valueText) {
        ctx.fillStyle = row.valueColor || "#ffffff";
        ctx.font = `900 ${isMobile ? 12 : 14}px Arial`;
        ctx.textAlign = "right";
        ctx.fillText(fitGameOverText(ctx, valueText, valueW, ctx.font), x + w - 12, y - 4);
      }
      ctx.restore();
    };

    const drawRowsInSection = (box, rowItems) => {
      const pad = isMobile ? 10 : 12;
      const rowW = Math.max(40, box[2] - pad * 2);
      const firstY = box[1] + (isMobile ? 35 : 40);
      const bottomY = box[1] + box[3] - (isMobile ? 8 : 12);
      const usableH = Math.max(22, bottomY - firstY);
      const maxRows = Math.max(1, Math.floor(usableH / (isMobile ? 19 : 29)));
      const keepRows = Math.max(0, maxRows - 1);
      const hiddenRows = Math.max(0, rowItems.length - keepRows);
      const visible = rowItems.length > maxRows
        ? rowItems.slice(0, keepRows).concat([{ icon: "+", label: `+${hiddenRows} weitere Werte`, value: "", valueColor: "#ffd88a" }]).slice(0, maxRows)
        : rowItems.slice();
      const step = Math.max(isMobile ? 18 : 28, Math.min(isMobile ? 24 : 30, Math.floor(usableH / Math.max(1, visible.length))));
      const sectionClip = { x: box[0] + 5, y: box[1] + 25, w: Math.max(1, box[2] - 10), h: Math.max(1, box[3] - 30) };
      const restoreClip = global.BCBSDCDialogGuard?.clip?.(ctx, sectionClip, 10) || (() => {});
      visible.forEach((row, index) => drawRow(box[0] + pad, firstY + index * step, rowW, row));
      restoreClip();
    };

    ctx.save();
    ctx.fillStyle = "rgba(5,12,22,0.9)";
    Utils.roundRect(ctx, panelX, panelY, panelW, panelH, 18);
    ctx.fill();
    ctx.strokeStyle = success ? "rgba(255,215,90,0.82)" : "rgba(130,220,255,0.78)";
    ctx.lineWidth = 2.2;
    Utils.roundRect(ctx, panelX, panelY, panelW, panelH, 18);
    ctx.stroke();

    const title = isCampaign ? (success ? "MISSION COMPLETE" : "MISSION FAILED") : "GAME OVER";
    ctx.fillStyle = success ? "#ffe27a" : "#e6f7ff";
    ctx.font = `800 ${compactGameOver ? (shortGameOver ? 24 : 28) : 38}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(title, canvasW * 0.5, panelY + (compactGameOver ? (shortGameOver ? 34 : 38) : 48));

    if (isCampaign) {
      const stars = Math.max(0, Math.min(3, Math.floor(app.run?.missionStars || 0)));
      const starText = "★".repeat(stars) + "☆".repeat(3 - stars);
      ctx.fillStyle = "#9ee8ff";
      ctx.font = `800 ${compactGameOver ? (shortGameOver ? 12 : 14) : 18}px Arial`;
      ctx.fillText(app.run?.campaignChapter || "Storm Control Protocol", canvasW * 0.5, panelY + (compactGameOver ? (shortGameOver ? 54 : 62) : 76));
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${compactGameOver ? (shortGameOver ? 13 : 15) : 20}px Arial`;
      ctx.fillText(fitGameOverText(ctx, app.run?.missionName || `Mission ${Math.max(1, Math.floor(app.run?.campaignLevel || app.campaignLevel || 1))}`, panelW - 34, ctx.font), canvasW * 0.5, panelY + (compactGameOver ? (shortGameOver ? 73 : 84) : 103));
      ctx.fillStyle = success ? "#ffe27a" : "#8aa0b5";
      ctx.font = `900 ${compactGameOver ? (shortGameOver ? 20 : 24) : 30}px Arial`;
      ctx.fillText(starText, canvasW * 0.5, panelY + (compactGameOver ? (shortGameOver ? 92 : 112) : 134));
    } else {
      ctx.fillStyle = "#9ee8ff";
      ctx.font = `800 ${compactGameOver ? (shortGameOver ? 12 : 14) : 18}px Arial`;
      ctx.fillText(fitGameOverText(ctx, `Score ${score}   •   Zeit ${timeText}   •   Combo ${combo}`, panelW - 34, ctx.font), canvasW * 0.5, panelY + (compactGameOver ? (shortGameOver ? 58 : 72) : 82));
      ctx.fillStyle = bestDelta > 0 ? "#baff7d" : "#ffd88a";
      ctx.font = `700 ${compactGameOver ? (shortGameOver ? 11 : 13) : 16}px Arial`;
      ctx.fillText(fitGameOverText(ctx, bestDelta > 0 ? `Bestwert verbessert um ${bestDelta}` : `Bester Score bisher: ${bestScoreBefore}`, panelW - 34, ctx.font), canvasW * 0.5, panelY + (compactGameOver ? (shortGameOver ? 78 : 96) : 108));
    }

    const sections = [];
    if (columns === 1) {
      sections.push([contentX, contentY, contentW, sectionH]);
      sections.push([contentX, contentY + sectionH + sectionGap, contentW, sectionH]);
      sections.push([contentX, contentY + (sectionH + sectionGap) * 2, contentW, sectionH]);
    } else {
      sections.push([contentX, contentY, sectionW, sectionH]);
      sections.push([contentX + sectionW + sectionGap, contentY, sectionW, sectionH]);
      sections.push([contentX, contentY + sectionH + sectionGap, sectionW, sectionH]);
      sections.push([contentX + sectionW + sectionGap, contentY + sectionH + sectionGap, sectionW, sectionH]);
    }

    const objectiveBox = sections[0];
    const rewardsBox = sections[1];
    const statsBox = sections[2];
    const progressBox = columns === 1 ? null : sections[3];
    const clipGameOverContent = contentMaxScroll > 0 || columns === 1;
    if (clipGameOverContent) {
      ctx.save();
      ctx.beginPath();
      Utils.roundRect(ctx, gameOverContentArea.x, gameOverContentArea.y, gameOverContentArea.w, gameOverContentArea.h, 14);
      ctx.clip();
      ctx.translate(0, -gameoverContentScroll);
    }

    drawSectionBox(...objectiveBox, isCampaign ? "ZIELE" : "ERREICHTE ZIELE", isCampaign ? "rgba(255,215,90,0.82)" : "rgba(130,220,255,0.82)");
    drawSectionBox(...rewardsBox, "REWARDS", "rgba(135,255,160,0.82)");
    drawSectionBox(...statsBox, "RUN STATS", "rgba(130,220,255,0.82)");
    if (progressBox) drawSectionBox(...progressBox, "PROGRESS", "rgba(255,185,105,0.82)");

    const objectiveRows = isCampaign
      ? (() => {
          const o = app.run?.missionObjectives || {};
          const st = app.run?.missionObjectiveStatus || {};
          return [
            { img: "itemBud", icon: "BD", label: "Buds sichern", value: `${Math.floor(st.buds || 0)} / ${Math.floor(o.buds || 0)}`, ok: (st.buds || 0) >= (o.buds || 0) },
            { img: "enemySpider", icon: "KO", label: "Gegner neutralisieren", value: `${Math.floor(st.kills || 0)} / ${Math.floor(o.kills || 0)}`, ok: (st.kills || 0) >= (o.kills || 0) },
            { icon: "TM", label: "Sturm halten", value: `${Math.floor(st.survive || elapsedWhole)}s / ${Math.floor(o.survive || 0)}s`, ok: (st.survive || 0) >= (o.survive || 0) },
            { icon: success ? "OK" : "RE", label: "Missionstatus", value: success ? "abgeschlossen" : "wiederholen", ok: success }
          ];
        })()
      : [
          { icon: "LV", label: "Max Level", value: level, ok: level >= 3 },
          { icon: "CB", label: "Best Combo", value: combo, ok: combo >= 10 },
          { icon: "TM", label: "Überlebenszeit", value: timeText, ok: elapsedWhole >= 60 },
          { icon: bestDelta > 0 ? "NB" : "OM", label: "One More Run", value: bestDelta > 0 ? "neuer Bestwert" : tease.slice(0, Math.max(10, Math.min(26, tease.length))), ok: bestDelta > 0 ? true : null }
        ];
    const rewardRows = [
      { icon: "XP", label: "XP", value: `+${xpReward}`, valueColor: "#ffe27a" },
      { icon: "SD", label: "Seeds", value: `+${seedsReward}`, valueColor: "#b7ff8a" },
      { icon: "TP", label: "Terps", value: `+${terpsReward}`, valueColor: "#9ee8ff" },
      { icon: "DY", label: "Daily Progress", value: `+${dailyScoreSync} Sync`, valueColor: "#ffd88a" }
    ];
    const statRows = [
      { icon: "SC", label: "Score", value: score },
      { img: "itemBud", icon: "BD", label: "Buds", value: buds },
      { img: "enemySpider", icon: "KO", label: "Kills", value: kills },
      { icon: "TM", label: "Time", value: timeText },
      { icon: "CB", label: "Max Combo", value: combo }
    ];
    const progressRows = [
      { icon: "CP", label: "Campaign", value: campaignProgressText, valueColor: success ? "#baff7d" : "#ffd88a" },
      { icon: "BS", label: "Best Score", value: bestScoreBefore > 0 ? bestScoreBefore : score, valueColor: bestDelta > 0 ? "#baff7d" : "#ffffff" },
      { icon: "FI", label: "Fastest Improvement", value: bestDelta > 0 ? `+${bestDelta}` : "pending", valueColor: bestDelta > 0 ? "#baff7d" : "#9ee8ff" },
      { icon: "OM", label: "Trigger", value: tease.slice(0, Math.max(10, Math.min(26, tease.length))), valueColor: "#ffd88a" }
    ];

    drawRowsInSection(objectiveBox, objectiveRows);
    drawRowsInSection(rewardsBox, rewardRows);
    drawRowsInSection(statsBox, statRows);
    if (progressBox) drawRowsInSection(progressBox, progressRows);
    if (clipGameOverContent) {
      ctx.restore();
      if (contentMaxScroll > 2) {
        const drawScrollBar = global.BudGfxScreenParts?.drawScrollBar;
        if (typeof drawScrollBar === "function") drawScrollBar(ctx, gameOverContentArea, gameoverContentScroll, contentMaxScroll);
      }
    }

    const gap = isMobile ? 8 : 12;
    const buttons = [];
    if (submitVisible && !submitDone) buttons.push(["gameOverSubmit", "gameover:submit", submitRank > 0 ? `Submit Rang ${submitRank}` : "Submit Score"]);
    buttons.push(["gameOverShare", "gameover:share", shareStatus === "copied" ? "Copied" : "Share Run"]);
    buttons.push(["gameOverRestart", "gameover:restart", success ? "Nächste Mission" : "Nochmal spielen"]);
    buttons.push(["gameOverMenu", "gameover:menu", "Hauptmenü"]);

    app.ui.gameOverSubmit = this._writeRect(app.ui.gameOverSubmit || {}, 0, 0, 0, 0);
    const buttonCols = columns === 1 ? 2 : buttons.length;
    const rh = isMobile ? 44 : 52;
    const availableButtonW = columns === 1 ? Math.max(1, panelW - 48) : panelW - 44;
    const rw = columns === 1 ? Math.min(178, Math.floor((availableButtonW - gap) / 2)) : 220;
    const totalButtonsW = columns === 1 ? (rw * 2 + gap) : (rw * buttons.length + gap * (buttons.length - 1));
    const buttonRows = columns === 1 ? Math.ceil(buttons.length / 2) : 1;
    const totalButtonsH = buttonRows * rh + (buttonRows - 1) * gap;
    const rx = canvasW * 0.5 - totalButtonsW * 0.5;
    const ry = panelY + panelH - totalButtonsH - (isMobile ? 14 : 20);
    const buttonBlock = { x: rx, y: ry, w: totalButtonsW, h: totalButtonsH };

    const footerTop = panelY + panelH - footerH;
    const teaseX = panelX + 16;
    const teaseY = footerTop + (isMobile ? 8 : 10);
    const teaseW = panelW - 32;
    const teaseH = isMobile ? 30 : 34;
    ctx.fillStyle = "rgba(24,35,54,0.88)";
    Utils.roundRect(ctx, teaseX, teaseY, teaseW, teaseH, 12);
    ctx.fill();
    ctx.strokeStyle = bestDelta > 0 ? "rgba(145,255,145,0.72)" : "rgba(255,216,138,0.68)";
    ctx.lineWidth = 1.2;
    Utils.roundRect(ctx, teaseX, teaseY, teaseW, teaseH, 12);
    ctx.stroke();
    ctx.fillStyle = bestDelta > 0 ? "#baff7d" : "#ffd88a";
    ctx.font = `800 ${isMobile ? 11 : 14}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const teaseText = fitGameOverText(ctx, tease, teaseW - 24, ctx.font);
    ctx.fillText(teaseText, canvasW * 0.5, teaseY + teaseH * 0.5);

    // r23: Submit-/Highscore-Status gets its own clipped footer zone. The old
    // baseline math could place TRUST/status/hint text into the One-More-Run box
    // or into the button row on 320/360px mobile screens.
    const statusTop = teaseY + teaseH + (isMobile ? 7 : 10);
    const statusBottom = buttonBlock.y - (isMobile ? 9 : 12);
    const statusH = Math.max(0, statusBottom - statusTop);
    if (statusH >= (isMobile ? 24 : 30)) {
      ctx.save();
      ctx.fillStyle = "rgba(8,18,30,0.52)";
      Utils.roundRect(ctx, teaseX, statusTop, teaseW, statusH, 10);
      ctx.fill();
      ctx.beginPath();
      Utils.roundRect(ctx, teaseX + 3, statusTop + 3, Math.max(1, teaseW - 6), Math.max(1, statusH - 6), 8);
      ctx.clip();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const statusLineH = isMobile ? 13 : 16;
      const statusTextW = teaseW - 30;
      let statusCursor = statusTop + Math.max(statusLineH * 0.5 + 2, Math.min(12, statusH * 0.24));
      const drawStatusLine = (text, fill, font) => {
        if (!text) return false;
        if (statusCursor + statusLineH * 0.5 > statusBottom - 3) return false;
        ctx.fillStyle = fill;
        ctx.font = font;
        ctx.fillText(fitGameOverText(ctx, text, statusTextW, font), canvasW * 0.5, statusCursor);
        statusCursor += statusLineH;
        return true;
      };

      const statusFill = submitDone
        ? "#baff7d"
        : submitPossible
          ? "#9ee8ff"
          : submitPending
            ? "#ffd88a"
            : "rgba(223,250,255,0.78)";
      const rankText = submitRank > 0 ? `Rang ${submitRank} / Top 100` : "Top-100 qualifiziert";
      const mainStatus = submitDone
        ? `Highscore veröffentlicht${submitRank > 0 ? ` — Rang ${submitRank}` : ""}`
        : submitRejected
          ? "Nicht global veröffentlicht"
          : localSaved
            ? "Offline / lokal gespeichert"
            : submitPossible
              ? `${rankText} — Submit bereit`
              : submitPending
                ? (app.run?.highscoreSubmitInFlight ? "Submit läuft…" : "Prüfe Top-100 Ranking…")
                : tokenState?.ok === false
                  ? "Globaler Submit nicht verfügbar"
                  : "Submit nicht verfügbar";
      const primaryFont = `800 ${isMobile ? 10 : 12}px Arial`;
      drawStatusLine(`TRUST: ${trustLabel}`, statusFill, primaryFont);
      drawStatusLine(mainStatus, statusFill, primaryFont);

      const boundAccountHint = "Nur gebundene Accounts können Highscores posten.";
      if (!submitDone && statusH >= (isMobile ? 38 : 46)) {
        drawStatusLine(boundAccountHint, "rgba(255,209,102,0.86)", `800 ${isMobile ? 8.5 : 10}px Arial`);
      }

      const detailStatus = app.run?.highscoreSubmitWarning && !submitDone
        ? String(app.run.highscoreSubmitWarning)
        : (!submitPossible && tokenState?.ok === false ? String(tokenState.error || "Kein aktiver Online-Run-Token für globalen Submit") : (shareStatus ? `Share: ${shareStatus.toUpperCase()}` : (shareText ? "Share-ready scorecard after run" : "")));
      if (detailStatus && statusH >= (isMobile ? 50 : 60)) {
        drawStatusLine(detailStatus, app.run?.highscoreSubmitWarning && !submitDone ? "#ffd88a" : "rgba(223,250,255,0.74)", `800 ${isMobile ? 9 : 10}px Arial`);
      }
      ctx.restore();
    }

    buttons.forEach((button, index) => {
      const [uiKey, pointerId, label] = button;
      const col = columns === 1 ? index % buttonCols : index;
      const row = columns === 1 ? Math.floor(index / buttonCols) : 0;
      const bx = rx + col * (rw + gap);
      const by = ry + row * (rh + gap);
      app.ui[uiKey] = this._writeRect(app.ui[uiKey], bx, by, rw, rh);
      const state = app.pointer.downId === pointerId ? "hit" : app.pointer.hoverId === pointerId ? "hover" : "normal";
      this.drawSciFiButton(app.ui[uiKey], label, state);
    });

    ctx.restore();
  };

})(window);
