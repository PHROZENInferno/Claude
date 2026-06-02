/**
 * special-particle-fx.js - Lightning, Tesla-Chains, Nanites und Reality-Beam
 * -----------------------------------------------------------------------------
 * Phase 7 Ambient-FX-Refactor. Die Funktionen bleiben klassische Browser-
 * Script-Bindings, damit die bestehende BudAmbientFX-Fassade ohne Build-Step
 * weiter funktioniert.
 */
"use strict";

function drawLightningArc(ctx, x1, y1, x2, y2, opts = {}) {
  if (!ctx) return;

  const segs = opts.segments || 9;
  const jit = opts.jitter || 20;
  const col = opts.color || "#8fe6ff";
  const alpha = opts.alpha || 0.88;
  const lw = opts.lineWidth || 1.8;
  const glow = opts.glow !== false;

  const pts = [[x1, y1]];

  for (let i = 1; i < segs; i += 1) {
    const t = i / segs;
    const mx = x1 + (x2 - x1) * t + (rnd() - 0.5) * jit * 2;
    const my = y1 + (y2 - y1) * t + (rnd() - 0.5) * jit * 2;

    pts.push([mx, my]);
  }

  pts.push([x2, y2]);

  ctx.save();

  if (glow) {
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
  }

  ctx.globalAlpha = alpha;
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);

  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }

  ctx.stroke();

  if (glow) {
    ctx.globalAlpha = alpha * 0.5;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = lw * 0.38;
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);

    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }

    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Tesla-Kette speichern.
 *
 * Optik basiert auf docs/budstorm_canvas_fx_preview.html:
 * - zwei additive Zeichenpässe
 * - breiter violetter Glow + scharfer grünlicher Kern
 * - deutliche Amplitude und Segmentierung, damit die Tezla Gun sichtbar ist
 */
function storeTeslaChain(chain, opts = {}) {
  if (!Array.isArray(chain) || chain.length < 2) return;

  const maxLife = Math.max(0.12, Number(opts.maxLife) || 0.24);

  teslaArcs.push({
    chain: chain.map((c) => ({
      x: Number(c.x) || 0,
      y: Number(c.y) || 0
    })),
    life: maxLife,
    maxLife,
    amp: Math.max(18, Number(opts.amp) || (30 + rnd() * 28)),
    seg: Math.max(8, Math.floor(Number(opts.seg) || (10 + rnd() * 8))),
    seed: rnd() * 9999
  });

  while (teslaArcs.length > 24) {
    teslaArcs.shift();
  }
}

