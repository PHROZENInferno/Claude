// render/pixi-vfx-layer.js
// PixiJS/WebGL-Layer fuer Gameplay-Sprites und VFX. Canvas2D bleibt UI/HUD-Renderer.
(function attachPixiVfxLayer(global) {
  "use strict";

  const DEFAULT_ID = "pixiVfxCanvas";
  const state = {
    enabled: false,
    initializing: false,
    ready: false,
    failed: false,
    reason: "not-started",
    pixiVersion: "",
    app: null,
    canvas: null,
    stage: null,
    container: null,
    gameplayContainer: null,
    graphics: [],
    sprites: [],
    gameGraphics: [],
    gameSprites: [],
    gameSpriteCursor: 0,
    gameGraphicCursor: 0,
    gameTextures: Object.create(null),
    gameplayActive: false,
    textures: Object.create(null),
    texturePromises: Object.create(null),
    textureLoading: false,
    texts: [],
    width: 0,
    height: 0,
    lastProfileId: "",
    lastRenderAt: 0
  };

  function cfg(app) {
    const root = global.CONFIG || {};
    const renderer = root.RENDERER || root.renderer || {};
    const pixi = renderer.pixi || root.PIXI || {};
    const profile = app?.renderProfile || {};
    return Object.assign({
      enabled: true,
      vfxOnly: false,
      gameplaySprites: true,
      forceCanvasFallback: false,
      clearBeforeRender: true,
      maxGraphics: profile.isMobile ? 96 : 260,
      maxTexts: profile.isMobile ? 3 : 6,
      compositeGameplayToCanvas: true,
      zIndex: 2
    }, pixi || {});
  }

  function supportsPixi() {
    return !!(global.PIXI && (global.PIXI.Application || global.PIXI.Container));
  }

  function ensureCanvas(mainCanvas, options) {
    let canvas = global.document?.getElementById?.(DEFAULT_ID);
    if (!canvas) {
      canvas = global.document?.createElement?.("canvas");
      if (!canvas) return null;
      canvas.id = DEFAULT_ID;
      canvas.setAttribute?.("aria-hidden", "true");
      const parent = mainCanvas?.parentNode || global.document?.body;
      if (parent && mainCanvas?.nextSibling) parent.insertBefore(canvas, mainCanvas.nextSibling);
      else parent?.appendChild?.(canvas);
    }
    const style = canvas.style || (canvas.style = {});
    style.position = "fixed";
    style.inset = "0";
    style.width = "100%";
    style.height = "100%";
    style.pointerEvents = "none";
    style.touchAction = "none";
    style.zIndex = String(options?.zIndex ?? 2);
    style.mixBlendMode = options?.mixBlendMode || "normal";
    return canvas;
  }

  function parseColor(input, fallback = 0x77eaff) {
    const s = String(input || "").trim();
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) {
      let hex = s.slice(1);
      if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
      return { color: parseInt(hex, 16), alpha: 1 };
    }
    const rgba = s.match(/rgba?\(([^)]+)\)/i);
    if (rgba) {
      const parts = rgba[1].split(",").map((v) => Number(String(v).trim()));
      return {
        color: ((parts[0] || 0) << 16) + ((parts[1] || 0) << 8) + (parts[2] || 0),
        alpha: parts.length > 3 && Number.isFinite(parts[3]) ? Math.max(0, Math.min(1, parts[3])) : 1
      };
    }
    return { color: fallback, alpha: 1 };
  }


  function getSprite(index) {
    const PIXI = global.PIXI;
    let sprite = state.sprites[index];
    if (!sprite && PIXI?.Sprite) {
      sprite = new PIXI.Sprite();
      sprite.anchor?.set?.(0.5);
      state.sprites[index] = sprite;
      state.container?.addChild?.(sprite);
    }
    return sprite || null;
  }

  function assetTexture(id) {
    return state.textures[id] || state.textures["vfx." + id] || null;
  }

  function textureKey(item) {
    return String(item?.id || item?.url || "");
  }

  function loadPixiTexture(item) {
    const key = textureKey(item);
    if (!key || !item?.url || !global.PIXI?.Assets) return null;
    if (state.textures[key]) return Promise.resolve(state.textures[key]);
    if (state.texturePromises[key]) return state.texturePromises[key];
    const promise = global.PIXI.Assets.load({ alias: key, src: item.url, data: { resolution: 1 } })
      .catch(() => global.PIXI.Assets.load(item.url))
      .then((texture) => {
        if (texture) {
          state.textures[key] = texture;
          if (item.id && item.id !== key) state.textures[item.id] = texture;
        }
        return texture || null;
      })
      .catch(() => null);
    state.texturePromises[key] = promise;
    return promise;
  }

  function loadPixiVfxTextures() {
    if (state.textureLoading || !global.PIXI?.Assets) return;
    state.textureLoading = true;
    const pipeline = global.BCBSDCAssetPipeline;
    const items = (pipeline?.pixiVfxAssets?.() || pipeline?.list?.("pixi-vfx") || []);
    items.forEach((item) => {
      if (!item?.url || state.textures[item.id]) return;
      loadPixiTexture(item);
    });
  }

  function drawTexture(index, id, x, y, w, h, alpha, rot, tint) {
    const texture = assetTexture(id);
    if (!texture) return false;
    const sprite = getSprite(index);
    if (!sprite) return false;
    sprite.texture = texture;
    sprite.visible = true;
    sprite.alpha = Math.max(0, Math.min(1, alpha ?? 1));
    sprite.x = x;
    sprite.y = y;
    sprite.rotation = rot || 0;
    const tw = texture.width || texture.orig?.width || 128;
    const th = texture.height || texture.orig?.height || 128;
    sprite.scale?.set?.(Math.max(0.001, w / tw), Math.max(0.001, h / th));
    if (tint != null) sprite.tint = tint;
    sprite.blendMode = global.PIXI?.BLEND_MODES ? (global.PIXI.BLEND_MODES.ADD || "add") : "add";
    return true;
  }

  function getGraphic(index) {
    const PIXI = global.PIXI;
    let g = state.graphics[index];
    if (!g && PIXI?.Graphics) {
      g = new PIXI.Graphics();
      state.graphics[index] = g;
      state.container?.addChild?.(g);
    }
    return g || null;
  }

  function clearGraphic(g) {
    if (!g) return;
    if (typeof g.clear === "function") g.clear();
  }

  function resetDisplayTransform(display) {
    if (!display) return;
    display.rotation = 0;
    display.alpha = 1;
    display.pivot?.set?.(0, 0);
    display.position?.set?.(0, 0);
    display.scale?.set?.(1, 1);
    display.skew?.set?.(0, 0);
    display.blendMode = "normal";
  }

  function strokeCircle(g, x, y, r, width, color, alpha) {
    if (!g) return;
    if (typeof g.circle === "function" && typeof g.stroke === "function") {
      g.circle(x, y, r).stroke({ width, color, alpha });
      return;
    }
    g.lineStyle?.(width, color, alpha);
    g.drawCircle?.(x, y, r);
  }

  function fillCircle(g, x, y, r, color, alpha) {
    if (!g) return;
    if (typeof g.circle === "function" && typeof g.fill === "function") {
      g.circle(x, y, r).fill({ color, alpha });
      return;
    }
    g.beginFill?.(color, alpha);
    g.drawCircle?.(x, y, r);
    g.endFill?.();
  }

  function fillRect(g, x, y, w, h, color, alpha, rot) {
    if (!g) return;
    if (rot) {
      setRotationAround(g, x + w * 0.5, y + h * 0.5, rot);
    } else {
      resetDisplayTransform(g);
    }
    if (typeof g.rect === "function" && typeof g.fill === "function") {
      g.rect(x, y, w, h).fill({ color, alpha });
      return;
    }
    g.beginFill?.(color, alpha);
    g.drawRect?.(x, y, w, h);
    g.endFill?.();
  }


  function roundedRect(g, x, y, w, h, r, color, alpha, strokeColor, strokeWidth, strokeAlpha) {
    if (!g) return;
    const rr = Math.max(0, Math.min(Number(r || 0), Math.abs(w) * 0.5, Math.abs(h) * 0.5));
    if (typeof g.roundRect === "function") {
      const shape = g.roundRect(x, y, w, h, rr);
      if (color != null && typeof shape.fill === "function") shape.fill({ color, alpha });
      if (strokeColor != null && typeof shape.stroke === "function") shape.stroke({ width: strokeWidth || 1, color: strokeColor, alpha: strokeAlpha ?? 1 });
      return;
    }
    if (color != null) g.beginFill?.(color, alpha);
    g.drawRoundedRect?.(x, y, w, h, rr);
    if (color != null) g.endFill?.();
    if (strokeColor != null) {
      g.lineStyle?.(strokeWidth || 1, strokeColor, strokeAlpha ?? 1);
      g.drawRoundedRect?.(x, y, w, h, rr);
    }
  }

  function rotatedOffset(x, y, localX, localY, rot, scale) {
    const s = Number(scale || 1);
    const a = Number(rot || 0);
    const lx = Number(localX || 0) * s;
    const ly = Number(localY || 0) * s;
    return {
      x: Number(x || 0) + Math.cos(a) * lx - Math.sin(a) * ly,
      y: Number(y || 0) + Math.sin(a) * lx + Math.cos(a) * ly
    };
  }


  function strokeEllipse(g, x, y, rx, ry, rot, width, color, alpha) {
    if (!g) return;
    setRotationAround(g, x, y, rot || 0);
    if (typeof g.ellipse === "function" && typeof g.stroke === "function") {
      g.ellipse(x, y, rx, ry).stroke({ width, color, alpha });
      return;
    }
    g.lineStyle?.(width, color, alpha);
    g.drawEllipse?.(x, y, rx, ry);
  }

  function fillEllipse(g, x, y, rx, ry, rot, color, alpha) {
    if (!g) return;
    setRotationAround(g, x, y, rot || 0);
    if (typeof g.ellipse === "function" && typeof g.fill === "function") {
      g.ellipse(x, y, rx, ry).fill({ color, alpha });
      return;
    }
    g.beginFill?.(color, alpha);
    g.drawEllipse?.(x, y, rx, ry);
    g.endFill?.();
  }

  function strokeLine(g, x1, y1, x2, y2, width, color, alpha) {
    if (!g) return;
    resetDisplayTransform(g);
    if (typeof g.moveTo === "function" && typeof g.lineTo === "function") {
      g.lineStyle?.(width, color, alpha);
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      if (typeof g.stroke === "function" && !g.lineStyle) g.stroke({ width, color, alpha });
    }
  }

  function strokePolyline(g, points, width, color, alpha) {
    if (!g || !points || points.length < 2) return;
    resetDisplayTransform(g);
    g.lineStyle?.(width, color, alpha);
    g.moveTo?.(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) g.lineTo?.(points[i][0], points[i][1]);
    if (typeof g.stroke === "function" && !g.lineStyle) g.stroke({ width, color, alpha });
  }

  function setBlend(g, mode = "normal") {
    if (!g) return;
    const BLEND = global.PIXI?.BLEND_MODES || null;
    if (mode === "add" || mode === "screen") g.blendMode = BLEND ? (BLEND.ADD || "add") : "add";
    else g.blendMode = "normal";
  }

  function setRotationAround(g, x, y, rot = 0) {
    if (!g) return;
    const px = Number(x || 0);
    const py = Number(y || 0);
    g.rotation = Number(rot || 0);
    g.pivot?.set?.(px, py);
    g.position?.set?.(px, py);
  }

  function localToWorld(cx, cy, lx, ly) {
    return [Number(cx || 0) + Number(lx || 0), Number(cy || 0) + Number(ly || 0)];
  }

  function strokeRotatedLine(cx, cy, x1, y1, x2, y2, rot, width, color, alpha, blend = "screen") {
    const g = getGameGraphic();
    if (!g) return;
    setBlend(g, blend);
    setRotationAround(g, cx, cy, rot);
    const a = localToWorld(cx, cy, x1, y1);
    const b = localToWorld(cx, cy, x2, y2);
    g.lineStyle?.(width, color, alpha);
    g.moveTo?.(a[0], a[1]);
    g.lineTo?.(b[0], b[1]);
    if (typeof g.stroke === "function" && !g.lineStyle) g.stroke({ width, color, alpha });
  }

  function fillRotatedCircle(cx, cy, lx, ly, r, rot, color, alpha, blend = "screen") {
    const g = getGameGraphic();
    if (!g) return;
    setBlend(g, blend);
    setRotationAround(g, cx, cy, rot);
    const p = localToWorld(cx, cy, lx, ly);
    fillCircle(g, p[0], p[1], r, color, alpha);
    setRotationAround(g, cx, cy, rot);
  }

  function strokeRotatedEllipse(cx, cy, lx, ly, rx, ry, rot, lineRot, width, color, alpha, blend = "screen") {
    const g = getGameGraphic();
    if (!g) return;
    setBlend(g, blend);
    const p = localToWorld(cx, cy, lx, ly);
    strokeEllipse(g, p[0], p[1], rx, ry, rot + Number(lineRot || 0), width, color, alpha);
  }

  function fillRotatedEllipse(cx, cy, lx, ly, rx, ry, rot, lineRot, color, alpha, blend = "screen") {
    const g = getGameGraphic();
    if (!g) return;
    setBlend(g, blend);
    const p = localToWorld(cx, cy, lx, ly);
    fillEllipse(g, p[0], p[1], rx, ry, rot + Number(lineRot || 0), color, alpha);
  }

  function roundedRotatedRect(cx, cy, lx, ly, w, h, r, rot, color, alpha, strokeColor, strokeWidth, strokeAlpha, blend = "screen") {
    const g = getGameGraphic();
    if (!g) return;
    setBlend(g, blend);
    setRotationAround(g, cx, cy, rot);
    const p = localToWorld(cx, cy, lx, ly);
    roundedRect(g, p[0], p[1], w, h, r, color, alpha, strokeColor, strokeWidth, strokeAlpha);
    setRotationAround(g, cx, cy, rot);
  }

  function fillRotatedPolygon(cx, cy, points, rot, color, alpha, blend = "screen") {
    if (!points || !points.length) return;
    const g = getGameGraphic();
    if (!g) return;
    setBlend(g, blend);
    setRotationAround(g, cx, cy, rot);
    g.beginFill?.(color, alpha);
    const first = localToWorld(cx, cy, points[0][0], points[0][1]);
    g.moveTo?.(first[0], first[1]);
    for (let i = 1; i < points.length; i += 1) {
      const p = localToWorld(cx, cy, points[i][0], points[i][1]);
      g.lineTo?.(p[0], p[1]);
    }
    g.closePath?.();
    if (typeof g.fill === "function" && !g.beginFill) g.fill({ color, alpha });
    g.endFill?.();
    setRotationAround(g, cx, cy, rot);
  }

  function strokeRotatedRect(cx, cy, lx, ly, w, h, rot, width, color, alpha, blend = "screen") {
    roundedRotatedRect(cx, cy, lx, ly, w, h, 0, rot, null, 1, color, width, alpha, blend);
  }

  function drawWavyLine(g, x, y, len, amp, rot, width, color, alpha, seed) {
    if (!g || typeof g.moveTo !== "function") return;
    setRotationAround(g, x, y, rot || 0);
    g.lineStyle?.(width, color, alpha);
    const steps = 5;
    g.moveTo(x - len * 0.5, y);
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const px = x - len * 0.5 + len * t;
      const py = y + Math.sin(t * Math.PI * 2 + seed) * amp * (1 - Math.abs(t - 0.5));
      if (typeof g.quadraticCurveTo === "function") g.quadraticCurveTo(px - len / steps * 0.5, py, px, py);
      else g.lineTo?.(px, py);
    }
    if (typeof g.stroke === "function" && !g.lineStyle) g.stroke({ width, color, alpha });
  }

  function strokeCurve(g, fx, color, alpha, p, inv) {
    if (!g) return;
    const lw = Math.max(1, 3 * p);
    if (typeof g.moveTo === "function" && typeof g.quadraticCurveTo === "function") {
      if (typeof g.stroke === "function" && typeof g.path === "function") {
        // Pixi v8 path API is not consistently present across CDN variants; use legacy-style methods if present.
      }
      g.lineStyle?.(lw, color, alpha);
      for (let i = -1; i <= 1; i += 1) {
        g.moveTo(fx.x - fx.radius, fx.y + i * 7);
        g.quadraticCurveTo(fx.x, fx.y - fx.radius * 0.35 + i * 6, fx.x + fx.radius * (1.5 + inv), fx.y + i * 9);
      }
      if (typeof g.stroke === "function" && !g.lineStyle) g.stroke({ width: lw, color, alpha });
    }
  }

  function syncSize(renderer) {
    const main = renderer?.canvas;
    const canvas = state.canvas;
    if (!canvas || !main) return false;

    // Gameplay state, hitboxes and Canvas2D HUD all use logical/CSS pixels.
    // The previous Pixi bridge used main.width/main.height, i.e. DPR-scaled
    // backing pixels. That made Pixi sprites visually drift away from the
    // collision coordinates on mobile/HiDPI/Raspberry Pi profiles. Keep the
    // Pixi world in the same logical coordinate space as app.net/drops/enemies.
    const logical = renderer.getLogicalCanvasSize
      ? renderer.getLogicalCanvasSize()
      : { width: renderer.layoutWidth || main.clientWidth || global.innerWidth || 960, height: renderer.layoutHeight || main.clientHeight || global.innerHeight || 600 };
    const w = Math.max(1, Math.round(Number(logical.width || main.clientWidth || global.innerWidth || 960)));
    const h = Math.max(1, Math.round(Number(logical.height || main.clientHeight || global.innerHeight || 600)));

    const style = canvas.style || (canvas.style = {});
    style.position = main.style?.position || "fixed";
    style.left = main.style?.left || "0px";
    style.top = main.style?.top || "0px";
    style.right = main.style?.right || "auto";
    style.bottom = main.style?.bottom || "auto";
    style.width = main.style?.width || `${w}px`;
    style.height = main.style?.height || `${h}px`;
    style.maxWidth = main.style?.maxWidth || style.width;
    style.maxHeight = main.style?.maxHeight || style.height;

    if (state.width !== w || state.height !== h || canvas.width !== w || canvas.height !== h) {
      state.width = w;
      state.height = h;
      canvas.width = w;
      canvas.height = h;
      if (state.app?.renderer?.resize) state.app.renderer.resize(w, h);
      else if (state.app?.resize) state.app.resize(w, h);
    }
    return true;
  }

  async function init(app, renderer) {
    if (state.ready || state.initializing || state.failed) return state.ready;
    const options = cfg(app);
    if (!options.enabled || global.BCBSDC_DISABLE_PIXI === true) {
      state.reason = "disabled";
      return false;
    }
    if (!supportsPixi()) {
      state.reason = "pixi-missing";
      return false;
    }

    state.initializing = true;
    try {
      const PIXI = global.PIXI;
      const canvas = ensureCanvas(renderer?.canvas, options);
      if (!canvas) throw new Error("pixi canvas unavailable");
      state.canvas = canvas;
      state.pixiVersion = PIXI.VERSION || "unknown";
      state.gameplayContainer = new PIXI.Container();
      state.container = new PIXI.Container();

      if (PIXI.Application) {
        const pixiApp = new PIXI.Application();
        if (typeof pixiApp.init === "function") {
          await pixiApp.init({
            canvas,
            backgroundAlpha: 0,
            antialias: true,
            autoDensity: false,
            resolution: 1,
            preference: options.forceCanvasFallback ? "webgl" : undefined,
            preserveDrawingBuffer: options.compositeGameplayToCanvas !== false,
            width: renderer?.canvas?.width || global.innerWidth || 960,
            height: renderer?.canvas?.height || global.innerHeight || 600
          });
        } else {
          // Pixi v7 kompatibel
          const legacy = new PIXI.Application({
            view: canvas,
            transparent: true,
            antialias: true,
            autoDensity: false,
            resolution: 1,
            preserveDrawingBuffer: options.compositeGameplayToCanvas !== false,
            width: renderer?.canvas?.width || global.innerWidth || 960,
            height: renderer?.canvas?.height || global.innerHeight || 600
          });
          state.app = legacy;
        }
        state.app = state.app || pixiApp;
        state.stage = state.app.stage;
        state.stage?.addChild?.(state.gameplayContainer);
        state.stage?.addChild?.(state.container);
        state.app.ticker?.stop?.();
      } else {
        throw new Error("PIXI.Application unavailable");
      }

      state.enabled = true;
      state.ready = true;
      state.reason = "ready";
      syncSize(renderer);
      global.BCBSDC_PIXI_ACTIVE = true;
      loadPixiVfxTextures();
      return true;
    } catch (err) {
      state.failed = true;
      state.reason = err?.message || String(err);
      global.BCBSDC_PIXI_ACTIVE = false;
      return false;
    } finally {
      state.initializing = false;
    }
  }

  function drawFx(fx, index, budget) {
    const g = getGraphic(index);
    if (!g) return;
    clearGraphic(g);
    const sprite = state.sprites[index];
    if (sprite) sprite.visible = false;
    g.visible = true;
    g.alpha = 1;
    resetDisplayTransform(g);
    g.blendMode = budget?.allowGlow && global.PIXI?.BLEND_MODES ? (global.PIXI.BLEND_MODES.ADD || "add") : "normal";

    const p = Math.max(0, Math.min(1, fx.life / Math.max(0.001, fx.maxLife || fx.life || 1)));
    const inv = 1 - p;
    const parsed = parseColor(fx.color);
    const alpha = Math.max(0, Math.min(1, (fx.alpha ?? 1) * p * parsed.alpha));
    const r = Math.max(1, Number(fx.radius || 12));
    const preset = String(fx.preset || fx.type || "");
    const shape = String(fx.shape || preset || "");
    const layers = Math.max(1, Math.min(8, Number(fx.layers || 1)));
    const rot = Number(fx.rot || 0);
    const seed = Number(fx.seed || 0);
    const power = Math.max(0.2, Number(fx.power || 1));
    const W = Math.max(1, state.width || global.innerWidth || 960);
    const H = Math.max(1, state.height || global.innerHeight || 600);

    if (shape === "backgroundPulse") {
      const pulseColor = parsed.color;
      fillCircle(g, W * 0.5, H * 0.52, Math.max(W, H) * (0.32 + inv * 0.62), pulseColor, alpha * 0.13 * power);
      strokeCircle(g, W * 0.5, H * 0.52, Math.max(W, H) * (0.18 + inv * 0.46), Math.max(2, 8 * p), pulseColor, alpha * 0.22 * power);
      return;
    }

    if (shape === "dangerOverlay") {
      fillRect(g, 0, 0, W, H, parsed.color, alpha * 0.12 * power, 0);
      const edge = Math.max(14, Math.min(70, H * 0.08));
      fillRect(g, 0, 0, W, edge, 0xff2038, alpha * 0.20 * power, 0);
      fillRect(g, 0, H - edge, W, edge, 0xff2038, alpha * 0.26 * power, 0);
      fillRect(g, 0, 0, edge, H, 0xff2038, alpha * 0.12 * power, 0);
      fillRect(g, W - edge, 0, edge, H, 0xff2038, alpha * 0.12 * power, 0);
      strokeCircle(g, W * 0.5, H * 0.5, Math.max(W, H) * (0.56 + inv * 0.08), Math.max(2, 5 * p), 0xff3048, alpha * 0.16 * power);
      return;
    }

    if (shape === "screenGlitch") {
      const rows = Math.max(5, Math.min(14, layers + 3));
      for (let i = 0; i < rows; i += 1) {
        const yy = ((seed * 37 + i * 89 + inv * 170) % H);
        const hh = 2 + (i % 4) * 2;
        const xx = ((i % 2) ? -W * 0.03 : W * 0.02) * power;
        fillRect(g, xx, yy, W * (0.18 + ((i * 17) % 70) / 100), hh, i % 3 === 0 ? 0xff38ff : (i % 3 === 1 ? 0x55f8ff : 0xffffff), alpha * (0.22 + (i % 3) * 0.05), 0);
      }
      fillRect(g, 0, 0, W, H, parsed.color, alpha * 0.035 * power, 0);
      return;
    }

    if (shape === "weatherAtmosphere") {
      const n = Math.max(5, Math.min(16, layers + 4));
      const wind = Math.sin(seed + inv * 4) * 0.4 + 1.2;
      for (let i = 0; i < n; i += 1) {
        const yy = ((seed * 53 + i * 71 + inv * 90) % H);
        const xx = ((seed * 29 + i * 131 + inv * 210 * wind) % (W + 140)) - 70;
        drawWavyLine(g, xx, yy, 90 + (i % 5) * 24, 8 + (i % 3) * 3, -0.12 + wind * 0.05, Math.max(1, 1.4 * p), parsed.color, alpha * (0.28 + (i % 4) * 0.06), seed + i);
      }
      return;
    }

    if (shape === "heatDistortion") {
      drawTexture(index, "vfx.heatWisp", fx.x, fx.y, r * (2.2 + inv) * Math.max(1, fx.stretch || 1), r * (0.7 + inv * 0.2), alpha * 0.46 * power, rot, 0xffc46a);
      for (let i = 0; i < layers; i += 1) {
        const off = (i - (layers - 1) * 0.5) * r * 0.12;
        drawWavyLine(g, fx.x + Math.cos(rot + Math.PI * 0.5) * off, fx.y + Math.sin(rot + Math.PI * 0.5) * off, r * (1.0 + inv * 0.8) * Math.max(1, fx.stretch || 1), r * 0.18, rot + Math.PI * 0.5, Math.max(1, 2.1 * p), parsed.color, alpha * (0.28 - i * 0.025), seed + i * 1.6);
      }
      fillEllipse(g, fx.x, fx.y, r * (0.55 + inv * 0.35), r * (0.20 + inv * 0.12), rot, 0xffb05a, alpha * 0.035 * power);
      return;
    }

    if (shape === "shockwaveDistort") {
      drawTexture(index, "vfx.shockwaveRing", fx.x, fx.y, r * (2.2 + inv * 2.1), r * (2.2 + inv * 2.1), alpha * 0.68 * power, 0, parsed.color);
      for (let i = 0; i < layers; i += 1) {
        const rr = r * (0.42 + inv * (1.42 + i * 0.18));
        strokeCircle(g, fx.x, fx.y, rr, Math.max(1.5, (6.5 - i * 0.7) * p), parsed.color, alpha * (0.36 - i * 0.045) * power);
        strokeCircle(g, fx.x + 2, fx.y, rr * 1.014, Math.max(1, (2.5 - i * 0.16) * p), i % 2 ? 0xff56ff : 0x56f8ff, alpha * 0.18);
      }
      return;
    }

    if (shape === "arcChain") {
      drawTexture(index, "vfx.electricBolt", fx.x, fx.y, r * (1.7 + inv * 0.7), r * 0.68, alpha * 0.72 * power, rot, parsed.color);
      const n = Math.max(3, Math.min(9, layers || 6));
      for (let i = 0; i < n; i += 1) {
        const a = rot + seed + i * Math.PI * 2 / n;
        const len = r * (0.5 + (i % 3) * 0.22 + inv * 0.45);
        const pts = [];
        for (let j = 0; j < 6; j += 1) {
          const t = j / 5;
          const wob = Math.sin(seed + i * 1.9 + j * 2.3 + inv * 12) * r * 0.07;
          pts.push([fx.x + Math.cos(a) * len * t + Math.cos(a + Math.PI * 0.5) * wob, fx.y + Math.sin(a) * len * t + Math.sin(a + Math.PI * 0.5) * wob]);
        }
        strokePolyline(g, pts, Math.max(1, 2.5 * p), parsed.color, alpha * (0.78 - i * 0.045));
      }
      fillCircle(g, fx.x, fx.y, r * 0.08, 0xffffff, alpha * 0.75);
      return;
    }

    if (shape === "portalWarp") {
      drawTexture(index, "vfx.portalSwirl", fx.x, fx.y, r * (1.7 + inv * 0.55), r * (1.7 + inv * 0.55), alpha * 0.85 * power, rot + inv * 2.8, parsed.color);
      fillCircle(g, fx.x, fx.y, r * (0.12 + inv * 0.08), 0x080013, alpha * 0.62);
      for (let ring = 0; ring < layers; ring += 1) {
        const rr = r * (0.28 + ring * 0.12 + inv * 0.42);
        strokeEllipse(g, fx.x, fx.y, rr, rr * (0.38 + ring * 0.035), rot + ring * 0.75 + inv * 4.2, Math.max(1, 3.5 * p), parsed.color, alpha * (0.82 - ring * 0.08));
      }
      for (let i = 0; i < 8; i += 1) {
        const a = seed + i * Math.PI * 2 / 8 + inv * 2.8;
        strokeLine(g, fx.x + Math.cos(a) * r * 0.15, fx.y + Math.sin(a) * r * 0.15, fx.x + Math.cos(a) * r * (0.8 - inv * 0.25), fx.y + Math.sin(a) * r * (0.8 - inv * 0.25), Math.max(1, 1.8 * p), parsed.color, alpha * 0.42);
      }
      return;
    }

    if (shape === "vacMagSuction") {
      // 1.3.84: generated water-whirlpool PNG is the primary Pixi VAC-MAG texture.
      const size = r * (2.34 + inv * 0.18) * Math.max(0.86, Number(fx.stretch || 1));
      drawTexture(index, "vfx.vacMagWhirlpool", fx.x, fx.y, size, size, alpha * 0.76 * Math.min(1.35, power), rot + inv * 4.2, 0xffffff);
      strokeCircle(g, fx.x, fx.y, r * (1.02 + inv * 0.12), Math.max(2, 5.0 * p), 0xa8ffff, alpha * 0.42 * power);
      strokeCircle(g, fx.x, fx.y, r * (0.88 + inv * 0.08), Math.max(1.4, 3.2 * p), parsed.color, alpha * 0.36 * power);
      fillCircle(g, fx.x, fx.y, r * (0.18 + inv * 0.05), 0x00102e, alpha * 0.20);
      for (let i = 0; i < 10; i += 1) {
        const q = (i + 1) / 11;
        const rr = r * (0.22 + q * 0.74);
        const invRadius = r / Math.max(12, rr);
        const a = seed + i * 2.399 + Math.log(r / Math.max(12, rr)) * 2.6 + inv * invRadius * 1.7;
        fillCircle(g, fx.x + Math.cos(a) * rr, fx.y + Math.sin(a) * rr, r * (0.018 + (1 - q) * 0.018), i % 2 ? 0xffffff : parsed.color, alpha * (0.26 + (1 - q) * 0.30));
      }
      return;
    }

    if (shape === "comboAura") {
      drawTexture(index, "vfx.softRing", fx.x, fx.y, r * (1.5 + inv * 0.35), r * (1.15 + inv * 0.25), alpha * 0.58 * power, rot, parsed.color);
      for (let ring = 0; ring < layers; ring += 1) {
        const rr = r * (0.55 + ring * 0.14 + Math.sin(inv * 8 + ring) * 0.05);
        strokeCircle(g, fx.x, fx.y, rr, Math.max(1, 2.4 * p), parsed.color, alpha * (0.62 - ring * 0.055));
      }
      for (let i = 0; i < 10; i += 1) {
        const a = seed + i * Math.PI * 2 / 10 + inv * 3.4;
        fillCircle(g, fx.x + Math.cos(a) * r * 0.72, fx.y + Math.sin(a) * r * 0.42, r * 0.045, i % 2 ? 0xffe75c : parsed.color, alpha * 0.52);
      }
      return;
    }

    if (shape === "shieldAura") {
      // 1.3.84: stronger shield bubble aura, still soft additive glow instead
      // of a hard contour line.
      const wob = Math.sin(seed + inv * 5.2) * 0.035;
      drawTexture(index, "vfx.glowCore", fx.x, fx.y, r * (3.16 + inv * 0.26), r * (2.18 + inv * 0.20), alpha * 0.62 * power, wob, 0x9ef6ff);
      drawTexture(index, "vfx.glowCore", fx.x, fx.y, r * (2.58 + inv * 0.12), r * (1.74 + inv * 0.10), alpha * 0.34 * power, -wob * 0.8, parsed.color);
      drawTexture(index, "vfx.glowCore", fx.x, fx.y, r * (3.46 + inv * 0.24), r * (2.36 + inv * 0.18), alpha * 0.32 * power, wob * 0.5, 0x62eaff);
      fillEllipse(g, fx.x, fx.y, r * (1.06 + inv * 0.03), r * (0.70 + inv * 0.025), 0, parsed.color, alpha * 0.062 * power);
      fillEllipse(g, fx.x - r * 0.24, fx.y - r * 0.18, r * 0.30, r * 0.13, -0.35, 0xffffff, alpha * 0.120 * power);
      return;
    }

    if (shape === "dronePersonality") {
      const kind = String(fx.text || "");
      if (kind === "def") {
        for (let i = 0; i < 6; i += 1) {
          const a = Math.PI * 2 * i / 6 + inv * 0.4;
          const b = Math.PI * 2 * ((i + 1) % 6) / 6 + inv * 0.4;
          strokeLine(g, fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r, fx.x + Math.cos(b) * r, fx.y + Math.sin(b) * r, Math.max(1, 2.2 * p), parsed.color, alpha * 0.68);
        }
      } else if (kind === "magnet") {
        strokeEllipse(g, fx.x, fx.y, r * (0.8 + inv * 0.4), r * 0.42, rot + inv * 2, Math.max(1, 2.2 * p), parsed.color, alpha * 0.72);
        strokeEllipse(g, fx.x, fx.y, r * (0.45 + inv * 0.3), r * 0.28, rot - inv * 2, Math.max(1, 1.6 * p), parsed.color, alpha * 0.52);
      } else if (kind === "antiPest") {
        strokeCircle(g, fx.x, fx.y, r * (0.65 + inv * 0.45), Math.max(1, 2 * p), parsed.color, alpha * 0.75);
        strokeLine(g, fx.x - r, fx.y, fx.x + r, fx.y, Math.max(1, 1.8 * p), parsed.color, alpha * 0.55);
        strokeLine(g, fx.x, fx.y - r, fx.x, fx.y + r, Math.max(1, 1.8 * p), parsed.color, alpha * 0.55);
      } else {
        for (let i = 0; i < 4; i += 1) {
          const a = seed + i * Math.PI * 0.5 + inv * 1.7;
          strokeLine(g, fx.x, fx.y, fx.x + Math.cos(a) * r * (1.2 + inv), fx.y + Math.sin(a) * r * (1.2 + inv), Math.max(1, 2.2 * p), parsed.color, alpha * 0.68);
        }
      }
      fillCircle(g, fx.x, fx.y, r * 0.16, parsed.color, alpha * 0.45);
      return;
    }

    if (shape === "collectionBurst") {
      const n = Math.max(5, Math.min(12, layers || 7));
      for (let i = 0; i < n; i += 1) {
        const a = seed + i * Math.PI * 2 / n + inv * 0.8;
        const dist = r * (0.25 + inv * (0.8 + (i % 3) * 0.1));
        fillCircle(g, fx.x + Math.cos(a) * dist, fx.y + Math.sin(a) * dist, r * (0.055 + (i % 2) * 0.02), parsed.color, alpha * 0.74);
        strokeLine(g, fx.x, fx.y, fx.x + Math.cos(a) * dist, fx.y + Math.sin(a) * dist, Math.max(1, 1.5 * p), parsed.color, alpha * 0.28);
      }
      strokeCircle(g, fx.x, fx.y, r * (0.3 + inv * 0.75), Math.max(1, 2.5 * p), parsed.color, alpha * 0.65);
      return;
    }

    if (shape === "videoBubbleDeluxe") {
      drawTexture(index, "vfx.bubbleRim", fx.x, fx.y, r * (2.0 + inv * 0.24), r * (2.0 + inv * 0.24), alpha * 0.88 * power, rot, 0xffffff);
      fillCircle(g, fx.x, fx.y, r * (0.82 + inv * 0.08), parsed.color, alpha * 0.052);
      for (let ring = 0; ring < layers; ring += 1) {
        strokeCircle(g, fx.x, fx.y, r * (0.76 + ring * 0.055 + inv * 0.16), Math.max(1.5, (5.2 - ring * 0.45) * p), ring % 2 ? 0xffffff : parsed.color, alpha * (0.62 - ring * 0.06));
      }
      fillCircle(g, fx.x - r * 0.28, fx.y - r * 0.30, r * 0.12, 0xffffff, alpha * 0.35);
      fillCircle(g, fx.x + r * 0.24, fx.y + r * 0.22, r * 0.08, 0xffffff, alpha * 0.20);
      return;
    }

    if (shape === "sparkBurst" || shape === "emberField") {
      drawTexture(index, "vfx.sparkStar", fx.x, fx.y, r * (0.95 + inv * 0.55), r * (0.95 + inv * 0.55), alpha * 0.66 * power, rot + seed, parsed.color);
      const n = Math.max(4, Math.min(14, layers || 8));
      const warm = shape === "emberField";
      for (let i = 0; i < n; i += 1) {
        const a = seed + i * Math.PI * 2 / n + inv * (warm ? 1.2 : 0.3);
        const inner = r * (0.12 + (i % 3) * 0.03);
        const outer = r * (0.72 + inv * (0.7 + (i % 4) * 0.08));
        strokeLine(g, fx.x + Math.cos(a) * inner, fx.y + Math.sin(a) * inner, fx.x + Math.cos(a) * outer, fx.y + Math.sin(a) * outer, Math.max(1, (warm ? 2.2 : 2.8) * p), parsed.color, alpha * (warm ? 0.62 : 0.86));
        if (warm && i % 2 === 0) fillCircle(g, fx.x + Math.cos(a) * outer * 0.72, fx.y + Math.sin(a) * outer * 0.72, r * 0.045, 0xffe49a, alpha * 0.52);
      }
      return;
    }

    if (shape === "electricArc") {
      drawTexture(index, "vfx.electricBolt", fx.x, fx.y, r * (1.9 + inv * 0.55), r * 0.58, alpha * 0.78 * power, rot, parsed.color);
      const n = Math.max(2, Math.min(7, layers || 5));
      for (let i = 0; i < n; i += 1) {
        const off = (i - (n - 1) * 0.5) * r * 0.12;
        const pts = [];
        for (let j = 0; j < 5; j += 1) {
          const t = j / 4;
          const xx = fx.x - r * 0.72 + t * r * 1.44;
          const yy = fx.y + off + Math.sin(seed + inv * 10 + i * 1.7 + j * 2.1) * r * 0.12;
          pts.push([xx, yy]);
        }
        strokePolyline(g, pts, Math.max(1, 2.6 * p), parsed.color, alpha * (0.88 - i * 0.08));
      }
      fillCircle(g, fx.x, fx.y, r * 0.09, 0xffffff, alpha * 0.72);
      return;
    }

    if (shape === "shockwave" || shape === "smokeRing" || shape === "videoBubbleRim") {
      drawTexture(index, shape === "smokeRing" ? "vfx.smokePuff" : (shape === "videoBubbleRim" ? "vfx.bubbleRim" : "vfx.shockwaveRing"), fx.x, fx.y, r * (1.7 + inv * 1.8), r * (1.7 + inv * 1.8), alpha * (shape === "smokeRing" ? 0.34 : 0.74) * power, rot, parsed.color);
      const ringAlpha = shape === "smokeRing" ? alpha * 0.38 : alpha;
      for (let ring = 0; ring < layers; ring += 1) {
        const rr = r * (0.52 + inv * (1.42 + ring * 0.22));
        strokeCircle(g, fx.x, fx.y, rr, Math.max(1, (shape === "videoBubbleRim" ? 5.2 : 3.8) * p), parsed.color, ringAlpha * (0.86 - ring * 0.13));
      }
      if (shape === "videoBubbleRim") {
        fillCircle(g, fx.x, fx.y, r * (0.74 + inv * 0.22), parsed.color, alpha * 0.055);
      }
      return;
    }

    if (shape === "heatHaze") {
      drawTexture(index, "vfx.heatWisp", fx.x, fx.y, r * (1.8 + inv * 0.7), r * 0.7, alpha * 0.52 * power, rot, 0xffb466);
      for (let i = -1; i <= 1; i += 1) {
        drawWavyLine(g, fx.x, fx.y + i * r * 0.18, r * (1.05 + inv * 0.45), r * 0.16, rot + Math.PI * 0.5, Math.max(1, 2.4 * p), parsed.color, alpha * 0.42, seed + i * 2.2);
      }
      return;
    }

    if (shape === "windField") {
      const dir = Math.atan2(Number(fx.vy || 0.25), Number(fx.vx || 1));
      drawTexture(index, "vfx.windStreak", fx.x, fx.y, r * (2.4 + inv * 1.2), r * 0.8, alpha * 0.52 * power, dir, parsed.color);
      for (let i = 0; i < layers; i += 1) {
        const offset = (i - (layers - 1) * 0.5) * 18;
        drawWavyLine(g, fx.x, fx.y + offset, r * (1.65 + inv * 1.4), 24 + i * 2, dir, Math.max(1.2, (3.6 - i * 0.22) * p), parsed.color, alpha * (0.55 - i * 0.045), seed + i * 1.4);
      }
      strokeEllipse(g, fx.x, fx.y, r * (0.58 + inv * 0.32), r * (0.22 + inv * 0.18), dir, Math.max(1, 2.2 * p), parsed.color, alpha * 0.24);
      return;
    }

    if (shape === "flame") {
      const len = r * Math.max(1.2, Number(fx.stretch || 2.1));
      drawTexture(index, "vfx.flameCore", fx.x, fx.y, len * 1.35, r * 1.25, alpha * 0.72 * power, rot, parsed.color);
      for (let i = 0; i < layers; i += 1) {
        const k = i / Math.max(1, layers - 1);
        const wobble = Math.sin(seed + inv * 9 + i * 1.7) * r * 0.16;
        const localAlpha = alpha * (0.72 - k * 0.08);
        fillEllipse(g, fx.x - Math.cos(rot) * len * k * 0.36 + wobble, fx.y - Math.sin(rot) * len * k * 0.36, r * (0.68 - k * 0.07), r * (0.20 + inv * 0.24), rot, parsed.color, localAlpha);
      }
      fillEllipse(g, fx.x + Math.cos(rot) * r * 0.15, fx.y + Math.sin(rot) * r * 0.15, r * 0.34, r * 0.13, rot, 0xfff0a6, alpha * 0.72);
      return;
    }

    if (shape === "smoke") {
      drawTexture(index, "vfx.smokePuff", fx.x, fx.y, r * (1.5 + inv * 1.6), r * (1.5 + inv * 1.6), alpha * 0.56 * power, rot + seed * 0.2, parsed.color);
      for (let i = 0; i < layers; i += 1) {
        const a = seed + i * 2.1;
        const drift = inv * r * 0.42;
        fillCircle(g, fx.x + Math.cos(a) * drift, fx.y + Math.sin(a) * drift, r * (0.45 + inv * (1.1 + i * 0.12)), parsed.color, alpha * (0.28 + i * 0.06));
      }
      return;
    }

    if (shape === "windGust") {
      const dir = Math.atan2(Number(fx.vy || 0.1), Number(fx.vx || 1));
      drawTexture(index, "vfx.windStreak", fx.x, fx.y, r * (2.2 + inv * 1.1), r * 0.72, alpha * 0.55 * power, dir, parsed.color);
      for (let i = 0; i < layers; i += 1) {
        const offset = (i - (layers - 1) * 0.5) * 11;
        drawWavyLine(g, fx.x, fx.y + offset, r * (1.25 + inv * 1.2), 18 + i * 2, dir, Math.max(1.2, (4 - i * 0.25) * p), parsed.color, alpha * (0.86 - i * 0.08), seed + i);
      }
      fillCircle(g, fx.x, fx.y, r * (0.12 + inv * 0.18), parsed.color, alpha * 0.32);
      return;
    }

    if (shape === "magicField" || shape === "aura") {
      drawTexture(index, shape === "magicField" ? "vfx.portalSwirl" : "vfx.softRing", fx.x, fx.y, r * (1.7 + inv * 0.8), r * (shape === "magicField" ? 1.0 : 1.45), alpha * 0.58 * power, rot + inv * 1.8, parsed.color);
      for (let ring = 0; ring < layers; ring += 1) {
        const rr = r * (0.55 + ring * 0.24 + inv * 0.52);
        const er = shape === "magicField" ? 0.46 + ring * 0.08 : 0.72;
        strokeEllipse(g, fx.x, fx.y, rr, rr * er, rot + inv * 2.2 + ring * 0.55, Math.max(1, 2.8 * p), parsed.color, alpha * (0.78 - ring * 0.1));
      }
      fillCircle(g, fx.x, fx.y, r * (0.15 + inv * 0.16), parsed.color, alpha * 0.28);
      return;
    }

    if (shape === "blastImpact") {
      drawTexture(index, "vfx.impactRing", fx.x, fx.y, r * (1.8 + inv * 2.1), r * (1.8 + inv * 2.1), alpha * 0.74 * power, rot, parsed.color);
      fillCircle(g, fx.x, fx.y, r * (0.34 + inv * 0.52), parsed.color, alpha * 0.22);
      for (let ring = 0; ring < layers; ring += 1) {
        strokeCircle(g, fx.x, fx.y, r * (0.45 + inv * (1.65 + ring * 0.28)), Math.max(1, (4.6 - ring * 0.35) * p), parsed.color, alpha * (0.92 - ring * 0.12));
      }
      for (let i = 0; i < 7; i += 1) {
        const a = seed + i * Math.PI * 2 / 7;
        strokeLine(g, fx.x + Math.cos(a) * r * 0.35, fx.y + Math.sin(a) * r * 0.35, fx.x + Math.cos(a) * r * (1.2 + inv), fx.y + Math.sin(a) * r * (1.2 + inv), Math.max(1, 2.4 * p), parsed.color, alpha * 0.62);
      }
      return;
    }

    if (shape === "fireImpact") {
      drawTexture(index, "vfx.flameCore", fx.x, fx.y, r * (2.0 + inv * 1.0), r * (1.0 + inv * 0.5), alpha * 0.62 * power, rot, parsed.color);
      for (let i = 0; i < 5; i += 1) {
        const a = seed + i * Math.PI * 2 / 5;
        fillEllipse(g, fx.x + Math.cos(a) * r * inv * 0.45, fx.y + Math.sin(a) * r * inv * 0.45, r * (0.36 + inv * 0.4), r * 0.17, a, parsed.color, alpha * 0.48);
      }
      strokeCircle(g, fx.x, fx.y, r * (0.38 + inv * 1.6), Math.max(1, 4 * p), parsed.color, alpha);
      return;
    }

    if (shape === "energyImpact" || shape === "magicImpact" || shape === "impact" || preset.indexOf("impact") >= 0 || preset.indexOf("ring") >= 0) {
      drawTexture(index, shape === "magicImpact" ? "vfx.portalSwirl" : (shape === "energyImpact" ? "vfx.softRing" : "vfx.impactRing"), fx.x, fx.y, r * (1.6 + inv * 1.8), r * (1.6 + inv * 1.8), alpha * 0.62 * power, rot + inv, parsed.color);
      const isMagic = shape === "magicImpact";
      for (let ring = 0; ring < layers; ring += 1) {
        const rr = r * (0.35 + inv * (1.55 + ring * 0.22));
        if (isMagic || shape === "energyImpact") strokeEllipse(g, fx.x, fx.y, rr, rr * (isMagic ? 0.46 : 0.72), rot + ring * 0.75 + inv * 2, Math.max(1, 4 * p), parsed.color, alpha * (0.9 - ring * 0.13));
        else strokeCircle(g, fx.x, fx.y, rr, Math.max(1, 4 * p), parsed.color, alpha * (0.92 - ring * 0.12));
      }
      fillCircle(g, fx.x, fx.y, r * (0.12 + inv * 0.22), parsed.color, alpha * 0.42 * power);
      return;
    }

    if (shape === "projectileTrail" || shape === "energyTrail" || shape === "fireTrail" || shape === "brakeTrail" || shape === "vortexTrail" || preset.indexOf("trail") >= 0) {
      const stretch = Math.max(1.2, Number(fx.stretch || 2.8));
      drawTexture(index, shape === "fireTrail" ? "vfx.flameCore" : (shape === "vortexTrail" ? "vfx.portalSwirl" : (shape === "energyTrail" ? "vfx.softRing" : "vfx.glowCore")), fx.x, fx.y, r * stretch * (1.8 + inv), r * (0.8 + inv * 0.45), alpha * 0.52 * power, rot, parsed.color);
      const w = r * (1.2 + inv * 1.4) * stretch;
      const h = Math.max(3, r * (0.22 + inv * 0.18));
      fillRect(g, fx.x - w * 0.5, fx.y - h * 0.5, w, h, parsed.color, alpha * 0.75, rot);
      if (shape === "vortexTrail") {
        strokeEllipse(g, fx.x, fx.y, r * (0.35 + inv * 0.7), r * 0.35, rot + inv * 3, Math.max(1, 2.5 * p), parsed.color, alpha * 0.75);
      } else if (shape === "energyTrail") {
        fillCircle(g, fx.x, fx.y, r * (0.18 + inv * 0.18), parsed.color, alpha * 0.5);
      }
      return;
    }

    if (preset.indexOf("splash") >= 0 || shape === "splash") {
      strokeCircle(g, fx.x, fx.y, r * (0.8 + inv * 1.1), Math.max(2, 5 * p), parsed.color, alpha);
      fillCircle(g, fx.x, fx.y, r * (0.3 + inv * 0.5), parsed.color, alpha * 0.35);
      return;
    }

    fillCircle(g, fx.x, fx.y, r * (0.45 + inv), parsed.color, alpha);
  }


  function textureFromAtlas(app, key) {
    const PIXI = global.PIXI;
    const frame = app?.spriteAtlases?.frames?.[key];
    const atlas = frame ? app.spriteAtlases.atlases?.[frame.group] : null;
    const source = atlas ? (atlas.canvas || atlas.image || atlas.bitmap || atlas.source) : null;
    if (!PIXI?.Texture || !source || !frame) return null;
    const cacheKey = `atlas:${frame.group}:${key}`;
    if (state.gameTextures[cacheKey]) return state.gameTextures[cacheKey];
    try {
      const base = PIXI.Texture.from(source);
      const rect = PIXI.Rectangle ? new PIXI.Rectangle(frame.x, frame.y, frame.w, frame.h) : { x: frame.x, y: frame.y, width: frame.w, height: frame.h };
      let texture = null;
      if (base?.source) texture = new PIXI.Texture({ source: base.source, frame: rect });
      else if (base?.baseTexture) texture = new PIXI.Texture(base.baseTexture, rect);
      state.gameTextures[cacheKey] = texture || base;
      return state.gameTextures[cacheKey];
    } catch (_) {
      return null;
    }
  }

  function textureFromAsset(app, key, img) {
    const PIXI = global.PIXI;
    if (!PIXI?.Texture) return null;
    const atlasTexture = key ? textureFromAtlas(app, key) : null;
    if (atlasTexture) return atlasTexture;
    const asset = img || app?.assets?.[key];
    const ready = asset && Number(asset.naturalWidth || asset.width || 0) > 0 && Number(asset.naturalHeight || asset.height || 0) > 0;
    if (!ready) return null;
    const cacheKey = `asset:${key || asset.currentSrc || asset.src || state.gameSprites.length}`;
    if (state.gameTextures[cacheKey]) return state.gameTextures[cacheKey];
    try {
      state.gameTextures[cacheKey] = PIXI.Texture.from(asset);
      return state.gameTextures[cacheKey];
    } catch (_) {
      return null;
    }
  }

  function getGameSprite() {
    const PIXI = global.PIXI;
    const index = state.gameSpriteCursor++;
    let sprite = state.gameSprites[index];
    if (!sprite && PIXI?.Sprite) {
      sprite = new PIXI.Sprite();
      sprite.anchor?.set?.(0.5);
      state.gameSprites[index] = sprite;
      state.gameplayContainer?.addChild?.(sprite);
    }
    if (sprite) sprite.visible = true;
    return sprite || null;
  }

  function getGameGraphic() {
    const PIXI = global.PIXI;
    const index = state.gameGraphicCursor++;
    let g = state.gameGraphics[index];
    if (!g && PIXI?.Graphics) {
      g = new PIXI.Graphics();
      state.gameGraphics[index] = g;
      state.gameplayContainer?.addChild?.(g);
    }
    if (g) {
      g.visible = true;
      clearGraphic(g);
      resetDisplayTransform(g);
    }
    return g || null;
  }

  function hideUnusedGameplay() {
    for (let i = state.gameSpriteCursor; i < state.gameSprites.length; i += 1) if (state.gameSprites[i]) state.gameSprites[i].visible = false;
    for (let i = state.gameGraphicCursor; i < state.gameGraphics.length; i += 1) if (state.gameGraphics[i]) state.gameGraphics[i].visible = false;
  }

  function clearGameplay() {
    state.gameSpriteCursor = 0;
    state.gameGraphicCursor = 0;
    state.gameplayActive = false;
    if (state.gameplayContainer) state.gameplayContainer.visible = false;
    hideUnusedGameplay();
    setPixiCanvasVisible(false);
  }

  function setPixiCanvasVisible(visible) {
    if (state.canvas?.style) state.canvas.style.visibility = visible ? "visible" : "hidden";
  }

  function compositeGameplayToWorld(renderer) {
    const ctx = renderer?.ctx;
    const canvas = state.canvas;
    if (!ctx || !canvas || !state.gameplayActive) return false;
    const frame = renderer.getLogicalCanvasSize
      ? renderer.getLogicalCanvasSize()
      : { width: renderer.canvas?.width || canvas.width, height: renderer.canvas?.height || canvas.height };
    const w = Math.max(1, Number(frame.width || renderer.layoutWidth || renderer.canvas?.clientWidth || canvas.width));
    const h = Math.max(1, Number(frame.height || renderer.layoutHeight || renderer.canvas?.clientHeight || canvas.height));
    try {
      ctx.drawImage(canvas, 0, 0, w, h);
      return true;
    } catch (_) {
      return false;
    }
  }

  function tintFromCss(color, fallback = 0x77eaff) {
    return parseColor(color, fallback).color;
  }

  function drawGameSprite(app, key, img, x, y, w, h, alpha = 1, rotation = 0, tint = null, flipX = false, flipY = false) {
    const texture = textureFromAsset(app, key, img);
    if (!texture) return false;
    const sprite = getGameSprite();
    if (!sprite) return false;
    sprite.texture = texture;
    sprite.x = Number(x || 0);
    sprite.y = Number(y || 0);
    sprite.rotation = Number(rotation || 0);
    sprite.alpha = Math.max(0, Math.min(1, Number(alpha ?? 1)));
    const tw = texture.width || texture.orig?.width || img?.naturalWidth || img?.width || Math.max(1, w);
    const th = texture.height || texture.orig?.height || img?.naturalHeight || img?.height || Math.max(1, h);
    sprite.scale?.set?.((flipX ? -1 : 1) * Math.max(0.001, w / Math.max(1, tw)), (flipY ? -1 : 1) * Math.max(0.001, h / Math.max(1, th)));
    sprite.tint = tint == null ? 0xffffff : tint;
    sprite.blendMode = "normal";
    return true;
  }

  const ENEMY_FACING_ANGLE = Object.freeze({ R: 0, U: Math.PI * 0.5, L: Math.PI, O: -Math.PI * 0.5 });

  function normalizeEnemyFacingCodes(value) {
    const raw = Array.isArray(value) ? value.join("") : String(value || "U");
    const cleaned = raw.toUpperCase().replace(/[^LROU]/g, "") || "U";
    return Array.from(new Set(cleaned.split("")));
  }

  function pickEnemyMotionFacing(enemy) {
    const vx = Number(enemy?.vx || 0);
    const vy = Number(enemy?.vy || 0);
    const ax = Math.abs(vx);
    const ay = Math.abs(vy);
    if (ax >= Math.max(4, ay * 0.72)) return vx < 0 ? "L" : "R";
    if (ay >= 4) return vy < 0 ? "O" : "U";
    if (enemy?.spawnSide === "left") return "R";
    if (enemy?.spawnSide === "right") return "L";
    return "U";
  }

  function enemyFacingTransform(enemy) {
    const target = pickEnemyMotionFacing(enemy);
    const codes = normalizeEnemyFacingCodes(enemy?.assetFacingCodes || enemy?.assetFacing || enemy?.assetFacingPrimary || "U");
    if (codes.includes(target)) return { rotation: Number(enemy?.rot || 0), flipX: false, flipY: false };
    const native = codes[0] || "U";
    if ((native === "L" && target === "R") || (native === "R" && target === "L")) return { rotation: Number(enemy?.rot || 0), flipX: true, flipY: false };
    if ((native === "O" && target === "U") || (native === "U" && target === "O")) return { rotation: Number(enemy?.rot || 0), flipX: false, flipY: true };
    const nativeAngle = ENEMY_FACING_ANGLE[native] ?? ENEMY_FACING_ANGLE.U;
    const targetAngle = ENEMY_FACING_ANGLE[target] ?? ENEMY_FACING_ANGLE.U;
    return { rotation: Number(enemy?.rot || 0) + targetAngle - nativeAngle, flipX: false, flipY: false };
  }

  function pickBossSprite(enemy) {
    const sprites = enemy?.bossSprites;
    const selectFrame = (arr, speed = 7) => Array.isArray(arr) && arr.length ? (arr[Math.floor((enemy.age || 0) * speed) % arr.length] || null) : null;
    if (!sprites) return enemy?.spriteKey || null;
    if (enemy.isDying) return selectFrame(sprites.dead, 5) || selectFrame(sprites.damage, 5) || selectFrame(sprites.idle, 4) || enemy?.spriteKey || null;
    if ((enemy.hurtTimer || 0) > 0) return selectFrame(sprites.damage, 9) || selectFrame(sprites.idle, 6) || enemy?.spriteKey || null;
    return selectFrame(sprites.idle, 6) || enemy?.spriteKey || null;
  }

  function pickEnemySprite(enemy) {
    if (enemy?.isBoss) return pickBossSprite(enemy);
    const frames = Array.isArray(enemy?.spriteFrames) ? enemy.spriteFrames.filter(Boolean) : [];
    if (!frames.length) return enemy?.spriteKey || null;
    const speed = enemy.behavior === "fastFly" ? 11 : enemy.behavior === "screenFly" ? 8 : 6;
    return frames[Math.floor((enemy.age || 0) * speed) % frames.length] || enemy?.spriteKey || null;
  }

  function renderDrops(app) {
    const dropTypes = global.Systems?.DROP_TYPES || {};
    const drops = app?.combat?.drops || [];
    for (let i = 0; i < drops.length; i += 1) {
      const drop = drops[i];
      if (!drop || drop.collected) continue;
      const cfgDrop = dropTypes[drop.type] || { color: "#00E5FF" };
      const visibility = global.BCBSDCArcadeEvents?.getDropVisibility?.(app, drop) ?? 1;
      if (visibility <= 0.02) continue;
      const gameplayScale = Number(app?.runtimeScale?.drops ?? app?.runtimeScale?.entities ?? 1) || 1;
      const size = (drop.size || cfgDrop.size || 28) * gameplayScale * 1.18;
      const img = app?.assets?.[drop.spriteKey];
      if (!drawGameSprite(app, drop.spriteKey, img, drop.x, drop.y, size, size, visibility, drop.rot || 0)) {
        const g = getGameGraphic();
        fillCircle(g, drop.x || 0, drop.y || 0, size * 0.55, tintFromCss(cfgDrop.color, 0x00e5ff), Math.max(0.08, Math.min(1, visibility)));
      }
    }
  }

  function renderEnemies(app) {
    const enemies = app?.combat?.enemies || [];
    for (let i = 0; i < enemies.length; i += 1) {
      const enemy = enemies[i];
      if (!enemy) continue;
      const r = (enemy.size || 16) * 2;
      const key = pickEnemySprite(enemy);
      const img = app?.assets?.[key] || app?.assets?.[enemy.spriteKey];
      const facing = enemyFacingTransform(enemy);
      if (!drawGameSprite(app, key, img, enemy.x || 0, enemy.y || 0, r, r, 1, facing.rotation, null, facing.flipX, facing.flipY)) {
        const g = getGameGraphic();
        fillCircle(g, enemy.x || 0, enemy.y || 0, r * 0.45, tintFromCss(enemy.color, 0xff4d4d), 1);
      }
      if (enemy?.isBoss) {
        const hpMax = Math.max(1, Number(enemy.hpMax || 1));
        const hpRatio = Math.max(0, Math.min(1, Number(enemy.hp || 0) / hpMax));
        const barW = Math.max(42, r * 0.75);
        const barH = Math.max(5, r * 0.08);
        const g = getGameGraphic();
        fillRect(g, (enemy.x || 0) - barW * 0.5, (enemy.y || 0) - r * 0.72, barW, barH, 0x080c14, 0.76, 0);
        fillRect(g, (enemy.x || 0) - barW * 0.5 + 1, (enemy.y || 0) - r * 0.72 + 1, Math.max(0, (barW - 2) * hpRatio), Math.max(1, barH - 2), 0xffb14d, 0.95, 0);
      }
    }
  }

  function pickProjectileKey(app, p, life) {
    const core = global.BCBGfxCore || {};
    const shape = String(p.shape || p.kind || "orb").toLowerCase();
    if (shape === "flame" || p.kind === "fire" || p.kind === "flamethrower") return core.pickFlameProjectileFrame?.(app, p, life > 0.22 ? "on" : "off") || "flame1";
    if (shape === "nanite") return core.pickNaniteProjectileFrame?.(p) || "bens1";
    return p.spriteKey || p.frameKey || null;
  }

  function drawPixiProjectileTrail(app, p, size, life) {
    const px = Number(p?.px ?? p?.x ?? 0);
    const py = Number(p?.py ?? p?.y ?? 0);
    const x = Number(p?.x || 0);
    const y = Number(p?.y || 0);
    const dx = x - px;
    const dy = y - py;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / len;
    const ny = dy / len;
    const width = Math.max(1.6, size * (Number(p?.trailWidth || 1.1)));
    const color = tintFromCss(p?.trailColor || p?.color || "#00E5FF", 0x00e5ff);
    const trail = String(p?.trail || "").toLowerCase();
    const age = Number(p?.age || 0);
    const alpha = Math.max(0.18, Math.min(0.92, life));

    if (trail === "beam") {
      const beamLen = Math.max(24, Number(p?.beamLength || 0) * (p?.beamBurst ? 0.48 : 0.22) || 24);
      const beamW = p?.beamWidth ? Math.max(width * 1.2, Number(p.beamWidth || width) * 0.52) : width * 1.55;
      const g = getGameGraphic();
      setBlend(g, "screen");
      strokeLine(g, px - nx * beamLen, py - ny * beamLen, x, y, beamW, color, alpha);
      if (p?.beamBurst) {
        const g2 = getGameGraphic();
        setBlend(g2, "screen");
        strokeLine(g2, px - nx * beamLen * 0.88, py - ny * beamLen * 0.88, x, y, Math.max(1.4, Number(p.beamWidth || width) * 0.26), 0xffffff, alpha * 0.72);
      }
      return;
    }

    if (trail === "smoke") {
      for (let i = 0; i < 3; i += 1) {
        const back = 10 + i * 9;
        const sx = x - nx * back + Math.sin(age * 12 + i) * 2;
        const sy = y - ny * back;
        fillCircle(getGameGraphic(), sx, sy, size * (1.1 + i * 0.22), i % 2 ? 0xff7a4f : 0xd2dce6, alpha * 0.20 * 0.58);
      }
      return;
    }

    if (trail === "spark" || trail === "swarm") {
      const g = getGameGraphic();
      setBlend(g, "screen");
      strokeLine(g, px, py, x, y, width, color, alpha);
      for (let i = 0; i < 4; i += 1) {
        const back = 7 + i * 5;
        const side = ((i % 2) ? 1 : -1) * (2 + i);
        fillCircle(getGameGraphic(), x - nx * back - ny * side, y - ny * back + nx * side, Math.max(1, size * 0.32), color, alpha * 0.95);
      }
      return;
    }

    if (trail === "flame") {
      if (p?.kind === "flamethrower") {
        const dir = Math.atan2(ny, nx) - Math.PI * 0.5;
        for (let i = 0; i < 4; i += 1) {
          const t = i / 3;
          const back = 2 + t * size * 3.4;
          const wobble = Math.sin(age * 17 + i * 1.31) * size * 0.35;
          fillRotatedEllipse(x - nx * back - ny * wobble, y - ny * back + nx * wobble, -size * 0.16, size * 0.04, size * (1.85 - i * 0.18), size * (0.70 - i * 0.07), dir, 0, 0xff7a24, Math.max(0.05, life * (0.26 - i * 0.035)), "screen");
          fillRotatedEllipse(x - nx * back - ny * wobble, y - ny * back + nx * wobble, 0, -size * 0.18, size * (1.20 - i * 0.12), size * (0.44 - i * 0.04), dir, 0, 0xfff5b2, Math.max(0.04, life * (0.17 - i * 0.025)), "screen");
        }
      } else {
        const core = global.BCBGfxCore || {};
        const trailFrame = core.pickFlameProjectileFrame?.(app, p, "on") || "flame1";
        const trailSprite = app?.assets?.[trailFrame] || null;
        const textureReady = trailSprite && Number(trailSprite.naturalWidth || trailSprite.width || 0) > 0;
        for (let i = 0; i < 3; i += 1) {
          const t = i / 2;
          const back = 4 + t * size * 3.8;
          const wobble = Math.sin(age * 15 + i * 1.1) * size * 0.10;
          const a = Math.max(0.08, life * (0.38 - i * 0.08));
          const scale = 0.88 - i * 0.16;
          if (textureReady) {
            const w = Math.max(1, Number(trailSprite.naturalWidth || trailSprite.width || 1) * scale);
            const h = Math.max(1, Number(trailSprite.naturalHeight || trailSprite.height || 1) * scale);
            drawGameSprite(app, trailFrame, trailSprite, x - nx * back - ny * wobble, y - ny * back + nx * wobble - h * 0.24, w, h, a, 0, null);
          } else {
            fillEllipse(getGameGraphic(), x - nx * back - ny * wobble, y - ny * back + nx * wobble, size * (1.6 - i * 0.22), size * (0.72 - i * 0.10), Math.atan2(ny, nx), 0xff7a24, a);
          }
        }
      }
      return;
    }

    if (trail === "vortex" || trail === "wave" || trail === "reality") {
      const g = getGameGraphic();
      setBlend(g, "screen");
      g.lineStyle?.(width, color, alpha);
      g.moveTo?.(px, py);
      const bend = Math.sin(age * 14) * 14;
      if (typeof g.quadraticCurveTo === "function") g.quadraticCurveTo((px + x) * 0.5 - ny * bend, (py + y) * 0.5 + nx * bend, x, y);
      else g.lineTo?.(x, y);
      if (typeof g.stroke === "function" && !g.lineStyle) g.stroke({ width, color, alpha });
      strokeCircle(getGameGraphic(), x, y, size * (2.2 + Math.sin(age * 10) * 0.35), Math.max(1, width * 0.75), color, alpha * 0.46);
      return;
    }

    const g = getGameGraphic();
    setBlend(g, "screen");
    strokeLine(g, px, py, x, y, width, color, alpha);
  }

  function drawPixiProjectileCore(app, p, size, life) {
    const shape = String(p?.shape || p?.kind || "round");
    const x = Number(p?.x || 0);
    const y = Number(p?.y || 0);
    const rot = Math.atan2(Number(p?.vy || -1), Number(p?.vx || 0)) + Math.PI * 0.5;
    const color = tintFromCss(p?.color || "#00E5FF", 0x00e5ff);
    const alpha = Math.max(0.42, Math.min(1, life * 1.45));

    if (shape === "beamBurst") {
      const beamLen = Math.max(26, Number(p?.beamLength || 0) || ((app?.net?.w || 112) * 2));
      const beamW = Math.max(4, Number(p?.beamWidth || 0) || ((app?.net?.w || 112) * 0.09));
      const outerW = Math.max(4, beamW);
      const outerL = Math.max(26, beamLen);
      roundedRotatedRect(x, y, -outerW * 0.5, -outerL * 0.74, outerW, outerL, outerW * 0.48, rot, color, alpha, null, 0, 0, "screen");
      roundedRotatedRect(x, y, -outerW * 0.17, -outerL * 0.70, outerW * 0.34, outerL * 0.90, outerW * 0.16, rot, 0xffffff, alpha * 0.88, null, 0, 0, "screen");
      return;
    }

    if (shape === "needle" || shape === "beam") {
      roundedRotatedRect(x, y, -size * 0.42, -size * 2.8, size * 0.84, size * 5.6, size * 0.42, rot, color, alpha, null, 0, 0, "screen");
      return;
    }

    if (shape === "rocket" || shape === "missile") {
      fillRotatedPolygon(x, y, [[0, -size * 2.3], [size * 1.05, size * 0.55], [size * 0.46, size * 1.55], [0, size * 1.05], [-size * 0.46, size * 1.55], [-size * 1.05, size * 0.55]], rot, color, alpha, "screen");
      return;
    }

    if (shape === "grenade") {
      fillRotatedCircle(x, y, 0, 0, size * 1.18, rot, color, alpha, "screen");
      strokeRotatedEllipse(x, y, 0, 0, size * 1.18, size * 1.18, rot, 0, 1, 0x3a2d00, alpha * 0.55, "normal");
      return;
    }

    if (shape === "flame") {
      if (p?.kind === "flamethrower") {
        fillRotatedPolygon(x, y, [[0, -size * 3.2], [size * 1.35, -size * 0.85], [size * 0.68, size * 1.7], [0, size * 1.05], [-size * 0.68, size * 1.7], [-size * 1.35, -size * 0.85]], rot, 0xff7a24, alpha * 0.72, "screen");
        fillRotatedPolygon(x, y, [[0, -size * 2.1], [size * 0.62, -size * 0.25], [0, size * 0.62], [-size * 0.62, -size * 0.25]], rot, 0xfff5b2, alpha * 0.58, "screen");
      } else {
        const key = pickProjectileKey(app, p, life);
        const sprite = key ? app?.assets?.[key] : null;
        if (sprite && Number(sprite.naturalWidth || sprite.width || 0) > 0) {
          const w = Number(sprite.naturalWidth || sprite.width || 1);
          const h = Number(sprite.naturalHeight || sprite.height || 1);
          drawGameSprite(app, key, sprite, x, y - h * 0.08, w, h, Math.max(0.36, Math.min(1, life * 1.2)), rot, null);
        } else {
          fillRotatedEllipse(x, y, 0, -size * 0.2, size * 1.7, size * 0.82, rot, 0, 0xff7a24, alpha * 0.74, "screen");
          fillRotatedEllipse(x, y, 0, -size * 0.45, size * 0.86, size * 0.42, rot, 0, 0xfff5b2, alpha * 0.54, "screen");
        }
      }
      return;
    }

    if (shape === "vortex" || shape === "singularity" || shape === "graviton") {
      strokeRotatedEllipse(x, y, 0, 0, size * 1.55, size * 1.55, rot, 0, Math.max(1.3, size * 0.34), color, alpha, "screen");
      fillRotatedCircle(x, y, 0, 0, size * 0.58, rot, color, alpha, "screen");
      return;
    }

    if (shape === "nanite") {
      const key = pickProjectileKey(app, p, life);
      const sprite = key ? app?.assets?.[key] : null;
      if (sprite && Number(sprite.naturalWidth || sprite.width || 0) > 0) {
        const drawW = Math.max(8, size * 4.2);
        const drawH = Math.max(8, size * 4.2);
        drawGameSprite(app, key, sprite, x, y, drawW, drawH, alpha, rot, null);
      } else {
        for (let i = 0; i < 3; i += 1) {
          const a = i * Math.PI * 2 / 3 + Number(p?.age || 0) * 9;
          fillRotatedCircle(x, y, Math.cos(a) * size * 0.72, Math.sin(a) * size * 0.72, Math.max(1, size * 0.42), rot, color, alpha, "screen");
        }
      }
      return;
    }

    if (shape === "fracture") {
      strokeRotatedRect(x, y, -size * 1.1, -size * 1.1, size * 2.2, size * 2.2, rot, Math.max(1.4, size * 0.26), color, alpha, "screen");
      strokeRotatedRect(x, y, -size * 0.82, -size * 0.82, size * 1.64, size * 1.64, rot + Math.PI * 0.25, Math.max(1.4, size * 0.26), color, alpha, "screen");
      return;
    }

    fillRotatedCircle(x, y, 0, 0, size, rot, color, alpha, "screen");
  }

  function renderProjectiles(app) {
    const list = app?.combat?.projectiles || [];
    const perf = global.BCBSDCPerformanceMode?.runtime?.(app) || null;
    const liteRender = !!perf?.enabled;
    const maxDraw = Math.max(24, Number(perf?.projectileRenderCap || 220));
    const start = Math.max(0, list.length - maxDraw);
    for (let i = start; i < list.length; i += 1) {
      const p = list[i];
      if (!p) continue;
      const size = Math.max(1, Number(p.size || 2));
      const life = Math.max(0.12, Math.min(1, (p.life ?? 1) / Math.max(0.001, p.maxLife || 1)));
      if (!liteRender || p.kind === "fire" || p.kind === "flamethrower" || ((i - start) & 1) === 0) {
        drawPixiProjectileTrail(app, p, size, life);
      }
      drawPixiProjectileCore(app, p, size, life);
    }
  }

  function renderParticles(app) {
    const particles = app?.fx?.particles || [];
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p) continue;
      const g = getGameGraphic();
      fillCircle(g, p.x || 0, p.y || 0, p.size || 2, tintFromCss(p.color, 0xa3f7ff), Math.max(0, p.life ?? 0));
    }
  }

  function getPlayerPodVisualOffsetY() {
    return Number(global.BCBGfxCore?.getPlayerPodVisualOffsetY?.() ?? -10);
  }

  function getBestPodSprite(app, weaponLevel) {
    return global.BCBGfxCore?.getBestPodSprite?.(app, weaponLevel) || app?.assets?.[`pod${weaponLevel}`] || app?.assets?.pod0 || null;
  }

  function renderShield(app) {
    const combat = app?.combat || {};
    const now = (typeof global.performance !== "undefined" && global.performance.now) ? global.performance.now() : Date.now();
    const shieldHitFxActive = Array.isArray(combat.shieldHitFx) && combat.shieldHitFx.length > 0;
    const shieldBreakActive = Number(combat.shieldBreakFxUntil || 0) > now;
    if ((combat.shield || 0) <= 0 && !shieldHitFxActive && !shieldBreakActive) return;

    const net = app?.net || {};
    const gameplayScale = Number(app?.runtimeScale?.playerPod ?? app?.runtimeScale?.entities ?? 1) || 1;
    const podScale = (Number(global.CONFIG?.SCALE?.PLAYER) || 1) * gameplayScale;
    const shieldPower = Math.max(1, Number(combat.shieldPower || 1));
    const shieldScale = (1 + (shieldPower - 1) * 0.09) * podScale;
    const center = rotatedOffset(Number(net.x || 0), Number(net.y || 0), 0, getPlayerPodFxOffsetY(), Number(net.angle || 0), podScale);
    const rx = 84 * shieldScale;
    const ry = 60 * shieldScale;
    const shieldActive = Number(combat.shield || 0) > 0;
    const breakUntil = Number(combat.shieldBreakFxUntil || 0);
    const breakLife = breakUntil > now ? Math.max(0, Math.min(1, (breakUntil - now) / 820)) : 0;
    const activeAlphaMul = shieldActive ? 1 : Math.max(0.16, breakLife * 0.70);
    const rot = Number(net.angle || 0);
    const shimmer = 0.5 + 0.5 * Math.sin(now * 0.0027);
    const rimPulse = 0.5 + 0.5 * Math.sin(now * 0.0043);
    const energyPulse = 0.5 + 0.5 * Math.sin(now * 0.0062);
    const refractBoost = 1 + (shieldPower - 1) * 0.08;

    // 1.9.8.17: bring the Pixi shield closer to the former Canvas2D soap-bubble look.
    // The bubble is built as a thin translucent film with layered edge refraction,
    // subtle lower shadowing, and chromatic rim highlights instead of a flat blue oval.
    fillRotatedEllipse(center.x, center.y, 0, 0, rx * 1.42, ry * 1.46, rot, 0, 0x77eaff, (0.050 + (shieldPower - 1) * 0.010) * activeAlphaMul, "screen");
    fillRotatedEllipse(center.x, center.y, 0, 0, rx * 1.17, ry * 1.20, rot, 0, 0x63d9ff, (0.080 + (shieldPower - 1) * 0.012) * activeAlphaMul, "screen");
    fillRotatedEllipse(center.x, center.y, 0, 0, rx * 0.98, ry * 0.96, rot, 0, 0xffffff, (0.030 + shimmer * 0.020 + (shieldPower - 1) * 0.008) * activeAlphaMul, "screen");
    fillRotatedEllipse(center.x, center.y, -rx * 0.08, -ry * 0.10, rx * 0.78, ry * 0.76, rot, 0, 0x91f0ff, 0.038 * activeAlphaMul, "normal");

    // Lower body tint / shadow like the Canvas bubble.
    fillRotatedEllipse(center.x, center.y, 0, ry * 0.22, rx * 0.90, ry * 0.70, rot, 0, 0x2869b4, 0.11 * activeAlphaMul, "normal");
    fillRotatedEllipse(center.x, center.y, 0, ry * 0.30, rx * 0.72, ry * 0.46, rot, 0, 0x1f4f8f, 0.06 * activeAlphaMul, "normal");

    // Main refractive rims.
    strokeRotatedEllipse(center.x, center.y, 0, 0, rx * 1.03, ry * 1.04, rot, 0, Math.max(2.3, 3.1 * shieldScale), 0xb8fbff, (0.34 + rimPulse * 0.08 + (shieldPower - 1) * 0.028) * activeAlphaMul, "screen");
    strokeRotatedEllipse(center.x, center.y, 0, 0, rx * 0.96, ry * 0.96, rot, 0, Math.max(1.0, 1.4 * shieldScale), 0xffffff, (0.12 + shimmer * 0.05) * activeAlphaMul, "screen");

    // Chromatic rim refraction on opposing edges for soap-bubble feel.
    strokeRotatedEllipse(center.x, center.y, -rx * 0.030 * refractBoost, -ry * 0.010, rx * 1.01, ry * 1.02, rot, 0.015, Math.max(1.4, 1.8 * shieldScale), 0xff6fd6, (0.20 + rimPulse * 0.06) * activeAlphaMul, "screen");
    strokeRotatedEllipse(center.x, center.y, rx * 0.026 * refractBoost, ry * 0.012, rx * 0.995, ry * 1.00, rot, -0.010, Math.max(1.2, 1.6 * shieldScale), 0x74f8ff, (0.24 + shimmer * 0.08) * activeAlphaMul, "screen");
    strokeRotatedEllipse(center.x, center.y, rx * 0.015 * refractBoost, -ry * 0.005, rx * 0.98, ry * 0.985, rot, 0.010, Math.max(1.0, 1.4 * shieldScale), 0xe8ff88, (0.10 + rimPulse * 0.05) * activeAlphaMul, "screen");

    // Specular highlights.
    fillRotatedEllipse(center.x, center.y, -rx * 0.24, -ry * 0.24, rx * 0.22, ry * 0.082, rot, -0.28, 0xffffff, 0.44 * activeAlphaMul, "screen");
    fillRotatedEllipse(center.x, center.y, -rx * 0.15, -ry * 0.13, rx * 0.10, ry * 0.046, rot, -0.26, 0xffffff, 0.26 * activeAlphaMul, "screen");
    fillRotatedEllipse(center.x, center.y, rx * 0.27, ry * 0.20, rx * 0.16, ry * 0.06, rot, 0.55, 0xb6f5ff, 0.10 * activeAlphaMul, "screen");

    // Internal refraction bands to avoid a flat center.
    strokeRotatedEllipse(center.x, center.y, -rx * 0.10, -ry * 0.02, rx * 0.52, ry * 0.42, rot, -0.12, Math.max(0.9, 1.2 * shieldScale), 0xa8f7ff, 0.09 * activeAlphaMul, "screen");
    strokeRotatedEllipse(center.x, center.y, rx * 0.16, ry * 0.10, rx * 0.34, ry * 0.24, rot, 0.42, Math.max(0.8, 1.0 * shieldScale), 0xffb2ec, 0.08 * activeAlphaMul, "screen");

    // 1.9.8.19: push the shield further toward an energy bubble.
    // Animated interior bands add a contained plasma feel without losing the soap-film rim.
    strokeRotatedEllipse(center.x, center.y, 0, -ry * 0.04, rx * 0.70, ry * 0.30, rot, now * 0.0014, Math.max(1.0, 1.35 * shieldScale), 0x67e8ff, (0.10 + energyPulse * 0.07) * activeAlphaMul, "screen");
    strokeRotatedEllipse(center.x, center.y, rx * 0.07, ry * 0.08, rx * 0.48, ry * 0.18, rot, -0.75 + now * 0.0010, Math.max(0.9, 1.15 * shieldScale), 0xb6f7ff, (0.08 + shimmer * 0.05) * activeAlphaMul, "screen");
    strokeRotatedEllipse(center.x, center.y, -rx * 0.13, ry * 0.14, rx * 0.42, ry * 0.16, rot, 0.58 - now * 0.0012, Math.max(0.8, 1.0 * shieldScale), 0x9d8cff, (0.06 + rimPulse * 0.05) * activeAlphaMul, "screen");
    fillRotatedEllipse(center.x, center.y, 0, 0, rx * 0.18, ry * 0.14, rot, 0, 0x8cf6ff, (0.035 + energyPulse * 0.020) * activeAlphaMul, "screen");

    const hitFx = Array.isArray(combat.shieldHitFx) ? combat.shieldHitFx : [];
    const nextFx = [];
    for (const fx of hitFx) {
      const age = now - Number(fx.createdAt || 0);
      const ttl = Math.max(1, Number(fx.ttl || 520));
      if (age >= ttl) continue;
      nextFx.push(fx);
      const life = 1 - age / ttl;
      const pulse = 0.55 + 0.45 * Math.sin(age * 0.035 * Number(fx.pulse || 1));
      const angle = Number(fx.angle || 0);
      const px = Math.cos(angle) * rx * 0.92;
      const py = Math.sin(angle) * ry * 0.92;
      const spotR = 12 + 13 * life * Number(fx.size || 1);
      fillRotatedCircle(center.x, center.y, px, py, spotR * 1.60, rot, 0xff414b, (0.30 + pulse * 0.18) * life, "screen");
      fillRotatedCircle(center.x, center.y, px, py, spotR * 1.00, rot, 0xffb3bc, 0.18 * life, "screen");
      fillRotatedCircle(center.x, center.y, px, py, spotR * 0.64, rot, 0xffffff, 0.18 * life, "screen");
    }
    combat.shieldHitFx = nextFx;

    const persistentCracks = Math.max(0, Math.min(5, Math.floor(Number(combat.shieldCracks || 0))));
    const fxCrackCount = nextFx.length ? Math.min(3, nextFx.length) : 0;
    const crackCount = Math.max(persistentCracks, fxCrackCount, breakLife > 0 ? 1 : 0);
    if (crackCount > 0) {
      const lastAngle = Number.isFinite(Number(combat.lastShieldCrackAngle)) ? Number(combat.lastShieldCrackAngle) : -Math.PI * 0.35;
      for (let i = 0; i < crackCount; i += 1) {
        const fx = nextFx[i % Math.max(1, nextFx.length)] || null;
        const seedAngle = fx ? Number(fx.angle || 0) : (lastAngle + (i - (crackCount - 1) / 2) * 0.58);
        const angle = seedAngle + Math.sin((i + 1) * 17.17) * 0.10;
        const px = Math.cos(angle) * rx * (0.74 + i * 0.035);
        const py = Math.sin(angle) * ry * (0.74 + i * 0.030);
        const tangent = angle + Math.PI * 0.5;
        const branch = 12 + i * 3;
        const main = 22 + i * 4;
        const alpha = Math.max(0.22, Math.min(0.98, 0.44 + persistentCracks * 0.14 + breakLife * 0.42));
        const glowAlpha = Math.min(0.86, alpha * (0.74 + energyPulse * 0.22));

        // Crack halo so fractures stay visible through the bubble film.
        strokeRotatedLine(center.x, center.y,
          px - Math.cos(angle) * main * 0.34, py - Math.sin(angle) * main * 0.24,
          px + Math.cos(angle) * main * 0.58, py + Math.sin(angle) * main * 0.40,
          rot, Math.max(2.2, 3.5 - i * 0.10), 0x7cefff, glowAlpha, "screen");
        strokeRotatedLine(center.x, center.y,
          px - Math.cos(angle) * main * 0.30, py - Math.sin(angle) * main * 0.20,
          px + Math.cos(angle) * main * 0.52, py + Math.sin(angle) * main * 0.34,
          rot, Math.max(1.4, 2.3 - i * 0.12), 0xffffff, alpha, "screen");
        strokeRotatedLine(center.x, center.y,
          px, py,
          px + Math.cos(tangent) * branch, py + Math.sin(tangent) * branch * 0.55,
          rot, Math.max(1.0, 1.8 - i * 0.10), 0xff7fcb, alpha * 0.76, "screen");
        strokeRotatedLine(center.x, center.y,
          px + Math.cos(angle) * main * 0.20, py + Math.sin(angle) * main * 0.14,
          px - Math.cos(tangent) * branch * 0.72, py - Math.sin(tangent) * branch * 0.42,
          rot, Math.max(1.0, 1.8 - i * 0.10), 0xff7fcb, alpha * 0.76, "screen");
        fillRotatedCircle(center.x, center.y, px, py, Math.max(1.6, 2.8 - i * 0.16), rot, 0xffffff, Math.min(0.82, alpha * 0.9), "screen");
      }
    }
  }

  function getPlayerPodFxOffsetY() {
    return Number(global.BCBGfxCore?.getPlayerPodFxOffsetY?.() ?? -12);
  }

  function renderPlayerPod(app) {
    const net = app?.net || {};
    const gameplayScale = Number(app?.runtimeScale?.playerPod ?? app?.runtimeScale?.entities ?? 1) || 1;
    const podScale = (Number(global.CONFIG?.SCALE?.PLAYER) || 1) * gameplayScale;
    const weaponLevel = Math.max(0, Math.min(15, Math.round(Number(app?.combat?.weaponLevel || 0))));
    const podSprite = getBestPodSprite(app, weaponLevel);
    const offset = getPlayerPodVisualOffsetY();
    const center = rotatedOffset(net.x, net.y, 0, offset, Number(net.angle || 0), podScale);

    if (podSprite && Number(podSprite.naturalWidth || podSprite.width || 0) > 0) {
      const nativeW = Math.max(1, Number(podSprite.naturalWidth || podSprite.width || 128));
      const nativeH = Math.max(1, Number(podSprite.naturalHeight || podSprite.height || 64));
      const fitW = 213;
      const fitH = 114;
      const aspect = nativeW / nativeH;
      let drawW = fitW;
      let drawH = drawW / aspect;
      if (drawH > fitH) {
        drawH = fitH;
        drawW = drawH * aspect;
      }
      const key = podSprite.__bcbsdcAtlasKey || `pod${weaponLevel}`;
      if (drawGameSprite(app, key, podSprite, center.x, center.y, drawW * podScale, drawH * podScale, 1, Number(net.angle || 0))) return;
    }

    // Vector fallback inside the Pixi world layer. This keeps collision and visual
    // coordinates identical even when pod sprites are not loaded yet.
    const g = getGameGraphic();
    setRotationAround(g, center.x, center.y, Number(net.angle || 0));
    g.blendMode = global.PIXI?.BLEND_MODES ? (global.PIXI.BLEND_MODES.ADD || "add") : "add";
    roundedRect(g, center.x - 56 * podScale, center.y - 12 * podScale, 112 * podScale, 24 * podScale, 12 * podScale, null, 1, 0x63ff7f, Math.max(2, 4 * podScale), 0.95);
    const meshSwing = Math.sin(Number(app?.state?.time || 0) * 0.018) * 0.7 + Number(app?.state?.meshLag || 0) * 5.8;
    for (let x = -48; x < 56; x += 11) {
      strokeLine(g, center.x + x * podScale, center.y - 9 * podScale, center.x + (x + meshSwing) * podScale, center.y + 9 * podScale, Math.max(1, 1.3 * podScale), 0x63ff7f, 0.58);
    }
    for (let y = -9; y < 12; y += 6) {
      strokeLine(g, center.x - 51 * podScale, center.y + y * podScale, center.x + 51 * podScale, center.y + y * podScale, Math.max(1, 1.2 * podScale), 0x63ff7f, 0.48);
    }
  }

  function renderWeapons(app) {
    if ((app?.combat?.weaponLevel || 0) < 1) return;
    const weaponLevels = global.Systems?.WEAPON_LEVELS || {};
    const level = Math.max(1, Math.min(15, Math.round(app.combat.weaponLevel || 1)));
    const sysCfg = weaponLevels[level] || weaponLevels[1] || { hardpoints: [0], name: "GUN BULLETS", kind: "bullet" };
    const visualCfg = global.CONFIG?.gameplay?.weapons?.levels?.[`L${level}`] || global.CONFIG?.gameplay?.weapons?.levels?.L1 || {};
    const hardpoints = Array.isArray(sysCfg.hardpoints) && sysCfg.hardpoints.length ? sysCfg.hardpoints : [0];
    const color = tintFromCss(visualCfg.color || "#00E5FF", 0x00e5ff);
    const kind = visualCfg.kind || sysCfg.kind || "bullet";
    const t = Number(app?.state?.time || (global.performance?.now?.() || 0) * 0.001);
    const net = app?.net || {};
    const cx = Number(net.x || 0);
    const cy = Number(net.y || 0) + getPlayerPodVisualOffsetY() - 14;
    const ringR = Number(net.w || 150) * (0.24 + level * 0.018);
    const pulse = 1 + Math.sin(t * 6) * 0.04;

    let g = getGameGraphic();
    g.blendMode = global.PIXI?.BLEND_MODES ? (global.PIXI.BLEND_MODES.ADD || "add") : "add";
    strokeEllipse(g, cx, cy, ringR * pulse, ringR * 0.42 * pulse, 0, 1.2 + level * 0.05, color, 0.42);

    for (let i = 0; i < hardpoints.length; i += 1) {
      const off = Number(hardpoints[i] || 0);
      const scale = 0.75 + Math.min(0.35, level * 0.025);
      const mx = cx + off;
      const my = cy - 3;
      g = getGameGraphic();
      setRotationAround(g, mx, my, -Math.PI * 0.5);
      roundedRect(g, mx - 12 * scale, my - 8 * scale, 24 * scale, 16 * scale, 6 * scale, 0x27323d, 0.94, color, Math.max(1, 1.3 * scale), 0.9);
      const len = (kind === "laser" ? 22 : 17) * scale;
      if (kind === "cluster" || kind === "machine") {
        const count = kind === "cluster" ? 3 : 4;
        for (let c = 0; c < count; c += 1) {
          const yy = my + (-4 + c * (kind === "cluster" ? 4 : 2.8)) * scale;
          strokeLine(g, mx + 2 * scale, yy, mx + len, yy, Math.max(1, 1.2 * scale), color, 0.95);
        }
      } else if (kind === "tesla") {
        const pts = [[2,0],[6,-3],[10,3],[14,-2],[18,0]].map(([x,y]) => [mx + x*scale, my + y*scale]);
        strokePolyline(g, pts, Math.max(1, 1.2 * scale), color, 0.95);
      } else {
        strokeLine(g, mx + 2 * scale, my, mx + len, my, Math.max(1, 1.2 * scale), color, 0.95);
      }
      roundedRect(g, mx + 14 * scale, my - 2.2 * scale, 5 * scale, 4.4 * scale, 2 * scale, color, 0.92, null, 0, 0);
    }

    if (level >= 11) {
      g = getGameGraphic();
      g.blendMode = global.PIXI?.BLEND_MODES ? (global.PIXI.BLEND_MODES.ADD || "add") : "add";
      strokeCircle(g, cx, cy, ringR * 0.78 + Math.sin(t * 5) * 3, 2, color, 0.22);
    }
    if (level >= 14) {
      g = getGameGraphic();
      strokeEllipse(g, cx, cy, ringR * 1.18, ringR * 0.52, 0, 1.6, 0x5ee9ff, 0.35);
    }
    if (level >= 15) {
      g = getGameGraphic();
      strokeCircle(g, cx, cy, ringR * 1.36, 2.4, 0xffd6ff, 0.35);
    }
  }

  function renderDrones(app) {
    const spriteMap = {
      atk: { idle: "atkDroneIdle", attack: "atkDroneAttack", explosion: "atkDroneEx" },
      def: { idle: "defDroneIdle", attack: "defDroneAttack", explosion: "defDroneEx" },
      magnet: { idle: "magnetDroneIdle", attack: "magnetDroneAttack", explosion: "defDroneEx" },
      antiPest: { idle: "antiPestDroneIdle", attack: "antiPestDroneAttack", explosion: "atkDroneEx" }
    };
    const drones = app?.combat?.drones || [];
    for (let i = 0; i < drones.length; i += 1) {
      const d = drones[i];
      if (!d) continue;
      const spriteInfo = spriteMap[d.kind] || spriteMap.atk;
      let spriteKey = spriteInfo.idle;
      if ((d.attackFlash || 0) > 0 || (d.magnetPulse || 0) > 0) spriteKey = spriteInfo.attack;
      if ((d.explodeTimer || 0) > 0) {
        const frame = Math.max(1, Math.min(6, Math.floor((1 - d.explodeTimer) * 6) + 1));
        spriteKey = `${spriteInfo.explosion}${frame}`;
      }
      const fallbackSprite = app?.assets?.atkDroneIdle || app?.assets?.defDroneIdle || null;
      const sprite = app?.assets?.[spriteKey] || fallbackSprite;
      const size = (d.attackFlash || d.magnetPulse || 0) > 0 ? 38 : 32;
      const rot = Math.sin(Number(app?.state?.time || 0) * 0.003 + Number(d.x || 0) * 0.01) * 0.14;
      const x = Number(d.x || 0);
      const y = Number(d.y || 0);
      if (!drawGameSprite(app, spriteKey, sprite, x, y, size, size, 1, rot)) {
        const gBody = getGameGraphic();
        roundedRect(gBody, x - 12, y - 8, 24, 16, 6, 0x24303b, 0.95, 0x8ea2b4, 1.1, 0.7);
        roundedRect(gBody, x - 5, y - 12, 10, 24, 5, 0x748896, 0.82, null, 0, 0);
      }

      let g = getGameGraphic();
      g.blendMode = global.PIXI?.BLEND_MODES ? (global.PIXI.BLEND_MODES.ADD || "add") : "add";
      const accent = tintFromCss(d.accent || "#4fb6ff", 0x4fb6ff);
      fillCircle(g, x, y - 4, 2.2, accent, 0.95);
      if (d.kind === "atk") strokeLine(g, x, y - 8, x, y - 19, 1.2, 0x6fc6ff, 0.9);
      if (d.kind === "def") strokeCircle(g, x, y, 10, 1.2, 0x7affae, 0.9);
      if (d.kind === "magnet") {
        strokeCircle(g, x, y, 12 + Number(d.magnetPulse || 0) * 5, 1.3, 0x00e5ff, 0.88);
        strokeLine(g, x - 6, y + 7, x - 6, y - 7, 1.1, 0x00e5ff, 0.88);
        strokeLine(g, x + 6, y + 7, x + 6, y - 7, 1.1, 0x00e5ff, 0.88);
      }
      if (d.kind === "antiPest") {
        strokeCircle(g, x, y, 11, 1.3, 0xffb84f, 0.88);
        strokeLine(g, x - 15, y, x - 7, y, 1.1, 0xffb84f, 0.88);
        strokeLine(g, x + 7, y, x + 15, y, 1.1, 0xffb84f, 0.88);
        strokeLine(g, x, y - 15, x, y - 7, 1.1, 0xffb84f, 0.88);
        strokeLine(g, x, y + 7, x, y + 15, 1.1, 0xffb84f, 0.88);
      }

      const batteryRatio = d.batteryMax ? Math.max(0, Math.min(1, Number(d.battery || 0) / d.batteryMax)) : 1;
      const heatRatio = d.heatMax ? Math.max(0, Math.min(1, Number(d.heat || 0) / d.heatMax)) : 0;
      const hpRatio = d.hpMax ? Math.max(0, Math.min(1, Number(d.hp || 0) / d.hpMax)) : 1;
      if (d.overheated || batteryRatio < 0.98 || heatRatio > 0.02 || hpRatio < 1) {
        g = getGameGraphic();
        roundedRect(g, x - 15, y + 16, 30, 9, 4, 0x030a12, 0.74, null, 0, 0);
        fillRect(g, x - 13, y + 18, 26 * batteryRatio, 2, d.overheated ? 0xff7a3d : 0x4fb6ff, 0.95, 0);
        fillRect(g, x - 13, y + 21, 26 * heatRatio, 2, 0xff5f9a, 0.95, 0);
        fillRect(g, x - 13, y + 24, 26 * hpRatio, 2, 0x62ff78, 0.95, 0);
      }
    }
  }

  function renderPlayerWorldLayer(app) {
    renderShield(app);
    renderPlayerPod(app);
    renderWeapons(app);
    renderDrones(app);
  }

  function renderGameplay(app, renderer) {
    if (!app || !renderer) return false;
    if (app.scene !== global.Scenes?.GAME || app.gameplayStarted !== true) clearGameplay();
    const options = cfg(app);
    const profile = app?.renderProfile || {};
    const b = app?.vfxBudget || {};
    if (!options.enabled || options.gameplaySprites === false || global.BCBSDC_DISABLE_PIXI === true || b.pixiVfx === false || profile.renderer === "canvas2d-only") {
      clearGameplay();
      return false;
    }
    if (!state.ready) {
      init(app, renderer);
      return false;
    }
    if (!syncSize(renderer)) return false;
    state.gameSpriteCursor = 0;
    state.gameGraphicCursor = 0;
    if (state.gameplayContainer) state.gameplayContainer.visible = true;
    if (state.container) state.container.visible = false;
    renderDrops(app);
    renderEnemies(app);
    renderProjectiles(app);
    renderPlayerWorldLayer(app);
    renderParticles(app);
    hideUnusedGameplay();
    state.gameplayActive = true;
    state.lastGameplayLayer = "pixi-world";
    state.lastGameplayIncludesPlayer = true;
    if (state.app?.renderer?.render && state.stage) state.app.renderer.render(state.stage);
    else if (typeof state.app?.render === "function") state.app.render();
    const composited = options.compositeGameplayToCanvas !== false && compositeGameplayToWorld(renderer);
    if (state.gameplayContainer) state.gameplayContainer.visible = false;
    setPixiCanvasVisible(!composited);
    return true;
  }

  function render(app, renderer) {
    if (!app || !renderer) return false;
    if (app.scene !== global.Scenes?.GAME || app.gameplayStarted !== true) clearGameplay();
    const options = cfg(app);
    const profile = app?.renderProfile || {};
    const b = app?.vfxBudget || {};
    if (!options.enabled || global.BCBSDC_DISABLE_PIXI === true || b.pixiVfx === false || profile.vfxRenderer === "canvas2d") return false;
    if (!state.ready) {
      init(app, renderer);
      return false;
    }
    if (!syncSize(renderer)) return false;
    const list = app?.vfx?.transient;
    if (!Array.isArray(list)) {
      setPixiCanvasVisible(false);
      return false;
    }
    if (state.gameplayContainer) state.gameplayContainer.visible = false;
    if (state.container) state.container.visible = true;
    setPixiCanvasVisible(true);

    const max = Math.max(0, Math.min(Number(options.maxGraphics || b.maxParticles || 180), list.length));
    for (let i = 0; i < max; i += 1) drawFx(list[i], i, b);
    for (let i = max; i < state.graphics.length; i += 1) {
      if (state.graphics[i]) state.graphics[i].visible = false;
    }
    for (let i = max; i < state.sprites.length; i += 1) {
      if (state.sprites[i]) state.sprites[i].visible = false;
    }

    if (state.app?.renderer?.render && state.stage) state.app.renderer.render(state.stage);
    else if (typeof state.app?.render === "function") state.app.render();
    state.lastRenderAt = global.performance?.now?.() || Date.now();
    return true;
  }

  function destroy() {
    try { state.app?.destroy?.(true, { children: true, texture: false, baseTexture: false }); } catch (_) {}
    try { state.canvas?.remove?.(); } catch (_) {}
    state.enabled = false;
    state.ready = false;
    state.failed = false;
    state.reason = "destroyed";
    state.app = null;
    state.canvas = null;
    state.stage = null;
    state.container = null;
    state.gameplayContainer = null;
    state.graphics.length = 0;
    state.sprites.length = 0;
    state.gameGraphics.length = 0;
    state.gameSprites.length = 0;
    state.gameTextures = Object.create(null);
    state.gameplayActive = false;
    state.textures = Object.create(null);
    state.texturePromises = Object.create(null);
    state.textureLoading = false;
    state.texts.length = 0;
    global.BCBSDC_PIXI_ACTIVE = false;
  }

  global.BCBSDCPixiVfxLayer = { state, init, render, renderGameplay, clearGameplay, destroy, parseColor };
})(window);
