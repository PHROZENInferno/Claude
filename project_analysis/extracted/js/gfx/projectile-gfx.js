// gfx/projectile-gfx.js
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


  function hexToRgbColor(color, fallback = { r: 255, g: 122, b: 36 }) {
    const value = String(color || "").trim();
    const m = /^#?([0-9a-f]{6})$/i.exec(value);
    if (!m) return fallback;
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function drawProceduralFlameShader(ctx, app, p, size, life, mode = "core") {
    const age = Number(p.age || 0);
    const rgb = hexToRgbColor(p.color || "#ff7a24");
    const hot = "rgba(255,245,178,";
    const warm = `rgba(${rgb.r},${Math.max(88, rgb.g)},${Math.max(18, rgb.b)},`;
    const orange = "rgba(255,86,20,";
    const smoke = "rgba(64,56,48,";
    const length = size * (mode === "trail" ? 7.2 : 5.4) * (0.88 + 0.16 * Math.sin(age * 19));
    const width = size * (mode === "trail" ? 3.9 : 3.15) * (0.92 + 0.12 * Math.sin(age * 13.7));
    const dirX = 0;
    const dirY = 1;

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = Math.max(0.18, Math.min(0.92, life * (mode === "trail" ? 0.70 : 1.0)));

    const grad = ctx.createRadialGradient(0, -length * 0.18, 0, 0, length * 0.12, length * 0.62);
    grad.addColorStop(0.00, `${hot}${0.94})`);
    grad.addColorStop(0.22, `${warm}${0.72})`);
    grad.addColorStop(0.54, `${orange}${0.38})`);
    grad.addColorStop(0.82, "rgba(184,32,0,0.12)");
    grad.addColorStop(1.00, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;

    const tongues = mode === "trail" ? 4 : 5;
    for (let i = 0; i < tongues; i += 1) {
      const phase = age * (9.5 + i * 1.4) + i * 1.73 + Number(p.seed || 0);
      const side = Math.sin(phase) * width * (0.10 + i * 0.035);
      const localW = width * (0.62 - i * 0.055);
      const localL = length * (0.72 + i * 0.06);
      ctx.beginPath();
      ctx.moveTo(0, -localL * 0.62);
      ctx.bezierCurveTo(localW * 0.42 + side, -localL * 0.38, localW * 0.46 - side * 0.3, localL * 0.20, 0, localL * 0.46);
      ctx.bezierCurveTo(-localW * 0.48 - side * 0.25, localL * 0.18, -localW * 0.40 + side, -localL * 0.35, 0, -localL * 0.62);
      ctx.fill();
    }

    ctx.globalAlpha *= 0.48;
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 3; i += 1) {
      const a = age * (2.1 + i * 0.31) + i * 2.2;
      const sx = Math.sin(a) * width * 0.36;
      const sy = length * (0.18 + i * 0.16);
      const r = size * (0.52 + i * 0.20);
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.4);
      sg.addColorStop(0, `${smoke}${0.16 * life})`);
      sg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * ===========================================================================
   * PROJECTILES
   * ===========================================================================
   */
  function drawProjectileTrail(ctx, app, p, size, life) {
    const px = p.px ?? p.x;
    const py = p.py ?? p.y;
    const dx = p.x - px;
    const dy = p.y - py;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / len;
    const ny = dy / len;
    const width = Math.max(1.6, size * (p.trailWidth || 1.1));
    const liteRender = global.BCBSDCPerformanceMode?.isLiteRender?.(app) === true;
    if (liteRender && p.trail !== "flame" && p.trail !== "beam") {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = Math.max(0.10, Math.min(0.48, life * 0.42));
      ctx.strokeStyle = p.trailColor || p.color || "#00E5FF";
      ctx.lineWidth = Math.max(1, width * 0.55);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.globalCompositeOperation = p.trail === "smoke" ? "source-over" : "screen";
    ctx.globalAlpha = Math.max(0.18, Math.min(0.92, life));
    ctx.strokeStyle = p.trailColor || "#00E5FF";
    ctx.lineWidth = width;
    ctx.lineCap = "round";

    if (p.trail === "beam") {
      const beamLen = Math.max(24, Number(p.beamLength || 0) * (p.beamBurst ? 0.48 : 0.22) || 24);
      ctx.lineWidth = (p.beamWidth ? Math.max(width * 1.2, Number(p.beamWidth || width) * 0.52) : width * 1.55);
      ctx.shadowColor = p.trailColor || p.color || "#B026FF";
      ctx.shadowBlur = liteRender ? 0 : (p.beamBurst ? 18 : 12);
      ctx.beginPath();
      ctx.moveTo(px - nx * beamLen, py - ny * beamLen);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      if (p.beamBurst) {
        ctx.globalAlpha *= 0.72;
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = Math.max(1.4, Number(p.beamWidth || width) * 0.26);
        ctx.beginPath();
        ctx.moveTo(px - nx * beamLen * 0.88, py - ny * beamLen * 0.88);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    } else if (p.trail === "smoke") {
      ctx.globalAlpha *= 0.58;
      for (let i = 0; i < 3; i += 1) {
        const back = 10 + i * 9;
        ctx.beginPath();
        ctx.arc(p.x - nx * back + Math.sin((p.age || 0) * 12 + i) * 2, p.y - ny * back, size * (1.1 + i * 0.22), 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? "rgba(255,122,79,0.20)" : "rgba(210,220,230,0.18)";
        ctx.fill();
      }
    } else if (p.trail === "spark" || p.trail === "swarm") {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      for (let i = 0; i < 4; i += 1) {
        const back = 7 + i * 5;
        const side = ((i % 2) ? 1 : -1) * (2 + i);
        ctx.beginPath();
        ctx.arc(p.x - nx * back - ny * side, p.y - ny * back + nx * side, Math.max(1, size * 0.32), 0, Math.PI * 2);
        ctx.fillStyle = p.trailColor || p.color || "#86FFD2";
        ctx.fill();
      }
    } else if (p.trail === "flame") {
      ctx.globalCompositeOperation = "screen";
      if (p.kind === "flamethrower") {
        const stamps = 4;
        for (let i = 0; i < stamps; i += 1) {
          const t = i / Math.max(1, stamps - 1);
          const back = 2 + t * size * 3.4;
          const wobble = Math.sin((p.age || 0) * 17 + i * 1.31) * size * 0.35;
          ctx.save();
          ctx.translate(p.x - nx * back - ny * wobble, p.y - ny * back + nx * wobble);
          ctx.rotate(Math.atan2(ny, nx) - Math.PI * 0.5 + Math.sin((p.age || 0) * 8 + i) * 0.08);
          drawProceduralFlameShader(ctx, app, p, size * (1.04 - i * 0.11), life * (0.88 - i * 0.12), "trail");
          ctx.restore();
        }
      } else {
        const trailFrame = pickFlameProjectileFrame(app, p, "on");
        const trailSprite = resolveLoadedImage(app.assets?.[trailFrame]) || getFlameSprite("trail", size);
        const stamps = 3;
        for (let i = 0; i < stamps; i += 1) {
          const t = i / Math.max(1, stamps - 1);
          const back = 4 + t * size * 3.8;
          const wobble = Math.sin((p.age || 0) * 15 + i * 1.1) * size * 0.10;
          const alpha = Math.max(0.08, life * (0.38 - i * 0.08));
          const scale = 0.88 - i * 0.16;
          const drawW = trailSprite.width * scale;
          const drawH = trailSprite.height * scale;
          ctx.globalAlpha = alpha;
          if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, trailSprite, trailFrame, p.x - nx * back - drawW * 0.5 - ny * wobble, p.y - ny * back - drawH * 0.74 + nx * wobble, drawW, drawH)) {
            ctx.drawImage(trailSprite, p.x - nx * back - drawW * 0.5 - ny * wobble, p.y - ny * back - drawH * 0.74 + nx * wobble, drawW, drawH);
          }
        }
      }
    } else if (p.trail === "vortex" || p.trail === "wave" || p.trail === "reality") {
      ctx.beginPath();
      ctx.moveTo(px, py);
      const bend = Math.sin((p.age || 0) * 14) * 14;
      ctx.quadraticCurveTo((px + p.x) * 0.5 - ny * bend, (py + p.y) * 0.5 + nx * bend, p.x, p.y);
      ctx.stroke();
      ctx.globalAlpha *= 0.46;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size * (2.2 + Math.sin((p.age || 0) * 10) * 0.35), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawProjectileCore(ctx, app, p, size, life) {
    const shape = p.shape || p.kind || "round";
    const rot = Math.atan2(p.vy || -1, p.vx || 0) + Math.PI * 0.5;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rot);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = Math.max(0.42, Math.min(1, life * 1.45));
    ctx.fillStyle = p.color || "#00E5FF";
    ctx.strokeStyle = p.color || "#00E5FF";
    ctx.shadowColor = p.color || "#00E5FF";
    const liteRender = global.BCBSDCPerformanceMode?.isLiteRender?.(app) === true;
    ctx.shadowBlur = liteRender ? 0 : (p.glow || 6);

    if (shape === "beamBurst") {
      const beamLen = Math.max(26, Number(p.beamLength || 0) || ((app?.net?.w || 112) * 2));
      const beamW = Math.max(4, Number(p.beamWidth || 0) || ((app?.net?.w || 112) * 0.09));
      const outerW = Math.max(4, beamW);
      const outerL = Math.max(26, beamLen);
      Utils.roundRect(ctx, -outerW * 0.5, -outerL * 0.74, outerW, outerL, outerW * 0.48);
      ctx.fill();
      ctx.globalAlpha *= 0.88;
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      Utils.roundRect(ctx, -outerW * 0.17, -outerL * 0.70, outerW * 0.34, outerL * 0.90, outerW * 0.16);
      ctx.fill();
    } else if (shape === "needle" || shape === "beam") {
      Utils.roundRect(ctx, -size * 0.42, -size * 2.8, size * 0.84, size * 5.6, size * 0.42);
      ctx.fill();
    } else if (shape === "rocket" || shape === "missile") {
      ctx.beginPath();
      ctx.moveTo(0, -size * 2.3);
      ctx.lineTo(size * 1.05, size * 0.55);
      ctx.lineTo(size * 0.46, size * 1.55);
      ctx.lineTo(0, size * 1.05);
      ctx.lineTo(-size * 0.46, size * 1.55);
      ctx.lineTo(-size * 1.05, size * 0.55);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "grenade") {
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha *= 0.55;
      ctx.strokeStyle = "#3a2d00";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (shape === "flame") {
      if (p.kind === "flamethrower") {
        drawProceduralFlameShader(ctx, app, p, size, life, "core");
      } else {
        const coreFrame = pickFlameProjectileFrame(app, p, life > 0.22 ? "on" : "off");
        const flameSprite = resolveLoadedImage(app.assets?.[coreFrame]) || getFlameSprite("core", size);
        ctx.globalAlpha = Math.max(0.36, Math.min(1, life * 1.2));
        if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, flameSprite, coreFrame, -flameSprite.width * 0.5, -flameSprite.height * 0.58, flameSprite.width, flameSprite.height)) {
          ctx.drawImage(flameSprite, -flameSprite.width * 0.5, -flameSprite.height * 0.58, flameSprite.width, flameSprite.height);
        }
      }
    } else if (shape === "vortex" || shape === "singularity" || shape === "graviton") {
      ctx.lineWidth = Math.max(1.3, size * 0.34);
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.58, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === "nanite") {
      const frameKey = pickNaniteProjectileFrame(p);
      const sprite = resolveLoadedImage(app.assets?.[frameKey]);
      if (sprite) {
        const drawW = Math.max(8, size * 4.2);
        const drawH = Math.max(8, size * 4.2);
        if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, sprite, frameKey, -drawW * 0.5, -drawH * 0.5, drawW, drawH)) {
          ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        }
      } else {
        for (let i = 0; i < 3; i += 1) {
          const a = i * Math.PI * 2 / 3 + (p.age || 0) * 9;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * size * 0.72, Math.sin(a) * size * 0.72, Math.max(1, size * 0.42), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (shape === "fracture") {
      ctx.lineWidth = Math.max(1.4, size * 0.26);
      ctx.strokeRect(-size * 1.1, -size * 1.1, size * 2.2, size * 2.2);
      ctx.rotate(Math.PI * 0.25);
      ctx.strokeRect(-size * 0.82, -size * 0.82, size * 1.64, size * 1.64);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawFlamethrowerColumnFallback(ctx, app, flames) {
    if (!flames.length) return;
    let minY = Infinity, maxY = -Infinity, sumX = 0, maxSize = 0, maxLife = 0;
    for (let i = 0; i < flames.length; i += 1) {
      const p = flames[i];
      minY = Math.min(minY, Number(p.y || 0));
      maxY = Math.max(maxY, Number(p.y || 0));
      sumX += Number(p.x || 0);
      maxSize = Math.max(maxSize, Number(p.size || p.r || 4));
      maxLife = Math.max(maxLife, Math.max(0.12, Math.min(1, (p.life ?? 1) / Math.max(0.001, p.maxLife || 1))));
    }
    const centerX = sumX / flames.length;
    const originX = Number(app.net?.x || centerX);
    const originY = Number(app.net?.y || maxY) + getPlayerPodVisualOffsetY() - 28;
    const targetY = Math.min(minY, originY - Math.max(90, Math.abs(maxY - minY) + 44));
    const len = Math.max(80, originY - targetY);
    const width = Math.max(22, maxSize * 5.4);
    ctx.save();
    ctx.translate((originX + centerX) * 0.5, originY - len * 0.5);
    ctx.rotate(Math.atan2(targetY - originY, centerX - originX) + Math.PI * 0.5);
    drawProceduralFlameShader(ctx, app, { color: "#ff7a24", age: (app.state?.time || performance.now()) * 0.001, seed: flames.length }, width * 0.24, maxLife, "trail");
    ctx.restore();
  }

  function drawProjectiles(ctx, app) {
    // 1.9.8:5: Fixed flame-column fallback retired. Flame weapons render as visible projectiles.
    const list = app.combat?.projectiles || [];
    const perf = global.BCBSDCPerformanceMode?.runtime?.(app) || null;
    const liteRender = !!perf?.enabled;
    const maxDraw = Math.max(24, Number(perf?.projectileRenderCap || 220));
    const start = Math.max(0, list.length - maxDraw);
    for (let i = start; i < list.length; i += 1) {
      const p = list[i];
      const size = Math.max(1, p.size || 2);
      const life = Math.max(0.12, Math.min(1, (p.life ?? 1) / Math.max(0.001, p.maxLife || 1)));
      if (!liteRender || p.kind === "fire" || p.kind === "flamethrower" || ((i - start) & 1) === 0) {
        drawProjectileTrail(ctx, app, p, size, life);
      }
      drawProjectileCore(ctx, app, p, size, life);
    }
  }

  /**
   * ===========================================================================
   * IMPACTS
   * ===========================================================================
   */
  function drawHitShaders(ctx, app) {
    const list = app.fx?.hitShaders || [];
    for (let i = 0; i < list.length; i += 1) {
      const fx = list[i];
      const t = Math.max(0, Math.min(1, fx.life / Math.max(0.001, fx.maxLife || 0.32)));
      const inv = 1 - t;
      const r = Math.max(4, fx.r || 6);
      const kind = String(fx.kind || "hit").toLowerCase();
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = Math.min(0.78, t * 0.78);

      if (kind === "flamethrower" || kind === "fire") {
        ctx.translate(fx.x, fx.y);
        ctx.rotate((fx.angle || 0) + inv * 1.8);
        drawProceduralFlameShader(ctx, app, { color: fx.color || "#ff7a24", age: inv * 2.6, seed: fx.seed || 0 }, Math.max(3.5, r * 0.34), t, "core");
        ctx.globalAlpha = t * 0.42;
        const smoke = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
        smoke.addColorStop(0, "rgba(120,78,42,0.24)");
        smoke.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = smoke;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      const grad = ctx.createRadialGradient(fx.x, fx.y, 0, fx.x, fx.y, r * (kind === "singularity" || kind === "implosion" ? 3.2 : 2.1));
      grad.addColorStop(0, fx.color || "#00E5FF");
      grad.addColorStop(0.35, "rgba(255,255,255,0.20)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.angle || 0);
      ctx.strokeStyle = fx.color || "#00E5FF";
      ctx.lineWidth = Math.max(1, 1.2 * (fx.strength || 1));

      if (kind === "plasma" || kind === "tesla" || kind === "graviton") {
        for (let a = 0; a < 3; a += 1) {
          ctx.beginPath();
          ctx.arc(0, 0, r * (0.78 + a * 0.38), Math.PI * (0.12 + a * 0.21 + inv), Math.PI * (1.34 + a * 0.18 + inv));
          ctx.stroke();
        }
      } else if (kind === "rocket" || kind === "cluster" || kind === "cruise") {
        for (let s = 0; s < 7; s += 1) {
          ctx.rotate(Math.PI * 2 / 7);
          ctx.beginPath();
          ctx.moveTo(r * 0.34, 0);
          ctx.lineTo(r * (1.95 + (s % 2) * 0.38), 0);
          ctx.stroke();
        }
      } else if (kind === "singularity" || kind === "implosion" || kind === "reality") {
        for (let s = 0; s < 3; s += 1) {
          ctx.beginPath();
          ctx.arc(0, 0, r * (0.72 + s * 0.52), Math.PI * (0.15 + inv + s * 0.18), Math.PI * (1.62 + inv + s * 0.11));
          ctx.stroke();
        }
      } else {
        for (let s = 0; s < 4; s += 1) {
          ctx.rotate(Math.PI * 0.25);
          ctx.beginPath();
          ctx.moveTo(-r * 1.6, 0);
          ctx.lineTo(-r * 0.42, 0);
          ctx.moveTo(r * 0.42, 0);
          ctx.lineTo(r * 1.6, 0);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function drawImpacts(ctx, app) {
    drawHitShaders(ctx, app);
    (app.fx?.impacts || []).forEach((impact) => {
      ctx.save();

      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = Math.min(0.8, impact.life ?? 0.6);
      ctx.strokeStyle = impact.color || "#00E5FF";
      ctx.lineWidth = impact.width || 2.5;

      // Impact-Ring.
      ctx.beginPath();
      ctx.arc(impact.x, impact.y, impact.r || 8, 0, Math.PI * 2);
      ctx.stroke();

      const kind = String(impact.kind || "impact").toLowerCase();
      const strength = Math.max(0.25, Number(impact.strength || 1));
      if (kind === "rocket" || kind === "cluster" || kind === "cruise") {
        const smoke = ctx.createRadialGradient(impact.x, impact.y, 0, impact.x, impact.y, (impact.r || 8) * 2.4);
        smoke.addColorStop(0, "rgba(255,132,40,0.22)");
        smoke.addColorStop(0.55, "rgba(118,116,110,0.14)");
        smoke.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = smoke;
        ctx.beginPath();
        ctx.arc(impact.x, impact.y, (impact.r || 8) * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "screen";
      } else if (kind === "plasma" || kind === "tesla" || kind === "graviton") {
        ctx.save();
        ctx.translate(impact.x, impact.y);
        ctx.rotate((app.state.time || 0) * 0.002 + Number(impact.seed || 0));
        ctx.strokeStyle = impact.color || "#7df8ff";
        ctx.globalAlpha *= 0.52;
        for (let ring = 0; ring < 2; ring += 1) {
          ctx.beginPath();
          ctx.ellipse(0, 0, (impact.r || 8) * (1.35 + ring * 0.32), (impact.r || 8) * (0.48 + ring * 0.16), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (kind === "singularity" || kind === "implosion" || kind === "reality") {
        ctx.save();
        ctx.translate(impact.x, impact.y);
        ctx.rotate((app.state.time || 0) * -0.0025 + Number(impact.seed || 0));
        ctx.strokeStyle = impact.color || "#c8a0ff";
        ctx.globalAlpha *= 0.62;
        for (let ring = 0; ring < 3; ring += 1) {
          ctx.beginPath();
          ctx.arc(0, 0, (impact.r || 8) * (0.62 + ring * 0.46), Math.PI * 0.1, Math.PI * (1.52 + ring * 0.08));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Splitter/Shards.
      const shardCount = Math.max(0, impact.shards || 0);

      for (let i = 0; i < shardCount; i += 1) {
        const a = (Math.PI * 2 * i / shardCount) + (app.state.time || 0) * 0.0015;
        const len = (impact.r || 8) * (0.24 + (i % 3) * 0.09);
        const startR = (impact.r || 8) - len;
        const endR = (impact.r || 8) + len;

        const sx = impact.x + Math.cos(a) * startR;
        const sy = impact.y + Math.sin(a) * startR;
        const ex = impact.x + Math.cos(a) * endR;
        const ey = impact.y + Math.sin(a) * endR;

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      ctx.restore();
    });
  }


  global.BCBProjectileGfx = Object.freeze({ draw: drawProjectiles, drawProjectiles, drawImpacts });

  global.BCBGfxRefresh?.();
})(window);
