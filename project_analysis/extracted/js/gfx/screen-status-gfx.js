/**
 * gfx/screen-status-gfx.js
 * -----------------------------------------------------------------------------
 * Build-/Runtime-Statuskarten für Credits und technische Infoflächen.
 *
 * Phase 6 trennt die Hub-Screen-Zeichnung in fachliche Module. Alle Module
 * schreiben bewusst in BudGfxScreenParts, damit BudGfxInfo/BudGfx ihre
 * bisherigen öffentlichen Funktionsnamen behalten.
 */
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);
  const drawDialogButton = (...args) => parts.drawDialogButton?.(...args);
  const drawPanel = (...args) => parts.drawPanel?.(...args);
  const drawSmallText = (...args) => parts.drawSmallText?.(...args);
  const fitText = (...args) => parts.fitText?.(...args);

function formatCount(value) {
  const n = Number(value || 0);
  try { return Math.max(0, Math.round(n)).toLocaleString("de-DE"); } catch (_) { return String(Math.max(0, Math.round(n))); }
}

function projectCategoryRow(stats, key, label) {
  const item = stats?.assets?.categories?.[key] || {};
  const count = formatCount(item.count || 0);
  const size = item.humanBytes || "0 B";
  return [label, `${count} · ${size}`];
}

function requestProjectStatsRefresh(app) {
  const api = global.BCBSDC_API;
  if (!api?.loadProjectStats || !app) return;
  app.runtimeStatus ||= {};
  const current = app.runtimeStatus.projectStats;
  const loadedAt = Number(current?.loadedAt || 0);
  const now = Date.now();
  const lastAttempt = Number(app.runtimeStatus.projectStatsLastAttemptAt || 0);
  const stale = !current || now - loadedAt > 60000;
  if (!stale || app.runtimeStatus.projectStatsInFlight || now - lastAttempt < 60000) return;
  app.runtimeStatus.projectStatsLastAttemptAt = now;
  app.runtimeStatus.projectStatsInFlight = true;
  app.runtimeStatus.projectStatsLoading = true;
  api.loadProjectStats().then((res) => {
    if (res?.ok) {
      app.runtimeStatus.projectStats = { ...res, loadedAt: Date.now() };
      app.runtimeStatus.projectStatsError = "";
    } else {
      app.runtimeStatus.projectStatsError = String(res?.error || "project stats unavailable");
    }
  }).catch((err) => {
    app.runtimeStatus.projectStatsError = String(err?.message || err || "project stats offline");
  }).finally(() => {
    app.runtimeStatus.projectStatsInFlight = false;
    app.runtimeStatus.projectStatsLoading = false;
  });
}

function getProjectStatsRows(app, cfg) {
  const stats = app.runtimeStatus?.projectStats || null;
  const patch = cfg.PATCH_VERSION || global.BCBSDC_PATCH_VERSION || global.BCBSDC_BUILD_MARKER?.PATCH_VERSION || stats?.build?.patchVersion || cfg.SOURCE_VERSION || cfg.RELEASE_STAGE || "1.9.8:25";
  const rows = [
    ["Patch Stand", patch],
    ["Game Version", cfg.VERSION || global.BCBSDC_VERSION || stats?.build?.version || "1.9.8"]
  ];
  if (!stats?.ok) {
    rows.push(["Projektstatistik", app.runtimeStatus?.projectStatsLoading ? "lädt live…" : (app.runtimeStatus?.projectStatsError || "wartet auf Server")]);
    return rows;
  }
  rows.push(
    projectCategoryRow(stats, "image", "Bilddaten"),
    projectCategoryRow(stats, "video", "Videodaten"),
    projectCategoryRow(stats, "text", "Textdaten"),
    projectCategoryRow(stats, "audio", "Audiodaten"),
    ["Projektdateien", `${formatCount(stats.project?.filesTotal || 0)} · ${stats.project?.humanBytesTotal || "0 B"}`],
    ["Codezeilen", formatCount(stats.project?.codeLinesTotal || 0)],
    ["Entwicklungsdauer", `${stats.project?.developmentDuration || "0:00:00"} T:H:M`]
  );
  return rows;
}

