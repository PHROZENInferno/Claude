// gfx/screen-settings-gfx.js
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);
  const drawButton = (...args) => parts.drawButton?.(...args);
  const drawDialogButton = (...args) => parts.drawDialogButton?.(...args);
  const drawSmallText = (...args) => parts.drawSmallText?.(...args);
  const fitText = (...args) => (parts.fitText ? parts.fitText(...args) : String(args[1] || ""));
  const clampText = (...args) => (parts.clampText ? parts.clampText(...args) : fitText(...args));
  const getUiScroll = (...args) => (parts.getUiScroll ? parts.getUiScroll(...args) : 0);
  const setUiScroll = (...args) => (parts.setUiScroll ? parts.setUiScroll(...args) : 0);
  const drawScrollBar = (...args) => parts.drawScrollBar?.(...args);

  function normalizePanelRect(rect, w, h, pad = 10, minW = 280, minH = 240) {
    const bounds = { x: 0, y: 0, w: Math.max(1, Number(w || 1)), h: Math.max(1, Number(h || 1)) };
    if (global.BCBSDCDialogGuard?.normalizeRect) {
      return global.BCBSDCDialogGuard.normalizeRect(rect, bounds, { pad, minW, minH });
    }
    if (!rect) return rect;
    rect.w = Math.max(minW, Math.min(rect.w, bounds.w - pad * 2));
    rect.h = Math.max(minH, Math.min(rect.h, bounds.h - pad * 2));
    rect.x = Math.max(pad, Math.min(bounds.w - rect.w - pad, rect.x));
    rect.y = Math.max(pad, Math.min(bounds.h - rect.h - pad, rect.y));
    return rect;
  }

