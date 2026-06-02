/**
 * gfx/screen-hub-gfx.js
 * -----------------------------------------------------------------------------
 * Schmale Hub-Fassade: wählt anhand des aktiven Menükeys das passende Screen-Modul.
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
  const drawInfernoHubBackdrop = (...args) => parts.drawInfernoHubBackdrop?.(...args);
  const drawCreditsHub = (...args) => parts.drawCreditsHub?.(...args);
  const drawHallOfFlame = (...args) => parts.drawHallOfFlame?.(...args);
  const drawShopHub = (...args) => parts.drawShopHub?.(...args);
  const drawLoreTutorialHub = (...args) => parts.drawLoreTutorialHub?.(...args);

function drawMenuInfoScreen(ctx, app) {
  const key = String(app.menu?.selectedMain || "");
  if (key !== "credits" && key !== "scores" && key !== "shop" && key !== "tutorial") return false;

  const cfg = window.CONFIG || {};
  const { w, h } = getLayoutSizeFromContext(ctx);
  const now = performance.now() * 0.001;
  const margin = Math.max(22, Math.min(w, h) * 0.045);
  const backButton = app?.ui?.backButton || window.UI?.backButton || null;
  const reservedBottom = backButton ? Math.max(86, h - Number(backButton.y || 0) + 12) : Math.max(86, margin * 1.5);
  const panelX = margin;
  const panelY = margin * 0.8;
  const panelW = w - margin * 2;
  const panelH = Math.max(300, h - panelY - reservedBottom);

  app.ui.infoButtons = app.ui.infoButtons || [];
  app.ui.infoButtons.length = 0;
  app.ui.infoButtonTooltip = null;

  ctx.save();

  drawInfernoHubBackdrop(ctx, panelX, panelY, panelW, panelH, now, key);

  if (key === "credits") {
    drawCreditsHub(ctx, app, panelX, panelY, panelW, panelH, now);
  } else if (key === "scores") {
    drawHallOfFlame(ctx, app, panelX, panelY, panelW, panelH, now);
  } else if (key === "shop") {
    drawShopHub(ctx, app, panelX, panelY, panelW, panelH, now, cfg);
  } else if (key === "tutorial") {
    drawLoreTutorialHub(ctx, app, panelX, panelY, panelW, panelH, now);
  }

  ctx.restore();
  return true;
}

  Object.assign(parts, { drawMenuInfoScreen });

  global.BudGfxScreenRefresh?.();
})(window);
