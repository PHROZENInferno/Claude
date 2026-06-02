/**
 * js/render/dirty-tracker.js
 * -----------------------------------------------------------------------------
 * 1.9.8 hotfix-r27: Dirty-Region-Tracker fuer Canvas2D-Rendering.
 *
 * Idee:
 * - Statische Screens (Menue, Game-Over, Settings) rendern oft komplett neu,
 *   obwohl nichts auf dem Canvas wirklich aktualisiert wurde.
 * - Der Tracker erlaubt es, pro Frame "dirty rects" zu markieren und am
 *   Ende des Frames eine konsolidierte Union zu liefern.
 * - Renderer und Screen-Code koennen optional pruefen, ob die Frame
 *   ueberhaupt etwas zu rendern hat (`hasDirty()`) und somit Full-Clear+
 *   Vollredraw ueberspringen.
 *
 * Public API (window.BCBSDCDirtyTracker):
 *   beginFrame(reason?)       - reset internen Frame-State
 *   mark(x, y, w, h)          - Region als dirty markieren
 *   markFullViewport()        - Region = gesamter sichtbarer Bereich
 *   markRect(rect)            - Convenience fuer {x,y,w,h}
 *   markRectsFor(list)        - Convenience fuer Array von Rects
 *   hasDirty()                - bool: gibt es mind. ein dirty rect?
 *   getDirtyUnion()           - liefert konsolidierte Bounding-Box oder null
 *   getDirtyList()            - liefert Liste der Einzel-Rects (Kopie)
 *   endFrame()                - Frame abschliessen, dirty-Liste leeren
 *   forceFullFrame()          - signalisiert: naechster Frame muss komplett neu
 *
 * Hinweis:
 * - Die Bewegung-Logik (Player, Enemies, Drops) ruft im Active-Gameplay
 *   markFullViewport() auf, weil alles bewegt sich. Der Tracker spart daher
 *   *aktuell* nur Frames in statischen UI-Szenen ein.
 * - Spaeter koennen Entities ihre alte+neue BBox markieren und der Renderer
 *   nur jene Regionen neu rendern. Stub-API ist dafuer designed.
 */
(function attachDirtyTracker(global) {
  "use strict";

  const MAX_RECTS = 128;
  let frameRects = [];
  let frameDirty = false;
  let fullFramePending = true;
  let frameId = 0;
  let lastReason = "";

  function clamp(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function beginFrame(reason) {
    frameId += 1;
    lastReason = reason ? String(reason) : "";
    frameRects.length = 0;
    frameDirty = false;
    // The first frame after construction must always render fully.
    // Same applies after forceFullFrame() was called.
  }

  function mark(x, y, w, h) {
    const xv = clamp(x);
    const yv = clamp(y);
    const wv = clamp(w);
    const hv = clamp(h);
    if (wv <= 0 || hv <= 0) return;
    if (frameRects.length >= MAX_RECTS) {
      // Cap to bounding box to keep memory and union cost bounded.
      const u = computeUnion(frameRects);
      frameRects.length = 0;
      if (u) frameRects.push(u);
    }
    frameRects.push({ x: xv, y: yv, w: wv, h: hv });
    frameDirty = true;
  }

  function markRect(rect) {
    if (!rect) return;
    mark(rect.x, rect.y, rect.w, rect.h);
  }

  function markRectsFor(list) {
    if (!Array.isArray(list)) return;
    for (let i = 0; i < list.length; i += 1) markRect(list[i]);
  }

  function markFullViewport() {
    fullFramePending = true;
    frameDirty = true;
  }

  function forceFullFrame() {
    fullFramePending = true;
    frameDirty = true;
  }

  function hasDirty() {
    return frameDirty || fullFramePending;
  }

  function isFullFramePending() {
    return fullFramePending;
  }

  function computeUnion(rects) {
    if (!rects || !rects.length) return null;
    let x1 = Infinity;
    let y1 = Infinity;
    let x2 = -Infinity;
    let y2 = -Infinity;
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      if (!r) continue;
      if (r.x < x1) x1 = r.x;
      if (r.y < y1) y1 = r.y;
      if (r.x + r.w > x2) x2 = r.x + r.w;
      if (r.y + r.h > y2) y2 = r.y + r.h;
    }
    if (!Number.isFinite(x1) || !Number.isFinite(y1)) return null;
    return { x: x1, y: y1, w: Math.max(0, x2 - x1), h: Math.max(0, y2 - y1) };
  }

  function getDirtyUnion() {
    if (fullFramePending) return null; // "null" hint = full viewport
    return computeUnion(frameRects);
  }

  function getDirtyList() {
    return frameRects.slice();
  }

  function endFrame() {
    fullFramePending = false;
    frameRects.length = 0;
    frameDirty = false;
  }

  function stats() {
    return {
      frameId,
      lastReason,
      rectCount: frameRects.length,
      fullFramePending,
      dirty: frameDirty
    };
  }

  global.BCBSDCDirtyTracker = Object.freeze({
    VERSION: "dirty-tracker-v1.9.8-r27",
    beginFrame,
    mark,
    markRect,
    markRectsFor,
    markFullViewport,
    forceFullFrame,
    hasDirty,
    isFullFramePending,
    getDirtyUnion,
    getDirtyList,
    endFrame,
    stats
  });
})(window);
