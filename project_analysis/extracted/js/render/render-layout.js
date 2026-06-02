// render/render-layout.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-layout.js");

Renderer.prototype.updateUILayout = function updateUILayout(app) {
    const size = this.getLayoutSize();
    UI.updateLayout(size.width, size.height, app);
  };
Renderer.prototype.computeOverlayRect = function computeOverlayRect(app) {
    const overlay = app.assets?.gameOverlay;
    const hudTop = app.assets?.hudTopFull;
    const hudReady = this._isReadyImage(hudTop);

    // HUD-Slice-Projektbasis: 1536x1024. Sobald die neuen HUD-Slices geladen
    // sind, ist dieses Verhältnis die führende Overlay-/HUD-Referenz.
    const overlayW = hudReady ? 1536 : (this._isReadyImage(overlay) ? overlay.naturalWidth : 0);
    const overlayH = hudReady ? 1024 : (this._isReadyImage(overlay) ? overlay.naturalHeight : 0);

    const logicalSize = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : null;
    const layoutW = Math.max(1, Number(logicalSize?.width || this.layoutWidth || this.canvas.clientWidth || window.innerWidth || this.canvas.width));
    const layoutH = Math.max(1, Number(logicalSize?.height || this.layoutHeight || this.canvas.clientHeight || window.innerHeight || this.canvas.height));
    // 1.3.93: Render/Layout reads the last MobileFullscreen snapshot only.
    // sync() mutates app/device/CSS vars and belongs to resize/lifecycle paths.
    const mfState = window.BCBSDCMobileFullscreen?.getState?.() || window.BCBSDCMobileFullscreen?.snapshot?.() || null;
    const safeCandidate = mfState?.safeArea || window.BCBSDCMobileFullscreen?.getSafeArea?.() || app?.device?.safeArea || app?.safeArea || null;
    const hasSafeInset = !!safeCandidate && ["top", "right", "bottom", "left"].some((key) => Number(safeCandidate?.[key] || 0) > 0);
    const useSafeArea = !!(app?.device?.isMobile || app?.isMobile || hasSafeInset);
    const safe = useSafeArea ? safeCandidate : null;
    const safeTop = Math.max(0, Number(safe?.top || 0));
    const safeRight = Math.max(0, Number(safe?.right || 0));
    const safeBottom = Math.max(0, Number(safe?.bottom || 0));
    const safeLeft = Math.max(0, Number(safe?.left || 0));
    const safeW = Math.max(1, layoutW - safeLeft - safeRight);
    const safeH = Math.max(1, layoutH - safeTop - safeBottom);
    const key = `${layoutW}:${layoutH}:${overlayW}:${overlayH}:${safeTop}:${safeRight}:${safeBottom}:${safeLeft}`;

    if (key === this._perf.overlayRectKey) {
      return this._perf.overlayRect;
    }

    this._perf.overlayRectKey = key;

    /**
     * Ohne gültiges Overlay gilt auf Desktop das komplette Canvas als Zeichenfläche.
     * In Portrait wird trotzdem 9:16 gefittet, damit Gameplay/HUD stabil bleiben.
     */
    const canvasRatio = safeW / safeH;
    const isPortraitLayout = safeH > safeW || !!app?.device?.isPortrait;
    const imgRatio = isPortraitLayout ? (9 / 16) : (overlayW && overlayH ? overlayW / overlayH : canvasRatio);

    if ((!overlayW || !overlayH) && !isPortraitLayout) {
      this._perf.overlayRect.x = safeLeft;
      this._perf.overlayRect.y = safeTop;
      this._perf.overlayRect.w = safeW;
      this._perf.overlayRect.h = safeH;
      return this._perf.overlayRect;
    }

    let drawW;
    let drawH;

    if (imgRatio > canvasRatio) {
      drawW = safeW;
      drawH = drawW / imgRatio;
    } else {
      drawH = safeH;
      drawW = drawH * imgRatio;
    }

    this._perf.overlayRect.x = safeLeft + (safeW - drawW) * 0.5;
    this._perf.overlayRect.y = safeTop + (safeH - drawH) * 0.5;
    this._perf.overlayRect.w = drawW;
    this._perf.overlayRect.h = drawH;

    return this._perf.overlayRect;
  };
