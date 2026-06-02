/**
 * render/render-campaign-screens.js
 * -----------------------------------------------------------------------------
 * Campaign-Select, Chapter-Panels und Chapter-Detail-Screen.
 *
 * Phase 6 Screen-Renderer-Split: Diese Datei erweitert Renderer.prototype mit
 * einer fachlich abgegrenzten Screen-Gruppe. Die Render-Pipeline ruft weiterhin
 * dieselben Methodennamen auf.
 */
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-campaign-screens.js");

Renderer.prototype.renderCampaignSelect = function renderCampaignSelect(app) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));
    const cfg = window.CONFIG?.CAMPAIGN_UI || {};
    const img = app.assets?.campaignMain;
    const progressLevel = this.getCampaignProgressLevel(app);
    const chapters = cfg.chapters || [];
    const buttons = (cfg.chapterButtons || []).slice(0, cfg.visibleChapterCount || 6);

    if (!app.ui) app.ui = {};
    const prevChapterButtons = Array.isArray(app.ui.campaignChapterButtons) ? app.ui.campaignChapterButtons.slice() : [];
    app.ui.campaignChapterButtons = [];
    app.ui.campaignStationButtons = [];

    ctx.save();
    ctx.fillStyle = "#03080f";
    ctx.fillRect(0, 0, canvasW, canvasH);

    if (this.isCampaignAssetReady(img)) {
      const rect = this.getCampaignViewRect(img, app);
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
      app.ui.campaignImageRect = this._writeRect(app.ui.campaignImageRect, rect.x, rect.y, rect.w, rect.h);
    } else {
      this.drawCampaignFallbackBackground("CAMPAIGN");
      app.ui.campaignImageRect = this._writeRect(app.ui.campaignImageRect, 0, 0, canvasW, canvasH);
    }

    let base = app.ui.campaignImageRect;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < buttons.length; i += 1) {
      const spec = buttons[i];
      const chapter = chapters.find((c) => Number(c.index) === Number(spec.chapter));
      if (!chapter) continue;
      const r = this.applyCampaignDebugOrFixedRect(app, {
        id: `campaign:chapter:${chapter.index}`,
        chapter: chapter.index,
        locked: progressLevel < chapter.firstMission,
        x: base.x + spec.x * base.w,
        y: base.y + spec.y * base.h,
        w: spec.w * base.w,
        h: spec.h * base.h,
        label: chapter.label || `CHAPTER ${chapter.index}`,
        kind: "button",
        screen: "campaign"
      }, `ui.campaignChapterButtons.${i}`, prevChapterButtons);
      app.ui.campaignChapterButtons.push(r);

      const hover = app.pointer.hoverId === r.id;
      const pulse = hover ? (1 + Math.sin(performance.now() * 0.006 + i) * 0.03) : 1;
      const imageDrawn = this.drawCampaignChapterButtonImage(app, r, chapter.index, r.locked);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (hover && !r.locked) {
        ctx.fillStyle = "rgba(255,255,255,0.10)";
        Utils.roundRect(ctx, r.x + 2, r.y + 2, Math.max(4, r.w - 4), Math.max(4, r.h - 4), 18);
        ctx.shadowColor = "#7ef7ff";
        ctx.shadowBlur = 16;
        ctx.fill();
      }
      ctx.strokeStyle = r.locked ? "rgba(255,80,80,0.72)" : hover ? "rgba(255,255,255,0.96)" : "rgba(0,229,255,0.64)";
      ctx.lineWidth = hover ? 4 : 2;
      ctx.shadowColor = r.locked ? "#ff3434" : "#00E5FF";
      ctx.shadowBlur = hover ? 18 : 8;
      Utils.roundRect(ctx, r.x - (pulse - 1) * r.w * 0.5, r.y - (pulse - 1) * r.h * 0.5, r.w * pulse, r.h * pulse, 18);
      ctx.stroke();
      ctx.restore();

      if (!imageDrawn) {
        ctx.fillStyle = r.locked ? "rgba(255,204,204,0.90)" : hover ? "rgba(255,255,255,0.95)" : "rgba(228,247,255,0.88)";
        const chapterFont = `900 ${Math.max(10, Math.min(18, Math.round(r.h * 0.085)))}px Arial`;
        ctx.font = chapterFont;
        ctx.fillText(this.fitCampaignText(chapter.label || `CHAPTER ${chapter.index}`, Math.max(30, r.w - 12), chapterFont), r.x + r.w * 0.5, r.y + r.h - Math.max(16, r.h * 0.07));
      }
      this.drawCampaignLockedOverlay(r, r.locked);
    }

    // 1.9.7: status plaque is clamped to the visible canvas; no fixed-width spill on narrow desktop/mobile.
    const statusBoxW = Math.min(310, Math.max(220, canvasW - 32));
    const statusBoxX = Math.round(Math.max(10, Math.min(20, canvasW - statusBoxW - 10)));
    ctx.fillStyle = "rgba(0,0,0,0.56)";
    Utils.roundRect(ctx, statusBoxX, 18, statusBoxW, 46, 12);
    ctx.fill();
    ctx.fillStyle = "#dffaff";
    const statusFont = "800 14px Arial";
    ctx.font = statusFont;
    ctx.textAlign = "left";
    ctx.fillText(this.fitCampaignText(`Campaign Progress: Mission ${progressLevel}`, statusBoxW - 28, statusFont), statusBoxX + 18, 41);

    this.drawCampaignBackButton(app);

    if (app.campaignLockedNotice?.until > performance.now()) {
      this.drawCampaignNotice(app, app.campaignLockedNotice.text);
    }
    ctx.restore();
  };

