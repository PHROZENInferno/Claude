/**
 * js/render/offscreen-cache.js
 * -----------------------------------------------------------------------------
 * 1.9.8 hotfix-r27: zentraler OffscreenCanvas-Cache fuer statische, oft
 * wiederverwendete Renderings (Menue-Button-Skins, Drop-Sprites, kleine
 * Glow-Decorations).
 *
 * Designziel:
 *   - Eine einzige Cache-Map mit LRU-Eviction, damit weder pro Subsystem
 *     eigene Caches herumliegen noch der Speicher auf Mobile explodiert.
 *   - Keys werden vom Aufrufer gebildet (z. B. `menu-btn|sub|active|240x44|dpr2`).
 *   - Cache liefert ein OffscreenCanvas (oder HTMLCanvas-Fallback) plus
 *     Logical-Dimension, sodass der Renderer mit ctx.drawImage(...) zeichnet.
 *
 * Public API (window.BCBSDCOffscreenCache):
 *   acquire(key, width, height, dpr?, painter?)  -> { canvas, logicalW, logicalH, dpr, hit }
 *   has(key)                                      -> bool
 *   invalidate(key)                               -> void
 *   invalidatePrefix(prefix)                      -> count
 *   clear()                                       -> void
 *   stats()                                       -> diagnostics
 *
 * Hinweis:
 *   - `painter` ist optional. Wenn gesetzt und der Eintrag neu/inval ist,
 *     wird painter(ctx, logicalW, logicalH) genau einmal aufgerufen.
 *   - Aufrufer, die nicht mit painter arbeiten, koennen den Canvas selbst
 *     bemalen und beim naechsten acquire den gleichen Eintrag wiederbekommen.
 */
(function attachOffscreenCache(global) {
  "use strict";

  const VERSION = "offscreen-cache-v1.9.8-r27";
  const MAX_ENTRIES = 64;       // LRU cap; tuned for mid-tier mobile.
  const MAX_PIXEL_AREA = 2048 * 2048; // hard cap per single cache entry.

  const STORE = new Map(); // insertion-ordered = LRU
  let hits = 0;
  let misses = 0;
  let evicted = 0;

  function createCanvas(realW, realH) {
    if (typeof OffscreenCanvas !== "undefined") {
      try { return new OffscreenCanvas(realW, realH); } catch (_) {}
    }
    if (global.document?.createElement) {
      const canvas = global.document.createElement("canvas");
      canvas.width = realW;
      canvas.height = realH;
      return canvas;
    }
    return null;
  }

  function ensureCtx(canvas) {
    if (!canvas?.getContext) return null;
    return canvas.getContext("2d", { alpha: true, desynchronized: true }) || canvas.getContext("2d");
  }

  function evictOldest() {
    const oldest = STORE.keys().next().value;
    if (oldest != null) {
      STORE.delete(oldest);
      evicted += 1;
    }
  }

  function acquire(key, width, height, dpr, painter) {
    const k = String(key || "");
    if (!k) return null;
    const w = Math.max(1, Math.round(Number(width) || 1));
    const h = Math.max(1, Math.round(Number(height) || 1));
    const d = Math.max(0.5, Math.min(4, Number(dpr) || 1));

    const realW = Math.max(1, Math.round(w * d));
    const realH = Math.max(1, Math.round(h * d));
    if (realW * realH > MAX_PIXEL_AREA) {
      // Caller asked for too big a target; skip caching and let them draw
      // directly into the main canvas.
      misses += 1;
      return null;
    }

    const existing = STORE.get(k);
    if (existing && existing.realW === realW && existing.realH === realH && existing.dpr === d) {
      // LRU touch.
      STORE.delete(k);
      STORE.set(k, existing);
      hits += 1;
      return { canvas: existing.canvas, logicalW: w, logicalH: h, dpr: d, hit: true };
    }

    while (STORE.size >= MAX_ENTRIES) evictOldest();

    const canvas = createCanvas(realW, realH);
    if (!canvas) {
      misses += 1;
      return null;
    }
    const ctx = ensureCtx(canvas);
    if (ctx && typeof ctx.setTransform === "function") {
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    if (ctx && typeof ctx.clearRect === "function") {
      ctx.clearRect(0, 0, w, h);
    }

    const entry = { canvas, realW, realH, dpr: d, logicalW: w, logicalH: h, ctx };
    STORE.set(k, entry);
    misses += 1;

    if (typeof painter === "function" && ctx) {
      try { painter(ctx, w, h); } catch (err) {
        try { global.BCBSDCConsole?.warn?.("[OffscreenCache] painter failed for", k, err); } catch (_) {}
      }
    }

    return { canvas, logicalW: w, logicalH: h, dpr: d, hit: false };
  }

  function has(key) { return STORE.has(String(key || "")); }

  function invalidate(key) {
    const k = String(key || "");
    if (STORE.delete(k)) evicted += 1;
  }

  function invalidatePrefix(prefix) {
    const p = String(prefix || "");
    if (!p) return 0;
    let n = 0;
    for (const k of Array.from(STORE.keys())) {
      if (k.startsWith(p)) {
        STORE.delete(k);
        n += 1;
        evicted += 1;
      }
    }
    return n;
  }

  function clear() {
    evicted += STORE.size;
    STORE.clear();
  }

  function stats() {
    return {
      VERSION,
      entries: STORE.size,
      maxEntries: MAX_ENTRIES,
      hits,
      misses,
      evicted,
      hitRate: (hits + misses) > 0 ? hits / (hits + misses) : 0
    };
  }

  global.BCBSDCOffscreenCache = Object.freeze({
    VERSION,
    acquire,
    has,
    invalidate,
    invalidatePrefix,
    clear,
    stats
  });
})(window);
