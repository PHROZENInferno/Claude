/**
 * render/render-menu-screens.js
 * -----------------------------------------------------------------------------
 * Error-, Title- und Submenu-Screens.
 *
 * Phase 6 Screen-Renderer-Split: Diese Datei erweitert Renderer.prototype mit
 * einer fachlich abgegrenzten Screen-Gruppe. Die Render-Pipeline ruft weiterhin
 * dieselben Methodennamen auf.
 */
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-menu-screens.js");

Renderer.prototype.renderError = function renderError(app) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: canvas.width, height: canvas.height };
    const canvasW = Math.max(1, Number(size.width || canvas.width));
    const canvasH = Math.max(1, Number(size.height || canvas.height));

    ctx.fillStyle = "#120000";
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.fillStyle = "#ff8080";
    ctx.font = "700 22px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("JS RUNTIME ERROR", canvasW * 0.5, canvasH * 0.42);

    ctx.font = "16px Arial";
    ctx.fillText(
      String(app.errorMessage || "Unknown error"),
      canvasW * 0.5,
      canvasH * 0.5
    );
  };

Renderer.prototype.drawProfileTopButton = function drawProfileTopButton(app) {
    const btn = app.ui?.profileTopButton || UI.profileTopButton;
    if (!btn || btn.visible === false) return;
    if (typeof UI.shouldShowProfileTopButton === "function" && !UI.shouldShowProfileTopButton(app)) return;
    const state =
      app.pointer.downId === btn.id
        ? "hit"
        : app.pointer.hoverId === btn.id
          ? "hover"
          : "normal";
    this.updateGateButtonVisualState?.(
      btn,
      app.pointer.hoverId === btn.id,
      app.pointer.downId === btn.id
    );

    const ctx = this.ctx;
    const x = btn.x;
    const y = btn.y;
    const w = btn.w;
    const h = btn.h;
    const isHover = state === "hover";
    const isHit = state === "hit";
    const iconOnly = !!btn.iconOnly || w <= h * 1.35;
    const radius = iconOnly ? Math.round(Math.min(w, h) * 0.5) : Math.max(8, Math.min(14, Math.round(h * 0.36)));
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, isHit ? "rgba(255,122,42,0.98)" : isHover ? "rgba(255,88,202,0.94)" : "rgba(90,34,160,0.92)");
    grad.addColorStop(0.52, isHit ? "rgba(170,54,36,0.92)" : isHover ? "rgba(92,32,180,0.92)" : "rgba(23,24,64,0.94)");
    grad.addColorStop(1, "rgba(5,12,22,0.96)");

    ctx.save();
    ctx.shadowColor = isHit ? "rgba(255,170,70,0.84)" : isHover ? "rgba(255,70,220,0.76)" : "rgba(176,38,255,0.46)";
    ctx.shadowBlur = isHit ? 18 : isHover ? 15 : 9;
    ctx.fillStyle = grad;
    if (iconOnly) {
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.5, Math.max(8, Math.min(w, h) * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else {
      Utils.roundRect(ctx, x, y, w, h, radius);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    const shine = ctx.createLinearGradient(x, y, x, y + h);
    shine.addColorStop(0, "rgba(255,255,255,0.24)");
    shine.addColorStop(0.42, "rgba(255,255,255,0.07)");
    shine.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shine;
    if (iconOnly) {
      ctx.beginPath();
      ctx.ellipse(x + w * 0.42, y + h * 0.34, w * 0.28, h * 0.18, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      Utils.roundRect(ctx, x + 2, y + 2, Math.max(2, w - 4), Math.max(2, h * 0.48), Math.max(6, radius - 3));
      ctx.fill();
    }

    ctx.strokeStyle = isHit ? "#FFD06A" : isHover ? "#FFFFFF" : "#FF4FD8";
    ctx.lineWidth = isHover || isHit ? 2.2 : 1.45;
    if (iconOnly) {
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.5, Math.max(7, Math.min(w, h) * 0.5 - 0.8), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(57,255,20,0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.5, Math.max(5, Math.min(w, h) * 0.34), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      Utils.roundRect(ctx, x + 0.5, y + 0.5, Math.max(2, w - 1), Math.max(2, h - 1), radius);
      ctx.stroke();
    }

    ctx.fillStyle = isHover || isHit ? "#fff7e6" : "#f2e7ff";
    ctx.strokeStyle = "rgba(0,0,0,0.62)";
    ctx.lineWidth = iconOnly ? 2.4 : 2.2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (iconOnly) {
      const cx = x + w * 0.5;
      const cy = y + h * 0.5;
      ctx.shadowColor = isHover || isHit ? "rgba(255,240,180,0.72)" : "rgba(255,79,216,0.45)";
      ctx.shadowBlur = isHover || isHit ? 8 : 5;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy - h * 0.14, h * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy + h * 0.16, w * 0.24, h * 0.18, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.font = `900 ${Math.max(11, Math.min(16, Math.floor(h * 0.44)))}px Arial`;
      const label = String(btn.label || "PLAYER: SELECT");
      const maxW = Math.max(20, w - 18);
      let out = label;
      while (out.length > 2 && ctx.measureText(out).width > maxW) out = out.slice(0, -1);
      if (out !== label) out = `${out.slice(0, Math.max(1, out.length - 1))}…`;
      ctx.shadowColor = isHover || isHit ? "rgba(255,240,180,0.72)" : "rgba(255,79,216,0.45)";
      ctx.shadowBlur = isHover || isHit ? 8 : 5;
      ctx.strokeText(out, x + w * 0.5, y + h * 0.54);
      ctx.fillText(out, x + w * 0.5, y + h * 0.54);
    }
    ctx.restore();
  };


Renderer.prototype.drawLanguageFlagButton = function drawLanguageFlagButton(app) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));
    const lang = window.BCBSDCLanguage;
    const mobile = !!app.device?.isMobile || canvasW < 760;
    const safeTop = Math.max(10, Number(app.device?.safeArea?.top || 0) + 10);
    const sizePx = mobile ? 48 : 54;
    const safeRight = Math.max(10, Number(app.device?.safeArea?.right || 0) + 10);
    const profile = app.ui?.profileTopButton || window.UI?.profileTopButton || null;
    const profileVisible = !!(profile && profile.visible !== false && (typeof window.UI?.shouldShowProfileTopButton !== "function" || window.UI.shouldShowProfileTopButton(app)));
    const rightAnchor = profileVisible
      ? Math.max(10, Math.round(profile.x - sizePx - 10))
      : Math.round(canvasW - safeRight - sizePx);
    const btn = app.ui.languageButton = {
      id: "language:cycle",
      x: Math.round(Math.min(canvasW - safeRight - sizePx, Math.max(10, Number(app.device?.safeArea?.left || 0) + 10, rightAnchor))),
      y: Math.round(safeTop),
      w: sizePx,
      h: sizePx,
      label: lang?.getFlag?.() || "🇩🇪",
      shortLabel: lang?.getShortCode?.() || String(lang?.code || "de").toUpperCase(),
      visible: true,
      enabled: true
    };
    const hover = app.pointer?.hoverId === btn.id;
    const down = app.pointer?.downId === btn.id;
    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.shadowColor = hover || down ? "rgba(57,255,20,0.72)" : "rgba(115,247,255,0.38)";
    ctx.shadowBlur = hover || down ? 16 : 8;
    const g = ctx.createLinearGradient(btn.x, btn.y, btn.x + btn.w, btn.y + btn.h);
    g.addColorStop(0, down ? "rgba(57,255,20,0.95)" : "rgba(15,23,42,0.95)");
    g.addColorStop(1, "rgba(2,6,23,0.96)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(btn.x + btn.w * 0.5, btn.y + btn.h * 0.5, btn.w * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = hover || down ? "#ffffff" : "rgba(115,247,255,0.72)";
    ctx.lineWidth = hover || down ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.arc(btn.x + btn.w * 0.5, btn.y + btn.h * 0.5, btn.w * 0.5 - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    // Emoji flags are unreliable on some embedded/mobile browser font stacks.
    // Render the language code as a guaranteed visible fallback in the same button.
    ctx.font = `900 ${Math.round(sizePx * 0.34)}px Arial`;
    ctx.fillText(btn.shortLabel, btn.x + btn.w * 0.5, btn.y + btn.h * 0.52);
    // Only the round language button is rendered. No separate centered language notice/label.
    ctx.restore();
  };


Renderer.prototype.resolveMenuTooltip = function resolveMenuTooltip(app, btn) {
    if (!btn || btn.visible === false || btn.enabled === false) return null;
    const lang = window.BCBSDCLanguage;
    const key = String(btn.key || btn.id || btn.target || "").toLowerCase();
    const specialTooltipKeys = {
      "language:cycle": "menu.language.cycle.tooltip",
      language_cycle: "menu.language.cycle.tooltip",
      profile_top: "menu.profile_top.tooltip",
      "profile:top": "menu.profile_top.tooltip",
      exit: "menu.exit.tooltip",
      "title:exit": "menu.exit.tooltip",
      back: "menu.back.tooltip",
      "screen:back": "menu.back.tooltip"
    };
    const inferredKey = specialTooltipKeys[key]
      || (key.startsWith("lang_") ? `menu.language.${key.slice(5)}.tooltip` : "")
      || (btn.descriptionKey ? String(btn.descriptionKey).replace(/\.description$/, ".tooltip") : "");
    const tooltipKey = String(btn.tooltipKey || inferredKey || "").trim();
    const fallbackDesc = String(btn.fallbackTooltip || btn.tooltip || btn.fallbackDescription || btn.description || "").trim();
    let desc = tooltipKey && lang?.t
      ? String(lang.t(tooltipKey, fallbackDesc) || fallbackDesc).trim()
      : fallbackDesc;
    if (!desc && btn.descriptionKey && lang?.t) {
      desc = String(lang.t(btn.descriptionKey, btn.fallbackDescription || btn.description || "") || "").trim();
    }
    if (!desc && String(btn.menuKey || app?.menu?.activeSubmenu || "").toLowerCase() === "arcade") {
      const mode = window.BCBSDCArcadeModes?.resolve?.(btn.target || btn.key || btn.label);
      desc = String(mode?.description || "").trim();
    }
    if (!desc) return null;
    const label = String(btn.labelKey && lang?.t
      ? lang.t(btn.labelKey, btn.fallbackLabel || btn.label || "")
      : (btn.fallbackLabel || btn.label || "")).trim();
    return {
      btn,
      label: label || String(btn.label || "").trim(),
      desc,
      accentColor: btn.accentColor || window.BCBSDCArcadeModes?.resolve?.(btn.target || btn.key || btn.label)?.accentColor || "#00E5FF"
    };
  };

Renderer.prototype.wrapMenuTooltipText = function wrapMenuTooltipText(ctx, text, maxLineW, maxLines) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxLineW && line) {
        lines.push(line);
        line = word;
        if (lines.length >= maxLines) break;
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.length === maxLines && words.length) {
      let last = lines[lines.length - 1];
      while (last.length > 2 && ctx.measureText(`${last}…`).width > maxLineW) last = last.slice(0, -1);
      lines[lines.length - 1] = `${last}…`;
    }
    return lines.length ? lines : [""];
  };


Renderer.prototype.rememberMenuTooltip = function rememberMenuTooltip(app, tooltip) {
    if (!tooltip || !app) return tooltip || null;
    app.ui = app.ui || {};
    const mobile = !!app.device?.isMobile || (this.canvas && Math.min(this.canvas.width || 0, this.canvas.height || 0) < 720);
    app.ui.stickyMenuTooltip = { tooltip, until: performance.now() + (mobile ? 1450 : 450) };
    return tooltip;
  };

Renderer.prototype.activeMenuTooltip = function activeMenuTooltip(app, tooltip) {
    if (tooltip) return this.rememberMenuTooltip(app, tooltip);
    const sticky = app?.ui?.stickyMenuTooltip;
    if (sticky && performance.now() < Number(sticky.until || 0)) return sticky.tooltip || null;
    return null;
  };

Renderer.prototype.drawMenuTooltip = function drawMenuTooltip(app, tooltip) {
    if (!tooltip || !tooltip.btn || !tooltip.desc) return;
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));
    const btn = tooltip.btn;
    const label = String(tooltip.label || btn.label || "").trim().toUpperCase();
    const body = String(tooltip.desc || "").trim();
    if (!body) return;
    ctx.save();
    const mobile = !!app.device?.isMobile || canvasW < 620 || canvasH < 720;
    const titleSize = Math.max(11, Math.min(18, Math.floor(btn.h * (mobile ? 0.20 : 0.24))));
    const bodySize = Math.max(10, Math.min(16, Math.floor(btn.h * (mobile ? 0.165 : 0.205))));
    const padX = Math.max(14, Math.min(20, canvasW * 0.035));
    const padY = Math.max(10, Math.min(13, canvasH * 0.018));
    const maxW = Math.min(740, Math.max(220, canvasW - 36));
    ctx.font = `900 ${titleSize}px Arial`;
    const titleW = Math.ceil(ctx.measureText(label).width);
    ctx.font = `800 ${bodySize}px Arial`;
    const bodyLines = this.wrapMenuTooltipText(ctx, body, maxW - padX * 2, mobile ? 3 : 2);
    const bodyW = Math.ceil(Math.max(...bodyLines.map((line) => ctx.measureText(line).width), 0));
    const boxW = Math.min(maxW, Math.max(mobile ? 232 : 260, Math.max(titleW, bodyW) + padX * 2));
    const lineGap = Math.max(5, Math.floor(bodySize * 0.45));
    const bodyLineH = Math.max(14, Math.floor(bodySize * 1.22));
    const boxH = Math.max(58, padY * 2 + titleSize + lineGap + bodyLines.length * bodyLineH);
    let tx = Math.round(btn.x + btn.w * 0.5 - boxW * 0.5);
    tx = Math.max(18, Math.min(canvasW - boxW - 18, tx));
    let ty = Math.round(btn.y + btn.h + 14);
    const backY = Number(window.UI?.backButton?.y || canvasH);
    if (ty + boxH > Math.min(canvasH - 14, backY - 10)) ty = Math.round(btn.y - boxH - 14);
    ty = Math.max(14, Math.min(canvasH - boxH - 14, ty));
    ctx.shadowColor = tooltip.accentColor || "rgba(0,229,255,0.7)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "rgba(5,12,20,0.96)";
    Utils.roundRect(ctx, tx, ty, boxW, boxH, 14);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = tooltip.accentColor || "#00E5FF";
    ctx.lineWidth = 1.7;
    Utils.roundRect(ctx, tx + 0.5, ty + 0.5, boxW - 1, boxH - 1, 14);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `900 ${titleSize}px Arial`;
    ctx.fillStyle = tooltip.accentColor || "#00E5FF";
    ctx.fillText(label, tx + boxW * 0.5, ty + padY);
    ctx.font = `800 ${bodySize}px Arial`;
    ctx.fillStyle = "#f4fffb";
    for (let i = 0; i < bodyLines.length; i += 1) {
      ctx.fillText(bodyLines[i], tx + boxW * 0.5, ty + padY + titleSize + lineGap + i * bodyLineH);
    }
    ctx.restore();
  };

