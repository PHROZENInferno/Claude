// gfx/gfx.js
// Phase 5: Core helpers + BudGfx facade. Concrete draw groups live in *-gfx.js files.
(function (global) {
  "use strict";

const clamp01 = (...a) => window.BudFX?.clamp01?.(...a) ?? 0;
const rgbaSafe = (...a) => window.BudFX?.rgbaSafe?.(...a) ?? `rgba(0,0,0,0)`;
const getLayoutSizeFromContext = (...a) => window.BudFX?.getLayoutSizeFromContext?.(...a) || { w: 960, h: 600 };

function resolveLoadedImage(img) {
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

const FLAME_SPRITE_CACHE = new Map();
const EVENT_BANNER_CACHE = new Map();

function getEventBannerCanvas(fx, w) {
  const text = String(fx.text || "EVENT").toUpperCase();
  const icon = fx.icon ? `${fx.icon} ` : "";
  const size = Number(fx.size || 34);
  const splashFont = String(fx.fontFamily || "Broken").replace(/"/g, "").trim();
  const cacheKey = [text, icon, size, splashFont, fx.bgVariant || "burst", fx.accentA || "#00E6FF", fx.accentB || "#FF2AD4", fx.color || "#ffffff", fx.glow || "#ff7a00", Math.round(w)].join("|");
  if (EVENT_BANNER_CACHE.has(cacheKey)) return EVENT_BANNER_CACHE.get(cacheKey);

  const probe = getCachedCanvas(16, 16);
  const pc = probe.getContext("2d");
  pc.textAlign = "center";
  pc.textBaseline = "middle";
  pc.font = `900 ${size}px "${splashFont}", "Broken", "Sport", "Urban", "Arial Black", Impact, Arial, sans-serif`;
  const textW = pc.measureText(text).width;
  const iconW = icon ? Math.max(size * 0.9, pc.measureText(icon).width) : 0;
  const padX = Math.max(22, size * 0.74);
  const padY = Math.max(12, size * 0.42);
  const boxW = Math.min(w * 0.88, textW + iconW + padX * 2);
  const boxH = size + padY * 2;

  const canvas = getCachedCanvas(Math.ceil(boxW + 72), Math.ceil(boxH + 56));
  const ctx = canvas.getContext("2d");
  const ox = canvas.width * 0.5;
  const oy = canvas.height * 0.5;
  const x0 = -boxW * 0.5;
  const y0 = -boxH * 0.5;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${size}px "${splashFont}", "Broken", "Sport", "Urban", "Arial Black", Impact, Arial, sans-serif`;
  const grad = ctx.createLinearGradient(x0, y0, x0 + boxW, y0 + boxH);
  grad.addColorStop(0, fx.accentA || "#00E6FF");
  grad.addColorStop(1, fx.accentB || "#FF2AD4");
  ctx.fillStyle = grad;
  if (fx.bgVariant === "slash") {
    ctx.beginPath(); ctx.moveTo(x0 + 4, y0 + boxH * 0.78); ctx.lineTo(x0 + boxW * 0.18, y0 + 1); ctx.lineTo(x0 + boxW - 4, y0 + boxH * 0.24); ctx.lineTo(x0 + boxW * 0.82, y0 + boxH - 1); ctx.closePath();
  } else if (fx.bgVariant === "tag") {
    const notch = Math.min(20, boxW * 0.13);
    ctx.beginPath(); ctx.moveTo(x0, y0 + boxH * 0.5); ctx.lineTo(x0 + notch, y0); ctx.lineTo(x0 + boxW, y0); ctx.lineTo(x0 + boxW - notch, y0 + boxH); ctx.lineTo(x0 + notch, y0 + boxH); ctx.closePath();
  } else {
    const jag = fx.bgVariant === "shock" ? 0.2 : 0.12;
    ctx.beginPath(); ctx.moveTo(x0 + 4, y0 + boxH * (0.12 + jag)); ctx.lineTo(x0 + boxW * 0.2, y0 + 2); ctx.lineTo(x0 + boxW * 0.62, y0 + boxH * 0.06); ctx.lineTo(x0 + boxW - 2, y0 + boxH * 0.2); ctx.lineTo(x0 + boxW * 0.84, y0 + boxH - 2); ctx.lineTo(x0 + boxW * 0.38, y0 + boxH * (0.9 + jag * 0.2)); ctx.lineTo(x0 + 2, y0 + boxH * 0.8); ctx.closePath();
  }
  ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = "rgba(255,255,255,0.86)"; ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = "rgba(0,0,0,0.85)";
  const runStart = x0 + padX;
  const iconCx = runStart + iconW * 0.5;
  const textCx = runStart + iconW + textW * 0.5;
  if (icon) ctx.strokeText(icon, iconCx, 1);
  ctx.strokeText(text, textCx, 1);
  ctx.fillStyle = fx.color || "#ffffff";
  if (icon) ctx.fillText(icon, iconCx, 0);
  ctx.fillText(text, textCx, 0);
  ctx.restore();
  const out={canvas,w:boxW,h:boxH};
  EVENT_BANNER_CACHE.set(cacheKey,out);
  if (EVENT_BANNER_CACHE.size>96) EVENT_BANNER_CACHE.clear();
  return out;
}


function getCachedCanvas(width, height) {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height);
  }
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

function pickFlameProjectileFrame(app, p, phase) {
  const age = Math.max(0, Number(p?.age || 0));
  const firing = phase === "on";
  if (firing && age < 0.10) return "flame1";
  if (firing && age < 0.18) return "flame2";

  if (firing) {
    const loop = 5 + (Math.floor(age * 24) % 3);
    return `flame${loop}`;
  }

  const offFrame = 8 + Math.min(8, Math.floor(age * 18));
  return `flame${offFrame}`;
}

function pickNaniteProjectileFrame(p) {
  const age = Math.max(0, Number(p?.age || 0));
  const slotOffset = Number(p?.naniteAnimOffset || 0);
  const frame = 1 + (Math.floor((age + slotOffset) * 18) % 16);
  return `bens${frame}`;
}

function getFlameSprite(kind, size) {
  const key = `${kind}:${Math.max(8, Math.round(size * 10))}`;
  if (FLAME_SPRITE_CACHE.has(key)) return FLAME_SPRITE_CACHE.get(key);

  const w = Math.max(32, Math.round(size * (kind === "trail" ? 10 : 7)));
  const h = Math.max(32, Math.round(size * (kind === "trail" ? 18 : 11)));
  const canvas = getCachedCanvas(w, h);
  const c = canvas.getContext("2d");
  const cx = w * 0.5;
  const cy = h * 0.5;

  c.clearRect(0, 0, w, h);
  c.save();
  if (kind === "trail") {
    const grad = c.createLinearGradient(cx, h * 0.08, cx, h * 0.96);
    grad.addColorStop(0, "rgba(255,245,185,0.92)");
    grad.addColorStop(0.38, "rgba(255,146,34,0.88)");
    grad.addColorStop(0.78, "rgba(255,62,14,0.54)");
    grad.addColorStop(1, "rgba(140,16,0,0)");
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(cx, h * 0.02);
    c.bezierCurveTo(w * 0.86, h * 0.26, w * 0.70, h * 0.92, cx, h * 0.98);
    c.bezierCurveTo(w * 0.30, h * 0.84, w * 0.14, h * 0.26, cx, h * 0.02);
    c.fill();
  } else {
    const grad = c.createLinearGradient(cx, h * 0.08, cx, h * 0.94);
    grad.addColorStop(0, "rgba(255,255,205,0.98)");
    grad.addColorStop(0.34, "rgba(255,182,66,0.95)");
    grad.addColorStop(0.74, "rgba(255,84,18,0.90)");
    grad.addColorStop(1, "rgba(175,22,0,0.28)");
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(cx, h * 0.02);
    c.bezierCurveTo(w * 0.86, h * 0.24, w * 0.72, h * 0.90, cx, h * 0.98);
    c.bezierCurveTo(w * 0.28, h * 0.84, w * 0.16, h * 0.24, cx, h * 0.02);
    c.fill();
    c.globalAlpha = 0.82;
    c.fillStyle = "rgba(255,245,192,0.95)";
    c.beginPath();
    c.moveTo(cx, h * 0.16);
    c.bezierCurveTo(w * 0.64, h * 0.36, w * 0.58, h * 0.74, cx, h * 0.80);
    c.bezierCurveTo(w * 0.42, h * 0.68, w * 0.38, h * 0.30, cx, h * 0.16);
    c.fill();
  }
  c.restore();
  FLAME_SPRITE_CACHE.set(key, canvas);
  return canvas;
}

function getBestPodSprite(app, weaponLevel) {
  const safeLevel = Math.max(0, Math.min(15, Math.round(Number(weaponLevel || 0))));
  for (let level = safeLevel; level >= 0; level -= 1) {
    const image = resolveLoadedImage(app.assets?.[`pod${level}`]);
    if (image) return image;
  }
  return resolveLoadedImage(app.assets?.pod0) || null;
}

function getPlayerPodVisualOffsetY() {
  const raw = window.CONFIG?.gameplay?.playerPod?.visualOffsetY;
  return Number.isFinite(Number(raw)) ? Number(raw) : -10;
}

function getPlayerPodFxOffsetY() {
  /**
   * FX-Center folgt dem sichtbaren Pod-Zentrum.
   * Minimal nach oben versetzt, damit Shield-Bubble und VAC-MAG den Pod optisch
   * umschließen statt darunter zu hängen.
   */
  return getPlayerPodVisualOffsetY() - 2;
}

function drawSoapShieldBubble(ctx, app, shieldScale) {
  const shieldPower = Math.max(1, Number(app.combat?.shieldPower || 1));
  const cy = getPlayerPodFxOffsetY();
  const rx = 84 * shieldScale;
  const ry = 60 * shieldScale;
  const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
  const shieldActive = Number(app.combat?.shield || 0) > 0;
  const breakUntil = Number(app.combat?.shieldBreakFxUntil || 0);
  const breakLife = breakUntil > now ? Math.max(0, Math.min(1, (breakUntil - now) / 820)) : 0;

  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha *= shieldActive ? 1 : Math.max(0.16, breakLife * 0.70);

  // 1.3.84: Shield bubble aura is intentionally stronger, but still rendered as
  // refractive glow/film instead of a hard blue outline.
  const outerAura = ctx.createRadialGradient(0, cy, rx * 0.54, 0, cy, rx * 1.48);
  outerAura.addColorStop(0, rgbaSafe(120, 215, 255, 0));
  outerAura.addColorStop(0.48, rgbaSafe(115, 220, 255, 0.045));
  outerAura.addColorStop(0.72, rgbaSafe(90, 205, 255, 0.16));
  outerAura.addColorStop(0.92, rgbaSafe(70, 205, 255, 0.48 + (shieldPower - 1) * 0.050));
  outerAura.addColorStop(1, rgbaSafe(90, 235, 255, 0));
  ctx.fillStyle = outerAura;
  ctx.beginPath();
  ctx.ellipse(0, cy, rx * 1.42, ry * 1.46, 0, 0, Math.PI * 2);
  ctx.fill();

  const rimAura = ctx.createRadialGradient(0, cy, rx * 0.78, 0, cy, rx * 1.18);
  rimAura.addColorStop(0, rgbaSafe(80, 190, 255, 0));
  rimAura.addColorStop(0.58, rgbaSafe(100, 230, 255, 0.075));
  rimAura.addColorStop(0.84, rgbaSafe(120, 250, 255, 0.46 + (shieldPower - 1) * 0.040));
  rimAura.addColorStop(1, rgbaSafe(120, 245, 255, 0));
  ctx.fillStyle = rimAura;
  ctx.beginPath();
  ctx.ellipse(0, cy, rx * 1.16, ry * 1.19, 0, 0, Math.PI * 2);
  ctx.fill();

  const film = ctx.createRadialGradient(-rx * 0.20, cy - ry * 0.24, rx * 0.08, 0, cy, rx);
  film.addColorStop(0, rgbaSafe(255, 255, 255, 0.10));
  film.addColorStop(0.32, rgbaSafe(145, 230, 255, 0.040));
  film.addColorStop(0.70, rgbaSafe(95, 198, 255, 0.025));
  film.addColorStop(1, rgbaSafe(255, 255, 255, 0.070 + (shieldPower - 1) * 0.016));
  ctx.fillStyle = film;
  ctx.beginPath();
  ctx.ellipse(0, cy, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  const lowerShadow = ctx.createLinearGradient(0, cy - ry * 0.2, 0, cy + ry * 0.95);
  lowerShadow.addColorStop(0, rgbaSafe(80, 155, 235, 0));
  lowerShadow.addColorStop(1, rgbaSafe(40, 105, 180, 0.12));
  ctx.fillStyle = lowerShadow;
  ctx.beginPath();
  ctx.ellipse(0, cy + ry * 0.22, rx * 0.9, ry * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();

  const spec1 = ctx.createLinearGradient(-rx * 0.48, cy - ry * 0.54, -rx * 0.03, cy - ry * 0.06);
  spec1.addColorStop(0, rgbaSafe(255, 255, 255, 0.88));
  spec1.addColorStop(1, rgbaSafe(255, 255, 255, 0));
  ctx.fillStyle = spec1;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.24, cy - ry * 0.24, rx * 0.22, ry * 0.082, -0.28, 0, Math.PI * 2);
  ctx.fill();

  const hitFx = Array.isArray(app.combat?.shieldHitFx) ? app.combat.shieldHitFx : [];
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
    const py = cy + Math.sin(angle) * ry * 0.92;
    const spotR = 12 + 13 * life * Number(fx.size || 1);
    const spot = ctx.createRadialGradient(px, py, 1, px, py, spotR * 2.1);
    spot.addColorStop(0, rgbaSafe(255, 255, 255, 0.24 * life));
    spot.addColorStop(0.18, rgbaSafe(255, 115, 130, (0.48 + pulse * 0.22) * life));
    spot.addColorStop(0.52, rgbaSafe(255, 65, 75, (0.30 + pulse * 0.18) * life));
    spot.addColorStop(1, rgbaSafe(255, 45, 65, 0));
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(px, py, spotR * 1.55, 0, Math.PI * 2);
    ctx.fill();
  }
  app.combat.shieldHitFx = nextFx;

  const persistentCracks = Math.max(0, Math.min(5, Math.floor(Number(app.combat?.shieldCracks || 0))));
  const fxCrackCount = nextFx.length ? Math.min(3, nextFx.length) : 0;
  const crackCount = Math.max(persistentCracks, fxCrackCount, breakLife > 0 ? 1 : 0);
  if (crackCount > 0) {
    const lastAngle = Number.isFinite(Number(app.combat?.lastShieldCrackAngle)) ? Number(app.combat.lastShieldCrackAngle) : -Math.PI * 0.35;
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < crackCount; i += 1) {
      const fx = nextFx[i % Math.max(1, nextFx.length)] || null;
      const seedAngle = fx ? Number(fx.angle || 0) : (lastAngle + (i - (crackCount - 1) / 2) * 0.58);
      const angle = seedAngle + Math.sin((i + 1) * 17.17) * 0.10;
      const px = Math.cos(angle) * rx * (0.74 + i * 0.035);
      const py = cy + Math.sin(angle) * ry * (0.74 + i * 0.030);
      const tangent = angle + Math.PI * 0.5;
      const branch = 12 + i * 3;
      const main = 22 + i * 4;
      const alpha = Math.max(0.18, Math.min(0.92, 0.36 + persistentCracks * 0.13 + breakLife * 0.42));

      ctx.strokeStyle = rgbaSafe(255, 255, 255, alpha);
      ctx.lineWidth = Math.max(1.2, 2.3 - i * 0.18);
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(angle) * main * 0.30, py - Math.sin(angle) * main * 0.20);
      ctx.lineTo(px + Math.cos(angle) * main * 0.52, py + Math.sin(angle) * main * 0.34);
      ctx.stroke();

      ctx.strokeStyle = rgbaSafe(255, 72, 94, alpha * 0.72);
      ctx.lineWidth = Math.max(0.9, 1.7 - i * 0.12);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(tangent) * branch, py + Math.sin(tangent) * branch * 0.55);
      ctx.moveTo(px + Math.cos(angle) * main * 0.20, py + Math.sin(angle) * main * 0.14);
      ctx.lineTo(px - Math.cos(tangent) * branch * 0.72, py - Math.sin(tangent) * branch * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

  const core = global.BCBGfxCore = Object.assign(global.BCBGfxCore || {}, {
    clamp01,
    rgbaSafe,
    getLayoutSizeFromContext,
    resolveLoadedImage,
    getCachedCanvas,
    getEventBannerCanvas,
    pickFlameProjectileFrame,
    pickNaniteProjectileFrame,
    getFlameSprite,
    getBestPodSprite,
    getPlayerPodVisualOffsetY,
    getPlayerPodFxOffsetY,
    drawSoapShieldBubble
  });

  const noop = () => undefined;
  function screenProxy(name) {
    return (...args) => global.BudGfxInfo?.[name]?.(...args);
  }

  function refreshBudGfx() {
    const fx = global.BCBGfxFx || {};
    const drops = global.BCBDropGfx || {};
    const enemies = global.BCBEnemyGfx || {};
    const projectiles = global.BCBProjectileGfx || {};
    const drones = global.BCBDroneGfx || global.BCBBossGfx || {};
    const pod = global.BCBPodGfx || {};
    const splash = global.BCBSplashGfx || {};

    global.BudGfx = Object.freeze({
      drawTimeSlowUvLaserEffect: fx.drawTimeSlowUvLaserEffect || noop,
      drawFxUnder: fx.drawFxUnder || noop,
      drawFxOver: fx.drawFxOver || noop,
      drawDrops: drops.drawDrops || drops.draw || noop,
      drawEnemies: enemies.drawEnemies || enemies.draw || noop,
      drawParticles: fx.drawParticles || noop,
      drawProjectiles: projectiles.drawProjectiles || projectiles.draw || noop,
      drawImpacts: projectiles.drawImpacts || noop,
      drawDrones: drones.drawDrones || drones.draw || noop,
      drawPlayerPod: pod.drawPlayerPod || pod.draw || noop,
      drawWeapons: pod.drawWeapons || noop,
      drawProfileConfirm: screenProxy("drawProfileConfirm"),
      drawProfileCreate: screenProxy("drawProfileCreate"),
      drawProfileSelect: screenProxy("drawProfileSelect"),
      drawProfileDialog: screenProxy("drawProfileDialog"),
      drawPlayerStatsPage: screenProxy("drawPlayerStatsPage"),
      drawSocialMessagesPage: screenProxy("drawSocialMessagesPage"),
      drawDailyInfoScreen: screenProxy("drawDailyInfoScreen"),
      drawMenuInfoScreen: screenProxy("drawMenuInfoScreen"),
      drawTutorialDetailPopup: screenProxy("drawTutorialDetailPopup"),
      drawSettingsScreen: screenProxy("drawSettingsScreen"),
      drawButton: screenProxy("drawButton"),
      drawDialogButton: screenProxy("drawDialogButton"),
      drawEventBanners: splash.drawEventBanners || noop,
      drawSkillChecks: splash.drawSkillChecks || noop,
      prewarmSplashAtlases: splash.prewarmSplashAtlases || (() => 0)
    });

    return global.BudGfx;
  }

  global.BCBGfxRefresh = refreshBudGfx;
  refreshBudGfx();
})(window);
