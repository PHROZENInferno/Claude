// gfx/text.js
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const translated = global.BCBSDCLanguage?.literal?.(text) ?? text;
  const words = String(translated || "").split(/\s+/);
  let line = "";

  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];

    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }

  if (line) ctx.fillText(line, x, y);
}


  Object.assign(parts, { wrapText });
  global.BCBText = Object.assign(global.BCBText || {}, {
    fit: (text, max = 80) => String(text || "").slice(0, max),
    wrapText
  });

  global.BudGfxScreenRefresh?.();
})(window);
