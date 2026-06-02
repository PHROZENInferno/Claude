// game/game.js
// Phase 5: Boot facade. Runtime helpers live in run-state/game-settings/progression/game-loop.
/**
 * =============================================================================
 * ZENTRALE TUNING-/SCHALTWERTE
 * =============================================================================
 * Alle sensiblen Einstelloptionen für Steuerung, PlayRect und Pod-Feel.
 *
 * Vorteil:
 * - Keine verstreuten "Magic Numbers" im Code.
 * - Pod-Feeling kann sauber feinjustiert werden.
 * - Maus, Touch und Tastatur bleiben identisch gekoppelt.
 */
const GAME_TUNING = window.CONFIG?.GAMEPLAY || {
  podControl: {
    desktopNetFollowGain: 170,
    mobileNetFollowGain: 165,
    velocityToAngle: 1900,
    angleMax: 0.18,
    angleSpring: 14,
    angleDamping: 14,
    stopVelocityThreshold: 28,
    stopAngleThreshold: 0.035,
    stopAngVelBrake: 34,
    stopAngleBrake: 26,
    meshLagFollow: 8.5
  },
  playRectInset: { x: 0.06, y: 0.08 }
};


const runtime = window.BCBSDCGameRuntime = window.BCBSDCGameRuntime || {};
runtime.GAME_TUNING = GAME_TUNING;

/**
 * =============================================================================
 * ZENTRALER APP-STATE
 * =============================================================================
 * Dieser State ist die gemeinsame Datenquelle für:
 * - Renderer
 * - Systems
 * - UI
 * - Input
 * - Audio
 */
const app = window.BCBSDCAppState || (window.createBCBSDCAppState ? window.createBCBSDCAppState() : {});
window.BCBSDCAppState = app;
window.app = app;
window.BCBSDC_APP = app;


if (window.BudDebug) {  BudDebug.initState(app.state);}
if (window.BudSecurity) {  BudSecurity.applySecurity(app);}

// Debug nur in expliziten Debug-Builds aktivieren.
// Publish-Builds laden debug.js gar nicht und bleiben dadurch ohne Debug-HUD/Editor/Hotkeys.
app.state.debugMode = !!window.BCBSDC_DEBUG && !!window.BudSecurity?.isDebugAllowed?.();

runtime.app = app;
window.BCBSDCGameCore?.ensure?.(app);
window.Systems?.registerRuntimeSystems?.(app);
window.BCBSDCQualityProfile?.markDirty?.(app, "boot");
window.BCBSDCQualityProfile?.apply?.(app, { reason: "boot" });

let renderer;
runtime.renderer = renderer;