function getRuntimeStatusRows(ctx, app, cfg) {
  requestProjectStatsRefresh(app);
  const session = app.session || window.BCBSDC_API?.getSession?.() || null;
  const currentRun = window.BCBSDC_API?.getCurrentRun?.() || null;
  const activeProfile = app.profile || app.selectedProfile || window.PlayerProfile?.getActiveProfile?.() || null;
  const apiState = app.runtimeStatus?.apiStatus || app.apiStatus || (cfg.BACKEND_URL ? "configured" : "local");
  const eventId = app.currentEventId || app.event?.id || app.activeEvent?.id || cfg.CURRENT_EVENT_ID || "none";
  const debugState = app.state?.debugMode || app.debug?.enabled ? "on" : "off";
  const layoutSize = getLayoutSizeFromContext(ctx);
  const canvasMode = `${Math.round(layoutSize.w)}x${Math.round(layoutSize.h)}`;
  return [
    ...getProjectStatsRows(app, cfg),
    ["Client Version", cfg.CLIENT_VERSION || global.BCBSDC_CLIENT_VERSION || "BCBSDC2-1.9.8"],
    ["Build Date", cfg.BUILD_DATE || "2026-05-30"],
    ["Build Hash", cfg.BUILD_HASH || global.BCBSDC_BUILD_HASH || "-"],
    ["Canvas Runtime", cfg.CANVAS_RUNTIME || "BCBSDC2"],
    ["Asset Pack", cfg.ASSET_PACK_VERSION || "assetpack-core-2026-06-01-r25"],
    ["Audio Pack", cfg.AUDIO_PACK_VERSION || "assetpack-audio-2026-06-01-r25"],
    ["Backend API", apiState],
    ["Current Event", eventId],
    ["Canvas Mode", canvasMode],
    ["Renderer", "Canvas 2D"],
    ["Debug Mode", debugState],
    ["Session", session?.verified ? "verified" : session?.sessionJwt ? "jwt/local" : activeProfile?.playerId ? "profile/local" : "guest/local"],
    ["Run Token", currentRun?.runId ? "active" : "none"]
  ];
}

function drawBuildInfo(ctx, app, x, y, w, h, cfg) {
  drawPanel(ctx, x, y, w, h, "BUILD / FAIR PLAY", "#B026FF");
  const mobile = w < 520 || h < 260 || !!app?.device?.isMobile;
  const pad = mobile ? 12 : 16;
  const rows = getRuntimeStatusRows(ctx, app, cfg);
  const footH = mobile ? 30 : 58;
  const topY = y + (mobile ? 40 : 46);
  const maxRows = Math.max(6, Math.floor((h - footH - (topY - y) - 6) / (mobile ? 12 : 15)));
  const visibleRows = rows.slice(0, Math.min(rows.length, maxRows));
  let ty = topY;
  const rowStep = mobile ? 12 : Math.max(14, Math.min(20, (h - 110) / Math.max(1, Math.min(rows.length, 16))));
  ctx.save();
  ctx.beginPath();
  Utils.roundRect(ctx, x + 4, y + 34, Math.max(4, w - 8), Math.max(8, h - 42), 14);
  ctx.clip();
  visibleRows.forEach(([label, value]) => {
    const labelFont = mobile ? "800 9px Arial" : "800 10px Arial";
    const valueFont = mobile ? "800 10px Arial" : "800 11px Arial";
    const valueW = Math.max(70, w * (mobile ? 0.47 : 0.52));
    ctx.textAlign = "left";
    ctx.fillStyle = "#8fb0aa";
    ctx.font = labelFont;
    ctx.fillText(fitText(ctx, label.toUpperCase(), w - valueW - pad * 2, labelFont), x + pad, ty);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = valueFont;
    ctx.fillText(fitText(ctx, String(value), valueW, valueFont), x + w - pad, ty);
    ty += rowStep;
  });
  if (visibleRows.length < rows.length) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#B026FF";
    ctx.font = "900 9px Arial";
    ctx.fillText(`+${rows.length - visibleRows.length} STATUS`, x + pad, Math.min(y + h - footH - 5, ty + 2));
  }
  ctx.restore();
  const fairText = mobile
    ? "Fair Play: validated runs, score checks, anti-cheat."
    : "Fair Play: server-side run validation, score checks and anti-cheat rules. Manipulated runs may be excluded from leaderboards and prize events. No purchase required.";
  drawSmallText(ctx, fairText, x + pad, y + h - (mobile ? 24 : 62), w - pad * 2, "#ffd88a", mobile ? 8 : 10, mobile ? 2 : 3);
}

  Object.assign(parts, {
    getRuntimeStatusRows,
    drawBuildInfo
  });

  global.BudGfxScreenRefresh?.();
})(window);