Renderer.prototype.getHudSliceDefs = function getHudSliceDefs() {
    return {
      topFull: { key: "hudTopFull", x: 0, y: 0, w: 1536, h: 178 },
      left: { key: "hudFrameLeft", x: 0, y: 0, w: 170, h: 1024 },
      right: { key: "hudFrameRight", x: 1366, y: 0, w: 170, h: 1024 },
      bottom: { key: "hudFrameBottom", x: 0, y: 900, w: 1536, h: 124 },
      buds: { key: "hudBudsPanel", x: 75, y: 24, w: 256, h: 84 },
      killed: { key: "hudKilledPanel", x: 328, y: 24, w: 195, h: 84 },
      level: { key: "hudLevelPanel", x: 522, y: 24, w: 130, h: 84 },
      time: { key: "hudZeitPanel", x: 652, y: 24, w: 148, h: 84 },
      lebenSchild: { key: "hudLebenSchildPanel", x: 800, y: 24, w: 213, h: 84 },
      weapon: { key: "hudWaffePanel", x: 1010, y: 24, w: 188, h: 84 },
      special: { key: "hudSpecialPanel", x: 1197, y: 24, w: 246, h: 84 },
      dronesBar: { key: "hudDronesLevelBar", x: 408, y: 94, w: 523, h: 75 },
      comboBar: { key: "hudComboBar", x: 928, y: 94, w: 196, h: 75 },
      leftCannon: { key: "hudLeftCannon", x: 0, y: 0, w: 150, h: 155 },
      rightCannon: { key: "hudRightCannon", x: 1375, y: 0, w: 161, h: 155 }
    };
  };
Renderer.prototype.isMobileHudLayout = function isMobileHudLayout(rect) {
    const layoutW = Math.max(1, Number(this.layoutWidth || this.canvas.clientWidth || window.innerWidth || rect?.w || 1));
    const layoutH = Math.max(1, Number(this.layoutHeight || this.canvas.clientHeight || window.innerHeight || rect?.h || 1));
    return layoutW < 900 || Math.min(layoutW, layoutH) < 620 || layoutW < layoutH;
  };
Renderer.prototype.getMobileHudSliceLayout = function getMobileHudSliceLayout(rect) {
    const defs = this.getHudSliceDefs();
    const keys = ["buds", "killed", "level", "time", "lebenSchild", "weapon", "special", "dronesBar", "comboBar"];
    const scale = Math.max(0.18, rect.w / 1536);
    const out = {};

    // Mobile nutzt top_hud_only.png als komplette Top-Leiste. Die Wertefelder
    // werden deshalb in denselben 1536x1024-Designkoordinaten verankert statt
    // in eine zu kleine Zweizeilen-Ersatzleiste komprimiert zu werden.
    for (const key of keys) {
      const def = defs[key];
      if (!def) continue;
      out[key] = {
        key: def.key,
        x: rect.x + def.x * scale,
        y: rect.y + def.y * scale,
        w: def.w * scale,
        h: def.h * scale
      };
    }

    return out;
  };
Renderer.prototype.getCampaignProgressLevel = function getCampaignProgressLevel(app) {
    const progress = app?.profile?.progress || app?.player?.progress || window.Player?.get?.()?.progress || {};
    const raw = Number(progress.campaignLevel || app?.campaignLevel || 1);
    const maxMission = Math.max(1, Math.floor(Number(window.CONFIG?.CAMPAIGN_UI?.totalMissions || 130)));
    return Math.max(1, Math.min(maxMission, Math.floor(raw || 1)));
  };
