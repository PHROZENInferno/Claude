// render/render-background.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-background.js");

Renderer.prototype.drawAssetBg = function drawAssetBg(asset, options = {}) {
    const ctx = this.ctx;
    if (!ctx || !this._isReadyImage(asset)) return false;

    const size = this.getLayoutSize ? this.getLayoutSize() : {
      width: Math.max(1, Number(this.layoutWidth || window.innerWidth || 960)),
      height: Math.max(1, Number(this.layoutHeight || window.innerHeight || 600))
    };
    const width = Math.max(1, Number(size.width || 1));
    const height = Math.max(1, Number(size.height || 1));
    const iw = Math.max(1, Number(asset.naturalWidth || asset.width || 1));
    const ih = Math.max(1, Number(asset.naturalHeight || asset.height || 1));
    const canvasRatio = width / height;
    const imgRatio = iw / ih;

    const fitMode = String(options.fitMode || asset.fitMode || "cover");
    const useContain = fitMode === "contain" || fitMode === "menu-contain";
    const useHeight = fitMode === "height" || fitMode === "campaign-height" || fitMode === "height-cover";

    let drawW;
    let drawH;

    if (useHeight) {
      drawH = height;
      drawW = drawH * imgRatio;
      if (fitMode === "height-cover" && drawW < width) {
        drawW = width;
        drawH = drawW / imgRatio;
      }
    } else if (useContain ? imgRatio > canvasRatio : imgRatio < canvasRatio) {
      drawW = width;
      drawH = drawW / imgRatio;
    } else {
      drawH = height;
      drawW = drawH * imgRatio;
    }

    const alignX = Number.isFinite(Number(options.alignX ?? asset.alignX)) ? Number(options.alignX ?? asset.alignX) : 0.5;
    const alignY = Number.isFinite(Number(options.alignY ?? asset.alignY)) ? Number(options.alignY ?? asset.alignY) : 0.5;
    const offsetX = Number(options.offsetX || asset.offsetX || 0);
    const offsetY = Number(options.offsetY || asset.offsetY || 0);
    const alpha = Number.isFinite(Number(options.alpha ?? asset.alpha)) ? Number(options.alpha ?? asset.alpha) : 1;

    const x = (width - drawW) * Math.max(0, Math.min(1, alignX)) + offsetX;
    const y = (height - drawH) * Math.max(0, Math.min(1, alignY)) + offsetY;

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    ctx.drawImage(asset, x, y, drawW, drawH);
    ctx.restore();
    return true;
  };
