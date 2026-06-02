/**
 * ui/dialogs.js
 * -----------------------------------------------------------------------------
 * Responsive Dialog-/Profil-Layout fuer Canvas-UI.
 *
 * Phase 7 zieht Dialoggeometrie aus layout.js heraus. Dadurch bleiben
 * Menue-Layout und Project-Rect-Helfer schlank, waehrend Profil-, Account- und
 * kuenftige Settings-Dialoge an einer fachlich passenden Stelle gepflegt werden.
 */
(function attachDialogLayout(global) {
  "use strict";

  const UI = global.UI;
  if (!UI) throw new Error("UI must be loaded before dialogs.js");

  Object.assign(UI, {
    /**
     * Haupteinstieg fuer alle Dialoglayouts. Aktuell delegiert er auf das
     * Profil-/Account-Layout; Settings-Dialoge koennen hier ohne layout.js-Edit
     * ergaenzt werden.
     */
    updateDialogLayout(width, height, app, context = {}) {
      this.updateProfileDialogLayout(width, height, app, context);
      return app?.ui || null;
    },

    /**
     * Berechnet Profil-, Profil-Erstellen-, Login-/Bind- und Stats-Controls.
     * Die Methode verwendet die bereits vom Menue-Layout gelieferten Config-
     * Fallbacks, kann aber auch direkt mit this.getConfig() arbeiten.
     */
    updateProfileDialogLayout(width, height, app, context = {}) {
      const cfg = context.ui ? context : this.getConfig();
      const ui = cfg.ui || {};
      const layoutDialog = context.layoutDialog || ui.profileDialog || {};
      const layoutBack = context.layoutBack || ui.backButton || {};
      app && (app.ui = app.ui || {});
        if (app) {
          const prevProfileUi = {
            profileDialog: app.ui?.profileDialog || null,
            profileBack: app.ui?.profileBack || null,
            profileNew: app.ui?.profileNew || null,
            profileLogin: app.ui?.profileLogin || null,
            profileCreateInput: app.ui?.profileCreateInput || null,
            profileCreateStart: app.ui?.profileCreateStart || null,
            profileConfirmPlay: app.ui?.profileConfirmPlay || null,
            profileBind: app.ui?.profileBind || null,
            profileConfirmBack: app.ui?.profileConfirmBack || null,
            profileAccountIdentifierInput: app.ui?.profileAccountIdentifierInput || null,
            profileAccountEmailInput: app.ui?.profileAccountEmailInput || null,
            profileAccountPasswordInput: app.ui?.profileAccountPasswordInput || null,
            profileAccountCodeInput: app.ui?.profileAccountCodeInput || null,
            profileAccountCaptchaInput: app.ui?.profileAccountCaptchaInput || null,
            profileAccountCaptchaImage: app.ui?.profileAccountCaptchaImage || null,
            profileAccountCaptchaRefresh: app.ui?.profileAccountCaptchaRefresh || null,
            profileAccountOk: app.ui?.profileAccountOk || null,
            profileAccountBack: app.ui?.profileAccountBack || null,
            profileAccountResend: app.ui?.profileAccountResend || null,
            profileAccountBindPlayerMode: app.ui?.profileAccountBindPlayerMode || null,
            profileAccountBindEmailMode: app.ui?.profileAccountBindEmailMode || null,
            profileClose: app.ui?.profileClose || null
          };

          const dialogMaxW = layoutDialog.maxW ?? 620;
          const dialogMaxH = layoutDialog.maxH ?? 430;
          const dialogWidthFactor = layoutDialog.widthFactor ?? 0.88;
          const dialogHeightFactor = layoutDialog.heightFactor ?? 0.68;
          const nativeSafe = this.getSafeAreaInsets?.(app) || { top: 0, right: 0, bottom: 0, left: 0 };
          const safeLeftInset = Math.max(0, Math.round(Number(nativeSafe.left || 0)));
          const safeRightInset = Math.max(0, Math.round(Number(nativeSafe.right || 0)));
          const safeContentW = Math.max(1, width - safeLeftInset - safeRightInset);
          const dialogUsableW = Math.max(1, safeContentW - 16);

          /**
           * Mobile-Safe-Area für Profile-Popups.
           *
           * Der globale Zurück-Button sitzt bei Menüseiten unten. Auch wenn
           * Profile-Szenen ihn nicht aktiv zeichnen, bleibt unten bewusst Reserve,
           * damit Dialoge auf kleinen Displays nicht in diese Bedienzone laufen.
           * Das verhindert Überlagerungen zwischen Popup, Back-Controls und
           * Browser-/Touch-Rändern auf Mobile-Geräten.
           */
          const safeTop = Math.round(Math.max(12, Number(nativeSafe.top || 0) + Math.min(34, height * 0.045)));
          const isProfileOverlayScene = app.scene === Scenes.PROFILE_SELECT
            || app.scene === Scenes.PROFILE_CREATE
            || app.scene === Scenes.PROFILE_CONFIRM
            || app.scene === Scenes.PROFILE_BIND
            || app.scene === Scenes.PROFILE_BIND_CODE
            || app.scene === Scenes.PROFILE_LOGIN;
          const isAccountOverlayScene = app.scene === Scenes.PROFILE_BIND
            || app.scene === Scenes.PROFILE_BIND_CODE
            || app.scene === Scenes.PROFILE_LOGIN;

          const safeBottom = Math.round(
            isProfileOverlayScene
              ? Math.max(12, Number(nativeSafe.bottom || 0) + Math.min(44, height * 0.06))
              : Math.max(18, Number(nativeSafe.bottom || 0) + Math.min(92, (layoutBack.h || 56) + (layoutBack.bottom ?? 18) + 12))
          );
          const availableDialogH = Math.max(220, height - safeTop - safeBottom);

          const dialogW = Math.min(dialogMaxW, dialogUsableW, Math.max(Math.min(240, dialogUsableW), safeContentW * dialogWidthFactor));
          const minDialogH = isAccountOverlayScene ? Math.min(420, Math.max(360, availableDialogH)) : 260;
          const targetDialogH = Math.max(minDialogH, height * (isAccountOverlayScene ? Math.max(dialogHeightFactor, 0.78) : dialogHeightFactor));
          const dialogH = Math.min(isAccountOverlayScene ? Math.max(dialogMaxH, 500) : dialogMaxH, availableDialogH, targetDialogH);
          const dialogY = Math.max(
            safeTop,
            Math.min(
              Math.round(height * 0.5 - dialogH / 2),
              Math.max(safeTop, height - safeBottom - dialogH)
            )
          );

          app.ui.profileDialog = {
            x: Math.round(safeLeftInset + safeContentW * 0.5 - dialogW / 2),
            y: Math.round(dialogY),
            w: Math.round(dialogW),
            h: Math.round(dialogH)
          };

          const d = app.ui.profileDialog;

          /**
           * Untere Dialogbutton-Zeile.
           *
           * Auf Desktop bleiben die Buttons breit und ruhig. Auf Mobile werden
           * Padding und Höhe reduziert, damit der Dialog nicht mehr zu hoch wird
           * und keine Back-Controls überdeckt.
           */
          const compactDialog = d.h < 360 || width < 520;
          const isAccountScene = app.scene === Scenes.PROFILE_BIND || app.scene === Scenes.PROFILE_BIND_CODE || app.scene === Scenes.PROFILE_LOGIN;
          const mobileProfileActions = compactDialog || d.w < 430 || app.device?.isMobile || app.isMobile;
          const dialogPadX = compactDialog ? 20 : 32;
          const dialogButtonGap = compactDialog ? 10 : 14;
          const dialogButtonH = compactDialog ? (isAccountScene ? 36 : 40) : (isAccountScene ? 42 : 46);
          const dialogButtonY = d.y + d.h - dialogButtonH - (compactDialog ? (isAccountScene ? 26 : 18) : (isAccountScene ? 34 : 26));
          const dialogFullW = Math.round(d.w - dialogPadX * 2);
          const dialogHalfW = Math.round((d.w - dialogPadX * 2 - dialogButtonGap) / 2);

          /**
           * Mobile: Profileinstieg als gestapelte Vollbreiten-Controls.
           * Dadurch brechen CREATE/SELECT/LOGIN-Texte nicht mehr aus und der
           * Null-Profil-Fall bietet sauber Login oder neuen Player an.
           */
          if (mobileProfileActions) {
            app.ui.profileBack = { x: d.x + dialogPadX, y: dialogButtonY, w: dialogFullW, h: dialogButtonH };
            app.ui.profileNew = { x: d.x + dialogPadX, y: dialogButtonY - dialogButtonH - dialogButtonGap, w: dialogFullW, h: dialogButtonH };
            app.ui.profileLogin = { x: d.x + dialogPadX, y: dialogButtonY - (dialogButtonH + dialogButtonGap) * 2, w: dialogFullW, h: dialogButtonH };
            // 1.9.8 hotfix-r26: hard floor for stacked profile buttons so login
            // cannot collide with the dialog header on very small viewports
            // (e.g. 320x568 with all three buttons + account form visible).
            const stackedMinY = d.y + Math.round(d.h * 0.18);
            if (app.ui.profileLogin.y < stackedMinY) app.ui.profileLogin.y = stackedMinY;
            if (app.ui.profileNew.y < stackedMinY + dialogButtonH + dialogButtonGap) {
              app.ui.profileNew.y = stackedMinY + dialogButtonH + dialogButtonGap;
            }
            if (app.ui.profileBack.y < stackedMinY + (dialogButtonH + dialogButtonGap) * 2) {
              app.ui.profileBack.y = stackedMinY + (dialogButtonH + dialogButtonGap) * 2;
            }
          } else {
            app.ui.profileBack = { x: d.x + dialogPadX, y: dialogButtonY, w: dialogHalfW, h: dialogButtonH };
            app.ui.profileNew = { x: d.x + dialogPadX + dialogHalfW + dialogButtonGap, y: dialogButtonY, w: dialogHalfW, h: dialogButtonH };
            app.ui.profileLogin = { x: Math.round(d.x + d.w * 0.5 - dialogHalfW * 0.5), y: dialogButtonY - dialogButtonH - dialogButtonGap, w: dialogHalfW, h: dialogButtonH };
          }

          /**
           * Eingabe-/Pseudo-Input-Rechteck für Profilnamen.
           */
          const inputPadX = compactDialog ? Math.max(20, Math.min(28, d.w * 0.075)) : 48;
          const inputH = compactDialog ? 46 : 54;
          app.ui.profileCreateInput = {
            x: d.x + inputPadX,
            y: Math.round(d.y + Math.min(150, d.h * 0.38)),
            w: d.w - inputPadX * 2,
            h: inputH
          };

          /**
           * Button: neues Profil bestätigen/starten.
           */
          app.ui.profileCreateStart = {
            x: mobileProfileActions ? d.x + dialogPadX : d.x + dialogPadX + dialogHalfW + dialogButtonGap,
            y: mobileProfileActions ? dialogButtonY - dialogButtonH - dialogButtonGap : dialogButtonY,
            w: mobileProfileActions ? dialogFullW : dialogHalfW,
            h: dialogButtonH
          };

          /**
           * Button: mit ausgewähltem Profil spielen.
           */
          app.ui.profileConfirmPlay = {
            x: d.x + inputPadX,
            y: Math.round(d.y + d.h - (compactDialog ? 106 : 124)),
            w: d.w - inputPadX * 2,
            h: compactDialog ? 42 : 50
          };

          app.ui.profileBind = {
            x: Math.round(d.x + d.w * 0.5 - dialogHalfW * 0.5),
            y: Math.round(app.ui.profileConfirmPlay.y - (compactDialog ? 48 : 56)),
            w: dialogHalfW,
            h: dialogButtonH
          };

          const formInputH = compactDialog ? 40 : 46;
          const formGap = compactDialog ? 8 : 10;
          const formTop = Math.round(d.y + (compactDialog ? 74 : 102));
          const isLoginScene = app.scene === Scenes.PROFILE_LOGIN;
          // 1.9.7: Login-Hinweistext und DOM-Input-Zone trennen.
          const loginFormTop = Math.round(d.y + (compactDialog ? 104 : 132));
          const bindToggleH = compactDialog ? 28 : 34;
          const bindToggleGap = compactDialog ? 6 : 8;
          const bindToggleW = Math.floor((d.w - inputPadX * 2 - bindToggleGap) / 2);
          const bindInputTop = formTop + bindToggleH + formGap;
          const accountPasswordTop = isLoginScene ? loginFormTop + formInputH + formGap : bindInputTop + formInputH + formGap;
          app.ui.profileAccountBindPlayerMode = { x: d.x + inputPadX, y: formTop, w: bindToggleW, h: bindToggleH };
          app.ui.profileAccountBindEmailMode = { x: d.x + inputPadX + bindToggleW + bindToggleGap, y: formTop, w: bindToggleW, h: bindToggleH };
          app.ui.profileAccountIdentifierInput = { x: d.x + inputPadX, y: isLoginScene ? loginFormTop : formTop, w: d.w - inputPadX * 2, h: formInputH };
          app.ui.profileAccountEmailInput = { x: d.x + inputPadX, y: bindInputTop, w: d.w - inputPadX * 2, h: formInputH };
          app.ui.profileAccountPasswordInput = { x: d.x + inputPadX, y: accountPasswordTop, w: d.w - inputPadX * 2, h: formInputH };
          app.ui.profileAccountCodeInput = { x: d.x + inputPadX, y: formTop + Math.round(formInputH * 0.72), w: d.w - inputPadX * 2, h: formInputH };
          const captchaTop = bindInputTop + formInputH * 2 + formGap * 2;
          const captchaH = compactDialog ? 36 : 34;
          const captchaFullW = Math.max(1, d.w - inputPadX * 2);
          const captchaRefreshW = compactDialog ? 38 : 44;
          const captchaStacked = compactDialog || captchaFullW < 430;
          if (captchaStacked) {
            // 1.9.7: Captcha-Stack bleibt ueber der Buttonzone; kein Ueberlaufen
            // in OK/BACK bei niedrigen Mobile-Viewports.
            const capBottomLimit = Math.max(captchaTop + captchaH * 2 + formGap, dialogButtonY - dialogButtonH - dialogButtonGap - (compactDialog ? 8 : 12));
            const maxCapImgH = Math.max(captchaH, capBottomLimit - captchaTop - captchaH - formGap);
            const capImgH = Math.max(captchaH, Math.min(compactDialog ? 52 : 82, Math.round(captchaFullW * (compactDialog ? 0.18 : 0.30)), maxCapImgH));
            const captchaInputW = Math.max(72, captchaFullW - captchaRefreshW - formGap);
            app.ui.profileAccountCaptchaImage = { x: d.x + inputPadX, y: captchaTop, w: captchaFullW, h: capImgH };
            app.ui.profileAccountCaptchaInput = { x: d.x + inputPadX, y: captchaTop + capImgH + formGap, w: captchaInputW, h: captchaH };
            app.ui.profileAccountCaptchaRefresh = { x: d.x + inputPadX + captchaInputW + formGap, y: captchaTop + capImgH + formGap, w: captchaRefreshW, h: captchaH };
          } else {
            const captchaImageW = Math.min(Math.round(captchaFullW * 0.58), 230);
            const captchaInputW = Math.max(72, captchaFullW - captchaImageW - formGap - captchaRefreshW - formGap);
            app.ui.profileAccountCaptchaImage = { x: d.x + inputPadX, y: captchaTop, w: captchaImageW, h: captchaH };
            app.ui.profileAccountCaptchaInput = { x: d.x + inputPadX + captchaImageW + formGap, y: captchaTop, w: captchaInputW, h: captchaH };
            app.ui.profileAccountCaptchaRefresh = { x: app.ui.profileAccountCaptchaInput.x + captchaInputW + formGap, y: captchaTop, w: captchaRefreshW, h: captchaH };
          }
          const accountButtonsStacked = compactDialog || d.w < 430;
          app.ui.profileAccountOk = accountButtonsStacked
            ? { x: d.x + dialogPadX, y: dialogButtonY - dialogButtonH - dialogButtonGap, w: dialogFullW, h: dialogButtonH }
            : { x: d.x + dialogPadX + dialogHalfW + dialogButtonGap, y: dialogButtonY, w: dialogHalfW, h: dialogButtonH };
          app.ui.profileAccountBack = accountButtonsStacked
            ? { x: d.x + dialogPadX, y: dialogButtonY, w: dialogFullW, h: dialogButtonH }
            : { x: d.x + dialogPadX, y: dialogButtonY, w: dialogHalfW, h: dialogButtonH };
          app.ui.profileAccountResend = { x: d.x + inputPadX, y: dialogButtonY - dialogButtonH - dialogButtonGap, w: d.w - inputPadX * 2, h: dialogButtonH };

          /**
           * Button: Profilbestätigung abbrechen.
           */
          app.ui.profileConfirmBack = {
            x: d.x + inputPadX,
            y: Math.round(d.y + d.h - (compactDialog ? 58 : 66)),
            w: d.w - inputPadX * 2,
            h: compactDialog ? 38 : 44
          };

          /**
           * Button: zurück von der Player-Stats-Seite ins Play-Untermenü.
           */
          const statsBackW = Math.min(230, Math.max(168, width * 0.42));
          const statsBackH = width < 520 || height < 520 ? 46 : 56;
          app.ui.profileStatsBack = {
            x: Math.round(width * 0.5 - statsBackW / 2),
            y: Math.round(height - statsBackH - 14),
            w: Math.round(statsBackW),
            h: statsBackH
          };

          const closeSize = compactDialog ? 38 : 34;
          app.ui.profileClose = {
            x: Math.round(d.x + d.w - closeSize - (compactDialog ? 10 : 14)),
            y: Math.round(d.y + (compactDialog ? 10 : 14)),
            w: closeSize,
            h: closeSize
          };

          this.applyFixedProjectRect(app.ui.profileDialog, "ui.profileDialog");
          this.applyFixedProjectRect(app.ui.profileBack, "ui.profileBack");
          this.applyFixedProjectRect(app.ui.profileNew, "ui.profileNew");
          this.applyFixedProjectRect(app.ui.profileLogin, "ui.profileLogin");
          this.applyFixedProjectRect(app.ui.profileCreateInput, "ui.profileCreateInput");
          this.applyFixedProjectRect(app.ui.profileCreateStart, "ui.profileCreateStart");
          this.applyFixedProjectRect(app.ui.profileConfirmPlay, "ui.profileConfirmPlay");
          this.applyFixedProjectRect(app.ui.profileBind, "ui.profileBind");
          this.applyFixedProjectRect(app.ui.profileConfirmBack, "ui.profileConfirmBack");
          this.applyFixedProjectRect(app.ui.profileAccountIdentifierInput, "ui.profileAccountIdentifierInput");
          this.applyFixedProjectRect(app.ui.profileAccountEmailInput, "ui.profileAccountEmailInput");
          this.applyFixedProjectRect(app.ui.profileAccountPasswordInput, "ui.profileAccountPasswordInput");
          this.applyFixedProjectRect(app.ui.profileAccountCodeInput, "ui.profileAccountCodeInput");
          this.applyFixedProjectRect(app.ui.profileAccountCaptchaInput, "ui.profileAccountCaptchaInput");
          this.applyFixedProjectRect(app.ui.profileAccountCaptchaImage, "ui.profileAccountCaptchaImage");
          this.applyFixedProjectRect(app.ui.profileAccountCaptchaRefresh, "ui.profileAccountCaptchaRefresh");
          this.applyFixedProjectRect(app.ui.profileAccountOk, "ui.profileAccountOk");
          this.applyFixedProjectRect(app.ui.profileAccountBack, "ui.profileAccountBack");
          this.applyFixedProjectRect(app.ui.profileAccountResend, "ui.profileAccountResend");
          this.applyFixedProjectRect(app.ui.profileAccountBindPlayerMode, "ui.profileAccountBindPlayerMode");
          this.applyFixedProjectRect(app.ui.profileAccountBindEmailMode, "ui.profileAccountBindEmailMode");
          this.applyFixedProjectRect(app.ui.profileStatsBack, "ui.profileStatsBack");
          this.applyFixedProjectRect(app.ui.profileClose, "ui.profileClose");

          this.applyDebugLockedRect(app.ui.profileDialog, prevProfileUi.profileDialog, "ui.profileDialog");
          this.applyDebugLockedRect(app.ui.profileBack, prevProfileUi.profileBack, "ui.profileBack");
          this.applyDebugLockedRect(app.ui.profileNew, prevProfileUi.profileNew, "ui.profileNew");
          this.applyDebugLockedRect(app.ui.profileLogin, prevProfileUi.profileLogin, "ui.profileLogin");
          this.applyDebugLockedRect(app.ui.profileCreateInput, prevProfileUi.profileCreateInput, "ui.profileCreateInput");
          this.applyDebugLockedRect(app.ui.profileCreateStart, prevProfileUi.profileCreateStart, "ui.profileCreateStart");
          this.applyDebugLockedRect(app.ui.profileConfirmPlay, prevProfileUi.profileConfirmPlay, "ui.profileConfirmPlay");
          this.applyDebugLockedRect(app.ui.profileBind, prevProfileUi.profileBind, "ui.profileBind");
          this.applyDebugLockedRect(app.ui.profileConfirmBack, prevProfileUi.profileConfirmBack, "ui.profileConfirmBack");
          this.applyDebugLockedRect(app.ui.profileAccountIdentifierInput, prevProfileUi.profileAccountIdentifierInput, "ui.profileAccountIdentifierInput");
          this.applyDebugLockedRect(app.ui.profileAccountEmailInput, prevProfileUi.profileAccountEmailInput, "ui.profileAccountEmailInput");
          this.applyDebugLockedRect(app.ui.profileAccountPasswordInput, prevProfileUi.profileAccountPasswordInput, "ui.profileAccountPasswordInput");
          this.applyDebugLockedRect(app.ui.profileAccountCodeInput, prevProfileUi.profileAccountCodeInput, "ui.profileAccountCodeInput");
          this.applyDebugLockedRect(app.ui.profileAccountCaptchaInput, prevProfileUi.profileAccountCaptchaInput, "ui.profileAccountCaptchaInput");
          this.applyDebugLockedRect(app.ui.profileAccountCaptchaImage, prevProfileUi.profileAccountCaptchaImage, "ui.profileAccountCaptchaImage");
          this.applyDebugLockedRect(app.ui.profileAccountCaptchaRefresh, prevProfileUi.profileAccountCaptchaRefresh, "ui.profileAccountCaptchaRefresh");
          this.applyDebugLockedRect(app.ui.profileAccountOk, prevProfileUi.profileAccountOk, "ui.profileAccountOk");
          this.applyDebugLockedRect(app.ui.profileAccountBack, prevProfileUi.profileAccountBack, "ui.profileAccountBack");
          this.applyDebugLockedRect(app.ui.profileAccountResend, prevProfileUi.profileAccountResend, "ui.profileAccountResend");
          this.applyDebugLockedRect(app.ui.profileAccountBindPlayerMode, prevProfileUi.profileAccountBindPlayerMode, "ui.profileAccountBindPlayerMode");
          this.applyDebugLockedRect(app.ui.profileAccountBindEmailMode, prevProfileUi.profileAccountBindEmailMode, "ui.profileAccountBindEmailMode");
          this.applyDebugLockedRect(app.ui.profileClose, prevProfileUi.profileClose, "ui.profileClose");

          app.ui.profileBack.id = "profile:back";
          app.ui.profileNew.id = "profile:new";
          app.ui.profileLogin.id = "profile:login";
          app.ui.profileCreateStart.id = "profile:create";
          app.ui.profileConfirmPlay.id = "profile:confirm:play";
          app.ui.profileBind.id = "profile:bind";
          app.ui.profileConfirmBack.id = "profile:confirm:back";
          app.ui.profileAccountIdentifierInput.id = "profile:account:identifier";
          app.ui.profileAccountEmailInput.id = "profile:account:email";
          app.ui.profileAccountPasswordInput.id = "profile:account:password";
          app.ui.profileAccountCodeInput.id = "profile:account:code";
          app.ui.profileAccountCaptchaInput.id = "profile:account:captcha";
          app.ui.profileAccountCaptchaImage.id = "profile:account:captcha:image";
          app.ui.profileAccountCaptchaRefresh.id = "profile:account:captcha:refresh";
          app.ui.profileAccountOk.id = "profile:account:ok";
          app.ui.profileAccountBack.id = "profile:account:back";
          app.ui.profileAccountResend.id = "profile:account:resend";
          app.ui.profileAccountBindPlayerMode.id = "profile:account:bind:player";
          app.ui.profileAccountBindEmailMode.id = "profile:account:bind:email";
          app.ui.profileStatsBack.id = "profile:stats:back";
          app.ui.profileClose.id = "profile:close";
          app.ui.profileClose.label = "X";
        }

      return app?.ui?.profileDialog || null;
    }
  });
})(window);