async function preloadGateButtons(app) {
  if (!window.BudDualIrisGateCache) {
    updateTask(app, "gates", 1, "Gate Buttons skipped");
    return;
  }

  const MAX_SCALE = 2.0;
  const PAD_RATIO = 0.5;

  const allButtons = [];

  /**
   * ---------------------------------------------------------------------------
   * CONFIG / LAYOUT HOLEN
   * ---------------------------------------------------------------------------
   * CONFIG.MENU ist jetzt die zentrale Quelle für Menüinhalt.
   */
  const menu = window.CONFIG?.MENU || {};
  const layout = window.CONFIG?.UI_LAYOUT || {};

  const defaults = menu.buttonDefaults || {};
  const menuLayout = layout.menu || {};
  const submenuLayout = layout.submenu || {};
  const backLayout = layout.backButton || {};
  const startLayout = layout.startButton || {};

  /**
   * ---------------------------------------------------------------------------
   * BASISGRÖSSEN BESTIMMEN
   * ---------------------------------------------------------------------------
   * Für den Cache brauchen wir keine exakte aktuelle x/y-Position,
   * sondern eine ausreichend große Skin-Textur.
   *
   * Falls UI.updateLayout() schon gelaufen ist, nehmen wir echte UI-Größen.
   * Sonst fallen wir auf CONFIG-Werte zurück.
   */
  const titleW =
    UI.titleButtons?.[0]?.w ||
    defaults.w ||
    620;

  const titleH =
    UI.titleButtons?.[0]?.h ||
    defaults.h ||
    190;

  /**
   * Submenu-Skins werden in derselben Groesse wie Title-Menue-Skins gecached.
   */
  const playSubW = titleW;
  const playSubH = titleH;

  /**
   * ---------------------------------------------------------------------------
   * INTRO STARTBUTTON
   * ---------------------------------------------------------------------------
   */
  if (menu.startButton?.gateId || UI.startButton?.gateId) {
    allButtons.push({
      id: menu.startButton?.id || UI.startButton?.id || "start:start",
      gateId: menu.startButton?.gateId || UI.startButton?.gateId || "intro_start",
      label: menu.startButton?.label || UI.startButton?.label || "Start Game",
      w: menu.startButton?.w || startLayout.w || UI.startButton?.w || 260,
      h: menu.startButton?.h || startLayout.h || UI.startButton?.h || 24
    });
  }

  /**
   * ---------------------------------------------------------------------------
   * HAUPTMENÜ-BUTTONS AUS CONFIG.MENU.main
   * ---------------------------------------------------------------------------
   */
  for (const entry of menu.main || []) {
    allButtons.push({
      id: `title:${entry.key}`,
      gateId: entry.gateId || `menu_${entry.key}`,
      label: entry.label || String(entry.key || "").toUpperCase(),
      w: titleW,
      h: titleH
    });
  }

  /**
   * ---------------------------------------------------------------------------
   * BACKBUTTON
   * ---------------------------------------------------------------------------
   */
  if (menu.backButton?.gateId || UI.backButton?.gateId) {
    allButtons.push({
      id: menu.backButton?.id || UI.backButton?.id || "screen:back",
      gateId: menu.backButton?.gateId || UI.backButton?.gateId || "menu_back",
      label: menu.backButton?.label || UI.backButton?.label || "Zurück",
      w: menu.backButton?.w || backLayout.w || UI.backButton?.w || 230,
      h: menu.backButton?.h || backLayout.h || UI.backButton?.h || 56
    });
  }

  /**
   * ---------------------------------------------------------------------------
   * ALLE SUBMENÜS AUS CONFIG.MENU.submenus
   * ---------------------------------------------------------------------------
   * Das ist der entscheidende Fix.
   *
   * Früher:
   * - UI.subMenus
   *
   * Jetzt:
   * - CONFIG.MENU.submenus
   */
  for (const [submenuKey, entries] of Object.entries(menu.submenus || {})) {
    const isPlaySubmenu = submenuKey === "play";

    const subW = isPlaySubmenu ? playSubW : titleW;
    const subH = isPlaySubmenu ? playSubH : titleH;

    for (const entry of entries || []) {
      allButtons.push({
        id: `sub:${entry.key}`,
        gateId: entry.gateId || `menu_${entry.key}`,
        label: entry.label || String(entry.key || "").toUpperCase(),
        w: subW,
        h: subH,

        /**
         * Debug/Kompatibilität.
         */
        menuKey: submenuKey
      });
    }
  }

  /**
   * ---------------------------------------------------------------------------
   * OPTIONAL: AKTUELL SICHTBARE UI-BUTTONS MITNEHMEN
   * ---------------------------------------------------------------------------
   * Falls UI.updateLayout() bereits weitere dynamische Buttons erzeugt hat,
   * werden sie zusätzlich aufgenommen.
   */
  for (const btn of UI.titleButtons || []) {
    allButtons.push(btn);
  }

  for (const btn of UI.subButtons || []) {
    allButtons.push(btn);
  }

  if (UI.backButton) {
    allButtons.push(UI.backButton);
  }

  if (UI.startButton) {
    allButtons.push(UI.startButton);
  }

  /**
   * ---------------------------------------------------------------------------
   * DOPPELTE GATE-IDS ENTFERNEN
   * ---------------------------------------------------------------------------
   * Wichtig:
   * Primär zählt gateId, weil Renderer ebenfalls zuerst gateId nutzt.
   */
  const unique = [];
  const seen = new Set();

  for (const btn of allButtons) {
    const id = btn.gateId || btn.id;

    if (!id || seen.has(id)) continue;

    seen.add(id);
    unique.push(btn);
  }

  if (!unique.length) {
    updateTask(app, "gates", 1, "No Gate Buttons");
    return;
  }

  /**
   * ---------------------------------------------------------------------------
   * PREBUILD-CONFIG BAUEN
   * ---------------------------------------------------------------------------
   * MAX_SCALE:
   * Skins werden größer gebaut, damit sie beim Rendern nicht pixelig werden.
   */
  const configList = unique.map((btn) => {
    const baseW = Math.max(1, btn.w | 0);
    const baseH = Math.max(1, btn.h | 0);

    return {
      id: btn.gateId || btn.id,
      label: btn.label,
      w: Math.round(baseW * MAX_SCALE),
      h: Math.round(baseH * MAX_SCALE),
      padRatio: PAD_RATIO
    };
  });

  /**
   * ---------------------------------------------------------------------------
   * DEBUG-HILFE
   * ---------------------------------------------------------------------------
   * Aktiv nur im Debugmodus, damit die Konsole nicht dauerhaft zugemüllt wird.
   */
  if (app?.debugMode || app?.state?.debugMode) {
    window.BCBSDCConsole.log("[GATES] Prebuild configList", configList.map((item) => item.id));
  }

  /**
   * ---------------------------------------------------------------------------
   * GATE-CACHE VORBAUEN
   * ---------------------------------------------------------------------------
   */
  await BudDualIrisGateCache.prebuild(configList, {
    hoverFrames: 20,
    clickFrames: 6,
    yieldEvery: 1,

    onProgress(done, total, info) {
      updateTask(
        app,
        "gates",
        total > 0 ? done / total : 1,
        "Gate: " + (info?.id || done)
      );
    }
  });

  updateTask(app, "gates", 1, "Gate Buttons ready");
}


