// gfx/drone-gfx.js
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
   * DRONES
   * ===========================================================================
   */
  function drawDrones(ctx, app) {
    const spriteMap = {
      atk: { idle: "atkDroneIdle", attack: "atkDroneAttack", explosion: "atkDroneEx" },
      def: { idle: "defDroneIdle", attack: "defDroneAttack", explosion: "defDroneEx" },
      magnet: { idle: "magnetDroneIdle", attack: "magnetDroneAttack", explosion: "defDroneEx" },
      antiPest: { idle: "antiPestDroneIdle", attack: "antiPestDroneAttack", explosion: "atkDroneEx" }
    };

    (app.combat?.drones || []).forEach((d) => {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(Math.sin((app.state.time || 0) * 0.003 + d.x * 0.01) * 0.14);

      const spriteInfo = spriteMap[d.kind] || spriteMap.atk;
      let spriteKey = spriteInfo.idle;

      if ((d.attackFlash || 0) > 0 || (d.magnetPulse || 0) > 0) {
        spriteKey = spriteInfo.attack;
      }

      if ((d.explodeTimer || 0) > 0) {
        const frame = Utils.clamp(Math.floor((1 - d.explodeTimer) * 6) + 1, 1, 6);
        spriteKey = `${spriteInfo.explosion}${frame}`;
      }

      const sprite = app.assets?.[spriteKey] || app.assets?.atkDroneIdle || app.assets?.defDroneIdle;
      const drawSpriteKey = app.assets?.[spriteKey] ? spriteKey : (app.assets?.atkDroneIdle === sprite ? "atkDroneIdle" : (app.assets?.defDroneIdle === sprite ? "defDroneIdle" : spriteKey));
      const hasSprite = sprite && sprite.complete && sprite.naturalWidth > 0;

      if (hasSprite) {
        ctx.shadowColor = d.accent || "#4fb6ff";
        ctx.shadowBlur = (d.attackFlash || d.magnetPulse || 0) > 0 ? 15 : 9;
        const size = (d.attackFlash || d.magnetPulse || 0) > 0 ? 38 : 32;
        if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, sprite, drawSpriteKey, -size * 0.5, -size * 0.5, size, size)) {
          ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
        }
      } else {
        const grad = ctx.createLinearGradient(-12, -12, 12, 12);
        grad.addColorStop(0, "#24303b");
        grad.addColorStop(0.5, "#748896");
        grad.addColorStop(1, "#111820");
        ctx.fillStyle = grad;
        Utils.roundRect(ctx, -12, -8, 24, 16, 6);
        ctx.fill();
        Utils.roundRect(ctx, -5, -12, 10, 24, 5);
        ctx.fill();
        ctx.fillStyle = "#8ea2b4";
        [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a) => {
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(0, -16);
          ctx.lineTo(-3, -10);
          ctx.lineTo(3, -10);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }

      ctx.fillStyle = d.accent || "#4fb6ff";
      ctx.shadowColor = d.accent || "#4fb6ff";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (d.kind === "atk") {
        ctx.strokeStyle = "#6fc6ff";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(0, -19);
        ctx.stroke();
      }

      if (d.kind === "def") {
        ctx.strokeStyle = "#7affae";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (d.kind === "magnet") {
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, 12 + (d.magnetPulse || 0) * 5, 0.18 * Math.PI, 1.82 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, 7);
        ctx.lineTo(-6, -7);
        ctx.moveTo(6, 7);
        ctx.lineTo(6, -7);
        ctx.stroke();
      }

      if (d.kind === "antiPest") {
        ctx.strokeStyle = "#ffb84f";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.moveTo(-15, 0);
        ctx.lineTo(-7, 0);
        ctx.moveTo(7, 0);
        ctx.lineTo(15, 0);
        ctx.moveTo(0, -15);
        ctx.lineTo(0, -7);
        ctx.moveTo(0, 7);
        ctx.lineTo(0, 15);
        ctx.stroke();
      }

      const batteryRatio = d.batteryMax ? clamp01((d.battery || 0) / d.batteryMax) : 1;
      const heatRatio = d.heatMax ? clamp01((d.heat || 0) / d.heatMax) : 0;
      const hpRatio = d.hpMax ? clamp01((d.hp || 0) / d.hpMax) : 1;
      const showStatus = d.overheated || batteryRatio < 0.98 || heatRatio > 0.02 || hpRatio < 1;
      if (showStatus) {
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.82;
        ctx.fillStyle = "rgba(3, 10, 18, 0.74)";
        Utils.roundRect(ctx, -15, 16, 30, 9, 4);
        ctx.fill();
        ctx.fillStyle = d.overheated ? "#ff7a3d" : "#4fb6ff";
        ctx.fillRect(-13, 18, 26 * batteryRatio, 2);
        ctx.fillStyle = "#ff5f9a";
        ctx.fillRect(-13, 21, 26 * heatRatio, 2);
        ctx.fillStyle = "#62ff78";
        ctx.fillRect(-13, 24, 26 * hpRatio, 2);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    });
  }


  global.BCBDroneGfx = Object.freeze({ draw: drawDrones, drawDrones });

  global.BCBGfxRefresh?.();
})(window);
