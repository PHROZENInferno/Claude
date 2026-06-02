/**
 * js/render/pixi-assets-bridge.js
 * -----------------------------------------------------------------------------
 * 1.9.8 hotfix-r28: Asset-Pipeline-Bridge zwischen dem bestehenden Asset-
 * Loader (window.Data.loadImagesQueued etc.) und PIXI.Texture-Cache.
 *
 * Gleichzeitig integriert das Modul den prebuilt sprite-atlas (r27) so, dass
 * Pixi-Renderer prebuilt Atlanten genauso einfach nutzen koennen wie
 * einzelne PNG-Texturen.
 *
 * Public API (window.BCBSDCPixiAssets):
 *   getTexture(key)            -> PIXI.Texture | null
 *   getTextureFromImage(img)   -> PIXI.Texture | null
 *   getTextureForAsset(path)   -> PIXI.Texture | null  (loader-Asset-Pfad)
 *   getAtlasFrame(key)         -> { texture, region, sourceSize } | null
 *   register(key, image)       -> PIXI.Texture
 *   isAvailable()              -> bool
 *   stats()
 *
 * Implementierungsdetails:
 *   - Sobald ein Image-Objekt geladen ist (via Data.loadImagesQueued), kann
 *     diese Bridge eine PIXI.Texture aus diesem HTMLImageElement erzeugen.
 *   - Wird ein Asset-Pfad angefragt, prueft die Bridge zuerst den prebuilt-
 *     Atlas (sprite-atlas-prebuilt). Liefert dieser einen Frame, wird daraus
 *     eine PIXI.Texture mit korrekter Region erzeugt und gecached.
 *   - Fallback: HTMLImage aus dem bestehenden Asset-Cache laden.
 */
(function attachPixiAssetsBridge(global) {
  "use strict";

  const VERSION = "pixi-assets-bridge-v1.9.8-r28";

  // Cache: stable-key -> PIXI.Texture
  const textureCache = new Map();
  // Cache: image-element -> PIXI.Texture (WeakMap so GC works for unreferenced images)
  const imageTextureCache = typeof WeakMap === "function" ? new WeakMap() : null;
  // Atlas frames already wrapped into PIXI.Textures
  const atlasFrameCache = new Map();

  function pixiAvailable() {
    return !!(global.PIXI && global.PIXI.Texture);
  }

  function basePath(path) {
    return String(path || "").replace(/\?.*$/, "").replace(/^\.+\//, "");
  }

  function getTextureFromImage(img, key) {
    if (!pixiAvailable() || !img) return null;
    if (imageTextureCache && imageTextureCache.has(img)) {
      return imageTextureCache.get(img);
    }
    try {
      const PIXI = global.PIXI;
      const baseTex = PIXI.BaseTexture?.from?.(img) || PIXI.Texture?.from?.(img)?.baseTexture;
      const texture = baseTex ? new PIXI.Texture(baseTex) : PIXI.Texture.from(img);
      if (imageTextureCache) imageTextureCache.set(img, texture);
      if (key) textureCache.set(String(key), texture);
      return texture;
    } catch (err) {
      try { global.BCBSDCConsole?.warn?.("[PixiAssetsBridge] texture from image failed:", err); } catch (_) {}
      return null;
    }
  }

  function getAtlasFrame(key) {
    if (!pixiAvailable()) return null;
    const cacheKey = String(key || "");
    if (atlasFrameCache.has(cacheKey)) return atlasFrameCache.get(cacheKey);
    const atlas = global.BCBSDCAtlasPrebuilt;
    if (!atlas?.getFrame) return null;
    const frame = atlas.getFrame(cacheKey);
    if (!frame || !frame.source) return null;
    try {
      const PIXI = global.PIXI;
      const baseTex = PIXI.BaseTexture?.from?.(frame.source) || PIXI.Texture?.from?.(frame.source)?.baseTexture;
      const region = new PIXI.Rectangle(frame.region.x, frame.region.y, frame.region.w, frame.region.h);
      const texture = baseTex ? new PIXI.Texture(baseTex, region) : null;
      const entry = texture ? { texture, region: frame.region, sourceSize: frame.sourceSize } : null;
      if (entry) atlasFrameCache.set(cacheKey, entry);
      return entry;
    } catch (err) {
      try { global.BCBSDCConsole?.warn?.("[PixiAssetsBridge] atlas frame wrap failed:", err); } catch (_) {}
      return null;
    }
  }

  function getTexture(key) {
    if (!pixiAvailable()) return null;
    const k = String(key || "");
    if (textureCache.has(k)) return textureCache.get(k);
    const frame = getAtlasFrame(k);
    if (frame?.texture) return frame.texture;
    return null;
  }

  function register(key, image) {
    if (!pixiAvailable() || !image) return null;
    const k = String(key || "");
    const tex = getTextureFromImage(image, k);
    if (tex) textureCache.set(k, tex);
    return tex;
  }

  function getTextureForAsset(path) {
    if (!pixiAvailable()) return null;
    const key = basePath(path);
    if (!key) return null;

    // Try direct cache.
    if (textureCache.has(key)) return textureCache.get(key);

    // Try prebuilt atlas.
    const frame = getAtlasFrame(key);
    if (frame?.texture) {
      textureCache.set(key, frame.texture);
      return frame.texture;
    }

    // Try the existing asset cache: Data.imageRegistry / Content.* — we look
    // for any object exposing an HTMLImageElement keyed by the path.
    const candidates = [];
    if (global.Data?.imageRegistry?.[key]) candidates.push(global.Data.imageRegistry[key]);
    if (global.Data?.images?.[key]) candidates.push(global.Data.images[key]);
    if (global.BCBSDC_IMAGE_CACHE?.[key]) candidates.push(global.BCBSDC_IMAGE_CACHE[key]);

    for (const img of candidates) {
      if (img && (img instanceof global.Image || img.tagName === "IMG")) {
        const tex = getTextureFromImage(img, key);
        if (tex) return tex;
      }
    }
    return null;
  }

  function isAvailable() {
    return pixiAvailable();
  }

  function stats() {
    return {
      VERSION,
      pixiAvailable: pixiAvailable(),
      textureCount: textureCache.size,
      atlasFrameCount: atlasFrameCache.size
    };
  }

  global.BCBSDCPixiAssets = Object.freeze({
    VERSION,
    getTexture,
    getTextureFromImage,
    getTextureForAsset,
    getAtlasFrame,
    register,
    isAvailable,
    stats
  });
})(window);
