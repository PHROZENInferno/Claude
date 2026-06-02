/**
 * js/render/render-backend.js
 * -----------------------------------------------------------------------------
 * 1.9.8 hotfix-r28: Backend-Abstraction fuer Pixi <-> Canvas2D-Renderer.
 *
 * Ziel:
 *   - Ein einheitliches Backend-Interface, das sowohl der bestehende
 *     Canvas2D-Renderer als auch der neue Pixi-Stage-Renderer implementieren.
 *   - Die Migration laeuft Schicht fuer Schicht: erst HUD (r28), dann World
 *     (r29), dann Menues/Dialoge (r30), Cleanup (r31).
 *   - Der Canvas2D-Pfad bleibt der Default und der Fallback fuer Devices
 *     ohne WebGL2 oder fuer den Debug-Modus.
 *
 * Auswahl-Reihenfolge:
 *   1. URL-Parameter ?renderBackend=pixi|canvas2d
 *   2. window.BCBSDC_RENDER_BACKEND
 *   3. localStorage["bcbsdc_render_backend"]
 *   4. Auto-Detection (Pixi nur wenn WebGL2 und kein Low-Power-Profil)
 *   5. Fallback: canvas2d
 *
 * Public API (window.BCBSDCRenderBackend):
 *   detect()             - {webgl2, webgpu, pixiAvailable, lowPower}
 *   resolve(options?)    - "pixi" | "canvas2d"
 *   set(backend)         - setzt expliziten Override (persistiert)
 *   current()            - aktuell aktives Backend
 *   isPixi()/isCanvas2d()
 *   on(event, listener)  - 'change' Event bei Backend-Wechsel
 *   getCapabilities()    - {maxTextureSize, msaa, dpr, ...}
 *
 * Layer-Interface (Backend muss bereitstellen):
 *   backend.init(canvas, options) -> Promise<boolean>
 *   backend.beginFrame(app, time)
 *   backend.endFrame(app)
 *   backend.acquireLayer(id, options?) -> Layer (bg/world/hud/overlay)
 *   backend.resize(width, height, dpr)
 *   backend.destroy()
 *
 * Layer-Interface:
 *   layer.id, layer.kind, layer.visible
 *   layer.clear()
 *   layer.addChild(node) / removeChild(node)
 *   layer.setAlpha(alpha) / setBlendMode(mode)
 *
 * Backends registrieren sich via `registerBackend("pixi", factory)`. Wenn das
 * gewuenschte Backend nicht registriert ist, wird auf canvas2d zurueckgefallen.
 */