Renderer.prototype.drawCampaignChapterPanels = function drawCampaignChapterPanels(app, chapter, base) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const progressLevel = this.getCampaignProgressLevel(app);
    const firstMission = Math.max(1, Math.floor(Number(chapter?.firstMission || 1)));
    const missionCount = Math.max(1, Math.floor(Number(chapter?.missionCount || 1)));
    const lastMission = firstMission + missionCount - 1;
    const completed = Math.max(0, Math.min(missionCount, progressLevel - firstMission + 1));
    const title = chapter?.label || `CHAPTER ${chapter?.index || 1}`;
    const panelW = Math.min(360, Math.max(230, base.w * 0.27));
    const panelH = 86;
    const x = Math.round(Math.max(18, Math.min(canvasW - panelW - 18, base.x + base.w - panelW - 24)));
    const y = Math.round(Math.max(76, base.y + 22));

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    Utils.roundRect(ctx, x, y, panelW, panelH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,229,255,0.46)';
    ctx.lineWidth = 1.25;
    Utils.roundRect(ctx, x, y, panelW, panelH, 14);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const titleFont = '900 15px Arial';
    ctx.fillStyle = '#ffffff';
    ctx.font = titleFont;
    ctx.fillText(this.fitCampaignText(title, panelW - 28, titleFont), x + 14, y + 26);

    const bodyFont = '800 12px Arial';
    ctx.font = bodyFont;
    ctx.fillStyle = '#bdefff';
    ctx.fillText(this.fitCampaignText(`Mission ${firstMission}–${lastMission} · frei: ${completed}/${missionCount}`, panelW - 28, bodyFont), x + 14, y + 48);

    const barX = x + 14;
    const barY = y + 62;
    const barW = panelW - 28;
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    Utils.roundRect(ctx, barX, barY, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(57,255,20,0.78)';
    Utils.roundRect(ctx, barX, barY, Math.max(4, barW * completed / missionCount), 8, 4);
    ctx.fill();
    ctx.restore();
  };

