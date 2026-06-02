/**
 * dialog-fx.js - Dialog-/Reward-Celebration-Partikel
 * -----------------------------------------------------------------------------
 * Phase 7 Ambient-FX-Refactor. Die Funktionen bleiben klassische Browser-
 * Script-Bindings, damit die bestehende BudAmbientFX-Fassade ohne Build-Step
 * weiter funktioniert.
 */
"use strict";

/**
 * Celebration-Partikel erzeugen.
 */
function makeConfetti(x, y, type) {
  const color = pick(CONFETTI_C);

  if (type === "confetti") {
    return {
      type,
      x,
      y,
      vx: (rnd() - 0.5) * 240,
      vy: -(90 + rnd() * 220),
      gravity: 300 + rnd() * 130,
      cw: 5 + rnd() * 9,
      ch: 4 + rnd() * 6,
      rot: rnd() * Math.PI * 2,
      rotV: (rnd() - 0.5) * 12,
      life: 1,
      color
    };
  }

  if (type === "burst") {
    const a = rnd() * Math.PI * 2;
    const spd = 100 + rnd() * 240;

    return {
      type,
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      gravity: 160,
      size: 2.5 + rnd() * 5.5,
      rot: 0,
      rotV: 0,
      cw: 0,
      ch: 0,
      life: 1,
      color
    };
  }

  if (type === "drop") {
    return {
      type,
      x: x + (rnd() - 0.5) * 180,
      y: -16 - rnd() * 50,
      vx: (rnd() - 0.5) * 45,
      vy: 90 + rnd() * 200,
      gravity: 0,
      size: 3 + rnd() * 4.5,
      rot: 0,
      rotV: 0,
      cw: 0,
      ch: 0,
      life: 1,
      color
    };
  }

  return null;
}

function drawCelebration(ctx) {
  if (!ctx || !celebrateParticles.length) return;

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let i = 0; i < celebrateParticles.length; i += 1) {
    const c = celebrateParticles[i];

    ctx.globalAlpha = Math.max(0, c.life) * 0.9;
    ctx.fillStyle = c.color;

    if (c.type === "confetti") {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillRect(-c.cw / 2, -c.ch / 2, c.cw, c.ch);
      ctx.restore();
    } else {
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 4;

      ctx.beginPath();
      ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
    }
  }

  ctx.restore();
}

/**
 * Celebration auslösen.
 */
function triggerCelebration(x, y, type = "burst", count = null) {
  if (celebrateParticles.length >= MAX_CELEBRATE) {
    celebrateParticles.splice(0, Math.floor(MAX_CELEBRATE * 0.35));
  }

  const defaults = {
    burst: 30,
    confetti: 48,
    drop: 18
  };

  const n = count || defaults[type] || 24;

  for (let i = 0; i < n; i += 1) {
    const p = makeConfetti(x, y, type);

    if (p) {
      celebrateParticles.push(p);
    }
  }
}

/**
 * ---------------------------------------------------------------------------
 * LIGHTNING / TESLA
 * ---------------------------------------------------------------------------
 */

/**
 * Zickzack-Blitz zeichnen.
 */