Renderer.prototype.drawBackgroundLayer = function drawBackgroundLayer(app, playRect) {
    const rect = playRect || this.computeOverlayRect(app);
    const bgBuf = app.buffers?.background;

    const mobilePortrait = !!app?.device?.isMobile && (!!app?.device?.isPortrait || rect.h > rect.w);
    if (mobilePortrait || !bgBuf?.canvas) {
      return this.drawParallaxBackground(app, rect);
    }

    const ctx = this.ctx;
    const canvas = this.canvas;

    const centerX = rect.x + rect.w * 0.5;
    const podNormX = (app.net.x - centerX) / Math.max(1, rect.w * 0.5);

    const shiftX = -podNormX * (rect.w * 0.02);
    const shiftY = Math.abs(podNormX) * (rect.h * 0.01);

    const fullscreen =
      rect.x === 0 &&
      rect.y === 0 &&
      rect.w === this.layoutWidth &&
      rect.h === this.layoutHeight;

    if (fullscreen) {
      ctx.drawImage(bgBuf.canvas, shiftX, shiftY, bgBuf.width, bgBuf.height);
      this.drawGrowboxLedParallax(app, rect, 0, 0);
      return true;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    ctx.drawImage(bgBuf.canvas, shiftX, shiftY, bgBuf.width, bgBuf.height);
    this.drawGrowboxLedParallax(app, rect, shiftX, shiftY);

    ctx.restore();
    return true;
  };
Renderer.prototype.drawGrowboxLedParallax = function drawGrowboxLedParallax(app, rect, shiftX = 0, shiftY = 0) {
    const ctx = this.ctx;
    const levelRaw = app?.run?.level ?? app?.combat?.weaponLevel ?? 1;
    const level = Math.max(1, Math.floor(Number(levelRaw) || 1));
    const cycle = Math.floor((level - 1) / 5);
    const ledsOn = cycle % 2 === 0;
    const opacity = ledsOn ? 0.28 : 0.12;

    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    const topGlow = ctx.createLinearGradient(0, rect.y + shiftY, 0, rect.y + rect.h + shiftY);
    if (ledsOn) {
      topGlow.addColorStop(0, `rgba(214,170,255,${opacity})`);
      topGlow.addColorStop(0.3, "rgba(170,220,255,0.10)");
      topGlow.addColorStop(1, "rgba(7,13,22,0.08)");
    } else {
      topGlow.addColorStop(0, "rgba(12,20,34,0.34)");
      topGlow.addColorStop(0.4, "rgba(8,12,22,0.18)");
      topGlow.addColorStop(1, "rgba(3,6,12,0.22)");
    }
    ctx.fillStyle = topGlow;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    const ledCount = Math.max(5, Math.floor(rect.w / 180));
    const y = rect.y + 8 + shiftY * 0.25;
    for (let i = 0; i < ledCount; i += 1) {
      const x = rect.x + ((i + 0.5) / ledCount) * rect.w + shiftX * 0.35;
      const radius = Math.max(18, rect.w * 0.018);
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      if (ledsOn) {
        g.addColorStop(0, "rgba(222,196,255,0.36)");
        g.addColorStop(0.35, "rgba(160,220,255,0.20)");
        g.addColorStop(1, "rgba(120,150,255,0)");
      } else {
        g.addColorStop(0, "rgba(140,160,190,0.09)");
        g.addColorStop(1, "rgba(110,130,170,0)");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
Renderer.prototype.drawParallaxBackground = function drawParallaxBackground(app, playRect) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const rect = playRect || this.computeOverlayRect(app);
    const mobilePortrait = !!app?.device?.isMobile && (!!app?.device?.isPortrait || rect.h > rect.w);
    const parallaxCfg = window.CONFIG?.RENDERER?.parallax || {};
    const mobileCfg = parallaxCfg.mobilePortrait || {};
    const bg = mobilePortrait && this._isReadyImage(app.assets?.parallaxMobilePortraitBg)
      ? app.assets.parallaxMobilePortraitBg
      : app.assets?.parallaxBg;

    const fullscreen =
      rect.x === 0 &&
      rect.y === 0 &&
      rect.w === this.layoutWidth &&
      rect.h === this.layoutHeight;

    if (!this._isReadyImage(bg)) {
      if (!fullscreen) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.clip();
      }

      const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      grad.addColorStop(0, "#081425");
      grad.addColorStop(0.5, "#0b2038");
      grad.addColorStop(1, "#040a12");
      ctx.fillStyle = grad;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      if (!fullscreen) ctx.restore();
      return true;
    }

    const boost = mobilePortrait ? 1 : (CONFIG.PARALLAX_BOOST || 1.0);
    const cfgShiftX = mobilePortrait ? Number(mobileCfg.shiftX ?? CONFIG.PARALLAX_X ?? 0.03) : Number(CONFIG.PARALLAX_X || 0.03);
    const cfgShiftY = mobilePortrait ? Number(mobileCfg.shiftY ?? CONFIG.PARALLAX_Y ?? 0.015) : Number(CONFIG.PARALLAX_Y || 0.015);
    const maxShiftX = rect.w * cfgShiftX * boost;
    const maxShiftY = rect.h * cfgShiftY * boost;

    const centerX = rect.x + rect.w * 0.5;
    const centerY = rect.y + rect.h * 0.5;
    const podNormX = Math.max(-1, Math.min(1, (app.net.x - centerX) / Math.max(1, rect.w * 0.5)));
    const shiftX = -podNormX * maxShiftX;
    const shiftY = Math.abs(podNormX) * maxShiftY;

    const baseZoom = mobilePortrait ? Number(mobileCfg.baseZoom ?? 1.0) : Number(CONFIG.PARALLAX_BASE_ZOOM || 1.05);
    const edgeZoom = mobilePortrait ? Number(mobileCfg.edgeZoom ?? 0.06) : Number(CONFIG.PARALLAX_EDGE_ZOOM || 0.02) * boost;
    const scale = Math.max(0.01, baseZoom + Math.abs(podNormX) * edgeZoom);

    const iw = Math.max(1, Number(bg.naturalWidth || bg.width || 1));
    const ih = Math.max(1, Number(bg.naturalHeight || bg.height || 1));
    const imgRatio = iw / ih;
    const rectRatio = rect.w / rect.h;
    const fitMode = mobilePortrait ? String(mobileCfg.fitMode || "height-cover") : String(parallaxCfg.fitMode || "cover");

    let baseW;
    let baseH;
    if (fitMode === "height" || fitMode === "height-cover") {
      baseH = rect.h;
      baseW = baseH * imgRatio;
      if (fitMode === "height-cover" && baseW < rect.w) {
        baseW = rect.w;
        baseH = baseW / imgRatio;
      }
    } else if (fitMode === "contain") {
      if (imgRatio > rectRatio) {
        baseW = rect.w;
        baseH = baseW / imgRatio;
      } else {
        baseH = rect.h;
        baseW = baseH * imgRatio;
      }
    } else {
      if (imgRatio < rectRatio) {
        baseW = rect.w;
        baseH = baseW / imgRatio;
      } else {
        baseH = rect.h;
        baseW = baseH * imgRatio;
      }
    }

    const drawW = baseW * scale;
    const drawH = baseH * scale;
    const alignX = mobilePortrait ? Number(mobileCfg.alignX ?? 0.5) : 0.5;
    const alignY = mobilePortrait ? Number(mobileCfg.alignY ?? 0.5) : 0.5;
    const anchorX = -drawW * Math.max(0, Math.min(1, alignX));
    const anchorY = -drawH * Math.max(0, Math.min(1, alignY));

    const rotation = podNormX * (mobilePortrait ? Number(mobileCfg.rotation ?? 0) : Number(CONFIG.PARALLAX_ROTATION || 0) * boost);
    const skew = podNormX * (mobilePortrait ? Number(mobileCfg.skew ?? 0) : Number(CONFIG.PARALLAX_SKEW || 0) * boost);

    ctx.save();
    if (!fullscreen) {
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();
    }

    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);
    if (skew !== 0) ctx.transform(1, 0, skew, 1, 0, 0);
    ctx.drawImage(bg, anchorX + shiftX, anchorY + shiftY, drawW, drawH);
    ctx.restore();
    return true;
  };
Renderer.prototype.drawIntroBackground = function drawIntroBackground(app) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));

    if (this.drawAssetBg(app.assets?.introBg, { fitMode: "contain" })) return;
    if (this.drawAssetBg(app.assets?.fallbackBg, { fitMode: "contain" })) return;

    const grad = ctx.createLinearGradient(0, 0, 0, canvasH);
    grad.addColorStop(0, "#050b14");
    grad.addColorStop(1, "#000");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  };
