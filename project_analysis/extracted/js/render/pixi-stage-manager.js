/**
 * js/render/pixi-stage-manager.js
 * -----------------------------------------------------------------------------
 * 1.9.8 hotfix-r28: Layer-Stage-Manager fuer die Pixi-Migration.
 *
 * Konzept:
 *   Vier voneinander getrennte Pixi-Container, die in einer festen Z-Order
 *   gerendert werden:
 *
 *     [BG]      Hintergrund / Parallax (lowest)
 *     [WORLD]   Gameplay-Sprites (player, drones, enemies, drops, projectiles)
 *     [HUD]     Heads-Up-Display (Panels, Text, Lebensanzeige, Combo)
 *     [OVERLAY] Modale Dialoge, Pause-Screen, Game-Over (highest)
 *
 *   Jeder Layer ist ein PIXI.Container mit `sortableChildren = true`, so dass
 *   einzelne Children ihren eigenen `zIndex` setzen koennen, ohne den Layer
 *   selbst zu verschieben.
 *
 *   Das bestehende `pixi-vfx-layer.js` bleibt fuer VFX-Effekte erhalten und
 *   wird NICHT angefasst — der Stage-Manager arbeitet daneben.
 *
 * Public API (window.BCBSDCPixiStageManager):
 *   init(canvas?, options?) -> Promise<boolean>
 *   isReady()               -> bool
 *   getApp()                -> PIXI.Application | null
 *   getLayer(id)            -> PIXI.Container | null  (id: bg|world|hud|overlay)
 *   getStage()              -> PIXI.Container | null
 *   resize(w, h, dpr)
 *   clear(layerId)          -> entfernt alle Children im Layer
 *   destroy()
 *   stats()
 *
 * Layer-ID-Konstanten: LAYER.BG, LAYER.WORLD, LAYER.HUD, LAYER.OVERLAY
 *
 * Hinweis:
 *   - Die echte Game-Logik verwendet weiterhin den bestehenden Canvas2D-
 *     Renderer. Erst wenn `BCBSDCRenderBackend.isPixi()` true ist UND die
 *     jeweilige Schicht migriert wurde (r28: HUD; r29: World; r30: Overlay),
 *     uebernimmt der Pixi-Layer das Rendering dieser Schicht.
 *   - Der Stage-Manager kann auch parallel zum Canvas2D-Renderer laufen
 *     (z. B. nur HUD auf Pixi, Rest auf Canvas2D), weil die Layer-Canvas
 *     ueber dem Game-Canvas via DOM-Z-Index positioniert wird.
 */