function drawSettingsScreen(ctx, app) {
  const key = String(app.menu?.selectedMain || "");
  if (key !== "avsetup" && key !== "controls" && key !== "gamepad_select") return false;

  const { w, h } = getLayoutSizeFromContext(ctx);
  const compact = w < 620 || h < 560;
  const pauseSettings = app?.scene === global.Scenes?.GAME && !!app?.run?.paused;
  const margin = Math.max(8, Math.min(26, Math.min(w, h) * 0.035));
  const backButton = !pauseSettings ? (app?.ui?.backButton || window.UI?.backButton || null) : null;
  const reservedBottom = pauseSettings ? margin : (backButton ? Math.max(62, h - Number(backButton.y || 0) + 8) : 64);
  const availableH = Math.max(260, h - margin * 2 - reservedBottom);
  // 1.4.7: Audio/Video dialog gets more usable space so desktop/tablet
  // settings normally fit without a scrollbar. Mobile still clamps safely.
  const panelW = Math.min(compact ? 900 : 1040, Math.max(300, w - margin * 2));
  const preferredPanelH = key === "avsetup" ? (compact ? 620 : 700) : (compact ? 580 : 660);
  const panelH = Math.max(260, Math.min(preferredPanelH, availableH));
  const x = Math.round(w * 0.5 - panelW / 2);
  const y = Math.round(Math.max(margin, (h - reservedBottom - panelH) * 0.5));
  const prevSettingsPanel = app.ui.settingsPanel || null;
  app.ui.settingsPanel = applyDynamicDebugRect(app, {
    id: `settings:${key}:panel`,
    x,
    y,
    w: panelW,
    h: panelH,
    kind: "dialog",
    screen: key,
    label: key === "avsetup" ? "AUDIO / VIDEO" : key === "controls" ? "STEUERUNG" : "GAMEPAD SELECT"
  }, "ui.settingsPanel", prevSettingsPanel);
  const panel = normalizePanelRect(app.ui.settingsPanel, w, h, margin, 300, 260);
  const closeSize = compact ? 36 : 34;
  const prevSettingsClose = app.ui.settingsClose || null;
  app.ui.settingsClose = applyDynamicDebugRect(app, {
    id: "settings:close",
    x: Math.round(panel.x + panel.w - closeSize - 12),
    y: Math.round(panel.y + 12),
    w: closeSize,
    h: closeSize,
    kind: "button",
    screen: key,
    label: "X"
  }, "ui.settingsClose", prevSettingsClose);
  const pad = compact ? Math.max(18, Math.min(30, panel.w * 0.07)) : Math.max(46, Math.min(70, panel.w * 0.09));
  const sliderW = Math.max(170, panel.w - pad * 2);

  app.ui.settingControls = app.ui.settingControls || [];
  app.ui.settingControls.length = 0;
  app.ui.settingControlRects = app.ui.settingControlRects || {};
  app.ui.settingControlRects = {};
  const prevSettingControls = app.ui._prevSettingControls || [];
  const registerSettingControl = (rect, id) => {
    const keyName = uiPathKey(id || rect?.id || rect?.action || "setting_control");
    const path = `ui.settingControlRects.${keyName}`;
    rect.id = rect.id || id || `settings:${keyName}`;
    rect.kind = rect.kind || "button";
    rect.screen = rect.screen || key;
    applyDynamicDebugRect(app, rect, path, prevSettingControls.find((item) => item?.id === rect.id));
    app.ui.settingControlRects[keyName] = rect;
    app.ui.settingControls.push(rect);
    return rect;
  };

  if (key === "gamepad_select" && typeof navigator.getGamepads === "function") {
    app.connectedGamepads = Array.from(navigator.getGamepads())
      .filter(Boolean)
      .map((pad) => ({
        index: pad.index,
        id: pad.id || `Gamepad ${pad.index}`,
        buttons: pad.buttons?.length || 0,
        axes: pad.axes?.length || 0
      }));
  }

  ctx.save();
  ctx.fillStyle = "rgba(6,14,16,0.90)";
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 24);
  ctx.fill();
  ctx.strokeStyle = "#39FF14";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 24);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${compact ? 23 : 30}px Sport, Urban, Arial`;

  const contentTop = panel.y + (compact ? 64 : 82);
  const contentBottom = panel.y + panel.h - (compact ? 16 : 20);
  const contentAreaBase = {
    key: `settings:${key}`,
    x: panel.x + Math.max(14, pad * 0.30),
    y: contentTop,
    w: panel.w - Math.max(28, pad * 0.60),
    h: Math.max(112, contentBottom - contentTop),
    maxScroll: 0
  };
  const contentArea = contentAreaBase;
  const clipContent = (draw, maxScroll) => {
    const max = Math.max(0, Math.ceil(Number(maxScroll || 0)));
    const needsScroll = max > 2;
    const barW = needsScroll ? Math.max(6, Math.min(8, Math.round(panel.w * 0.008))) : 0;
    const area = Object.assign(contentArea, {
      maxScroll: max,
      scrollbarVisible: needsScroll,
      scrollbarWidth: barW || undefined,
      scrollbarOutside: true,
      scrollbarOutsideGap: needsScroll ? Math.max(8, Math.min(18, Math.round(panel.w * 0.015))) : 0,
      scrollbarMaxX: panel.x + panel.w - Math.max(18, barW + 12)
    });
    app.ui.infoScrollArea = area;
    const scroll = setUiScroll(app, area.key, getUiScroll(app, area.key), area.maxScroll);
    ctx.save();
    ctx.beginPath();
    Utils.roundRect(ctx, area.x, area.y, area.w, area.h, 14);
    ctx.clip();
    draw(scroll);
    ctx.restore();
    // 1.4.7: draw scrollbar only when there is actual overflow.
    if (needsScroll) drawScrollBar(ctx, area, scroll, area.maxScroll);
    return scroll;
  };

  if (key === "avsetup") {
    ctx.fillText("AUDIO / VIDEO", panel.x + panel.w / 2, panel.y + (compact ? 42 : 58));

    const columnGap = compact ? 14 : 26;
    const cardPad = compact ? 14 : 18;
    const cardTop = contentArea.y + (compact ? 8 : 12);
    const desktopColumns = !compact && panel.w >= 760;
    const btnH = compact ? 36 : 40;
    const btnGap = compact ? 10 : 12;
    const audioStep = compact ? 56 : 66;
    const videoStep = compact ? 56 : 64;

    const drawSectionTitle = (text, x, y, w) => {
      ctx.save();
      ctx.textAlign = "left";
      ctx.fillStyle = "#00E5FF";
      ctx.font = `900 ${compact ? 13 : 15}px Arial`;
      ctx.fillText(text, x, y);
      ctx.restore();
    };

    const drawCard = (rect) => {
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.20)";
      Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 18);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,229,255,0.28)";
      ctx.lineWidth = 1;
      Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 18);
      ctx.stroke();
      ctx.restore();
    };

    if (desktopColumns) {
      const colW = Math.max(260, Math.floor((contentArea.w - columnGap) / 2));
      const audioCard = { x: contentArea.x, y: cardTop, w: colW, h: Math.max(260, contentArea.h - 8) };
      const videoCard = { x: contentArea.x + colW + columnGap, y: cardTop, w: contentArea.w - colW - columnGap, h: Math.max(260, contentArea.h - 8) };
      const contentMax = Math.max(audioCard.y + audioCard.h, videoCard.y + videoCard.h) - (contentArea.y + contentArea.h);

      clipContent((scroll) => {
        const sy = (v) => v - scroll;
        drawCard({ ...audioCard, y: sy(audioCard.y) });
        drawCard({ ...videoCard, y: sy(videoCard.y) });

        const audioX = audioCard.x + cardPad;
        const videoX = videoCard.x + cardPad;
        const innerAudioW = Math.max(190, audioCard.w - cardPad * 2);
        const innerVideoW = Math.max(190, videoCard.w - cardPad * 2);
        const audioY = audioCard.y + cardPad + 28;
        const videoY = videoCard.y + cardPad + 28;
        const btnW = Math.min(360, innerVideoW);
        const buttonX = videoX + innerVideoW / 2 - btnW / 2;
        const buttonTop = videoY + videoStep + 30;

        drawSectionTitle("AUDIO", audioX, sy(audioCard.y + cardPad + 6), innerAudioW);
        drawSettingsSlider(ctx, app, "audio.master", "GAIN / MASTER", app.settings.audio.master, 0, 1, audioX, sy(audioY), innerAudioW, "%");
        drawSettingsSlider(ctx, app, "audio.music", "MUSIK", app.settings.audio.music, 0, 1, audioX, sy(audioY + audioStep), innerAudioW, "%");
        drawSettingsSlider(ctx, app, "audio.sfx", "SFX", app.settings.audio.sfx, 0, 1, audioX, sy(audioY + audioStep * 2), innerAudioW, "%");

        drawSectionTitle("VIDEO", videoX, sy(videoCard.y + cardPad + 6), innerVideoW);
        drawSettingsSlider(ctx, app, "video.effects", "EFFEKTSTÄRKE", app.settings.video.effects, 0, 1, videoX, sy(videoY), innerVideoW, "%");

        const gfxBtn = { id: "settings:fxQuality", x: buttonX, y: sy(buttonTop), w: btnW, h: btnH, action: "cycleFxQuality" };
        const menuFxBtn = { id: "settings:menuFx", x: buttonX, y: sy(buttonTop + btnH + btnGap), w: btnW, h: btnH, action: "toggleMenuFx" };
        const benchBtn = { id: "settings:graphicsBenchmark", x: buttonX, y: sy(buttonTop + (btnH + btnGap) * 2), w: btnW, h: btnH, action: "runGraphicsBenchmark" };
        const controlsBtn = { id: "settings:openControls", x: buttonX, y: sy(buttonTop + (btnH + btnGap) * 3), w: btnW, h: btnH, action: "openControlsSettings" };
        registerSettingControl(gfxBtn, "settings:fxQuality");
        registerSettingControl(menuFxBtn, "settings:menuFx");
        registerSettingControl(benchBtn, "settings:graphicsBenchmark");
        registerSettingControl(controlsBtn, "settings:openControls");
        const gfxValue = String(window.BCBSDCFxQuality?.get?.(app) || app.settings.video.fxQuality || "auto").toUpperCase();
        const profileValue = String(app.renderProfile?.id || app.quality?.profileId || "").replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase();
        drawButton(ctx, gfxBtn, `GRAFIK: ${gfxValue}${profileValue ? " / " + profileValue : ""}`, "#00E5FF");
        drawButton(ctx, menuFxBtn, (app.device?.isMobile || app.isMobile) ? "MENU FX: OFF (MOBILE)" : (app.settings.video.menuFx ? "MENU FX: ON" : "MENU FX: OFF"), (app.device?.isMobile || app.isMobile) ? "#6f8f88" : (app.settings.video.menuFx ? "#39FF14" : "#ff6a6a"));
        const benchText = app.ui?.benchmarkMessage || "BENCHMARK TEST";
        drawButton(ctx, benchBtn, benchText, "#FFD45C");
        if (app.ui?.benchmarkResult) {
          const r = app.ui.benchmarkResult;
          const tiny = compact ? 10 : 11;
          ctx.save();
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(255,255,255,0.78)";
          ctx.font = `700 ${tiny}px Arial`;
          const phaseLine = (r.phases || []).filter(p => p.label !== "warmup").map(p => `${p.label}:${p.avgFps}`).join("  ");
          let line = phaseLine || `GPU:${r.gpuShaderCount || 0} PIXI:${r.pixiActive ? "ON" : "OFF"}`;
          const maxW = Math.max(40, btnW - 18);
          while (line.length > 4 && ctx.measureText(line).width > maxW) line = line.slice(0, -2) + "…";
          // 1.9.7: Benchmark result stays inside benchmark button; never in the gap over the controls button.
          ctx.beginPath();
          Utils.roundRect(ctx, benchBtn.x + 6, benchBtn.y + Math.max(4, benchBtn.h * 0.52), Math.max(2, benchBtn.w - 12), Math.max(8, benchBtn.h * 0.42), 8);
          ctx.clip();
          ctx.fillText(line, benchBtn.x + benchBtn.w / 2, benchBtn.y + benchBtn.h - Math.max(6, tiny * 0.35));
          ctx.restore();
        }
        drawButton(ctx, controlsBtn, "STEUERUNG / INPUT", "#FF4FD8");
      }, contentMax);
    } else {
      const btnW = Math.min(compact ? 290 : 360, panel.w - pad * 2);
      const btnHLocal = btnH;
      const baseX = panel.x + pad;
      const sliderWLocal = Math.max(170, panel.w - pad * 2);
      const baseY = contentArea.y + 32;
      const buttonX = panel.x + panel.w / 2 - btnW / 2;
      const buttonTop = baseY + audioStep * 4 + (compact ? 22 : 26);
      const contentMax = (buttonTop + btnHLocal * 4 + btnGap * 3 + 22) - (contentArea.y + contentArea.h);

      clipContent((scroll) => {
        const sy = (v) => v - scroll;
        drawSectionTitle("AUDIO", baseX, sy(baseY - 26), sliderWLocal);
        drawSettingsSlider(ctx, app, "audio.master", "GAIN / MASTER", app.settings.audio.master, 0, 1, baseX, sy(baseY), sliderWLocal, "%");
        drawSettingsSlider(ctx, app, "audio.music", "MUSIK", app.settings.audio.music, 0, 1, baseX, sy(baseY + audioStep), sliderWLocal, "%");
        drawSettingsSlider(ctx, app, "audio.sfx", "SFX", app.settings.audio.sfx, 0, 1, baseX, sy(baseY + audioStep * 2), sliderWLocal, "%");
        drawSectionTitle("VIDEO", baseX, sy(baseY + audioStep * 3 - 26), sliderWLocal);
        drawSettingsSlider(ctx, app, "video.effects", "EFFEKTSTÄRKE", app.settings.video.effects, 0, 1, baseX, sy(baseY + audioStep * 3), sliderWLocal, "%");

        const gfxBtn = { id: "settings:fxQuality", x: buttonX, y: sy(buttonTop), w: btnW, h: btnHLocal, action: "cycleFxQuality" };
        const menuFxBtn = { id: "settings:menuFx", x: buttonX, y: sy(buttonTop + btnHLocal + btnGap), w: btnW, h: btnHLocal, action: "toggleMenuFx" };
        const benchBtn = { id: "settings:graphicsBenchmark", x: buttonX, y: sy(buttonTop + (btnHLocal + btnGap) * 2), w: btnW, h: btnHLocal, action: "runGraphicsBenchmark" };
        const controlsBtn = { id: "settings:openControls", x: buttonX, y: sy(buttonTop + (btnHLocal + btnGap) * 3), w: btnW, h: btnHLocal, action: "openControlsSettings" };
        registerSettingControl(gfxBtn, "settings:fxQuality");
        registerSettingControl(menuFxBtn, "settings:menuFx");
        registerSettingControl(benchBtn, "settings:graphicsBenchmark");
        registerSettingControl(controlsBtn, "settings:openControls");
        const gfxValue = String(window.BCBSDCFxQuality?.get?.(app) || app.settings.video.fxQuality || "auto").toUpperCase();
        const profileValue = String(app.renderProfile?.id || app.quality?.profileId || "").replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase();
        drawButton(ctx, gfxBtn, `GRAFIK: ${gfxValue}${profileValue ? " / " + profileValue : ""}`, "#00E5FF");
        drawButton(ctx, menuFxBtn, (app.device?.isMobile || app.isMobile) ? "MENU FX: OFF (MOBILE)" : (app.settings.video.menuFx ? "MENU FX: ON" : "MENU FX: OFF"), (app.device?.isMobile || app.isMobile) ? "#6f8f88" : (app.settings.video.menuFx ? "#39FF14" : "#ff6a6a"));
        drawButton(ctx, benchBtn, app.ui?.benchmarkMessage || "BENCHMARK TEST", "#FFD45C");
        drawButton(ctx, controlsBtn, "STEUERUNG / INPUT", "#FF4FD8");
      }, contentMax);
    }
  } else if (key === "controls") {
    ctx.fillText("STEUERUNG", panel.x + panel.w / 2, panel.y + (compact ? 42 : 58));
    const step = compact ? 58 : 70;
    const btnW = Math.min(380, panel.w - pad * 2);
    const btnH = compact ? 36 : 42;
    const btnGap = compact ? 10 : 12;
    const baseX = panel.x + pad;
    const baseY = contentArea.y + 22;
    const buttonX = panel.x + panel.w / 2 - btnW / 2;
    const buttonTop = baseY + step * 3 + (compact ? 18 : 24);
    const contentMax = (buttonTop + btnH * 2 + btnGap + 22) - (contentArea.y + contentArea.h);

    clipContent((scroll) => {
      const sy = (v) => v - scroll;
      drawSettingsSlider(ctx, app, "controls.keyboardSpeed", "TASTATUR POD SPEED", app.settings.controls.keyboardSpeed, 0.5, 1.5, baseX, sy(baseY), sliderW, "%");
      drawSettingsSlider(ctx, app, "controls.mouseSpeed", "MAUS / TOUCH POD SPEED", app.settings.controls.mouseSpeed, 0.5, 1.5, baseX, sy(baseY + step), sliderW, "%");
      drawSettingsSlider(ctx, app, "controls.gamepadSpeed", "GAMEPAD POD SPEED", app.settings.controls.gamepadSpeed, 0.5, 1.5, baseX, sy(baseY + step * 2), sliderW, "%");

      const btn = { id: "settings:openGamepadSelect", x: buttonX, y: sy(buttonTop), w: btnW, h: btnH, action: "openGamepadSelect" };
      const avBtn = { id: "settings:openAvSetup", x: buttonX, y: sy(buttonTop + btnH + btnGap), w: btnW, h: btnH, action: "openAvSettings" };
      registerSettingControl(btn, "settings:openGamepadSelect");
      registerSettingControl(avBtn, "settings:openAvSetup");
      drawButton(ctx, btn, "GAMEPAD AUSWÄHLEN", "#00E5FF");
      drawButton(ctx, avBtn, "AUDIO / VIDEO", "#FF4FD8");
    }, contentMax);
  } else if (key === "gamepad_select") {
    ctx.fillText("GAMEPAD SELECT", panel.x + panel.w / 2, panel.y + (compact ? 42 : 58));
    const pads = Array.isArray(app.connectedGamepads) ? app.connectedGamepads : [];
    const listX = panel.x + (compact ? 22 : 56);
    const listW = panel.w - (compact ? 44 : 112);
    const rowH = 48;
    const rowGap = 10;
    const listY = panel.y + (compact ? 80 : 105);
    const listH = Math.max(90, panel.h - (compact ? 112 : 140));
    app.ui.infoScrollArea = {
      key: "gamepad_select",
      x: listX,
      y: listY,
      w: listW,
      h: listH,
      maxScroll: Math.max(0, pads.length * (rowH + rowGap) - listH),
      scrollbarOutside: true,
      scrollbarOutsideGap: 10,
      scrollbarMaxX: panel.x + panel.w - 22
    };
    const scroll = setUiScroll(app, "gamepad_select", getUiScroll(app, "gamepad_select"), app.ui.infoScrollArea.maxScroll);

    if (!pads.length) {
      ctx.fillStyle = "#b8d8d0";
      ctx.font = "700 14px Arial";
      drawSmallText(ctx, "Kein Gamepad erkannt. Einmal Button am Pad drücken und erneut öffnen.", listX, listY + 30, listW, "#b8d8d0", 14, 3);
    }

    ctx.save();
    ctx.beginPath();
    Utils.roundRect(ctx, listX, listY, listW, listH, 14);
    ctx.clip();
    pads.forEach((pad, i) => {
      const row = { id: `settings:gamepad:${pad.index}`, x: listX, y: listY + i * (rowH + rowGap) - scroll, w: listW, h: rowH, action: "selectGamepad", index: pad.index };
      registerSettingControl(row, `settings:gamepad:${pad.index}`);
      ctx.fillStyle = Number(app.settings.controls.selectedGamepadIndex) === pad.index ? "rgba(57,255,20,0.24)" : "rgba(12,24,26,0.92)";
      Utils.roundRect(ctx, row.x, row.y, row.w, row.h, 14);
      ctx.fill();
      ctx.strokeStyle = "#00E5FF";
      ctx.lineWidth = 1.5;
      Utils.roundRect(ctx, row.x, row.y, row.w, row.h, 14);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 14px Arial";
      ctx.textAlign = "left";
      ctx.fillText(fitText(ctx, `${pad.index}: ${pad.id}`, row.w - 34, "800 14px Arial"), row.x + 18, row.y + 30);
    });
    ctx.restore();
    if (app.ui.infoScrollArea.maxScroll > 2) drawScrollBar(ctx, app.ui.infoScrollArea, scroll, app.ui.infoScrollArea.maxScroll);
  }

  drawDialogButton(ctx, app, app.ui.settingsClose, "X", "#ff6a6a");
  app.ui._prevSettingControls = app.ui.settingControls.map((item) => ({ ...item }));

  ctx.restore();
  return true;
}

function drawSettingsSlider(ctx, app, path, label, value, min, max, x, y, w, suffix) {
  const h = 34;
  const rectId = `settings:slider:${path}`;
  const keyName = uiPathKey(rectId);
  const prev = Array.isArray(app?.ui?._prevSettingControls)
    ? app.ui._prevSettingControls.find((item) => item?.id === rectId)
    : null;
  const controlRect = applyDynamicDebugRect(app, {
    id: rectId,
    x,
    y: y - 10,
    w,
    h: h + 20,
    type: "slider",
    screen: String(app?.menu?.selectedMain || "settings"),
    path,
    min,
    max,
    kind: "slider",
    label
  }, `ui.settingControlRects.${keyName}`, prev);
  x = controlRect.x;
  y = controlRect.y + 10;
  w = controlRect.w;
  const ratio = Math.max(0, Math.min(1, (Number(value) - min) / Math.max(0.0001, max - min)));
  const knobRadius = Math.max(11, Math.min(15, Math.round(h * 0.44)));
  const trackX = x + knobRadius;
  const trackW = Math.max(24, w - knobRadius * 2);
  const knobX = trackX + ratio * trackW;
  const display = suffix === "x"
    ? `${Number(value).toFixed(2)}x`
    : `${Math.round(Number(value) * 100)}%`;
  // 1.9.7: Slider-Label und Wert bekommen getrennte Maxbreiten, damit sie auf Mobile nicht kollidieren.
  const labelFont = "800 14px Arial";
  const valueFont = "800 14px Arial";
  ctx.font = valueFont;
  const valueMaxW = Math.min(Math.max(42, ctx.measureText(display).width + 8), Math.max(42, w * 0.34));
  const labelMaxW = Math.max(42, w - valueMaxW - 14);

  ctx.textAlign = "left";
  ctx.fillStyle = "#b8d8d0";
  ctx.font = labelFont;
  const fitSettingsLabel = clampText(ctx, label, labelMaxW, labelFont);
  ctx.fillText(fitSettingsLabel, x, y - 10);

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = valueFont;
  ctx.fillText(clampText(ctx, display, valueMaxW, valueFont), x + w, y - 10);

  ctx.fillStyle = "rgba(0,0,0,0.62)";
  Utils.roundRect(ctx, trackX, y, trackW, h, 17);
  ctx.fill();

  ctx.fillStyle = "rgba(57,255,20,0.50)";
  Utils.roundRect(ctx, trackX, y, Math.max(12, ratio * trackW), h, 17);
  ctx.fill();

  ctx.strokeStyle = "#00E5FF";
  ctx.lineWidth = 1.5;
  Utils.roundRect(ctx, trackX, y, trackW, h, 17);
  ctx.stroke();

  ctx.fillStyle = "#39FF14";
  ctx.beginPath();
  ctx.arc(knobX, y + h / 2, knobRadius, 0, Math.PI * 2);
  ctx.fill();

  app.ui.settingControlRects[keyName] = controlRect;
  app.ui.settingControls.push(controlRect);
}


  Object.assign(parts, { drawSettingsScreen, drawSettingsSlider });

  global.BudGfxScreenRefresh?.();
})(window);
