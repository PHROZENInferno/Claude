// render/render-overlays.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-overlays.js");

Renderer.prototype.drawDialogButton = function drawDialogButton(button, label, state = "normal", options = {}) {
    if (!button) return;

    if (this._app?.device?.isMobile) {
      this.drawSciFiButton(button, label, state);
      return;
    }

    const fx = this._getMenuButtonFx(button) || { hoverT: 0 };
    const now = performance.now();
    const clickStarted = !!fx.clicked && now >= (fx.clickTime || 0);
    const done = clickStarted && ((now - (fx.clickTime || now)) / Math.max(1, fx.duration || 900)) > 1.18;
    const target = (state === "hover" || state === "hit") && !clickStarted && !done ? 1 : 0;
    const dt = 1 / 60;
    const speed = target > (fx.hoverT || 0) ? 6 : 5;

    fx.hoverT = (fx.hoverT || 0) + (target - (fx.hoverT || 0)) * this._menuFxClamp(dt * speed, 0, 1);

    if (done) {
      fx.clicked = false;
      fx.clickTime = 0;
    }

    this._drawBendingButton(button, label, state, fx, now, false, {
      strength: Number.isFinite(options.strength) ? options.strength : 0.42
    });
  };
Renderer.prototype.drawCampaignNotice = function drawCampaignNotice(app, message) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));
    const msg = String(message || 'LOCKED');
    const font = '900 13px Arial';
    const maxW = Math.max(220, canvasW - 52);
    const text = this.fitCampaignText(msg, maxW - 34, font);
    ctx.font = font;
    const nw = Math.min(maxW, Math.max(220, Math.ceil(ctx.measureText(text).width) + 34));
    const nx = Math.round((canvasW - nw) * 0.5);
    const ny = Math.round(canvasH * 0.105);
    ctx.fillStyle = 'rgba(80,10,10,0.84)';
    Utils.roundRect(ctx, nx, ny, nw, 36, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,90,90,0.86)';
    ctx.lineWidth = 1.25;
    Utils.roundRect(ctx, nx, ny, nw, 36, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffdede';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvasW * 0.5, ny + 18);
  };
Renderer.prototype.drawCampaignBackButton = function drawCampaignBackButton(app) {
    if (!app.ui) app.ui = {};
    const canvas = this.canvas;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: canvas.width, height: canvas.height };
    const canvasW = Math.max(1, Number(size.width || canvas.width));
    const canvasH = Math.max(1, Number(size.height || canvas.height));
    // 1.9.8 hotfix-r27: pull design reference from BCBSDCDesignRef instead of
    // hard-coded 2719x1045. Was inconsistent with menu (2724x1440) and HUD (1536x1024).
    const designW = (window.BCBSDCDesignRef?.CAMPAIGN?.w) || 2724;
    const designH = (window.BCBSDCDesignRef?.CAMPAIGN?.h) || 1440;
    const isChapter = String(app?.campaignScreen || "main") === "chapter";
    const spec = isChapter
      ? { x: 950, y: 1000, w: 120, h: 20 }
      : { x: 850, y: 960, w: 120, h: 20 };
    const scaledW = canvasW * (spec.w / designW);
    const scaledH = canvasH * (spec.h / designH);
    const minW = Math.max(116, Math.min(168, canvasW * 0.22));
    const minH = Math.max(40, Math.min(52, canvasH * 0.08));
    const w = Math.max(minW, scaledW);
    const h = Math.max(minH, scaledH);
    const rawX = canvasW * (spec.x / designW);
    const rawY = canvasH * (spec.y / designH);
    const edgePad = Math.max(8, Math.min(18, canvasW * 0.02));
    const safeBottom = Math.max(10, Math.min(24, canvasH * 0.03));
    const x = Math.max(edgePad, Math.min(canvasW - edgePad - w, rawX));
    const y = Math.max(edgePad, Math.min(canvasH - safeBottom - h, rawY));

    const current = app.ui.campaignBackButton || null;
    const keepDebugRect = Boolean(app.useDebugLayout && current?.debugLocked && current.w > 0 && current.h > 0);

    app.ui.campaignBackButton = keepDebugRect
      ? this._writeRect(current, current.x, current.y, current.w, current.h)
      : this._writeRect(current, x, y, w, h);

    if (window.UI?.applyFixedProjectRect) {
      window.UI.applyFixedProjectRect(app.ui.campaignBackButton, "ui.campaignBackButton");
    }

    app.ui.campaignBackButton.id = "campaign:back";
    app.ui.campaignBackButton.label = "ZURÜCK";
    app.ui.campaignBackButton.kind = "button";
    app.ui.campaignBackButton.screen = "campaign";

    const state = app.pointer.downId === "campaign:back" ? "hit" : app.pointer.hoverId === "campaign:back" ? "hover" : "normal";
    this.drawSciFiButton(app.ui.campaignBackButton, "ZURÜCK", state);
  };
