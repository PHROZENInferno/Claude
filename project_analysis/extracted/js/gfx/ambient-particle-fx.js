/**
 * ambient-particle-fx.js - Ingame-Ambient-Partikel update/draw
 * -----------------------------------------------------------------------------
 * Phase 7 Ambient-FX-Refactor. Dieses Modul enthaelt nur die laufenden
 * Hintergrundpartikel im Gameplay; Reward-/Dialog-Celebrations liegen in
 * dialog-fx.js, Menu-Idle-Effekte in menu-fx.js.
 */
"use strict";

/**
 * Ambient-Partikel erzeugen.
 */
function makeAmbient(type, w, h) {
  switch (type) {
    case "spore":
      return {
        type,
        x: rnd() * w,
        y: h + rnd() * 50,
        vx: (rnd() - 0.5) * 22,
        vy: -(18 + rnd() * 32),
        size: 2.2 + rnd() * 3.8,
        life: 1,
        color: pick(SPORE_C),
        wobble: rnd() * Math.PI * 2,
        wobbleSpeed: 0.9 + rnd() * 1.4
      };

    case "dust":
      return {
        type,
        x: rnd() * w,
        y: rnd() * h,
        vx: (rnd() - 0.5) * 10,
        vy: (rnd() - 0.5) * 10,
        size: 0.9 + rnd() * 1.8,
        life: 1,
        color: pick(DUST_C),
        wobble: rnd() * Math.PI * 2,
        wobbleSpeed: 0.5 + rnd() * 0.9
      };

    case "spark":
      return {
        type,
        x: rnd() * w,
        y: h * 0.25 + rnd() * h * 0.55,
        vx: (rnd() - 0.5) * 100,
        vy: -(45 + rnd() * 90),
        size: 1.4 + rnd() * 2.4,
        life: 1,
        color: pick(SPARK_C),
        wobble: 0,
        wobbleSpeed: 0
      };

    case "nanite":
      return {
        type,
        x: rnd() * w,
        y: rnd() * h,
        vx: (rnd() - 0.5) * 40,
        vy: (rnd() - 0.5) * 40,
        size: 1.1 + rnd() * 2.0,
        life: 1,
        color: pick(NANITE_C),
        pulse: rnd() * Math.PI * 2,
        pulseSpeed: 2.5 + rnd() * 4
      };

    case "fog":
      return {
        type,
        x: -140 + rnd() * (w + 280),
        y: rnd() * h,
        vx: 9 + rnd() * 20,
        vy: (rnd() - 0.5) * 5,
        size: 70 + rnd() * 100,
        life: 1,
        color: `rgba(90,180,255,${(0.04 + rnd() * 0.04).toFixed(3)})`,
        wobble: 0,
        wobbleSpeed: 0
      };

    default:
      return null;
  }
}

/**
 * ---------------------------------------------------------------------------
 * updateAmbient()
 * ---------------------------------------------------------------------------
 * Aktualisiert Ingame-Ambient-Partikel und Celebration-Partikel.
 */
function updateAmbient(state, dt, now, w, h, isMobile) {
  const safeW = Math.max(1, Number(w) || 1);
  const safeH = Math.max(1, Number(h) || 1);
  const cap = isMobile ? Math.floor(MAX_AMBIENT * 0.5) : MAX_AMBIENT;

  /**
   * Partikelmenge langsam auffüllen.
   */
  if (ambientParticles.length < cap) {
    const r = rnd();
    const lvl = state?.weaponLevel || 0;

    if (r < 0.30) {
      ambientParticles.push(makeAmbient("spore", safeW, safeH));
    } else if (r < 0.52) {
      ambientParticles.push(makeAmbient("dust", safeW, safeH));
    } else if (r < 0.62 && lvl > 0) {
      ambientParticles.push(makeAmbient("spark", safeW, safeH));
    } else if (r < 0.78 && lvl >= 10) {
      ambientParticles.push(makeAmbient("nanite", safeW, safeH));
    } else if (r < 0.88) {
      ambientParticles.push(makeAmbient("fog", safeW, safeH));
    }
  }

  const decay = {
    spore: 0.20,
    dust: 0.16,
    spark: 0.55,
    nanite: 0.22,
    fog: 0.10
  };

  /**
   * Ambient-Partikel bewegen und entfernen.
   */
  for (let i = ambientParticles.length - 1; i >= 0; i -= 1) {
    const p = ambientParticles[i];

    if (!p) {
      ambientParticles.splice(i, 1);
      continue;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt * (decay[p.type] || 0.2);

    if (p.wobble !== undefined) {
      p.wobble += (p.wobbleSpeed || 1) * dt;
    }

    if (p.pulse !== undefined) {
      p.pulse += (p.pulseSpeed || 2) * dt;
    }

    if (p.type === "spore") {
      p.x += Math.sin(p.wobble) * 14 * dt;
    }

    if (p.type === "dust") {
      p.vx += Math.sin(p.wobble) * 2.5 * dt;
      p.vy += Math.cos(p.wobble) * 1.2 * dt;
    }

    if (p.type === "spark") {
      p.vy += 200 * dt;
    }

    if (
      p.life <= 0 ||
      p.x < -200 ||
      p.x > safeW + 200 ||
      p.y < -200 ||
      p.y > safeH + 200
    ) {
      ambientParticles.splice(i, 1);
    }
  }

  /**
   * Celebration-Partikel bewegen.
   */
  for (let i = celebrateParticles.length - 1; i >= 0; i -= 1) {
    const c = celebrateParticles[i];

    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += c.gravity * dt;
    c.vx *= Math.max(0, 1 - dt * 1.6);
    c.life -= dt * 0.65;

    if (c.rotV) {
      c.rot += c.rotV * dt;
    }

    if (c.life <= 0 || c.y > safeH + 80) {
      celebrateParticles.splice(i, 1);
    }
  }
}

/**
 * ---------------------------------------------------------------------------
 * drawAmbient()
 * ---------------------------------------------------------------------------
 * Zeichnet Ingame-Ambient-Partikel.
 */
function drawAmbient(ctx, state, now, w, h) {
  if (!ctx || !ambientParticles.length) return;

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let i = 0; i < ambientParticles.length; i += 1) {
    const p = ambientParticles[i];
    const baseAlpha = Math.min(1, p.life);

    if (p.type === "fog") {
      ctx.globalAlpha = baseAlpha * 0.14;

      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);

      g.addColorStop(0, p.color);
      g.addColorStop(1, "rgba(0,0,0,0)");

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    if (p.type === "nanite") {
      const pf = 0.55 + Math.sin(p.pulse) * 0.45;

      ctx.globalAlpha = baseAlpha * pf * 0.75;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 5;
      ctx.fillStyle = p.color;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * pf, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      continue;
    }

    if (p.type === "spark") {
      ctx.globalAlpha = baseAlpha * 0.85;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 0.7;

      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
      ctx.stroke();
      continue;
    }

    /**
     * Spore / Dust.
     */
    ctx.globalAlpha = baseAlpha * (p.type === "spore" ? 0.55 : 0.38);
    ctx.fillStyle = p.color;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Celebration zeichnen.
 */
