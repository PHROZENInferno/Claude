// ui/dialog-guard.js
// Zentrale Schutzfunktionen gegen Dialog-/Button-Textueberlaeufe.
(function attachDialogGuard(global) {
  "use strict";
  const VERSION = "dialog-guard-v1.9.8";

  function finite(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function viewportBounds(width, height, pad = 0) {
    const w = Math.max(1, finite(width, global.innerWidth || 1));
    const h = Math.max(1, finite(height, global.innerHeight || 1));
    const p = Math.max(0, finite(pad, 0));
    return { x: p, y: p, w: Math.max(1, w - p * 2), h: Math.max(1, h - p * 2) };
  }

  function normalizeRect(rect, bounds, opts = {}) {
    if (!rect || !bounds) return rect;
    const pad = Math.max(0, finite(opts.pad, 8));
    const minW = Math.max(1, finite(opts.minW, 24));
    const minH = Math.max(1, finite(opts.minH, 20));
    const bx = finite(bounds.x, 0);
    const by = finite(bounds.y, 0);
    const bw = Math.max(1, finite(bounds.w, global.innerWidth || 1));
    const bh = Math.max(1, finite(bounds.h, global.innerHeight || 1));
    const maxW = Math.max(minW, bw - pad * 2);
    const maxH = Math.max(minH, bh - pad * 2);
    rect.w = Math.max(minW, Math.min(maxW, finite(rect.w, minW)));
    rect.h = Math.max(minH, Math.min(maxH, finite(rect.h, minH)));
    const minX = bx + pad;
    const minY = by + pad;
    const maxX = bx + bw - rect.w - pad;
    const maxY = by + bh - rect.h - pad;
    rect.x = Math.max(minX, Math.min(maxX, finite(rect.x, minX)));
    rect.y = Math.max(minY, Math.min(maxY, finite(rect.y, minY)));
    return rect;
  }

  function clampRect(rect, bounds, pad = 8) {
    return normalizeRect(rect, bounds, { pad });
  }

  function rectsOverlap(a, b, pad = 0) {
    if (!a || !b) return false;
    const p = Math.max(0, finite(pad, 0));
    return !(
      finite(a.x) + finite(a.w) + p <= finite(b.x) ||
      finite(b.x) + finite(b.w) + p <= finite(a.x) ||
      finite(a.y) + finite(a.h) + p <= finite(b.y) ||
      finite(b.y) + finite(b.h) + p <= finite(a.y)
    );
  }

  function ellipsize(ctx, text, maxW) {
    const raw = String(text || "").trim();
    const limit = Math.max(1, finite(maxW, 1));
    if (!ctx || typeof ctx.measureText !== "function") return raw;
    if (!raw || ctx.measureText(raw).width <= limit) return raw;
    let out = raw;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > limit) out = out.slice(0, -1);
    return out.length > 1 ? `${out}…` : "…";
  }

  function fitText(ctx, text, maxW, font, minPx = 9) {
    const raw = String(text || "").trim();
    if (!ctx || typeof ctx.measureText !== "function" || !raw) return raw;
    const previousFont = ctx.font;
    const baseFont = String(font || previousFont || "800 14px Arial");
    const match = baseFont.match(/(\d+(?:\.\d+)?)px/);
    let px = match ? finite(match[1], 14) : 14;
    const min = Math.max(7, finite(minPx, 9));
    const limit = Math.max(1, finite(maxW, 1));
    const makeFont = (value) => match ? baseFont.replace(/\d+(?:\.\d+)?px/, `${Math.max(min, Math.round(value))}px`) : `800 ${Math.max(min, Math.round(value))}px Arial`;
    try {
      while (px > min) {
        ctx.font = makeFont(px);
        if (ctx.measureText(raw).width <= limit) return raw;
        px -= 1;
      }
      ctx.font = makeFont(px);
      return ellipsize(ctx, raw, limit);
    } finally {
      ctx.font = previousFont;
    }
  }

  function clip(ctx, rect, radius = 12) {
    if (!ctx || !rect) return () => {};
    ctx.save();
    if (global.Utils?.roundRect) global.Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
    else ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    return () => ctx.restore();
  }

  global.BCBSDCDialogGuard = Object.freeze({
    VERSION,
    viewportBounds,
    normalizeRect,
    clampRect,
    rectsOverlap,
    ellipsize,
    fitText,
    clip
  });
})(window);
