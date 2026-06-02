// render/render-pipeline.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-pipeline.js");

Renderer.prototype.render = function render(app, now) {
    this._app = app;

    if (typeof this._hideHudOverlay === "function") {
      const hudOverlayActive = app?.scene === Scenes.GAME && app?.gameplayStarted === true && app?.run?.active && !app?.run?.gameOver && !app?.run?.paused;
      if (!hudOverlayActive) this._hideHudOverlay();
    }

    const ctx = this.ctx;
    const time = now ?? performance.now();
    // 1.9.8 hotfix-r27: begin a new dirty-frame. Active gameplay scenes mark
    // the full viewport (everything moves). Static UI scenes can call
    // window.BCBSDCDirtyTracker.mark(x,y,w,h) for partial updates and skip
    // full clears when the dirty list is empty.
    if (window.BCBSDCDirtyTracker) {
      window.BCBSDCDirtyTracker.beginFrame(String(app?.scene || "unknown"));
      const isActiveGameplay = app?.scene === Scenes.GAME && app?.gameplayStarted === true && app?.run?.active && !app?.run?.paused;
      if (isActiveGameplay) window.BCBSDCDirtyTracker.markFullViewport();
    }
    window.BCBSDCRenderProfiler?.beginFrame?.(app, ctx);
    this.backend?.beginFrame?.(app, this);
    window.BCBSDCInputCore?.syncAccountDomInputs?.(app, this);
    window.BCBSDCInputCore?.syncSocialSearchDomInput?.(app, this);
    window.BCBSDCMobileDialogCheck?.validateOnScreen?.(app, this.layoutWidth || this.canvas.clientWidth || window.innerWidth, this.layoutHeight || this.canvas.clientHeight || window.innerHeight);

    /**
     * Globaler State-Reset pro Render.
     *
     * 1.3.93: Der Reset laeuft zuerst in physischen Pixeln, stellt danach aber
     * den DPR-Transform wieder her. Damit bleiben Renderer, HUD, UI-Hitboxes
     * und Safe-Area-Layout in denselben logischen CSS-Pixeln.
     */
    const frameSize = typeof this.resetMainCanvasState === "function"
      ? this.resetMainCanvasState({ clear: false })
      : null;
    const frameW = Math.max(1, Number(frameSize?.width || this.layoutWidth || this.canvas.clientWidth || window.innerWidth || this.canvas.width));
    const frameH = Math.max(1, Number(frameSize?.height || this.layoutHeight || this.canvas.clientHeight || window.innerHeight || this.canvas.height));

      /**
     * Profil-Dialog ist ein Sonderpfad.
     *
     * Patch:
     * - rendert nicht mehr per return aus der gesamten render()-Methode heraus.
     * - dadurch kann Debug-Overlay trotzdem am Ende gezeichnet werden.
     */
    const isProfileScene =
      app.scene === Scenes.PROFILE_SELECT ||
      app.scene === Scenes.PROFILE_CREATE ||
      app.scene === Scenes.PROFILE_CONFIRM ||
      app.scene === Scenes.PROFILE_BIND ||
      app.scene === Scenes.PROFILE_BIND_CODE ||
      app.scene === Scenes.PROFILE_LOGIN ||
      app.scene === Scenes.PROFILE_STATS ||
      app.scene === Scenes.PROFILE_MESSAGES;

    if (window.BudGfx && isProfileScene) {
      ctx.clearRect(0, 0, frameW, frameH);

      /**
       * Profile- und Save-Slot-Screens laufen als Dialog-Layer über dem
       * aktuellen Menükontext. Dadurch nutzen Choose/Create/Confirm denselben
       * Hintergrund wie PLAY bzw. DAILY EVENTS und wirken nicht mehr wie ein
       * harter Sonder-Screen mit schwarzer Fläche.
       */
      this.drawMenuBackground(this.pickSubmenuBackground(app), app);

      if (window.BudAmbientFX && app.settings?.video?.menuFx !== 0 && !app.device?.isMobile) {
        BudAmbientFX.drawMenuIdleFx(
          ctx,
          app.state,
          time,
          frameW,
          frameH
        );
      }

      if (app.scene === Scenes.PROFILE_STATS && typeof BudGfx.drawPlayerStatsPage === "function") {
        BudGfx.drawPlayerStatsPage(ctx, app);
      } else if (app.scene === Scenes.PROFILE_MESSAGES && typeof BudGfx.drawSocialMessagesPage === "function") {
        BudGfx.drawSocialMessagesPage(ctx, app);
      } else {
        BudGfx.drawProfileDialog(ctx, app);
      }

      this._drawMenuFallFx(app);
    } else {
      /**
       * Screen-Dispatch.
       */
      switch (app.scene) {
        case Scenes.INTRO:
          this.renderIntro(app);
          break;

        case Scenes.ERROR:
          this.renderError(app);
          break;

        case Scenes.GAME:
          this.renderGame(app, time);
          break;

        case Scenes.GAME_OVER:
          this.renderGameOver(app);
          break;

        case Scenes.DAILY:
          if (window.BudDaily?.render) {
            window.BudDaily.render(app, ctx, time);
          }
          break;

        case Scenes.CAMPAIGN_SELECT:
          if (app.campaignScreen === "chapter") {
            this.renderCampaignChapter(app);
          } else {
            this.renderCampaignSelect(app);
          }
          break;

        case Scenes.SUBMENU:
          this.renderSubmenu(app);
          break;

        default:
          this.renderTitle(app);
          break;
      }
    }

    if (typeof this.resetMainCanvasState === "function") {
      this.resetMainCanvasState({ clear: false });
    }

    // 1.9.8:9: draw live highscore sweep over the current menu frame.
    window.BCBSDCAttractMode?.renderCanvasOverlay?.(app, this, ctx, time);

    if (app.runtimeStatus?.notice && (!app.runtimeStatus.noticeUntil || app.runtimeStatus.noticeUntil > Date.now())) {
      ctx.save();
      const msg = String(app.runtimeStatus.notice).slice(0, 120);
      const w = Math.min(frameW - 32, Math.max(320, msg.length * 8.5));
      const h = 42;
      const x = frameW * 0.5 - w * 0.5;
      const y = Math.max(18, frameH * 0.08);
      ctx.fillStyle = "rgba(18,20,28,0.90)";
      Utils.roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,216,138,0.82)";
      ctx.lineWidth = 1.5;
      Utils.roundRect(ctx, x, y, w, h, 14);
      ctx.stroke();
      ctx.fillStyle = "#ffd88a";
      ctx.font = "800 14px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(msg, x + w * 0.5, y + h * 0.5);
      ctx.restore();
    }

    if (typeof this.resetMainCanvasState === "function") {
      this.resetMainCanvasState({ clear: false });
    }

    /**
     * Debug-Overlay immer zuletzt.
     *
     * Wichtig:
     * BudDebug.drawOverlay() bekommt app als 5. Parameter.
     * Dadurch kann die Command-Palette und der UI-Editor korrekt zeichnen.
     */
    if (window.BudDebug) {
      const debugEnabled =
        app.debugMode === true ||
        app.state?.debugMode === true ||
        window.BudDebug.enabled === true;

      if (debugEnabled) {
        const debugState = this._perf.debugState;

        Object.assign(debugState, app.state);

        debugState.items = app.combat?.drops || EMPTY_ARRAY;
        debugState.enemies = app.combat?.enemies || EMPTY_ARRAY;
        debugState.projectiles = app.combat?.projectiles || EMPTY_ARRAY;
        debugState.particles = app.fx?.particles || EMPTY_ARRAY;
        debugState.ripples = app.fx?.ripples || EMPTY_ARRAY;
        debugState.impacts = app.fx?.impacts || EMPTY_ARRAY;

        this._perf.debugMeta.currentScreen = app.scene;
        this._perf.debugMeta.logicalWidth = frameW;
        this._perf.debugMeta.logicalHeight = frameH;
        this._perf.debugMeta.dpr = frameSize?.dpr || this.dpr || 1;
        this._perf.debugMeta.build = window.BCBSDCBuildDiagnostics?.snapshot?.(app) || null;

        BudDebug.drawOverlay(
          ctx,
          debugState,
          this._perf.debugMeta,
          time,
          app
        );
      }
    }
    this.backend?.endFrame?.(app, this);
    window.BCBSDCRenderProfiler?.endFrame?.(app, ctx);
    // 1.9.8 hotfix-r27: dirty-frame end.
    window.BCBSDCDirtyTracker?.endFrame?.();
  };
})(window);
