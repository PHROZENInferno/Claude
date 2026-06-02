(() => {
  /**
   * ===========================================================================
   * GAMEPLAY FX HELPERS
   * ===========================================================================
   *
   * Diese API arbeitet auf einem übergebenen state-Objekt.
   * Für BCBSDC kann das app.fx oder ein kompatibles internes Objekt sein.
   *
   * Erwartete Arrays:
   * - state.particles
   * - state.ripples
   * - state.popups
   */

  /**
   * Benötigte FX-Arrays sicherstellen.
   */
  function ensureGameplayFxState(state) {
    if (!state) return false;

    state.particles ||= [];
    state.ripples ||= [];
    state.popups ||= [];

    return true;
  }

  /**
   * Partikelburst.
   */
  function burstParticles(state, platformBalance, x, y, color, n = 16, speed = 1) {
    if (!ensureGameplayFxState(state)) return;

    const particleMult = platformBalance?.fx?.particleMult || 1;
    const maxParticles = Math.max(120, Math.round(420 * particleMult));

    /**
     * Wenn Limit erreicht ist, bestehende Partikel leicht auffrischen,
     * statt immer weiter neue zu erzeugen.
     */
    if (state.particles.length > maxParticles) {
      for (let i = 0; i < 8; i += 1) {
        const p = state.particles[(Math.random() * state.particles.length) | 0];

        if (p) {
          p.life = Math.min(1, (p.life || 0) + 0.08);
        }
      }

      return;
    }

    const count = Math.max(4, Math.round(n * particleMult));

    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 260 * speed,
        vy: (Math.random() - 0.5) * 220 * speed,
        life: 0.35 + Math.random() * 0.5,
        size: 1.8 + Math.random() * 3,
        color,
        blend: Math.random() > 0.4 ? "screen" : "source-over"
      });
    }
  }

  /**
   * Impact-Ripple.
   */
  function spawnImpactRipple(state, x, y, color = "rgba(170,240,255,0.55)", strength = 1) {
    if (!ensureGameplayFxState(state)) return;

    /**
     * Nahe Impacts mergen.
     */
    for (let i = 0; i < state.ripples.length; i += 1) {
      const r = state.ripples[i];
      const dx = r.x - x;
      const dy = r.y - y;

      if (dx * dx + dy * dy < 20 * 20) {
        r.life = Math.min(1.1, r.life + 0.12);
        r.width = Math.min(6, r.width + 0.4);
        return;
      }
    }

    /**
     * Limit halten.
     */
    if (state.ripples.length > 90) {
      state.ripples.sort((a, b) => a.life - b.life);
      state.ripples.splice(0, state.ripples.length - 90);
    }

    state.ripples.push({
      x,
      y,
      r: 8,
      life: 0.42 + strength * 0.18,
      width: 2.5 + strength,
      color,
      shards: 6 + Math.floor(strength * 4)
    });
  }

  /**
   * Gegner/Target zerfallen lassen.
   */
  function disintegrateTarget(state, platformBalance, it, tint = "#6dff95") {
    if (!ensureGameplayFxState(state)) return;
    if (!it) return;

    const particleMult = platformBalance?.fx?.particleMult || 1;
    const pieces = Math.max(6, Math.floor((it.size || 18) * 0.7 * particleMult));

    for (let i = 0; i < pieces; i += 1) {
      state.particles.push({
        x: it.x + (Math.random() - 0.5) * (it.size || 18) * 0.25,
        y: it.y + (Math.random() - 0.5) * (it.size || 18) * 0.25,
        vx: (Math.random() - 0.5) * 360,
        vy: (Math.random() - 0.65) * 320,
        life: 0.25 + Math.random() * 0.35,
        size: 1.2 + Math.random() * 2.6,
        color: Math.random() > 0.35 ? tint : "#d9ffe3",
        blend: "screen"
      });
    }
  }

  /**
   * Popup-Text erzeugen.
   */
  function pushPopup(state, text, x, y, color) {
    if (!ensureGameplayFxState(state)) return;

    state.popups.push({
      text,
      x,
      y,
      color,
      life: 0.9
    });

    while (state.popups.length > 48) {
      state.popups.shift();
    }
  }

  /**
   * Ripples aktualisieren.
   */
  function updateRipples(state, dt) {
    if (!ensureGameplayFxState(state)) return;

    const next = [];

    for (let i = 0; i < state.ripples.length; i += 1) {
      const r = state.ripples[i];

      r.r += dt * 110;
      r.life -= dt * 1.55;
      r.width *= Math.max(0.92, 1 - dt * 0.85);

      if (r.life > 0) {
        next.push(r);
      }
    }

    state.ripples = next;
  }

  /**
   * Popups aktualisieren.
   */
  function updatePopups(state, dt) {
    if (!ensureGameplayFxState(state)) return;

    const next = [];

    for (let i = 0; i < state.popups.length; i += 1) {
      const p = state.popups[i];

      p.y -= 42 * dt;
      p.life -= dt * 1.1;

      if (p.life > 0) {
        next.push(p);
      }
    }

    state.popups = next;
  }

  /**
   * Komplette GameplayFX-State-Aktualisierung.
   */
  function updateGameplayFxState(state, dt) {
    if (!ensureGameplayFxState(state)) return;

    updateRipples(state, dt);
    updatePopups(state, dt);
  }

  /**
   * Ripples zeichnen.
   */
  function drawRipples(ctx, state) {
    if (!ctx || !state?.ripples?.length) return;

    ctx.save();
    ctx.globalCompositeOperation = "screen";

    for (let i = 0; i < state.ripples.length; i += 1) {
      const r = state.ripples[i];
      const alpha = Math.max(0, Math.min(1, r.life));

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width;

      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();

      /**
       * Radiale Splitter.
       */
      const shards = r.shards || 0;

      if (shards > 0) {
        for (let s = 0; s < shards; s += 1) {
          const a = (s / shards) * Math.PI * 2;
          const inner = r.r * 0.55;
          const outer = r.r * 0.95;

          ctx.globalAlpha = alpha * 0.45;
          ctx.beginPath();
          ctx.moveTo(r.x + Math.cos(a) * inner, r.y + Math.sin(a) * inner);
          ctx.lineTo(r.x + Math.cos(a) * outer, r.y + Math.sin(a) * outer);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  /**
   * Popups zeichnen.
   */
  function drawPopups(ctx, state) {
    if (!ctx || !state?.popups?.length) return;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 18px system-ui, Arial, sans-serif";

    for (let i = 0; i < state.popups.length; i += 1) {
      const p = state.popups[i];
      const alpha = Math.max(0, Math.min(1, p.life));

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color || "#ffffff";
      ctx.shadowColor = p.color || "#ffffff";
      ctx.shadowBlur = 8;

      ctx.fillText(p.text, p.x, p.y);
    }

    ctx.restore();
  }

  /**
   * Öffentliche Gameplay-FX API.
   */
  window.BudGameplayFX = Object.freeze({
    ensureGameplayFxState,

    burstParticles,
    spawnImpactRipple,
    disintegrateTarget,
    pushPopup,

    updateRipples,
    updatePopups,
    updateGameplayFxState,

    drawRipples,
    drawPopups
  });
})();