Renderer.prototype.resolveTopControlTooltip = function resolveTopControlTooltip(app, currentTooltip) {
    let tooltip = currentTooltip || null;
    const profileBtn = app?.ui?.profileTopButton || window.UI?.profileTopButton || null;
    if (profileBtn && (app.pointer?.hoverId === profileBtn.id || app.pointer?.downId === profileBtn.id)) {
      tooltip = this.resolveMenuTooltip(app, profileBtn) || tooltip;
    }
    const langBtn = app?.ui?.languageButton || null;
    if (langBtn && (app.pointer?.hoverId === langBtn.id || app.pointer?.downId === langBtn.id)) {
      const enrichedLang = Object.assign({}, langBtn, {
        key: "language_cycle",
        labelKey: "menu.language.label",
        fallbackLabel: String(langBtn.shortLabel || langBtn.label || "LANGUAGE"),
        tooltipKey: "menu.language.cycle.tooltip",
        fallbackTooltip: "Sprache wechseln."
      });
      tooltip = this.resolveMenuTooltip(app, enrichedLang) || tooltip;
    }
    return tooltip;
  };


Renderer.prototype.resolveStickyMenuTooltip = function resolveStickyMenuTooltip(app, buttons, currentTooltip) {
    const sticky = app?.ui?.stickyMenuTooltip;
    if (!sticky || !sticky.id) return currentTooltip || null;
    const now = (window.performance && window.performance.now) ? window.performance.now() : Date.now();
    if (Number(sticky.until || 0) < now) return currentTooltip || null;
    const list = Array.isArray(buttons) ? buttons.filter(Boolean) : [];
    const btn = list.find((item) => item && item.id === sticky.id);
    return this.resolveMenuTooltip(app, btn) || currentTooltip || null;
  };

