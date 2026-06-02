// render/hud/hud-assets.js
// 1.3.93: split from render/render-hud.js; attaches HUD hud-assets methods to Renderer.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/hud/hud-assets.js");

Renderer.prototype.drawHudSliceImage = function drawHudSliceImage(app, rect, def) {
    if (!app?.assets || !rect || !def) return false;
    const img = app.assets[def.key];
    if (!this._isReadyImage(img)) return false;

    const x = rect.x + (def.x / 1536) * rect.w;
    const y = rect.y + (def.y / 1024) * rect.h;
    const w = (def.w / 1536) * rect.w;
    const h = (def.h / 1024) * rect.h;

    if (!global.BCBSDCSpriteAtlas?.drawAsset(this.ctx, app, img, def.key, x, y, w, h)) {
      this.ctx.drawImage(img, x, y, w, h);
    }
    return true;
  };
Renderer.prototype.drawHudSliceImageAt = function drawHudSliceImageAt(app, assetKey, targetRect) {
    if (!app?.assets || !targetRect) return false;
    const img = app.assets[assetKey];
    if (!this._isReadyImage(img)) return false;
    if (!global.BCBSDCSpriteAtlas?.drawAsset(this.ctx, app, img, assetKey, targetRect.x, targetRect.y, targetRect.w, targetRect.h)) {
      this.ctx.drawImage(img, targetRect.x, targetRect.y, targetRect.w, targetRect.h);
    }
    return true;
  };
Renderer.prototype.drawSlicedHudOverlay = function drawSlicedHudOverlay(app, rect) {
    const defs = this.getHudSliceDefs();
    const top = app?.assets?.hudTopFull;
    const hasTop = this._isReadyImage(top);
    const hasPanels = this._isReadyImage(app?.assets?.hudBudsPanel);

    if (!hasTop && !hasPanels) return false;

    const mobile = this.isMobileHudLayout(rect);
    let drawn = false;

    this.ctx.save();

    const topOnly = app?.assets?.hudTopOnly;
    if (this._isReadyImage(topOnly)) {
      const aspect = Math.max(0.02, Number(topOnly.naturalHeight || 178) / Math.max(1, Number(topOnly.naturalWidth || 1536)));
      const topLimit = mobile ? 0.16 : 0.18;
      const minH = mobile ? 44 : 54;
      const topH = Math.max(minH, Math.min(rect.h * topLimit, rect.w * aspect));
      if (!global.BCBSDCSpriteAtlas?.drawAsset(this.ctx, app, topOnly, "hudTopOnly", rect.x, rect.y, rect.w, topH)) {
        this.ctx.drawImage(topOnly, rect.x, rect.y, rect.w, topH);
      }
      drawn = true;
    } else if (mobile) {
      const layout = this.getMobileHudSliceLayout(rect);
      const mobileKeys = [
        "buds", "killed", "level", "time", "lebenSchild", "weapon", "special",
        "dronesBar", "comboBar"
      ];
      for (const k of mobileKeys) {
        const target = layout[k];
        if (!target) continue;
        drawn = this.drawHudSliceImageAt(app, target.key, target) || drawn;
      }
    } else {
      const desktopKeys = ["topFull"];
      for (const k of desktopKeys) drawn = this.drawHudSliceImage(app, rect, defs[k]) || drawn;
    }

    this.ctx.restore();
    return drawn;
  };

})(window);
