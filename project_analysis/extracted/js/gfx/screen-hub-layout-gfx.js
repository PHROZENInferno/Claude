/**
 * gfx/screen-hub-layout-gfx.js
 * -----------------------------------------------------------------------------
 * Gemeinsame Hub-Layout-, Text-, Scroll- und Button-Helfer.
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

function localizeText(value, fallback = "") {
  const raw = String(value === undefined || value === null || value === "" ? fallback : value);
  try {
    return global.BCBSDCLanguage?.literal?.(raw) || raw;
  } catch (_) {
    return raw;
  }
}

const INFO_BUTTON_TOOLTIPS = Object.freeze({
  play: { key: "menu.info.play.tooltip", fallback: "Zurück zur Modusauswahl und zum Start neuer Runs.", accent: "#39FF14" },
  events: { key: "menu.info.events.tooltip", fallback: "Öffnet Daily Events und Inferno-Eventläufe.", accent: "#00E5FF" },
  hall: { key: "menu.info.hall.tooltip", fallback: "Öffnet Hall of Flame mit Leaderboards und Rekorden.", accent: "#ffd45a" },
  scores: { key: "menu.info.hall.tooltip", fallback: "Öffnet Hall of Flame mit Leaderboards und Rekorden.", accent: "#ffd45a" },
  credits: { key: "menu.info.credits.tooltip", fallback: "Öffnet Inferno Hub mit Credits und Projektinfos.", accent: "#B026FF" },
  shop: { key: "menu.info.shop.tooltip", fallback: "Öffnet den Shop-Hub im Client.", accent: "#39FF14" },
  shop_external: { key: "menu.info.shop_external.tooltip", fallback: "Öffnet die externe InfernoHarvest-Shopseite.", accent: "#39FF14" },
  shop_product_external: { key: "menu.info.shop_product_external.tooltip", fallback: "Öffnet die ausgewählte Produktseite im Shop.", accent: "#39FF14" },
  contact: { key: "menu.info.contact.tooltip", fallback: "Erstellt eine Kontaktmail an InfernoHarvest.", accent: "#00E5FF" }
});

function getInfoButtonTooltip(action) {
  const key = String(action || "").toLowerCase();
  const entry = INFO_BUTTON_TOOLTIPS[key] || { key: `menu.info.${key}.tooltip`, fallback: "Öffnet den gewählten Hub-Bereich.", accent: "#00E5FF" };
  const fallback = String(entry.fallback || "");
  return {
    key: entry.key,
    fallback,
    text: global.BCBSDCLanguage?.t?.(entry.key, fallback) || fallback,
    accent: entry.accent || "#00E5FF"
  };
}
function drawInfernoHubBackdrop(ctx, x, y, w, h, t, key) {
  const flameMode = key === "scores";

  ctx.fillStyle = "rgba(2,7,10,0.92)";
  Utils.roundRect(ctx, x, y, w, h, 28);
  ctx.fill();

  if (flameMode) {
    // Hall of Flame 1.9.7: bewusst clean. Keine animierten Partikel, keine
    // Flame-FX und keine bewegten Linien, damit die Toplisten lesbar bleiben.
    const clean = ctx.createLinearGradient(x, y, x + w, y + h);
    clean.addColorStop(0, "rgba(13,19,22,0.96)");
    clean.addColorStop(0.55, "rgba(5,10,13,0.94)");
    clean.addColorStop(1, "rgba(18,13,7,0.94)");
    ctx.fillStyle = clean;
    Utils.roundRect(ctx, x, y, w, h, 28);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,185,40,0.88)";
    ctx.lineWidth = 2;
    Utils.roundRect(ctx, x, y, w, h, 28);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,214,86,0.22)";
    ctx.lineWidth = 1;
    Utils.roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 22);
    ctx.stroke();
    return;
  }

  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, "rgba(0,229,255,0.12)");
  bg.addColorStop(0.5, "rgba(4,10,16,0.82)");
  bg.addColorStop(1, "rgba(176,38,255,0.18)");
  ctx.fillStyle = bg;
  Utils.roundRect(ctx, x, y, w, h, 28);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  Utils.roundRect(ctx, x, y, w, h, 28);
  ctx.clip();

  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = "rgba(57,255,20,0.32)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 34; i += 1) {
    const yy = y + ((i * 37 + t * 28) % Math.max(1, h));
    ctx.beginPath();
    ctx.moveTo(x + 16, yy);
    ctx.lineTo(x + w - 16, yy + Math.sin(i * 1.7 + t) * 9);
    ctx.stroke();
  }

  for (let i = 0; i < 42; i += 1) {
    const px = x + ((i * 97 + Math.sin(t + i) * 120) % w);
    const py = y + h - ((t * (22 + (i % 5) * 8) + i * 53) % h);
    const r = 1.2 + (i % 4) * 0.7;
    ctx.fillStyle = "rgba(0,229,255,0.34)";
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 13; i += 1) {
    const fx = x + (i + 0.5) * (w / 13);
    const fy = y + h - 18 - Math.abs(Math.sin(t * 1.8 + i)) * 38;
    const fh = 22 + Math.abs(Math.sin(t * 2.4 + i * 1.3)) * 46;
    const grad = ctx.createLinearGradient(fx, fy + fh, fx, fy - fh);
    grad.addColorStop(0, "rgba(255,80,0,0)");
    grad.addColorStop(0.35, "rgba(57,255,20,0.12)");
    grad.addColorStop(1, "rgba(176,38,255,0.32)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - 18, fy + 28);
    ctx.quadraticCurveTo(fx - 28, fy - fh * 0.18, fx, fy - fh);
    ctx.quadraticCurveTo(fx + 28, fy - fh * 0.2, fx + 18, fy + 28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(57,255,20,0.82)";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, x, y, w, h, 28);
  ctx.stroke();

  ctx.strokeStyle = "rgba(176,38,255,0.42)";
  ctx.lineWidth = 1;
  Utils.roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 22);
  ctx.stroke();
}

function translatedText(text) {
  return global.BCBSDCLanguage?.literal?.(text) ?? text;
}

function fitText(ctx, text, maxW, font) {
  return clampText(ctx, translatedText(text), Math.max(10, maxW), font, "-");
}

function drawHubScrollShell(ctx, app, key, x, y, w, h, contentH, footerH = 74) {
  const mobile = w < 520 || h < 720;
  const pad = mobile ? Math.max(8, Math.min(16, w * 0.028)) : Math.max(14, Math.min(30, w * 0.035));
  const baseTop = y + (mobile ? Math.max(56, Math.min(78, h * 0.115)) : Math.max(86, Math.min(118, h * 0.18)));
  // 1.9.7: Hall-of-Flame has a four-line header stack. Its own hint line must
  // never share vertical space with the title subtitle/claim, so the scroll shell
  // starts below the complete header instead of using the generic hub offset.
  const scoreHeaderTop = y + (mobile ? Math.max(124, Math.min(176, h * 0.300)) : Math.max(164, Math.min(206, h * 0.300)));
  const top = String(key || "") === "scores" ? Math.max(baseTop, scoreHeaderTop) : baseTop;
  const safeFooterH = Math.max(mobile ? 46 : 52, Number(footerH || 74));
  const bottom = y + h - safeFooterH;
  const viewportH = Math.max(64, bottom - top);
  const area = {
    key,
    x: x + pad,
    y: top,
    w: Math.max(10, w - pad * 2),
    h: viewportH,
    maxScroll: Math.max(0, Math.ceil(contentH - viewportH))
  };
  app.ui.infoScrollArea = area;
  app.ui.scroll = app.ui.scroll || {};
  const scroll = setUiScroll(app, key, getUiScroll(app, key), area.maxScroll);
  return { area, scroll, pad, footerY: y + h - safeFooterH + 34, footerH: safeFooterH };
}

function getInfoButtonColumns(buttons, w, columnsOverride) {
  const count = Array.isArray(buttons) ? buttons.length : 0;
  if (count <= 0) return 1;
  if (Number.isFinite(Number(columnsOverride)) && Number(columnsOverride) > 0) {
    return Math.max(1, Math.min(count, Math.floor(Number(columnsOverride))));
  }
  if (w < 360 && count > 2) return 1;
  if (w < 560 && count > 2) return 2;
  return count;
}

function getInfoButtonRowMetrics(buttons, w, columnsOverride) {
  const safeW = Math.max(1, Number(w || 1));
  const gap = safeW < 420 ? 8 : 10;
  const count = Array.isArray(buttons) ? buttons.length : 0;
  const rawColumns = getInfoButtonColumns(buttons, safeW, columnsOverride);
  const columns = Math.max(1, Math.min(Math.max(1, count), rawColumns));
  const rows = Math.max(1, Math.ceil(Math.max(1, count) / columns));
  const bh = safeW < 420 ? 36 : 38;
  const availableBw = Math.max(44, (safeW - gap * (columns - 1)) / columns);
  const preferredMin = safeW < 360 ? 72 : safeW < 420 ? 88 : 104;
  const bw = Math.round(Math.max(Math.min(preferredMin, availableBw), Math.min(210, availableBw)));
  return { gap, count, columns, rows, bh, bw, totalH: rows * bh + Math.max(0, rows - 1) * gap };
}

function getHubFooterHeight(buttons, w, columnsOverride) {
  const metrics = getInfoButtonRowMetrics(buttons, w, columnsOverride);
  return Math.max(64, Math.ceil(metrics.totalH + (w < 420 ? 22 : 26)));
}

function drawHubFooterButtons(ctx, app, x, y, w, h, buttons, columnsOverride) {
  app.ui = app.ui || {};
  app.ui.infoButtonTooltip = null;
  app.ui.infoButtons = [];
  const pad = Math.max(14, Math.min(30, w * 0.035));
  const metrics = getInfoButtonRowMetrics(buttons, w - pad * 2, columnsOverride);
  const bottomPad = w < 420 ? 10 : 12;
  const btnY = y + h - bottomPad - metrics.totalH;
  return drawInfoButtonRow(ctx, app, x + pad, btnY, w - pad * 2, buttons, metrics.columns);
}

function beginHubScrollClip(ctx, area, scroll) {
  ctx.save();
  ctx.beginPath();
  Utils.roundRect(ctx, area.x, area.y, area.w, area.h, 18);
  ctx.clip();
  ctx.translate(0, -scroll);
}

function endHubScrollClip(ctx, area, scroll) {
  ctx.restore();
  drawScrollBar(ctx, area, scroll, area.maxScroll);
}

function getUiScroll(app, key) {
  app.ui = app.ui || {};
  app.ui.scroll = app.ui.scroll || {};
  const k = String(key || "default");
  const value = Number(app.ui.scroll[k] || 0);
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function setUiScroll(app, key, value, maxScroll) {
  app.ui = app.ui || {};
  app.ui.scroll = app.ui.scroll || {};
  const max = Math.max(0, Number(maxScroll || 0));
  const next = Math.max(0, Math.min(max, Number(value || 0)));
  app.ui.scroll[String(key || "default")] = next;
  return next;
}

function clampText(ctx, text, maxW, font, fallback = "") {
  const raw = localizeText(text, fallback);
  ctx.font = font;
  if (ctx.measureText(raw).width <= maxW) return raw;
  let out = raw;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
  return `${out}…`;
}

function wrapTextLines(ctx, text, maxW, font, maxLines = 999) {
  ctx.font = font;
  const limit = Math.max(1, Number(maxW || 1));
  const source = localizeText(text, "");
  const words = String(source || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = [];
  let line = "";
  const pushLine = (value) => {
    if (lines.length < maxLines) lines.push(value);
  };
  const splitLongWord = (word) => {
    let rest = String(word || "");
    while (rest && ctx.measureText(rest).width > limit) {
      let part = rest;
      while (part.length > 1 && ctx.measureText(`${part}…`).width > limit) part = part.slice(0, -1);
      pushLine(`${part}…`);
      rest = rest.slice(part.length);
      if (lines.length >= maxLines) return "";
    }
    return rest;
  };
  for (const rawWord of words) {
    const word = ctx.measureText(rawWord).width > limit ? splitLongWord(rawWord) : rawWord;
    if (!word || lines.length >= maxLines) return lines;
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > limit && line) {
      pushLine(line);
      if (lines.length >= maxLines) return lines;
      line = word;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawWrappedLines(ctx, lines, x, y, color, font, lineH) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  lines.forEach((line, i) => {
    const value = localizeText(line, line);
    ctx.fillText(value, x, y + i * lineH);
  });
  ctx.restore();
}

function drawScrollBar(ctx, area, scroll, maxScroll) {
  const max = Math.max(0, Number(maxScroll || 0));
  if (!area || max <= 2) return;

  const defaultTrackW = Math.max(4, Math.min(6, Math.round(Math.min(area.w || 0, area.h || 0) * 0.012)));
  const requestedTrackW = Number(area.scrollbarWidth || area.scrollBarWidth || 0);
  const trackW = Math.max(4, Math.min(9, Math.round(requestedTrackW > 0 ? requestedTrackW : defaultTrackW)));
  const pad = Math.max(2, Math.min(8, Math.round(trackW * 1.2)));
  const track = area.scrollbarTrack || area.scrollBarTrack || null;
  const outside = area.scrollbarOutside === true || area.scrollBarOutside === true;
  const outsideGap = Math.max(0, Number(area.scrollbarOutsideGap ?? area.scrollBarOutsideGap ?? area.scrollbarGap ?? 0) || 0);

  let trackX;
  if (track && Number.isFinite(Number(track.x))) {
    trackX = Math.round(Number(track.x));
  } else if (outside) {
    const desired = Math.round(Number(area.x || 0) + Number(area.w || 0) + outsideGap);
    const minX = Number.isFinite(Number(area.scrollbarMinX)) ? Math.round(Number(area.scrollbarMinX)) : -1000000;
    const maxX = Number.isFinite(Number(area.scrollbarMaxX)) ? Math.round(Number(area.scrollbarMaxX)) : 1000000;
    trackX = Math.max(minX, Math.min(maxX, desired));
  } else {
    trackX = Math.round(Math.min(area.x + area.w - trackW - pad, Math.max(area.x + pad, area.x + area.w - trackW - 1)));
  }

  const trackY = Math.round(track && Number.isFinite(Number(track.y)) ? Number(track.y) : area.y + pad);
  const rawTrackH = track && Number.isFinite(Number(track.h)) ? Number(track.h) : area.h - pad * 2;
  const trackH = Math.max(20, Math.round(rawTrackH));
  const ratio = Math.max(0.08, Math.min(1, area.h / (area.h + max)));
  const thumbH = Math.max(24, Math.round(trackH * ratio));
  const thumbY = trackY + Math.round((trackH - thumbH) * Math.max(0, Math.min(1, scroll / max)));

  ctx.save();
  ctx.fillStyle = outside ? "rgba(255,255,255,0.075)" : "rgba(255,255,255,0.10)";
  Utils.roundRect(ctx, trackX, trackY, trackW, trackH, Math.max(4, Math.round(trackW * 0.8)));
  ctx.fill();
  ctx.fillStyle = "rgba(57,255,20,0.72)";
  Utils.roundRect(ctx, trackX, thumbY, trackW, thumbH, Math.max(4, Math.round(trackW * 0.8)));
  ctx.fill();
  ctx.restore();
}

function drawHubTitle(ctx, x, y, w, title, subtitle, claim) {
  const compact = w < 760;
  const tiny = w < 460;
  const titleFont = tiny ? "900 20px Sport, Urban, Arial" : compact ? "900 25px Sport, Urban, Arial" : "900 34px Sport, Urban, Arial";
  const subFont = tiny ? "800 13px Arial" : compact ? "800 15px Arial" : "800 18px Arial";
  const claimFont = tiny ? "700 11px Arial" : compact ? "700 12px Arial" : "700 14px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = titleFont;
  ctx.shadowColor = "rgba(57,255,20,0.78)";
  ctx.shadowBlur = compact ? 9 : 14;
  ctx.fillText(clampText(ctx, title, w - 28, titleFont), x + w / 2, y + (tiny ? 35 : compact ? 42 : 48));
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#00E5FF";
  ctx.font = subFont;
  ctx.fillText(clampText(ctx, subtitle, w - 28, subFont), x + w / 2, y + (tiny ? 60 : compact ? 69 : 76));
  ctx.fillStyle = "#ffd88a";
  ctx.font = claimFont;
  ctx.fillText(clampText(ctx, claim, w - 28, claimFont), x + w / 2, y + (tiny ? 80 : compact ? 92 : 100));
}

function drawPanel(ctx, x, y, w, h, title, color) {
  ctx.fillStyle = "rgba(3,12,16,0.78)";
  Utils.roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  Utils.roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "900 13px Arial";
  ctx.textAlign = "left";
  ctx.fillText(title, x + 16, y + 25);
}

function drawPlaque(ctx, x, y, w, h, rank, title, sub, i) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "rgba(255,205,92,0.28)");
  g.addColorStop(0.55, "rgba(32,12,4,0.84)");
  g.addColorStop(1, "rgba(255,62,12,0.22)");
  ctx.fillStyle = g;
  Utils.roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = i < 3 ? "rgba(255,220,120,0.95)" : "rgba(255,100,32,0.65)";
  ctx.lineWidth = 1.7;
  Utils.roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  // 1.9.7: Plaque text is clipped and fitted defensively for narrow/mobile cards.
  ctx.save();
  Utils.roundRect(ctx, x + 8, y + 8, Math.max(2, w - 16), Math.max(2, h - 16), 12);
  ctx.clip();
  const textW = Math.max(24, w - 32);
  ctx.fillStyle = "#ffd88a";
  const rankFont = `900 ${Math.max(9, Math.min(12, Math.round(h * 0.14)))}px Arial`;
  ctx.font = rankFont;
  ctx.textAlign = "left";
  ctx.fillText(clampText(ctx, rank.toUpperCase(), textW, rankFont), x + 16, y + Math.max(18, h * 0.26));
  ctx.fillStyle = "#ffffff";
  const titleFont = `900 ${Math.max(12, Math.min(18, Math.round(h * 0.20)))}px Arial`;
  ctx.font = titleFont;
  ctx.fillText(clampText(ctx, title, textW, titleFont), x + 16, y + Math.max(40, h * 0.56));
  ctx.fillStyle = "#ffb36a";
  const subFont = `700 ${Math.max(9, Math.min(12, Math.round(h * 0.14)))}px Arial`;
  ctx.font = subFont;
  ctx.fillText(clampText(ctx, sub, textW, subFont), x + 16, y + Math.max(60, h * 0.78));
  ctx.restore();
}

function drawSectionHeader(ctx, text, x, y) {
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 18px Sport, Urban, Arial";
  ctx.textAlign = "left";
  ctx.fillText(localizeText(text, text), x, y);
}

function drawSmallText(ctx, text, x, y, w, color, size = 11, maxLines = 3) {
  const font = `700 ${size}px Arial`;
  const lines = wrapTextLines(ctx, text, w, font, maxLines);
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  lines.forEach((l, i) => {
    const isLast = i === maxLines - 1 && lines.length >= maxLines;
    ctx.fillText(isLast ? clampText(ctx, l, w, font) : clampText(ctx, l, w, font), x, y + i * (size + 6));
  });
  ctx.restore();
}

function drawInfoButtonRow(ctx, app, x, y, w, buttons, columnsOverride) {
  app.ui = app.ui || {};
  app.ui.infoButtons = app.ui.infoButtons || [];
  const metrics = getInfoButtonRowMetrics(buttons, w, columnsOverride);
  const gap = metrics.gap;
  const columns = metrics.columns;
  const rows = metrics.rows;
  const bh = metrics.bh;
  const bw = metrics.bw;
  const total = Math.min(w, bw * columns + gap * (columns - 1));
  const startX = x + Math.max(0, (w - total) / 2);
  buttons.forEach(([label, action], i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const bx = startX + col * (bw + gap);
    const by = y + row * (bh + gap);
    const tooltip = getInfoButtonTooltip(action);
    const rect = {
      id: `info:${action}`,
      x: bx,
      y: by,
      w: bw,
      h: bh,
      action,
      key: action,
      label,
      tooltipKey: tooltip.key,
      fallbackTooltip: tooltip.text || tooltip.fallback,
      accentColor: tooltip.accent
    };
    app.ui.infoButtons.push(rect);
    const hover = app.pointer?.hoverId === rect.id || app.pointer?.downId === rect.id;
    if (hover) app.ui.infoButtonTooltip = rect;
    ctx.fillStyle = hover ? "rgba(57,255,20,0.24)" : "rgba(5,18,20,0.88)";
    Utils.roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = hover ? "#ffffff" : (i % 2 ? "#B026FF" : "#39FF14");
    ctx.lineWidth = hover ? 2 : 1.2;
    Utils.roundRect(ctx, bx, by, bw, bh, 12);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 11px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clampText(ctx, label, bw - 14, "900 11px Arial"), bx + bw / 2, by + bh / 2 + 1);
    ctx.textBaseline = "alphabetic";
  });
  return rows * bh + Math.max(0, rows - 1) * gap;
}

  Object.assign(parts, {
    drawInfernoHubBackdrop,
    fitText,
    drawHubScrollShell,
    getInfoButtonColumns,
    getInfoButtonRowMetrics,
    getInfoButtonTooltip,
    getHubFooterHeight,
    drawHubFooterButtons,
    beginHubScrollClip,
    endHubScrollClip,
    getUiScroll,
    setUiScroll,
    clampText,
    wrapTextLines,
    drawWrappedLines,
    drawScrollBar,
    drawHubTitle,
    drawPanel,
    drawPlaque,
    drawSectionHeader,
    drawSmallText,
    drawInfoButtonRow
  });

  global.BudGfxScreenRefresh?.();
})(window);
