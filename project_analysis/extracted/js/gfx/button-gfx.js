// gfx/button-gfx.js
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);

function localizeButtonLabel(label) {
  const raw = String(label || "").trim();
  if (!raw) return "";
  try {
    return String(global.BCBSDCLanguage?.literal?.(raw) || raw).trim();
  } catch (_) {
    return raw;
  }
}

function fitButtonLabel(ctx, label, maxW, basePx, minPx = 9) {
  const labelSource = String(label || "").trim();
  const raw = String(global.BCBSDCLanguage?.literal?.(labelSource) || labelSource).trim();
  if (!raw) return { text: "", font: `800 ${Math.max(minPx, Math.round(basePx || 14))}px Arial, Helvetica, sans-serif` };
  let px = Math.max(minPx, Math.round(basePx || 14));
  const fontFor = (value) => `800 ${Math.max(minPx, Math.round(value))}px Arial, Helvetica, sans-serif`;

  while (px > minPx) {
    ctx.font = fontFor(px);
    if (ctx.measureText(raw).width <= maxW) return { text: raw, font: ctx.font };
    px -= 1;
  }

  ctx.font = fontFor(px);
  if (ctx.measureText(raw).width <= maxW) return { text: raw, font: ctx.font };

  let out = raw;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) {
    out = out.slice(0, -1);
  }
  return { text: out.length > 1 ? `${out}…` : "…", font: ctx.font };
}

function drawButton(ctx, r, label, color = "#39FF14") {
  if (!r) return;

  const radius = Math.max(8, Math.min(14, Math.round(Math.min(r.w, r.h) * 0.28)));
  ctx.save();

  ctx.fillStyle = "rgba(12,24,26,0.95)";
  Utils.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
  ctx.stroke();

  // 1.9.7: fallback buttons clip and fit labels, preventing dialog/overlay text overflow.
  ctx.save();
  Utils.roundRect(ctx, r.x + 2, r.y + 2, Math.max(1, r.w - 4), Math.max(1, r.h - 4), Math.max(6, radius - 2));
  ctx.clip();
  const maxTextW = Math.max(10, r.w - Math.max(14, Math.min(28, r.w * 0.14)));
  const fitted = fitButtonLabel(ctx, label, maxTextW, Math.min(18, Math.max(11, r.h * 0.46)), 9);
  ctx.fillStyle = color;
  ctx.font = fitted.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(fitted.text, r.x + r.w / 2, r.y + r.h / 2);
  ctx.restore();

  ctx.restore();
}

function drawDialogButton(ctx, app, r, label, color = "#39FF14") {
  if (!r) return;

  const renderer = app?.renderer || window.BCBSDC_RENDERER || null;
  const id = r.id || r.action || String(label || "dialog:button");
  const state = app?.pointer?.downId === id ? "hit" : app?.pointer?.hoverId === id ? "hover" : "normal";

  const localizedLabel = localizeButtonLabel(label);
  const button = {
    ...r,
    id,
    label: localizedLabel
  };

  if (renderer && typeof renderer.drawDialogButton === "function") {
    renderer.drawDialogButton(button, localizedLabel, state, { strength: 0.38 });
    return;
  }

  drawButton(ctx, r, localizedLabel, color);
}


  Object.assign(parts, { drawButton, drawDialogButton, fitButtonLabel });
  global.BCBButtonGfx = Object.freeze({ drawButton, drawDialogButton, fitButtonLabel });

  global.BudGfxScreenRefresh?.();
})(window);
