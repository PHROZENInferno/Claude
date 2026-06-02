(() => {
  /**
   * ===========================================================================
   * BASIC FX HELPERS
   * ===========================================================================
   */

  /**
   * Canvas-only Platzhalter.
   *
   * Alte BuCA-Version hat DOM-Klassen auf HUD-Elemente gesetzt.
   * In BCBSDC gibt es kein DOM-HUD mehr.
   * Diese Funktion bleibt nur als kompatibler No-Op erhalten.
   */
  function triggerHudStatFx() {
    // Canvas-only: absichtlich leer.
  }

  /**
   * Weiche Ease-Funktion für Cinematics, Zooms und Slowmo.
   */
  function easeInOutQuad(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    return t < 0.5
      ? 2 * t * t
      : 1 - ((-2 * t + 2) ** 2) / 2;
  }

  /**
   * Deterministischer String-Hash.
   * Nützlich für Seed-basierte FX.
   */
  function xmur3(str) {
    let h = 1779033703 ^ String(str).length;

    for (let i = 0; i < String(str).length; i += 1) {
      h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }

    return () => {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);

      return (h ^= h >>> 16) >>> 0;
    };
  }

  /**
   * Deterministischer PRNG.
   */
  function mulberry32(seed) {
    let a = seed >>> 0;

    return () => {
      a = (a + 0x6D2B79F5) >>> 0;

      let t = a;

      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Zahlenwert begrenzen.
   */
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Cinematic sofort stoppen.
   * immediate=false laesst die sichtbaren Werte weich zuruecklaufen.
   */
  function stopCinematic(state, immediate = false) {
    if (!state) return;

    if (state._weaponCinematicCleanupDone && !state.cinematic && !immediate) return;

    state.cinematic = null;
    state._weaponCinematicCleanupDone = true;

    if (immediate) {
      state.timeScale = 1;
      state.camZoom = 1;
      state.cineOverlay = 0;
      state.cinematicTimeScale = 1;
      state.cinematicCamZoom = 1;
      state.cinematicOverlay = 0;
    }
  }

  /**
   * Cinematic starten.
   * Startwerte werden mitgenommen, damit neue Effekte nicht hart springen.
   */
  function startCinematic(state, platformBalance, label, options = {}) {
    if (!state) return;

    const now = performance.now();
    const incomingPriority = Number(options.priority) || 1;
    const activePriority = Number(state.cinematic?.priority) || 0;
	const bypassRateLimit =
      options.bypassRateLimit === true ||
      options.highPrioritySplashChain === true ||
      incomingPriority >= 6;

    if (!bypassRateLimit && !options.bypassDebounce && now - (state.lastCinematicAt || 0) < 1100 && incomingPriority <= activePriority) {
      return;
    }

    const cin = platformBalance?.cinematic || {
      durationMin: 680,
      durationMax: 1200,
      slowMin: 110,
      slowMax: 320,
      focusMin: 260,
      focusMax: 620,
      minScaleMin: 0.18,
      minScaleMax: 0.55,
      zoomInMin: 1.08,
      zoomInMax: 1.32,
      shakeCap: 8
    };

    const requestedDuration = Number(options.durationMs);
    const requestedSlow = Number(options.slowMs);
    const requestedFocus = Number(options.focusMs);

    const durationMs = Number.isFinite(requestedDuration)
      ? Math.max(cin.durationMin, requestedDuration)
      : clamp((cin.durationMin + cin.durationMax) * 0.62, cin.durationMin, cin.durationMax);
    const slowMs = Number.isFinite(requestedSlow)
      ? Math.max(cin.slowMin, requestedSlow)
      : clamp((cin.slowMin + cin.slowMax) * 0.58, cin.slowMin, cin.slowMax);
    const focusMs = Number.isFinite(requestedFocus)
      ? Math.max(cin.focusMin, requestedFocus)
      : clamp((cin.focusMin + cin.focusMax) * 0.64, cin.focusMin, cin.focusMax);
    const minScale = clamp(Number(options.minScale) || (cin.minScaleMin + cin.minScaleMax) * 0.5, cin.minScaleMin, cin.minScaleMax);
    const zoomIn = clamp(Number(options.zoomIn) || (cin.zoomInMin + cin.zoomInMax) * 0.5, cin.zoomInMin, cin.zoomInMax);
    const zoomOut = clamp(Number(options.zoomOut) || 0.95, 0.9, 1);
    const shakeCap = Math.max(0, Number(options.shakeCap ?? cin.shakeCap) || 0);

    if (!bypassRateLimit) state.lastCinematicAt = now;
    state._weaponCinematicCleanupDone = false;
    state.cinematic = {
      label,
      started: now,
      durationMs,
      slowMs,
      focusMs,
      minScale,
      zoomIn,
      zoomOut,
      shakeCap,
      priority: incomingPriority,
      freezeGameplay: options.freezeGameplay === true,
      startScale: Number.isFinite(state.timeScale) ? state.timeScale : 1,
      startZoom: Number.isFinite(state.camZoom) ? state.camZoom : 1,
      startOverlay: Number.isFinite(state.cineOverlay) ? state.cineOverlay : 0
    };
  }

  /**
   * Cinematic aktualisieren.
   * Kein harter Freeze: timeScale, camZoom und Overlay laufen weich auf Zielwerte.
   */
  function updateCinematic(state, platformBalance, now, rawDt) {
    if (!state) return;

    const dt = Math.max(0, Math.min(0.05, Number(rawDt) || 0));
    const follow = Math.min(1, dt * 14);
    const followFast = Math.min(1, dt * 18);

    if (!Number.isFinite(state.timeScale)) state.timeScale = 1;
    if (!Number.isFinite(state.camZoom)) state.camZoom = 1;
    if (!Number.isFinite(state.cineOverlay)) state.cineOverlay = 0;
    if (!Number.isFinite(state.shake)) state.shake = 0;

    let targetScale = 1;
    let targetZoom = 1;
    let targetOverlay = 0;
    state.cinematicFreezeGameplay = false;

    if (state.cinematic) {
      const c = state.cinematic;
      const t = Math.max(0, now - c.started);
      const endHold = c.slowMs + c.focusMs;
      const midScale = Math.min(0.82, c.minScale + 0.18);

      if (c.freezeGameplay && t <= endHold) {
        targetScale = 0;
        state.cinematicFreezeGameplay = true;
        const p = easeInOutQuad(Math.min(1, t / Math.max(1, c.slowMs)));
        targetZoom = c.startZoom + (c.zoomIn - c.startZoom) * p;
        targetOverlay = c.startOverlay + (0.30 - c.startOverlay) * p;
      } else if (t <= c.slowMs) {
        const p = easeInOutQuad(t / Math.max(1, c.slowMs));
        targetScale = c.startScale + (c.minScale - c.startScale) * p;
        targetZoom = c.startZoom + (c.zoomIn - c.startZoom) * p;
        targetOverlay = c.startOverlay + (0.22 - c.startOverlay) * p;
      } else if (t <= endHold) {
        const p = easeInOutQuad((t - c.slowMs) / Math.max(1, c.focusMs));
        targetScale = c.minScale + (midScale - c.minScale) * p;
        targetZoom = c.zoomIn + (c.zoomOut - c.zoomIn) * p * 0.35;
        targetOverlay = 0.22 + p * 0.10;
      } else if (t <= c.durationMs) {
        const p = easeInOutQuad((t - endHold) / Math.max(1, c.durationMs - endHold));
        targetScale = midScale + (1 - midScale) * p;
        targetZoom = c.zoomOut + (1 - c.zoomOut) * p;
        targetOverlay = (1 - p) * 0.18;

        if (p > 0.6 && c.shakeCap > 0 && state.shake < c.shakeCap) {
          state.shake = Math.max(state.shake || 0, c.shakeCap * (1 - p));
        }
      } else {
        state.cinematic = null;
      }
    }

    state.timeScale += (targetScale - state.timeScale) * followFast;
    state.camZoom += (targetZoom - state.camZoom) * follow;
    state.cineOverlay += (targetOverlay - state.cineOverlay) * follow;

    if (!state.cinematic && Math.abs(state.timeScale - 1) < 0.001) state.timeScale = 1;
    if (!state.cinematic && Math.abs(state.camZoom - 1) < 0.001) state.camZoom = 1;
    if (!state.cinematic && state.cineOverlay < 0.001) state.cineOverlay = 0;

    state.cinematicTimeScale = state.cinematicFreezeGameplay ? 0 : state.timeScale;
    state.cinematicCamZoom = state.camZoom;
    state.cinematicOverlay = state.cineOverlay;
  }



  function clamp01(v) {
    v = Number(v);
    if (!Number.isFinite(v)) return 0;
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function rgbaSafe(r, g, b, a) {
    return `rgba(${r|0}, ${g|0}, ${b|0}, ${clamp01(a)})`;
  }

  function getLayoutSizeFromContext(ctx) {
    const renderer = window.BCBSDC_RENDERER || null;
    const rect = ctx?.canvas?.getBoundingClientRect?.();
    return {
      w: Math.max(1, Number(renderer?.layoutWidth || rect?.width || window.innerWidth || ctx?.canvas?.width || 960)),
      h: Math.max(1, Number(renderer?.layoutHeight || rect?.height || window.innerHeight || ctx?.canvas?.height || 600))
    };
  }

  /**
   * Kurzer Hit-Freeze.
   */
  function triggerImpactHold(state, seconds = 0.014, shakeBoost = 0) {
    if (!state) return;

    state.hitFreeze = Math.max(
      state.hitFreeze || 0,
      Math.max(0, Number(seconds) || 0)
    );

    if (shakeBoost > 0) {
      state.shake = Math.max(state.shake || 0, shakeBoost);
    }
  }

  /**
   * Kompatibilitätswrapper zu BudGameplayFX.
   */
  function burst(state, gameplayFxApi, platformBalance, x, y, color, n = 16, speed = 1) {
    gameplayFxApi?.burstParticles?.(state, platformBalance, x, y, color, n, speed);
  }

  /**
   * Kompatibilitätswrapper zu BudGameplayFX.
   */
  function spawnImpactRipple(state, gameplayFxApi, x, y, color = "rgba(170,240,255,0.55)", strength = 1) {
    gameplayFxApi?.spawnImpactRipple?.(state, x, y, color, strength);
  }

  /**
   * Kompatibilitätswrapper zu BudGameplayFX.
   */
  function disintegrateTarget(state, gameplayFxApi, platformBalance, it, tint = "#6dff95") {
    gameplayFxApi?.disintegrateTarget?.(state, platformBalance, it, tint);
  }

  /**
   * Kompatibilitätswrapper zu BudGameplayFX.
   */
  function popup(state, gameplayFxApi, text, x, y, color) {
    gameplayFxApi?.pushPopup?.(state, text, x, y, color);
  }

  window.BudFX = Object.freeze({
    triggerHudStatFx,
    easeInOutQuad,
    xmur3,
    mulberry32,
    clamp,
    clamp01,
    rgbaSafe,
    getLayoutSizeFromContext,
    stopCinematic,
    startCinematic,
    updateCinematic,
    triggerImpactHold,
    burst,
    spawnImpactRipple,
    disintegrateTarget,
    popup
  });
})();