Renderer.prototype.getCampaignImageRect = function getCampaignImageRect(img) {
    const canvas = this.canvas;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: canvas.width, height: canvas.height };
    const canvasW = Math.max(1, Number(size.width || canvas.width));
    const canvasH = Math.max(1, Number(size.height || canvas.height));
    const iw = Math.max(1, img?.naturalWidth || 960);
    const ih = Math.max(1, img?.naturalHeight || 600);
    // Campaign-/Chapter-Artwork ist als Vollhöhe-Map angelegt. Deshalb wird
    // bewusst ausschließlich auf Canvas-Höhe skaliert; breite Motive dürfen
    // seitlich gecroppt werden, statt zu klein auf Breite eingepasst zu werden.
    const scale = Math.min(canvasW / iw, canvasH / ih);
    const w = Math.round(iw * scale);
    const h = Math.round(ih * scale);
    return {
      x: Math.round((canvasW - w) * 0.5),
      y: Math.round((canvasH - h) * 0.5),
      w,
      h
    };
  };
Renderer.prototype.fitCampaignText = function fitCampaignText(text, maxW, font) {
    const ctx = this.ctx;
    const raw = String(window.BCBSDCLanguage?.literal?.(text) || text || '');
    ctx.font = font;
    if (ctx.measureText(raw).width <= maxW) return raw;
    let out = raw;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
    return `${out}…`;
  };
Renderer.prototype.applyCampaignDebugOrFixedRect = function applyCampaignDebugOrFixedRect(app, rect, path, prevList = []) {
    if (!rect) return rect;

    const previous = Array.isArray(prevList)
      ? prevList.find((item) => item && item.id && item.id === rect.id)
      : null;
    const logical = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const base = app?.ui?.campaignImageRect || { x: 0, y: 0, w: logical.width, h: logical.height };

    const applyRelativeRect = (src) => {
      const rx = Number(src?.rx);
      const ry = Number(src?.ry);
      const rw = Number(src?.rw);
      const rh = Number(src?.rh);

      if (!Number.isFinite(rx) || !Number.isFinite(ry) || base.w <= 0 || base.h <= 0) return false;

      rect.x = base.x + rx * base.w;
      rect.y = base.y + ry * base.h;
      rect.w = Number.isFinite(rw) && rw > 0 ? rw * base.w : rect.w;
      rect.h = Number.isFinite(rh) && rh > 0 ? rh * base.h : rect.h;
      rect.rx = rx;
      rect.ry = ry;
      if (Number.isFinite(rw)) rect.rw = rw;
      if (Number.isFinite(rh)) rect.rh = rh;
      rect.anchor = src.anchor || "campaignImageRect";
      rect.reference = src.reference || "campaign_image";
      rect.debugLocked = src.debugLocked !== false;
      rect.debugRuntimeEdited = true;
      return true;
    };

    if (app?.useDebugLayout && previous) {
      if (applyRelativeRect(previous)) return rect;

      if (previous.debugLocked && previous.w > 0 && previous.h > 0) {
        rect.x = previous.x;
        rect.y = previous.y;
        rect.w = previous.w;
        rect.h = previous.h;
        rect.debugLocked = true;
      }
    }

    const projectRect = window.BCBSDC_PROJECT_CONFIG?.layout?.[String(path || "")] || null;
    if (projectRect && applyRelativeRect(projectRect)) return rect;

    if (window.UI?.applyFixedProjectRect) {
      window.UI.applyFixedProjectRect(rect, path);
    }

    return rect;
  };
Renderer.prototype.getCampaignNodeLabel = function getCampaignNodeLabel(node, levelStart = 1, levelCounter = 0) {
    const explicit = node?.displayLabel ?? node?.levelLabel ?? node?.label ?? node?.text;
    if (explicit !== undefined && explicit !== null && String(explicit).trim() !== "") {
      return String(explicit).trim();
    }

    if (String(node?.type || "level") === "special") {
      return String(node?.specialLabel || node?.icon || "★");
    }

    const level = Math.max(1, Math.floor(Number(levelStart || 1) + Number(levelCounter || 0)));
    return String(level);
  };
Renderer.prototype.getCampaignStationNodes = function getCampaignStationNodes(cfg, chapter) {
    const nodeMap = cfg?.stationNodes || {};
    return (
      nodeMap?.[chapter?.key] ||
      nodeMap?.[`chapter${chapter?.index}`] ||
      nodeMap?.[String(chapter?.index)] ||
      null
    );
  };
