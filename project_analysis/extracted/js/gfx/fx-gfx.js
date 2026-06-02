// gfx/fx-gfx.js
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
   * Split-safe delegates for renderer helpers that live in other GFX modules.
   *
   * Phase 8 split FX drawing from projectile/splash drawing. Direct calls to
   * drawImpacts(), drawEventBanners() or drawSkillChecks() would require local
   * function bindings and can throw ReferenceError when only the owning module
   * registered the function on its namespace. These wrappers resolve the current
   * namespace lazily, so load-order refreshes and future facade updates stay safe.
   */
  const drawImpacts = (...args) => global.BCBProjectileGfx?.drawImpacts?.(...args);
  const drawEventBanners = (...args) => global.BCBSplashGfx?.drawEventBanners?.(...args);
  const drawSkillChecks = (...args) => global.BCBSplashGfx?.drawSkillChecks?.(...args);

  /**
   * ===========================================================================
   * UV-LASER / TIMESLOW FULLSCREEN FX
   * ===========================================================================
   *
   * Aufgabe:
   * - Zeichnet UV/Violet-Tint.
   * - Zeichnet radialen Fokus-Tunnel.
   * - Zeichnet Scanlines.
   * - Zeichnet vertikalen Laser vom Pod nach oben.
   * - Zeichnet Zeit-Ringe um den Pod.
   *
   * Schaltstellen:
   * - intensity bestimmt Effektstärke.
   * - px/py folgen app.net, fallen aber auf Bildschirmmitte zurück.
   */
  function drawTimeSlowUvLaserEffect(ctx, app, canvas) {
  /**
   * Unterstützt mehrere mögliche State-Pfade,
   * damit ältere Namen nicht sofort brechen:
   *
   * - app.fx.timeSlow
   * - app.fx.slowMotion
   * - app.combat.timeSlow
   */
  const slow =
    app.fx?.timeSlow ||
    app.fx?.slowMotion ||
    app.combat?.timeSlow;

  /**
   * Kein State vorhanden = kein Effekt.
   */
  if (!slow) return;

  const now = performance.now();

  /**
   * ---------------------------------------------------------------------------
   * WICHTIGER PATCH:
   * ---------------------------------------------------------------------------
   * Der Render-Effekt darf nur sichtbar sein, wenn der Slow-Mo-State wirklich
   * aktiv ist.
   *
   * Unterstützte Varianten:
   * - slow.active === true
   * - slow.until > performance.now()
   * - slow.endsAt > performance.now()
   *
   * Damit funktioniert der Effekt auch dann,
   * wenn andere Module "until" oder "endsAt" verwenden.
   */
  const until = Number(slow.until || slow.endsAt || 0);
  const hasTimer = until > 0;
  const stillRunning = hasTimer ? now < until : slow.active === true;

  if (!stillRunning) return;

  /**
   * Restzeit in Sekunden.
   * Wird für Fade-Out in der letzten Sekunde verwendet.
   */
  const remainingMs = hasTimer ? Math.max(0, until - now) : 1000;

  /**
   * Sanftes Ausblenden auf den letzten 1000 ms.
   * Dadurch verschwindet der Effekt nicht hart.
   */
  const fadeOut = Math.min(1, remainingMs / 1000);

  /**
   * Basisintensität.
   * Falls app.fx.timeSlowIntensity nicht gesetzt ist, wird 1 verwendet.
   */
  const baseIntensity = Math.min(
    1,
    Math.max(0, Number(app.fx?.timeSlowIntensity ?? slow.intensity ?? 0.5))
  );

  const intensity = baseIntensity * fadeOut;

  /**
   * Wenn Intensität praktisch 0 ist, nichts mehr zeichnen.
   */
  if (intensity <= 0.001) return;

  const layout = getLayoutSizeFromContext(ctx, canvas);
  const w = Math.max(1, Number(layout.w || layout.width || canvas?.clientWidth || window.innerWidth || 960));
  const h = Math.max(1, Number(layout.h || layout.height || canvas?.clientHeight || window.innerHeight || 600));
  const cx = w * 0.5;
  const cy = h * 0.62;

  /**
   * Laser-Ursprung:
   * bevorzugt Pod-/Netzposition.
   * Fallback: untere Bildschirmmitte.
   */
  const px = app.net?.x ?? cx;
  const py = app.net?.y ?? cy;

  ctx.save();

  /**
   * UV/Violet Fullscreen-Tint.
   */
  ctx.globalAlpha = 0.10 * intensity;
  ctx.fillStyle = "#301070";
  ctx.fillRect(0, 0, w, h);

  /**
   * Radialer Fokus-Tunnel.
   */
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
  const grad = ctx.createRadialGradient(
    cx,
    cy,
    40,
    cx,
    cy,
    w * 0.75
  );


	grad.addColorStop(0, `rgba(120, 60, 255, 0.10)`);
	grad.addColorStop(0.45, `rgba(60, 0, 120, 0.05)`);
	grad.addColorStop(1, `rgba(0, 0, 0, 0)`);

  ctx.globalAlpha = 1;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  /**
   * Gedaempfte Scanlines.
   * Nicht mehr ueber die gesamte Hoehe iterieren: zwei wandernde Linien
   * liefern den Effekt wesentlich guenstiger.
   */
  ctx.globalAlpha = 0.10 * intensity;
  ctx.fillStyle = "rgba(180, 120, 255, 0.35)";
  const scanY = (now * 0.035) % Math.max(1, h);
  ctx.fillRect(0, scanY, w, 1);
  ctx.fillRect(0, (scanY + h * 0.5) % h, w, 1);

  /**
   * Laser-Kern.
   */
  ctx.globalAlpha = 0.72 * intensity;
  ctx.strokeStyle = "rgba(210, 255, 255, 0.95)";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px, 0);
  ctx.stroke();

  /**
   * Äußeres UV-Glow um den Laser.
   */
  ctx.globalAlpha = 0.18 * intensity;
  ctx.strokeStyle = "rgba(160, 60, 255, 0.85)";
  ctx.lineWidth = 12;

  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px, 0);
  ctx.stroke();

  /**
   * Zeit-Ringe.
   */
  ctx.globalAlpha = 0.22 * intensity;
  ctx.strokeStyle = "rgba(180, 80, 255, 0.9)";
  ctx.lineWidth = 2;

  for (let i = 0; i < 3; i += 1) {
    const r = ((now * 0.04 + i * 90) % 450) + 40;

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  /**
   * Optionaler Countdown-Arc direkt um den Pod.
   * Zeigt visuell, wie lange Slow-Mo noch läuft.
   */
  if (hasTimer) {
    const totalMs = Number(slow.durationMs || slow.duration || 10000);
    const progress = Math.max(0, Math.min(1, remainingMs / totalMs));

    ctx.globalAlpha = 0.75 * intensity;
    ctx.strokeStyle = "rgba(220, 255, 255, 0.95)";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(
      px,
      py,
      38,
      -Math.PI * 0.5,
      -Math.PI * 0.5 + Math.PI * 2 * progress
    );
    ctx.stroke();
  }

  ctx.restore();
}
  function drawActiveGameplayShaderFields(ctx, app) {
    const fx = app.fx || {};
    const projectiles = app.combat?.projectiles || [];
    const impacts = fx.impacts || [];
    const gusts = fx.fanGusts || [];
    const intensity = Math.min(1, projectiles.length * 0.018 + impacts.length * 0.055 + gusts.length * 0.18 + Math.max(0, Number(fx.chroma || 0)) * 0.035);
    if (intensity <= 0.01) return;

    const layout = getLayoutSizeFromContext(ctx, ctx.canvas);
    const w = Math.max(1, Number(layout.w || ctx.canvas?.width || 960));
    const h = Math.max(1, Number(layout.h || ctx.canvas?.height || 600));
    const now = performance.now();

    ctx.save();
    ctx.globalCompositeOperation = "screen";

    // Fullscreen chromatic/action wash, bewusst sichtbar aber gedeckelt.
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0047);
    const wash = ctx.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, `rgba(0,230,255,${(0.030 * intensity + pulse * 0.012 * intensity).toFixed(3)})`);
    wash.addColorStop(0.52, "rgba(0,0,0,0)");
    wash.addColorStop(1, `rgba(255,42,212,${(0.028 * intensity).toFixed(3)})`);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    // Magic-/Aura-Felder um Sonderprojektile, damit Shader auch ohne Treffer sichtbar sind.
    for (let i = 0; i < projectiles.length; i += 1) {
      const p = projectiles[i];
      const kind = String(p.kind || "").toLowerCase();
      if (!/plasma|tesla|graviton|singularity|implosion|reality|flamethrower|fire/.test(kind)) continue;
      const x = Number(p.x || 0);
      const y = Number(p.y || 0);
      const base = Math.max(10, Number(p.size || 4) * (/flamethrower|fire/.test(kind) ? 8 : 6));
      const life = Math.max(0.16, Math.min(1, Number(p.life ?? 1) / Math.max(0.001, Number(p.maxLife || 1))));
      const c = p.impactColor || p.color || (/flamethrower|fire/.test(kind) ? "#ff7a24" : "#7df8ff");
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(now * 0.002 + Number(p.seed || i));
      ctx.globalAlpha = Math.min(0.42, life * 0.38);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, base * 2.4);
      grad.addColorStop(0, c);
      grad.addColorStop(0.38, "rgba(255,255,255,0.14)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, base * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha *= 0.70;
      ctx.strokeStyle = c;
      ctx.lineWidth = Math.max(1.2, Number(p.size || 4) * 0.32);
      ctx.beginPath();
      ctx.ellipse(0, 0, base * (1.1 + pulse * 0.24), base * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, base * (0.92 + pulse * 0.18), base * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sichtbare Impact-Aura bleibt etwas länger und größer als der eigentliche Ring.
    for (let i = 0; i < impacts.length; i += 1) {
      const im = impacts[i];
      const a = Math.max(0, Math.min(1, Number(im.life || 0)));
      const r = Math.max(10, Number(im.r || 8) * (2.2 + Number(im.strength || 1) * 0.45));
      const grad = ctx.createRadialGradient(im.x, im.y, 0, im.x, im.y, r);
      grad.addColorStop(0, im.color || "#00E5FF");
      grad.addColorStop(0.36, `rgba(255,255,255,${(0.10 * a).toFixed(3)})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = Math.min(0.30, a * 0.24);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(im.x, im.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }


  /**
   * ===========================================================================
   * FX UNDER
   * ===========================================================================
   * Zeichnet Effekte unter Drops/Gegnern/Pod.
   */
  function drawFxUnder(ctx, app) {
    const fx = app.fx || {};

    drawActiveGameplayShaderFields(ctx, app);

    // Trails.
    ctx.save();

    (fx.trails || []).forEach((t) => {
      if (!t.points || t.points.length < 2) return;

      ctx.globalAlpha = Math.max(0, t.life || 0.4);
      ctx.strokeStyle = t.color || "#00E5FF";
      ctx.lineWidth = t.width || 2;

      ctx.beginPath();
      ctx.moveTo(t.points[0].x, t.points[0].y);

      for (let i = 1; i < t.points.length; i += 1) {
        ctx.lineTo(t.points[i].x, t.points[i].y);
      }

      ctx.stroke();
    });

    ctx.restore();

    // Pod-Bremstrails bei harten Richtungswechseln.
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.lineCap = "round";
    (fx.podBrakeTrails || []).forEach((t) => {
      const life = Math.max(0, Math.min(1, Number(t.life || 0) / Math.max(0.001, Number(t.maxLife || 0.46))));
      if (life <= 0.01) return;
      const vx = Number(t.vx || 0);
      const vy = Number(t.vy || 0);
      const mag = Math.max(1, Math.hypot(vx, vy));
      const nx = vx / mag;
      const ny = vy / mag;
      const len = Number(t.len || 42) * (0.55 + life * 0.65);
      ctx.globalAlpha = 0.68 * life;
      ctx.strokeStyle = t.color || "rgba(0,229,255,0.85)";
      ctx.lineWidth = Math.max(1, Number(t.width || 2) * life);
      ctx.beginPath();
      ctx.moveTo(Number(t.x || 0), Number(t.y || 0));
      ctx.lineTo(Number(t.x || 0) - nx * len, Number(t.y || 0) - ny * len);
      ctx.stroke();
    });
    ctx.restore();

    // Shockwaves.
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    (fx.shockwaves || []).forEach((w) => {
      const alpha = Math.max(0, Math.min(0.7, w.life || 0));

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = w.color || "#ffffff";
      ctx.lineWidth = w.width || 3;

      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.restore();

    /**
     * Kompatible GameplayFX-Ripples:
     * Falls Systeme noch app.fx.ripples verwenden, werden sie hier zusätzlich
     * unterhalb der Hauptobjekte gezeichnet.
     */
    if (global.BudGameplayFX) {
      global.BudGameplayFX.drawRipples(ctx, fx);
    }

    drawCinematicBubbles(ctx, app);
    drawVacMagVortex(ctx, app);
    drawFanGusts(ctx, app);
  }



  function ensureCinematicBubbleState(app, w, h) {
    const fx = app.fx || (app.fx = {});
    const bubbles = fx.cinematicBubbles || (fx.cinematicBubbles = []);
    const targetCount = w < 700 ? 3 : 5;
    while (bubbles.length < targetCount) {
      const edge = Math.random();
      bubbles.push({
        seed: Math.random() * Math.PI * 2,
        x: w * (0.12 + Math.random() * 0.76),
        y: h * (0.12 + Math.random() * 0.72),
        r: (w < 700 ? 34 : 48) + Math.random() * (w < 700 ? 42 : 82),
        driftX: (Math.random() - 0.5) * 0.018,
        driftY: (Math.random() - 0.5) * 0.015,
        edge
      });
    }
    if (bubbles.length > targetCount) bubbles.length = targetCount;
    return bubbles;
  }


  function drawCinematicBubbles(ctx, app) {
    if (!app?.run?.active && !app?.fx?.fanGusts?.length && !app?.fx?.splashQueue?.length) return;
    const layout = getLayoutSizeFromContext(ctx);
    const w = Math.max(1, Number(layout.w || ctx.canvas?.width || 960));
    const h = Math.max(1, Number(layout.h || ctx.canvas?.height || 600));
    const weaponTransform = Math.min(1, Number(app.combat?.weaponTransform || 0));
    const splashPulse = Math.min(1, Math.max(Number(app.fx?.flashAlpha || 0), Number(app.fx?.screenShake || 0) / 18));
    const fanPulse = Math.min(0.28, (app.fx?.fanGusts?.length || 0) * 0.14);
    const cinematic = clamp01(0.08 + weaponTransform * 0.48 + splashPulse * 0.24 + fanPulse);
    if (cinematic <= 0.035) return;

    const bubbles = ensureCinematicBubbleState(app, w, h);
    const now = performance.now();
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    for (let i = 0; i < bubbles.length; i += 1) {
      const b = bubbles[i];
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.0014 + b.seed);
      const x = b.x + Math.sin(now * b.driftX + b.seed) * Math.min(54, w * 0.045);
      const y = b.y + Math.cos(now * b.driftY + b.seed * 1.7) * Math.min(42, h * 0.04);
      const r = b.r * (0.92 + pulse * 0.14);
      const alpha = cinematic * (0.10 + pulse * 0.10);

      const grad = ctx.createRadialGradient(x, y, r * 0.50, x, y, r);
      grad.addColorStop(0.00, "rgba(255,255,255,0)");
      grad.addColorStop(0.58, "rgba(255,255,255,0)");
      grad.addColorStop(0.78, `rgba(134,255,210,${(alpha * 0.36).toFixed(3)})`);
      grad.addColorStop(0.90, `rgba(255,255,255,${(alpha * 0.86).toFixed(3)})`);
      grad.addColorStop(1.00, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.58;
      ctx.strokeStyle = "rgba(230,255,248,0.92)";
      ctx.lineWidth = Math.max(1, r * 0.018);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.92, Math.PI * (0.08 + pulse * 0.12), Math.PI * (1.22 + pulse * 0.18));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }


  /**
   * Kurze Growbox-Fan-Abtriebswinde aus den oberen Ecken.
   * Zeichnet Ventilator-Core, Swing-Arc und diagonale Windfahnen.
   */
  function drawFanGusts(ctx, app) {
    const gusts = app.fx?.fanGusts || [];
    if (!gusts.length) return;

    const now = performance.now();
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const drawBezierAuraTrail = (gust, fanX, fanY, alpha, index, lineCount) => {
      const sideSign = gust.side === "left" ? 1 : -1;
      const dirX = Number(gust.dirX || 0.42);
      const dirY = Number(gust.dirY || 1);
      const normalX = -dirY;
      const normalY = dirX;
      const radius = Math.max(90, Number(gust.radius || 320));
      const laneT = lineCount <= 1 ? 0.5 : index / (lineCount - 1);
      const centered = laneT * 2 - 1;
      const nearCore = 22 + laneT * 16;
      const length = radius * (0.36 + 0.12 * Math.sin(now * 0.0015 + index * 0.3));
      const laneOffset = centered * (40 + radius * 0.08);
      const swing = Math.sin(now * 0.0042 + gust.phase + index * 0.72);
      const curlAmp = (12 + Math.abs(centered) * 20) * (0.9 + 0.22 * swing);
      const sx = fanX + dirX * nearCore + normalX * (laneOffset * 0.42);
      const sy = fanY + dirY * nearCore + normalY * (laneOffset * 0.42);
      const ex = fanX + dirX * (nearCore + length) + normalX * laneOffset * 0.72;
      const ey = fanY + dirY * (nearCore + length) + normalY * laneOffset * 0.60;
      const c1x = fanX + dirX * (nearCore + length * 0.22) + normalX * (laneOffset * 0.20 + curlAmp * 0.85 * sideSign);
      const c1y = fanY + dirY * (nearCore + length * 0.20) + normalY * (laneOffset * 0.18 + curlAmp * 0.78);
      const c2x = fanX + dirX * (nearCore + length * 0.66) + normalX * (laneOffset * 0.88 - curlAmp * 1.05 * sideSign);
      const c2y = fanY + dirY * (nearCore + length * 0.70) + normalY * (laneOffset * 0.74 - curlAmp * 0.46);
      const tipCurl = Math.sin(now * 0.0054 + gust.phase * 1.7 + index * 1.4) * (8 + Math.abs(centered) * 8);
      const tipX = ex + dirX * 26 + normalX * tipCurl * sideSign;
      const tipY = ey + dirY * 18 + normalY * tipCurl * 0.60;
      const headAlpha = alpha * (0.16 + (1 - Math.abs(centered)) * 0.18);
      const tailAlpha = alpha * (0.06 + (1 - Math.abs(centered)) * 0.06);

      ctx.globalAlpha = headAlpha;
      ctx.strokeStyle = index % 3 === 0 ? "rgba(240,255,255,0.98)" : (index % 2 ? "rgba(166,240,255,0.92)" : "rgba(116,220,255,0.90)");
      ctx.lineWidth = index % 3 === 0 ? 2.6 : 1.55;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.bezierCurveTo(
        ex + normalX * tipCurl * 0.35,
        ey + normalY * tipCurl * 0.35,
        tipX - dirX * 10,
        tipY - dirY * 8,
        tipX,
        tipY
      );
      ctx.stroke();

      // Soft aura copy below the crisp trail.
      ctx.globalAlpha = tailAlpha;
      ctx.strokeStyle = "rgba(155,234,255,0.88)";
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.stroke();

      // Small decorative curl near the front to mimic the reference swirls.
      const spiralA = Math.atan2(dirY, dirX) + centered * 0.42;
      const spiralR = 6 + (1 - Math.abs(centered)) * 8;
      const spiralCx = sx + dirX * 4 + normalX * centered * 10;
      const spiralCy = sy + dirY * 4 + normalY * centered * 10;
      ctx.globalAlpha = alpha * (0.10 + (1 - Math.abs(centered)) * 0.08);
      ctx.strokeStyle = "rgba(225,255,255,0.95)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let step = 0; step <= 16; step += 1) {
        const t = step / 16;
        const rr = spiralR * (1 - t * 0.78);
        const ang = spiralA + sideSign * (t * Math.PI * 2.35 + swing * 0.42);
        const px = spiralCx + Math.cos(ang) * rr;
        const py = spiralCy + Math.sin(ang) * rr;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    for (const gust of gusts) {
      const progress = Math.max(0, Math.min(1, Number(gust.age || 0) / Math.max(0.001, Number(gust.duration || 1))));
      const alpha = Math.sin(progress * Math.PI);
      if (alpha <= 0.01) continue;

      const sideSign = gust.side === "left" ? 1 : -1;
      const fanX = Number(gust.x || 0);
      const fanY = Number(gust.y || 0);
      const dirX = Number(gust.dirX || 0.42);
      const dirY = Number(gust.dirY || 1);
      const radius = Number(gust.radius || 320);

      const glow = ctx.createRadialGradient(fanX, fanY, 0, fanX, fanY, 88);
      glow.addColorStop(0, `rgba(170,238,255,${(0.28 * alpha).toFixed(3)})`);
      glow.addColorStop(0.42, `rgba(70,190,255,${(0.12 * alpha).toFixed(3)})`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fanX, fanY, 88, 0, Math.PI * 2);
      ctx.fill();

      // Fan housing remains, but all old cone-lines / field-rings are replaced.
      ctx.save();
      ctx.translate(fanX, fanY);
      ctx.rotate(sideSign * 0.42 + Math.sin(now * 0.006 + gust.phase) * 0.18);
      ctx.globalAlpha = 0.68 * alpha;
      ctx.strokeStyle = "rgba(210,250,255,0.95)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      for (let blade = 0; blade < 3; blade += 1) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(10, -5, 20, -2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.globalAlpha = 0.30 * alpha;
      ctx.strokeStyle = "rgba(155,234,255,0.95)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (gust.side === "left") ctx.arc(fanX, fanY, 58, 0.18, 1.32);
      else ctx.arc(fanX, fanY, 58, Math.PI - 1.32, Math.PI - 0.18);
      ctx.stroke();

      // Bezier aura trails inspired by the user's reference image.
      const lineCount = Math.max(7, Math.min(13, Math.round(Number(gust.lineCount || 10) * 0.62)));
      for (let i = 0; i < lineCount; i += 1) {
        drawBezierAuraTrail(gust, fanX, fanY, alpha, i, lineCount);
      }

      // Subtle top-down wash, but without the old field plates / speedline overlay.
      const wash = ctx.createLinearGradient(fanX, fanY, fanX + dirX * radius, fanY + radius);
      wash.addColorStop(0, `rgba(155,234,255,${(0.06 * alpha).toFixed(3)})`);
      wash.addColorStop(0.40, `rgba(155,234,255,${(0.026 * alpha).toFixed(3)})`);
      wash.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = wash;
      ctx.beginPath();
      ctx.moveTo(fanX, fanY);
      ctx.lineTo(fanX + dirX * radius + sideSign * 78, fanY + radius);
      ctx.lineTo(fanX + dirX * radius - sideSign * 88, fanY + radius * 0.90);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }



  /**
   * VAC-MAG Flow-Field-Whirlpool.
   *
   * 1.3.84: Der bisherige weiche VacMag-Bubble-Look ist komplett entfernt.
   * Die laufende Buff-Anzeige nutzt das neue Wasserstrudel-PNG als Ingame-Asset
   * und legt darüber eine Flow-Field-Simulation: Spiraladvektion mit
   * invRadius = 1 / r, damit die optische Geschwindigkeit zur Mitte zunimmt.
   */
  function drawVacMagVortex(ctx, app) {
    const remaining = Number(app.combat?.activeBuffs?.vacMag || 0);
    if (!(remaining > 0)) return;

    const net = app.net || {};
    const x = Number.isFinite(net.x) ? net.x : ctx.canvas.width * 0.5;
    const y = Number.isFinite(net.y) ? net.y : ctx.canvas.height * 0.78;
    const now = performance.now();
    const strength = clamp01(remaining / 7);
    const fade = 0.52 + strength * 0.48;

    const cx = x;
    const cy = y + getPlayerPodFxOffsetY();
    const cfg = global.CONFIG?.gameplay || {};
    const layout = getLayoutSizeFromContext(ctx, ctx.canvas);
    const minSide = Math.max(1, Math.min(Number(layout.w || ctx.canvas?.width || 960), Number(layout.h || ctx.canvas?.height || 600)));
    const isMobile = !!app.device?.isMobile;
    const configuredRadius = isMobile
      ? Number(cfg.vacMagMobileVisualRadius || 64)
      : Number(cfg.vacMagVisualRadius || 168);
    const radius = isMobile
      ? Math.max(48, Math.min(78, configuredRadius, minSide * 0.112))
      : Math.max(150, Math.min(230, configuredRadius, minSide * 0.245));
    const mobileAlphaMul = isMobile ? Math.max(0.35, Math.min(1, Number(cfg.vacMagMobileAlphaMul || 0.60))) : 1;
    const mobileFoamMul = isMobile ? Math.max(0.32, Math.min(1, Number(cfg.vacMagMobileFoamMul || 0.46))) : 1;
    const inner = Math.max(isMobile ? 14 : 18, Number(cfg.vacMagFlowInnerRadius || 26) * (isMobile ? 0.72 : 1));
    const pulse = 1 + Math.sin(now * 0.0048) * (isMobile ? 0.022 : 0.035);
    const whirl = resolveLoadedImage(app.assets?.vfxVacMagWhirlpool);

    ctx.save();
    ctx.translate(cx, cy);

    // Stronger shield-bubble aura behind the vortex: glow only, not the old VAC-MAG look.
    ctx.globalCompositeOperation = "screen";
    const halo = ctx.createRadialGradient(0, 0, radius * 0.52, 0, 0, radius * 1.36);
    halo.addColorStop(0.00, `rgba(70,215,255,${(0.035 * fade * mobileAlphaMul).toFixed(3)})`);
    halo.addColorStop(0.58, `rgba(20,120,255,${(0.070 * fade * mobileAlphaMul).toFixed(3)})`);
    halo.addColorStop(0.78, `rgba(70,235,255,${(0.220 * fade * mobileAlphaMul).toFixed(3)})`);
    halo.addColorStop(0.93, `rgba(170,255,255,${(0.380 * fade * mobileAlphaMul).toFixed(3)})`);
    halo.addColorStop(1.00, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.36 * pulse, 0, Math.PI * 2);
    ctx.fill();

    const rim = ctx.createRadialGradient(0, 0, radius * 0.92, 0, 0, radius * 1.16);
    rim.addColorStop(0.00, "rgba(0,0,0,0)");
    rim.addColorStop(0.46, `rgba(32,185,255,${(0.115 * fade * mobileAlphaMul).toFixed(3)})`);
    rim.addColorStop(0.72, `rgba(150,255,255,${(0.340 * fade * mobileAlphaMul).toFixed(3)})`);
    rim.addColorStop(1.00, "rgba(0,0,0,0)");
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.16 * pulse, 0, Math.PI * 2);
    ctx.fill();

    const spin = -now * 0.00118 * (1.0 + strength * 0.72);
    const size = radius * (2.30 + Math.sin(now * 0.0034) * 0.032);
    if (whirl) {
      ctx.save();
      ctx.rotate(spin);
      // 1.3.84 Ursache/Behebung:
      // Die vorige Aenderung hat "mehr Alpha" als hoehere Deckkraft interpretiert.
      // Gewuenscht war aber: 50% transparenter.
      // Deshalb wird die Sprite-Deckkraft jetzt gegenueber dem alten 0.58-Wert halbiert,
      // statt erhoeht: 0.29 * fade macht das Overlay sichtbar, aber deutlich luftiger.
      ctx.globalAlpha = Math.max(0.045, Math.min(1, 0.29 * fade * mobileAlphaMul));
      // Still no secondary counter-rotated copy here.
      // The extra layer previously looked like an echo/after-image on the live VAC-MAG buff,
      // so the whirlpool stays single-image sharp and the motion now comes from
      // the flow-field foam samples instead of a duplicated sprite.
      ctx.drawImage(whirl, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
    }

    // Flow-field foam samples. The phase uses 1/r so all samples accelerate toward the core.
    const arms = isMobile ? 7 : 9;
    const samplesPerArm = isMobile ? 5 : 9;
    for (let arm = 0; arm < arms; arm += 1) {
      const armBase = arm * Math.PI * 2 / arms;
      for (let i = 0; i < samplesPerArm; i += 1) {
        const q = (i + 0.5) / samplesPerArm;
        const r = radius * (0.22 + q * 0.80);
        const invRadius = radius / Math.max(inner, r);
        const theta = armBase + Math.log(radius / Math.max(inner, r)) * 2.65 - now * 0.00082 * invRadius * (1.8 + strength);
        const wob = Math.sin(now * 0.006 + arm * 1.7 + i * 0.83) * radius * 0.010;
        const px = Math.cos(theta) * (r + wob);
        const py = Math.sin(theta) * (r + wob);
        const reach = 1 - Math.min(1, r / (radius * 1.05));
        const dotR = Math.max(1.25, radius * (0.007 + reach * 0.0195) * (0.78 + invRadius * 0.20) * mobileFoamMul);
        const dotA = (0.12 + reach * 0.28) * fade * Math.min(1, invRadius * 0.56) * mobileAlphaMul;
        const foam = ctx.createRadialGradient(px, py, 0, px, py, dotR * 3.35);
        foam.addColorStop(0, `rgba(245,255,255,${dotA.toFixed(3)})`);
        foam.addColorStop(0.36, `rgba(112,238,255,${(dotA * 0.86).toFixed(3)})`);
        foam.addColorStop(0.72, `rgba(50,198,255,${(dotA * 0.34).toFixed(3)})`);
        foam.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = foam;
        ctx.beginPath();
        ctx.arc(px, py, dotR * 3.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!whirl) {
      // Minimal procedural fallback while the PNG is still loading.
      for (let arm = 0; arm < 7; arm += 1) {
        const base = arm * Math.PI * 2 / 7;
        for (let i = 0; i < 16; i += 1) {
          const q = i / 15;
          const r = radius * (0.18 + q * 0.82);
          const invRadius = radius / Math.max(inner, r);
          const theta = base + Math.log(radius / Math.max(inner, r)) * 2.9 - now * 0.0010 * invRadius;
          const px = Math.cos(theta) * r;
          const py = Math.sin(theta) * r;
          ctx.globalAlpha = (0.11 + (1 - q) * 0.22) * fade * mobileAlphaMul;
          ctx.fillStyle = i % 2 ? "#b8fbff" : "#18c8ff";
          ctx.beginPath();
          ctx.arc(px, py, radius * (0.010 + (1 - q) * 0.014), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    // Dark suction throat after screen-pass so the center reads as a real whirlpool.
    ctx.globalCompositeOperation = "source-over";
    const throat = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.34);
    throat.addColorStop(0.00, `rgba(0,4,18,${(0.38 * fade * mobileAlphaMul).toFixed(3)})`);
    throat.addColorStop(0.42, `rgba(0,15,50,${(0.22 * fade * mobileAlphaMul).toFixed(3)})`);
    throat.addColorStop(1.00, "rgba(0,0,0,0)");
    ctx.fillStyle = throat;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Einheitlicher Vignettenhelfer.
   *
   * Pest-Control, Low-Life und Damage teilen sich bewusst denselben Grundaufbau,
   * damit die Wirkung im Playfield identisch lesbar ist und nicht nur außerhalb
   * des Game-Rects anliegt.
   */
  function drawEdgePulseVignette(ctx, options = {}) {
    const intensity = Math.max(0, Math.min(1, Number(options.intensity) || 0));
    if (intensity <= 0.001) return;

    const { w, h } = getLayoutSizeFromContext(ctx);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rgb = Array.isArray(options.rgb) ? options.rgb : [255, 0, 0];
    const innerRatio = Number.isFinite(options.innerRatio) ? options.innerRatio : 0.25;
    const outerRatio = Number.isFinite(options.outerRatio) ? options.outerRatio : 0.76;
    const washAlpha = Number.isFinite(options.washAlpha) ? options.washAlpha : 0;
    const strokeAlpha = Number.isFinite(options.strokeAlpha) ? options.strokeAlpha : 0;
    const strokeWidth = Number.isFinite(options.strokeWidth)
      ? options.strokeWidth
      : Math.max(10, Math.min(w, h) * 0.018);

    const grad = ctx.createRadialGradient(
      cx,
      cy,
      Math.min(w, h) * innerRatio,
      cx,
      cy,
      Math.max(w, h) * outerRatio
    );

    grad.addColorStop(0.00, "rgba(0,0,0,0)");
    grad.addColorStop(0.54, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.035 * intensity).toFixed(3)})`);
    grad.addColorStop(0.82, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.24 * intensity).toFixed(3)})`);
    grad.addColorStop(1.00, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.68 * intensity).toFixed(3)})`);

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (washAlpha > 0) {
      ctx.globalAlpha = Math.min(1, washAlpha * intensity);
      ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      ctx.fillRect(0, 0, w, h);
    }

    if (strokeAlpha > 0) {
      ctx.globalAlpha = Math.min(1, strokeAlpha * intensity);
      ctx.strokeStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      ctx.lineWidth = strokeWidth;
      ctx.strokeRect(strokeWidth * 0.5, strokeWidth * 0.5, w - strokeWidth, h - strokeWidth);
    }

    ctx.restore();
  }

  /**
   * Pest-Control-Vignette.
   *
   * Verwendet jetzt denselben Vignettenaufbau wie die Damage-Vignette,
   * jedoch in giftigem Grün. Dadurch ist der Effekt direkt im Spielfeld
   * sichtbar und nicht nur am äußeren Canvas-Rand.
   */
  function drawPestControlVignette(ctx, app) {
    const raw = Number(app.fx?.pestVignette || 0);
    const intensity = Math.max(0, Math.min(1, raw));
    if (intensity <= 0.001) return;

    const pulse = 0.92 + 0.08 * Math.sin(performance.now() * 0.0105);
    drawEdgePulseVignette(ctx, {
      intensity: Math.min(1, intensity * pulse),
      rgb: [42, 255, 130],
      washAlpha: 0.08,
      strokeAlpha: 0.11
    });
  }

  /**
   * Rote Gameplay-Vignetten.
   *
   * - lives < 3: blinkende Alert-Vignette im selben Stil wie der Damage-Puls.
   * - fx.damageVignette: kurzer harter Schaden-Puls nach Lebensabzug.
   */
  function drawDamageVignettes(ctx, app) {
    const lives = Number(app.run?.lives ?? 3);
    const isAlert = Boolean(app.run?.active && lives < 3);
    const hit = Math.max(0, Math.min(1, Number(app.fx?.damageVignette || 0)));
    const now = performance.now();
    const blink = isAlert ? (0.5 + 0.5 * Math.sin(now * 0.0085)) : 0;
    const heartbeat = isAlert ? Math.pow(blink, 1.65) : 0;
    const alertIntensity = isAlert ? (0.52 + heartbeat * 0.40) : 0;

    if (alertIntensity > 0.001) {
      drawEdgePulseVignette(ctx, {
        intensity: alertIntensity,
        rgb: [255, 0, 0],
        washAlpha: 0.085 + heartbeat * 0.05,
        strokeAlpha: 0.10 + heartbeat * 0.08
      });
    }

    if (hit > 0.001) {
      drawEdgePulseVignette(ctx, {
        intensity: hit,
        rgb: [255, 0, 0],
        washAlpha: 0.16,
        strokeAlpha: 0
      });
    }
  }


  /**
   * ===========================================================================
   * FX OVER
   * ===========================================================================
   * Zeichnet Effekte über Drops/Gegnern/Projektilen.
   */
  function drawFxOver(ctx, app) {
    drawImpacts(ctx, app);
    if (global.BCBSDCPixiVfxLayer?.state?.gameplayActive !== true) {
      drawParticles(ctx, app);
    }

    const canvas = ctx.canvas;
    const fx = app.fx || {};
    const layout = getLayoutSizeFromContext(ctx, canvas);
    const w = Math.max(1, Number(layout.w || layout.width || canvas?.clientWidth || window.innerWidth || 960));
    const h = Math.max(1, Number(layout.h || layout.height || canvas?.clientHeight || window.innerHeight || 600));

    // Floating Texts.
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    (fx.floatTexts || []).forEach((f) => {
      const life = Math.max(0, Math.min(1, f.life || 0));
      const txt = String(f.text || "");
      if (!txt) return;

      const size = f.size || 18;
      const blink = 0.55 + 0.45 * Math.sin(performance.now() * 0.015 + (f.blinkPhase || 0));
      const pulse = life > 0.55 ? 1 : Math.max(0, life / 0.55);
      const glow = 8 + 14 * blink * pulse;
      const padX = Math.max(16, size * 0.68);
      const padY = Math.max(10, size * 0.38);

      ctx.save();
      ctx.globalAlpha = life;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle || 0);
      ctx.font = `900 ${size}px "Bangers", Impact, "Arial Black", Arial, sans-serif`;
      const textW = ctx.measureText(txt).width;
      const icon = f.icon ? `${f.icon} ` : "";
      const iconW = icon ? Math.max(size * 0.9, ctx.measureText(icon).width) : 0;
      const totalW = textW + iconW + padX * 2;
      const h = size + padY * 2;
      const x = -totalW * 0.5;
      const y = -h * 0.5;

      const grad = ctx.createLinearGradient(x, y, x + totalW, y + h);
      grad.addColorStop(0, f.accentA || "#00E6FF");
      grad.addColorStop(1, f.accentB || "#FF2AD4");
      ctx.fillStyle = grad;
      ctx.shadowColor = f.accentA || "#00E6FF";
      ctx.shadowBlur = glow;

      if (f.bgVariant === "slash") {
        ctx.beginPath();
        ctx.moveTo(x + 4, y + h * 0.78);
        ctx.lineTo(x + totalW * 0.18, y + 1);
        ctx.lineTo(x + totalW - 4, y + h * 0.24);
        ctx.lineTo(x + totalW * 0.82, y + h - 1);
        ctx.closePath();
        ctx.fill();
      } else if (f.bgVariant === "tag") {
        ctx.beginPath();
        const notch = Math.min(18, totalW * 0.13);
        ctx.moveTo(x, y + h * 0.5);
        ctx.lineTo(x + notch, y);
        ctx.lineTo(x + totalW, y);
        ctx.lineTo(x + totalW - notch, y + h);
        ctx.lineTo(x + notch, y + h);
        ctx.closePath();
        ctx.fill();
      } else {
        const jag = f.bgVariant === "shock" ? 0.2 : 0.12;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + h * (0.12 + jag));
        ctx.lineTo(x + totalW * 0.2, y + 2);
        ctx.lineTo(x + totalW * 0.62, y + h * 0.06);
        ctx.lineTo(x + totalW - 2, y + h * 0.2);
        ctx.lineTo(x + totalW * 0.84, y + h - 2);
        ctx.lineTo(x + totalW * 0.38, y + h * (0.9 + jag * 0.2));
        ctx.lineTo(x + 2, y + h * 0.8);
        ctx.closePath();
        ctx.fill();
      }

      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#05070d";
      ctx.shadowBlur = 0;
      if (icon) ctx.fillText(icon, x + padX + iconW * 0.5, 0);
      ctx.fillText(txt, x + padX + iconW + textW * 0.5, 0);

      ctx.fillStyle = "rgba(255,255,255,0.38)";
      const flashX = x + totalW * (0.14 + 0.62 * blink);
      ctx.fillRect(flashX, y + 3, Math.max(6, totalW * 0.1), Math.max(4, h * 0.14));
      ctx.restore();
    });
	
	
	// CANVAS only
	drawEventBanners(ctx, app);
	drawSkillChecks(ctx, app);

    ctx.restore();

    /**
     * Kompatible GameplayFX-Popups:
     * Falls Systeme noch app.fx.popups verwenden, werden sie hier mitgezeichnet.
     */
    if (global.BudGameplayFX) {
      global.BudGameplayFX.drawPopups(ctx, fx);
    }

    // Fullscreen-Flashes.
    ctx.save();

    (fx.flashes || []).forEach((flash) => {
      ctx.globalCompositeOperation = flash.blend || "screen";
      ctx.globalAlpha = flash.alpha || 0;
      ctx.fillStyle = flash.color || "rgba(255,255,255,0.2)";
      ctx.fillRect(0, 0, w, h);
    });

    ctx.restore();

    drawPestControlVignette(ctx, app);
    drawDamageVignettes(ctx, app);
  }

  /**
   * ===========================================================================
   * PARTICLES
   * ===========================================================================
   */
  function drawParticles(ctx, app) {
    (app.fx?.particles || []).forEach((p) => {
      ctx.save();

      ctx.globalAlpha = Math.max(0, p.life ?? 0);
      ctx.globalCompositeOperation = p.blend || "source-over";
      ctx.fillStyle = p.color || "#a3f7ff";

      ctx.beginPath();
      ctx.arc(p.x || 0, p.y || 0, p.size || 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  /**
   * ===========================================================================
   * PROJECTILES
   * ===========================================================================
   */


  global.BCBGfxFx = Object.freeze({
    drawTimeSlowUvLaserEffect,
    drawCinematicBubbles,
    drawFxUnder,
    drawFxOver,
    drawParticles
  });

  global.BCBGfxRefresh?.();
})(window);
