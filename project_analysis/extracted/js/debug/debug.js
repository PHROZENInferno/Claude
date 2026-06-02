/**
 * debug.js
 * -----------------------------------------------------------------------------
 * Kompatibilitaets-Fassade fuer den gesplitteten Debug-Stack.
 *
 * Laedt keine Fachlogik mehr direkt, sondern verbindet die in debug-core,
 * debug-ui-editor, debug-persistence, debug-audio, debug-tools und
 * debug-overlay definierten Funktionen zur historischen window.BudDebug API.
 */
(() => {
  "use strict";

/**
 * ---------------------------------------------------------------------------
 * INSTALL
 * ---------------------------------------------------------------------------
 */

function install(app) {
  if (!app || !app.state) {
    window.BCBSDCConsole.warn("[BudDebug] install(app) needs app.state");
    return false;
  }

  initState(app.state);

  const canvas = getCanvas(app);

  if (!canvas) {
    window.BCBSDCConsole.warn("[BudDebug] install(app) could not find canvas");
  } else if (!app.canvas) {
    /**
     * Wichtig:
     * Viele Module erwarten app.canvas.
     * Wenn nur app.renderer.canvas existiert, spiegeln wir es.
     */
    app.canvas = canvas;
  }

  if (app[DEBUG_INSTALL_MARK]) return true;

  app[DEBUG_INSTALL_MARK] = true;

  /**
   * Capture-Phase, damit F3-F8/ALT+P vor anderen Game-Hooks greifen.
   */
  window.addEventListener(
    "keydown",
    (ev) => {
      handleKeyDown(ev, app);
    },
    true
  );

  const pointerTarget = canvas || window;

  pointerTarget.addEventListener(
    "pointerdown",
    (ev) => {
      const p = canvasPointFromEvent(app, ev);

      if (handlePointerDown(app, p.x, p.y, ev)) {
        ev.preventDefault();

        try {
          pointerTarget.setPointerCapture?.(ev.pointerId);
        } catch (_) {}
      }
    },
    true
  );

  pointerTarget.addEventListener(
    "pointermove",
    (ev) => {
      const p = canvasPointFromEvent(app, ev);

      if (handlePointerMove(app, p.x, p.y, ev)) {
        ev.preventDefault();
      }
    },
    true
  );

  pointerTarget.addEventListener(
    "pointerup",
    (ev) => {
      if (handlePointerUp(app)) {
        ev.preventDefault();
      }
    },
    true
  );

  pointerTarget.addEventListener(
    "pointercancel",
    () => {
      handlePointerUp(app);
    },
    true
  );

  setStatus(app, "BudDebug installed", "ok");

  return true;
}

/**
 * ---------------------------------------------------------------------------
 * GLOBAL EXPORT
 * ---------------------------------------------------------------------------
 */

window.BudDebug = {
  initState,
  updateFrameStats,
  drawOverlay,
  install,

  isOfflineDebugMode,
  createBootDebug,
  isTrustedDebugRuntime,

  collectUiRects,
  saveUiLayout,
  loadUiLayout,
  exportUiLayout,
  importUiLayoutFromFile,
  loadProjectLayout,
  applyUiLayout,
  serializeUiLayout,
  serializeUiElements,
  buildProjectConfigFromRuntime,
  saveProjectConfig,
  loadProjectConfig,
  applyProjectConfig,
  applyUiElements,

  setStatus,
  updateStatusBox,

  toggleDebugFreeze,
  setDebugFrozen,

  toggleCurrentSfx,
  stopCurrentSfx,
  callSfx,

  debugSpawn,
  debugPlayFx,
  clearParticles,

  addDebugButton,
  addDebugFrame,
  addDebugBackground,

  toggleToolPalette,
  getActiveDebugTools,
  runToolAction,

  handleKeyDown,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp
};

/**
 * ---------------------------------------------------------------------------
 * AUTO INSTALL
 * ---------------------------------------------------------------------------
 * Installiert BudDebug automatisch, sobald app + state + canvas vorhanden sind.
 *
 * Unterstützt:
 * - window.app
 * - window.App
 * - window.BudApp
 * - window.GameApp
 *
 * Canvas wird akzeptiert über:
 * - app.canvas
 * - app.renderer.canvas
 * - document.getElementById("gameCanvas")
 */

function autoInstallWhenReady() {
  const tryInstall = () => {
    const app =
      window.app ||
      window.App ||
      window.BudApp ||
      window.GameApp ||
      null;

    if (!app?.state) {
      return false;
    }

    const canvas =
      app.canvas ||
      app.renderer?.canvas ||
      document.getElementById("gameCanvas");

    if (!canvas) {
      return false;
    }

    if (!app.canvas) {
      app.canvas = canvas;
    }

    if (app[DEBUG_INSTALL_MARK] || app.state.__budDebugInstalled) {
      return true;
    }

    window.BudDebug.install(app);
    app.state.__budDebugInstalled = true;

    window.BCBSDCConsole.log("[BudDebug] auto-installed");

    return true;
  };

  if (tryInstall()) return;

  let tries = 0;

  const timer = setInterval(() => {
    tries += 1;

    if (tryInstall() || tries > 120) {
      clearInterval(timer);
    }
  }, 250);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", autoInstallWhenReady);
} else {
  autoInstallWhenReady();
}

})();
