/**
 * gfx/screen-flame-gfx.js
 * -----------------------------------------------------------------------------
 * Hall-of-Flame/Leaderboard-Hub inklusive Rekordplaketten.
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
  const drawHubTitle = (...args) => parts.drawHubTitle?.(...args);
  const getInfoButtonColumns = (...args) => parts.getInfoButtonColumns?.(...args);
  const getHubFooterHeight = (...args) => parts.getHubFooterHeight?.(...args);
  const drawHubScrollShell = (...args) => parts.drawHubScrollShell?.(...args);
  const beginHubScrollClip = (...args) => parts.beginHubScrollClip?.(...args);
  const endHubScrollClip = (...args) => parts.endHubScrollClip?.(...args);
  const drawHubFooterButtons = (...args) => parts.drawHubFooterButtons?.(...args);
  const drawPanel = (...args) => parts.drawPanel?.(...args);
  const fitText = (ctx, text, maxW, font) => {
    if (parts.fitText) return parts.fitText(ctx, text, maxW, font);
    const raw = String(text ?? "");
    const limit = Math.max(12, Number(maxW || 0));
    if (!ctx || typeof ctx.measureText !== "function" || !raw) return raw;
    const previousFont = ctx.font;
    if (font) ctx.font = font;
    try {
      if (ctx.measureText(raw).width <= limit) return raw;
      let lo = 0;
      let hi = raw.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (ctx.measureText(raw.slice(0, mid).trimEnd() + "…").width <= limit) lo = mid;
        else hi = mid - 1;
      }
      return raw.slice(0, Math.max(0, lo)).trimEnd() + "…";
    } finally {
      if (font) ctx.font = previousFont;
    }
  };

function cleanScoreName(entry, fallback) {
  return global.BCBSDCPlayerNames?.publicScoreName?.(entry, fallback) || String(entry?.playerName || entry?.name || entry?.displayName || fallback || "Grower").replace(/\s*#\s*\d{4,8}\s*$/, "").slice(0, 18);
}

function normalizeScoreEntry(entry, index) {
  if (!entry || typeof entry !== "object") {
    return { rank: index + 1, name: `Grower ${index + 1}`, playerId: "", score: 0, level: 0, combo: 0, kills: 0, buds: 0, timeMs: 0, damageTaken: 0, badges: [] };
  }
  const rawName = cleanScoreName(entry, `Grower ${index + 1}`);
  return {
    rank: index + 1,
    name: String(rawName).slice(0, 18),
    playerId: String(entry.playerId || entry.player_public_id || entry.playerPublicId || entry.player_public_id || ""),
    displayName: String(rawName).slice(0, 28),
    badges: Array.isArray(entry.badges) ? entry.badges : (Array.isArray(entry.badgeIds) ? entry.badgeIds : []),
    score: Number(entry.score || entry.serverScore || entry.clientScore || 0),
    level: Number(entry.level || entry.levelReached || entry.level_reached || entry.stage || 0),
    combo: Number(entry.combo || entry.comboMax || entry.combo_max || 0),
    kills: Number(entry.kills || entry.pestsKilled || entry.enemiesKilled || entry.pests_killed || 0),
    buds: Number(entry.buds || entry.budsCollected || entry.buds_collected || entry.scoreBuds || 0),
    timeMs: Number(entry.timeMs || entry.durationMs || entry.serverDurationMs || entry.duration_ms || 0),
    damageTaken: Number(entry.damageTaken || 0)
  };
}

function drawLeaderboardList(ctx, app, x, y, w, h, title, entries, metric, scope, boardMeta = null) {
  const subtitle = boardMeta?.contextTitle || boardMeta?.scope || "Verified runs";
  drawPanel(ctx, x, y, w, h, fitText(ctx, title, Math.max(40, w - 24), "900 13px Arial"), "#ffb22a");
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,225,160,0.72)";
  ctx.font = "800 9px Arial";
  ctx.fillText(fitText(ctx, String(subtitle).toUpperCase(), Math.max(40, w - 24), ctx.font), x + 12, y + 34);
  app.ui = app.ui || {};
  app.ui.hallProfileRows = app.ui.hallProfileRows || [];
  const normalized = (entries || []).slice(0, 10).map(normalizeScoreEntry);
  const rows = normalized.length ? normalized : [];
  if (!rows.length) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#8fb0aa";
    ctx.font = "800 13px Arial";
    ctx.fillText("Noch keine API-Daten", x + w / 2, y + 82);
    ctx.font = "700 11px Arial";
    ctx.fillText("/api/highscores/top", x + w / 2, y + 104);
    return;
  }

  const rowH = w < 230 ? 42 : 40;
  const maxRows = Math.max(1, Math.min(10, Math.floor((h - 58) / rowH)));
  rows.slice(0, maxRows).forEach((row, i) => {
    const ry = y + 50 + i * rowH;
    const rowRect = { x: x + 10, y: ry - 18, w: w - 20, h: rowH - 5 };
    ctx.fillStyle = i < 3 ? "rgba(255,150,20,0.15)" : "rgba(8,20,24,0.64)";
    Utils.roundRect(ctx, rowRect.x, rowRect.y, rowRect.w, rowRect.h, 8);
    ctx.fill();
    ctx.strokeStyle = row.playerId ? "rgba(255,214,86,0.22)" : "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    Utils.roundRect(ctx, rowRect.x, rowRect.y, rowRect.w, rowRect.h, 8);
    ctx.stroke();

    const scoreText = String(Math.round(row[metric] || row.score || 0));
    const rankW = w < 230 ? 27 : 31;
    const scoreW = Math.max(w < 230 ? 48 : 58, Math.min(w < 230 ? 68 : 86, ctx.measureText(scoreText).width + 14));
    const nameMaxW = Math.max(30, w - 30 - rankW - scoreW - 12);

    ctx.textAlign = "left";
    ctx.fillStyle = i === 0 ? "#ffe6a0" : "#ffffff";
    ctx.font = "900 11px Arial";
    ctx.fillText(`#${i + 1}`, x + 16, ry - 2);
    ctx.fillText(fitText(ctx, row.name, nameMaxW, "900 11px Arial"), x + 16 + rankW, ry - 2);

    ctx.textAlign = "right";
    ctx.fillStyle = "#39FF14";
    ctx.fillText(fitText(ctx, scoreText, scoreW, "900 11px Arial"), x + w - 16, ry - 2);

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(223,250,255,0.78)";
    ctx.font = "800 9px Arial";
    const detail = `LVL ${Math.max(0, Math.round(row.level || 0))}  ·  KILLS ${Math.max(0, Math.round(row.kills || 0))}  ·  BUDS ${Math.max(0, Math.round(row.buds || 0))}`;
    ctx.fillText(fitText(ctx, detail, Math.max(40, rowRect.w - 16), ctx.font), rowRect.x + 8, ry + 14);

    if (row.playerId) {
      app.ui.hallProfileRows.push({ id: `hall:profile:${scope || title}:${row.playerId}:${i}`, x: rowRect.x, y: rowRect.y, w: rowRect.w, h: rowRect.h, playerId: row.playerId, entry: row });
      // Row remains clickable through hallProfileRows; no extra PROFILE text here,
      // because the marker can collide with score/name columns on narrow boards.
    }
  });
}

function getHallRecords(hall, entries) {
  const normalized = (entries || []).map(normalizeScoreEntry);
  const bestCombo = normalized.reduce((best, row) => row.combo > best.combo ? row : best, { name: "-", combo: 0 });
  const bestKills = normalized.reduce((best, row) => row.kills > best.kills ? row : best, { name: "-", kills: 0 });
  const bestSurvival = normalized.reduce((best, row) => row.timeMs > best.timeMs ? row : best, { name: "-", timeMs: 0 });
  const clean = normalized.find((row) => row.damageTaken === 0 && row.score > 0) || { name: "-", score: 0 };
  return {
    combo: bestCombo.combo ? `${bestCombo.name} / ${bestCombo.combo}` : "-",
    kills: bestKills.kills ? `${bestKills.name} / ${bestKills.kills}` : "-",
    survival: bestSurvival.timeMs ? `${bestSurvival.name} / ${Math.round(bestSurvival.timeMs / 1000)}s` : "-",
    clean: clean.score ? `${clean.name} / ${clean.score}` : "-"
  };
}

function drawRecordPlaque(ctx, x, y, w, h, title, value, i) {
  const safeW = Math.max(1, Number(w || 1));
  const safeH = Math.max(1, Number(h || 1));
  const radius = Math.max(8, Math.min(14, safeH * 0.26));
  const g = ctx.createLinearGradient(x, y, x + safeW, y + safeH);
  g.addColorStop(0, "rgba(255,205,92,0.24)");
  g.addColorStop(1, "rgba(80,18,4,0.72)");
  ctx.fillStyle = g;
  Utils.roundRect(ctx, x, y, safeW, safeH, radius);
  ctx.fill();
  ctx.strokeStyle = i < 2 ? "rgba(255,220,120,0.85)" : "rgba(255,100,32,0.62)";
  ctx.lineWidth = 1.2;
  Utils.roundRect(ctx, x, y, safeW, safeH, radius);
  ctx.stroke();

  // 1.9.7: Rekord-Kacheln kuerzen und clippen lange Namen/Werte,
  // statt in Nachbarspalten, darunterliegende Boards oder Statuszeilen zu laufen.
  ctx.save();
  ctx.beginPath();
  Utils.roundRect(ctx, x + 4, y + 4, Math.max(1, safeW - 8), Math.max(1, safeH - 8), Math.max(6, radius - 4));
  ctx.clip();

  const padX = Math.max(8, Math.min(12, safeW * 0.08));
  const textW = Math.max(18, safeW - padX * 2);
  const titleSize = safeW < 132 ? 8 : safeW < 168 ? 9 : 10;
  const valueSize = safeW < 132 ? 9 : safeW < 168 ? 10 : 11;
  const titleFont = `900 ${titleSize}px Arial`;
  const valueFont = `800 ${valueSize}px Arial`;
  const titleTop = y + Math.max(8, Math.min(12, safeH * 0.18));
  const titleLineH = titleSize + 3;
  const valueLineH = valueSize + 4;
  const valueTop = Math.min(y + safeH - valueLineH - 8, titleTop + titleLineH + 5);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#ffd88a";
  ctx.font = titleFont;
  ctx.fillText(fitText(ctx, String(title || "-").toUpperCase(), textW, titleFont), x + padX, titleTop);
  ctx.fillStyle = "#ffffff";
  ctx.font = valueFont;
  ctx.fillText(fitText(ctx, String(value || "-"), textW, valueFont), x + padX, valueTop);
  ctx.restore();
}
function estimateHallScrollAreaWidth(w, h) {
  const mobileShell = w < 520 || h < 720;
  const pad = mobileShell ? Math.max(8, Math.min(16, w * 0.028)) : Math.max(14, Math.min(30, w * 0.035));
  return Math.max(10, w - pad * 2);
}

function getHallBoardGrid(boardCount, mobile, areaW, gap) {
  const count = Math.max(0, Number(boardCount || 0));
  const safeGap = Math.max(0, Number(gap || 0));
  const safeAreaW = Math.max(1, Number(areaW || 1));
  const columns = mobile ? 1 : Math.max(1, Math.min(count || 1, safeAreaW < 680 ? 2 : 3));
  const rows = Math.max(1, Math.ceil(Math.max(1, count) / columns));
  const cardW = mobile ? Math.max(1, safeAreaW - 8) : Math.max(1, (safeAreaW - safeGap * (columns - 1) - 8) / columns);
  return { columns, rows, cardW };
}

function getRecordPlaqueLayout(areaW, mobile, gap) {
  const count = 4;
  const safeAreaW = Math.max(1, Number(areaW || 1));
  const safeGap = Math.max(8, Number(gap || 8));
  const columns = safeAreaW < 340 ? 1 : (mobile || safeAreaW < 760 ? 2 : 4);
  const rows = Math.ceil(count / columns);
  const w = Math.max(1, (safeAreaW - safeGap * (columns - 1) - 8) / columns);
  const h = columns === 1 ? 60 : (mobile ? 58 : 56);
  const rowGap = columns === 1 ? 10 : (mobile ? 12 : 10);
  const totalH = rows * h + Math.max(0, rows - 1) * rowGap;
  return { columns, rows, w, h, gap: safeGap, rowGap, totalH };
}

function drawRecordPlaques(ctx, area, y, mobile, gap, records) {
  const plaques = [
    ["Highest Combo", records.combo],
    ["Most Pests Killed", records.kills],
    ["Longest Survival", records.survival],
    ["Clean Run Champion", records.clean]
  ];
  const layout = getRecordPlaqueLayout(area.w, mobile, gap);
  plaques.forEach(([title, value], index) => {
    const row = Math.floor(index / layout.columns);
    const col = index % layout.columns;
    drawRecordPlaque(
      ctx,
      area.x + col * (layout.w + layout.gap),
      y + row * (layout.h + layout.rowGap),
      layout.w,
      layout.h,
      title,
      value,
      index
    );
  });
  return layout.totalH;
}


function hallText(key, fallback) {
  return String(global.BCBSDCLanguage?.t?.(key, fallback) || fallback || key || "");
}

function getHallNoticeHeight(areaW, mobile) {
  const safeW = Math.max(1, Number(areaW || 1));
  return safeW < 420 || mobile ? 46 : 44;
}

function drawHallNotice(ctx, area, y, text, mobile = false) {
  const safeW = Math.max(1, Number(area?.w || 1));
  const noticeH = getHallNoticeHeight(safeW, mobile);
  const padX = safeW < 420 ? 10 : 14;
  const x = Number(area?.x || 0);
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x + safeW, y + noticeH);
  g.addColorStop(0, "rgba(255,209,102,0.18)");
  g.addColorStop(1, "rgba(0,229,255,0.08)");
  ctx.fillStyle = g;
  Utils.roundRect(ctx, x, y, Math.max(2, safeW - 8), noticeH, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.40)";
  ctx.lineWidth = 1.2;
  Utils.roundRect(ctx, x + 0.5, y + 0.5, Math.max(2, safeW - 9), Math.max(2, noticeH - 1), 12);
  ctx.stroke();
  Utils.roundRect(ctx, x + 6, y + 6, Math.max(2, safeW - 20), Math.max(2, noticeH - 12), 10);
  ctx.clip();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,231,173,0.96)";
  const font = safeW < 420 ? "800 10px Arial" : "800 12px Arial";
  ctx.font = font;
  ctx.fillText(fitText(ctx, text, Math.max(20, safeW - 8 - padX * 2), font), x + (safeW - 8) * 0.5, y + noticeH * 0.5);
  ctx.restore();
  return noticeH;
}

function getHallHeaderClearY(y, w) {
  const tiny = w < 460;
  const compact = w < 760;
  const claimBaseline = y + (tiny ? 80 : compact ? 92 : 100);
  const claimFontPx = tiny ? 11 : compact ? 12 : 14;
  // 1.9.7 runtime hardening: the account hint is content, not a fourth header line.
  // Keep it below the complete title/subtitle/claim stack so mode subtitles like
  // "Classic / Bud Bunker / Bug Hunter" can never be overpainted.
  return Math.round(claimBaseline + claimFontPx + (tiny ? 30 : compact ? 34 : 38));
}

function reserveHallHeaderSpace(app, area, contentH, minY) {
  if (!area || !Number.isFinite(Number(minY)) || area.y >= minY) return area;
  const bottom = area.y + area.h;
  area.y = Math.round(minY);
  area.h = Math.max(64, Math.round(bottom - area.y));
  area.maxScroll = Math.max(0, Math.ceil(Number(contentH || 0) - area.h));
  app.ui = app.ui || {};
  app.ui.scroll = app.ui.scroll || {};
  app.ui.scroll.scores = Math.max(0, Math.min(area.maxScroll, Number(app.ui.scroll.scores || 0)));
  app.ui.infoScrollArea = area;
  return area;
}

function fallbackLeaderboardModes() {
  return [
    { key: "classic_desktop", label: "CLASSIC DESKTOP" },
    { key: "classic_mobile", label: "CLASSIC MOBILE" },
    { key: "bud_bunker_desktop", label: "BUD BUNKER DESKTOP" },
    { key: "bud_bunker_mobile", label: "BUD BUNKER MOBILE" },
    { key: "bug_hunter_desktop", label: "BUG HUNTER DESKTOP" },
    { key: "bug_hunter_mobile", label: "BUG HUNTER MOBILE" }
  ];
}

function getHallBoards(hall) {
  const meta = Array.isArray(hall?.leaderboardMeta) && hall.leaderboardMeta.length
    ? hall.leaderboardMeta
    : (global.BCBSDCArcadeModes?.leaderboardModes?.() || fallbackLeaderboardModes());
  const leaderboards = hall?.leaderboards && typeof hall.leaderboards === "object" ? hall.leaderboards : null;
  return meta.map((board) => {
    const key = String(board?.key || "classic_desktop");
    const entries = leaderboards && Array.isArray(leaderboards[key])
      ? leaderboards[key]
      : (key === "classic_desktop" ? (hall?.allTime || []) : key === "bud_bunker_desktop" ? (hall?.daily || []) : key === "bug_hunter_desktop" ? (hall?.weekly || []) : []);
    return {
      key,
      title: String(board?.label || global.BCBSDCArcadeModes?.displayLabelForScoreMode?.(key) || key).toUpperCase(),
      entries: Array.isArray(entries) ? entries : [],
      meta: board
    };
  });
}

function drawHallOfFlame(ctx, app, x, y, w, h, t) {
  drawHubTitle(
    ctx,
    x,
    y,
    w,
    hallText("hall.flame.title", "Hall of Flame"),
    hallText("hall.flame.subtitle", "Classic / Bud Bunker / Bug Hunter"),
    hallText("hall.flame.claim", "Separate Toplisten pro Arcade-Modus und Mobile/Desktop.")
  );
  const hall = app.hallOfFlame || {};
  const boards = getHallBoards(hall);
  const status = hall.loading ? "loading" : hall.error ? "offline" : hall.empty ? "empty" : hall.loadedAt ? "live" : "waiting";
  const mobile = w < 760;
  const gap = mobile ? 12 : 14;
  const listH = mobile ? 408 : Math.max(260, Math.min(330, (h - 236) / 2));
  const estimatedAreaW = estimateHallScrollAreaWidth(w, h);
  const boardGrid = getHallBoardGrid(boards.length, mobile, estimatedAreaW, gap);
  const boardRows = boardGrid.rows;
  const plaqueGrid = getRecordPlaqueLayout(estimatedAreaW, mobile, gap);
  const noticeH = getHallNoticeHeight(estimatedAreaW, mobile);
  // Hall-of-Flame Layout-Guard: Anzahl der Boards darf nie hart auf zwei
  // Desktop-Zeilen festgenagelt werden. Tutorial/Desktop-Mobile fuegt weitere
  // Boards hinzu; Rekord-Kacheln muessen danach dynamisch nach unten wandern.
  const boardBlockH = mobile
    ? (listH * boards.length + gap * Math.max(1, boards.length))
    : (listH * boardRows + gap * boardRows);
  const contentH = noticeH + gap + boardBlockH + plaqueGrid.totalH + 46;
  const footerButtons = [
    ["AKTUELLE EVENTS", "events"], ["SHOP VITRINE", "shop"], ["PLAY GAME", "play"], ["INFERNO HUB", "credits"]
  ];
  const footerColumns = getInfoButtonColumns(footerButtons, w, w < 520 ? 2 : undefined);
  const footerH = getHubFooterHeight(footerButtons, w, footerColumns);
  const shell = drawHubScrollShell(ctx, app, "scores", x, y, w, h, contentH, footerH);
  const area = reserveHallHeaderSpace(app, shell.area, contentH, getHallHeaderClearY(y, w));
  const scroll = Math.max(0, Math.min(area.maxScroll || 0, shell.scroll || 0));

  app.ui.hallProfileRows = [];
  beginHubScrollClip(ctx, area, scroll);
  let cy = area.y + (mobile ? 2 : 4);
  cy += drawHallNotice(ctx, area, cy, hallText("hall.notice.boundAccount", "Hinweis: Nur gebundene Accounts können Highscores posten."), mobile) + gap;
  if (mobile) {
    boards.forEach((board) => {
      drawLeaderboardList(ctx, app, area.x, cy, area.w - 8, listH, board.title, board.entries, "score", board.key, board.meta);
      cy += listH + gap;
    });
  } else {
    const grid = getHallBoardGrid(boards.length, false, area.w, gap);
    const listW = grid.cardW;
    boards.forEach((board, index) => {
      const row = Math.floor(index / grid.columns);
      const col = index % grid.columns;
      drawLeaderboardList(ctx, app, area.x + col * (listW + gap), cy + row * (listH + gap), listW, listH, board.title, board.entries, "score", board.key, board.meta);
    });
    cy += grid.rows * listH + gap * grid.rows;
  }

  const allEntries = boards.flatMap((board) => board.entries || []);
  const records = getHallRecords(hall, allEntries);
  cy += drawRecordPlaques(ctx, area, cy, mobile, gap, records);
  ctx.textAlign = "left";
  ctx.fillStyle = status === "live" ? "#39FF14" : status === "loading" ? "#00E5FF" : "#ffd88a";
  ctx.font = "800 12px Arial";
  const loaded = hall.loadedAt ? new Date(hall.loadedAt).toLocaleTimeString() : "-";
  const challenges = (global.BCBSDCCommunityChallenges?.list?.() || []).slice(0, 3).map((c) => c.title).join(" · ");
  ctx.fillText(fitText(ctx, `TRUSTED LEADERBOARDS: ${status.toUpperCase()}   UPDATED: ${loaded}${hall.error ? `   ·   ${hall.error}` : ""}`, area.w - 12, "800 12px Arial"), area.x, cy + 18);
  ctx.fillStyle = "rgba(223,250,255,0.68)";
  ctx.font = "800 10px Arial";
  ctx.fillText(fitText(ctx, `CHALLENGES: ${challenges || "Daily Bud Bunker · Daily Bug Hunter · Weekend Classic Storm"}`, area.w - 12, "800 10px Arial"), area.x, cy + 34);
  endHubScrollClip(ctx, area, scroll);

  drawHubFooterButtons(ctx, app, x, y, w, h, footerButtons, footerColumns);
}

  Object.assign(parts, {
    normalizeScoreEntry,
    drawLeaderboardList,
    getHallRecords,
    drawRecordPlaque,
    estimateHallScrollAreaWidth,
    getHallBoardGrid,
    getRecordPlaqueLayout,
    drawRecordPlaques,
    hallText,
    getHallNoticeHeight,
    drawHallNotice,
    getHallHeaderClearY,
    reserveHallHeaderSpace,
    fallbackLeaderboardModes,
    getHallBoards,
    drawHallOfFlame
  });

  global.BudGfxScreenRefresh?.();
})(window);
