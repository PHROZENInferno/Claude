/**
 * render/sprite-atlas.js
 * -----------------------------------------------------------------------------
 * Kleine, haeufig gezeichnete Sprites werden in Canvas-Atlanten gepackt, damit
 * Renderpfade weniger Image-Objekte und State-Wechsel beruehren.
 */
(function attachSpriteAtlas(global) {
  "use strict";

  const ATLAS_VERSION = "sprite-atlas-v1.9.8-r25";
  const MAX_SIZE = 2048;
  const PAD = 2;
  const CACHE_NAME = "bcbsdc-sprite-atlas-cache";
  const CACHE_META_URL = "./__bcbsdc_sprite_atlas_meta__.json";
  const GROUPS = {
    gameplayTiny: /^(drop|enemy|projectile|flame|bens|atkDrone|defDrone|magnetDrone|antiPestDrone|drone|item|weapon|shield|heart|bud|seed|terp)/i,
    hudTiny: /^(hudBuds|hudKilled|hudLevel|hudZeit|hudLeben|hudWaffe|hudSpecial|hudDrones|hudCombo)/i,
    pod: /^pod\d+/i
  };

  function isReady(img) {
    return !!img && img.complete && Number(img.naturalWidth || img.width || 0) > 0 && Number(img.naturalHeight || img.height || 0) > 0;
  }

  function groupForKey(key, img) {
    const w = Number(img?.naturalWidth || img?.width || 0);
    const h = Number(img?.naturalHeight || img?.height || 0);
    if (w > 384 || h > 384) return "";
    for (const [group, rx] of Object.entries(GROUPS)) if (rx.test(String(key || ""))) return group;
    return "";
  }

  function atlasSource(atlas) {
    return atlas?.canvas || atlas?.image || atlas?.bitmap || atlas?.source || null;
  }

  function canvasFactory(width, height) {
    const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(width, height) : document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  async function yieldFrame() {
    const fn = global.BCB?.boot?.preload?.yieldFrame;
    return fn ? fn() : new Promise((resolve) => setTimeout(resolve, 0));
  }

  function makeCandidateSignature(candidates, includeDeferred) {
    const list = candidates
      .map((item) => [item.key, item.group, Math.ceil(item.w), Math.ceil(item.h), String(item.img?.currentSrc || item.img?.src || "")])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
    return JSON.stringify({ version: ATLAS_VERSION, maxSize: MAX_SIZE, pad: PAD, includeDeferred: !!includeDeferred, list });
  }

  function markAtlasKeys(app, frames) {
    if (!app?.assets || !frames) return;
    for (const key of Object.keys(frames)) {
      try { if (app.assets[key]) app.assets[key].__bcbsdcAtlasKey = key; } catch (_) {}
    }
  }

  function cacheAvailable() {
    return !!(global.caches && global.Response && global.Blob && global.URL && global.Image);
  }

  async function canvasToBlob(canvas) {
    if (!canvas) return null;
    if (typeof canvas.convertToBlob === "function") return canvas.convertToBlob({ type: "image/png" });
    if (typeof canvas.toBlob === "function") {
      return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
    }
    return null;
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve) => {
      if (!blob || !global.URL || !global.Image) {
        resolve(null);
        return;
      }
      const url = global.URL.createObjectURL(blob);
      const img = new global.Image();
      img.onload = () => {
        global.URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        global.URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  }

  async function restoreFromCache(app, candidates, signature, options = {}) {
    if (!options.usePersistentCache || !cacheAvailable()) return null;
    try {
      const cache = await global.caches.open(CACHE_NAME);
      const metaResponse = await cache.match(CACHE_META_URL);
      if (!metaResponse) return null;
      const meta = await metaResponse.json();
      if (!meta || meta.version !== ATLAS_VERSION || meta.signature !== signature || !meta.frames || !meta.atlases) return null;

      const atlases = {};
      for (const [group, entry] of Object.entries(meta.atlases)) {
        const response = await cache.match(`./${ATLAS_VERSION}/${group}.png`);
        if (!response) return null;
        const image = await loadImageFromBlob(await response.blob());
        if (!image) return null;
        atlases[group] = Object.assign({}, entry, { image, source: image, cached: true });
        await yieldFrame();
      }

      const restored = {
        version: ATLAS_VERSION,
        frames: meta.frames,
        atlases,
        builtAt: Number(meta.builtAt || Date.now()),
        restoredAt: Date.now(),
        includeDeferred: !!options.includeDeferred,
        persistentCache: true,
        candidateCount: candidates.length
      };
      app.spriteAtlases = restored;
      markAtlasKeys(app, restored.frames);
      return restored;
    } catch (_) {
      return null;
    }
  }

  async function saveToCache(spriteAtlases, signature, options = {}) {
    if (!options.usePersistentCache || !cacheAvailable() || !spriteAtlases?.atlases) return false;
    try {
      const cache = await global.caches.open(CACHE_NAME);
      const metaAtlases = {};
      for (const [group, atlas] of Object.entries(spriteAtlases.atlases)) {
        const blob = await canvasToBlob(atlas.canvas);
        if (!blob) continue;
        await cache.put(`./${ATLAS_VERSION}/${group}.png`, new global.Response(blob, { headers: { "Content-Type": "image/png" } }));
        metaAtlases[group] = { width: atlas.width, height: atlas.height, items: atlas.items };
        await yieldFrame();
      }
      const meta = {
        version: ATLAS_VERSION,
        signature,
        builtAt: spriteAtlases.builtAt || Date.now(),
        includeDeferred: !!spriteAtlases.includeDeferred,
        frames: spriteAtlases.frames,
        atlases: metaAtlases
      };
      await cache.put(CACHE_META_URL, new global.Response(JSON.stringify(meta), { headers: { "Content-Type": "application/json" } }));
      spriteAtlases.persistentCache = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  async function buildAtlases(app, onProgress, options = {}) {
    if (!app?.assets) return null;
    const assets = app.assets;
    const usePersistentCache = options.persistentCache !== false;
    const restorePersistentCache = options.restorePersistentCache === true;
    let lastProgressAt = 0;
    const reportProgress = (value, label) => {
      const now = Date.now();
      if (value >= 1 || now - lastProgressAt > 80) {
        lastProgressAt = now;
        onProgress?.(value, label);
      }
    };
    const candidates = Object.entries(assets)
      .filter(([, img]) => isReady(img))
      .map(([key, img]) => ({ key, img, group: groupForKey(key, img), w: img.naturalWidth || img.width, h: img.naturalHeight || img.height }))
      .filter((item) => item.group);

    const signature = makeCandidateSignature(candidates, options.includeDeferred);
    const restored = restorePersistentCache
      ? await restoreFromCache(app, candidates, signature, Object.assign({}, options, { usePersistentCache }))
      : null;
    if (restored) {
      reportProgress(1, "Sprite atlases cache ready");
      return restored;
    }

    const atlases = {};
    const frames = {};
    let done = 0;
    const total = Math.max(1, candidates.length);

    for (const group of [...new Set(candidates.map((item) => item.group))]) {
      const items = candidates.filter((item) => item.group === group);
      const canvas = canvasFactory(MAX_SIZE, MAX_SIZE);
      const ctx = canvas.getContext("2d", { alpha: true }) || canvas.getContext("2d");
      let x = PAD;
      let y = PAD;
      let rowH = 0;
      let usedW = 1;
      let usedH = 1;
      for (const item of items) {
        const w = Math.ceil(item.w);
        const h = Math.ceil(item.h);
        if (x + w + PAD > MAX_SIZE) {
          x = PAD;
          y += rowH + PAD;
          rowH = 0;
        }
        if (y + h + PAD > MAX_SIZE) continue;
        ctx.drawImage(item.img, x, y, w, h);
        frames[item.key] = { group, x, y, w, h, sw: w, sh: h };
        try { item.img.__bcbsdcAtlasKey = item.key; } catch (_) {}
        x += w + PAD;
        rowH = Math.max(rowH, h);
        usedW = Math.max(usedW, x);
        usedH = Math.max(usedH, y + h + PAD);
        done += 1;
        reportProgress(done / total, `Atlas: ${item.key}`);
        if (done % 16 === 0) await yieldFrame();
      }
      atlases[group] = { canvas, source: canvas, width: Math.min(MAX_SIZE, usedW), height: Math.min(MAX_SIZE, usedH), items: items.length, cached: false };
    }

    app.spriteAtlases = {
      version: ATLAS_VERSION,
      frames,
      atlases,
      builtAt: Date.now(),
      includeDeferred: !!options.includeDeferred,
      persistentCache: false,
      candidateCount: candidates.length
    };
    // Persist after the in-memory Canvas atlas is usable. Do not block the
    // splash/loading renderer on Cache Storage PNG encoding; that caused visible
    // text flicker on slower devices during 1.9.8.12 testing.
    saveToCache(app.spriteAtlases, signature, Object.assign({}, options, { usePersistentCache })).catch?.(() => {});
    reportProgress(1, "Sprite atlases ready");
    return app.spriteAtlases;
  }

  function drawImage(ctx, app, key, dx, dy, dw, dh) {
    const frame = app?.spriteAtlases?.frames?.[key];
    const atlas = frame ? app.spriteAtlases.atlases?.[frame.group] : null;
    const source = atlasSource(atlas);
    if (!frame || !source) return false;
    ctx.drawImage(source, frame.x, frame.y, frame.w, frame.h, dx, dy, dw, dh);
    return true;
  }

  function drawAsset(ctx, app, img, key, dx, dy, dw, dh) {
    const atlasKey = key || img?.__bcbsdcAtlasKey;
    if (atlasKey && drawImage(ctx, app, atlasKey, dx, dy, dw, dh)) return true;
    const w0 = Number(img?.naturalWidth || img?.width || 0);
    const h0 = Number(img?.naturalHeight || img?.height || 0);
    if (img && w0 > 0 && h0 > 0) {
      ctx.drawImage(img, dx, dy, dw, dh);
      return true;
    }
    return false;
  }

  global.BCBSDCSpriteAtlas = Object.freeze({ version: ATLAS_VERSION, buildAtlases, drawImage, drawAsset });
  global.buildAtlases = buildAtlases;
})(window);
