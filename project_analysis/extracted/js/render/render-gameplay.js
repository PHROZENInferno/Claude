// render/render-gameplay.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-gameplay.js");

Renderer.prototype.renderGame = function renderGame(app, now) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const frame = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: canvas.width, height: canvas.height, dpr: 1 };
    const canvasW = Math.max(1, Number(frame.width || canvas.width));
    const canvasH = Math.max(1, Number(frame.height || canvas.height));
    const dpr = Math.max(0.5, Math.min(4, Number(frame.dpr || this.dpr || 1)));
    const runPaused = !!app?.run?.paused;

    // 1.3.93: Pause overlays render over a frozen world snapshot. This keeps
    // desktop pause/settings menus stable and prevents dynamic HUD/gameplay
    // layers from flickering while the simulation is intentionally stopped.
    if (!runPaused && typeof this.invalidatePauseSnapshot === "function") {
      this.invalidatePauseSnapshot();
    } else if (runPaused && typeof this.drawPauseSnapshot === "function" && this.drawPauseSnapshot(app, canvasW, canvasH, dpr)) {
      this.drawPauseOverlay(app);
      return;
    }

    /**
     * Referenzen lokal cachen.
     * Spart tiefe Global-Lookups in Hotpaths.
     */
    const ambientFx = window.BudAmbientFX;
    const perfMode = window.BCBSDCPerformanceMode?.runtime?.(app) || null;
    const liteRender = !!perfMode?.enabled || app?.vfxBudget?.lowPowerMode === true;
    const allowInGameAmbientFx = app.fx?.allowInGameAmbientFx === true && !liteRender;
    const budGfx = window.BudGfx;

    this.ensureStaticBuffers(app);

    /**
     * Grundclear via Fill.
     * Das ist hier ausreichend und günstiger/gezielter als zusätzliche globale
     * clearRect()-Aufrufe an mehreren Stellen.
     */
    ctx.fillStyle = "#040a12";
    ctx.fillRect(0, 0, canvasW, canvasH);

    const playRect = this.computeOverlayRect(app);
    this.lastOverlayRect = playRect;

    const fxScale = (Number(window.CONFIG?.SCALE?.FX ?? 1) || 1) * (Number(app.settings?.video?.effects ?? 1) || 1);
    const shake = (app.fx?.screenShake || 0) * fxScale;
    const chroma = (app.fx?.chroma || 0) * fxScale;
    const blur = (app.fx?.blur || 0) * fxScale;
    const cineZoom = Number.isFinite(app.fx?.cinematicCamZoom) ? app.fx.cinematicCamZoom : 1;
    const cineOverlay = Number.isFinite(app.fx?.cinematicOverlay) ? app.fx.cinematicOverlay : 0;

    /**
     * Nur wenn überhaupt World-FX aktiv sind, wird save()/restore() gebraucht.
     */
    const hasWorldFx = shake > 0.01 || blur > 0.01 || Math.abs(cineZoom - 1) > 0.001;

    if (hasWorldFx) {
      ctx.save();

      if (Math.abs(cineZoom - 1) > 0.001) {
        ctx.translate(canvasW * 0.5, canvasH * 0.5);
        ctx.scale(cineZoom, cineZoom);
        ctx.translate(-canvasW * 0.5, -canvasH * 0.5);
      }

      if (shake > 0.01) {
        /**
         * Screen Shake.
         * Wird absichtlich nur im World-Layer angewandt, nicht auf HUD/Overlay.
         */
        const sx = (Math.random() - 0.5) * shake;
        const sy = (Math.random() - 0.5) * shake;
        const zoom = 1 + Math.min(0.035, shake * 0.0025);

        ctx.translate(canvasW * 0.5, canvasH * 0.5);
        ctx.scale(zoom, zoom);
        ctx.translate(-canvasW * 0.5 + sx, -canvasH * 0.5 + sy);
      }

      if (blur > 0.01) {
        ctx.filter = `blur(${Math.min(8, blur)}px)`;
      }
    }

    /**
     * Welt-Hintergrund.
     */
    this.drawBackgroundLayer(app, playRect);

    /**
     * Ambient unter Gameplay.
     */
    if (ambientFx && allowInGameAmbientFx) {
      ambientFx.drawAmbient(ctx, app.combat, now, canvasW, canvasH);
    }

    /**
     * Eigentliche Gameplay-Grafik.
     * Nur rendern, wenn die Runde wirklich gestartet wurde.
     */
    if (budGfx && app.scene === Scenes.GAME && app.gameplayStarted) {
      /**
       * 1. Untere Welt-FX:
       * Nur Bodeneffekte, Schatten, Nebel, Energieflächen.
       */
      if (typeof budGfx.drawFxUnder === "function") {
        budGfx.drawFxUnder(ctx, app);
      }

      let pixiGameplayRendered = false;
      try {
        pixiGameplayRendered = window.BCBSDCPixiVfxLayer?.renderGameplay?.(app, this) === true;
      } catch (err) {
        pixiGameplayRendered = false;
        try {
          window.BCBSDCPixiVfxLayer?.clearGameplay?.();
          if (window.BCBSDCPixiVfxLayer?.state) {
            window.BCBSDCPixiVfxLayer.state.failed = true;
            window.BCBSDCPixiVfxLayer.state.reason = `renderGameplay failed: ${err?.message || err}`;
          }
        } catch (_) {}
        if (window.BudDebug?.log) window.BudDebug.log("pixi-gameplay-fallback", err?.message || String(err));
      }

      /**
       * 2. Spielobjekte.
       * Pixi/WebGL rendert Gameplay-Sprites in den aktiven World-Canvas-Layer,
       * damit Shake/Zoom/Blur, World-FX-Reihenfolge und UI/HUD-Trennung stimmen.
       * Canvas2D zeichnet diese Hotpaths nur noch als Fallback, falls Pixi nicht
       * bereit oder deaktiviert ist.
       */
      if (!pixiGameplayRendered && typeof budGfx.drawDrops === "function") {
        budGfx.drawDrops(ctx, app);
      }

      if (!pixiGameplayRendered && typeof budGfx.drawEnemies === "function") {
        budGfx.drawEnemies(ctx, app);
      }

      if (!pixiGameplayRendered && typeof budGfx.drawProjectiles === "function") {
        budGfx.drawProjectiles(ctx, app);
      }

      /**
       * 3. Player-Layer.
       * Pod, Drohnen und Waffen muessen im selben Pixi-World-Space wie Drops,
       * Gegner und Projektile bleiben. Sonst driften sichtbare Trefferzonen
       * bei DPR/Mobile-Shake/Zoom auseinander. Canvas2D zeichnet diesen Layer
       * nur noch als kompletten Fallback, wenn Pixi-Gameplay nicht gerendert
       * werden konnte.
       */
      if (!pixiGameplayRendered && typeof budGfx.drawPlayerPod === "function") {
        budGfx.drawPlayerPod(ctx, app);
      }

      if (!pixiGameplayRendered && typeof budGfx.drawDrones === "function") {
        budGfx.drawDrones(ctx, app);
      }

      if (!pixiGameplayRendered && typeof budGfx.drawWeapons === "function") {
        budGfx.drawWeapons(ctx, app);
      }

      /**
       * 4. Obere Gameplay-FX:
       * Treffer, Collect-Bloom, Medkit-Aufblitzen, Impact-Ringe,
       * Laser-Spuren, kleine Explosionen.
       */
      if (typeof budGfx.drawFxOver === "function") {
        budGfx.drawFxOver(ctx, app);
      }

      /**
       * 5. Sehr dominante Spezial-FX:
       * UV-Laser / TimeSlow / Screen-Energy nach allen Objekten,
       * aber noch vor Overlay und HUD.
       */
      if (typeof budGfx.drawTimeSlowUvLaserEffect === "function") {
        budGfx.drawTimeSlowUvLaserEffect(ctx, app, canvas);
      }
    }

    /**
     * World-FX sauber beenden.
     */
    if (hasWorldFx) {
      ctx.filter = "none";
      ctx.restore();
    }

    /**
     * Chroma / Glitch.
     *
     * Hinweis:
     * Chroma nutzt einen Snapshot-Buffer. Direkte Self-Blits des Hauptcanvas
     * bleiben aus, weil sie auf manchen Desktop-Browsern Feedback-Artefakte
     * nach Run-Restart und Mausbewegung erzeugt haben.
     */
    if (chroma > 0.01 && app?.vfxBudget?.fullscreenFx !== "off" && perfMode?.disableChroma !== true) {
      // 1.3.84: use a dedicated snapshot buffer instead of drawing the main
      // canvas onto itself. Self-blits can create desktop feedback/glitching,
      // especially after restarting a run and then moving the mouse.
      const physW = Math.max(1, Math.round(canvasW * dpr));
      const physH = Math.max(1, Math.round(canvasH * dpr));
      if (!this._chromaBuffer || this._chromaBuffer.width !== physW || this._chromaBuffer.height !== physH) {
        this._chromaBuffer = document.createElement("canvas");
        this._chromaBuffer.width = physW;
        this._chromaBuffer.height = physH;
        this._chromaCtx = this._chromaBuffer.getContext("2d", { alpha: true, desynchronized: true }) || this._chromaBuffer.getContext("2d");
      }
      const chromaCtx = this._chromaCtx;
      chromaCtx.setTransform(1, 0, 0, 1, 0, 0);
      chromaCtx.clearRect(0, 0, this._chromaBuffer.width, this._chromaBuffer.height);
      chromaCtx.drawImage(canvas, 0, 0);

      const shift = Math.max(1, Math.round(chroma * dpr));
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = Math.min(0.16, chroma * 0.05);
      ctx.drawImage(this._chromaBuffer, shift, 0);
      ctx.drawImage(this._chromaBuffer, -shift, 0);
      ctx.restore();
      if (typeof this.resetMainCanvasState === "function") this.resetMainCanvasState({ clear: false });
    }

    /**
     * Waffen-FX über der Welt.
     * Tesla-Arcs sind bewusst unabhängig von allowInGameAmbientFx, weil Level 12
     * keine Projektile rendert und sonst optisch unsichtbar feuern würde.
     */
    if (ambientFx && typeof ambientFx.drawTeslaArcs === "function" && (!liteRender || Number(app?.combat?.weaponLevel || 0) >= 12)) {
      ambientFx.drawTeslaArcs(ctx, 1 / 60);
    }

    /**
     * Ambient Overlays über der Welt.
     */
    if (ambientFx && allowInGameAmbientFx) {
      ambientFx.drawNaniteOrbit(ctx, app.net.x, app.net.y, app.combat, now);
      ambientFx.drawRealityBeam(ctx, app.net.x, app.net.y, canvasW, canvasH);

      if (typeof ambientFx.drawFullscreenRealityFx === "function") {
        ambientFx.drawFullscreenRealityFx(ctx, canvasW, canvasH);
      }

      ambientFx.drawCelebration(ctx);
    }

    /**
     * Spezial-Layer nach Ambient, aber noch vor Overlay/HUD.
     */
    //if (budGfx) {      budGfx.drawTimeSlowUvLaserEffect(ctx, app, canvas);    }

    if (cineOverlay > 0.001) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.32, cineOverlay);
      ctx.fillStyle = "#05020d";
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.restore();
    }

    if (runPaused) {
      if (typeof this.capturePauseSnapshot === "function") {
        this.capturePauseSnapshot(app, canvasW, canvasH, dpr);
      }
      this.drawPauseOverlay(app);
      return;
    }

    /**
     * Arcade-Tutorial-Fokus liegt ueber der Welt, aber vor HUD/Startoverlay.
     */
    if (globalThis.BCBSDCTutorialFocus?.drawOverlay?.(ctx, app, canvasW, canvasH)) {
      return;
    }

    /**
     * UI-/Overlay-Layer.
     */
    this.drawGameOverlay(app);
    // 1.9.8 hotfix-r28: try Pixi-HUD first (only active when Pixi backend
    // is selected AND PixiStageManager is ready). Falls back to Canvas2D
    // drawHud transparently otherwise.
    let pixiHandled = false;
    try {
      pixiHandled = !!(window.BCBSDCPixiHud?.renderHud?.(app, this.ctx));
    } catch (_) {
      pixiHandled = false;
    }
    if (!pixiHandled) {
      this.drawHud(app);
      if (typeof this.drawBossHealthHud === "function") this.drawBossHealthHud(app);
    }
    this.drawStartOverlay(app);
  };
})(window);