(function attachRenderBackend(global) {
  "use strict";

  const VERSION = "render-backend-v1.9.8-r28";
  const STORAGE_KEY = "bcbsdc_render_backend";
  const VALID_BACKENDS = ["pixi", "canvas2d"];
  const DEFAULT = "canvas2d";

  const registry = Object.create(null);
  const listeners = Object.create(null);
  let activeBackend = null;
  let activeInstance = null;
  let detectionCache = null;

  function emit(event, payload) {
    const arr = listeners[event];
    if (!arr) return;
    for (let i = 0; i < arr.length; i += 1) {
      try { arr[i](payload); } catch (_) {}
    }
  }

  function on(event, fn) {
    if (typeof fn !== "function") return () => {};
    (listeners[event] = listeners[event] || []).push(fn);
    return () => {
      const arr = listeners[event];
      if (!arr) return;
      const idx = arr.indexOf(fn);
      if (idx >= 0) arr.splice(idx, 1);
    };
  }

  function detectWebGL2() {
    try {
      const canvas = global.document?.createElement?.("canvas");
      if (!canvas) return false;
      const gl = canvas.getContext("webgl2") || canvas.getContext("experimental-webgl2");
      return !!gl;
    } catch (_) {
      return false;
    }
  }

  function detectWebGPU() {
    return !!(global.navigator && global.navigator.gpu);
  }

  function detectPixi() {
    return !!(global.PIXI && (global.PIXI.Application || global.PIXI.Container));
  }

  function detectLowPower() {
    // Heuristik: <4 GB RAM oder weniger als 4 logische Cores → low-power
    const nav = global.navigator;
    if (!nav) return false;
    if (Number(nav.deviceMemory) > 0 && Number(nav.deviceMemory) < 4) return true;
    if (Number(nav.hardwareConcurrency) > 0 && Number(nav.hardwareConcurrency) < 4) return true;
    return false;
  }

  function detect() {
    if (detectionCache) return detectionCache;
    detectionCache = Object.freeze({
      webgl2: detectWebGL2(),
      webgpu: detectWebGPU(),
      pixiAvailable: detectPixi(),
      lowPower: detectLowPower(),
      dpr: Math.max(0.5, Math.min(4, Number(global.devicePixelRatio) || 1))
    });
    return detectionCache;
  }

  function readUrlParam() {
    try {
      const params = new URLSearchParams(global.location?.search || "");
      const v = (params.get("renderBackend") || "").toLowerCase();
      return VALID_BACKENDS.includes(v) ? v : null;
    } catch (_) { return null; }
  }

  function readWindowOverride() {
    const v = String(global.BCBSDC_RENDER_BACKEND || "").toLowerCase();
    return VALID_BACKENDS.includes(v) ? v : null;
  }

  function readStorage() {
    try {
      const v = String(global.localStorage?.getItem?.(STORAGE_KEY) || "").toLowerCase();
      return VALID_BACKENDS.includes(v) ? v : null;
    } catch (_) { return null; }
  }

  function persist(value) {
    try { global.localStorage?.setItem?.(STORAGE_KEY, value); } catch (_) {}
  }

  function resolve(options = {}) {
    const fromUrl = readUrlParam();
    if (fromUrl) return fromUrl;
    const fromWindow = readWindowOverride();
    if (fromWindow) return fromWindow;
    const fromStorage = readStorage();
    if (fromStorage) return fromStorage;
    // Auto-detect: pick Pixi only when registered AND WebGL2 available AND not low-power.
    const cap = detect();
    if (options.preferPixi && registry.pixi && cap.pixiAvailable && cap.webgl2 && !cap.lowPower) {
      return "pixi";
    }
    return DEFAULT;
  }

  function set(backend) {
    const next = String(backend || "").toLowerCase();
    if (!VALID_BACKENDS.includes(next)) return false;
    const previous = activeBackend;
    activeBackend = next;
    persist(next);
    if (previous && previous !== next) {
      emit("change", { from: previous, to: next });
    }
    return true;
  }

  function current() {
    return activeBackend || DEFAULT;
  }

  function registerBackend(name, factory) {
    const key = String(name || "").toLowerCase();
    if (!VALID_BACKENDS.includes(key)) return false;
    registry[key] = factory;
    return true;
  }

  function createInstance(name) {
    const key = String(name || "").toLowerCase();
    const factory = registry[key];
    if (typeof factory !== "function") return null;
    try { return factory(); } catch (err) {
      try { global.BCBSDCConsole?.warn?.("[RenderBackend] factory failed for", key, err); } catch (_) {}
      return null;
    }
  }

  function getInstance() { return activeInstance; }

  function setInstance(instance) {
    activeInstance = instance || null;
    return activeInstance;
  }

  function getCapabilities() {
    const cap = detect();
    return {
      backend: current(),
      ...cap
    };
  }

  global.BCBSDCRenderBackend = Object.freeze({
    VERSION,
    VALID_BACKENDS: Object.freeze(VALID_BACKENDS.slice()),
    DEFAULT,
    STORAGE_KEY,
    detect,
    resolve,
    set,
    current,
    isPixi: () => current() === "pixi",
    isCanvas2d: () => current() === "canvas2d",
    on,
    registerBackend,
    createInstance,
    getInstance,
    setInstance,
    getCapabilities
  });

  // Initial resolution (Auto). preferPixi=true: wenn alle Voraussetzungen passen,
  // wird Pixi aktiviert; sonst bleibt canvas2d aktiv. Der eigentliche Init
  // passiert spaeter ueber backend.init() im Renderer.
  activeBackend = resolve({ preferPixi: true });
})(window);