function initLoading(app) {
  app.loading = {
    total: 0,
    done: 0,
    label: "",
    tasks: Object.create(null)
  };
}

function registerTask(app, id, weight = 1) {
  if (!app.loading) initLoading(app);
  if (!app.loading.tasks[id]) {
    app.loading.tasks[id] = { weight, progress: 0 };
    app.loading.total += weight;
  }
}

function updateTask(app, id, progress01, label) {
  const t = app.loading.tasks[id];
  if (!t) return;

  // remove old contribution
  app.loading.done -= (t.progress * t.weight);

  // clamp + set new
  t.progress = Math.max(0, Math.min(1, progress01));

  // add new contribution
  app.loading.done += (t.progress * t.weight);

  if (label) app.loading.label = label;

  // zentraler Wert 0..1
  app.loadingProgress = app.loading.total > 0
    ? app.loading.done / app.loading.total
    : 0;
}

/**
 * Lädt Assets/Audiosystem. Fehler werden im Aufrufer behandelt.
 *
 * Schaltstellen:
 * - Content.manifest.images bestimmt, welche Bilder geladen werden.
 * - Promise.resolve() sollte Audio nur vorbereiten, nicht automatisch abspielen.
 */
async function initialize() {
  app.isInitializing = true;

  initLoading(app);
  registerTask(app, "images", 4);
  registerTask(app, "audio", 2);
  registerTask(app, "gates", 2);
  registerTask(app, "atlases", 1.25);
  registerTask(app, "splash", 0.75);
  registerTask(app, "finalize", 0.25);

  // Images: echte critical/core/deferred Queue. Deferred lädt nach dem Gate weiter.
  const preloadQueue = window.BCB?.boot?.preload?.createQueue?.(Content.manifest.images) || { critical: [], core: Content.manifest.images || [], deferred: [] };
  app.preloadQueue = preloadQueue;
  app.assets = app.assets || {};

  const preloadApi = window.BCB?.boot?.preload;
  if (preloadApi?.loadPhase) {
    await preloadApi.loadPhase(app, preloadQueue, "critical", (done, total, item) => {
      updateTask(app, "images", total > 0 ? (done / Math.max(1, total + preloadQueue.core.length)) : 0.05, "Critical: " + (item?.key || item?.src || done));
    });
    await preloadApi.yieldFrame?.();
    await preloadApi.loadPhase(app, preloadQueue, "core", (done, total, item) => {
      const criticalDone = preloadQueue.critical.length;
      const denom = Math.max(1, criticalDone + total);
      updateTask(app, "images", (criticalDone + done) / denom, "Images: " + (item?.key || item?.src || done));
    });
  } else {
    app.assets = await Data.loadImages(Content.manifest.images, (done, total, item) => {
      updateTask(app, "images", done / total, "Images: " + (item?.key || item?.src || done));
    });
  }
  updateTask(app, "images", 1, "Images core ready");

  await runtime.syncAdaptiveBackgrounds(app, { force: true });
  await window.BCB?.boot?.preload?.yieldFrame?.();

  // Audio wird bewusst nach einem Frame-Yield vorbereitet, damit Image-Decode
  // und Audio-Decode nicht im gleichen Frame blockieren.
  updateTask(app, "audio", 0.2, "Audio: init");
  await window.BCB?.boot?.preload?.yieldFrame?.();
  await Promise.resolve();
  updateTask(app, "audio", 1, "Audio ready");

  runtime.applyGameSettings?.(app);

  // Layout für korrekte Buttongrößen
  renderer.updateUILayout ? renderer.updateUILayout(app) : UI.updateLayout(window.innerWidth, window.innerHeight, app);

  /**
   * Projekt-Config laden.
   * Diese Datei enthält dauerhaft gespeicherte UI-Elemente und Layoutdaten.
   */
  if (window.BudDebug?.loadProjectConfig) {
    await window.BudDebug.loadProjectConfig(app, "./config/project-config.json");
  }

  // Gates
  await preloadGateButtons(app); // nutzt intern updateTask("gates", ...)

  // Atlases (falls vorhanden) + Splash-Prewarm im Intro-Loading
  let atlasesProgress = 0;
  const applyAtlasProgress = (base, span, p, label) => {
    const clamped = Math.max(0, Math.min(1, Number(p) || 0));
    const value = Math.max(atlasesProgress, Math.min(1, base + span * clamped));
    atlasesProgress = value;
    updateTask(app, "atlases", value, label);
  };

  if (window.buildAtlases) {
    await buildAtlases(app, (p, label) => {
      applyAtlasProgress(0, 0.62, p, label || "Atlases");
    });
  } else {
    applyAtlasProgress(0, 0.62, 1, "Atlases skipped");
  }

  updateTask(app, "atlases", 1, "Sprite atlases ready");

  if (window.BudGfx?.prewarmSplashAtlases) {
    updateTask(app, "splash", 0.02, "Splash cache: start");
    await Promise.resolve(window.BudGfx.prewarmSplashAtlases(app, (p, label) => {
      updateTask(app, "splash", p, label || "Splash cache");
    }, { mobileCoreLimit: 12, chunkSize: (app.device?.isMobile || app.isMobile) ? 1 : 8 }));
  } else {
    updateTask(app, "splash", 1, "Splash cache skipped");
  }

  updateTask(app, "splash", 1, "Splash cache ready");
  updateTask(app, "finalize", 0.5, "Finalizing runtime");
  await window.BCB?.boot?.preload?.yieldFrame?.();

  if (window.BCB?.boot?.preload?.startDeferred && preloadQueue?.deferred?.length) {
    window.BCB.boot.preload.startDeferred(app, preloadQueue, (done, total, item) => {
      app.deferredAssetsProgress = total > 0 ? done / total : 1;
      app.deferredAssetsLabel = item?.key || item?.src || "deferred";
    }).catch((err) => window.BCBSDCConsole?.warn?.("[PRELOAD] deferred failed", err));
  }

  updateTask(app, "finalize", 1, "Ready");

  // Konsistenter Endzustand fürs Intro-Gate.
  app.loadingProgress = 1;

  app._gatePrebuilt = true;
  app.isInitializing = false;
}

