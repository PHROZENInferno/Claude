// render/render-fx.js
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-fx.js");

Renderer.prototype._menuFxClamp = function _menuFxClamp(v, min = 0, max = 1) {
    return Math.max(min, Math.min(max, Number(v) || 0));
  };
Renderer.prototype._menuFxEaseInCubic = function _menuFxEaseInCubic(t) {
    const p = this._menuFxClamp(t);
    return p * p * p;
  };
Renderer.prototype._menuFxEaseInOut = function _menuFxEaseInOut(t) {
    const p = this._menuFxClamp(t);
    return p < 0.5
      ? 4 * p * p * p
      : 1 - Math.pow(-2 * p + 2, 3) / 2;
  };
Renderer.prototype._roundedBendPath = function _roundedBendPath(ctx, x, y, w, h, r, bend) {
    const b = this._menuFxClamp(bend);
    const topPull = -Math.max(6, h * 0.18) * b;
    const bottomPull = Math.max(6, h * 0.18) * b;

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.bezierCurveTo(x + w * 0.28, y + topPull, x + w * 0.72, y + topPull, x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.bezierCurveTo(x + w * 0.72, y + h + bottomPull, x + w * 0.28, y + h + bottomPull, x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };
Renderer.prototype._getMenuButtonFx = function _getMenuButtonFx(button) {
    const app = this._app;
    if (!app || !button) return null;

    app.ui = app.ui || {};
    app.ui.menuButtonFx = app.ui.menuButtonFx || Object.create(null);

    const id = String(button.id || button.gateId || button.label || 'button');
    const fx = app.ui.menuButtonFx[id] || {
      hoverT: 0,
      clicked: false,
      clickTime: 0,
      duration: 900,
      charDuration: 620,
      charDelay: 34
    };

    app.ui.menuButtonFx[id] = fx;
    return fx;
  };
Renderer.prototype.triggerMenuButtonFallFx = function triggerMenuButtonFallFx(button, groupButtons = [], options = {}) {
    const app = this._app;
    if (!app || !button) return;
    // Legacy invariant kept for smokes: app.device?.isMobile && app.settings?.video?.menuFx === 0
    if (app.device?.isMobile) return;

    const now = performance.now();
    const source = Array.isArray(groupButtons) && groupButtons.length ? groupButtons : [button];
    const clickedId = String(button.id || button.gateId || button.label || 'button');
    const baseDelay = Number.isFinite(options.baseDelay) ? options.baseDelay : 0;
    const stepDelay = Number.isFinite(options.stepDelay) ? options.stepDelay : 90;

    app.ui = app.ui || {};
    app.ui.menuButtonFx = app.ui.menuButtonFx || Object.create(null);
    app.ui.menuFallFx = app.ui.menuFallFx || [];

    source.forEach((btn, index) => {
      if (!btn || !(btn.w > 0) || !(btn.h > 0)) return;

      const id = String(btn.id || btn.gateId || btn.label || `button:${index}`);
      const isClicked = id === clickedId;
      const delay = isClicked ? 0 : baseDelay + index * stepDelay;
      const fx = app.ui.menuButtonFx[id] || { hoverT: 0 };

      fx.clicked = true;
      fx.clickTime = now + delay;
      fx.duration = 900;
      fx.charDuration = 620;
      fx.charDelay = 34;
      fx.hoverT = isClicked ? Math.max(0.65, fx.hoverT || 0) : fx.hoverT || 0;
      app.ui.menuButtonFx[id] = fx;

      app.ui.menuFallFx.push({
        id: `${id}:${now}:${index}`,
        sourceId: id,
        label: String(btn.label || ''),
        x: Number(btn.x) || 0,
        y: Number(btn.y) || 0,
        w: Number(btn.w) || 0,
        h: Number(btn.h) || 0,
        start: now + delay,
        duration: 900,
        charDuration: 620,
        charDelay: 34,
        hoverT: Math.max(0.35, fx.hoverT || 0.35),
        clicked: true,
        clickTime: now + delay
      });
    });

    while (app.ui.menuFallFx.length > 36) app.ui.menuFallFx.shift();
  };
Renderer.prototype._drawMenuFallFx = function _drawMenuFallFx(app) {
    const list = app?.ui?.menuFallFx;
    if (!Array.isArray(list) || !list.length) return;
    if (app?.device?.isMobile) {
      list.length = 0;
      return;
    }

    const now = performance.now();

    for (let i = list.length - 1; i >= 0; i -= 1) {
      const ghost = list[i];
      const p = (now - ghost.start) / Math.max(1, ghost.duration || 900);

      if (p > 1.32) {
        list.splice(i, 1);
        continue;
      }

      this._drawBendingButton(ghost, ghost.label, 'hit', ghost, now, true);
    }
  };
Renderer.prototype._drawBendingButton = function _drawBendingButton(button, label, state, fx, now = performance.now(), isGhost = false, options = {}) {
    const ctx = this.ctx;
    const x = Number(button.x) || 0;
    const y = Number(button.y) || 0;
    const w = Number(button.w) || 0;
    const h = Number(button.h) || 0;
    if (!(w > 0) || !(h > 0)) return;

    const clickStarted = !!fx?.clicked && now >= (fx.clickTime || 0);
    const clickP = clickStarted ? this._menuFxClamp((now - (fx.clickTime || now)) / Math.max(1, fx.duration || 900)) : 0;
    const hoverT = this._menuFxClamp(fx?.hoverT || 0);
    const strength = Number.isFinite(options.strength) ? Math.max(0.1, Math.min(1, Number(options.strength))) : 1;
    const bend = clickStarted ? 0 : hoverT * strength;
    const zoom = clickStarted ? 1 : 1 + Math.sin(hoverT * Math.PI) * 0.075 * strength;
    const radius = Math.max(10, Math.min(18, Math.floor(h * 0.24)));
    const isHover = state === 'hover' || hoverT > 0.04;
    const isHit = state === 'hit' || clickStarted;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-(x + w / 2), -(y + h / 2));

    ctx.save();
    ctx.globalAlpha = clickStarted ? Math.max(0, 1 - clickP) : 0.24 + bend * 0.18;
    ctx.filter = 'blur(9px)';
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    this._roundedBendPath(ctx, x + 2, y + 8, w, h, radius, bend);
    ctx.fill();
    ctx.restore();

    ctx.save();
    if (clickStarted) {
      const pit = this._menuFxEaseInOut(clickP);
      const fakeRotateX = 1 - pit * 0.88;
      const fallY = pit * Math.max(74, h * 1.45);
      const shrinkX = clickP > 0.72 ? 1 - this._menuFxEaseInCubic((clickP - 0.72) / 0.28) * 0.985 : 1;
      ctx.globalAlpha = clickP > 0.78 ? 1 - this._menuFxEaseInCubic((clickP - 0.78) / 0.22) : 1;
      ctx.translate(x + w / 2, y + h);
      ctx.scale(shrinkX, fakeRotateX);
      ctx.translate(-(x + w / 2), -(y + h));
      ctx.translate(0, fallY);
    }

    const outerGlow = isHit
      ? 'rgba(255,140,0,0.95)'
      : isHover
        ? 'rgba(255,170,40,0.90)'
        : 'rgba(57,255,20,0.42)';
    const border = isHit
      ? 'rgba(255,190,90,0.98)'
      : isHover
        ? 'rgba(255,215,120,0.95)'
        : 'rgba(110,255,80,0.82)';

    const topGrad = ctx.createLinearGradient(x, y, x, y + h);
    topGrad.addColorStop(0.00, isHit ? '#27471b' : '#183b13');
    topGrad.addColorStop(0.18, isHit ? '#20531a' : '#1d5c16');
    topGrad.addColorStop(0.60, isHover ? '#0d2b0b' : '#0b2209');
    topGrad.addColorStop(1.00, '#041005');

    ctx.shadowColor = outerGlow;
    ctx.shadowBlur = isHit ? 30 : isHover ? 24 : 14;
    ctx.fillStyle = topGrad;
    this._roundedBendPath(ctx, x, y, w, h, radius, bend);
    ctx.fill();

    const bevelH = Math.max(6, Math.floor(h * 0.26));
    const bevelGrad = ctx.createLinearGradient(x, y, x, y + bevelH);
    bevelGrad.addColorStop(0, isHover ? 'rgba(255,210,120,0.24)' : 'rgba(255,255,255,0.10)');
    bevelGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.shadowBlur = 0;
    ctx.fillStyle = bevelGrad;
    Utils.roundRect(ctx, x + 2, y + 2, w - 4, Math.max(8, bevelH), Math.max(8, radius - 3));
    ctx.fill();

    const coreGrad = ctx.createLinearGradient(x, y + h * 0.35, x, y + h);
    coreGrad.addColorStop(0, 'rgba(34,255,98,0.14)');
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    Utils.roundRect(ctx, x + 3, y + 3, Math.max(2, w - 6), Math.max(2, h - 6), Math.max(8, radius - 2));
    ctx.fill();

    ctx.strokeStyle = border;
    ctx.lineWidth = isHover || isHit ? 2.6 : 2.0;
    ctx.shadowColor = outerGlow;
    ctx.shadowBlur = isHover || isHit ? 18 : 8;
    this._roundedBendPath(ctx, x + 1, y + 1, w - 2, h - 2, radius, bend * 0.82);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.2;
    Utils.roundRect(ctx, x + 3, y + h * 0.46, Math.max(2, w - 6), Math.max(2, h * 0.46 - 3), Math.max(6, radius - 6));
    ctx.stroke();
    ctx.restore();

    const rawText = String(window.BCBSDCLanguage?.literal?.(label) || label || '').trim();
    if (!rawText) {
      ctx.restore();
      return;
    }

    ctx.save();
    // 1.9.7: Bending button labels are fitted before character-FX rendering.
    let fontPx = Math.max(12, Math.min(24, Math.floor(h * 0.62)));
    const minFontPx = Math.max(9, Math.min(12, Math.floor(h * 0.34)));
    const textMaxW = Math.max(24, w - Math.max(14, Math.min(34, w * 0.14)));
    const makeFont = (px) => `800 ${Math.max(minFontPx, Math.round(px))}px Arial, Helvetica, sans-serif`;
    const ellipsize = (value, maxW) => {
      let out = String(value || '');
      while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
      return out.length > 1 ? `${out}…` : '…';
    };
    let text = rawText;
    while (fontPx > minFontPx) {
      ctx.font = makeFont(fontPx);
      if (ctx.measureText(text).width <= textMaxW) break;
      fontPx -= 1;
    }
    ctx.font = makeFont(fontPx);
    if (ctx.measureText(text).width > textMaxW) text = ellipsize(text, textMaxW);
    ctx.font = makeFont(fontPx);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const chars = Array.from(text);
    const metrics = chars.map((ch) => ctx.measureText(ch).width);
    const total = metrics.reduce((sum, value) => sum + value, 0);
    let tx = x + w / 2 - total / 2;
    const cy = y + h / 2 + 1;
    const centerIndex = Math.max(1, (chars.length - 1) / 2);

    const textGlow = isHit
      ? 'rgba(255,160,40,0.92)'
      : isHover
        ? 'rgba(255,196,80,0.86)'
        : 'rgba(57,255,20,0.50)';

    ctx.shadowColor = textGlow;
    ctx.shadowBlur = isHit ? 16 : isHover ? 14 : 8;

    for (let i = 0; i < chars.length; i += 1) {
      const ch = chars[i];
      const cw = metrics[i];
      const distance = Math.abs(i - centerIndex) / centerIndex;
      const side = i < centerIndex ? -1 : 1;
      let localP = 0;

      if (clickStarted) {
        const elapsed = now - (fx.clickTime || now) - i * Math.max(1, fx.charDelay || 34);
        localP = this._menuFxClamp(elapsed / Math.max(1, fx.charDuration || 620));
      }

      const hoverWave = Math.sin(hoverT * Math.PI);
      const hoverY = -Math.max(3, h * 0.12) * hoverWave * (1 - distance * 0.45) * strength;
      const hoverRot = side * hoverWave * (1 - distance) * 0.18 * strength;

      ctx.save();
      ctx.translate(tx + cw / 2, cy);

      if (clickStarted) {
        const p = this._menuFxEaseInCubic(localP);
        const lift = Math.sin(localP * Math.PI) * -Math.max(16, h * 0.34);
        const fall = p * Math.max(92, h * 1.9);
        const rot = side * p * 1.2;
        const scaleY = 1 + p * 0.55;
        const scaleX = 1 - p * 0.15;
        ctx.globalAlpha = 1 - p;
        ctx.translate(0, lift + fall);
        ctx.rotate(rot);
        ctx.scale(scaleX, scaleY);
      } else {
        ctx.translate(0, hoverY);
        ctx.rotate(hoverRot);
      }

      ctx.strokeStyle = 'rgba(0,0,0,0.62)';
      ctx.lineWidth = 3;
      ctx.fillStyle = isHover || isHit ? '#fff4d8' : '#f2fff0';
      ctx.strokeText(ch, -cw / 2, 0);
      ctx.fillText(ch, -cw / 2, 0);
      ctx.restore();
      tx += cw;
    }

    ctx.restore();
    ctx.restore();
  };
Renderer.prototype._drawSciFiShaderOverlay = function _drawSciFiShaderOverlay(x, y, w, h, state = "normal") {
    const ctx = this.ctx;
    const now = performance.now() * 0.001;
    const detail = Math.max(28, Math.floor(w / 10));
    const rowH = Math.max(2, h / 22);
    const radius = Math.max(10, Math.min(16, Math.floor(h * 0.24)));

    ctx.save();
    Utils.roundRect(ctx, x + 2, y + 2, Math.max(2, w - 4), Math.max(2, h - 4), Math.max(8, radius - 2));
    ctx.clip();

    for (let i = 0; i < detail; i += 1) {
      const t = i / Math.max(1, detail - 1);
      const yy = y + t * h;
      const wave = Math.sin((t * 12.0) + now * 1.7) * 0.5 + Math.sin((t * 29.0) - now * 0.9) * 0.5;
      const drift = Math.sin(now * 0.8 + t * 18.0) * (w * 0.08);
      const alpha = (0.035 + Math.max(0, wave) * 0.08) * (state === "hit" ? 1.45 : state === "hover" ? 1.2 : 0.95);

      const grad = ctx.createLinearGradient(x + drift - w * 0.3, yy, x + drift + w * 1.3, yy + rowH);
      grad.addColorStop(0.0, `rgba(57,255,20,0.0)`);
      grad.addColorStop(0.35, `rgba(57,255,20,${alpha.toFixed(4)})`);
      grad.addColorStop(0.65, `rgba(255,170,40,${(alpha * 0.68).toFixed(4)})`);
      grad.addColorStop(1.0, `rgba(57,255,20,0.0)`);

      ctx.fillStyle = grad;
      ctx.fillRect(x, yy, w, rowH + 1);
    }

    ctx.globalCompositeOperation = "lighter";
    const pulse = 0.08 + 0.06 * Math.sin(now * 2.0);
    const bloom = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, h * 0.12, x + w * 0.5, y + h * 0.45, w * 0.6);
    bloom.addColorStop(0, `rgba(255,210,120,${(pulse * 0.9).toFixed(4)})`);
    bloom.addColorStop(1, "rgba(255,210,120,0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(x, y, w, h);

    ctx.restore();
  };
Renderer.prototype.drawSciFiButton = function drawSciFiButton(button, label, state = "normal") {
    const ctx = this.ctx;
    const x = button.x;
    const y = button.y;
    const w = button.w;
    const h = button.h;

    /**
     * Im Gameplay und GameOver verwenden wir bevorzugt den vorberechneten Skin,
     * weil das Gradient-/Rahmen-Zeichnen dann nicht jedes Mal neu anfällt.
     */
    const useBufferedUi =
      this._app?.scene === Scenes.GAME ||
      this._app?.scene === Scenes.GAME_OVER;

    const uiSkin = useBufferedUi ? this._app?.buffers?.uiSkin : null;

    /**
     * Quell-Y im UI-Skin-Buffer.
     */
    const skinY =
      state === "hit"
        ? 20 + (80 + 12) * 2
        : state === "hover"
          ? 20 + (80 + 12)
          : 20;

    if (!uiSkin?.canvas && !this._app?.device?.isMobile) {
      const fx = this._getMenuButtonFx(button) || { hoverT: 0 };
      const now = performance.now();
      const clickStarted = !!fx.clicked && now >= (fx.clickTime || 0);
      const done = clickStarted && ((now - (fx.clickTime || now)) / Math.max(1, fx.duration || 900)) > 1.24;
      const target = (state === "hover" || state === "hit") && !clickStarted && !done ? 1 : 0;
      const dt = 1 / 60;
      const speed = target > (fx.hoverT || 0) ? 8 : 6;
      fx.hoverT = (fx.hoverT || 0) + (target - (fx.hoverT || 0)) * this._menuFxClamp(dt * speed, 0, 1);
      if (done) {
        fx.clicked = false;
        fx.clickTime = 0;
      }
      this._drawBendingButton(button, label, state, fx, now, false);
      return;
    }

    if (uiSkin?.canvas) {
      ctx.drawImage(uiSkin.canvas, 20, skinY, 320, 80, x, y, w, h);
      this._drawSciFiShaderOverlay(x, y, w, h, state);
    } else {
      /**
       * Menü-/Fallback-Optik:
       * 3D Space Green mit orangefarbenem Glow im Hover/Hit.
       */
      const radius = Math.max(10, Math.min(16, Math.floor(h * 0.24)));
      const isHover = state === "hover";
      const isHit = state === "hit";

      const outerGlow = isHit
        ? "rgba(255,140,0,0.95)"
        : isHover
          ? "rgba(255,170,40,0.90)"
          : "rgba(57,255,20,0.42)";

      const border = isHit
        ? "rgba(255,190,90,0.98)"
        : isHover
          ? "rgba(255,215,120,0.95)"
          : "rgba(110,255,80,0.82)";

      const topGrad = ctx.createLinearGradient(x, y, x, y + h);
      topGrad.addColorStop(0.00, isHit ? "#27471b" : "#183b13");
      topGrad.addColorStop(0.18, isHit ? "#20531a" : "#1d5c16");
      topGrad.addColorStop(0.60, isHover ? "#0d2b0b" : "#0b2209");
      topGrad.addColorStop(1.00, "#041005");

      ctx.save();
      ctx.shadowColor = outerGlow;
      ctx.shadowBlur = isHit ? 28 : isHover ? 24 : 14;
      ctx.fillStyle = topGrad;
      Utils.roundRect(ctx, x, y, w, h, radius);
      ctx.fill();
      ctx.restore();

      const bevelH = Math.max(6, Math.floor(h * 0.26));
      const bevelGrad = ctx.createLinearGradient(x, y, x, y + bevelH);
      bevelGrad.addColorStop(0, isHover ? "rgba(255,210,120,0.22)" : "rgba(255,255,255,0.10)");
      bevelGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = bevelGrad;
      Utils.roundRect(ctx, x + 2, y + 2, w - 4, Math.max(8, bevelH), Math.max(8, radius - 3));
      ctx.fill();

      const coreGrad = ctx.createLinearGradient(x, y + h * 0.35, x, y + h);
      coreGrad.addColorStop(0, "rgba(34,255,98,0.12)");
      coreGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = coreGrad;
      Utils.roundRect(ctx, x + 3, y + 3, Math.max(2, w - 6), Math.max(2, h - 6), Math.max(8, radius - 2));
      ctx.fill();

      ctx.strokeStyle = border;
      ctx.lineWidth = isHover || isHit ? 2.6 : 2.0;
      ctx.shadowColor = outerGlow;
      ctx.shadowBlur = isHover || isHit ? 18 : 8;
      Utils.roundRect(ctx, x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2), radius);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = "rgba(0,0,0,0.45)";
      ctx.lineWidth = 1.2;
      Utils.roundRect(ctx, x + 3, y + h * 0.46, Math.max(2, w - 6), Math.max(2, h * 0.46 - 3), Math.max(6, radius - 6));
      ctx.stroke();

      this._drawSciFiShaderOverlay(x, y, w, h, state);
    }

    /**
     * Text-/Glow-Zustand.
     */
    const resolveRuntimeLabel = () => {
      const lang = window.BCBSDCLanguage;
      const key = String(button?.labelKey || button?.i18nKey || "").trim();
      const fallback = String(button?.fallbackLabel || label || button?.label || "").trim();
      if (key && lang?.t) return lang.t(key, fallback);
      if (lang?.literal) return lang.literal(label || button?.label || fallback);
      return label || button?.label || fallback;
    };
    const rawButtonLabel = String(resolveRuntimeLabel() || "").trim();
    const textMaxW = Math.max(28, w - Math.max(18, Math.min(42, w * 0.11)));
    const isCompactMenuButton = !!(this._app?.device?.isMobile || w < 360 || h < 74);
    let fontPx = Math.max(10, Math.min(isCompactMenuButton ? 20 : 24, Math.floor(h * (isCompactMenuButton ? 0.48 : 0.62))));
    const minFontPx = isCompactMenuButton ? 9 : 11;
    const makeFont = (px) => `800 ${px}px Arial`;
    const ellipsize = (text, maxW) => {
      const raw = String(text || "").trim();
      if (!raw || ctx.measureText(raw).width <= maxW) return raw;
      let out = raw;
      while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
      return `${out || raw.slice(0, 1)}…`;
    };
    const resolveButtonLines = () => {
      let candidate = rawButtonLabel || String(button.label || "");
      while (fontPx > minFontPx) {
        ctx.font = makeFont(fontPx);
        if (ctx.measureText(candidate).width <= textMaxW) return [candidate];
        fontPx -= 1;
      }
      ctx.font = makeFont(fontPx);
      if (isCompactMenuButton && /\s/.test(candidate)) {
        const words = candidate.split(/\s+/).filter(Boolean);
        const first = [];
        const second = [];
        for (const word of words) {
          const a = first.concat(word).join(" ");
          const b = second.concat(word).join(" ");
          if (ctx.measureText(a).width <= textMaxW || !first.length) first.push(word);
          else second.push(word);
          if (second.length && ctx.measureText(b).width > textMaxW) break;
        }
        const lines = [first.join(" "), second.join(" ")].filter(Boolean).slice(0, 2).map((line) => ellipsize(line, textMaxW));
        if (lines.length) return lines;
      }
      return [ellipsize(candidate, textMaxW)];
    };
    const buttonLines = resolveButtonLines();
    const textGlow =
      state === "hit"
        ? "rgba(255,160,40,0.92)"
        : state === "hover"
          ? "rgba(255,196,80,0.86)"
          : "rgba(57,255,20,0.50)";

    ctx.shadowColor = textGlow;
    ctx.shadowBlur = state === "hit" ? 16 : state === "hover" ? 14 : 8;
    ctx.fillStyle = state === "hover" || state === "hit" ? "#fff4d8" : "#f2fff0";
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = Math.max(2, Math.min(3, fontPx * 0.14));
    ctx.font = makeFont(fontPx);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lineH = Math.max(12, Math.floor(fontPx * 1.05));
    const baseY = y + h * 0.54 - ((buttonLines.length - 1) * lineH) / 2;
    for (let i = 0; i < buttonLines.length; i += 1) {
      const drawLine = buttonLines[i];
      const lineY = baseY + i * lineH;
      ctx.strokeText(drawLine, x + w * 0.5, lineY);
      ctx.fillText(drawLine, x + w * 0.5, lineY);
    }

    /**
     * Wichtig: Shadow zurücksetzen, damit Folgerendering nicht "leakt".
     */
    ctx.shadowBlur = 0;
  };
