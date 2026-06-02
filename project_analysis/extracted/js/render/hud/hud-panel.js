// render/hud/hud-panel.js
// 1.3.93: split from render/render-hud.js; attaches HUD hud-panel methods to Renderer.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/hud/hud-panel.js");

  Renderer.prototype._drawHudPanel = function _drawHudPanel(ctx, rect, options = {}) {
    if (!rect) return;
    const palette = this._getHudPalette(options.kind);
    const color = palette.a;
    const x = rect.x, y = rect.y, w = rect.w, h = rect.h;
    const alpha = options.alpha || 1;
    const cut = Math.max(8, Math.min(25, h * 0.30, w * 0.10));
    const c = cut;

    ctx.save();
    ctx.globalAlpha = alpha;

    if (options.mobileLite === true) {
      // 1.3.84: separate mobile HUD path.
      // The full desktop reference outlines were too expensive on low-end phones even in LOW quality.
      // Mobile uses one cached, cropped, low-DPR glass panel layer and avoids micro-traces/shadow-heavy rails.
      this._hudPanelPath(ctx, x, y, w, h, c);
      const bg = ctx.createLinearGradient(x, y, x + w, y + h);
      bg.addColorStop(0.00, 'rgba(1,7,10,.62)');
      bg.addColorStop(0.45, 'rgba(4,9,13,.62)');
      bg.addColorStop(1.00, this._hudRgba(color, 0.13));
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.6, h * 0.030);
      ctx.strokeStyle = this._hudRgba(color, 0.86);
      this._hudPanelPath(ctx, x, y, w, h, c);
      ctx.stroke();
      ctx.lineWidth = Math.max(0.8, h * 0.014);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      this._hudPanelPath(ctx, x + Math.max(3, h * 0.08), y + Math.max(3, h * 0.08), Math.max(1, w - Math.max(6, h * 0.16)), Math.max(1, h - Math.max(6, h * 0.16)), Math.max(4, c * 0.55));
      ctx.stroke();
      const nodeR = Math.max(1.6, h * 0.045);
      this._hudDot(ctx, x + Math.max(8, h * 0.24), y + h * 0.5, nodeR, color, 0.76, 4);
      this._hudDot(ctx, x + w - Math.max(8, h * 0.24), y + h * 0.5, nodeR, color, 0.76, 4);
      if (options.showIcon !== false && options.mobileIcons === true) {
        this._drawHudIcon(ctx, options.icon || palette.icon, x + Math.max(12, h * 0.48), y + h * 0.5, h * 0.34, palette);
      }
      ctx.restore();
      return;
    }

    // 1.3.84: contour-only HUD panels aligned much closer to the sent reference model.
    // Keine Hintergrundboxen/Flaechen: Fokus auf cut corners, segmented neon rails, gasket depth,
    // inner contour steps, side nodes and micro-trace details.

    // 1.3.84: HUD boxes background requested at only 35% transparent => 65% opacity.
    // Keep the 1.3.84 outline language, but restore a dark glass skin behind each panel.
    this._hudPanelPath(ctx, x, y, w, h, c);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.95)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0.00, 'rgba(1,7,10,.65)');
    bg.addColorStop(0.24, this._hudRgba(color, 0.15));
    bg.addColorStop(0.50, 'rgba(4,9,13,.65)');
    bg.addColorStop(0.77, 'rgba(16,13,27,.65)');
    bg.addColorStop(1.00, this._hudRgba(color, 0.12));
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    this._hudPanelPath(ctx, x + 8, y + 8, Math.max(1, w - 16), Math.max(1, h - 16), Math.max(10, c - 6));
    ctx.clip();
    const gloss = ctx.createLinearGradient(x, y, x + w, y + h);
    gloss.addColorStop(0, 'rgba(255,255,255,.13)');
    gloss.addColorStop(.18, 'rgba(255,255,255,.035)');
    gloss.addColorStop(.45, 'rgba(255,255,255,0)');
    gloss.addColorStop(.7, 'rgba(255,255,255,.025)');
    gloss.addColorStop(1, 'rgba(255,255,255,.08)');
    ctx.fillStyle = gloss;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = this._hudRgba(color, 0.12);
    ctx.beginPath();
    ctx.moveTo(x + w * .56, y + 15);
    ctx.lineTo(x + w * .92, y + 15);
    ctx.lineTo(x + w * .70, y + h - 18);
    ctx.lineTo(x + w * .40, y + h - 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // dark outer gasket
    this._hudPanelPath(ctx, x - 4, y - 4, w + 8, h + 8, c + 4);
    ctx.lineWidth = Math.max(5, h * 0.085);
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.stroke();

    // soft glow ghost outline
    ctx.save();
    this._hudPanelPath(ctx, x, y, w, h, c);
    ctx.shadowColor = this._hudRgba(color, 0.75);
    ctx.shadowBlur = Math.max(8, h * 0.14);
    ctx.lineWidth = Math.max(2.2, h * 0.040);
    ctx.strokeStyle = this._hudRgba(color, 0.42);
    ctx.stroke();
    ctx.restore();

    // broken neon top / bottom rails
    const top = y + Math.max(6, h * 0.06);
    const bot = y + h - Math.max(6, h * 0.06);
    const topCuts = [
      [x + c, x + w * 0.29],
      [x + w * 0.36, x + w * 0.58],
      [x + w * 0.66, x + w - c]
    ];
    const botCuts = [
      [x + c + 5, x + w * 0.24],
      [x + w * 0.31, x + w * 0.54],
      [x + w * 0.63, x + w - c - 5]
    ];
    topCuts.forEach(([a,b], i) => this._hudSeg(ctx, a, top, b, top, color, i === 1 ? Math.max(2.4, h * 0.032) : Math.max(1.8, h * 0.025), 0.98, Math.max(6, h * 0.08)));
    botCuts.forEach(([a,b], i) => this._hudSeg(ctx, a, bot, b, bot, color, i === 2 ? Math.max(2.4, h * 0.032) : Math.max(1.8, h * 0.025), 0.92, Math.max(6, h * 0.08)));

    // beveled corner pieces
    this._hudSeg(ctx, x + 9, y + c, x + c, y + 9, color, Math.max(2.0, h * 0.030), 0.95, Math.max(7, h * 0.10));
    this._hudSeg(ctx, x + w - c, y + 9, x + w - 9, y + c, color, Math.max(2.0, h * 0.030), 0.95, Math.max(7, h * 0.10));
    this._hudSeg(ctx, x + 9, y + h - c, x + c, y + h - 9, color, Math.max(2.0, h * 0.030), 0.95, Math.max(7, h * 0.10));
    this._hudSeg(ctx, x + w - c, y + h - 9, x + w - 9, y + h - c, color, Math.max(2.0, h * 0.030), 0.95, Math.max(7, h * 0.10));

    // side broken rails
    const left = x + 8;
    const right = x + w - 8;
    this._hudSeg(ctx, left, y + c + 3, left, y + h * 0.47, color, Math.max(1.5, h * 0.023), 0.85, Math.max(5, h * 0.07));
    this._hudSeg(ctx, left, y + h * 0.59, left, y + h - c - 3, color, Math.max(1.5, h * 0.023), 0.85, Math.max(5, h * 0.07));
    this._hudSeg(ctx, right, y + c + 3, right, y + h * 0.42, color, Math.max(1.5, h * 0.023), 0.85, Math.max(5, h * 0.07));
    this._hudSeg(ctx, right, y + h * 0.56, right, y + h - c - 3, color, Math.max(1.5, h * 0.023), 0.85, Math.max(5, h * 0.07));

    // inner thin outline
    ctx.save();
    this._hudPanelPath(ctx, x + 15, y + 15, Math.max(1, w - 30), Math.max(1, h - 30), Math.max(10, c * 0.58));
    ctx.lineWidth = Math.max(1.0, h * 0.014);
    ctx.strokeStyle = this._hudRgba(color, 0.64);
    ctx.shadowColor = this._hudRgba(color, 0.48);
    ctx.shadowBlur = Math.max(4, h * 0.05);
    ctx.stroke();
    ctx.restore();

    // segmented inner corner brackets
    const ix = x + 21, iy = y + 21, iw = w - 42, ih = h - 42;
    const br = Math.max(11, Math.min(20, h * 0.15));
    this._hudSeg(ctx, ix, iy + br, ix, iy + 3, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));
    this._hudSeg(ctx, ix, iy + 3, ix + br, iy + 3, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));
    this._hudSeg(ctx, ix + iw - br, iy + 3, ix + iw, iy + 3, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));
    this._hudSeg(ctx, ix + iw, iy + 3, ix + iw, iy + br, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));
    this._hudSeg(ctx, ix, iy + ih - br, ix, iy + ih - 3, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));
    this._hudSeg(ctx, ix, iy + ih - 3, ix + br, iy + ih - 3, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));
    this._hudSeg(ctx, ix + iw - br, iy + ih - 3, ix + iw, iy + ih - 3, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));
    this._hudSeg(ctx, ix + iw, iy + ih - br, ix + iw, iy + ih - 3, color, Math.max(0.9, h * 0.012), 0.65, Math.max(3, h * 0.04));

    // organic / symbiont micro traces
    const seed = Math.floor(x + y + w + h);
    for (let i = 0; i < 13; i += 1) {
      const t = ((i * 37 + seed) % 100) / 100;
      const px = x + 26 + t * Math.max(1, w - 52);
      const py = (i % 2 === 0) ? y + 18 + ((i * 11) % 9) : y + h - 19 - ((i * 7) % 9);
      const len = 10 + ((i * 5) % 16);
      this._hudSeg(ctx, px, py, Math.min(x + w - 25, px + len), py, color, Math.max(0.8, h * 0.010), 0.48, Math.max(2, h * 0.03));
    }

    // Edge notches / contour teeth are part of the reference-style segmented outline language.

    // small node lights
    this._hudDot(ctx, x + 22, y + h * 0.50, Math.max(3, h * 0.046), color, 0.94, Math.max(8, h * 0.10));
    this._hudDot(ctx, x + w - 22, y + h * 0.50, Math.max(3, h * 0.046), color, 0.94, Math.max(8, h * 0.10));
    const n = w > 360 ? 7 : 5;
    for (let i = 0; i < n; i += 1) {
      const dx = x + w - 78 + i * 10;
      if (dx < x + w - 22) this._hudDot(ctx, dx, y + h - 27, Math.max(1.4, h * 0.017), color, 0.75, Math.max(4, h * 0.06));
    }

    if (options.showIcon !== false) {
      this._drawHudIcon(ctx, options.icon || palette.icon, x + Math.max(14, h * 0.52), y + h * 0.5, h * 0.44, palette);
    }
    ctx.restore();
  };

})(window);
