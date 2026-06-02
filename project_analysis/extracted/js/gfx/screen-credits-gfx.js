/**
 * gfx/screen-credits-gfx.js
 * -----------------------------------------------------------------------------
 * Credits- und Product-Universe-Hub.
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
  const fitText = (...args) => parts.fitText?.(...args);
  const wrapTextLines = (...args) => parts.wrapTextLines?.(...args);
  const drawSmallText = (...args) => parts.drawSmallText?.(...args);
  const drawHubTitle = (...args) => parts.drawHubTitle?.(...args);
  const getInfoButtonColumns = (...args) => parts.getInfoButtonColumns?.(...args);
  const getHubFooterHeight = (...args) => parts.getHubFooterHeight?.(...args);
  const drawHubScrollShell = (...args) => parts.drawHubScrollShell?.(...args);
  const beginHubScrollClip = (...args) => parts.beginHubScrollClip?.(...args);
  const endHubScrollClip = (...args) => parts.endHubScrollClip?.(...args);
  const drawBuildInfo = (...args) => parts.drawBuildInfo?.(...args);
  const drawHubFooterButtons = (...args) => parts.drawHubFooterButtons?.(...args);

function drawCreditBlock(ctx, x, y, w, h, rows) {
  drawPanel(ctx, x, y, w, h, "CREDITS", "#39FF14");
  const mobile = w < 520 || h < 250;
  const pad = Math.max(10, Math.min(18, w * 0.055));
  const usable = Math.max(40, h - (mobile ? 44 : 54));
  const rowH = Math.max(mobile ? 22 : 26, Math.min(mobile ? 34 : 44, usable / Math.max(1, rows.length)));
  const maxRows = Math.max(3, Math.floor(usable / rowH));
  ctx.save();
  ctx.beginPath();
  Utils.roundRect(ctx, x + 4, y + 34, Math.max(4, w - 8), Math.max(8, h - 38), 14);
  ctx.clip();
  rows.slice(0, maxRows).forEach(([label, value], i) => {
    const ry = y + (mobile ? 42 : 48) + i * rowH;
    const labelFont = mobile ? "800 9px Arial" : "800 10px Arial";
    const valueFont = mobile ? "800 10px Arial" : "800 12px Arial";
    ctx.textAlign = "left";
    ctx.fillStyle = "#8fb0aa";
    ctx.font = labelFont;
    ctx.fillText(fitText(ctx, String(label).toUpperCase(), w - pad * 2, labelFont), x + pad, ry);
    ctx.fillStyle = "#ffffff";
    ctx.font = valueFont;
    const valueLines = wrapTextLines(ctx, value, w - pad * 2, valueFont, mobile ? 1 : 2);
    valueLines.forEach((line, j) => ctx.fillText(fitText(ctx, line, w - pad * 2, valueFont), x + pad, ry + (mobile ? 13 : 17) + j * (mobile ? 12 : 14)));
  });
  ctx.restore();
}

function drawProductUniverse(ctx, app, x, y, w, h, compact = false) {
  drawPanel(ctx, x, y, w, h, "PRODUCT UNIVERSE", "#00E5FF");
  const items = [
    ["InfernoHarvest", "Shop, Grow Culture, Community und Events."],
    ["Arcade Traffic", "Game-Hubs führen sauber zu Shop, Events und Hall of Flame."],
    ["Drops & Rewards", "Seeds, Terps, Tokens und kosmetische Progression."],
    ["Campaign Hooks", "Daily Runs, Prize Events und Grower-Challenges."],
    ["Brand Loop", "Spielen, scoren, teilen, wiederkommen."]
  ];
  const pad = Math.max(12, Math.min(18, w * 0.055));
  const rowGap = compact ? 10 : 12;
  const rowH = Math.max(42, Math.min(64, (h - 58 - rowGap * (items.length - 1)) / items.length));
  ctx.save();
  ctx.beginPath();
  Utils.roundRect(ctx, x + 4, y + 34, Math.max(4, w - 8), Math.max(8, h - 38), 14);
  ctx.clip();
  items.forEach(([title, text], i) => {
    const ry = y + 46 + i * (rowH + rowGap);
    ctx.fillStyle = "rgba(0,229,255,0.08)";
    Utils.roundRect(ctx, x + pad, ry, w - pad * 2, rowH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,229,255,0.30)";
    ctx.lineWidth = 1;
    Utils.roundRect(ctx, x + pad, ry, w - pad * 2, rowH, 12);
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 12px Arial";
    ctx.fillText(fitText(ctx, title, w - pad * 2 - 18, "900 12px Arial"), x + pad + 10, ry + 19);
    drawSmallText(ctx, text, x + pad + 10, ry + 37, w - pad * 2 - 20, "#9fd8cc", compact ? 9 : 10, compact ? 1 : 2);
  });
  ctx.restore();
}

function drawCreditsHub(ctx, app, x, y, w, h, t) {
  drawHubTitle(ctx, x, y, w, "BudCatcher BudStorm – Drop Control", "An InfernoHarvest Arcade Experience", "Catch the Drop. Control the Storm.");

  const mobile = w < 760;
  const tinyMobile = w < 520 || h < 620 || !!app?.device?.isMobile;
  const gap = tinyMobile ? 10 : mobile ? 14 : 18;
  const contentW = Math.max(220, w - 60);
  const blockH = tinyMobile ? Math.max(174, Math.min(208, h * 0.31)) : mobile ? 238 : Math.max(260, h - 205);
  const contentH = mobile ? (blockH * 3 + gap * 2 + (tinyMobile ? 18 : 36)) : Math.max(260, h - 205);
  const footerButtons = [
    ["PLAY GAME", "play"], ["INFERNO EVENTS", "events"], ["HALL OF FLAME", "hall"], ["SHOP", "shop"], ["CONTACT", "contact"]
  ];
  const footerColumns = getInfoButtonColumns(footerButtons, w, w < 520 ? 2 : undefined);
  const footerH = getHubFooterHeight(footerButtons, w, footerColumns);
  const shell = drawHubScrollShell(ctx, app, "credits", x, y, w, h, contentH, footerH);
  const area = shell.area;
  const scroll = shell.scroll;

  beginHubScrollClip(ctx, area, scroll);
  const cy = area.y;
  if (mobile) {
    drawCreditBlock(ctx, area.x, cy, area.w - 8, blockH, [
      ["Concept & Direction", "Mathias P.R. Hinkel / ThreadCore"],
      ["Brand Universe", "InfernoHarvest"],
      ["Game Design", "PHROZEN / ThreadCore"],
      ["Programming / Engineering", "ThreadCore Systems"],
      ["Canvas Runtime / UI / FX", "BudStorm Canvas Engine"],
      ["Testing & Balancing", "Grower4Grower Community"]
    ]);
    drawProductUniverse(ctx, app, area.x, cy + blockH + gap, area.w - 8, blockH, true);
    drawBuildInfo(ctx, app, area.x, cy + (blockH + gap) * 2, area.w - 8, blockH, window.CONFIG || {});
  } else {
    const colGap = 18;
    const leftW = Math.round(area.w * 0.39);
    const midW = Math.round(area.w * 0.31);
    const rightW = area.w - leftW - midW - colGap * 2 - 8;
    drawCreditBlock(ctx, area.x, cy, leftW, blockH, [
      ["Concept & Direction", "Mathias P.R. Hinkel / ThreadCore"],
      ["Brand Universe", "InfernoHarvest"],
      ["Game Design", "PHROZEN / ThreadCore"],
      ["Programming / Engineering", "ThreadCore Systems"],
      ["Canvas Runtime / UI / FX", "BudStorm Canvas Engine"],
      ["Audio / SFX", "Inferno Arcade Sound System"],
      ["Sprites / Visual Assets", "InfernoHarvest Asset Lab"],
      ["Testing & Balancing", "Grower4Grower Community"]
    ]);
    drawProductUniverse(ctx, app, area.x + leftW + colGap, cy, midW, blockH);
    drawBuildInfo(ctx, app, area.x + leftW + midW + colGap * 2, cy, rightW, blockH, window.CONFIG || {});
  }
  endHubScrollClip(ctx, area, scroll);

  if (footerH < 110) {
    drawSmallText(ctx, "Respect to every grower, tester, coder and night-shift grinder who helped shape the storm.", x + 34, y + h - footerH - 8, w - 68, "#d7fff4", 12, 2);
  }
  drawHubFooterButtons(ctx, app, x, y, w, h, footerButtons, footerColumns);
}

  Object.assign(parts, {
    drawCreditBlock,
    drawProductUniverse,
    drawCreditsHub
  });

  global.BudGfxScreenRefresh?.();
})(window);
