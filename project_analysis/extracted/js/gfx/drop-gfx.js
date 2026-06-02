// gfx/drop-gfx.js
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

  /**
   * ===========================================================================
   * DROPS / ITEMS
   * ===========================================================================
   */
  function drawDrops(ctx, app) {
    const drops = app.combat?.drops || [];
    const dropTypes = window.Systems?.DROP_TYPES || {};

    const liteRender = global.BCBSDCPerformanceMode?.isLiteRender?.(app) === true;
    drops.forEach((drop) => {
      if (!drop || drop.collected) return;
      const cfg = dropTypes[drop.type] || { color: "#00E5FF" };
      const gameplayScale = Number(app?.runtimeScale?.drops ?? app?.runtimeScale?.entities ?? 1) || 1;
      const baseSize = (drop.size || cfg.size || 28) * gameplayScale;

      // Schaltstelle: Item-Skalierung.
      const size = baseSize * 1.18;

      const sprite = app.assets?.[drop.spriteKey];
      const isBuff = !["bud", "dryBud", "moldBud"].includes(drop.type);

      const visibility = global.BCBSDCArcadeEvents?.getDropVisibility?.(app, drop) ?? 1;
      if (visibility <= 0.02) return;

      ctx.save();
      ctx.globalAlpha *= Math.max(0.02, Math.min(1, Number(visibility) || 1));
      ctx.translate(drop.x, drop.y);
      ctx.rotate(drop.rot || 0);

      if (sprite?.complete && sprite.naturalWidth > 0 && sprite.naturalHeight > 0) {
        if (isBuff && !liteRender && global.BCBSDCPerformanceMode?.disableShadowBlur?.(app) !== true) {
          ctx.shadowColor = cfg.color || "#00E5FF";
          ctx.shadowBlur = 12;
        }
		/**
 * ------------------------------------------------------------
 * SPRITE COLOR MATCHING / SCENE INTEGRATION
 * ------------------------------------------------------------
 * Ziel:
 * - Sprites optisch an Hintergrund angleichen
 * - weniger „draufgeklebt“
 **/
		if (CONFIG.SPRITE_FILTER_ENABLED && !liteRender && global.BCBSDCPerformanceMode?.disableSpriteFilter?.(app) !== true) {
		  ctx.filter = `
			saturate(${CONFIG.SPRITE_SATURATION || 1.05})
			contrast(${CONFIG.SPRITE_CONTRAST || 1.08})
			brightness(${CONFIG.SPRITE_BRIGHTNESS || 0.98})
		  `;
		}

        if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, sprite, drop.spriteKey, -size * 0.5, -size * 0.5, size, size)) {
          ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
        }
      } else {
        const orb = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.55);

        orb.addColorStop(0, cfg.color || "#00E5FF");
        orb.addColorStop(0.75, cfg.color || "#00E5FF");
        orb.addColorStop(1, "rgba(0,0,0,0)");

        ctx.fillStyle = orb;
        ctx.shadowBlur = liteRender ? 0 : (isBuff ? 16 : 12);
        ctx.shadowColor = cfg.color || "#00E5FF";

        ctx.beginPath();
        ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }


  global.BCBDropGfx = Object.freeze({ draw: drawDrops, drawDrops });

  global.BCBGfxRefresh?.();
})(window);
