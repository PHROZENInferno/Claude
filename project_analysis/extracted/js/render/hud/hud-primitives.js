// render/hud/hud-primitives.js
// 1.3.93: split from render/render-hud.js; attaches HUD hud-primitives methods to Renderer.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/hud/hud-primitives.js");

  Renderer.prototype._getHudPalette = function _getHudPalette(kind) {
    const map = {
      buds: { a: "#39ff85", b: "#8fffc2", glow: "rgba(57,255,133,0.28)", icon: "bud" },
      kills: { a: "#ff6a4f", b: "#ffc36b", glow: "rgba(255,106,79,0.24)", icon: "crosshair" },
      level: { a: "#ffe96b", b: "#fff4ba", glow: "rgba(255,233,107,0.22)", icon: "level" },
      time: { a: "#6fe8ff", b: "#d2fbff", glow: "rgba(111,232,255,0.22)", icon: "clock" },
      lives: { a: "#ff6a96", b: "#ffd0dc", glow: "rgba(255,106,150,0.22)", icon: "heart" },
      shieldLevel: { a: "#72c8ff", b: "#e0f7ff", glow: "rgba(114,200,255,0.24)", icon: "shield" },
      weapon: { a: "#ffa95a", b: "#ffe0b6", glow: "rgba(255,169,90,0.24)", icon: "weapon" },
      special: { a: "#b880ff", b: "#f3d8ff", glow: "rgba(184,128,255,0.24)", icon: "special" },
      droneLevel: { a: "#58f3ff", b: "#d7fbff", glow: "rgba(88,243,255,0.22)", icon: "drone" },
      combo: { a: "#fff16d", b: "#fffbd0", glow: "rgba(255,241,109,0.22)", icon: "combo" },
      revision: { a: "#8cb7c8", b: "#e5f6ff", glow: "rgba(140,183,200,0.18)", icon: "chip" },
      events: { a: "#7effb9", b: "#effff8", glow: "rgba(126,255,185,0.24)", icon: "event" }
    };
    return map[kind] || { a: "#72d8ff", b: "#e5fbff", glow: "rgba(114,216,255,0.20)", icon: "dot" };
  };

  Renderer.prototype._getHudFontStack = function _getHudFontStack(role) {
    if (role === "label") return '"Sport", "Urban", Arial, sans-serif';
    if (role === "value") return '"Urban", "Sport", Arial, sans-serif';
    if (role === "alert") return '"Broken", "Sport", "Urban", Arial, sans-serif';
    return '"Urban", "Sport", Arial, sans-serif';
  };


  Renderer.prototype._hudHexToRgb = function _hudHexToRgb(hex) {
    const clean = String(hex || '#72d8ff').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map((v) => v + v).join('') : clean;
    const n = parseInt(full, 16);
    return {
      r: Number.isFinite(n) ? ((n >> 16) & 255) : 114,
      g: Number.isFinite(n) ? ((n >> 8) & 255) : 216,
      b: Number.isFinite(n) ? (n & 255) : 255
    };
  };

  Renderer.prototype._hudRgba = function _hudRgba(hex, alpha) {
    const rgb = this._hudHexToRgb(hex);
    // 1.3.93: harden against old/prototype HUD calls such as rgba(...,22).
    const a = Number(alpha);
    const safeAlpha = Number.isFinite(a) ? Math.max(0, Math.min(1, a)) : 1;
    return `rgba(${rgb.r},${rgb.g},${rgb.b},${safeAlpha})`;
  };

  Renderer.prototype._hudPanelPath = function _hudPanelPath(ctx, x, y, w, h, cut) {
    const c = Math.max(6, Math.min(cut || 18, w * 0.16, h * 0.35));
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
  };


  Renderer.prototype._hudRoundRectPath = function _hudRoundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r || 0, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  };

  Renderer.prototype._hudSeg = function _hudSeg(ctx, x1, y1, x2, y2, color, lw, alpha, blur) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = this._hudRgba(color, alpha);
    ctx.lineWidth = lw;
    ctx.shadowColor = this._hudRgba(color, Math.min(1, (alpha || 1) * 0.86));
    ctx.shadowBlur = blur || 0;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };

  Renderer.prototype._hudDot = function _hudDot(ctx, x, y, r, color, alpha, blur) {
    ctx.save();
    ctx.fillStyle = this._hudRgba(color, alpha);
    ctx.shadowColor = this._hudRgba(color, Math.min(1, (alpha || 1) * 0.85));
    ctx.shadowBlur = blur || 8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  Renderer.prototype._drawHudStaticLabel = function _drawHudStaticLabel(ctx, rect, label, kind, options = {}) {
    if (!rect || !label) return;
    const palette = this._getHudPalette(kind);
    const hasIcon = options.noIcon !== true;
    const iconPad = hasIcon ? Math.max(14, Math.min(rect.w * 0.32, rect.h * 0.88)) : Math.max(10, rect.w * 0.06);
    const textX = rect.x + iconPad;
    const textMaxW = Math.max(8, rect.w - iconPad - Math.max(8, rect.w * 0.05));
    const labelY = rect.y + rect.h * 0.31;
    let px = Math.max(8, Math.round(rect.h * 0.24));
    const cut = Math.max(8, Math.min(24, rect.h * 0.22, rect.w * 0.10));
    ctx.save();
    this._hudPanelPath(ctx, rect.x + 1, rect.y + 1, Math.max(1, rect.w - 2), Math.max(1, rect.h - 2), cut);
    ctx.clip();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${px}px ${this._getHudFontStack("label")}`;
    while (px > 7 && ctx.measureText(String(label).toUpperCase()).width > textMaxW) {
      px -= 1;
      ctx.font = `900 ${px}px ${this._getHudFontStack("label")}`;
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.82)';
    ctx.lineWidth = Math.max(2.2, px * 0.18);
    ctx.strokeText(String(label).toUpperCase(), textX, labelY);
    ctx.fillStyle = 'rgba(236,246,252,0.92)';
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = Math.max(5, px * 0.35);
    ctx.fillText(String(label).toUpperCase(), textX, labelY);
    ctx.restore();
  };

  Renderer.prototype._drawHudIcon = function _drawHudIcon(ctx, kind, cx, cy, size, palette) {
    const color = palette?.a || "#72d8ff";
    const rgba = (alpha) => this._hudRgba(color, alpha);
    const s = Math.max(0.18, Number(size || 16) / 56);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // 1.3.84: icons aligned directly to the sent symbiont HUD reference shapes.
    switch (kind) {
      case "bud": {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = rgba(0.9);
        ctx.shadowBlur = 18;
        ctx.fillStyle = rgba(0.72);
        ctx.strokeStyle = rgba(1);
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.bezierCurveTo(24, -21, 30, 6, 0, 33);
        ctx.bezierCurveTo(-30, 6, -24, -21, 0, -28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(0, 27);
        ctx.stroke();
        ctx.strokeStyle = rgba(0.82);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-30, 0, 10, Math.PI * .65, Math.PI * 1.35);
        ctx.arc(30, 0, 10, Math.PI * 1.65, Math.PI * .35, true);
        ctx.stroke();
        break;
      }
      case "crosshair": {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(1);
        ctx.shadowColor = rgba(0.9);
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-35, 0); ctx.lineTo(-13, 0);
        ctx.moveTo(13, 0); ctx.lineTo(35, 0);
        ctx.moveTo(0, -35); ctx.lineTo(0, -13);
        ctx.moveTo(0, 13); ctx.lineTo(0, 35);
        ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = 'rgba(255,255,255,.65)';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case "level": {
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        ctx.strokeStyle = rgba(1);
        ctx.shadowColor = rgba(0.88);
        ctx.shadowBlur = 14;
        ctx.lineWidth = 8;
        for (let i = 0; i < 3; i += 1) {
          const yy = -24 + i * 18;
          ctx.beginPath();
          ctx.moveTo(-27, yy + 12);
          ctx.lineTo(0, yy - 6);
          ctx.lineTo(27, yy + 12);
          ctx.stroke();
        }
        break;
      }
      case "clock": {
        ctx.lineCap = 'round';
        ctx.strokeStyle = rgba(1);
        ctx.shadowColor = rgba(0.9);
        ctx.shadowBlur = 15;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -16);
        ctx.moveTo(0, 0); ctx.lineTo(13, 9);
        ctx.stroke();
        ctx.fillStyle = rgba(1);
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "heart": {
        ctx.lineJoin = 'round';
        ctx.shadowColor = rgba(0.95);
        ctx.shadowBlur = 18;
        ctx.fillStyle = rgba(0.84);
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 29);
        ctx.bezierCurveTo(-38, 5, -32, -24, -10, -24);
        ctx.bezierCurveTo(0, -24, 0, -14, 0, -14);
        ctx.bezierCurveTo(0, -14, 0, -24, 10, -24);
        ctx.bezierCurveTo(32, -24, 38, 5, 0, 29);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case "shield": {
        ctx.lineJoin = 'round';
        ctx.shadowColor = rgba(0.9);
        ctx.shadowBlur = 16;
        ctx.fillStyle = rgba(0.62);
        ctx.strokeStyle = 'rgba(255,255,255,.8)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, -32);
        ctx.lineTo(28, -20);
        ctx.lineTo(21, 17);
        ctx.quadraticCurveTo(12, 28, 0, 35);
        ctx.quadraticCurveTo(-12, 28, -21, 17);
        ctx.lineTo(-28, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case "weapon": {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = rgba(0.95);
        ctx.shadowBlur = 16;
        ctx.fillStyle = rgba(0.95);
        ctx.strokeStyle = rgba(1);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-38, -5);
        ctx.lineTo(8, -10);
        ctx.lineTo(10, -4);
        ctx.lineTo(36, -4);
        ctx.lineTo(36, 2);
        ctx.lineTo(7, 5);
        ctx.lineTo(-3, 12);
        ctx.lineTo(-15, 12);
        ctx.lineTo(-11, 4);
        ctx.lineTo(-38, 7);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-47, -1, 12, 5);
        ctx.fillRect(8, 5, 13, 5);
        break;
      }
      case "special": {
        ctx.lineCap = 'round';
        ctx.strokeStyle = rgba(1);
        ctx.fillStyle = rgba(0.9);
        ctx.shadowColor = rgba(0.95);
        ctx.shadowBlur = 18;
        ctx.lineWidth = 6;
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          const r1 = i % 2 === 0 ? 8 : 5;
          const r2 = i % 2 === 0 ? 35 : 26;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "drone": {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(1);
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.shadowColor = rgba(0.9);
        ctx.shadowBlur = 15;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-35, -16); ctx.lineTo(-10, -5); ctx.lineTo(10, -5); ctx.lineTo(35, -16);
        ctx.moveTo(-35, 16); ctx.lineTo(-10, 5); ctx.lineTo(10, 5); ctx.lineTo(35, 16);
        ctx.stroke();
        ctx.lineWidth = 4;
        this._hudRoundRectPath(ctx, -14, -8, 28, 16, 5);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-44, -18, 14, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(44, -18, 14, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(-44, 18, 14, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(44, 18, 14, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case "combo": {
        ctx.shadowColor = rgba(0.95);
        ctx.shadowBlur = 18;
        ctx.fillStyle = rgba(0.96);
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(5, -42);
        ctx.lineTo(-17, 4);
        ctx.lineTo(2, 4);
        ctx.lineTo(-7, 42);
        ctx.lineTo(25, -9);
        ctx.lineTo(6, -9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      default: {
        ctx.shadowColor = rgba(0.8);
        ctx.shadowBlur = 8;
        ctx.fillStyle = rgba(0.9);
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

})(window);