Renderer.prototype.drawGateButtonCached = function drawGateButtonCached(button, label, state = "normal") {
    const ctx = this.ctx;

    if (!button) return;

    const rawLabel = String(label || button.label || "").trim();
    const rawKey = String(button.key || rawLabel || "").trim();
    const key = rawKey.toLowerCase();
    const menuKey = String(button.menuKey || "").trim().toLowerCase();

    /**
 * -------------------------------------------------------------------------
 * CANDIDATE IDS
 * -------------------------------------------------------------------------
 * Wichtig:
 * Neue CONFIG.MENU.gateId hat absolute Priorität.
 *
 * Für Submenu-Buttons wollen wir NICHT automatisch alte Keys wie
 * "sub:Play:Arcade" bevorzugen, weil dadurch alte Button-Skins erscheinen.
 */
	const isSubButton = String(button.id || "").startsWith("sub:");

	const cacheIds = isSubButton
	  ? [
		  /**
		   * Neue gewünschte Skin-ID aus CONFIG.MENU.
		   * Beispiel:
		   * - menu_arcade
		   * - menu_campaign
		   * - menu_infernoev
		   * - menu_dayev
		   */
		  button.gateId,

		  /**
		   * skinKeys aus ui.js, aber nur moderne menu_* IDs.
		   */
		  ...(Array.isArray(button.skinKeys)
			? button.skinKeys.filter((key) => String(key).startsWith("menu_"))
			: []),

		  /**
		   * Moderne direkte Fallbacks.
		   */
		  button.key ? `menu_${button.key}` : "",
		  button.id,
		  button.key,
		  button.label
		].filter(Boolean)
	  : [
		  /**
		   * Für Title/Back/Start dürfen skinKeys weiterhin breiter sein.
		   */
		  ...(Array.isArray(button.skinKeys) ? button.skinKeys : []),
		  button.gateId,
		  button.id,
		  button.key ? `menu_${button.key}` : "",
		  button.key,
		  button.label
		].filter(Boolean);

	/**
	 * Doppelte IDs entfernen.
	 */
	const uniqueCacheIds = [...new Set(cacheIds)];

    /**
     * -------------------------------------------------------------------------
     * CACHE DRAW
     * -------------------------------------------------------------------------
     * Der erste erfolgreiche Cache-Treffer gewinnt.
     */
    if (window.BudDualIrisGateCache) {
      for (let i = 0; i < uniqueCacheIds.length; i += 1) {
        const cacheId = uniqueCacheIds[i];

        if (
          BudDualIrisGateCache.draw(
            ctx,
            cacheId,
            button.x,
            button.y,
            button.w,
            button.h,
            button.gateHover || 0,
            button.clickFlash || 0
          )
        ) {
          /**
           * Debughilfe:
           * In der Konsole sichtbar über:
           * UI.subButtons.map(b => b.lastResolvedGateId)
           */
          button.lastResolvedGateId = cacheId;
          return;
        }
      }
    }

    /**
     * -------------------------------------------------------------------------
     * FALLBACK
     * -------------------------------------------------------------------------
     * Wenn kein Gate-Cache-Key passt, wird der SciFi-Fallback gezeichnet.
     */
    button.lastResolvedGateId = "fallback";
    button.lastTriedGateIds = uniqueCacheIds;

    this.drawSciFiButton(button, rawLabel || label, state);
  };
Renderer.prototype.updateGateButtonVisualState = function updateGateButtonVisualState(button, isHot, isDown) {
    if (!button) return;

    if (isHot) {
      button.gateHover = Math.min(1, (button.gateHover || 0) + 0.045);
    } else {
      button.gateHover = Math.max(0, (button.gateHover || 0) - 0.06);
    }

    if (isDown) {
      button.clickFlash = 1;
    } else {
      button.clickFlash = Math.max(0, (button.clickFlash || 0) - 0.08);
    }
  };
})(window);
