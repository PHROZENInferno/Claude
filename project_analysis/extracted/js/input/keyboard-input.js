// input/keyboard-input.js - keyboard routing
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before keyboard-input.js");

  core.define("onKeyChange", function onKeyChange(event, pressed) {
      /**
       * Debug-Hotkeys nur bei Keydown an BudDebug geben.
       *
       * WICHTIG:
       * Keine eigene F3/ALT+P Schattenlogik mehr hier.
       * Sonst öffnen sich Debug-State und BudDebug-State auseinander.
       */
      if (pressed && window.BudDebug?.handleKeyDown?.(event, core.app)) {
        return;
      }

      if (pressed && event.code === "Escape") {
        const activeDialogId = String(core.app?.ui?.activeDialogId || "");
        const activeDialog = activeDialogId ? core.app.ui?.dialogs?.[activeDialogId] : null;
        if (activeDialog?.escapeCloses && core.closeActiveDialog(core.app)) {
          event.preventDefault();
          return;
        }
      }

      if (pressed && core.isPopupDialogScene() && (core.app.scene === Scenes.PROFILE_BIND || core.app.scene === Scenes.PROFILE_BIND_CODE || core.app.scene === Scenes.PROFILE_LOGIN)) {
        const dialog = core.app.accountDialog || (core.app.accountDialog = {});
        const field = core.app.accountInputActive || "";
        if (["email", "password", "identifier", "code"].includes(field)) {
          if (event.code === "Tab") {
            event.preventDefault();
            if (core.app.scene === Scenes.PROFILE_BIND) {
              const fields = core.getVisibleAccountDomFields?.() || ["password"];
              const idx = Math.max(0, fields.indexOf(field));
              core.app.accountInputActive = fields[(idx + 1) % fields.length] || "password";
            }
            else if (core.app.scene === Scenes.PROFILE_LOGIN) core.app.accountInputActive = field === "identifier" ? "password" : "identifier";
            else core.app.accountInputActive = "code";
            return;
          }
          if (event.code === "Enter") {
            event.preventDefault();
            if (core.app.scene === Scenes.PROFILE_BIND) core.startBindNow();
            else if (core.app.scene === Scenes.PROFILE_BIND_CODE) core.verifyBindCode();
            else if (core.app.scene === Scenes.PROFILE_LOGIN) core.loginAccountNow(core.renderer);
            return;
          }
          if (event.code === "Escape") {
            event.preventDefault();
            core.app.scene = core.app.scene === Scenes.PROFILE_LOGIN ? Scenes.PROFILE_SELECT : Scenes.PROFILE_CONFIRM;
            core.relayoutUI();
            return;
          }
          if (event.code === "Backspace") {
            event.preventDefault();
            dialog[field] = String(dialog[field] || "").slice(0, -1);
            dialog.error = "";
            return;
          }
          if (event.code === "Delete") {
            event.preventDefault();
            dialog[field] = "";
            dialog.error = "";
            return;
          }
          if (typeof event.key === "string" && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            const maxLen = field === "password" ? 72 : field === "code" ? 7 : 96;
            let ch = event.key;
            if (field === "code") ch = ch.replace(/\D/g, "");
            if (!ch) return;
            dialog[field] = String(dialog[field] || "" + "").concat(ch).slice(0, maxLen);
            if (field === "code") dialog[field] = dialog[field].replace(/\D/g, "").slice(0, 7);
            dialog.error = "";
            return;
          }
        }
      }

      if (pressed && core.app.scene === Scenes.PROFILE_CREATE && core.app.profileInputActive) {
        if (event.code === "Enter") {
          event.preventDefault();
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
          }
          return;
        }
        if (event.code === "Escape") {
          event.preventDefault();
          core.setProfileCreateInputFocus(false);
          return;
        }
        if (event.code === "Backspace") {
          event.preventDefault();
          core.app.profileCreateError = "";
          core.app.profileInputName = String(core.app.profileInputName || "").slice(0, -1);
          const input = core.ensureProfileNameDomInput();
          input.value = core.app.profileInputName;
          return;
        }
        if (event.code === "Delete") {
          event.preventDefault();
          core.app.profileCreateError = "";
          core.app.profileInputName = "";
          const input = core.ensureProfileNameDomInput();
          input.value = "";
          return;
        }
        if (typeof event.key === "string" && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          core.app.profileInputName = core.normalizeProfileNameInput(`${core.app.profileInputName || ""}${event.key}`);
          const input = core.ensureProfileNameDomInput();
          input.value = core.app.profileInputName;
          return;
        }
      }

      /**
       * Pause.
       *
       * ALT+P gehört der Debug Command Palette.
       * P ohne ALT darf Pause sein.
       */
      if (
        pressed &&
        !event.altKey &&
        (event.code === "Escape" || event.code === "KeyP") &&
        core.app.scene === Scenes.GAME &&
        core.app.gameplayStarted
      ) {
        event.preventDefault();
        core.app.run.paused = !core.app.run.paused;
        if (!core.app.run.paused) core.app.run.quitConfirm = false;
        core.updateCanvasCursorVisibility();
        return;
      }

      /**
       * Bewegungskeys.
       */
      core.app.input.keys[event.code] = pressed;

      core.app.input.left = Boolean(core.app.input.keys.ArrowLeft || core.app.input.keys.KeyA);
      core.app.input.right = Boolean(core.app.input.keys.ArrowRight || core.app.input.keys.KeyD);

      if (
        pressed &&
        (
          event.code === "ArrowLeft" ||
          event.code === "ArrowRight" ||
          event.code === "KeyA" ||
          event.code === "KeyD"
        )
      ) {
        core.app.state.hasPointerInput = true;
        core.app.state.podControlSpeed = core.app.settings?.controls?.keyboardSpeed ?? 1;
      }
    
  });

})(window);