/**
 * =============================================================================
 * UV-LASER TIME-SLOW / SLOW-MOTION
 * =============================================================================
 */

/**
 * Startet Rendering sofort und fängt Initialisierungsfehler sauber ab.

 */
function startInitialization() {
  initialize().catch((error) => {
    app.isInitializing = false;
    app.scene = Scenes.ERROR;
    app.errorMessage = error?.message || "Initialization failed";
  });
}



/**
 * Browser-Fullscreen darf nur aus einer User-Geste heraus gestartet werden.
 * Dieser Gate versucht daher bereits bei der ersten Interaktion im Intro, den
 * nativen Fullscreen zu aktivieren, ohne die Scene zu wechseln.
 */
function installIntroFullscreenGate() {
  if (app._introFullscreenGateInstalled) return;
  app._introFullscreenGateInstalled = true;

  let lastFailAt = 0;

  const detachGate = () => {
    window.removeEventListener("pointerdown", tryEnterFullscreen, true);
    window.removeEventListener("keydown", tryEnterFullscreen, true);
  };

  const tryEnterFullscreen = async (event) => {
    if (app.scene !== Scenes.INTRO) return;
    if (document.fullscreenElement) return;
    if (event && event.isTrusted === false) return;

    const now = performance.now();
    if (now - lastFailAt < 350) return;

    // requestFullscreen funktioniert nur während einer aktiven User-Geste.
    if (navigator?.userActivation && navigator.userActivation.isActive === false) return;

    try {
      const entered = await window.BCBSDCMobileFullscreen?.requestFromGesture?.(app, renderer);
      if (entered !== undefined) {
        detachGate();
        return;
      }
      const root = document.documentElement;
      const canvas = renderer?.canvas || document.getElementById("gameCanvas");
      if (root?.requestFullscreen) {
        await root.requestFullscreen({ navigationUI: "hide" });
        renderer?.resize?.(app);
        detachGate();
      } else if (typeof root?.webkitRequestFullscreen === "function") {
        root.webkitRequestFullscreen();
        renderer?.resize?.(app);
        detachGate();
      } else if (typeof canvas?.webkitRequestFullscreen === "function") {
        canvas.webkitRequestFullscreen();
        renderer?.resize?.(app);
        detachGate();
      }
    } catch (err) {
      lastFailAt = performance.now();
      console.warn("[BOOT] Intro-Fullscreen wurde vom Browser blockiert:", err);
      detachGate();
    }
  };

  window.addEventListener("pointerdown", tryEnterFullscreen, { passive: true, capture: true });
  window.addEventListener("keydown", tryEnterFullscreen, { passive: true, capture: true });
}

