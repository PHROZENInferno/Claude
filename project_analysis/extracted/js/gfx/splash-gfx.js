// gfx/splash-gfx.js
(function (global) {
  "use strict";
  const core = global.BCBGfxCore || {};
  const clamp01 = core.clamp01 || ((value) => Math.max(0, Math.min(1, Number(value) || 0)));
  const rgbaSafe = core.rgbaSafe || ((r, g, b, a) => `rgba(${r|0},${g|0},${b|0},${Math.max(0, Math.min(1, Number(a) || 0))})`);
  const getLayoutSizeFromContext = core.getLayoutSizeFromContext || (() => ({ w: 960, h: 600 }));
  const resolveLoadedImage = core.resolveLoadedImage || ((img) => img && img.complete && img.naturalWidth > 0 ? img : null);
  const getCachedCanvas = core.getCachedCanvas || ((w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; });
  const getEventBannerCanvas = core.getEventBannerCanvas;
  const pickFlameProjectileFrame = core.pickFlameProjectileFrame || (() => "flame1");
  const pickNaniteProjectileFrame = core.pickNaniteProjectileFrame || (() => "bens1");
  const getFlameSprite = core.getFlameSprite;
  const getBestPodSprite = core.getBestPodSprite || (() => null);
  const getPlayerPodVisualOffsetY = core.getPlayerPodVisualOffsetY || (() => -10);
  const getPlayerPodFxOffsetY = core.getPlayerPodFxOffsetY || (() => -12);
  const drawSoapShieldBubble = core.drawSoapShieldBubble || (() => undefined);

  const SKILL_CHECK_CACHE = new Map();

  function normalizeFxText(value, fallback = "EVENT") {
    return String(value || fallback).toUpperCase();
  }

  function resolvePrewarmSplashFont(type, text = "") {
    const normalizedType = String(type || "").toLowerCase();
    const upperText = String(text || "").toUpperCase();
    if (normalizedType === "pests") return "Broken";
    if (normalizedType === "harvest") return "Urban";
    if (normalizedType === "tech") return "Urban";
    if (normalizedType === "drones") return "Sport";
    if (normalizedType === "danger") return "Sport";
    if (normalizedType === "highimpact") return "Broken";
    if (/^phase/.test(normalizedType)) return "Broken";
    if (/^(dropvanish|dropdeflect|dropclean|dropmini|dropinvisible|dropfast|dropmega|dropheavy|dropglitch|enemymini|enemyfast|enemymega)$/.test(normalizedType)) return "Broken";
    if (upperText.includes("DANGER") || upperText.includes("CRITICAL")) return "Sport";
    if (upperText.includes("DRONE") || upperText.includes("SWARM")) return "Sport";
    if (upperText.includes("HARVEST") || upperText.includes("BUD")) return "Urban";
    if (upperText.includes("SYSTEM") || upperText.includes("LASER") || upperText.includes("UV")) return "Urban";
    return "Broken";
  }

  function getSkillCheckCanvas(fx, w) {
    const text = normalizeFxText(fx.text, "SKILL CHECK");
    const size = Number(fx.size || 26);
    const splashFont = String(fx.fontFamily || "Broken").replace(/"/g, "").trim();
    const glow = fx.glow || "#39ff14";
    const color = fx.color || "#b7ff2a";
    const cacheKey = [text, size, splashFont, glow, color, Math.round(w)].join("|");
    if (SKILL_CHECK_CACHE.has(cacheKey)) return SKILL_CHECK_CACHE.get(cacheKey);

    const probe = getCachedCanvas(16, 16);
    const pc = probe.getContext("2d");
    pc.textAlign = "center";
    pc.textBaseline = "middle";
    pc.font = `900 ${size}px "${splashFont}", "Broken", "Sport", "Urban", "Arial Black", Impact, Arial, sans-serif`;

    const boxW = Math.min(w * 0.72, pc.measureText(text).width + size * 2.2);
    const boxH = size * 1.75;
    const canvas = getCachedCanvas(Math.ceil(boxW + 40), Math.ceil(boxH + 32));
    const ctx = canvas.getContext("2d");
    const ox = canvas.width * 0.5;
    const oy = canvas.height * 0.5;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = "rgba(4, 18, 8, 0.72)";
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2;
    roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${size}px "${splashFont}", "Broken", "Sport", "Urban", "Arial Black", Impact, Arial, sans-serif`;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(0,0,0,0.9)";
    ctx.strokeText(text, 0, 1);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();

    const out = { canvas, w: boxW, h: boxH };
    SKILL_CHECK_CACHE.set(cacheKey, out);
    if (SKILL_CHECK_CACHE.size > 64) SKILL_CHECK_CACHE.clear();
    return out;
  }

function drawEventBanners(ctx, app) {
  const list = app.fx?.banners || [];
  if (!list.length) return;

  const { w, h } = getLayoutSizeFromContext(ctx);
  const overlayRect = app?.renderer?.lastOverlayRect || app?.playRect || null;
  const areaX = Number(overlayRect?.x || 0);
  const areaY = Number(overlayRect?.y || 0);
  const areaW = Math.max(1, Number(overlayRect?.w || w));
  const areaH = Math.max(1, Number(overlayRect?.h || h));
  const now = performance.now();

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const fx of list) {
    const x = areaX + areaW * (fx.x ?? 0.5);
    const liftUp = Number(fx.stackLiftCurrent || 0);
    const yNormalized = Math.max(0.04, (fx.y ?? 0.22) - liftUp);
    const y = areaY + areaH * yNormalized;

    const shakeBase = Math.min(1.15, Math.max(0, Number(fx.shake || 0) * 0.18));
    const shakeFade = 1 - Math.min(1, (fx.age || 0) / Math.max(1, fx.duration || 1));
    const sx = Math.sin(now * 0.022 + (fx.blinkPhase || 0)) * shakeBase * shakeFade;
    const sy = Math.cos(now * 0.018 + (fx.blinkPhase || 0)) * shakeBase * 0.45 * shakeFade;

    const alpha = Math.max(0, Math.min(1, fx.alpha ?? 1));
    const scale = fx.scale || 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + sx, y + sy);
    const tiltRad = ((Number(fx.tiltDeg) || 0) * Math.PI) / 180;
    if (tiltRad) ctx.rotate(tiltRad);
    ctx.scale(scale, scale);

    const blink = 0.55 + 0.45 * Math.sin(now * 0.015 + (fx.blinkPhase || 0));
    const pulse = alpha > 0.55 ? 1 : Math.max(0, alpha / 0.55);
    const glow = 8 + 12 * blink * pulse;
    const banner = getEventBannerCanvas(fx, w);
    const bw = banner.canvas.width;
    const bh = banner.canvas.height;
    ctx.shadowColor = fx.glow || "#ff7a00";
    ctx.shadowBlur = glow;
    ctx.drawImage(banner.canvas, -bw * 0.5, -bh * 0.5, bw, bh);

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Zeichnet Skill-Check-Texte.
 */
function drawSkillChecks(ctx, app) {
  const list = app.fx?.skillChecks || [];
  if (!list.length) return;

  const { w, h } = getLayoutSizeFromContext(ctx);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const fx of list) {
    const x = w * (fx.x ?? 0.5);
    const y = h * (fx.y ?? 0.36);

    const alpha = Math.max(0, Math.min(1, fx.alpha ?? 1));
    const pulse = fx.pulse || 0;
    const scale = (fx.scale || 1) + pulse * 0.025;
    const cached = getSkillCheckCanvas(fx, w);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.drawImage(cached.canvas, -cached.canvas.width * 0.5, -cached.canvas.height * 0.5);
    ctx.restore();
  }

  ctx.restore();
}

async function prewarmSplashAtlases(app, onProgress, options = {}) {
  const canvasW = Math.max(
    320,
    Number(app?.renderer?.layoutWidth || 0) ||
    Number(app?.canvas?.clientWidth || 0) ||
    Number(app?.canvas?.width || 0) ||
    Number(window.innerWidth || 0) ||
    960
  );
  const isMobile = !!(app?.isMobile || app?.renderer?.isMobile || window.matchMedia?.("(pointer: coarse), (max-width: 760px)")?.matches);
  const frameYield = window.BCB?.boot?.preload?.yieldFrame || (() => new Promise((resolve) => setTimeout(resolve, 0)));
  const hardLimit = Math.max(0, Math.floor(Number(options.limit || 0)));
  const mobileCoreLimit = isMobile
    ? Math.max(8, Math.floor(Number(options.mobileCoreLimit || 12)))
    : Math.max(28, Math.floor(Number(options.mobileCoreLimit || 42)));
  const chunkSize = Math.max(1, Math.floor(Number(options.chunkSize || (isMobile ? 1 : 8))));
  const deferRemainder = options.deferRemainder !== false && isMobile;
  const baseGroups = window.Content?.text?.splashEvents || {};
  const skillGroups = window.Content?.text?.skillChecks || {};
  const jobs = [];
  const skillJobs = [];
  const seen = new Set();
  const seenSkill = new Set();

  const pushJob = (fx) => {
    const text = normalizeFxText(fx?.text, "EVENT");
    const key = [text, fx?.size || 34, fx?.fontFamily || "Broken", fx?.bgVariant || "burst", fx?.accentA || "#00E6FF", fx?.accentB || "#FF2AD4", fx?.color || "#ffffff", fx?.glow || "#ff7a00", fx?.icon || ""].join("|");
    if (seen.has(key)) return;
    seen.add(key);
    jobs.push({ ...fx, text });
  };

  const pushSkillJob = (fx) => {
    const text = normalizeFxText(fx?.text, "SKILL CHECK");
    const key = [text, fx?.size || 26, fx?.fontFamily || "Broken", fx?.color || "#b7ff2a", fx?.glow || "#39ff14"].join("|");
    if (seenSkill.has(key)) return;
    seenSkill.add(key);
    skillJobs.push({ ...fx, text });
  };

  Object.keys(baseGroups).forEach((groupKey) => {
    const entries = Array.isArray(baseGroups[groupKey]) ? baseGroups[groupKey] : [];
    entries.forEach((entry) => {
      const text = typeof entry === "string" ? entry : String(entry?.text || groupKey || "EVENT");
      pushJob({
        text,
        icon: typeof entry === "object" ? (entry.icon || "") : "",
        size: Number(typeof entry === "object" ? entry.size || 34 : 34),
        fontFamily: typeof entry === "object" ? entry.fontFamily || resolvePrewarmSplashFont(groupKey, text) : resolvePrewarmSplashFont(groupKey, text),
        bgVariant: typeof entry === "object" ? entry.bgVariant || "burst" : "burst",
        accentA: typeof entry === "object" ? entry.accentA || "#00E6FF" : "#00E6FF",
        accentB: typeof entry === "object" ? entry.accentB || "#FF2AD4" : "#FF2AD4",
        color: typeof entry === "object" ? entry.color || "#ffffff" : "#ffffff",
        glow: typeof entry === "object" ? entry.glow || "#ff7a00" : "#ff7a00"
      });
    });
  });

  for (let level = 1; level <= 24; level += 1) {
    pushJob({ text: `LEVEL ${level}`, glow: "#ffd000", color: "#ffffff", size: 30, bgVariant: "burst", icon: "" });
  }

  [10, 20, 30].forEach((combo) => {
    pushJob({ text: `COMBO x${combo}`, glow: "#ff66d9", color: "#ffffff", size: 38, bgVariant: "burst", icon: "", fontFamily: "Broken" });
  });

  pushJob({ text: "BOSS INBOUND", glow: "#8fe6ff", color: "#ffffff", size: 40, bgVariant: "burst", icon: "", fontFamily: "Sport" });
  pushJob({ text: "BOSS FIGHT", glow: "#ff9f5b", color: "#ffffff", size: 44, bgVariant: "burst", icon: "", fontFamily: "Sport" });

  Object.keys(skillGroups).forEach((groupKey) => {
    const entries = Array.isArray(skillGroups[groupKey]) ? skillGroups[groupKey] : [];
    entries.forEach((entry) => {
      const text = typeof entry === "string" ? entry : String(entry?.text || groupKey || "SKILL CHECK");
      pushSkillJob({
        text,
        size: Number(typeof entry === "object" ? entry.size || 26 : 26),
        fontFamily: typeof entry === "object" ? entry.fontFamily || resolvePrewarmSplashFont(groupKey, text) : resolvePrewarmSplashFont(groupKey, text),
        color: typeof entry === "object" ? entry.color || "#b7ff2a" : "#b7ff2a",
        glow: typeof entry === "object" ? entry.glow || "#39ff14" : "#39ff14"
      });
    });
  });
  pushSkillJob({ text: "COLLECT ALL", size: 26, fontFamily: "Broken", color: "#b7ff2a", glow: "#39ff14" });

  const allJobs = [
    ...jobs.map((job) => ({ kind: "banner", job })),
    ...skillJobs.map((job) => ({ kind: "skill", job }))
  ];
  const originalTotal = allJobs.length;
  if (!originalTotal) {
    if (typeof onProgress === "function") onProgress(1, "Splash atlases skipped");
    return 0;
  }

  const activeLimit = hardLimit > 0 ? Math.min(hardLimit, originalTotal) : (deferRemainder ? Math.min(mobileCoreLimit, originalTotal) : originalTotal);
  const activeJobs = allJobs.slice(0, activeLimit);
  const deferredJobs = allJobs.slice(activeLimit);
  const total = Math.max(1, activeJobs.length);

  let done = 0;
  if (typeof onProgress === "function") {
    onProgress(0, deferRemainder && deferredJobs.length ? `Splash core 0/${total} · rest later` : `Splash cache 0/${total}`);
  }

  for (let i = 0; i < activeJobs.length; i += 1) {
    const entry = activeJobs[i];
    if (entry.kind === "skill") getSkillCheckCanvas(entry.job, canvasW);
    else getEventBannerCanvas(entry.job, canvasW);
    done += 1;
    if (typeof onProgress === "function") {
      const label = entry.kind === "skill" ? "Splash skill text" : "Splash banners";
      onProgress(done / total, `${label} ${done}/${total}${deferredJobs.length ? " · extra later" : ""}`);
    }
    if (done % chunkSize === 0) await frameYield();
  }

  if (deferredJobs.length) {
    const runDeferred = async () => {
      let d = 0;
      for (const entry of deferredJobs) {
        if (entry.kind === "skill") getSkillCheckCanvas(entry.job, canvasW);
        else getEventBannerCanvas(entry.job, canvasW);
        d += 1;
        if (d % chunkSize === 0) await frameYield();
      }
    };
    const startDeferred = () => runDeferred().catch((err) => window.BCBSDCConsole?.warn?.("[SPLASH] deferred prewarm failed", err));
    // 1.3.84: do not start the expensive remainder immediately on mobile menu.
    // Starting it right after loading made the first menu seconds stutter until
    // users manually switched to LOW quality. Wait for idle/timeout instead.
    if (isMobile) {
      app.deferredSplashPrewarm = new Promise((resolve) => {
        const launch = () => resolve(startDeferred());
        if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(launch, { timeout: 2200 });
        else window.setTimeout(launch, 1600);
      });
    } else {
      app.deferredSplashPrewarm = startDeferred();
    }
  }

  if (typeof onProgress === "function") onProgress(1, deferredJobs.length ? "Splash core ready · rest warms up" : "Splash atlases ready");
  return activeJobs.length;
}

/**
 * Kleine Canvas-RoundRect-Hilfe.
 * Falls du bereits eine roundRect-Funktion hast, diese hier NICHT doppelt einfügen.
 */
function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);

  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}


  global.BCBSplashGfx = Object.freeze({ drawEventBanners, drawSkillChecks, prewarmSplashAtlases });

  global.BCBGfxRefresh?.();
})(window);
