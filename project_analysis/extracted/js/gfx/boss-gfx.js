// gfx/boss-gfx.js
(function (global) {
  "use strict";
  const core = global.BCBGfxCore || {};
  const clamp01 = core.clamp01 || ((value) => Math.max(0, Math.min(1, Number(value) || 0)));
  const rgbaSafe = core.rgbaSafe || ((r, g, b, a) => `rgba(${r|0},${g|0},${b|0},${Math.max(0, Math.min(1, Number(a) || 0))})`);
  const getLayoutSizeFromContext = core.getLayoutSizeFromContext || (() => ({ w: 960, h: 600 }));
  const resolveLoadedImage = core.resolveLoadedImage || ((img) => img && img.complete && img.naturalWidth > 0 ? img : null);
  const getCachedCanvas = core.getCachedCanvas || ((w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; });
  const getEventBannerCanvas = core.getEventBannerCanvas;
  const pickFlameProjectileFrame = core.pickFlameProjectileFrame || (() => "flame1");
  const pickNaniteProjectileFrame = core.pickNaniteProjectileFrame || (() => "bens1");
  const getFlameSprite = core.getFlameSprite;
  const getBestPodSprite = core.getBestPodSprite || (() => null);
  const getPlayerPodVisualOffsetY = core.getPlayerPodVisualOffsetY || (() => -10);
  const getPlayerPodFxOffsetY = core.getPlayerPodFxOffsetY || (() => -12);
  const drawSoapShieldBubble = core.drawSoapShieldBubble || (() => undefined);


  function drawEnemies(ctx, app) { return global.BCBEnemyGfx?.drawEnemies?.(ctx, app); }
  function drawDrones(ctx, app) { return global.BCBDroneGfx?.drawDrones?.(ctx, app); }


  global.BCBBossGfx = Object.freeze({ draw: drawEnemies, drawEnemies, drawDrones });

  global.BCBGfxRefresh?.();
})(window);
