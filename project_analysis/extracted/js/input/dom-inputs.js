// input/dom-inputs.js - echte DOM-Inputs fuer mobile Account-/Profil-Felder
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before dom-inputs.js");

  const ACCOUNT_FIELDS = Object.freeze(["email", "identifier", "password", "code", "captchaAnswer"]);
  const ACCOUNT_FIELD_META = Object.freeze({
    email: {
      label: "E-Mail",
      placeholder: "E-Mail",
      rectKey: "profileAccountEmailInput",
      maxLength: 96,
      type: "email",
      inputMode: "email",
      autocomplete: "email",
      enterKeyHint: "next"
    },
    identifier: {
      label: "Name oder E-Mail",
      placeholder: "Name oder E-Mail",
      rectKey: "profileAccountIdentifierInput",
      maxLength: 96,
      type: "text",
      inputMode: "email",
      autocomplete: "username",
      enterKeyHint: "next"
    },
    password: {
      label: "Passwort",
      placeholder: "Passwort",
      rectKey: "profileAccountPasswordInput",
      maxLength: 72,
      type: "password",
      inputMode: "text",
      autocomplete: "current-password",
      enterKeyHint: "done"
    },
    code: {
      label: "Aktivierungscode",
      placeholder: "1234567",
      rectKey: "profileAccountCodeInput",
      maxLength: 7,
      type: "text",
      inputMode: "numeric",
      autocomplete: "one-time-code",
      enterKeyHint: "done",
      pattern: "[0-9]*"
    },
    captchaAnswer: {
      label: "Captcha Antwort",
      placeholder: "?",
      rectKey: "profileAccountCaptchaInput",
      maxLength: 2,
      type: "text",
      inputMode: "numeric",
      autocomplete: "off",
      enterKeyHint: "done",
      pattern: "[0-9]*"
    }
  });

  function getScenes() {
    return global.Scenes || {};
  }

  function safeDialog() {
    if (!core.app) return {};
    core.app.accountDialog ||= {};
    return core.app.accountDialog;
  }

  function sanitizeAccountValue(field, value) {
    const meta = ACCOUNT_FIELD_META[field] || {};
    let out = String(value || "");

    if (field === "code" || field === "captchaAnswer") {
      out = out.replace(/\D/g, "");
    } else if (field === "email") {
      out = out.replace(/[\r\n\t\s]/g, "").trim().toLowerCase();
    } else if (field === "identifier") {
      out = out.replace(/[\r\n\t]/g, " ").replace(/\s+/g, " ").trimStart();
    } else if (field === "password") {
      out = out.replace(/[\r\n]/g, "");
    }

    return out.slice(0, Number(meta.maxLength || 96));
  }

  function syncValueFromElement(field, input) {
    const dialog = safeDialog();
    const next = sanitizeAccountValue(field, input.value);
    dialog[field] = next;
    dialog.error = "";
    if (input.value !== next) input.value = next;
  }

  function focusElement(input) {
    if (!input) return;
    try {
      input.focus({ preventScroll: true });
    } catch (_) {
      input.focus();
    }

    try {
      const len = String(input.value || "").length;
      input.setSelectionRange(len, len);
    } catch (_) {}
  }

  function localizeAccountText(value, fallback = "") {
    const raw = String(value === undefined || value === null || value === "" ? fallback : value);
    try {
      return global.BCBSDCLanguage?.literal?.(raw) || raw;
    } catch (_) {
      return raw;
    }
  }

  function applyAccountInputMeta(input, field) {
    const meta = ACCOUNT_FIELD_META[field] || {};
    const scene = core.app?.scene;
    const scenes = getScenes();
    const bindMode = scene === scenes.PROFILE_BIND;
    const playerBindMode = bindMode && core.app?.accountDialog?.bindMethod !== "email_password";

    input.type = meta.type || "text";
    input.maxLength = Number(meta.maxLength || 96);
    input.inputMode = meta.inputMode || "text";
    input.autocomplete = field === "password" && bindMode ? "new-password" : (meta.autocomplete || "off");
    if (field === "email" && playerBindMode) input.autocomplete = "off";
    input.enterKeyHint = meta.enterKeyHint || "done";
    input.spellcheck = false;
    input.autocapitalize = "off";
    input.autocorrect = "off";
    const localizedLabel = localizeAccountText(meta.label, field);
    const localizedPlaceholder = localizeAccountText(meta.placeholder || meta.label || "", localizedLabel);
    input.setAttribute("aria-label", localizedLabel);
    input.placeholder = localizedPlaceholder;
    if (meta.pattern) input.setAttribute("pattern", meta.pattern);
    else input.removeAttribute("pattern");
  }

  function accountFormAction() {
    const scenes = getScenes();
    if (core.app?.scene === scenes.PROFILE_BIND) return core.startBindNow?.();
    if (core.app?.scene === scenes.PROFILE_BIND_CODE) return core.verifyBindCode?.();
    if (core.app?.scene === scenes.PROFILE_LOGIN) return core.loginAccountNow?.(core.renderer);
    return null;
  }

  core.define("getVisibleAccountDomFields", function getVisibleAccountDomFields() {
    const scenes = getScenes();
    switch (core.app?.scene) {
      case scenes.PROFILE_BIND:
        return (core.app?.accountDialog?.bindMethod === "email_password") ? ["email", "password"] : ["password"];
      case scenes.PROFILE_LOGIN:
        return ["identifier", "password"];
      case scenes.PROFILE_BIND_CODE:
        return ["code"];
      default:
        return [];
    }
  });

  core.define("getAccountDomFieldRect", function getAccountDomFieldRect(field) {
    const meta = ACCOUNT_FIELD_META[field] || null;
    if (!meta) return null;
    return core.app?.ui?.[meta.rectKey] || null;
  });

  core.define("getAccountFieldAtPoint", function getAccountFieldAtPoint(x, y) {
    const fields = core.getVisibleAccountDomFields();
    for (let i = fields.length - 1; i >= 0; i -= 1) {
      const field = fields[i];
      if (core.hitRect(core.getAccountDomFieldRect(field), x, y)) return field;
    }
    return "";
  });

  core.define("ensureAccountDomInputs", function ensureAccountDomInputs() {
    if (!document.body) return {};
    if (core.accountDomInputs) return core.accountDomInputs;

    const inputs = {};
    for (const field of ACCOUNT_FIELDS) {
      const input = document.createElement("input");
      input.className = "bc-dom-input bc-account-dom-input";
      input.dataset.bcField = field;
      applyAccountInputMeta(input, field);

      input.addEventListener("pointerdown", (event) => {
        core.activateAccountDomField(field, { focus: false });
        focusElement(input);
        event.stopPropagation();
      }, { passive: true });

      input.addEventListener("focus", () => {
        core.activateAccountDomField(field, { focus: false });
      });

      input.addEventListener("input", () => {
        syncValueFromElement(field, input);
      });

      input.addEventListener("keydown", (event) => {
        if (event.code === "Tab") {
          event.preventDefault();
          event.stopPropagation();
          core.focusNextAccountDomField(field);
          return;
        }

        if (event.code === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          syncValueFromElement(field, input);
          Promise.resolve(accountFormAction()).finally(() => core.syncAccountDomInputs?.(core.app, core.renderer));
          return;
        }

        if (event.code === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          const scenes = getScenes();
          core.hideAccountDomInputs?.();
          if (core.app.scene === scenes.PROFILE_LOGIN) {
            core.app.scene = scenes.PROFILE_SELECT;
            core.app.profiles = global.PlayerProfile?.loadProfiles?.() || core.app.profiles || [];
          } else if (core.app.scene === scenes.PROFILE_BIND_CODE) {
            core.app.scene = scenes.PROFILE_BIND;
            core.app.accountInputActive = "password";
          } else {
            core.app.scene = scenes.PROFILE_CONFIRM;
          }
          core.relayoutUI?.();
          return;
        }

        // Normale Texteingabe soll der Browser abwickeln; sie darf aber nicht
        // zusaetzlich vom globalen Canvas-Keyboard-Router verarbeitet werden.
        event.stopPropagation();
      });

      document.body.appendChild(input);
      inputs[field] = input;
    }

    core.accountDomInputs = inputs;
    return inputs;
  });

  core.define("hideAccountDomInputs", function hideAccountDomInputs() {
    const inputs = core.accountDomInputs || {};
    for (const input of Object.values(inputs)) {
      input.style.display = "none";
      input.disabled = true;
    }
  });

  core.define("syncAccountDomInputs", function syncAccountDomInputs(app = core.app, renderer = core.renderer) {
    if (!app || !renderer?.canvas || !document.body) return;

    const fields = core.getVisibleAccountDomFields();
    if (!fields.length) {
      core.hideAccountDomInputs?.();
      return;
    }

    const inputs = core.ensureAccountDomInputs();
    const canvasRect = renderer.canvas.getBoundingClientRect();
    const layoutW = Math.max(1, Number(renderer.layoutWidth || canvasRect.width || renderer.canvas.clientWidth || global.innerWidth || 1));
    const layoutH = Math.max(1, Number(renderer.layoutHeight || canvasRect.height || renderer.canvas.clientHeight || global.innerHeight || 1));
    const sx = canvasRect.width > 0 ? canvasRect.width / layoutW : 1;
    const sy = canvasRect.height > 0 ? canvasRect.height / layoutH : 1;
    const active = String(app.accountInputActive || fields[0] || "");
    const visible = new Set(fields);
    const dialog = safeDialog();

    for (const field of ACCOUNT_FIELDS) {
      const input = inputs[field];
      if (!input) continue;

      if (!visible.has(field)) {
        input.style.display = "none";
        input.disabled = true;
        continue;
      }

      const rect = core.getAccountDomFieldRect(field);
      if (!rect || rect.w <= 0 || rect.h <= 0) {
        input.style.display = "none";
        input.disabled = true;
        continue;
      }

      applyAccountInputMeta(input, field);
      const desiredValue = String(dialog[field] || "");
      if (document.activeElement !== input && input.value !== desiredValue) {
        input.value = desiredValue;
      }

      input.disabled = false;
      input.style.display = "block";
      input.style.left = `${Math.round(canvasRect.left + rect.x * sx)}px`;
      input.style.top = `${Math.round(canvasRect.top + rect.y * sy)}px`;
      input.style.width = `${Math.max(1, Math.round(rect.w * sx))}px`;
      input.style.height = `${Math.max(1, Math.round(rect.h * sy))}px`;
      const cssH = Math.max(1, Math.round(rect.h * sy));
      const fontPx = Math.max(16, Math.min(cssH - 8, Math.round((rect.h < 46 ? 16 : 18) * sy)));
      input.style.fontSize = `${fontPx}px`;
      input.style.lineHeight = `${cssH}px`;
      input.style.paddingTop = "0px";
      input.style.paddingBottom = "0px";
      input.style.paddingLeft = `${Math.max(10, Math.round(16 * sx))}px`;
      input.style.paddingRight = `${Math.max(10, Math.round(16 * sx))}px`;
      input.style.textAlign = "left";
      input.dataset.active = active === field ? "1" : "0";
    }
  });

  core.define("activateAccountDomField", function activateAccountDomField(field, options = {}) {
    const fields = core.getVisibleAccountDomFields();
    if (!fields.includes(field)) return false;

    core.app.accountInputActive = field;
    core.syncAccountDomInputs(core.app, core.renderer);

    if (options.focus !== false) {
      const input = core.accountDomInputs?.[field] || core.ensureAccountDomInputs()?.[field];
      if (input && !input.disabled) {
        focusElement(input);
      }
    }

    return true;
  });

  core.define("focusNextAccountDomField", function focusNextAccountDomField(currentField) {
    const fields = core.getVisibleAccountDomFields();
    if (!fields.length) return;
    const currentIndex = Math.max(0, fields.indexOf(currentField));
    const next = fields[(currentIndex + 1) % fields.length];
    core.activateAccountDomField(next, { focus: true });
  });


  function sanitizeSocialSearchValue(value) {
    return String(value || "")
      .replace(/[\r\n\t]/g, " ")
      .replace(/\s+/g, " ")
      .trimStart()
      .slice(0, 48);
  }

  function socialSearchPlaceholder() {
    try {
      return global.BCBSDCLanguage?.literal?.("Spieler suchen") || "Spieler suchen";
    } catch (_) {
      return "Spieler suchen";
    }
  }

  core.define("ensureSocialSearchDomInput", function ensureSocialSearchDomInput() {
    if (core.socialSearchDomInput && document.body && document.body.contains(core.socialSearchDomInput)) return core.socialSearchDomInput;
    const input = document.createElement("input");
    input.type = "text";
    input.className = "bc-dom-input bc-social-search-dom-input";
    input.autocapitalize = "none";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.maxLength = 48;
    input.enterKeyHint = "search";
    input.inputMode = "search";
    input.setAttribute("aria-label", socialSearchPlaceholder());
    input.placeholder = socialSearchPlaceholder();
    input.style.display = "none";
    input.style.position = "fixed";
    input.style.zIndex = "76";
    input.style.pointerEvents = "auto";
    input.style.touchAction = "manipulation";
    input.disabled = true;

    input.addEventListener("pointerdown", (event) => {
      core.activateSocialSearchDomInput?.({ focus: false });
      event.stopPropagation();
    }, { passive: true });

    input.addEventListener("focus", () => {
      if (core.app?.scene === getScenes().PROFILE_MESSAGES && core.app?.socialView?.box === "search") {
        core.app.socialSearchInputActive = true;
      }
      input.dataset.active = "1";
    });

    input.addEventListener("blur", () => {
      if (core.app) core.app.socialSearchInputActive = false;
      input.dataset.active = "0";
    });

    input.addEventListener("input", () => {
      if (!core.app) return;
      core.app.socialView = core.app.socialView || {};
      const clean = sanitizeSocialSearchValue(input.value);
      core.app.socialView.searchInput = clean;
      core.app.socialView.error = "";
      if (input.value !== clean) input.value = clean;
    });

    input.addEventListener("keydown", (event) => {
      if (core.app?.scene !== getScenes().PROFILE_MESSAGES || core.app?.socialView?.box !== "search") return;
      if (event.code === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        core.app.socialView.searchInput = sanitizeSocialSearchValue(input.value || core.app.socialView.searchInput || "");
        Promise.resolve(core.submitSocialSearchFromInput?.(core.app.socialView.searchInput)).finally(() => core.syncSocialSearchDomInput?.(core.app, core.renderer));
        return;
      }
      if (event.code === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        try { input.blur(); } catch (_) {}
        return;
      }
      event.stopPropagation();
    });

    document.body.appendChild(input);
    core.socialSearchDomInput = input;
    return input;
  });

  core.define("hideSocialSearchDomInput", function hideSocialSearchDomInput() {
    const input = core.socialSearchDomInput;
    if (!input) return;
    input.style.display = "none";
    input.disabled = true;
    input.dataset.active = "0";
    if (core.app) core.app.socialSearchInputActive = false;
  });

  core.define("syncSocialSearchDomInput", function syncSocialSearchDomInput(app = core.app, renderer = core.renderer) {
    if (!document.body || !app || !renderer?.canvas) return;
    const scenes = getScenes();
    const rect = app.scene === scenes.PROFILE_MESSAGES && app.socialView?.box === "search" ? app.ui?.socialSearchInput : null;
    if (!rect || !(rect.w > 0) || !(rect.h > 0)) {
      core.hideSocialSearchDomInput?.();
      return;
    }

    const input = core.ensureSocialSearchDomInput();
    const canvasRect = renderer.canvas.getBoundingClientRect();
    const layoutW = Math.max(1, Number(renderer.layoutWidth || canvasRect.width || renderer.canvas.clientWidth || global.innerWidth || 1));
    const layoutH = Math.max(1, Number(renderer.layoutHeight || canvasRect.height || renderer.canvas.clientHeight || global.innerHeight || 1));
    const sx = canvasRect.width > 0 ? canvasRect.width / layoutW : 1;
    const sy = canvasRect.height > 0 ? canvasRect.height / layoutH : 1;
    const desiredValue = String(app.socialView?.searchInput ?? app.socialView?.searchQuery ?? "");

    input.disabled = false;
    input.style.display = "block";
    input.style.left = `${Math.round(canvasRect.left + rect.x * sx)}px`;
    input.style.top = `${Math.round(canvasRect.top + rect.y * sy)}px`;
    input.style.width = `${Math.max(1, Math.round(rect.w * sx))}px`;
    input.style.height = `${Math.max(1, Math.round(rect.h * sy))}px`;
    const cssH = Math.max(1, Math.round(rect.h * sy));
    const fontPx = Math.max(16, Math.min(cssH - 8, Math.round((rect.h < 44 ? 16 : 18) * sy)));
    input.style.fontSize = `${fontPx}px`;
    input.style.lineHeight = `${cssH}px`;
    input.style.paddingTop = "0px";
    input.style.paddingBottom = "0px";
    input.style.paddingLeft = `${Math.max(10, Math.round(16 * sx))}px`;
    input.style.paddingRight = `${Math.max(10, Math.round(16 * sx))}px`;
    input.style.textAlign = "left";
    input.placeholder = socialSearchPlaceholder();
    input.setAttribute("aria-label", socialSearchPlaceholder());
    input.dataset.active = app.socialSearchInputActive ? "1" : "0";
    if (document.activeElement !== input && input.value !== desiredValue) input.value = desiredValue;
  });

  core.define("activateSocialSearchDomInput", function activateSocialSearchDomInput(options = {}) {
    if (!core.app || core.app.scene !== getScenes().PROFILE_MESSAGES || core.app.socialView?.box !== "search") return false;
    core.app.socialSearchInputActive = true;
    const input = core.ensureSocialSearchDomInput();
    core.syncSocialSearchDomInput?.(core.app, core.renderer);
    if (options.focus !== false && input && !input.disabled) {
      try { input.focus({ preventScroll: true }); } catch (_) { input.focus(); }
      try {
        const len = String(input.value || "").length;
        input.setSelectionRange(len, len);
      } catch (_) {}
    }
    return true;
  });

})(window);