Renderer.prototype.getCampaignDesignSize = function getCampaignDesignSize(app, cfg) {
    const view = app?.campaignView || {};
    const design = cfg?.design || cfg?.chapterDesign || {};
    const canvas = this.canvas || app?.canvas || null;
    const logical = this.getLogicalCanvasSize
      ? this.getLogicalCanvasSize()
      : { width: canvas?.clientWidth || canvas?.width || 1, height: canvas?.clientHeight || canvas?.height || 1 };

    return {
      w: Math.max(1, Number(view.designW || design.w || design.width || logical.width || 1)),
      h: Math.max(1, Number(view.designH || design.h || design.height || logical.height || 1))
    };
  };
Renderer.prototype.getCampaignNodeRect = function getCampaignNodeRect(app, cfg, base, node) {
    const design = this.getCampaignDesignSize(app, cfg);
    const unit = String(node?.unit || node?.coords || "").toLowerCase();
    const hasDesignRect = unit === "designrect" || (
      Number(node?.x) > 1 || Number(node?.y) > 1 || Number(node?.w) > 1 || Number(node?.h) > 1
    );

    if (hasDesignRect && Number.isFinite(Number(node?.x)) && Number.isFinite(Number(node?.y))) {
      const sx = base.w / design.w;
      const sy = base.h / design.h;
      const nw = Math.max(8, Number(node.w || (Number(node.r || 34) * 2)) * sx);
      const nh = Math.max(8, Number(node.h || (Number(node.r || 34) * 2)) * sy);
      return {
        x: base.x + Number(node.x) * sx,
        y: base.y + Number(node.y) * sy,
        w: nw,
        h: nh
      };
    }

    const radius = Math.max(14, Number(node.r || 0.034) * Math.min(base.w, base.h));
    return {
      x: base.x + Number(node.x || 0.5) * base.w - radius,
      y: base.y + Number(node.y || 0.5) * base.h - radius,
      w: radius * 2,
      h: radius * 2
    };
  };
Renderer.prototype.isCampaignAssetReady = function isCampaignAssetReady(img) {
    return Boolean(img?.complete && Number(img.naturalWidth || 0) > 0 && Number(img.naturalHeight || 0) > 0);
  };
Renderer.prototype.getCampaignSplitImages = function getCampaignSplitImages(app) {
    return [app.assets?.campaignTop, app.assets?.campaignCenter, app.assets?.campaignBottom]
      .filter((img) => this.isCampaignAssetReady(img));
  };
Renderer.prototype.getCampaignViewRect = function getCampaignViewRect(img, app) {
    const canvas = this.canvas;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: canvas.width, height: canvas.height };
    const canvasW = Math.max(1, Number(size.width || canvas.width));
    const canvasH = Math.max(1, Number(size.height || canvas.height));
    const iw = Math.max(1, Number(img?.naturalWidth || img?.width || 1));
    const ih = Math.max(1, Number(img?.naturalHeight || img?.height || 1));
    const isMobile = canvasH > canvasW;
    const fit = isMobile ? 1 : Math.min(canvasW / iw, canvasH / ih);
    app.campaignView = app.campaignView || {};
    const view = app.campaignView;
    const minZoom = isMobile ? 1 : 0.9;
    const maxZoom = isMobile ? 1 : 1.6;
    view.zoom = isMobile ? 1 : Math.max(minZoom, Math.min(maxZoom, Number(view.zoom || 1)));
    view.minZoom = minZoom;
    view.maxZoom = maxZoom;
    view.designW = iw;
    view.designH = ih;
    const scale = fit * view.zoom;
    const w = Math.round(iw * scale);
    const h = Math.round(ih * scale);
    const maxPanX = Math.max(0, (w - canvasW) * 0.5);
    const maxPanY = Math.max(0, (h - canvasH) * 0.5);
    view.panX = Math.max(-maxPanX, Math.min(maxPanX, Number(view.panX || 0)));
    view.panY = Math.max(-maxPanY, Math.min(maxPanY, Number(view.panY || 0)));
    const x = Math.round((canvasW - w) * 0.5 + view.panX);
    const y = Math.round((canvasH - h) * 0.5 + view.panY);
    return { x, y, w, h };
  };
})(window);
