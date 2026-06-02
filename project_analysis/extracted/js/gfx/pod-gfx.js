// gfx/pod-gfx.js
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
   * PLAYER POD / BUDCATCHER NETZ
   * ===========================================================================
   */
  function drawPlayerPod(ctx, app) {
    const { net, state } = app;

    ctx.save();
    ctx.translate(net.x, net.y);
    ctx.rotate(net.angle);

    const gameplayScale = Number(app?.runtimeScale?.playerPod ?? app?.runtimeScale?.entities ?? 1) || 1;
    const podScale = (Number(window.CONFIG?.SCALE?.PLAYER) || 1) * gameplayScale;
    ctx.scale(podScale, podScale);

    const weaponLevel = Math.max(0, Math.min(15, Math.round(Number(app.combat?.weaponLevel || 0))));
    const podSprite = getBestPodSprite(app, weaponLevel);
    const hasPodSprite = !!podSprite;

    const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    const shieldHitFxActive = Array.isArray(app.combat?.shieldHitFx) && app.combat.shieldHitFx.length > 0;
    const shieldBreakActive = Number(app.combat?.shieldBreakFxUntil || 0) > now;
    if ((app.combat.shield || 0) > 0 || shieldHitFxActive || shieldBreakActive) {
      const shieldScale = 1 + ((app.combat.shieldPower || 1) - 1) * 0.09;
      drawSoapShieldBubble(ctx, app, shieldScale);
    }

    ctx.translate(0, getPlayerPodVisualOffsetY());

    if (hasPodSprite) {
      const nativeW = Math.max(1, Number(podSprite.naturalWidth || 128));
      const nativeH = Math.max(1, Number(podSprite.naturalHeight || 64));
      const fitW = 213;
      const fitH = 114;
      const aspect = nativeW / nativeH;
      let drawW = fitW;
      let drawH = drawW / aspect;
      if (drawH > fitH) {
        drawH = fitH;
        drawW = drawH * aspect;
      }
      ctx.shadowColor = "#63ff7f";
      ctx.shadowBlur = 18;
      ctx.imageSmoothingEnabled = true;
      if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, podSprite, podSprite.__bcbsdcAtlasKey || `pod${weaponLevel}`, -drawW * 0.5, -drawH * 0.5, drawW, drawH)) {
        ctx.drawImage(podSprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      }
    } else {
      // CORE = NETZ.
      ctx.strokeStyle = "#63ff7f";
      ctx.shadowColor = "#63ff7f";
      ctx.shadowBlur = 20;
      ctx.lineWidth = 4;

      Utils.roundRect(ctx, -56, -12, 112, 24, 12);
      ctx.stroke();

      // Netz-Mesh innen.
      ctx.globalAlpha = 0.58;

      const meshSwing = Math.sin(state.time * 0.018) * 0.7 + state.meshLag * 5.8;

      ctx.beginPath();

      // Vertikale Stränge.
      for (let x = -48; x < 56; x += 11) {
        ctx.moveTo(x, -9);
        ctx.lineTo(x + meshSwing, 9);
      }

      // Horizontale Stränge.
      for (let y = -9; y < 12; y += 6) {
        ctx.moveTo(-51, y);
        ctx.quadraticCurveTo(0, y + meshSwing, 51, y);
      }

      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  /**
   * ===========================================================================
   * WEAPONS
   * ===========================================================================
   */
  function drawWeapons(ctx, app) {
    if ((app.combat.weaponLevel || 0) < 1) return;

    const weaponLevels = window.Systems?.WEAPON_LEVELS || {};
    const level = Math.max(1, Math.min(15, Math.round(app.combat.weaponLevel || 1)));

    const sysCfg =
      weaponLevels[level] ||
      weaponLevels[1] ||
      { hardpoints: [0], name: "GUN BULLETS", kind: "bullet" };

    const visualCfg =
      CONFIG.gameplay.weapons.levels[`L${level}`] ||
      CONFIG.gameplay.weapons.levels.L1;

    const hardpoints =
      Array.isArray(sysCfg.hardpoints) && sysCfg.hardpoints.length
        ? sysCfg.hardpoints
        : [0];

    const kind = visualCfg.kind || sysCfg.kind || "bullet";
    const color = visualCfg.color || "#00E5FF";
    const glowColor = color;
    const t = app.state?.time || performance.now() * 0.001;

    function roundRect(x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);

      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    function drawMiniModule(type, accent) {
      const body = ctx.createLinearGradient(-10, -10, 30, 12);

      body.addColorStop(0, "#1c2731");
      body.addColorStop(0.55, "#6f8395");
      body.addColorStop(1, "#131a21");

      ctx.fillStyle = body;
      roundRect(-12, -8, 24, 16, 6);
      ctx.fill();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.3;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 7;

      if (type === "cluster") {
        for (let c = -1; c <= 1; c += 1) {
          ctx.beginPath();
          ctx.moveTo(2, c * 3);
          ctx.lineTo(16, c * 3);
          ctx.stroke();
        }
      } else if (type === "machine") {
        for (let c = -1; c <= 2; c += 1) {
          ctx.beginPath();
          ctx.moveTo(2, -4 + c * 2.8);
          ctx.lineTo(16, -4 + c * 2.8);
          ctx.stroke();
        }
      } else if (type === "tesla") {
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(6, -3);
        ctx.lineTo(10, 3);
        ctx.lineTo(14, -2);
        ctx.lineTo(18, 0);
        ctx.stroke();
      } else if (type === "nanite") {
        for (let i = 0; i < 3; i += 1) {
          const a = i * Math.PI * 0.4;

          ctx.beginPath();
          ctx.arc(8 + Math.cos(a) * 5, Math.sin(a) * 4, 1.4, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (type === "reality") {
        ctx.strokeRect(2, -4, 6, 6);
        ctx.strokeRect(10, -1, 6, 6);

        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(20, 0);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(type === "laser" ? 22 : 17, 0);
        ctx.stroke();
      }

      ctx.fillStyle = accent;
      roundRect(14, -2.2, 5, 4.4, 2);
      ctx.fill();

      ctx.shadowBlur = 0;
    }

    ctx.save();
    ctx.translate(app.net.x, app.net.y + getPlayerPodVisualOffsetY() - 14);

    // Level-Ring um den Pod.
    const ringR = app.net.w * (0.24 + level * 0.018);
    const pulse = 1 + Math.sin(t * 6) * 0.04;

    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2 + level * 0.05;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = level >= 8 ? 12 : 6;

    ctx.beginPath();
    ctx.ellipse(0, 0, ringR * pulse, ringR * 0.42 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // Hardpoint-Module.
    for (let i = 0; i < hardpoints.length; i += 1) {
      const off = hardpoints[i];

      ctx.save();
      ctx.translate(off, -3);
      ctx.rotate(-Math.PI * 0.5);

      const scale = 0.75 + Math.min(0.35, level * 0.025);
      ctx.scale(scale, scale);

      drawMiniModule(kind, color);

      ctx.restore();
    }

    // High-Tier-Halo.
    if (level >= 11) {
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;

      ctx.beginPath();
      ctx.arc(0, 0, ringR * 0.78 + Math.sin(t * 5) * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    // Nanite-Schimmer.
    if (level >= 14) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = "#5EE9FF";
      ctx.setLineDash([3, 7]);

      ctx.beginPath();
      ctx.ellipse(0, 0, ringR * 1.18, ringR * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Reality-Halo.
    if (level >= 15) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = "#FFD6FF";
      ctx.lineWidth = 2.4;
      ctx.shadowColor = "#FF60FF";
      ctx.shadowBlur = 18;

      ctx.beginPath();
      ctx.arc(0, 0, ringR * 1.36, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }


  global.BCBPodGfx = Object.freeze({ draw: drawPlayerPod, drawPlayerPod, drawWeapons });

  global.BCBGfxRefresh?.();
})(window);
