// input/pointer-input.js - pointer, wheel, hover and drag handling
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before pointer-input.js");

  const CANVAS_RECT_CACHE_MS = 90;
  core.define("invalidateCanvasRectCache", function invalidateCanvasRectCache() {
      core._canvasRectCache = null;
  });

  function readCanvasRect(canvas, force = false) {
      const now = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
      const cached = core._canvasRectCache;
      if (!force && cached?.canvas === canvas && cached.rect && now - cached.at < CANVAS_RECT_CACHE_MS) return cached.rect;
      const rect = canvas.getBoundingClientRect();
      core._canvasRectCache = { canvas, rect, at: now };
      return rect;
  }

  core.define("getCanvasPos", function getCanvasPos(event) {
      const canvas = core.renderer.canvas;
      const forceRect = event?.type === "pointerdown" || event?.type === "pointerup" || event?.type === "wheel";
      const rect = readCanvasRect(canvas, forceRect);

      // Pointer-Koordinaten immer relativ zur sichtbaren Canvas-Fläche erfassen.
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;

      // UI/Renderer rechnen in layoutWidth/layoutHeight (CSS-Pixel).
      // Falls Canvas-CSS-Breite leicht von layoutWidth abweicht (z.B. Zoom,
      // fractional viewport oder dynamische Browser-Inset-Änderungen),
      // skaliert die Hit-Erkennung sauber auf dasselbe Koordinatensystem.
      const layoutW = Math.max(1, Number(core.renderer.layoutWidth || rect.width || canvas.clientWidth || window.innerWidth || 1));
      const layoutH = Math.max(1, Number(core.renderer.layoutHeight || rect.height || canvas.clientHeight || window.innerHeight || 1));
      const scaleX = rect.width > 0 ? (layoutW / rect.width) : 1;
      const scaleY = rect.height > 0 ? (layoutH / rect.height) : 1;

      return {
        x: localX * scaleX,
        y: localY * scaleY
      };
    
  });

  core.define("findInfoButton", function findInfoButton(x, y) {
      const buttons = core.app?.ui?.infoButtons || [];
      for (let i = buttons.length - 1; i >= 0; i -= 1) {
        const button = buttons[i];
        if (core.hitRect(button, x, y)) return button;
      }
      return null;
    
  });

  core.define("findTutorialCard", function findTutorialCard(x, y) {
      const area = core.app?.ui?.infoScrollArea;
      if (area && !core.hitRect(area, x, y)) return null;
      const cards = core.app?.ui?.tutorialCards || [];
      for (let i = cards.length - 1; i >= 0; i -= 1) {
        const card = cards[i];
        if (core.hitRect(card, x, y)) return card;
      }
      return null;
    
  });

  core.define("getActiveScrollArea", function getActiveScrollArea(x, y) {
      if (core.app?.scene === Scenes.GAME_OVER) {
        const gameOverArea = core.app.ui?.gameOverContentArea;
        if (core.hitRect(gameOverArea, x, y)) return gameOverArea;
        return null;
      }

      // 1.3.84: Pause-Settings are rendered inside GAME while paused. Their
      // clipped content uses app.ui.infoScrollArea too, so route wheel/drag
      // scrolling there before the title-menu-only guard.
      if (core.isSettingsScreen?.()) {
        const settingsArea = core.app.ui?.infoScrollArea;
        if (core.hitRect(settingsArea, x, y)) return settingsArea;
        return null;
      }

      if (core.app?.scene !== Scenes.TITLE || !UI.isHiddenMenuScreen(core.app.menu?.selectedMain)) return null;

      if (core.app.ui?.tutorialDetailPopup?.entry) {
        const popupArea = core.app.ui?.tutorialPopupScrollArea;
        if (core.hitRect(popupArea, x, y)) return popupArea;
        return null;
      }

      const area = core.app.ui?.infoScrollArea;
      if (core.hitRect(area, x, y)) return area;
      return null;
    
  });

  core.define("scrollUiArea", function scrollUiArea(area, deltaY) {
      // 1.9.8 mobile scroll: no easing/smoothing. Apply drag delta directly so canvas menus track the finger.
      if (!area || !area.key || !core.app?.ui) return false;
      const max = Math.max(0, Number(area.maxScroll || 0));
      if (max <= 0) return false;
      core.app.ui.scroll = core.app.ui.scroll || {};
      const current = Number(core.app.ui.scroll[area.key] || 0);
      const next = Math.max(0, Math.min(max, current + Number(deltaY || 0)));
      if (next === current) return false;
      core.app.ui.scroll[area.key] = next;
      return true;
    
  });

  core.define("isCampaignMapScreen", function isCampaignMapScreen() {
      return core.app?.scene === Scenes.CAMPAIGN_SELECT;
    
  });

  core.define("startCampaignPan", function startCampaignPan(event, x, y) {
      if (!core.isCampaignMapScreen()) return false; 
  	if (core.app.state?.debugMode && core.app.state?.debugEditor?.editMode) return false;
      const area = core.app?.ui?.campaignImageRect;
      if (!core.hitRect(area, x, y)) return false;
      core.app.campaignView ||= {};
      core.app.campaignView.drag = { active: true, startX: x, startY: y, panX: Number(core.app.campaignView.panX || 0), panY: Number(core.app.campaignView.panY || 0), moved: false };
      return true;
    
  });

  core.define("onWheel", function onWheel(event) {
      const { x, y } = core.getCanvasPos(event);
      if (core.isCampaignMapScreen()) {
        core.app.campaignView ||= {};
        const area = core.app?.ui?.campaignImageRect;
        const isMobileCampaign = Boolean(core.app?.device?.isMobile) || (core.app?.core.renderer?.layoutHeight || core.app?.canvas?.height || window.innerHeight || 0) > (core.app?.core.renderer?.layoutWidth || core.app?.canvas?.width || window.innerWidth || 0);
        if (core.hitRect(area, x, y) && !isMobileCampaign) {
          const zoom = Number(core.app.campaignView.zoom || 1);
          const next = zoom * (event.deltaY > 0 ? 0.92 : 1.08);
          core.app.campaignView.zoom = Math.max(0.8, Math.min(3.2, next));
          event.preventDefault();
          return;
        }
      }
      const area = core.getActiveScrollArea(x, y);
      if (!area) return;
      if (core.scrollUiArea(area, event.deltaY)) {
        event.preventDefault();
        core.commitHoverId("");
        core.app.pointer.downId = "";
      }
    
  });

  core.define("updateCanvasCursorVisibility", function updateCanvasCursorVisibility() {
      if (!core.renderer || !core.renderer.canvas) return;

      const isDesktop = core.app.device?.screen === "desktop" || !core.app.device?.isMobile;
      const inActiveGameplay =
        core.app.scene === Scenes.GAME &&
        core.app.gameplayStarted &&
        !core.app.run?.paused &&
        !core.app.run?.quitConfirm;

      core.renderer.canvas.style.cursor = isDesktop && inActiveGameplay ? "none" : "default";
    
  });

  core.define("updateHover", function updateHover(x, y) {
      core.updateCanvasCursorVisibility();
      core.clearStaleCampaignLoadoutDialogGate(core.app);
      core.app.pointer.x = x;
      core.app.pointer.y = y;

      /**
       * INTRO Startbutton.
       */
      if (core.app.scene === Scenes.INTRO && core.app.readyToStart) {
        const pwaInstallButton = core.app.ui?.pwaInstallButton;
        const pwaInstallHit = !!(pwaInstallButton?.visible && core.hitRect(pwaInstallButton, x, y));
        core.commitHoverId(pwaInstallHit ? "pwa:install" : (UI.hitStartButton(x, y) ? "start" : ""));
        return;
      }

      /**
       * Pausemenü / Settings im laufenden Spiel.
       */
      if (core.app.scene === Scenes.GAME && core.app.gameplayStarted && core.app.run?.paused) {
        if (core.app.state?.pauseSettingsOpen && core.isSettingsScreen()) {
          if (core.hitRect(core.app.ui?.settingsClose, x, y)) {
            core.commitHoverId("settings:close");
            return;
          }
          const settingHit = core.findSettingControl(x, y);
          core.commitHoverId(settingHit?.id || "");
          return;
        }

        const r = core.app.ui.pauseResume;
        const s = core.app.ui.pauseSettings;
        const q = core.app.ui.pauseQuitRun;

        core.commitHoverId(
          core.hitRect(r, x, y)
            ? "pause:resume"
            : core.hitRect(s, x, y)
              ? "pause:settings"
              : core.hitRect(q, x, y)
                ? "pause:quitRun"
                : ""
        );

        return;
      }

      /**
       * Daily-Minispiele.
       */
      if (core.app.scene === Scenes.DAILY) {
        core.commitHoverId(window.BudDaily?.hit?.(core.app, x, y) || "");
        return;
      }

      /**
       * Game-Startbutton vor dem Run.
       */
      if (core.app.scene === Scenes.GAME && !core.app.gameplayStarted) {
        const b = core.app.ui.gameStartButton;
        core.commitHoverId(core.hitRect(b, x, y) ? "game:start" : "");
        return;
      }


      /**
       * Campaign-Karten und Chapter-Stationen.
       */
      if (core.app.scene === Scenes.CAMPAIGN_SELECT) {
        const loadoutDialogId = String(core.app.ui?.campaignLoadoutDialog?.id || "campaign:loadout:root");
        core.registerDialog(core.app, loadoutDialogId, core.app.ui?.campaignLoadoutDialog, {
          modal: true,
          zLayer: 20,
          outsideClickCloses: false,
          escapeCloses: false
        });
        for (const c of core.app.ui.campaignLoadoutButtons || []) c.parentDialogId = loadoutDialogId;
        for (const c of core.app.ui.campaignPickerButtons || []) c.parentDialogId = loadoutDialogId;
        if (core.app.ui.campaignChapterStartButton) core.app.ui.campaignChapterStartButton.parentDialogId = loadoutDialogId;
        const back = core.app.ui.campaignBackButton;
        if (!core.app.ui?.activeDialogId && core.hitRect(back, x, y)) {
          core.commitHoverId("campaign:back");
          return;
        }

        const stations = core.app.ui.campaignStationButtons || [];
        for (let i = 0; i < stations.length; i += 1) {
          if (core.isControlAllowedByActiveDialog(core.app, stations[i]) && core.hitRect(stations[i], x, y)) {
            core.commitHoverId(stations[i].id);
            return;
          }
        }

        const chapters = core.app.ui.campaignChapterButtons || [];
        for (let i = 0; i < chapters.length; i += 1) {
          if (core.isControlAllowedByActiveDialog(core.app, chapters[i]) && core.hitRect(chapters[i], x, y)) {
            core.commitHoverId(chapters[i].id);
            return;
          }
        }

        const loadout = core.app.ui.campaignLoadoutButtons || [];
        for (let i = 0; i < loadout.length; i += 1) {
          if (core.isControlAllowedByActiveDialog(core.app, loadout[i]) && core.hitRect(loadout[i], x, y)) {
            core.commitHoverId(loadout[i].id);
            return;
          }
        }
        if (core.isControlAllowedByActiveDialog(core.app, core.app.ui.campaignChapterStartButton) && core.hitRect(core.app.ui.campaignChapterStartButton, x, y)) {
          core.commitHoverId("campaign:chapter:start");
          return;
        }
        const picker = core.app.ui.campaignPickerButtons || [];
        for (let i = 0; i < picker.length; i += 1) {
          if (core.isControlAllowedByActiveDialog(core.app, picker[i]) && core.hitRect(picker[i], x, y)) {
            core.commitHoverId(picker[i].id);
            return;
          }
        }

        core.commitHoverId("");
        return;
      }

      /**
       * Player-Stats-Seite.
       */
      if (core.app.scene === Scenes.PROFILE_STATS) {
        const close = core.app.ui.profileStatsClose || null;
        const back = core.app.ui.profileStatsBack || UI.backButton;
        let hit = close && core.hitRect(close, x, y) ? "profile:stats:close" : "";
        if (!hit) hit = core.hitRect(core.app.ui.profileBindStats, x, y) ? "profile:stats:bind" : "";
        if (!hit) hit = core.hitRect(core.app.ui.profileInbox, x, y) ? "profile:inbox" : "";
        if (!hit) hit = core.hitRect(core.app.ui.profileOutbox, x, y) ? "profile:outbox" : "";
        if (!hit) hit = core.hitRect(core.app.ui.profileLogout, x, y) ? "profile:logout" : "";
        if (!hit) hit = core.hitRect(core.app.ui.profileMessage, x, y) ? "profile:message" : "";
        if (!hit) hit = core.hitRect(core.app.ui.profileFriend, x, y) ? "profile:friend" : "";
        if (!hit) hit = core.hitRect(back, x, y) ? "profile:stats:back" : "";
        core.commitHoverId(hit);
        return;
      }


      /**
       * Aktive Popup-Dialoge: keine Hintergrund-Menuebuttons, nur Dialog-Controls.
       */
      if (core.isPopupDialogScene()) {
        if (core.app.scene === Scenes.PROFILE_SELECT) {
          let hit = core.hitRect(core.app.ui.profileClose, x, y) ? "profile:close" : "";
          if (!hit) hit = core.hitRect(core.app.ui.profileBack, x, y) ? "profile:back" : "";
          if (!hit) hit = core.hitRect(core.app.ui.profileNew, x, y) ? "profile:new" : "";
          if (!hit) hit = core.hitRect(core.app.ui.profileLogin, x, y) ? "profile:login" : "";
          if (!hit) {
            const row = (core.app.ui.profileRows || []).find((r) => core.hitRect(r, x, y));
            hit = row ? `profile:row:${row.profile?.playerId || ""}` : "";
          }
          core.commitHoverId(hit);
          return;
        }

        if (core.app.scene === Scenes.PROFILE_CREATE) {
          core.commitHoverId(
            core.hitRect(core.app.ui.profileClose, x, y)
              ? "profile:close"
              : core.hitRect(core.app.ui.profileBack, x, y)
                ? "profile:back"
                : core.hitRect(core.app.ui.profileCreateInput, x, y)
                ? "profile:input"
                : core.hitRect(core.app.ui.profileCreateStart, x, y)
                  ? "profile:create"
                  : ""
          );
          return;
        }

        if (core.app.scene === Scenes.PROFILE_CONFIRM) {
          core.commitHoverId(
            core.hitRect(core.app.ui.profileClose, x, y)
              ? "profile:close"
              : core.hitRect(core.app.ui.profileConfirmPlay, x, y)
                ? "profile:confirm:play"
                : core.hitRect(core.app.ui.profileBind, x, y)
                  ? "profile:bind"
                  : core.hitRect(core.app.ui.profileConfirmBack, x, y)
                  ? "profile:confirm:back"
                  : ""
          );
          return;
        }

        if (core.app.scene === Scenes.PROFILE_BIND || core.app.scene === Scenes.PROFILE_BIND_CODE || core.app.scene === Scenes.PROFILE_LOGIN) {
          const ui = core.app.ui || {};
          const hit = core.hitRect(ui.profileClose, x, y) ? "profile:close"
            : core.hitRect(ui.profileAccountBack, x, y) ? "profile:account:back"
            : core.hitRect(ui.profileAccountOk, x, y) ? "profile:account:ok"
            : core.hitRect(ui.profileAccountResend, x, y) ? "profile:account:resend"
            : core.hitRect(ui.profileAccountBindPlayerMode, x, y) ? "profile:account:bind:player"
            : core.hitRect(ui.profileAccountBindEmailMode, x, y) ? "profile:account:bind:email"
            : core.hitRect(ui.profileAccountEmailInput, x, y) ? "profile:account:email"
            : core.hitRect(ui.profileAccountIdentifierInput, x, y) ? "profile:account:identifier"
            : core.hitRect(ui.profileAccountPasswordInput, x, y) ? "profile:account:password"
            : core.hitRect(ui.profileAccountCodeInput, x, y) ? "profile:account:code"
            : "";
          core.commitHoverId(hit);
          return;
        }
      }
      /**
       * Game Over.
       */
      if (core.app.scene === Scenes.GAME_OVER) {
        const sb = core.app.ui.gameOverSubmit;
        const sh = core.app.ui.gameOverShare;
        const rb = core.app.ui.gameOverRestart;
        const mb = core.app.ui.gameOverMenu;

        core.commitHoverId(
          core.hitRect(sb, x, y)
            ? "gameover:submit"
            : core.hitRect(sh, x, y)
              ? "gameover:share"
              : core.hitRect(rb, x, y)
                ? "gameover:restart"
                : core.hitRect(mb, x, y)
                ? "gameover:menu"
                : ""
        );

        return;
      }

      /**
       * Titelmenü.
       *
       * Wenn ein versteckter Screen aktiv ist, wird nur Back geprüft.
       */
      if (core.app.scene === Scenes.TITLE) {
        if (UI.isHiddenMenuScreen(core.app.menu?.selectedMain)) {
          if (core.app.ui?.tutorialDetailPopup?.entry) {
            core.registerDialog(core.app, "title:tutorial:popup", core.app.ui?.tutorialPopupDialog, { modal: true, zLayer: 40 });
            core.app.ui.activeDialogId = "title:tutorial:popup";
            const popupChildren = [core.app.ui?.tutorialPopupClose, core.app.ui?.tutorialPopupScrollArea].filter(Boolean);
            for (const child of popupChildren) child.parentDialogId = "title:tutorial:popup";
            if (core.hitRect(core.app.ui.tutorialPopupClose, x, y)) {
              core.commitHoverId("tutorial:popup:close");
              return;
            }
            core.commitHoverId("");
            return;
          }

          if (core.isSettingsScreen() && core.hitRect(core.app.ui?.settingsClose, x, y)) {
            core.commitHoverId("settings:close");
            return;
          }

          const settingHit = core.isSettingsScreen() ? core.findSettingControl(x, y) : null;
          if (settingHit) {
            core.commitHoverId(settingHit.id || "settings:control");
            return;
          }

          const tutorialHit = String(core.app.menu?.selectedMain || "") === "tutorial" ? core.findTutorialCard(x, y) : null;
          if (tutorialHit) {
            core.commitHoverId(tutorialHit.id);
            return;
          }

          const infoHit = core.findInfoButton(x, y);
          if (infoHit) {
            core.commitHoverId(infoHit.id);
            return;
          }

          const profileTopHit = UI.hitProfileTopButton?.(x, y, core.app);
          if (profileTopHit) {
            core.commitHoverId(profileTopHit.id);
            return;
          }

          if (core.hitRect(core.app.ui?.languageButton, x, y)) {
            core.commitHoverId("language:cycle");
            return;
          }

          const backHit = UI.hitBackButton(x, y);
          core.commitHoverId(backHit ? backHit.id : "");
          return;
        }

        const profileTopHit = UI.hitProfileTopButton?.(x, y, core.app);
        if (profileTopHit) {
          core.commitHoverId(profileTopHit.id);
          return;
        }

        if (core.hitRect(core.app.ui?.languageButton, x, y)) {
          core.commitHoverId("language:cycle");
          return;
        }

        const exitBtn = core.getTitleExitButton();
        if (core.isTitleExitVisible() && core.hitRect(exitBtn, x, y)) {
          core.commitHoverId(exitBtn.id);
          return;
        }

        const titleHit = UI.findTitleButton(x, y);
        core.commitHoverId(titleHit ? titleHit.id : "");
        return;
      }

      /**
       * Submenü.
       */
      if (core.app.scene === Scenes.SUBMENU) {
        const profileTopHit = UI.hitProfileTopButton?.(x, y, core.app);
        if (profileTopHit) {
          core.commitHoverId(profileTopHit.id);
          return;
        }

        if (core.hitRect(core.app.ui?.languageButton, x, y)) {
          core.commitHoverId("language:cycle");
          return;
        }

        const subHit = UI.findSubButton(x, y);

        if (subHit) {
          core.commitHoverId(subHit.id);
          return;
        }

        const backHit = UI.hitBackButton(x, y);
        core.commitHoverId(backHit ? backHit.id : "");
        return;
      }

      /**
       * Alle anderen Screens haben keinen klassischen Button-Hover.
       */
      core.commitHoverId("");
    
  });

  core.define("onPointerMove", function onPointerMove(event) {
      const { x, y } = core.getCanvasPos(event);

      /**
       * Debug-UI-Editor zuerst.
       */
      if (core.app.state?.debugMode) {
        if (window.BudDebug?.handlePointerMove?.(core.app, x, y, event)) return;
      }

      if (core.app.infoScrollDrag?.active) {
        const dy = core.app.infoScrollDrag.lastY - y;
        if (Math.abs(y - core.app.infoScrollDrag.startY) > 6) core.app.infoScrollDrag.moved = true;
        core.app.infoScrollDrag.lastY = y;
        core.scrollUiArea(core.app.infoScrollDrag.area, dy);
        core.commitHoverId("");
        core.app.pointer.downId = "";
        event.preventDefault?.();
        event.stopPropagation?.();
        return;
      }

      if (core.app.settingsDrag && core.app.settingsDrag.type === "slider") {
        core.applySliderFromPointer(core.app.settingsDrag, x);
        core.commitHoverId("settings:control");
        return;
      }

      if (core.app.campaignView?.drag?.active) {
        const d = core.app.campaignView.drag;
        const dx = x - d.startX;
        const dy = y - d.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true;
        core.app.campaignView.panX = d.panX + dx;
        core.app.campaignView.panY = d.panY + dy;
        core.commitHoverId("");
        event.preventDefault?.();
        return;
      }

      if (core.app.scene === Scenes.GAME && core.app.gameplayStarted) {
        const mobileTouchActive = !!core.app.device?.isMobile && !!core.app.touch?.active;
        const mobileControlCfg = window.CONFIG?.MOBILE?.controls || {};
        const targetX = core.mapGameplayPointerX(x);
        core.app.state.hasPointerInput = true;
        core.app.state.podControlSpeed = mobileTouchActive
          ? Math.max(0.2, Number(mobileControlCfg.touchSpeed || 1.18))
          : (core.app.settings?.controls?.mouseSpeed ?? 1);
        core.app.input.targetX = targetX;

        if (mobileTouchActive) {
          core.app.touch.lastX = x;
          const follow = Math.max(0, Math.min(1, Number(mobileControlCfg.directTouchFollow ?? 0.68)));
          if (Number.isFinite(Number(core.app.state.pointerX))) {
            core.app.state.pointerX += (targetX - core.app.state.pointerX) * follow;
          } else {
            core.app.state.pointerX = targetX;
          }
          core.app.input.velocity = Number(core.app.input.velocity || 0) * 0.35;
        }
      }

      core.updateHover(x, y);
    
  });

  core.define("onPointerDown", function onPointerDown(event) {
      const { x, y } = core.getCanvasPos(event);

      /**
       * Debug-UI-Editor zuerst.
       */
      if (core.app.state?.debugMode) {
        if (window.BudDebug?.handlePointerDown?.(core.app, x, y, event)) return;
        if (core.isDebugEditClickLocked()) {
          core.clearPointerClickState();
          return;
        }
      }

      const settingsControlAtPointer = core.isSettingsScreen?.() ? core.findSettingControl(x, y) : null;
      const scrollArea = core.getActiveScrollArea(x, y);
      if (scrollArea && Math.max(0, Number(scrollArea.maxScroll || 0)) > 0 && !settingsControlAtPointer) {
        core.app.infoScrollDrag = {
          active: true,
          area: scrollArea,
          startY: y,
          lastY: y,
          moved: false,
          direct: true
        };
        event.preventDefault?.();
      } else {
        core.app.infoScrollDrag = null;
      }

      if (core.isSettingsScreen()) {
        if (core.hitRect(core.app.ui?.settingsClose, x, y)) {
          core.commitHoverId("settings:close");
        } else {
          core.refreshConnectedGamepads();
          const control = settingsControlAtPointer || core.findSettingControl(x, y);
          if (control?.type === "slider") {
            core.app.settingsDrag = control;
            core.applySliderFromPointer(control, x);
            core.commitHoverId(control.id || "settings:control");
          }
        }
      }

      core.startCampaignPan(event, x, y);

      if (core.app.scene === Scenes.PROFILE_CREATE && core.hitRect(core.app.ui?.profileCreateInput, x, y)) {
        core.setProfileCreateInputFocus?.(true);
        event.preventDefault?.();
        event.stopPropagation?.();
        return;
      }

      const accountField = core.getAccountFieldAtPoint?.(x, y) || "";
      if (accountField) {
        core.activateAccountDomField?.(accountField, { focus: true });
        event.preventDefault?.();
        return;
      }

      core.updateHover(x, y);
      core.app.pointer.downId = core.app.pointer.hoverId;
      if (core.app?.scene === Scenes.TITLE && core.app.pointer.downId) {
        core.app.ui = core.app.ui || {};
        core.app.ui.stickyMenuTooltip = { id: core.app.pointer.downId, until: ((global.performance && global.performance.now) ? global.performance.now() : Date.now()) + 2600 };
      }

      if (core.app.device.isMobile || event.pointerType === "touch") {
        core.app.touch.active = true;
        core.app.touch.lastX = x;
      }

      if (core.app.scene === Scenes.GAME && core.app.gameplayStarted) {
        const mobileTouchActive = !!core.app.device?.isMobile || event.pointerType === "touch";
        const mobileControlCfg = window.CONFIG?.MOBILE?.controls || {};
        if (mobileTouchActive && core.app.run?.active && !core.app.run?.paused && !core.app.run?.gameOver) {
          const now = performance.now();
          const windowMs = Math.max(180, Number(mobileControlCfg.doubleTapPauseMs || 320));
          const lastTapTs = Number(core.app.touch?.lastTapTs || 0);
          if (lastTapTs && now - lastTapTs <= windowMs) {
            core.playUiClickSfx?.();
            core.app.run.paused = true;
            core.app.run.quitConfirm = false;
            core.app.state ||= {};
            core.app.state.pauseMenuOpen = true;
            core.app.touch.lastTapTs = 0;
            event.preventDefault?.();
            return;
          }
          core.app.touch ||= {};
          core.app.touch.lastTapTs = now;
        }
        const targetX = core.mapGameplayPointerX(x);
        core.app.state.hasPointerInput = true;
        core.app.state.podControlSpeed = mobileTouchActive
          ? Math.max(0.2, Number(mobileControlCfg.touchSpeed || 1.18))
          : (core.app.settings?.controls?.mouseSpeed ?? 1);
        core.app.input.targetX = targetX;

        if (mobileTouchActive) {
          const follow = Math.max(0, Math.min(1, Number(mobileControlCfg.directTouchDownFollow ?? 0.92)));
          if (Number.isFinite(Number(core.app.state.pointerX))) {
            core.app.state.pointerX += (targetX - core.app.state.pointerX) * follow;
          } else {
            core.app.state.pointerX = targetX;
          }
          core.app.input.velocity = 0;
        }
      }
    
  });

})(window);