Renderer.prototype.drawCampaignLockedOverlay = function drawCampaignLockedOverlay(rect, locked) {
    if (!locked) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.52)";
    Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,70,70,0.72)";
    ctx.lineWidth = 2;
    Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 18);
    ctx.stroke();
    ctx.fillStyle = "#ffd0d0";
    const fontSize = Math.max(10, Math.min(18, Math.round(Math.min(rect.w, rect.h) * 0.075)));
    const font = `900 ${fontSize}px Arial`;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.fitCampaignText("LOCKED", Math.max(20, rect.w - 18), font), rect.x + rect.w * 0.5, rect.y + rect.h * 0.5);
    ctx.restore();
  };
Renderer.prototype.drawCampaignStationButton = function drawCampaignStationButton(rect, label, state, isSpecial) {
    const ctx = this.ctx;
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;
    const radius = Math.min(rect.w, rect.h) * 0.5;
    const locked = Boolean(rect.locked);
    const hover = state === "hover" || state === "hit";
    const t = performance.now() * 0.006;
    const pulse = hover ? (1 + Math.sin(t) * 0.05) : 1;

    ctx.save();
    if (hover && !locked) {
      ctx.globalCompositeOperation = "screen";
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.32 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = isSpecial ? "rgba(243,106,255,0.22)" : "rgba(130,255,80,0.20)";
      ctx.shadowColor = isSpecial ? "#f66cff" : "#8cff62";
      ctx.shadowBlur = 20;
      ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.arc(cx, cy, radius * pulse, 0, Math.PI * 2);
    ctx.fillStyle = locked
      ? "rgba(55,10,10,0.76)"
      : isSpecial
        ? "rgba(70,10,95,0.84)"
        : "rgba(4,24,12,0.82)";
    ctx.fill();

    ctx.globalCompositeOperation = "screen";
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.96 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = locked
      ? "rgba(255,70,70,0.62)"
      : isSpecial
        ? (hover ? "rgba(255,230,255,0.96)" : "rgba(231,76,255,0.82)")
        : (hover ? "rgba(255,255,255,0.96)" : "rgba(130,255,80,0.86)");
    ctx.lineWidth = hover ? Math.max(3, radius * 0.12) : Math.max(2, radius * 0.075);
    ctx.shadowColor = locked ? "#ff3434" : isSpecial ? "#e94cff" : "#72ff36";
    ctx.shadowBlur = hover ? 18 : 10;
    ctx.stroke();

    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = hover ? 12 : 6;
    ctx.shadowColor = locked ? "#ff3434" : isSpecial ? "#f66cff" : "#8cff62";
    ctx.fillStyle = locked ? "#ffb4b4" : "#ffffff";
    ctx.font = `900 ${Math.max(16, Math.round(radius * (isSpecial ? 0.92 : 0.82)))}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(label), cx, cy + (isSpecial ? radius * 0.03 : 0));

    if (locked && !isSpecial) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,210,210,0.92)";
      ctx.font = `800 ${Math.max(8, Math.round(radius * 0.30))}px Arial`;
      ctx.fillText("LOCK", cx, cy + radius * 0.58);
    }
    ctx.restore();
  };
Renderer.prototype.drawStartOverlay = function drawStartOverlay(app) {
    if (app.scene !== Scenes.GAME || app.gameplayStarted) {
      if (app?.ui?.gameStartButton) {
        app.ui.gameStartButton.x = 0;
        app.ui.gameStartButton.y = 0;
        app.ui.gameStartButton.w = 0;
        app.ui.gameStartButton.h = 0;
        app.ui.gameStartButton.visible = false;
      }
      return;
    }

    if (!app.ui) app.ui = {};

    // 1.3.84: Tap-to-Start darf nicht flackern.
    // Ursache: Der Button nutzte im GAME-State den generischen cached SciFiButton
    // plus animierten Shader-Overlay-Scanlines. Vor Gameplaybeginn wurde dieser
    // Effekt jedes Frame neu gepulst; auf Mobile sah das wie Flackern aus.
    // Zusaetzlich wurden hier canvasW/height statt CSS/Layout-Koordinaten
    // benutzt, was bei DPR/Resize auf Mobile den Button minimal springen liess.
    const layout = this.getLayoutSize ? this.getLayoutSize() : { width: this.layoutWidth || this.canvas.width, height: this.layoutHeight || this.canvas.height };
    const layoutW = Math.max(1, Number(layout.width || this.layoutWidth || this.canvas.width || 960));
    const layoutH = Math.max(1, Number(layout.height || this.layoutHeight || this.canvas.height || 600));
    const w = Math.min(app.device?.isMobile ? 300 : 340, layoutW * (app.device?.isMobile ? 0.62 : 0.45));
    const h = app.device?.isMobile ? 58 : 62;
    const x = (layoutW - w) * 0.5;
    const y = (layoutH - h) * 0.5;

    app.ui.gameStartButton = this._writeRect(app.ui.gameStartButton, x, y, w, h);
    app.ui.gameStartButton.id = "game:start";
    app.ui.gameStartButton.visible = true;
    app.ui.gameStartButton.debugRuntimeOnly = true;

    const label = app.device.isMobile ? "Tap to Play" : "Click to Play";
    const state = app.pointer.hoverId === "game:start" ? "hover" : "normal";
    this.drawStableGameStartButton(app.ui.gameStartButton, label, state);
  };

Renderer.prototype.drawStableGameStartButton = function drawStableGameStartButton(button, label, state = "normal") {
    if (!button || button.visible === false) return;
    const ctx = this.ctx;
    const x = Number(button.x || 0);
    const y = Number(button.y || 0);
    const w = Number(button.w || 0);
    const h = Number(button.h || 0);
    if (!(w > 0 && h > 0)) return;

    const isHover = state === "hover";
    const radius = Math.max(12, Math.min(18, h * 0.28));

    ctx.save();
    ctx.shadowColor = isHover ? "rgba(255,190,80,0.55)" : "rgba(57,255,20,0.38)";
    ctx.shadowBlur = isHover ? 18 : 12;
    const edge = ctx.createLinearGradient(x, y, x + w, y + h);
    edge.addColorStop(0.00, isHover ? "rgba(255,210,110,0.88)" : "rgba(57,255,20,0.72)");
    edge.addColorStop(0.50, "rgba(240,255,230,0.92)");
    edge.addColorStop(1.00, isHover ? "rgba(255,160,40,0.84)" : "rgba(57,255,20,0.70)");
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.4;
    Utils.roundRect(ctx, x, y, w, h, radius);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;
    Utils.roundRect(ctx, x + 4, y + 4, Math.max(2, w - 8), Math.max(2, h - 8), Math.max(8, radius - 4));
    ctx.stroke();

    const cut = Math.max(11, h * 0.22);
    ctx.strokeStyle = isHover ? "rgba(255,210,110,0.82)" : "rgba(120,255,120,0.66)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + cut, y + h * 0.20);
    ctx.lineTo(x + w * 0.30, y + h * 0.20);
    ctx.moveTo(x + w - cut, y + h * 0.20);
    ctx.lineTo(x + w * 0.70, y + h * 0.20);
    ctx.moveTo(x + cut, y + h * 0.80);
    ctx.lineTo(x + w * 0.30, y + h * 0.80);
    ctx.moveTo(x + w - cut, y + h * 0.80);
    ctx.lineTo(x + w * 0.70, y + h * 0.80);
    ctx.stroke();

    ctx.shadowColor = isHover ? "rgba(255,196,80,0.70)" : "rgba(57,255,20,0.55)";
    ctx.shadowBlur = isHover ? 12 : 8;
    ctx.fillStyle = isHover ? "#fff4d8" : "#f2fff0";
    ctx.strokeStyle = "rgba(0,0,0,0.66)";
    ctx.lineWidth = 3;
    ctx.font = `900 ${Math.max(15, Math.min(25, Math.round(h * 0.42)))}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(label, x + w * 0.5, y + h * 0.54);
    ctx.fillText(label, x + w * 0.5, y + h * 0.54);
    ctx.restore();
  };
Renderer.prototype.drawExitSignButton = function drawExitSignButton(button, state = "normal") {
    if (!button || button.visible === false) return;

    const ctx = this.ctx;
    const exitImg = this.app?.assets?.titleExitSign;
    const x = Number(button.x || 0);
    const y = Number(button.y || 0);
    const w = Number(button.w || 0);
    const h = Number(button.h || 0);
    if (w <= 0 || h <= 0) return;

    const isHover = state === "hover";
    const isHit = state === "hit";

    if (exitImg && (exitImg.naturalWidth || exitImg.width)) {
      const lift = isHit ? 2 : isHover ? -1 : 0;
      const scale = isHit ? 0.985 : isHover ? 1.015 : 1;
      const srcW = Number(exitImg.naturalWidth || exitImg.width || 1);
      const srcH = Number(exitImg.naturalHeight || exitImg.height || 1);
      const imgAspect = srcW > 0 && srcH > 0 ? (srcW / srcH) : 1;
      const boxAspect = w / h;

      // PNG immer proportional (contain) in die Button-Box einpassen.
      let fitW = w;
      let fitH = h;
      if (imgAspect > boxAspect) {
        fitH = w / imgAspect;
      } else {
        fitW = h * imgAspect;
      }

      const dw = fitW * scale;
      const dh = fitH * scale;
      const dx = x + (w - dw) * 0.5;
      const dy = y + (h - dh) * 0.5 + lift;
      ctx.save();
      ctx.globalAlpha = isHit ? 0.96 : 1;
      ctx.drawImage(exitImg, dx, dy, dw, dh);
      ctx.restore();
      return;
    }

    const lift = isHit ? 2 : isHover ? -1 : 0;
    const radius = Math.max(8, Math.min(14, h * 0.22));

    ctx.save();
    ctx.translate(0, lift);

    ctx.shadowColor = isHit
      ? "rgba(255,255,255,0.86)"
      : isHover
        ? "rgba(130,255,190,0.76)"
        : "rgba(20,190,90,0.44)";
    ctx.shadowBlur = isHit ? 18 : isHover ? 16 : 9;
    ctx.fillStyle = isHit ? "#14a95a" : isHover ? "#12bf66" : "#07964b";
    Utils.roundRect(ctx, x, y, w, h, radius);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(2, h * 0.052);
    ctx.strokeStyle = "#ffffff";
    Utils.roundRect(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(5, radius - 2));
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${Math.max(16, Math.round(h * 0.34))}px Arial`;
    ctx.fillText("EXIT", x + w * 0.5, y + h * 0.25);

    const iconY = y + h * 0.43;
    const doorX = x + w * 0.62;
    const doorY = iconY;
    const doorW = w * 0.15;
    const doorH = h * 0.34;

    ctx.strokeStyle = "#ffffff";
    ctx.fillStyle = "#ffffff";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2.2, h * 0.055);

    // Tür
    ctx.beginPath();
    ctx.moveTo(doorX, doorY + doorH);
    ctx.lineTo(doorX, doorY);
    ctx.lineTo(doorX + doorW, doorY);
    ctx.lineTo(doorX + doorW, doorY + doorH);
    ctx.stroke();

    // Richtungspfeil zur Tür
    ctx.beginPath();
    ctx.moveTo(x + w * 0.48, y + h * 0.62);
    ctx.lineTo(x + w * 0.59, y + h * 0.62);
    ctx.moveTo(x + w * 0.56, y + h * 0.55);
    ctx.lineTo(x + w * 0.61, y + h * 0.62);
    ctx.lineTo(x + w * 0.56, y + h * 0.69);
    ctx.stroke();

    // Laufendes Strichmännchen
    const headX = x + w * 0.33;
    const headY = y + h * 0.50;
    const headR = Math.max(4, h * 0.075);
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();

    const neckX = headX + w * 0.015;
    const neckY = headY + headR + h * 0.025;
    const hipX = x + w * 0.42;
    const hipY = y + h * 0.69;

    ctx.beginPath();
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(hipX, hipY);
    ctx.moveTo(neckX + w * 0.01, neckY + h * 0.03);
    ctx.lineTo(x + w * 0.47, y + h * 0.59);
    ctx.moveTo(neckX + w * 0.005, neckY + h * 0.045);
    ctx.lineTo(x + w * 0.28, y + h * 0.62);
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(x + w * 0.51, y + h * 0.80);
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(x + w * 0.31, y + h * 0.81);
    ctx.stroke();

    ctx.restore();
  };
Renderer.prototype.drawPauseMenuButton = function drawPauseMenuButton(button, label, state = "normal") {
    const ctx = this.ctx;
    const x = button.x;
    const y = button.y;
    const w = button.w;
    const h = button.h;

    ctx.save();

    ctx.fillStyle =
      state === "hit"
        ? "#d7ecff"
        : state === "hover"
          ? "#a8d9ff"
          : "#7fbde8";

    Utils.roundRect(ctx, x, y, w, h, 10);
    ctx.fill();

    ctx.strokeStyle = "#eaf8ff";
    ctx.lineWidth = 1.5;
    Utils.roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();

    ctx.fillStyle = "#0f2a3f";
    ctx.font = `700 ${Math.max(16, Math.round(h * 0.45))}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);

    ctx.restore();
  };