(function attachPixiStageManager(global) {
  "use strict";

  const VERSION = "pixi-stage-v1.9.8-r28";
  const STAGE_CANVAS_ID = "pixiStageCanvas";

  const LAYER = Object.freeze({
    BG: "bg",
    WORLD: "world",
    HUD: "hud",
    OVERLAY: "overlay"
  });

  const LAYER_ORDER = [LAYER.BG, LAYER.WORLD, LAYER.HUD, LAYER.OVERLAY];

  const state = {
    initializing: false,
    ready: false,
    failed: false,
    reason: "not-started",
    pixiVersion: "",
    app: null,
    canvas: null,
    stage: null,
    layers: Object.create(null), // id -> PIXI.Container
    width: 0,
    height: 0,
    dpr: 1
  };

  function supportsPixi() {
    return !!(global.PIXI && global.PIXI.Application);
  }

  function ensureCanvas(mainCanvas, options) {
    let canvas = global.document?.getElementById?.(STAGE_CANVAS_ID);
    if (!canvas) {
      canvas = global.document?.createElement?.("canvas");
      if (!canvas) return null;
      canvas.id = STAGE_CANVAS_ID;
      canvas.setAttribute?.("aria-hidden", "true");
      const parent = mainCanvas?.parentNode || global.document?.body;
      if (parent) {
        // Place the stage canvas AFTER the VFX layer so we are on top, but
        // BEFORE any DOM overlays (which use --bc-z-dom-input and above).
        if (mainCanvas?.nextSibling) {
          parent.insertBefore(canvas, mainCanvas.nextSibling.nextSibling || null);
        } else {
          parent.appendChild(canvas);
        }
      }
    }
    const style = canvas.style || (canvas.style = {});
    style.position = "fixed";
    style.inset = "0";
    style.width = "100%";
    style.height = "100%";
    // Pointer events go to the underlying canvas; the Pixi stage is visual only
    // for now. r30 will wire interactive events for menus/dialogs.
    style.pointerEvents = "none";
    style.touchAction = "none";
    // z-index: above pixi-vfx (5), below DOM inputs (50).
    style.zIndex = String(options?.zIndex ?? 8);
    return canvas;
  }

  function buildLayers(stage) {
    const PIXI = global.PIXI;
    const layers = Object.create(null);
    for (let i = 0; i < LAYER_ORDER.length; i += 1) {
      const id = LAYER_ORDER[i];
      const container = new PIXI.Container();
      container.name = "layer:" + id;
      container.sortableChildren = true;
      container.zIndex = i;
      // Keep layers visible-by-default; subsystems toggle .visible.
      container.visible = true;
      stage.addChild(container);
      layers[id] = container;
    }
    stage.sortChildren?.();
    return layers;
  }

  async function init(mainCanvas, options = {}) {
    if (state.ready || state.initializing) return state.ready;
    state.initializing = true;
    state.reason = "initializing";
    try {
      if (!supportsPixi()) {
        state.reason = "PIXI global missing";
        state.failed = true;
        return false;
      }
      const PIXI = global.PIXI;
      const canvas = ensureCanvas(mainCanvas, options);
      if (!canvas) {
        state.reason = "canvas creation failed";
        state.failed = true;
        return false;
      }
      const dpr = Math.max(0.5, Math.min(4, Number(options.dpr) || Number(global.devicePixelRatio) || 1));
      const width = Math.max(1, Number(options.width) || mainCanvas?.clientWidth || global.innerWidth || 1280);
      const height = Math.max(1, Number(options.height) || mainCanvas?.clientHeight || global.innerHeight || 720);

      const app = new PIXI.Application({
        view: canvas,
        width,
        height,
        resolution: dpr,
        autoDensity: true,
        backgroundAlpha: 0,
        antialias: !!options.antialias,
        powerPreference: options.powerPreference || "default",
        preserveDrawingBuffer: false,
        clearBeforeRender: true
      });
      app.ticker.autoStart = false;
      app.ticker.stop();

      // Build the four primary layers.
      const stage = app.stage;
      stage.sortableChildren = true;
      const layers = buildLayers(stage);

      Object.assign(state, {
        ready: true,
        failed: false,
        reason: "ok",
        pixiVersion: String(PIXI.VERSION || PIXI.version || ""),
        app,
        canvas,
        stage,
        layers,
        width,
        height,
        dpr,
        initializing: false
      });
      return true;
    } catch (err) {
      state.failed = true;
      state.initializing = false;
      state.reason = "init error: " + String(err?.message || err);
      try { global.BCBSDCConsole?.warn?.("[PixiStageManager] init failed:", err); } catch (_) {}
      return false;
    }
  }

  function isReady() { return state.ready && !state.failed; }
  function getApp() { return state.app; }
  function getStage() { return state.stage; }
  function getLayer(id) { return state.layers[id] || null; }

  function resize(width, height, dpr) {
    if (!state.ready || !state.app) return;
    const w = Math.max(1, Number(width) || state.width);
    const h = Math.max(1, Number(height) || state.height);
    const d = Math.max(0.5, Math.min(4, Number(dpr) || state.dpr));
    if (w === state.width && h === state.height && d === state.dpr) return;
    state.width = w;
    state.height = h;
    state.dpr = d;
    try {
      if (state.app.renderer?.resolution !== d && state.app.renderer) {
        state.app.renderer.resolution = d;
      }
      state.app.renderer?.resize?.(w, h);
    } catch (err) {
      try { global.BCBSDCConsole?.warn?.("[PixiStageManager] resize failed:", err); } catch (_) {}
    }
  }

  /**
   * Frame-Lifecycle: subsystems pruefen vor jedem Frame, ob die Stage bereit
   * ist, mutieren ihre Layer-Children, dann rufen wir render() einmal pro
   * Frame ueber den Pixi-Renderer (nicht ueber ticker.update – Spielelogik
   * steuert den Tick).
   */
  function render() {
    if (!state.ready || !state.app) return;
    try { state.app.renderer.render(state.stage); } catch (err) {
      try { global.BCBSDCConsole?.warn?.("[PixiStageManager] render failed:", err); } catch (_) {}
    }
  }

  function clear(layerId) {
    const layer = state.layers[layerId];
    if (!layer) return 0;
    const n = layer.children?.length || 0;
    layer.removeChildren?.();
    return n;
  }

  function destroy() {
    try { state.app?.destroy?.(true, { children: true, texture: false, baseTexture: false }); } catch (_) {}
    state.app = null;
    state.canvas = null;
    state.stage = null;
    state.layers = Object.create(null);
    state.ready = false;
    state.initializing = false;
    state.reason = "destroyed";
  }

  function stats() {
    return {
      VERSION,
      ready: state.ready,
      failed: state.failed,
      reason: state.reason,
      pixiVersion: state.pixiVersion,
      width: state.width,
      height: state.height,
      dpr: state.dpr,
      layerCounts: LAYER_ORDER.reduce((acc, id) => {
        const l = state.layers[id];
        acc[id] = l?.children?.length || 0;
        return acc;
      }, {})
    };
  }

  global.BCBSDCPixiStageManager = Object.freeze({
    VERSION,
    LAYER,
    LAYER_ORDER: Object.freeze(LAYER_ORDER.slice()),
    init,
    isReady,
    getApp,
    getStage,
    getLayer,
    resize,
    render,
    clear,
    destroy,
    stats
  });

  // 1.9.8 hotfix-r28: Register the Pixi-backed renderer-backend lazily so
  // BCBSDCRenderBackend.resolve() can decide whether to activate Pixi when
  // detection finds WebGL2 + Pixi vendor loaded + not low-power.
  if (global.BCBSDCRenderBackend?.registerBackend) {
    global.BCBSDCRenderBackend.registerBackend("pixi", () => ({
      id: "pixi",
      init: (canvas, options) => init(canvas, options),
      beginFrame: () => {},
      endFrame: () => { try { render(); } catch (_) {} },
      acquireLayer: (id) => getLayer(id),
      resize: (w, h, dpr) => resize(w, h, dpr),
      destroy: () => destroy(),
      stats: () => stats()
    }));
  }
})(window);