Renderer.prototype.renderTitle = function renderTitle(app) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));

    this.drawMenuBackground(this.pickTitleBackground(app), app);
	if (window.BudAmbientFX && app.settings?.video?.menuFx !== 0 && !app.device?.isMobile) {
	  BudAmbientFX.drawMenuIdleFx(
		ctx,
		app.state,
		performance.now(),
		canvasW,
		canvasH
	  );
	}
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(0, 0, canvasW, canvasH);

    /**
     * Normale Titelbuttons nur dann anzeigen, wenn kein Content-Screen aktiv ist.
     */
    if (!UI.isHiddenMenuScreen(app.menu.selectedMain)) {
      let menuTooltip = null;
      for (let i = 0; i < UI.titleButtons.length; i += 1) {
        const btn = UI.titleButtons[i];

        const state =
          app.pointer.downId === btn.id
            ? "hit"
            : app.pointer.hoverId === btn.id
              ? "hover"
              : "normal";

        this.updateGateButtonVisualState(
		  btn,
		  app.pointer.hoverId === btn.id,
		  app.pointer.downId === btn.id
		);

       this.drawSciFiButton(btn, btn.label, state);
        if ((state === "hover" || state === "hit") && !menuTooltip) menuTooltip = this.resolveMenuTooltip(app, btn);
      }

      this.drawProfileTopButton(app);
      this.drawLanguageFlagButton?.(app);
      menuTooltip = this.resolveTopControlTooltip(app, menuTooltip);

      const exitBtn = UI.titleExitButton || app.ui?.titleExitButton;
      if (exitBtn) {
        const exitState =
          app.pointer.downId === exitBtn.id
            ? "hit"
            : app.pointer.hoverId === exitBtn.id
              ? "hover"
              : "normal";
        this.drawExitSignButton(exitBtn, exitState);
        if (exitState === "hover" || exitState === "hit") menuTooltip = this.resolveMenuTooltip(app, exitBtn) || menuTooltip;
      }

      menuTooltip = this.resolveStickyMenuTooltip(app, [...UI.titleButtons, UI.titleExitButton, app?.ui?.profileTopButton, app?.ui?.languageButton], menuTooltip);
      menuTooltip = this.activeMenuTooltip(app, menuTooltip);
      if (menuTooltip) this.drawMenuTooltip(app, menuTooltip);
      this._drawMenuFallFx(app);
      return;
    }

    if (window.BudGfx && typeof BudGfx.drawMenuInfoScreen === "function") {
      BudGfx.drawMenuInfoScreen(ctx, app);
    }

    if (window.BudGfx && typeof BudGfx.drawSettingsScreen === "function") {
      BudGfx.drawSettingsScreen(ctx, app);
    }

    if (window.BudGfx && typeof BudGfx.drawDailyInfoScreen === "function") {
      BudGfx.drawDailyInfoScreen(ctx, app);
    }

    if (window.BudGfx && typeof BudGfx.drawTutorialDetailPopup === "function") {
      BudGfx.drawTutorialDetailPopup(ctx, app);
    }

    // Kein Player-TopButton auf Content-/Dialog-Screens wie Hall of Flame,
    // Inferno Hub oder Einstellungen. Diese Screens haben eigene Navigation.
    this.drawLanguageFlagButton?.(app);
    let contentTooltip = this.resolveTopControlTooltip(app, null);
    const infoTooltipButton = app?.ui?.infoButtonTooltip || null;
    if (infoTooltipButton && (app.pointer?.hoverId === infoTooltipButton.id || app.pointer?.downId === infoTooltipButton.id)) {
      contentTooltip = this.resolveMenuTooltip(app, infoTooltipButton) || contentTooltip;
    }

    const backState =
      app.pointer.downId === UI.backButton.id
        ? "hit"
        : app.pointer.hoverId === UI.backButton.id
          ? "hover"
          : "normal";

    this.updateGateButtonVisualState(
	  UI.backButton,
	  app.pointer.hoverId === UI.backButton.id,
	  app.pointer.downId === UI.backButton.id
	);

	this.drawSciFiButton(UI.backButton, UI.backButton.label, backState);
    if (backState === "hover" || backState === "hit") {
      const backTooltip = this.resolveMenuTooltip(app, UI.backButton);
      contentTooltip = backTooltip || contentTooltip;
    }
    contentTooltip = this.resolveStickyMenuTooltip(app, [UI.backButton, app?.ui?.infoButtonTooltip, app?.ui?.languageButton], contentTooltip);
    contentTooltip = this.activeMenuTooltip(app, contentTooltip);
    if (contentTooltip) this.drawMenuTooltip(app, contentTooltip);
    this._drawMenuFallFx(app);
  };