Renderer.prototype.drawPauseOverlay = function drawPauseOverlay(app) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: canvas.width, height: canvas.height };
    const canvasW = Math.max(1, Number(size.width || canvas.width));
    const canvasH = Math.max(1, Number(size.height || canvas.height));

    if (!app.ui) app.ui = {};

    const confirmQuit = !!app.run?.quitConfirm;

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.56)";
    ctx.fillRect(0, 0, canvasW, canvasH);

    if (app.state?.pauseSettingsOpen) {
      app.menu ||= {};
      if (!["avsetup", "controls", "gamepad_select"].includes(String(app.menu.selectedMain || ""))) {
        app.menu.selectedMain = "avsetup";
        app.menu.selectedSub = "avsetup";
      }
      if (window.BudGfx?.drawSettingsScreen?.(ctx, app)) {
        ctx.restore();
        return;
      }
    }

    const pauseSafeMargin = Math.max(10, Math.min(24, Math.round(Math.min(canvasW, canvasH) * 0.04)));
    const compactPause = !!app.device?.isMobile || canvasW < 560 || canvasH < 520;
    const panelW = Math.max(260, Math.min(520, canvasW - pauseSafeMargin * 2));
    const maxPanelH = Math.max(220, canvasH - pauseSafeMargin * 2);
    const desiredPanelH = confirmQuit ? (compactPause ? 288 : 340) : (compactPause ? 320 : 374);
    const panelH = Math.max(220, Math.min(desiredPanelH, maxPanelH));
    const panelX = Math.round((canvasW - panelW) * 0.5);
    const panelY = Math.round(Math.max(pauseSafeMargin, (canvasH - panelH) * 0.5));

    ctx.fillStyle = "rgba(10,18,30,0.94)";
    Utils.roundRect(ctx, panelX, panelY, panelW, panelH, 16);
    ctx.fill();

    ctx.strokeStyle = confirmQuit ? "rgba(255,190,90,0.90)" : "rgba(173,226,255,0.85)";
    ctx.lineWidth = 2;
    Utils.roundRect(ctx, panelX, panelY, panelW, panelH, 16);
    ctx.stroke();

    const fitPauseText = (text, maxW) => {
      const raw = String(text || "");
      if (!raw || ctx.measureText(raw).width <= maxW) return raw;
      let out = raw;
      while (out.length > 2 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
      return `${out}…`;
    };
    const titleFontSize = compactPause ? (confirmQuit ? 30 : 36) : (confirmQuit ? 38 : 46);
    const titleY = panelY + (compactPause ? 46 : 58);
    ctx.fillStyle = "#f1fbff";
    ctx.font = `800 ${titleFontSize}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(confirmQuit ? "QUIT RUN?" : "PAUSE", canvasW * 0.5, titleY);

    if (confirmQuit) {
      ctx.fillStyle = "rgba(255,244,220,0.92)";
      ctx.font = `700 ${compactPause ? 14 : 18}px Arial`;
      ctx.fillText(fitPauseText("Run wirklich beenden? Fortschritt dieser Runde geht verloren.", panelW - 34), canvasW * 0.5, panelY + (compactPause ? 88 : 104));
    }

    const gap = compactPause ? 10 : 16;
    const buttonCount = confirmQuit ? 2 : 3;
    const topBlockH = confirmQuit ? (compactPause ? 116 : 148) : (compactPause ? 96 : 116);
    const availableButtonH = Math.max(36, (panelH - topBlockH - 24 - gap * (buttonCount - 1)) / buttonCount);
    const w = Math.max(180, Math.min(292, panelW - 32));
    const h = Math.max(38, Math.min(compactPause ? 48 : 54, availableButtonH));
    const x = Math.round(canvasW * 0.5 - w * 0.5);
    const firstY = Math.round(panelY + Math.min(topBlockH, Math.max(82, panelH - 24 - (h * buttonCount + gap * (buttonCount - 1)))));

    app.ui.pauseResume = this._writeRect(app.ui.pauseResume, x, firstY, w, h);
    app.ui.pauseSettings = this._writeRect(app.ui.pauseSettings, x, firstY + h + gap, w, h);
    app.ui.pauseQuitRun = this._writeRect(app.ui.pauseQuitRun, x, firstY + (h + gap) * (confirmQuit ? 1 : 2), w, h);

    // Alte Pause-Hitboxen neutralisieren, damit keine unsichtbaren Aktionen bleiben.
    app.ui.pauseRestart = this._writeRect(app.ui.pauseRestart, 0, 0, 0, 0);
    app.ui.pauseMenu = this._writeRect(app.ui.pauseMenu, 0, 0, 0, 0);
    if (confirmQuit) app.ui.pauseSettings = this._writeRect(app.ui.pauseSettings, 0, 0, 0, 0);

    const resumeState =
      app.pointer.downId === "pause:resume"
        ? "hit"
        : app.pointer.hoverId === "pause:resume"
          ? "hover"
          : "normal";

    const settingsState =
      app.pointer.downId === "pause:settings"
        ? "hit"
        : app.pointer.hoverId === "pause:settings"
          ? "hover"
          : "normal";

    const quitState =
      app.pointer.downId === "pause:quitRun"
        ? "hit"
        : app.pointer.hoverId === "pause:quitRun"
          ? "hover"
          : "normal";

    this.drawPauseMenuButton(app.ui.pauseResume, "RESUME / CONTINUE", resumeState);
    if (!confirmQuit) this.drawPauseMenuButton(app.ui.pauseSettings, "SETTINGS / AUDIO", settingsState);
    this.drawPauseMenuButton(app.ui.pauseQuitRun, confirmQuit ? "CONFIRM QUIT" : "QUIT RUN", quitState);

    ctx.restore();
  };
})(window);