function drawPreviewTeslaSegment(ctx, x1, y1, x2, y2, arc, fade, phase) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const pts = [];

  for (let i = 0; i <= arc.seg; i += 1) {
    const k = i / arc.seg;
    const envelope = Math.sin(k * Math.PI);
    const jag = (rnd() - 0.5) * arc.amp * envelope;
    const ripple = Math.sin((arc.seed || 0) + phase * 34 + i * 2.35) * arc.amp * 0.22 * envelope;
    pts.push({
      x: x1 + dx * k + nx * (jag + ripple),
      y: y1 + dy * k + ny * (jag + ripple)
    });
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const passes = [
    { color: "rgba(176,38,255,0.78)", width: 7.2, alpha: 0.56, blur: 18 },
    { color: "rgba(57,255,20,0.96)", width: 2.4, alpha: 1.00, blur: 7 },
    { color: "rgba(255,255,255,0.92)", width: 0.9, alpha: 0.72, blur: 0 }
  ];

  for (const pass of passes) {
    ctx.globalAlpha = Math.max(0, Math.min(1, fade * pass.alpha));
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = pass.width;
    ctx.shadowColor = pass.color;
    ctx.shadowBlur = pass.blur;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }

  ctx.globalAlpha = Math.min(0.85, fade * 0.85);
  for (const p of [pts[0], pts[pts.length - 1]]) {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 22);
    g.addColorStop(0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.35, "rgba(57,255,20,0.42)");
    g.addColorStop(1, "rgba(176,38,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Tesla-Ketten zeichnen.
 */
function drawTeslaArcs(ctx, dt = 1 / 60) {
  if (!ctx || !teslaArcs.length) return;

  const safeDt = Math.max(0.001, Math.min(0.05, Number(dt) || (1 / 60)));

  for (let i = teslaArcs.length - 1; i >= 0; i -= 1) {
    const arc = teslaArcs[i];
    arc.life -= safeDt;

    if (arc.life <= 0) {
      teslaArcs.splice(i, 1);
      continue;
    }

    const fade = Math.max(0, Math.min(1, arc.life / arc.maxLife));
    const chain = arc.chain || [];
    const phase = 1 - fade;

    for (let j = 0; j < chain.length - 1; j += 1) {
      drawPreviewTeslaSegment(ctx, chain[j].x, chain[j].y, chain[j + 1].x, chain[j + 1].y, arc, fade, phase + j * 0.13);
    }
  }
}

/**
 * ---------------------------------------------------------------------------
 * MENU IDLE BACKGROUND FX
 * ---------------------------------------------------------------------------
 * Für statische Menü-PNG-Hintergründe:
 * - LED-Aufleuchten
 * - technisches Flackern
 * - Lensflare
 * - Supernova / Nebelstern
 * - Sternenglühen
 *
 * Wichtig:
 * Wird über dem Menü-Background-PNG, aber unter Buttons/UI gezeichnet.
 */

function initNaniteOrbiters(count = 12) {
  naniteOrbiters.length = 0;

  for (let i = 0; i < count; i += 1) {
    naniteOrbiters.push({
      angle: (i / count) * Math.PI * 2,
      radius: 26 + rnd() * 24,
      speed: 1.9 + rnd() * 2.6,
      size: 2.0 + rnd() * 2.6,
      phase: rnd() * Math.PI * 2,
      color: NANITE_C[i % NANITE_C.length],
      trail: [],
      trackX: 0,
      trackY: 0,
      tracking: false,
      trackingTimer: 0
    });
  }

  orbitReady = true;
}

/**
 * Nanite-Orbiter aktualisieren.
 */
function updateNaniteOrbiters(netX, netY, dt, now, weaponLevel) {
  if (!orbitReady) {
    initNaniteOrbiters(12);
  }

  if (weaponLevel < 13) return;

  const visible = Math.min(
    naniteOrbiters.length,
    4 + Math.max(0, weaponLevel - 12)
  );

  for (let i = 0; i < visible; i += 1) {
    const o = naniteOrbiters[i];

    o.angle += o.speed * dt;

    const x = netX + Math.cos(o.angle) * o.radius;
    const y = netY + Math.sin(o.angle) * (o.radius * 0.4);

    o.trail.push({ x, y });

    if (o.trail.length > 10) {
      o.trail.shift();
    }

    if (o.trackingTimer > 0) {
      o.trackingTimer -= dt;

      if (o.trackingTimer <= 0) {
        o.tracking = false;
        o.trackingTimer = 0;
      }
    }
  }
}

/**
 * Nanite-Ziel registrieren.
 */
function setNaniteTrackTarget(tx, ty) {
  if (!orbitReady) {
    initNaniteOrbiters(12);
  }

  for (let i = 0; i < naniteOrbiters.length; i += 1) {
    if (i % 3 === 0) {
      naniteOrbiters[i].trackX = tx;
      naniteOrbiters[i].trackY = ty;
      naniteOrbiters[i].tracking = true;
      naniteOrbiters[i].trackingTimer = 0.6;
    }
  }
}

  /**
 * Nanite-Orbit zeichnen.
 */
function drawNaniteOrbit(ctx, netX, netY, state, now) {
  if (!ctx) return;

  const weaponLevel = state?.weaponLevel || 0;

  if (!orbitReady || weaponLevel < 13) return;

  const visible = Math.min(
    naniteOrbiters.length,
    4 + Math.max(0, weaponLevel - 12)
  );

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let i = 0; i < visible; i += 1) {
    const o = naniteOrbiters[i];

    if (!o.trail.length) continue;

    const last = o.trail[o.trail.length - 1];

    /**
     * Trail zeichnen.
     */
    for (let j = 0; j < o.trail.length - 1; j += 1) {
      const ta = j / o.trail.length;

      ctx.globalAlpha = ta * 0.45;
      ctx.strokeStyle = o.color;
      ctx.lineWidth = o.size * 0.5 * ta;

      ctx.beginPath();
      ctx.moveTo(o.trail[j].x, o.trail[j].y);
      ctx.lineTo(o.trail[j + 1].x, o.trail[j + 1].y);
      ctx.stroke();
    }

    /**
     * Orbiter-Core.
     */
    const pulse = 0.65 + Math.sin(now * 0.007 + o.phase) * 0.35;

    ctx.globalAlpha = 0.92;
    ctx.shadowColor = o.color;
    ctx.shadowBlur = 6 + pulse * 5;
    ctx.fillStyle = o.color;

    ctx.beginPath();
    ctx.arc(last.x, last.y, o.size * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    /**
     * Tracking-Beam.
     */
    if (o.tracking && (o.trackX || o.trackY)) {
      drawLightningArc(ctx, last.x, last.y, o.trackX, o.trackY, {
        segments: 5,
        jitter: 10,
        color: "#5ee9ff",
        alpha: 0.55,
        lineWidth: 1.1,
        glow: false
      });
    }
  }

  /**
   * Faint Orbit-Ring bei L15.
   */
  if (weaponLevel >= 15) {
    const ringR = 50 + Math.sin(now * 0.004) * 4;

    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = "#5ee9ff";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);

    ctx.beginPath();
    ctx.ellipse(netX, netY, ringR, ringR * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * ---------------------------------------------------------------------------
 * REALITY BEAM
 * ---------------------------------------------------------------------------
 */

/**
 * Reality-Beam starten.
 */
function triggerRealityBeam() {
  realityActive = true;
  realityTimer = REALITY_DUR;
}

/**
 * Reality-Beam aktualisieren.
 */
function updateRealityBeam(dt) {
  if (!realityActive) return;

  realityTimer -= dt;

  if (realityTimer <= 0) {
    realityActive = false;
    realityTimer = 0;
  }
}

/**
 * Reality-Beam zeichnen.
 */
function drawRealityBeam(ctx, netX, netY, w, h) {
  if (!ctx || !realityActive) return;

  const safeW = Math.max(1, Number(w) || 1);
  const t = Math.max(0, realityTimer / REALITY_DUR);
  const eased = t * t * (3 - 2 * t);
  const beamH = 54 * eased;

  ctx.save();

  /**
   * Main-Beam-Korridor.
   */
  ctx.globalCompositeOperation = "screen";

  const bGrad = ctx.createLinearGradient(netX, netY, safeW, netY);

  bGrad.addColorStop(0, `rgba(255,210,255,${(0.95 * eased).toFixed(3)})`);
  bGrad.addColorStop(0.12, `rgba(220,80,255,${(0.60 * eased).toFixed(3)})`);
  bGrad.addColorStop(0.45, `rgba(160,60,255,${(0.28 * eased).toFixed(3)})`);
  bGrad.addColorStop(1, "rgba(0,0,0,0)");

  ctx.globalAlpha = 1;
  ctx.fillStyle = bGrad;
  ctx.fillRect(netX, netY - beamH, safeW - netX, beamH * 2);

  /**
   * Scan-Distortion-Bänder.
   */
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < 8; i += 1) {
    const scanFrac = i / 8;
    const scanY = netY - beamH + scanFrac * beamH * 2;
    const wavy = Math.sin(scanFrac * Math.PI * 3 + (1 - t) * 12) * (1 - t) * 6;

    ctx.globalAlpha = eased * 0.13 * Math.abs(Math.sin(scanFrac * Math.PI));
    ctx.strokeStyle = i % 2 ? "#ffd6ff" : "#ffffff";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(netX, scanY);
    ctx.lineTo(safeW, scanY + wavy);
    ctx.stroke();
  }

  /**
   * Leading Edge.
   */
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = eased * 0.75;

  const edgeH = beamH * 0.5;
  const eGrad = ctx.createLinearGradient(netX, netY - edgeH, netX, netY + edgeH);

  eGrad.addColorStop(0, "rgba(255,255,255,0)");
  eGrad.addColorStop(0.5, "rgba(255,255,255,0.95)");
  eGrad.addColorStop(1, "rgba(255,255,255,0)");

  ctx.fillStyle = eGrad;
  ctx.fillRect(netX - 4, netY - edgeH, 8, edgeH * 2);

  /**
   * Pixel-Disintegration im Beam.
   */
  ctx.globalAlpha = eased * 0.5;
  ctx.fillStyle = "#ffd6ff";

  for (let i = 0; i < 14; i += 1) {
    const bx = netX + rnd() * Math.max(1, safeW - netX);
    const by = netY + (rnd() - 0.5) * beamH * 1.2;

    ctx.beginPath();
    ctx.arc(bx, by, 1.5 + rnd() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Origin-Vignette.
   */
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = eased * 0.35;

  const originGrad = ctx.createRadialGradient(netX, netY, 0, netX, netY, beamH * 2.5);

  originGrad.addColorStop(0, "rgba(255,180,255,0.7)");
  originGrad.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = originGrad;
  ctx.beginPath();
  ctx.arc(netX, netY, beamH * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Fullscreen-Reality-FX zeichnen.
 */
function drawFullscreenRealityFx(ctx, w, h) {
  if (!ctx || !realityActive) return;

  const t = Math.max(0, realityTimer / REALITY_DUR);
  const eased = t * t * (3 - 2 * t);

  ctx.save();

  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.18 * eased;
  ctx.fillStyle = "#FFD6FF";
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < 9; i += 1) {
    const y = (h / 9) * i + Math.sin((1 - t) * 16 + i) * 18;

    ctx.globalAlpha = 0.08 * eased;
    ctx.strokeStyle = i % 2 ? "#FFD6FF" : "#FFFFFF";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + Math.sin(i + t * 10) * 28);
    ctx.stroke();
  }

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.22 * eased;
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}