Renderer.prototype.renderSubmenu = function renderSubmenu(app) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));

    this.drawMenuBackground(this.pickSubmenuBackground(app), app);
	
	if (window.BudAmbientFX && app.settings?.video?.menuFx !== 0 && !app.device?.isMobile) {
	  BudAmbientFX.drawMenuIdleFx(
		ctx,
		app.state,
		performance.now(),
		canvasW,
		canvasH
	  );
	}

    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(0, 0, canvasW, canvasH);

    let menuTooltip = null;
    for (let i = 0; i < UI.subButtons.length; i += 1) {
      const btn = UI.subButtons[i];

      const state =
        app.pointer.downId === btn.id
          ? "hit"
          : app.pointer.hoverId === btn.id
            ? "hover"
            : "normal";

      this.updateGateButtonVisualState(
		  btn,
		  app.pointer.hoverId === btn.id,
		  app.pointer.downId === btn.id
		);

		this.drawSciFiButton(btn, btn.label, state);
      if ((state === "hover" || state === "hit") && !menuTooltip) menuTooltip = this.resolveMenuTooltip(app, btn);
    }

    this.drawProfileTopButton(app);
    this.drawLanguageFlagButton?.(app);
    menuTooltip = this.resolveTopControlTooltip(app, menuTooltip);

    const backState =
      app.pointer.downId === UI.backButton.id
        ? "hit"
        : app.pointer.hoverId === UI.backButton.id
          ? "hover"
          : "normal";

    this.updateGateButtonVisualState(
	  UI.backButton,
	  app.pointer.hoverId === UI.backButton.id,
	  app.pointer.downId === UI.backButton.id
	);

	this.drawSciFiButton(UI.backButton, UI.backButton.label, backState);
    if (backState === "hover" || backState === "hit") menuTooltip = this.resolveMenuTooltip(app, UI.backButton) || menuTooltip;
    menuTooltip = this.resolveStickyMenuTooltip(app, [...UI.subButtons, UI.backButton, app?.ui?.profileTopButton, app?.ui?.languageButton], menuTooltip);
    menuTooltip = this.activeMenuTooltip(app, menuTooltip);
    if (menuTooltip) this.drawMenuTooltip(app, menuTooltip);
    this._drawMenuFallFx(app);
  };

})(window);