Renderer.prototype.pickTitleBackground = function pickTitleBackground(app) {
    return app.assets.menuBg;
  };
Renderer.prototype.pickSubmenuBackground = function pickSubmenuBackground(app) {
    return app.assets.menuBg;
  };
Renderer.prototype.drawMenuBackground = function drawMenuBackground(asset, app) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));

    /**
     * Menü-/Hub-Grafiken sind als komplette UI-Backplates angelegt. Sie dürfen
     * nicht wie Gameplay-Backdrops per cover überzoomt werden, sonst wirken sie
     * zu groß und werden seitlich/vertikal abgeschnitten. Für Menüs wird daher
     * contain genutzt: ganze PNG sichtbar, zentriert, ohne Verzerrung.
     */
    if (this.drawAssetBg(asset, { fitMode: "menu-contain" })) return;
    if (this.drawAssetBg(app.assets?.fallbackBg, { fitMode: "menu-contain" })) return;

    ctx.fillStyle = "#030303";
    ctx.fillRect(0, 0, canvasW, canvasH);
  };
Renderer.prototype.drawCampaignFallbackBackground = function drawCampaignFallbackBackground(title) {
    const ctx = this.ctx;
    const size = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.canvas.width, height: this.canvas.height };
    const canvasW = Math.max(1, Number(size.width || this.canvas.width));
    const canvasH = Math.max(1, Number(size.height || this.canvas.height));
    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, "#041014");
    grad.addColorStop(0.5, "#0b1f2c");
    grad.addColorStop(1, "#180a20");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = "rgba(0,229,255,0.12)";
    ctx.fillRect(0, 0, canvasW, 3);
    ctx.fillStyle = "#e8fbff";
    ctx.font = "900 34px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#00E5FF";
    ctx.shadowBlur = 12;
    ctx.fillText(title, canvasW * 0.5, 58);
    ctx.shadowBlur = 0;
  };
Renderer.prototype.drawCampaignChapterButtonImage = function drawCampaignChapterButtonImage(app, rect, chapterIndex, locked) {
    const ctx = this.ctx;
    const img = app.assets?.[`campaignButton${chapterIndex}`];
    if (!this.isCampaignAssetReady(img)) return false;
    const logical = this.getLogicalCanvasSize ? this.getLogicalCanvasSize() : { width: this.layoutWidth || this.canvas.width, height: this.layoutHeight || this.canvas.height };
    const base = app?.ui?.campaignImageRect || { x: 0, y: 0, w: logical.width, h: logical.height };
    ctx.save();
    if (locked) ctx.globalAlpha = 0.52;
    ctx.beginPath();
    Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 18);
    ctx.clip();
    // Die Campaign-Button-Sprites sind Fullscreen-Teilstücke und werden
    // daher in Basisgröße gezeichnet; die Clip-Fläche bildet den Klickbereich.
    ctx.drawImage(img, base.x, base.y, base.w, base.h);
    ctx.restore();
    return true;
  };
})(window);