/**
 * Initialisiert Runtime-Events und startet den Renderloop vor await initialize.
 */
async function startGame() {
	app.loading = {
	  gateButtons: 0,
	  label: "",
	  assets: 0
	};
  runtime.detectDevice(app);
  // 1.3.84: load/apply settings before renderer creation. Mobile otherwise
  // started with AUTO quality for the intro/title frames and only became smooth
  // after visiting Settings and switching to LOW.
  runtime.loadGameSettings?.(app);

  const canvas = document.getElementById("gameCanvas");
  app.canvas = canvas;

  /**
   * Renderer erzeugen.
   * Voraussetzung: renderer.js muss vor game.js geladen worden sein.
   */
  renderer = new Renderer(canvas);
  window.BCBSDC_RENDERER = renderer;
  app.renderer = renderer;
  runtime.renderer = renderer;
  window.BCBSDCRenderProfiles?.apply?.(app);

  /**
   * Canvas-Größe setzen und ersten Frame rendern.
   * Wichtig, damit Intro sofort sichtbar ist.
   */
  window.BCBSDCMobileFullscreen?.install?.(app, renderer);
  window.BCBSDCMobileFullscreen?.sync?.(app, renderer);
  renderer.resize(app);
  // 1.3.65: Proactive fullscreen on intro pointerdown disabled.
  // It consumed/lost the desktop Start Game click before pointerup reached the canvas.
  // Fullscreen is requested from the actual Start handler instead.
  app._introFullscreenGateInstalled = true;
  /**
   * Boot Phase 1:
   * Nur Intro-Hintergrund laden.
   * Danach darf erst der sichtbare Intro-Screen kommen.
   */
  await runtime.preloadCriticalIntro(app);
  
   renderer.render(app);

  /**
   * Initiale Pod-Control-Werte.
   */
  app.input.targetX = app.net.x;
  app.state.pointerX = app.net.x;
  app.input.velocity = 0;

  /**
   * Resize:
   * Renderer und Device-Erkennung aktualisieren.
   */
  const handleViewportChange = () => {
    runtime.detectDevice(app);
    window.BCBSDCMobileFullscreen?.sync?.(app, renderer);
    renderer.resize(app);
    // 1.9.8 hotfix-r28: keep Pixi-Stage in sync with the main canvas.
    try {
      if (window.BCBSDCPixiStageManager?.isReady?.()) {
        window.BCBSDCPixiStageManager.resize(
          renderer.canvas?.clientWidth || window.innerWidth,
          renderer.canvas?.clientHeight || window.innerHeight,
          renderer.dpr || window.devicePixelRatio || 1
        );
      }
    } catch (_) {}
    runtime.syncAdaptiveBackgrounds(app).then(() => {
      if (renderer?.render) renderer.render(app);
    }).catch(() => {});

    /**
     * ------------------------------------------------------------
     * AUTO-PAUSE BEI DESKTOP-RESIZE IM GAMEPLAY
     * ------------------------------------------------------------
     * Mobile Portrait/Fullscreen/visualViewport-Wechsel dürfen den Run nicht
     * automatisch pausieren. Auto-Pause bleibt nur Desktop-Resize-Schutz.
     */
    const runActive =
      app.scene === Scenes.GAME &&
      app.gameplayStarted &&
      app.run?.active &&
      !app.run.paused &&
      !app.run.gameOver;

    if (runActive && !app.device.isMobile) {
      app.run.paused = true;
      if (Scenes.PAUSE) app.scene = Scenes.PAUSE;
      app.state.pauseMenuOpen = true;
    }
  };

  let viewportResizeTimer = 0;
  const scheduleViewportChange = () => {
    window.clearTimeout(viewportResizeTimer);
    viewportResizeTimer = window.setTimeout(handleViewportChange, 60);
  };

  window.addEventListener("resize", scheduleViewportChange, { passive: true });
  window.addEventListener("orientationchange", scheduleViewportChange, { passive: true });
  document.addEventListener("fullscreenchange", scheduleViewportChange, { passive: true });
  window.visualViewport?.addEventListener?.("resize", scheduleViewportChange, { passive: true });
  window.visualViewport?.addEventListener?.("scroll", scheduleViewportChange, { passive: true });

  /**
   * Pointer-Events und keyboard events.
   */
	if (window.InputSystem) { InputSystem.bind(app, renderer);
	} else {  window.BCBSDCConsole.error("[BOOT] InputSystem fehlt.");}
	
	if (window.BudDebug?.install) { BudDebug.install(app); }

  if (window.BCBSDCGameLoopCore?.start) {
    window.BCBSDCGameLoopCore.start(runtime.gameLoop);
  } else {
    requestAnimationFrame(runtime.gameLoop);
  }
  startInitialization();
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", startGame, { once: true });
} else {
  startGame();
}
