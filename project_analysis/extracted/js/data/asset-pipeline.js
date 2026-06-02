// data/asset-pipeline.js
// Zentraler Asset-Katalog als Vorstufe zu Texture-Atlas/WebGL/Godot-Export.
(function (global) {
  "use strict";

  const IMAGE_RE = /\.(?:png|jpe?g|gif|webp|svg|ico)(?:[?#]|$)/i;
  const AUDIO_RE = /\.(?:mp3|wav|ogg)(?:[?#]|$)/i;
  const DATA_RE = /\.(?:json|webmanifest)(?:[?#]|$)/i;
  const registry = new Map();
  const cache = new Map();

  const BUILTIN_PIXI_VFX_ASSETS = {
    "vfx.glowCore": "assets/vfx/vfx_glow-core.svg",
    "vfx.softRing": "assets/vfx/vfx_soft-ring.svg",
    "vfx.impactRing": "assets/vfx/vfx_impact-ring.svg",
    "vfx.shockwaveRing": "assets/vfx/vfx_shockwave-ring.svg",
    "vfx.smokePuff": "assets/vfx/vfx_smoke-puff.svg",
    "vfx.sparkStar": "assets/vfx/vfx_spark-star.svg",
    "vfx.heatWisp": "assets/vfx/vfx_heat-wisp.svg",
    "vfx.electricBolt": "assets/vfx/vfx_electric-bolt.svg",
    "vfx.portalSwirl": "assets/vfx/vfx_portal-swirl.svg",
    "vfx.windStreak": "assets/vfx/vfx_wind-streak.svg",
    "vfx.shieldHex": "assets/vfx/vfx_shield-hex.svg",
    "vfx.bubbleRim": "assets/vfx/vfx_bubble-rim.svg",
    "vfx.vacMagWhirlpool": "assets/vfx/vfx_vacmag-whirlpool.png",
    "vfx.flameCore": "assets/vfx/vfx_flame-core.svg"
  };

  function normalize(path) {
    if (!path || typeof path !== "string") return path;
    if (typeof global.BCBSDC_NORMALIZE_ASSET_PATH === "function") return global.BCBSDC_NORMALIZE_ASSET_PATH(path);
    return path;
  }

  function typeOf(path) {
    if (IMAGE_RE.test(path)) return "image";
    if (AUDIO_RE.test(path)) return "audio";
    if (DATA_RE.test(path)) return "data";
    return "other";
  }

  function add(id, path, meta = {}) {
    if (!path || typeof path !== "string") return null;
    const url = normalize(path);
    const key = id || url;
    const item = Object.assign({ id: key, url, type: typeOf(url), group: "runtime" }, meta);
    registry.set(key, item);
    return item;
  }

  function walk(value, prefix) {
    if (typeof value === "string") {
      if (/\.(?:png|jpe?g|gif|webp|svg|ico|mp3|wav|ogg|json|webmanifest)(?:[?#]|$)/i.test(value)) add(prefix, value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry, index) => walk(entry, `${prefix}.${index}`));
      return;
    }
    if (value && typeof value === "object") {
      Object.keys(value).forEach((key) => walk(value[key], prefix ? `${prefix}.${key}` : key));
    }
  }


  function registerBuiltinPixiVfxAssets() {
    Object.keys(BUILTIN_PIXI_VFX_ASSETS).forEach((id) => add(id, BUILTIN_PIXI_VFX_ASSETS[id], { group: "pixi-vfx", renderer: "pixi" }));
    return list("pixi-vfx");
  }

  function pixiVfxAssets() {
    if (!list("pixi-vfx").length) registerBuiltinPixiVfxAssets();
    return list("pixi-vfx");
  }

  function collectFromGlobals() {
    walk(global.CONFIG?.ASSET_PATHS, "CONFIG.ASSET_PATHS");
    walk(global.Content, "Content");
    walk(global.BCBSDC_BG, "BCBSDC_BG");
    walk(global.CONFIG?.CAMPAIGN_UI, "CONFIG.CAMPAIGN_UI");
    registerBuiltinPixiVfxAssets();
    return list();
  }

  function list(filter) {
    const all = Array.from(registry.values());
    if (!filter) return all;
    return all.filter((item) => item.type === filter || item.group === filter);
  }

  function preload(filter) {
    const items = list(filter);
    return Promise.all(items.map((item) => {
      if (cache.has(item.url)) return cache.get(item.url);
      let promise;
      if (item.type === "image") {
        promise = new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = item.url;
        });
      } else if (item.type === "audio") {
        promise = Promise.resolve(null);
      } else {
        promise = Promise.resolve(null);
      }
      cache.set(item.url, promise);
      return promise;
    }));
  }

  function exportManifest() {
    return {
      version: global.BCBSDC_VERSION || "dev",
      clientVersion: global.BCBSDC_CLIENT_VERSION || "dev",
      assets: list().map((item) => ({ id: item.id, url: item.url, type: item.type, group: item.group }))
    };
  }

  global.BCBSDCAssetPipeline = { add, collectFromGlobals, list, preload, exportManifest, registerBuiltinPixiVfxAssets, pixiVfxAssets };
})(window);