Renderer.prototype.renderCampaignChapter = function renderCampaignChapter(app) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));
    const cfg = window.CONFIG?.CAMPAIGN_UI || {};
    const chapters = cfg.chapters || [];
    const chapterIndex = Math.max(1, Math.floor(Number(app.campaignChapterIndex || 1)));
    const chapter = chapters.find((c) => Number(c.index) === chapterIndex) || chapters[0] || { index: 1, firstMission: 1, label: "CHAPTER I" };
    const img = app.assets?.[`campaignChapter${chapter.index}`];
    const progressLevel = this.getCampaignProgressLevel(app);
    const missionPerChapter = Math.max(1, Number(chapter.missionCount || cfg.missionPerChapter || 10));
    const grid = cfg.stationGrid || { x: 0.1, y: 0.25, w: 0.8, h: 0.5, cols: 6, rows: 4, gapX: 0.022, gapY: 0.04 };

    if (!app.ui) app.ui = {};
    const prevChapterButtons = Array.isArray(app.ui.campaignChapterButtons) ? app.ui.campaignChapterButtons.slice() : [];
    const prevStationButtons = Array.isArray(app.ui.campaignStationButtons) ? app.ui.campaignStationButtons.slice() : [];
    const prevLoadoutButtons = Array.isArray(app.ui.campaignLoadoutButtons) ? app.ui.campaignLoadoutButtons.slice() : [];
    const prevPickerButtons = Array.isArray(app.ui.campaignPickerButtons) ? app.ui.campaignPickerButtons.slice() : [];
    app.ui.campaignChapterButtons = [];
    app.ui.campaignStationButtons = [];
    app.ui.campaignLoadoutButtons = [];
    app.ui.campaignPickerButtons = [];

    ctx.save();
    ctx.fillStyle = "#03080f";
    ctx.fillRect(0, 0, canvasW, canvasH);

    if (img?.complete && img.naturalWidth > 0) {
      const rect = this.getCampaignViewRect(img, app);
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
      app.ui.campaignImageRect = this._writeRect(app.ui.campaignImageRect, rect.x, rect.y, rect.w, rect.h);
    } else {
      this.drawCampaignFallbackBackground(chapter.label || `CHAPTER ${chapter.index}`);
      app.ui.campaignImageRect = this._writeRect(app.ui.campaignImageRect, 0, 0, canvasW, canvasH);
    }

    const base = app.ui.campaignImageRect;
    const explicitNodes = this.getCampaignStationNodes(cfg, chapter);

    if (Array.isArray(explicitNodes) && explicitNodes.length > 0) {
      let levelCounter = 0;
      const levelStart = Math.max(1, Math.floor(Number(chapter.levelStart || chapter.firstMission || 1)));
      for (let i = 0; i < Math.min(explicitNodes.length, missionPerChapter); i += 1) {
        const node = explicitNodes[i] || {};
        const isSpecial = String(node.type || "level") === "special";
        const mission = Number(chapter.firstMission || 1) + i;
        const nodeRect = this.getCampaignNodeRect(app, cfg, base, node);
        const label = this.getCampaignNodeLabel(node, levelStart, levelCounter);
        if (!isSpecial && node?.displayLabel == null && node?.levelLabel == null) levelCounter += 1;

        const r = this.applyCampaignDebugOrFixedRect(app, {
          id: `campaign:mission:${mission}`,
          mission,
          chapter: chapter.index,
          locked: progressLevel < mission,
          x: nodeRect.x,
          y: nodeRect.y,
          w: nodeRect.w,
          h: nodeRect.h,
          label: isSpecial ? "SPECIAL" : `MISSION ${mission}`,
          displayLabel: label,
          nodeType: isSpecial ? "special" : "level",
          kind: "button",
          screen: "campaign"
        }, `ui.campaignStationButtons.${i}`, prevStationButtons);
        app.ui.campaignStationButtons.push(r);

        const state = app.pointer.downId === r.id ? "hit" : app.pointer.hoverId === r.id ? "hover" : "normal";
        this.drawCampaignStationButton(r, label, state, isSpecial);
      }
    } else {
      const cols = Math.max(1, Math.floor(grid.cols || 5));
      const rows = Math.max(1, Math.floor(grid.rows || 2));
      const gapX = Number(grid.gapX || 0) * base.w;
      const gapY = Number(grid.gapY || 0) * base.h;
      const areaX = base.x + Number(grid.x || 0.1) * base.w;
      const areaY = base.y + Number(grid.y || 0.25) * base.h;
      const areaW = Number(grid.w || 0.8) * base.w;
      const areaH = Number(grid.h || 0.5) * base.h;
      const cellW = (areaW - gapX * (cols - 1)) / cols;
      const cellH = (areaH - gapY * (rows - 1)) / rows;

      for (let i = 0; i < missionPerChapter; i += 1) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const mission = Number(chapter.firstMission || 1) + i;
        const r = this.applyCampaignDebugOrFixedRect(app, {
          id: `campaign:mission:${mission}`,
          mission,
          chapter: chapter.index,
          locked: progressLevel < mission,
          x: areaX + col * (cellW + gapX),
          y: areaY + row * (cellH + gapY),
          w: cellW,
          h: cellH,
          label: `MISSION ${mission}`,
          kind: "button",
          screen: "campaign"
        }, `ui.campaignStationButtons.${i}`, prevStationButtons);
        app.ui.campaignStationButtons.push(r);

        const hover = app.pointer.hoverId === r.id;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = r.locked ? "rgba(80,20,20,0.20)" : hover ? "rgba(0,229,255,0.20)" : "rgba(0,229,255,0.075)";
        Utils.roundRect(ctx, r.x, r.y, r.w, r.h, 16);
        ctx.fill();
        ctx.strokeStyle = r.locked ? "rgba(255,70,70,0.48)" : hover ? "rgba(255,255,255,0.90)" : "rgba(0,229,255,0.58)";
        ctx.lineWidth = hover ? 3 : 1.5;
        ctx.shadowColor = r.locked ? "#ff3434" : "#00E5FF";
        ctx.shadowBlur = hover ? 14 : 5;
        Utils.roundRect(ctx, r.x, r.y, r.w, r.h, 16);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = r.locked ? "#ffb4b4" : "#e8fbff";
        ctx.font = `900 ${Math.max(14, Math.round(r.h * 0.20))}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(mission), r.x + r.w * 0.5, r.y + r.h * 0.5);
        if (r.locked) {
          ctx.font = `800 ${Math.max(9, Math.round(r.h * 0.10))}px Arial`;
          ctx.fillText("LOCK", r.x + r.w * 0.5, r.y + r.h * 0.69);
        }
      }
    }

    this.drawCampaignChapterPanels(app, chapter, base);

    if (Number(app.campaignPendingMission || 0) > 0) {
      const loadout = app.campaignLoadout || (app.campaignLoadout = { weaponSlots: [null, null, null], droneSlots: [null, null] });
      const compactView = base.w < 860 || base.h < 620;
      const usePortrait = base.h > base.w * 1.12;
      const skinAspect = usePortrait ? (941 / 1672) : (1465 / 1073);
      const maxW = base.w * (usePortrait ? 0.74 : 0.84);
      const maxH = base.h * (usePortrait ? 0.90 : 0.86);
      // 1.9.7: Loadout panel may never exceed the visible campaign base, even on very narrow viewports.
      const panelMaxW = Math.max(1, Math.min(maxW, base.w - 8));
      const panelMinW = Math.min(panelMaxW, Math.max(260, Math.min(320, base.w - 12)));
      let panelW = Math.max(panelMinW, Math.min(panelMaxW, maxH * skinAspect));
      let panelH = panelW / skinAspect;
      if (panelH > maxH) {
        panelH = maxH;
        panelW = Math.min(panelMaxW, panelH * skinAspect);
      }
      panelW = Math.round(panelW);
      panelH = Math.round(panelH);
      const panelX = Math.round(base.x + (base.w - panelW) * 0.5);
      const panelY = Math.round(base.y + (base.h - panelH) * 0.5);
      const slotW = compactView ? 74 : 82;
      const slotH = compactView ? 32 : 36;
      const weaponOpts = ["sprayer", "machine", "laser", "rocket", "cluster", "flamethrower", "plasma", "missile", "implosion", "atomizer", "singularity", "tesla", "graviton", "nanite", "reality"];
      const droneOpts = ["atk", "def", "magnet", "antiPest"];
      const weaponThumbByType = { sprayer: "pod2", machine: "pod2", laser: "pod3", rocket: "pod4", cluster: "pod5", flamethrower: "pod6", plasma: "pod7", missile: "pod8", implosion: "pod9", atomizer: "pod10", singularity: "pod11", tesla: "pod12", graviton: "pod13", nanite: "pod14", reality: "pod15" };
      const droneThumbByType = { atk: "atkDroneIdle", def: "defDroneIdle", magnet: "magnetDroneIdle", antiPest: "antiPestDroneIdle" };
      const drawLoadoutThumb = (rect, type, value) => {
        const isWeapon = type === "weapon";
        const key = isWeapon ? weaponThumbByType[value] : droneThumbByType[value];
        const img = key ? app.assets?.[key] : null;
        ctx.fillStyle = isWeapon ? "rgba(0,120,255,0.24)" : "rgba(57,255,20,0.20)";
        Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, Math.round(rect.h * 0.45));
        ctx.fill();
        if (img) {
          const pad = 4;
          const iw = Math.max(1, Number(img.naturalWidth || img.width || 1));
          const ih = Math.max(1, Number(img.naturalHeight || img.height || 1));
          const fit = Math.min((rect.w - pad * 2) / iw, (rect.h - pad * 2) / ih);
          ctx.drawImage(img, rect.x + (rect.w - iw * fit) * 0.5, rect.y + (rect.h - ih * fit) * 0.5, iw * fit, ih * fit);
        }
      };

      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.fillRect(base.x, base.y, base.w, base.h);
      ctx.save();
      ctx.filter = "blur(8px)";
      ctx.globalAlpha = 0.18;
      ctx.drawImage(this.canvas, base.x, base.y, base.w, base.h, base.x, base.y, base.w, base.h);
      ctx.restore();
      const skinLandscape = app.assets?.campaignLoadoutSkin16x9 || null;
      const skinPortrait = app.assets?.campaignLoadoutSkin9x16 || null;
      const skin = usePortrait ? (skinPortrait || skinLandscape) : (skinLandscape || skinPortrait);
      const isRenderableImage = (img) => !!(img && img.complete && Number(img.naturalWidth || img.width || 0) > 0 && Number(img.naturalHeight || img.height || 0) > 0);
      const skinReady = isRenderableImage(skin);
      if (skinReady) {
        ctx.drawImage(skin, panelX, panelY, panelW, panelH);
      } else {
        ctx.fillStyle = "rgba(4,12,24,0.92)";
        Utils.roundRect(ctx, panelX, panelY, panelW, panelH, 18);
        ctx.fill();
        ctx.strokeStyle = "rgba(50,190,255,0.75)";
        ctx.lineWidth = 2.4;
        Utils.roundRect(ctx, panelX, panelY, panelW, panelH, 18);
        ctx.stroke();
      }
      const designW = usePortrait ? 941 : 1465;
      const designH = usePortrait ? 1672 : 1073;
      const sx = (v) => panelX + (v / designW) * panelW;
      const sy = (v) => panelY + (v / designH) * panelH;
      const sr = (x, y, w, h) => ({ x: Math.round(sx(x)), y: Math.round(sy(y)), w: Math.round((w / designW) * panelW), h: Math.round((h / designH) * panelH) });
      ctx.fillStyle = "#ecf8ff";
      const loadoutTitleFont = `900 ${Math.max(18, Math.min(compactView ? 26 : 34, Math.round(panelH * 0.048)))}px Arial`;
      ctx.font = loadoutTitleFont;
      ctx.textAlign = "center";
      ctx.fillText(this.fitCampaignText(`MISSION ${Math.floor(app.campaignPendingMission)} LOADOUT`, Math.max(80, panelW - 120), loadoutTitleFont), panelX + panelW * 0.5, sy(usePortrait ? 80 : 90));
      ctx.fillStyle = "#6dd5ff";
      const loadoutSubFont = `800 ${Math.max(11, Math.min(compactView ? 16 : 19, Math.round(panelH * 0.029)))}px Arial`;
      ctx.font = loadoutSubFont;
      ctx.fillText(this.fitCampaignText("3 WEAPON SLOTS / 2 DRONES", Math.max(80, panelW - 120), loadoutSubFont), panelX + panelW * 0.5, sy(usePortrait ? 114 : 124));
      const dialogId = "campaign:loadout:dialog";
      app.ui.activeDialogId = dialogId;
      app.ui.campaignLoadoutDialog = { id: dialogId, x: panelX, y: panelY, w: panelW, h: panelH, kind: "dialog", screen: "campaign" };
      const closeRect = usePortrait ? sr(840, 32, 78, 72) : sr(1328, 36, 89, 75);
      const closeBtn = { id: "campaign:loadout:close", parentDialogId: dialogId, x: closeRect.x, y: closeRect.y, w: closeRect.w, h: closeRect.h, kind: "button", screen: "campaign" };
      app.ui.campaignLoadoutCloseButton = closeBtn;
      app.ui.campaignLoadoutButtons.push(closeBtn);
      const closeHover = app.pointer.hoverId === closeBtn.id;
      ctx.fillStyle = closeHover ? "rgba(255,80,80,0.55)" : "rgba(255,80,80,0.3)"; Utils.roundRect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 8); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = `900 ${Math.max(14, Math.round(closeBtn.h * 0.52))}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("X", closeBtn.x + closeBtn.w * 0.5, closeBtn.y + closeBtn.h * 0.52);
      ctx.textBaseline = "alphabetic";

      const startBase = usePortrait ? sr(184, 1426, 573, 146) : sr(413, 916, 636, 109);
      startBase.y = Math.min(panelY + panelH - startBase.h - 8, startBase.y + Math.round(startBase.h * 0.08));
      const startBtn = { id: "campaign:chapter:start", parentDialogId: dialogId, x: startBase.x, y: startBase.y, w: startBase.w, h: startBase.h, kind: "button", screen: "campaign" };
      app.ui.campaignChapterStartButton = startBtn;
      const startHover = app.pointer.hoverId === startBtn.id;
      ctx.fillStyle = startHover ? "rgba(255,193,46,0.62)" : "rgba(230,160,15,0.48)"; Utils.roundRect(ctx, startBtn.x, startBtn.y, startBtn.w, startBtn.h, 12); ctx.fill();
      ctx.fillStyle = "#fff8de";
      const startFont = `900 ${Math.max(16, Math.round(startBtn.h * 0.34))}px Arial`;
      ctx.font = startFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.fitCampaignText("START MISSION", Math.max(40, startBtn.w - 24), startFont), startBtn.x + startBtn.w * 0.5, startBtn.y + startBtn.h * 0.52);
      ctx.textBaseline = "alphabetic";

      app.campaignLoadoutCursor = app.campaignLoadoutCursor || { weapon: 0, drone: 0 };
      app.campaignLoadoutAnim = app.campaignLoadoutAnim || { weapon: Number(app.campaignLoadoutCursor.weapon || 0), drone: Number(app.campaignLoadoutCursor.drone || 0) };
      const drawCarouselGroup = (kind, title, options, box, slotCount) => {
        // 1.9.7: Responsive carousel/slot grid. Every visual element is clipped to its group box.
        const safeBox = {
          x: Math.round(box.x),
          y: Math.round(box.y),
          w: Math.max(64, Math.round(box.w)),
          h: Math.max(96, Math.round(box.h))
        };
        const centerX = Math.round(safeBox.x + safeBox.w * 0.5);
        const topY = safeBox.y;
        const idxKey = kind === "weapon" ? "weapon" : "drone";
        const targetIndex = ((Number(app.campaignLoadoutCursor[idxKey]) || 0) + options.length) % options.length;
        let animIndex = Number(app.campaignLoadoutAnim[idxKey]);
        if (!Number.isFinite(animIndex)) animIndex = targetIndex;
        let delta = targetIndex - animIndex;
        if (delta > options.length / 2) delta -= options.length;
        if (delta < -options.length / 2) delta += options.length;
        animIndex += delta * 0.28;
        app.campaignLoadoutAnim[idxKey] = animIndex;
        const baseIndex = Math.floor(animIndex);
        const frac = animIndex - baseIndex;
        const currentIndex = ((Math.round(animIndex) % options.length) + options.length) % options.length;
        const currentValue = options[currentIndex];
        const innerPad = Math.max(8, Math.min(compactView ? 14 : 18, safeBox.w * 0.045));
        const titleFont = `900 ${Math.max(11, Math.min(compactView ? 14 : 16, Math.round(safeBox.h * 0.085)))}px Arial`;
        const titleY = topY + Math.max(12, Math.min(18, safeBox.h * 0.065));
        const pickerBtnW = Math.max(30, Math.min(40, safeBox.w * 0.12));
        const pickerBtnH = Math.max(16, Math.min(20, safeBox.h * 0.09));
        const cardW = Math.round(Math.max(66, Math.min(compactView ? 210 : 320, safeBox.w - innerPad * 2, safeBox.w * (compactView ? 0.52 : 0.42))));
        const cardH = Math.round(Math.max(44, Math.min(compactView ? 92 : 126, safeBox.h * 0.34, safeBox.h - 96)));
        const cardTop = Math.round(topY + Math.max(24, Math.min(safeBox.h * 0.16, titleY + 12)));
        const slotCountSafe = Math.max(1, Math.floor(slotCount || 1));
        const slotGap = Math.max(6, Math.min(kind === "weapon" ? 16 : 18, safeBox.w * 0.026));
        const availableSlotW = Math.max(20, (safeBox.w - innerPad * 2 - slotGap * (slotCountSafe - 1)) / slotCountSafe);
        const desiredSlotW = compactView ? (kind === "weapon" ? 86 : 104) : (kind === "weapon" ? 132 : 150);
        const scaledSlotW = Math.round(Math.max(36, Math.min(desiredSlotW, availableSlotW)));
        const scaledSlotH = Math.round(Math.max(22, Math.min(compactView ? 54 : 70, safeBox.h * 0.19, scaledSlotW * (kind === "weapon" ? 0.45 : 0.50))));
        const slotY = Math.round(Math.min(safeBox.y + safeBox.h - scaledSlotH - innerPad, topY + safeBox.h * 0.74));
        const downY = Math.round(Math.min(slotY - pickerBtnH - 6, cardTop + cardH + 8));
        const cardRect = {
          x: Math.round(centerX - cardW * 0.5),
          y: Math.min(cardTop, Math.max(topY + pickerBtnH + 6, downY - cardH - 8)),
          w: cardW,
          h: cardH
        };

        ctx.save();
        Utils.roundRect(ctx, safeBox.x + 1, safeBox.y + 1, Math.max(2, safeBox.w - 2), Math.max(2, safeBox.h - 2), 14);
        ctx.clip();
        ctx.fillStyle = kind === "weapon" ? "#7fd4ff" : "#9cfb7a";
        ctx.font = titleFont;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.fillText(this.fitCampaignText(title, Math.max(40, safeBox.w - innerPad * 2), titleFont), safeBox.x + safeBox.w * 0.5, titleY);
        ctx.textAlign = "left";
        const upBtn = { id: `campaign:picker:${kind}:prev`, parentDialogId: dialogId, x: Math.round(centerX - pickerBtnW * 0.5), y: Math.round(topY + 2), w: pickerBtnW, h: pickerBtnH, kind: "button", screen: "campaign" };
        const downBtn = { id: `campaign:picker:${kind}:next`, parentDialogId: dialogId, x: Math.round(centerX - pickerBtnW * 0.5), y: downY, w: pickerBtnW, h: pickerBtnH, kind: "button", screen: "campaign" };
        app.ui.campaignPickerButtons.push(upBtn, downBtn);
        const upHover = app.pointer.hoverId === upBtn.id;
        const downHover = app.pointer.hoverId === downBtn.id;
        ctx.fillStyle = upHover ? "rgba(0,190,255,0.46)" : "rgba(0,190,255,0.26)"; Utils.roundRect(ctx, upBtn.x, upBtn.y, upBtn.w, upBtn.h, 8); ctx.fill();
        ctx.fillStyle = downHover ? "rgba(0,190,255,0.46)" : "rgba(0,190,255,0.26)"; Utils.roundRect(ctx, downBtn.x, downBtn.y, downBtn.w, downBtn.h, 8); ctx.fill();
        ctx.fillStyle = "#d6f7ff"; ctx.font = "900 12px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("▲", upBtn.x + upBtn.w * 0.5, upBtn.y + upBtn.h * 0.52); ctx.fillText("▼", downBtn.x + downBtn.w * 0.5, downBtn.y + downBtn.h * 0.52);
        ctx.textBaseline = "alphabetic";
        const sideW = Math.round(cardW * 0.70);
        const sideH = Math.round(cardH * 0.70);
        const trackStep = Math.round(Math.max(cardW * 0.64, Math.min(safeBox.w * 0.38, cardW * 0.80)));
        const drawItem = (offset, w, h, alpha) => {
          const idx = ((baseIndex + offset) % options.length + options.length) % options.length;
          const value = options[idx];
          const ix = Math.round(centerX - w * 0.5 + (offset - frac) * trackStep);
          const iy = Math.round(cardRect.y + (cardH - h) * 0.5);
          ctx.save();
          ctx.globalAlpha = alpha;
          drawLoadoutThumb({ x: ix, y: iy, w, h }, kind, value);
          ctx.restore();
        };
        drawItem(-1, sideW, sideH, 0.48);
        drawItem(0, cardW, cardH, 1);
        drawItem(1, sideW, sideH, 0.48);

        const sidePickPrev = { id: `campaign:picker:${kind}:prev`, parentDialogId: dialogId, x: Math.max(safeBox.x, Math.round(centerX - trackStep - sideW * 0.5)), y: Math.round(cardRect.y + (cardH - sideH) * 0.5), w: Math.min(sideW, safeBox.w), h: sideH, kind: "button", screen: "campaign" };
        const sidePickNext = { id: `campaign:picker:${kind}:next`, parentDialogId: dialogId, x: Math.min(safeBox.x + safeBox.w - sideW, Math.round(centerX + trackStep - sideW * 0.5)), y: Math.round(cardRect.y + (cardH - sideH) * 0.5), w: Math.min(sideW, safeBox.w), h: sideH, kind: "button", screen: "campaign" };
        app.ui.campaignPickerButtons.push(sidePickPrev, sidePickNext);

        const centerPick = { id: `campaign:picker:${kind}:select:${currentValue}`, parentDialogId: dialogId, x: cardRect.x, y: cardRect.y, w: cardRect.w, h: cardRect.h, kind: "button", screen: "campaign" };
        app.ui.campaignPickerButtons.push(centerPick);
        const centerHover = app.pointer.hoverId === centerPick.id;
        ctx.strokeStyle = centerHover ? "rgba(255,255,255,0.95)" : "rgba(130,220,255,0.85)"; ctx.lineWidth = centerHover ? 3 : 2; Utils.roundRect(ctx, centerPick.x, centerPick.y, centerPick.w, centerPick.h, 16); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "700 10px Arial"; ctx.textAlign = "left";
        ctx.fillText(this.fitCampaignText(String(currentValue).toUpperCase(), Math.max(40, centerPick.w - 16), ctx.font), centerPick.x + 8, centerPick.y + centerPick.h - 10);
        const totalW = slotCountSafe * scaledSlotW + (slotCountSafe - 1) * slotGap;
        for (let i = 0; i < slotCountSafe; i += 1) {
          const r = { id: `campaign:loadout:${kind}:${i}`, parentDialogId: dialogId, x: Math.round(centerX - totalW * 0.5 + i * (scaledSlotW + slotGap)), y: slotY, w: scaledSlotW, h: scaledSlotH, kind: "button", screen: "campaign" };
          app.ui.campaignLoadoutButtons.push(r);
          drawLoadoutThumb(r, kind, kind === "weapon" ? loadout.weaponSlots[i] : loadout.droneSlots[i]);
          const slotHover = app.pointer.hoverId === r.id;
          ctx.strokeStyle = slotHover ? "rgba(255,255,255,0.92)" : "rgba(130,220,255,0.55)";
          ctx.lineWidth = slotHover ? 2.4 : 1.4;
          Utils.roundRect(ctx, r.x, r.y, r.w, r.h, Math.round(r.h * 0.45));
          ctx.stroke();
        }
        ctx.restore();
      };
      const yOffset = usePortrait ? Math.round(panelH * 0.02) : Math.round(panelH * 0.025);
      const weaponTop = (usePortrait ? sr(74, 183, 785, 488).y : sr(63, 140, 1344, 294).y) + yOffset;
      const droneTop = (usePortrait ? sr(72, 860, 789, 383).y : sr(64, 558, 1342, 259).y) + yOffset;
      const weaponBox = usePortrait ? sr(74, 183, 785, 488) : sr(63, 140, 1344, 294);
      weaponBox.y = weaponTop;
      weaponBox.h = Math.max(220, droneTop - weaponTop);
      const droneBox = usePortrait ? sr(72, 860, 789, 383) : sr(64, 558, 1342, 259);
      droneBox.y = droneTop;
      droneBox.h = Math.max(190, startBtn.y - droneTop);
      drawCarouselGroup("weapon", "CHOOSE YOUR WEAPONS", weaponOpts, weaponBox, 3);
      drawCarouselGroup("drone", "CHOOSE YOUR DRONES", droneOpts, droneBox, 2);
      const helperY = Math.round(Math.min(droneBox.y - 10, weaponBox.y + Math.max(22, weaponBox.h * 0.94)));
      ctx.fillStyle = "rgba(195,235,255,0.86)";
      const helperFont = `700 ${compactView ? 12 : 15}px Arial`;
      ctx.font = helperFont;
      ctx.textAlign = "left";
      ctx.fillText(this.fitCampaignText("Wähle dein Equipment", Math.max(90, Math.min(panelW - 36, weaponBox.w - 16)), helperFont), Math.max(panelX + 18, weaponBox.x + 8), helperY);
      ctx.restore();
    } else {
      app.ui.activeDialogId = "";
      app.ui.campaignLoadoutDialog = null;
      app.ui.campaignChapterStartButton = null;
    }

    // 1.9.7: chapter status plaque is clamped like the main campaign status plaque.
    const chapterStatusW = Math.min(390, Math.max(220, canvasW - 32));
    const chapterStatusX = Math.round(Math.max(10, Math.min(20, canvasW - chapterStatusW - 10)));
    ctx.fillStyle = "rgba(0,0,0,0.56)";
    Utils.roundRect(ctx, chapterStatusX, 18, chapterStatusW, 46, 12);
    ctx.fill();
    ctx.fillStyle = "#dffaff";
    const chapterStatusFont = "800 14px Arial";
    ctx.font = chapterStatusFont;
    ctx.textAlign = "left";
    ctx.fillText(this.fitCampaignText(`${chapter.label || `CHAPTER ${chapter.index}`} · Progress Mission ${progressLevel}`, chapterStatusW - 28, chapterStatusFont), chapterStatusX + 18, 41);

    this.drawCampaignBackButton(app);

    if (app.campaignLockedNotice?.until > performance.now()) {
      this.drawCampaignNotice(app, app.campaignLockedNotice.text);
    }
    ctx.restore();
  };

})(window);
