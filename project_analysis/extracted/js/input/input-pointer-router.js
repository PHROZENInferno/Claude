/**
 * input/input-pointer-router.js
 * -----------------------------------------------------------------------------
 * Phase 6 Router-Split: finales Pointer-Up-Dispatching über alle Szenen. Dieses Modul registriert szenenspezifische
 * Input-Funktionen am gemeinsamen BCBSDCInputCore. Dadurch bleibt die
 * öffentliche API stabil, während große Pointer-/Menü-/Profil-Flows in
 * fachliche Dateien getrennt sind.
 */
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before input-pointer-router.js");

  core.define("onPointerUp", async function onPointerUp(event) {
      const { x, y } = core.getCanvasPos(event);

      core.clearStaleCampaignLoadoutDialogGate(core.app);
      core.updateHover(x, y);

   if (core.app.campaignView?.drag?.active) {
        const moved = Boolean(core.app.campaignView.drag.moved);
        core.app.campaignView.drag = null;
        if (moved) {
          core.clearPointerClickState();
          return;
        }
      }


      /**
       * Debug Drag/Resize sauber beenden.
       *
       * Wichtig:
       * Nur einmal handlePointerUp() aufrufen.
       * Deine alte Version hat es doppelt aufgerufen.
       */
      if (core.app.state?.debugMode && window.BudDebug?.handlePointerUp?.(core.app)) {
        return;
      }

      if (core.isDebugEditClickLocked()) {
        core.clearPointerClickState();
        return;
      }

      if (core.app.infoScrollDrag?.active) {
        const moved = Boolean(core.app.infoScrollDrag.moved);
        core.app.infoScrollDrag = null;
        if (moved) {
          core.clearPointerClickState();
          core.app.touch.active = false;
          core.commitHoverId("");
          return;
        }
      }

      const popupDialogActive = core.isPopupDialogScene();
      const activeDialogId = String(core.app?.ui?.activeDialogId || "");
      const activeDialog = activeDialogId ? core.app.ui?.dialogs?.[activeDialogId] : null;
      const pointerDownIdBeforeClear = String(core.app.pointer.downId || "");
      const pointerHoverIdBeforeClear = String(core.app.pointer.hoverId || "");
      const clickedId =
        pointerDownIdBeforeClear && pointerDownIdBeforeClear === pointerHoverIdBeforeClear
          ? pointerDownIdBeforeClear
          : "";
      const languageButton = core.app.ui?.languageButton;
      const languageButtonHitOnUp = (core.app.scene === Scenes.TITLE || core.app.scene === Scenes.SUBMENU)
        && !!languageButton
        && languageButton.visible !== false
        && core.hitRect(languageButton, x, y);

      if (popupDialogActive && (clickedId.startsWith("title:") || clickedId.startsWith("sub:") || clickedId.startsWith("info:"))) {
        core.app.pointer.downId = "";
        core.app.touch.active = false;
        return;
      }

      core.app.pointer.downId = "";
      core.app.touch.active = false;

      if (activeDialog?.outsideClickCloses && activeDialog.rect && !core.hitRect(activeDialog.rect, x, y)) {
        if (core.closeActiveDialog(core.app)) return;
      }

      if (!popupDialogActive && languageButtonHitOnUp && (clickedId === "language:cycle" || pointerDownIdBeforeClear === "language:cycle" || pointerHoverIdBeforeClear === "language:cycle")) {
        core.playClickForConfirmedUiAction("language:cycle");
        window.BCBSDCLanguage?.cycleLanguage?.({ source: "round-button", relayout: false, reloadIntro: true });
        window.BCBSDCLanguage?.refreshRuntimeLabels?.();
        core.relayoutUI?.();
        core.commitHoverId?.("language:cycle");
        return;
      }

      if (core.app.settingsDrag) {
        core.applySliderFromPointer(core.app.settingsDrag, x);
        core.app.settingsDrag = null;
        return;
      }

      if (core.isSettingsScreen()) {
        if (clickedId === "settings:close" && core.hitRect(core.app.ui?.settingsClose, x, y)) {
          core.playUiClickSfx();
          const closeBtn = core.getDialogFxButton(core.app.ui.settingsClose, "settings:close", "X");
          core.triggerMenuClickFx(closeBtn, [closeBtn], { baseDelay: 0, stepDelay: 0 });
          if (core.app.scene === Scenes.GAME && core.app.run?.paused) {
            core.app.state ||= {};
            core.app.state.pauseSettingsOpen = false;
            core.app.menu ||= {};
            core.app.menu.selectedMain = "";
            core.app.menu.selectedSub = "";
            return;
          }
          core.goTitle();
          return;
        }

        core.refreshConnectedGamepads();
        const control = core.findSettingControl(x, y);

        if (control) {
          core.playUiClickSfx();

          if (control.type === "slider") {
            core.applySliderFromPointer(control, x);
            return;
          }

          if (control.action === "toggleMenuFx") {
            if (core.app.device?.isMobile || core.app.isMobile) {
              core.app.settings.video.menuFx = 0;
              window.BCBSDCSettings?.save?.();
              return;
            }
            core.app.settings.video.menuFx = core.app.settings.video.menuFx ? 0 : 1;
            window.BCBSDCSettings?.save?.();
            return;
          }

          if (control.action === "cycleFxQuality") {
            window.BCBSDCFxQuality?.cycle?.(core.app);
            core.app.core.renderer?.resize?.(core.app);
            core.app.core.renderer?.invalidateStaticBuffers?.(core.app);
            window.BCBSDCSettings?.save?.();
            return;
          }

          if (control.action === "runGraphicsBenchmark") {
            core.app.ui ||= {};
            core.app.ui.benchmarkMessage = "BENCHMARK STARTET...";
            window.BCBSDCGraphicsBenchmark?.run?.(core.app, { durationMs: core.app.device?.isMobile ? 4600 : 6200 })
              .then((result) => {
                if (result?.recommendedMode && window.BCBSDCQualityProfile?.setMode) {
                  // Nur Empfehlung anzeigen; kein automatischer Wechsel, damit der Nutzer Kontrolle behaelt.
                  core.app.ui.benchmarkMessage = `BENCH ${result.score || result.avgFps} FPS -> ${String(result.recommendedMode).toUpperCase()}`;
                }
              })
              .catch(() => { core.app.ui.benchmarkMessage = "BENCHMARK FEHLER"; });
            return;
          }

          if (control.action === "openGamepadSelect") {
            core.app.menu.selectedMain = "gamepad_select";
            core.app.menu.selectedSub = "gamepad_select";
            core.relayoutUI();
            return;
          }

          if (control.action === "openControlsSettings") {
            core.app.menu.selectedMain = "controls";
            core.app.menu.selectedSub = "controls";
            core.relayoutUI();
            return;
          }

          if (control.action === "openAvSettings") {
            core.app.menu.selectedMain = "avsetup";
            core.app.menu.selectedSub = "avsetup";
            core.relayoutUI();
            return;
          }

          if (control.action === "openPlayerProfile") {
            core.openPlayerProfileEntry?.(core.app, core.renderer) || core.openProfileSelect(core.app, "profile");
            return;
          }

          if (control.action === "selectGamepad") {
            core.app.settings.controls.selectedGamepadIndex = Number(control.index);
            window.BCBSDCSettings?.save?.();
            return;
          }
        }
      }

      /**
       * -------------------------------------------------------------------------
       * DAILY MINIGAMES
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.DAILY) {
        const dailyId = window.BudDaily?.hit?.(core.app, x, y) || clickedId;
        if (dailyId) core.playUiClickSfx();
        window.BudDaily?.handleClick?.(core.app, dailyId);
        core.relayoutUI();
        return;
      }

      /**
       * -------------------------------------------------------------------------
       * PROFILE_SELECT
       * -------------------------------------------------------------------------
       * Diese Blöcke müssen vor if (!clickedId) return stehen,
       * weil Profilzeilen nicht zwingend hoverId/clickedId verwenden.
       */
      if (core.app.scene === Scenes.PROFILE_SELECT) {
        if (core.hitRect(core.app.ui.profileClose, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(core.app.ui.profileClose, "profile:close", "X"), [core.getDialogFxButton(core.app.ui.profileClose, "profile:close", "X")], { baseDelay: 0, stepDelay: 0 });
          core.closeProfileFlow(core.app, core.renderer);
          return;
        }

        if (core.hitRect(core.app.ui.profileBack, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(core.app.ui.profileBack, "profile:back", "BACK"), [core.getDialogFxButton(core.app.ui.profileBack, "profile:back", "BACK")], { baseDelay: 0, stepDelay: 0 });
          core.closeProfileFlow(core.app, core.renderer);
          return;
        }

        for (const row of core.app.ui.profileRows || []) {
          if (core.hitRect(row, x, y)) {
            core.playUiClickSfx();

            core.app.selectedProfile = row.profile;
            // 1.9.8:16: One-click player select. The previous router forced
            // PROFILE_SELECT row click -> PROFILE_CONFIRM -> SELECT/PLAY click,
            // which felt like the first click did not select the player.
            // Protected profiles still route to password login from
            // startWithSelectedProfile(), so auth is not bypassed.
            await core.startWithSelectedProfile(core.app, core.renderer);
            core.relayoutUI();
            return;
          }
        }

        const loginBtn = core.app.ui.profileLogin;
        if (core.hitRect(loginBtn, x, y)) {
          core.playUiClickSfx();
          core.resetAccountDialog("login");
          core.app.scene = Scenes.PROFILE_LOGIN;
          core.relayoutUI();
          core.activateAccountDomField?.("identifier", { focus: true });
          return;
        }

        const n = core.app.ui.profileNew;

        if (core.hitRect(n, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(n, "profile:new", "CREATE NEW PLAYER"), [core.getDialogFxButton(n, "profile:new", "CREATE NEW PLAYER")], { baseDelay: 0, stepDelay: 0 });

          core.app.profileInputName = "";
          core.app.profileCreateError = "";
          core.app.scene = Scenes.PROFILE_CREATE;
          core.relayoutUI();
          core.setProfileCreateInputFocus(true);
          return;
        }

        return;
      }

      /**
       * -------------------------------------------------------------------------
       * PROFILE_CREATE
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.PROFILE_CREATE) {
        const input = core.app.ui.profileCreateInput;
        const start = core.app.ui.profileCreateStart;
        const back = core.app.ui.profileBack;
        const close = core.app.ui.profileClose;

        if (core.hitRect(close, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(close, "profile:close", "X"), [core.getDialogFxButton(close, "profile:close", "X")], { baseDelay: 0, stepDelay: 0 });
          core.closeProfileFlow(core.app, core.renderer);
          return;
        }

        if (core.hitRect(back, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(back, "profile:back", "BACK"), [core.getDialogFxButton(back, "profile:back", "BACK")], { baseDelay: 0, stepDelay: 0 });

          if ((core.app.profiles || []).length > 0) {
            core.app.profileInputName = "";
            core.setProfileCreateInputFocus(false);
            core.app.scene = Scenes.PROFILE_SELECT;
            core.relayoutUI();
          } else {
            core.closeProfileFlow(core.app, core.renderer);
          }

          return;
        }

        if (core.hitRect(input, x, y)) {
          core.playUiClickSfx();

          core.setProfileCreateInputFocus(true);
          return;
        }

        if (core.hitRect(start, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(start, "profile:create", core.app.pendingGameMode && core.app.pendingGameMode !== "profile" ? "CREATE & PLAY" : "CREATE & SELECT"), [core.getDialogFxButton(start, "profile:create", core.app.pendingGameMode && core.app.pendingGameMode !== "profile" ? "CREATE & PLAY" : "CREATE & SELECT")], { baseDelay: 0, stepDelay: 0 });

          const created = PlayerProfile.createProfile(core.app.profileInputName || "Grower");

          if (created.ok) {
            core.app.profileCreateError = "";
            core.app.selectedProfile = created.profile;
            core.setProfileCreateInputFocus(false);
            core.app.scene = Scenes.PROFILE_CONFIRM;
            core.relayoutUI();
          } else {
            core.app.profileCreateError = created.error === "duplicate_name" ? "Name bereits vergeben!" : (created.error || "Profil konnte nicht erstellt werden.");
            core.relayoutUI();
            window.BCBSDCConsole.warn("[PROFILE]", core.app.profileCreateError);
          }

          return;
        }

        return;
      }

      /**
       * -------------------------------------------------------------------------
       * PROFILE_CONFIRM
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.PROFILE_CONFIRM) {
        const playBtn = core.app.ui.profileConfirmPlay;
        const backBtn = core.app.ui.profileConfirmBack;
        const closeBtn = core.app.ui.profileClose;

        if (core.hitRect(closeBtn, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(closeBtn, "profile:close", "X"), [core.getDialogFxButton(closeBtn, "profile:close", "X")], { baseDelay: 0, stepDelay: 0 });
          core.closeProfileFlow(core.app, core.renderer);
          return;
        }

        if (core.hitRect(core.app.ui.profileBind, x, y) && !core.app.selectedProfile?.linked) {
          core.playUiClickSfx();
          core.resetAccountDialog("bind");
          core.app.accountDialog.email = core.app.selectedProfile?.email || "";
          core.app.scene = Scenes.PROFILE_BIND;
          core.relayoutUI();
          core.activateAccountDomField?.("email", { focus: true });
          return;
        }

        if (core.hitRect(playBtn, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(playBtn, "profile:confirm:play", core.app.pendingGameMode && core.app.pendingGameMode !== "profile" ? "PLAY" : "SELECT"), [core.getDialogFxButton(playBtn, "profile:confirm:play", core.app.pendingGameMode && core.app.pendingGameMode !== "profile" ? "PLAY" : "SELECT")], { baseDelay: 0, stepDelay: 0 });

          await core.startWithSelectedProfile(core.app, core.renderer);
          return;
        }

        if (core.hitRect(backBtn, x, y)) {
          core.playUiClickSfx();
          core.triggerMenuClickFx(core.getDialogFxButton(backBtn, "profile:confirm:back", "BACK"), [core.getDialogFxButton(backBtn, "profile:confirm:back", "BACK")], { baseDelay: 0, stepDelay: 0 });

          core.app.scene = Scenes.PROFILE_SELECT;
          core.app.profiles = PlayerProfile.loadProfiles();
          core.relayoutUI();
          return;
        }

        return;
      }

      /**
       * -------------------------------------------------------------------------
       * PROFILE_BIND / PROFILE_BIND_CODE / PROFILE_LOGIN
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.PROFILE_BIND || core.app.scene === Scenes.PROFILE_BIND_CODE || core.app.scene === Scenes.PROFILE_LOGIN) {
        const ui = core.app.ui || {};

        if (core.hitRect(ui.profileClose, x, y)) {
          core.playUiClickSfx();
          core.closeProfileFlow(core.app, core.renderer);
          return;
        }

        if (core.hitRect(ui.profileAccountBack, x, y)) {
          core.playUiClickSfx();
          if (core.app.scene === Scenes.PROFILE_BIND_CODE) {
            core.app.scene = Scenes.PROFILE_BIND;
            core.app.accountInputActive = "password";
            core.relayoutUI();
            core.activateAccountDomField?.("password", { focus: true });
            return;
          } else if (core.app.scene === Scenes.PROFILE_LOGIN) {
            core.app.scene = Scenes.PROFILE_SELECT;
            core.app.profiles = PlayerProfile.loadProfiles();
          } else {
            core.app.scene = Scenes.PROFILE_CONFIRM;
          }
          core.relayoutUI();
          return;
        }

        if (core.app.scene === Scenes.PROFILE_BIND && core.hitRect(ui.profileAccountBindPlayerMode, x, y)) {
          core.playUiClickSfx();
          core.app.accountDialog = core.app.accountDialog || {};
          core.app.accountDialog.bindMethod = "player_password";
          core.app.accountInputActive = "password";
          core.relayoutUI();
          core.activateAccountDomField?.("password", { focus: true });
          return;
        }
        if (core.app.scene === Scenes.PROFILE_BIND && core.hitRect(ui.profileAccountBindEmailMode, x, y)) {
          core.playUiClickSfx();
          core.app.accountDialog = core.app.accountDialog || {};
          core.app.accountDialog.bindMethod = "email_password";
          core.app.accountInputActive = "email";
          core.relayoutUI();
          core.activateAccountDomField?.("email", { focus: true });
          return;
        }
        if (core.app.scene === Scenes.PROFILE_BIND && core.app.accountDialog?.bindMethod === "email_password" && core.hitRect(ui.profileAccountEmailInput, x, y)) {
          core.playUiClickSfx();
          core.activateAccountDomField?.("email", { focus: true });
          return;
        }
        if ((core.app.scene === Scenes.PROFILE_BIND || core.app.scene === Scenes.PROFILE_LOGIN) && core.hitRect(ui.profileAccountPasswordInput, x, y)) {
          core.playUiClickSfx();
          core.activateAccountDomField?.("password", { focus: true });
          return;
        }
        if (core.app.scene === Scenes.PROFILE_LOGIN && core.hitRect(ui.profileAccountIdentifierInput, x, y)) {
          core.playUiClickSfx();
          core.activateAccountDomField?.("identifier", { focus: true });
          return;
        }
        if (core.app.scene === Scenes.PROFILE_BIND_CODE && core.hitRect(ui.profileAccountCodeInput, x, y)) {
          core.playUiClickSfx();
          core.activateAccountDomField?.("code", { focus: true });
          return;
        }

        if (core.app.scene === Scenes.PROFILE_BIND_CODE && core.hitRect(ui.profileAccountResend, x, y)) {
          core.playUiClickSfx();
          await core.resendBindCode();
          return;
        }

        if (core.app.scene === Scenes.PROFILE_BIND && core.hitRect(ui.profileAccountCaptchaRefresh, x, y)) {
          core.playUiClickSfx();
          await core.loadAccountCaptcha?.();
          core.relayoutUI();
          return;
        }

        if (core.hitRect(ui.profileAccountOk, x, y)) {
          core.playUiClickSfx();
          if (core.app.accountDialog?.pending) return;
          if (core.app.scene === Scenes.PROFILE_BIND) await core.startBindNow();
          else if (core.app.scene === Scenes.PROFILE_BIND_CODE) await core.verifyBindCode();
          else if (core.app.scene === Scenes.PROFILE_LOGIN) await core.loginAccountNow(core.renderer);
          core.relayoutUI();
          return;
        }

        return;
      }

      /**
       * -------------------------------------------------------------------------
       * PROFILE_STATS
       * -------------------------------------------------------------------------
       * Back führt direkt zurück ins PLAY-Untermenü.
       */
      if (core.app.scene === Scenes.PROFILE_STATS) {
        const close = core.app.ui.profileStatsClose || null;
        const back = core.app.ui.profileStatsBack || UI.backButton;

        if (core.app.ui.profileBindStats && core.hitRect(core.app.ui.profileBindStats, x, y)) {
          const profile = core.app.profile || core.app.selectedProfile || null;
          if (profile?.playerId && profile.linked !== true) {
            core.playUiClickSfx();
            core.app.selectedProfile = profile;
            core.resetAccountDialog("bind");
            core.app.accountDialog.email = profile.email || "";
            core.app.scene = Scenes.PROFILE_BIND;
            core.relayoutUI();
            core.activateAccountDomField?.("email", { focus: true });
          }
          return;
        }

        if (core.app.ui.profileLogout && core.hitRect(core.app.ui.profileLogout, x, y)) {
          core.playUiClickSfx();
          if (core.app.accountDialog?.pending) return;
          await core.logoutActiveProfile(core.app);
          return;
        }

        if (core.app.ui.profileInbox && core.hitRect(core.app.ui.profileInbox, x, y)) {
          core.playUiClickSfx();
          await core.openSocialMessages("inbox");
          return;
        }
        if (core.app.ui.profileOutbox && core.hitRect(core.app.ui.profileOutbox, x, y)) {
          core.playUiClickSfx();
          await core.openSocialMessages("outbox");
          return;
        }
        if (core.app.ui.profileMessage && core.hitRect(core.app.ui.profileMessage, x, y)) {
          core.playUiClickSfx();
          await core.composeSocialMessage(core.app.publicProfileView?.playerId || "");
          return;
        }
        if (core.app.ui.profileFriend && core.hitRect(core.app.ui.profileFriend, x, y)) {
          core.playUiClickSfx();
          await core.requestSocialFriend(core.app.publicProfileView?.playerId || "");
          return;
        }

        if ((close && core.hitRect(close, x, y)) || core.hitRect(back, x, y)) {
          core.playUiClickSfx();
          if (core.app.publicProfileView?.publicView) {
            const returnScene = core.app.publicProfileReturnScene || "";
            core.app.publicProfileView = null;
            core.app.publicProfileLoading = false;
            core.app.publicProfileReturnScene = "";
            if (returnScene === Scenes.PROFILE_MESSAGES) {
              core.app.scene = Scenes.PROFILE_MESSAGES;
              core.relayoutUI();
            } else {
              core.openMenuScreen("scores");
            }
          } else {
            core.restoreProfileReturnContext?.(core.app, "play") || core.openSubmenu("play");
          }
          return;
        }

        return;
      }

      if (core.app.scene === Scenes.PROFILE_MESSAGES) {
        const ui = core.app.ui || {};
        if ((ui.socialClose && core.hitRect(ui.socialClose, x, y)) || (ui.socialBack && core.hitRect(ui.socialBack, x, y))) {
          core.playUiClickSfx();
          core.app.scene = core.app.publicProfileView?.publicView ? Scenes.PROFILE_STATS : Scenes.PROFILE_STATS;
          core.relayoutUI();
          return;
        }
        if (ui.socialInbox && core.hitRect(ui.socialInbox, x, y)) {
          core.playUiClickSfx();
          await core.openSocialMessages("inbox", core.app.socialView?.composePeerId || "");
          return;
        }
        if (ui.socialOutbox && core.hitRect(ui.socialOutbox, x, y)) {
          core.playUiClickSfx();
          await core.openSocialMessages("outbox", core.app.socialView?.composePeerId || "");
          return;
        }
        if (ui.socialFriends && core.hitRect(ui.socialFriends, x, y)) {
          core.playUiClickSfx();
          await core.openSocialMessages("friends", core.app.socialView?.composePeerId || "");
          return;
        }
        if (ui.socialSearch && core.hitRect(ui.socialSearch, x, y)) {
          core.playUiClickSfx();
          await core.searchSocialPlayers(core.app.socialView?.searchInput || core.app.socialView?.searchQuery || "");
          return;
        }
        if (ui.socialSearchInput && core.hitRect(ui.socialSearchInput, x, y)) {
          core.activateSocialSearchDomInput?.({ focus: true });
          return;
        }
        if (ui.socialSearchSubmit && core.hitRect(ui.socialSearchSubmit, x, y)) {
          core.playUiClickSfx();
          await core.submitSocialSearchFromInput?.();
          return;
        }
        if (ui.socialCompose && core.hitRect(ui.socialCompose, x, y)) {
          core.playUiClickSfx();
          await core.composeSocialMessage(core.app.socialView?.composePeerId || "");
          return;
        }
        const rows = Array.isArray(ui.socialRows) ? ui.socialRows : [];
        for (const row of rows) {
          if (!row || !core.hitRect(row, x, y)) continue;
          core.playUiClickSfx();
          if (row.player?.playerId) {
            await core.openPublicPlayerProfile(row.player.playerId, row.player, core.renderer);
            return;
          }
          if (row.friend?.kind === "incoming") {
            await core.respondSocialFriend(row.friend.peer?.playerId || "", "accept");
            return;
          }
          const peerId = row.message?.peer?.playerId || row.friend?.peer?.playerId || "";
          if (peerId) {
            core.app.socialView = { ...(core.app.socialView || {}), composePeerId: peerId };
            await core.composeSocialMessage(peerId);
          }
          return;
        }
        return;
      }

      /**
       * -------------------------------------------------------------------------
       * INTRO PWA INSTALL-HINWEIS / ANDROID INSTALL-PROMPT
       * -------------------------------------------------------------------------
       */
      const pwaInstallButton = core.app.ui?.pwaInstallButton;
      if (core.app.scene === Scenes.INTRO && core.app.readyToStart && pwaInstallButton?.visible && core.hitRect(pwaInstallButton, x, y)) {
        core.playUiClickSfx();
        const result = await window.BCBSDCPWAInstall?.promptInstall?.();
        core.app.runtimeStatus ||= {};
        core.app.runtimeStatus.pwaInstall = result || { ok: false, outcome: "unavailable" };
        core.commitHoverId?.("pwa:install");
        return;
      }

      /**
       * -------------------------------------------------------------------------
       * INTRO → TITLE
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.INTRO && core.app.readyToStart && UI.hitStartButton(x, y)) {
        if (core.app.introStartPending) return;

        /**
         * Click-SFX direkt beim bestätigten Intro-Start.
         */
        core.playUiClickSfx();
        core.triggerMenuClickFx(UI.startButton, [UI.startButton], { baseDelay: 0, stepDelay: 0 });

        core.app.introStartPending = true;

        const finishIntroToTitle = (reason = "start-click-sync") => {
          if (!core.app || core.app.scene !== Scenes.INTRO) return false;
          core.app.scene = Scenes.TITLE;

          core.app.menu = core.app.menu || {};
          core.app.menu.selectedMain = "";
          core.app.menu.activeSubmenu = "";
          core.app.menu.selectedSub = "";

          core.app.gameplayStarted = false;
          core.app.audioGameplayStarted = false;
          core.app.menuMusicStarted = false;
          core.app.introTransitionReason = reason;
          core.app.readyToStart = true;

          try { window.BCBSDCAudio?.stopFallbackDrone?.(); } catch (_) {}
          core.relayoutUI();
          return true;
        };

        const switchedToTitle = finishIntroToTitle("start-click-sync");
        if (!switchedToTitle) {
          core.app.introStartPending = false;
          return;
        }

        const runIntroSideEffects = async () => {
          let videoPromise = null;
          let audioUnlockPromise = null;
          let fullscreenPromise = null;

          try {
            // Scenewechsel passiert synchron oben. Video, Audio-Unlock und
            // Fullscreen laufen danach als Nebeneffekte aus demselben Pointer-
            // Handler weiter, blockieren aber nie mehr den TITLE-Wechsel.
            videoPromise = core.playIntroVideoSkippable?.();
            audioUnlockPromise = core.emitUserGesture?.(event, "intro:start-immediate");
            fullscreenPromise = core.requestFullscreenFromGesture?.(event, "intro:start-immediate");
          } catch (err) {
            window.BCBSDCConsole?.warn?.("[INTRO] Introvideo/Audio/Fullscreen konnte nicht gestartet werden:", err);
          }

          audioUnlockPromise?.catch?.((err) => window.BCBSDCConsole?.warn?.("[INTRO] Audio-Unlock-Event übersprungen:", err));
          fullscreenPromise?.catch?.((err) => window.BCBSDCConsole?.warn?.("[INTRO] Fullscreen übersprungen:", err));
          videoPromise?.catch?.((err) => window.BCBSDCConsole?.warn?.("[INTRO] Introvideo übersprungen:", err));

          try { await fullscreenPromise; } catch (err) { window.BCBSDCConsole?.warn?.("[INTRO] Fullscreen übersprungen:", err); }
          // 1.9.7: Menümusik darf nicht unter dem Introvideo loslaufen.
          // Audio wird durch den User-Gesture oben entsperrt, die Musik startet
          // aber erst nachdem das Introvideo beendet/übersprungen/fehlgeschlagen ist.
          try { await videoPromise; } catch (_) {}
          try {
            if (core.app && core.app.scene === Scenes.TITLE) {
              core.app.introVideoPlaying = false;
              core.app.menuMusicDeferredUntilIntroDone = false;
              if (core.app.menuMusicStarted !== true) {
                core.app.menuMusicStarted = true;
                await window.BCBSDCAudio?.startIntroBGM?.();
              }
            }
          } catch (err) {
            if (core.app) core.app.menuMusicStarted = false;
            window.BCBSDCConsole?.warn?.("[INTRO] Menümusik übersprungen:", err);
          } finally {
            if (core.app) {
              core.app.introStartPending = false;
              core.app.introVideoPlaying = false;
            }
          }
        };

        runIntroSideEffects();
        window.setTimeout(() => {
          if (core.app?.introStartPending && core.app.scene === Scenes.INTRO && !document.querySelector('[data-bc-intro-video="1"]')) {
            finishIntroToTitle("intro-video-failsafe");
            core.app.introStartPending = false;
          }
        }, 28000);

        return;
      }


      /**
       * -------------------------------------------------------------------------
       * CAMPAIGN MAP / CHAPTER / STATION CLICKS
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.CAMPAIGN_SELECT) {
        const campaignDialogActive = String(core.app?.ui?.activeDialogId || "").startsWith("campaign:loadout:");
        if (clickedId === "campaign:back" || core.hitRect(core.app.ui.campaignBackButton, x, y)) {
          if (campaignDialogActive) {
            return;
          }
          core.playUiClickSfx();
          if (core.app.campaignScreen === "chapter") {
            core.openCampaignMain(core.app);
          } else {
            core.openSubmenu("play");
          }
          return;
        }

        if (clickedId.startsWith("campaign:chapter:")) {
          const chapterButton = (core.app.ui.campaignChapterButtons || []).find((b) => b.id === clickedId) || null;
          core.playClickForConfirmedUiAction(clickedId);
          if (chapterButton) core.openCampaignChapter(core.app, chapterButton.chapter);
          return;
        }

        if (clickedId.startsWith("campaign:mission:")) {
          const stationButton = (core.app.ui.campaignStationButtons || []).find((b) => b.id === clickedId) || null;
          core.playClickForConfirmedUiAction(clickedId);
          if (stationButton) {
            core.app.campaignPendingMission = stationButton.mission;
            core.app.campaignLoadoutPicker = { active: true, type: "weapon", slot: 0 };
            core.app.campaignLockedNotice = { text: `Mission ${stationButton.mission} gewählt · Loadout prüfen und START CHAPTER drücken`, until: performance.now() + 1600 };
          }
          return;
        }

        if (clickedId === "campaign:loadout:close") {
          core.app.campaignPendingMission = 0;
          core.app.campaignLoadoutPicker = { active: false, type: "", slot: -1 };
          core.app.ui.activeDialogId = "";
          core.playClickForConfirmedUiAction(clickedId);
          return;
        }

        if (clickedId.startsWith("campaign:loadout:weapon:")) {
          const slot = Number(clickedId.split(":").pop() || 0);
          core.playClickForConfirmedUiAction(clickedId);
          core.app.campaignLoadout = core.app.campaignLoadout || { weaponSlots: [null, null, null], droneSlots: [null, null] };
          core.app.campaignLoadout.weaponSlots[Math.max(0, Math.min(2, slot))] = null;
          return;
        }

        if (clickedId.startsWith("campaign:loadout:drone:")) {
          const slot = Number(clickedId.split(":").pop() || 0);
          core.playClickForConfirmedUiAction(clickedId);
          core.app.campaignLoadout = core.app.campaignLoadout || { weaponSlots: [null, null, null], droneSlots: [null, null] };
          core.app.campaignLoadout.droneSlots[Math.max(0, Math.min(1, slot))] = null;
          return;
        }

        if (clickedId.startsWith("campaign:picker:")) {
          const parts = clickedId.split(":");
          const type = parts[2];
          const action = parts[3] || "";
          const value = parts.slice(4).join(":");
          const options = type === "drone" ? ["atk", "def", "magnet", "antiPest"] : ["sprayer", "machine", "laser", "rocket", "cluster", "flamethrower", "plasma", "missile", "implosion", "atomizer", "singularity", "tesla", "graviton", "nanite", "reality"];
          core.app.campaignLoadout = core.app.campaignLoadout || { weaponSlots: [null, null, null], droneSlots: [null, null] };
          core.app.campaignLoadoutCursor = core.app.campaignLoadoutCursor || { weapon: 0, drone: 0 };
          const cursorKey = type === "drone" ? "drone" : "weapon";
          if (action === "prev") core.app.campaignLoadoutCursor[cursorKey] = ((Number(core.app.campaignLoadoutCursor[cursorKey]) || 0) - 1 + options.length) % options.length;
          if (action === "next") core.app.campaignLoadoutCursor[cursorKey] = ((Number(core.app.campaignLoadoutCursor[cursorKey]) || 0) + 1) % options.length;
          if (action === "select") {
            const idx = options.indexOf(value);
            if (idx >= 0) core.app.campaignLoadoutCursor[cursorKey] = idx;
            const slots = type === "drone" ? core.app.campaignLoadout.droneSlots : core.app.campaignLoadout.weaponSlots;
            const freeIndex = slots.findIndex((v) => !v);
            if (freeIndex >= 0 && idx >= 0) slots[freeIndex] = options[idx];
          }
          core.app.ui.activeDialogId = String(core.app.ui?.campaignLoadoutDialog?.id || "campaign:loadout:dialog");
          core.playClickForConfirmedUiAction(clickedId);
          return;
        }

        if (clickedId === "campaign:chapter:start") {
          if (!(Number(core.app.campaignPendingMission || 0) > 0)) {
            core.app.campaignLockedNotice = { text: "Bitte zuerst ein Mission-Level auswählen", until: performance.now() + 1400 };
            return;
          }
          const chapter = (window.CONFIG?.CAMPAIGN_UI?.chapters || []).find((c) => Number(c.index) === Number(core.app.campaignChapterIndex || 1));
          const firstMission = Math.max(1, Number(chapter?.firstMission || 1));
          const missionToStart = Math.max(firstMission, Number(core.app.campaignPendingMission || firstMission));
          const loadout = core.app.campaignLoadout || { weaponSlots: [], droneSlots: [] };
          const missing = [...(loadout.weaponSlots || []), ...(loadout.droneSlots || [])].filter((v) => !v).length;
          if (missing > 0 && !(core.app.campaignStartConfirmUntil > performance.now())) {
            core.app.campaignLockedNotice = { text: `${missing} Slot(s) ohne Auswahl — erneut START für akzeptieren`, until: performance.now() + 1800 };
            core.app.campaignStartConfirmUntil = performance.now() + 1800;
            return;
          }
          core.playClickForConfirmedUiAction(clickedId);
          core.startCampaignMission(core.app, missionToStart);
          return;
        }
      }

      /**
       * -------------------------------------------------------------------------
       * GAME STARTSCREEN → RUN START
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.GAME && !core.app.gameplayStarted) {
        let b = core.app.ui.gameStartButton;

        if (!(b?.w > 0 && b?.h > 0)) {
          const w = Math.min(340, (core.renderer.layoutWidth || core.renderer.canvas.getBoundingClientRect().width || core.renderer.canvas.width) * 0.45);
          const h = 62;
          const bx = ((core.renderer.layoutWidth || core.renderer.canvas.getBoundingClientRect().width || core.renderer.canvas.width) - w) / 2;
          const by = ((core.renderer.layoutHeight || core.renderer.canvas.getBoundingClientRect().height || core.renderer.canvas.height) - h) / 2;

          b = { x: bx, y: by, w, h };
          core.app.ui.gameStartButton = b;
        }

        const isStartHit = core.hitRect(b, x, y);
        const isClickedStart = clickedId === "game:start";

        if (isClickedStart || isStartHit) {
          if (core.app.runStartPending || core.app.gameplayStarted) {
            return;
          }

          /**
           * Standard-UI-Click-SFX:
           * Startbutton im Game nutzt jetzt collect2.mp3.
           *
           * Der alte collect1-Start-SFX weiter unten wurde entfernt,
           * damit nicht collect1 und collect2 direkt übereinander spielen.
           */
          let audioUnlockPromise = null;
          let fullscreenPromise = null;
          try {
            audioUnlockPromise = core.emitUserGesture?.(event, "game:start-immediate");
            fullscreenPromise = core.requestFullscreenFromGesture?.(event, "game:start-immediate");
          } catch (_) {}

          core.playUiClickSfx();

          core.app.runStartPending = true;
          core.app.gameplayStarted = true;

          try {
            await audioUnlockPromise;
            fullscreenPromise?.catch?.((err) => window.BCBSDCConsole?.warn?.("[RUN] Fullscreen übersprungen:", err));

            window.BCBSDCAudio?.stopIntroBGM?.();

            if (!core.app.audioGameplayStarted) {
              core.app.audioGameplayStarted = true;

              if (window.BCBSDCAudio?.startBGM) {
                await window.BCBSDCAudio.startBGM();
              }
            }

            core.captureMobileGameplayOrientation?.();
            core.captureMobileGameplayOrientation?.();
          await Systems.startRun(core.app);
          } catch (err) {
            window.BCBSDCConsole.error("[RUN] Start fehlgeschlagen:", err);

            core.app.runStartPending = false;
            core.app.gameplayStarted = false;
            core.app.audioGameplayStarted = false;

            return;
          }

          core.app.runStartPending = false;
          return;
        }
      }

      /**
       * -------------------------------------------------------------------------
       * PAUSE MENU
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.GAME && core.app.run?.paused) {
        const r = core.app.ui.pauseResume;
        const s = core.app.ui.pauseSettings;
        const q = core.app.ui.pauseQuitRun;

        if (core.hitRect(r, x, y)) {
          core.playUiClickSfx();

          core.app.run.quitConfirm = false;
          core.app.run.paused = false;
          core.app.state ||= {};
          core.app.state.pauseSettingsOpen = false;
          return;
        }

        if (!core.app.run.quitConfirm && core.hitRect(s, x, y)) {
          core.playUiClickSfx();
          core.app.state ||= {};
          core.app.state.pauseSettingsOpen = true;
          core.app.menu ||= {};
          core.app.menu.selectedMain = "avsetup";
          core.app.menu.selectedSub = "avsetup";
          core.app.menu.activeSubmenu = "settings";
          return;
        }

        if (core.hitRect(q, x, y)) {
          core.playUiClickSfx();

          if (!core.app.run.quitConfirm) {
            core.app.run.quitConfirm = true;
            return;
          }

          core.app.state ||= {};
          core.app.state.pauseSettingsOpen = false;
          Systems.resetRun(core.app);
          core.app.scene = Scenes.TITLE;
          core.app.gameplayStarted = false;
          core.app.audioGameplayStarted = false;

          core.app.menu = core.app.menu || {};
          core.app.menu.selectedMain = "";
          core.app.menu.activeSubmenu = "";
          core.app.menu.selectedSub = "";

          core.relayoutUI();
          return;
        }
      }

      /**
       * -------------------------------------------------------------------------
       * GAME OVER BUTTONS
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.GAME_OVER && clickedId === "gameover:submit") {
        core.playClickForConfirmedUiAction(clickedId);

        try {
          const run = core.app.run || {};
          const result = run.highscoreSubmittedResult || null;
          const rejected = !!(result && (result.rejected === true || result.accepted === false));
          const localSaved = !!run.localScoreSaved || run.syncState === "localPending" || !!run.offlineLocal || !!result?.queued || !!result?.localOnly;
          const tokenState = window.BCBSDC_API?.canSubmitGlobalScore?.(run.serverRun || {}) || { ok: false, error: "Submit-API nicht bereit." };
          const ready = !!run.highscoreEligible
            && run.highscoreSubmitReady === true
            && run.verifiedRun === true
            && !run.highscoreCheckPending
            && !run.highscoreSubmitInFlight
            && !localSaved
            && !rejected
            && tokenState.ok === true;
          if (!ready) {
            core.app.run ||= {};
            core.app.run.scoreSubmitted = false;
            core.app.run.highscoreSubmitReady = false;
            core.app.run.highscoreSubmitWarning = rejected
              ? (result?.error || "Globaler Submit wurde vom Server abgelehnt. Starte eine neue Runde.")
              : (tokenState?.error || run.highscoreCheckError || "Globaler Submit ist für diesen Run nicht verfügbar.");
            return;
          }
          await Systems.submitRunScore(core.app);
        } catch (err) {
          core.app.run ||= {};
          core.app.run.scoreSubmitted = false;
          core.app.run.highscoreCheckError = err?.message || "Submit fehlgeschlagen.";
          core.app.run.highscoreSubmitWarning = core.app.run.highscoreCheckError;
          window.BCBSDCConsole.error("[SCORE] Submit fehlgeschlagen:", err);
        }

        return;
      }


      if (core.app.scene === Scenes.GAME_OVER && clickedId === "gameover:share") {
        core.playClickForConfirmedUiAction(clickedId);
        try {
          const result = await window.BCBSDCShare?.shareRun?.(core.app);
          core.app.ui ||= {};
          core.app.ui.lastShareStatus = result?.method || core.app.ui.lastShareStatus || "ready";
        } catch (err) {
          core.app.ui ||= {};
          core.app.ui.lastShareStatus = "blocked";
          core.app.ui.lastShareError = String(err?.message || err || "share failed");
          window.BCBSDCConsole?.warn?.("[SHARE] Run share failed", err);
        }
        return;
      }

      if (core.app.scene === Scenes.GAME_OVER && clickedId === "gameover:restart") {
        core.playClickForConfirmedUiAction(clickedId);

        try {
          await Systems.startRun(core.app);
        } catch (err) {
          window.BCBSDCConsole.error("[RUN] Restart fehlgeschlagen:", err);
          return;
        }

        core.app.scene = Scenes.GAME;
        return;
      }

      if (core.app.scene === Scenes.GAME_OVER && clickedId === "gameover:menu") {
        core.playClickForConfirmedUiAction(clickedId);

        Systems.resetRun(core.app);
        core.goTitle();
        return;
      }

      /**
       * -------------------------------------------------------------------------
       * HALL OF FLAME: klickbare Spielerprofile
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.TITLE && UI.isHiddenMenuScreen(core.app.menu?.selectedMain) && core.app.menu?.selectedMain === "scores") {
        const row = (core.app.ui?.hallProfileRows || []).find((r) => r && core.hitRect(r, x, y));
        if (row?.playerId) {
          core.playUiClickSfx();
          await core.openPublicPlayerProfile(row.playerId, row.entry || null, core.renderer);
          return;
        }
      }

      /**
       * Mobile-Safe-Fallback für Tutorial-Detailpopups:
       * Auf Touch-Geräten ist hover/downId nicht immer stabil, deshalb wird der
       * CLOSE-Treffer zusätzlich geometrisch geprüft, bevor clickedId greift.
       */
      if (core.app.scene === Scenes.TITLE && UI.isHiddenMenuScreen(core.app.menu?.selectedMain) && core.app.menu?.selectedMain === "tutorial" && core.app.ui?.tutorialDetailPopup?.entry) {
        if (core.hitRect(core.app.ui?.tutorialPopupClose, x, y)) {
          core.playUiClickSfx();
          const closeBtn = core.getDialogFxButton(core.app.ui.tutorialPopupClose, "tutorial:popup:close", "X");
          core.triggerMenuClickFx(closeBtn, [closeBtn], { baseDelay: 0, stepDelay: 0 });
          core.app.ui.tutorialDetailPopup = null;
          if (core.app.ui) core.app.ui.activeDialogId = "";
          return;
        }
      }

      /**
       * -------------------------------------------------------------------------
       * LANGUAGE BUTTON GEOMETRIC FALLBACK
       * -------------------------------------------------------------------------
       * Auf Mobile/Safari kann hoverId beim Pointer-Up kurz leer sein. Die Sprache
       * darf deshalb nicht nur von downId/hoverId abhängen: ein sichtbarer Treffer
       * auf den runden Sprachbutton schaltet immer sofort und persistent um.
       */
      if ((core.app.scene === Scenes.TITLE || core.app.scene === Scenes.SUBMENU) && core.hitRect(core.app.ui?.languageButton, x, y)) {
        core.playUiClickSfx();
        window.BCBSDCLanguage?.cycleLanguage?.({ source: "round-button", relayout: false, reloadIntro: true });
        core.relayoutUI?.();
        return;
      }

      /**
       * Ab hier werden nur noch klassische UI-Buttons behandelt,
       * die über pointer.downId / hoverId laufen.
       */
      if (!clickedId) return;

      /**
       * -------------------------------------------------------------------------
       * TUTORIAL DETAIL POPUP / CARDS
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.TITLE && UI.isHiddenMenuScreen(core.app.menu?.selectedMain) && core.app.menu?.selectedMain === "tutorial") {
        if (clickedId === "tutorial:popup:close" && core.hitRect(core.app.ui?.tutorialPopupClose, x, y)) {
          core.playUiClickSfx();
          const closeBtn = core.getDialogFxButton(core.app.ui.tutorialPopupClose, "tutorial:popup:close", "X");
          core.triggerMenuClickFx(closeBtn, [closeBtn], { baseDelay: 0, stepDelay: 0 });
          core.app.ui.tutorialDetailPopup = null;
          if (core.app.ui) core.app.ui.activeDialogId = "";
          return;
        }

        if (!core.app.ui?.tutorialDetailPopup?.entry && clickedId.startsWith("tutorial:card:")) {
          const card = core.findTutorialCard(x, y);
          if (card?.entry) {
            core.playUiClickSfx();
            core.triggerMenuClickFx(card, [card], { baseDelay: 0, stepDelay: 0 });
            core.app.ui.tutorialDetailPopup = { entry: card.entry, openedAt: performance.now() };
            return;
          }
        }
      }

      /**
       * -------------------------------------------------------------------------
       * INFO-/HUB-SCREEN BUTTONS
       * -------------------------------------------------------------------------
       */
      if (core.app.scene === Scenes.TITLE && clickedId.startsWith("info:")) {
        const button = core.findInfoButton(x, y);
        core.playClickForConfirmedUiAction(clickedId);
        core.triggerMenuClickFx(button, [button], { baseDelay: 0, stepDelay: 0 });
        core.handleInfoButtonAction(button);
        return;
      }

      if ((core.app.scene === Scenes.TITLE || core.app.scene === Scenes.SUBMENU) && clickedId === "profile:top") {
        const button = core.app.ui?.profileTopButton || UI.profileTopButton;
        if (typeof UI.shouldShowProfileTopButton === "function" && !UI.shouldShowProfileTopButton(core.app)) return;
        if (!core.hitRect(button, x, y)) return;
        core.playClickForConfirmedUiAction(clickedId);
        core.triggerMenuClickFx(button, [button], { baseDelay: 0, stepDelay: 0 });
        core.openPlayerProfileEntry?.(core.app, core.renderer) || core.openProfileSelect(core.app, "profile");
        return;
      }

      if ((core.app.scene === Scenes.TITLE || core.app.scene === Scenes.SUBMENU) && clickedId === "language:cycle") {
        const button = core.app.ui?.languageButton;
        if (!core.hitRect(button, x, y)) return;
        core.playClickForConfirmedUiAction(clickedId);
        window.BCBSDCLanguage?.cycleLanguage?.({ source: "round-button", relayout: false, reloadIntro: true });
        window.BCBSDCLanguage?.refreshRuntimeLabels?.();
        core.relayoutUI?.();
        return;
      }

      /**
       * -------------------------------------------------------------------------
       * TITLE MENU
       * -------------------------------------------------------------------------
       * WICHTIGER PATCH:
       * Nicht mehr UI.subMenus[selectedMain] prüfen.
       * UI.subMenus gibt es nach CONFIG.MENU-Patch nicht mehr.
       *
       * Stattdessen:
       * - Button anhand clickedId holen
       * - button.target auswerten
       */
      if (core.app.scene === Scenes.TITLE && clickedId === "title:exit") {
        const button = core.getTitleExitButton();
        if (!core.isTitleExitVisible() || !core.hitRect(button, x, y)) return;

        core.playClickForConfirmedUiAction(clickedId);
        core.triggerMenuClickFx(button, [button], { baseDelay: 0, stepDelay: 0 });
        core.handleTitleButtonAction(button);
        return;
      }

      if (core.app.scene === Scenes.TITLE && clickedId.startsWith("title:")) {
        const button = core.getTitleButtonById(clickedId);
        if (!button) return;

        core.playClickForConfirmedUiAction(clickedId);
        core.triggerMenuClickFx(button, UI.titleButtons || [], { baseDelay: 120, stepDelay: 80 });
        core.handleTitleButtonAction(button);
        return;
      }

      /**
       * -------------------------------------------------------------------------
       * BACK BUTTON
       * -------------------------------------------------------------------------
       */
      if (
        (core.app.scene === Scenes.SUBMENU || core.app.scene === Scenes.TITLE) &&
        clickedId === UI.backButton.id
      ) {
        core.playClickForConfirmedUiAction(clickedId);

        /**
         * Zurück-Button: nicht nur der Back-Button selbst, sondern die komplette
         * aktuell sichtbare Menügruppe fällt im Pitfall-FX. Dadurch wirkt der
         * Rücksprung identisch kräftig wie ein normaler Menüwechsel.
         */
        const backFxGroup = [UI.backButton];

        if (core.app.scene === Scenes.SUBMENU) {
          for (const btn of UI.subButtons || []) {
            if (btn && btn.visible !== false) backFxGroup.push(btn);
          }
        } else if (core.app.scene === Scenes.TITLE && UI.isHiddenMenuScreen(core.app.menu?.selectedMain)) {
          for (const btn of core.app.ui?.infoButtons || []) {
            if (btn && btn.visible !== false) backFxGroup.push(btn);
          }
        }

        core.triggerMenuClickFx(UI.backButton, backFxGroup, { baseDelay: 90, stepDelay: 80 });

        const currentScreen = String(core.app.menu?.selectedMain || "");

        if (core.app.scene === Scenes.TITLE && currentScreen.startsWith("daily_")) {
          core.openSubmenu("daily");
        } else if (core.app.scene === Scenes.TITLE && currentScreen === "gamepad_select") {
          core.openMenuScreen("controls");
        } else if (core.app.scene === Scenes.TITLE && (currentScreen === "avsetup" || currentScreen === "controls" || currentScreen === "credits")) {
          core.openSubmenu("settings");
        } else if (core.app.scene === Scenes.SUBMENU && (currentScreen === "daily" || currentScreen === "arcade")) {
          core.openSubmenu("play");
        } else {
          core.goTitle();
        }

        return;
      }

      /**
       * -------------------------------------------------------------------------
       * SUBMENU / MODE SELECTION
       * -------------------------------------------------------------------------
       * WICHTIGER PATCH:
       * Nicht mehr selectedMain === "Play" prüfen.
       * selectedMain ist jetzt "play".
       *
       * Außerdem:
       * Nicht mehr selectedSub === "Arcade" prüfen.
       * Die Logik kommt aus button.target.
       */
      if (core.app.scene === Scenes.SUBMENU && clickedId.startsWith("sub:")) {
        const button = core.getSubButtonById(clickedId);

        core.playClickForConfirmedUiAction(clickedId);
        core.triggerMenuClickFx(button, UI.subButtons || [], { baseDelay: 140, stepDelay: 95 });
        core.handleSubButtonAction(button);
        return;
      }
    
  });


})(window);
