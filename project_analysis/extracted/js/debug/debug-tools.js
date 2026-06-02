/**
 * debug-tools.js - Freeze, Spawn/FX-Tools, Tool-Palette, Hotkeys und Pointer-Routing
 * -----------------------------------------------------------------------------
 * Phase 7 Debug-Refactor. Dieses Modul ist absichtlich als klassisches Browser-
 * Script gehalten, damit alle Debug-Funktionen in der bestehenden Script-Order
 * direkt aufeinander zugreifen koennen. Die oeffentliche Fassade bleibt
 * window.BudDebug in js/debug/debug.js.
 */
"use strict";

/**
 * ---------------------------------------------------------------------------
 * FREEZE / UNFREEZE
 * ---------------------------------------------------------------------------
 */

function setDebugFrozen(app, frozen) {
  const state = getAppState(app);

  if (!app || !state) return false;

  const value = !!frozen;

  app.debugFrozen = value;
  state.debugFrozen = value;

  setStatus(app, value ? "GAME LOOP FROZEN" : "GAME LOOP RUNNING", value ? "warning" : "ok");

  return value;
}

function toggleDebugFreeze(app) {
  const state = getAppState(app);
  const current = !!(app?.debugFrozen || state?.debugFrozen);

  return setDebugFrozen(app, !current);
}

/**
 * ---------------------------------------------------------------------------
 * DEV ACTIONS
 * ---------------------------------------------------------------------------
 */

function debugSpawn(app, type) {
  if (!app) return;

  const r =
    app.playRect ||
    app.renderer?.lastOverlayRect || {
      x: 0,
      y: 0,
      w: window.innerWidth,
      h: window.innerHeight
    };

  const x = r.x + r.w * 0.5;
  const y = r.y + r.h * 0.18;

  const isEnemy =
    String(type).includes("enemy") ||
    type === "thripse" ||
    type === "mite" ||
    type === "fungus";

  if (isEnemy) {
    const list = app.enemies || app.state?.enemies || [];

    app.enemies = list;

    if (app.state) {
      app.state.enemies = list;
    }

    list.push({
      type,
      x,
      y,
      vx: 0,
      vy: type === "enemyFast" ? 130 : 80,
      w: type === "enemyTank" ? 54 : 42,
      h: type === "enemyTank" ? 54 : 42,
      hp: type === "enemyTank" ? 5 : 1,
      debugSpawned: true
    });

    return;
  }

  const list = app.items || app.state?.items || [];

  app.items = list;

  if (app.state) {
    app.state.items = list;
  }

  list.push({
    type,
    x,
    y,
    vy: 90,
    r: 18,
    debugSpawned: true
  });
}

function debugPlayFx(app, fx) {
  if (!app) return;

  app.fx = app.fx || {};

  if (fx === "screenShake") app.fx.screenShake = 1;
  if (fx === "chroma") app.fx.chroma = 1;
  if (fx === "timeSlow") {
    if (typeof window.triggerUvLaserTimeSlow === "function") {
      window.triggerUvLaserTimeSlow(app, 10000, 0.42);
    } else {
      const now = performance.now();
      app.fx.timeSlow = {
        active: true,
        startedAt: now,
        until: now + 10000,
        durationMs: 10000,
        scale: 0.42,
        currentScale: Number.isFinite(app.timeScale) ? app.timeScale : 1,
        fadeInMs: 420,
        fadeOutMs: 1250,
        intensity: 0
      };
      app.fx.timeSlowIntensity = 0;
    }
  }
  if (fx === "blur") app.fx.blur = 1;

  if (fx === "medkitPop") {
    app.fx.medkitPop = 1;
    callSfx(app, "medkit", 0.7);
  }

  if (fx === "laserFlash") {
    app.fx.laserFlash = 1;
    callSfx(app, "laser", 0.7);
  }

  if (fx === "impactBurst") {
    app.fx.screenShake = 0.7;
    app.fx.chroma = 0.6;
    callSfx(app, "impact1", 0.7);
  }

  if (fx === "uvLaser") {
    app.fx.uvLaser = 1;
    app.fx.chroma = 0.8;
    if (typeof window.triggerUvLaserTimeSlow === "function") {
      window.triggerUvLaserTimeSlow(app, 10000, 0.42);
    }
    callSfx(app, Math.random() < 0.5 ? "timestop1" : "timestop2", 0.75);
  }
}

function clearParticles(app) {
  const s = app?.state || app;

  if (!s) return;

  if (Array.isArray(s.particles)) s.particles.length = 0;
  if (Array.isArray(s.ripples)) s.ripples.length = 0;
  if (Array.isArray(s.impacts)) s.impacts.length = 0;

  if (app?.fx) {
    app.fx = {};
  }

  setStatus(app, "Particles cleared", "ok");
}

function addDebugButton(app) {
  if (!app) return;

  app.ui = app.ui || {};
  app.ui.debugButtons = app.ui.debugButtons || [];

  const i = app.ui.debugButtons.length;
  const canvas = app.renderer?.canvas || app.canvas;

  app.ui.debugButtons.push({
    id: `debug:button:${i}`,
    gateId: `debug_button_${i}`,
    label: `DEBUG BUTTON ${i + 1}`,
    page: getCurrentUiPage(app),
    screen: getCurrentUiPage(app),
    x: Math.round((canvas?.width || 900) * 0.5 - 130),
    y: 120 + i * 54,
    w: 260,
    h: 42,
    debugLocked: true,
    debugGenerated: true
  });

  app.useDebugLayout = true;

  setStatus(app, `Added Button ${i + 1}`, "ok");
}

function addDebugFrame(app) {
  if (!app) return;

  app.ui = app.ui || {};
  app.ui.debugFrames = app.ui.debugFrames || [];

  const i = app.ui.debugFrames.length;
  const canvas = app.renderer?.canvas || app.canvas;

  app.ui.debugFrames.push({
    id: `debug:frame:${i}`,
    page: getCurrentUiPage(app),
    screen: getCurrentUiPage(app),
    x: Math.round((canvas?.width || 900) * 0.5 - 210),
    y: 110 + i * 38,
    w: 420,
    h: 180,
    debugLocked: true,
    debugGenerated: true,
    kind: "dialog"
  });

  app.useDebugLayout = true;

  setStatus(app, `Added Frame/Dialog ${i + 1}`, "ok");
}

function addDebugBackground(app) {
  if (!app) return;

  app.ui = app.ui || {};
  app.ui.debugBackgrounds = app.ui.debugBackgrounds || [];

  const i = app.ui.debugBackgrounds.length;
  const canvas = app.renderer?.canvas || app.canvas;

  app.ui.debugBackgrounds.push({
    id: `debug:background:${i}`,
    page: getCurrentUiPage(app),
    screen: getCurrentUiPage(app),
    x: Math.round((canvas?.width || 900) * 0.5 - 260),
    y: 88 + i * 24,
    w: 520,
    h: 300,
    debugLocked: true,
    debugGenerated: true,
    kind: "background"
  });

  app.useDebugLayout = true;

  setStatus(app, `Added Background ${i + 1}`, "ok");
}

/**
 * ---------------------------------------------------------------------------
 * TOOL SIDE-MENÜ
 * ---------------------------------------------------------------------------
 */

function togglePositionLock(app) {
  const ed = getEditorState(app);
  ed.positionsLocked = !ed.positionsLocked;

  if (ed.positionsLocked) {
    let count = 0;
    for (const item of collectUiRects(app, { allPages: true })) {
      if (!item?.rect) continue;
      item.rect.debugLocked = true;
      count += 1;
    }
    ed.dragging = false;
    ed.resizing = false;
    setStatus(app, `Positionen LOCKED (${count} rects)`, "ok");
  } else {
    setStatus(app, "Positionen UNLOCKED - Bearbeitung aktiv", "ok");
  }

  app.useDebugLayout = true;
  return ed.positionsLocked;
}

function getActiveDebugTools(app) {
  const ed = getEditorState(app);
  const frozen = !!(app?.debugFrozen || app?.state?.debugFrozen);

  const tools = [
    {
      id: "freeze",
      icon: frozen ? "▶" : "⏸",
      label: frozen ? "Unfreeze Game" : "Freeze Game",
      hint: "GameLoop anhalten/fortsetzen, ohne Pause-Menü zu öffnen.",
      hotkey: "ALT+P",
      group: "GLOBAL",
      action: () => toggleDebugFreeze(app)
    },
    {
      id: "saveProjectConfig",
      icon: "💾",
      label: "Save Project Config",
      hint: "Speichert /config/project-config.json dauerhaft und ersetzt genau 1 Backup.",
      hotkey: "ALT+F3",
      group: "GLOBAL",
      action: () => saveProjectConfig(app)
    },
    {
      id: "togglePositionLock",
      icon: ed.positionsLocked ? "🔒" : "🔓",
      label: ed.positionsLocked ? "Unlock Positions" : "Lock Positions",
      hint: "Sperrt/entsperrt UI-Positionen gegen versehentliches Dragging.",
      hotkey: "ALT+L",
      group: "GLOBAL",
      action: () => togglePositionLock(app)
    },
    {
      id: "loadProjectConfig",
      icon: "↻",
      label: "Load Project Config",
      hint: "Lädt die aktive /config/project-config.json neu.",
      group: "GLOBAL",
      action: () => loadProjectConfig(app, "./config/project-config.json")
    },
    {
      id: "loadBackupConfig",
      icon: "♻",
      label: "Load Backup Config",
      hint: "Lädt /config/project-config.backup.json in den aktuellen Runtime-State.",
      group: "GLOBAL",
      action: () => loadProjectConfig(app, "./config/project-config.backup.json")
    },
    {
      id: "loadLocal",
      icon: "↺",
      label: "Load localStorage",
      hint: "Zuletzt gespeichertes UI-Layout aus localStorage laden.",
      hotkey: "CTRL+R",
      group: "GLOBAL",
      action: () => loadUiLayout(app)
    },
    {
      id: "importJson",
      icon: "📂",
      label: "Import JSON",
      hint: "Eine exportierte Layout-JSON-Datei vom Rechner laden.",
      group: "GLOBAL",
      action: () => importUiLayoutFromFile(app)
    },
    {
      id: "toggleGrid",
      icon: "#",
      label: `Grid ${ed.showGrid ? "ON" : "OFF"}`,
      hint: "Rasteranzeige im UI-Editor umschalten.",
      hotkey: "F6",
      group: "VIEW",
      action: () => {
        ed.showGrid = !ed.showGrid;
        setStatus(app, `Grid ${ed.showGrid ? "ON" : "OFF"}`, "ok");
      }
    },
    {
      id: "toggleRects",
      icon: "□",
      label: `Boxes ${ed.showRects ? "ON" : "OFF"}`,
      hint: "Bounding-Boxen und Hitboxen anzeigen/verstecken.",
      hotkey: "F5",
      group: "VIEW",
      action: () => {
        ed.showRects = !ed.showRects;
        setStatus(app, `Bounding Boxes ${ed.showRects ? "ON" : "OFF"}`, "ok");
      }
    },
    {
      id: "toggleLabels",
      icon: "T",
      label: `Labels ${ed.showLabels ? "ON" : "OFF"}`,
      hint: "Pfad-/Koordinatenlabels anzeigen/verstecken.",
      hotkey: "F8",
      group: "VIEW",
      action: () => {
        ed.showLabels = !ed.showLabels;
        setStatus(app, `Labels ${ed.showLabels ? "ON" : "OFF"}`, "ok");
      }
    },
    {
      id: "clearParticles",
      icon: "✕",
      label: "Clear Particles",
      hint: "Partikel, Ripples, Impacts und temporäre FX leeren.",
      group: "GLOBAL",
      action: () => clearParticles(app)
    }
  ];

  /**
   * Menü-/Intro-Werkzeuge.
   * Hier werden UI-Elemente erzeugt, weil dort kein laufendes Gameplay stört.
   */
  if (isMenuLikeScene(app) || !isGameScene(app)) {
    tools.push(
      {
        id: "addButton",
        icon: "▣",
        label: "Add Button",
        hint: "Neuen Canvas-Menübutton als editierbares Rect erzeugen.",
        group: "MENU/UI",
        action: () => addDebugButton(app)
      },
      {
        id: "addFrame",
        icon: "▤",
        label: "Add Frame/Dialog",
        hint: "Neuen Dialog-/Frame-Rect für Canvas-UI erzeugen.",
        group: "MENU/UI",
        action: () => addDebugFrame(app)
      },
      {
        id: "addBackground",
        icon: "▧",
        label: "Add Background",
        hint: "Neue Hintergrundfläche / Panel-Fläche erzeugen.",
        group: "MENU/UI",
        action: () => addDebugBackground(app)
      }
    );
  }

  /**
   * Game-Screen-Werkzeuge.
   * Diese Funktionen sind nur im aktiven Game sinnvoll.
   */
  if (isGameScene(app)) {
    tools.push(
      {
        id: "spawn",
        icon: "☣",
        label: `Spawn: ${ed.spawnList[ed.spawnIndex]}`,
        hint: "Ausgewählten Enemy/Item spawnen.",
        hotkey: "ALT+E",
        group: "GAME",
        action: () => {
          const type = ed.spawnList[ed.spawnIndex];
          debugSpawn(app, type);
          setStatus(app, `Spawned: ${type}`, "ok");
        }
      },
      {
        id: "spawnNext",
        icon: "→",
        label: "Next Spawn Type",
        hint: "Nächsten Spawn-Typ auswählen.",
        hotkey: "ALT+RIGHT",
        group: "GAME",
        action: () => {
          ed.spawnIndex = (ed.spawnIndex + 1) % ed.spawnList.length;
          setStatus(app, `Spawn selected: ${ed.spawnList[ed.spawnIndex]}`, "ok");
        }
      },
      {
        id: "playFx",
        icon: "✦",
        label: `FX: ${ed.fxList[ed.fxIndex]}`,
        hint: "Ausgewählten Debug-FX auslösen.",
        hotkey: "ALT+F",
        group: "GAME",
        action: () => {
          const fx = ed.fxList[ed.fxIndex];
          debugPlayFx(app, fx);
          setStatus(app, `Play FX: ${fx}`, "ok");
        }
      },
      {
        id: "weaponUp",
        icon: "▲",
        label: "Weapon +1",
        hint: "Waffenlevel erhöhen.",
        hotkey: "ALT+W",
        group: "GAME",
        action: () => {
          ed.weaponLevel = clamp(ed.weaponLevel + 1, 1, 15);
          app.run = app.run || {};
          app.run.weaponLevel = ed.weaponLevel;
          setStatus(app, `Weapon Level: ${ed.weaponLevel}`, "ok");
        }
      },
      {
        id: "droneUp",
        icon: "◆",
        label: "Drone +1",
        hint: "Drohnenlevel erhöhen.",
        hotkey: "ALT+D",
        group: "GAME",
        action: () => {
          ed.droneLevel = clamp(ed.droneLevel + 1, 0, 10);
          app.run = app.run || {};
          app.run.droneLevel = ed.droneLevel;
          setStatus(app, `Drone Level: ${ed.droneLevel}`, "ok");
        }
      }
    );
  }

  /**
   * Audio-Werkzeuge sind global, aber in der Gruppe AUDIO getrennt.
   */
  tools.push(
    {
      id: "toggleBgm",
      icon: "♫",
      label: `BGM ${ed.bgmPlaying ? "STOP" : "PLAY"}`,
      hint: `BGM Play/Stop: ${ed.bgmTracks[ed.bgmIndex]}`,
      hotkey: "ALT+M",
      group: "AUDIO",
      action: () => toggleBgm(app)
    },
    {
      id: "nextBgm",
      icon: "⏭",
      label: "Next BGM",
      hint: "Nächsten BGM-Testtrack auswählen und starten.",
      hotkey: "ALT+N",
      group: "AUDIO",
      action: () => nextBgm(app)
    },
    {
      id: "toggleSfx",
      icon: "●",
      label: `SFX: ${ed.sfxList[ed.sfxIndex]}`,
      hint: "Aktuellen SFX starten/stoppen.",
      hotkey: "ALT+S",
      group: "AUDIO",
      action: () => toggleCurrentSfx(app)
    },
    {
      id: "clearTrace",
      icon: "⌫",
      label: "Clear Audio Trace",
      hint: "Audio-Trace-Events und blockierte SFX-Einträge leeren.",
      group: "AUDIO",
      action: () => {
        ed.audioDebug.events.length = 0;
        ed.audioDebug.blocked.length = 0;
        setStatus(app, "Audio trace cleared", "ok");
      }
    }
  );

  return tools;
}

function toggleToolPalette(app) {
  const ed = getEditorState(app);

  ed.toolPalette.open = !ed.toolPalette.open;

  const state = getAppState(app);

  if (state) {
    state.debugMode = true;
  }

  setStatus(app, `Tool Palette ${ed.toolPalette.open ? "ON" : "OFF"}`, "ok");
}

function runToolAction(app, toolId) {
  const tools = getActiveDebugTools(app);
  const tool = tools.find((t) => t.id === toolId);

  if (!tool || typeof tool.action !== "function") {
    setStatus(app, `Unknown tool: ${toolId}`, "warning");
    return false;
  }

  tool.action();
  return true;
}

/**
 * ---------------------------------------------------------------------------
 * KEYBOARD INPUT
 * ---------------------------------------------------------------------------
 */


const SCREEN_TEST_PRESETS = [
  null,
  { label: "20:9", w: 2000, h: 900 },
  { label: "16:9", w: 1920, h: 1080 },
  { label: "4:3", w: 1600, h: 1200 },
  { label: "9:16", w: 900, h: 1600 }
];

function toggleDebugScreenPreset(app) {
  const state = getAppState(app);
  initState(state);
  const idx = ((state.screenPresetIndex || 0) + 1) % SCREEN_TEST_PRESETS.length;
  state.screenPresetIndex = idx;
  const preset = SCREEN_TEST_PRESETS[idx];
  const canvas = app?.renderer?.canvas;
  if (!canvas) return;

  if (!preset) {
    canvas.style.width = "100vw";
    canvas.style.height = "100vh";
    canvas.style.maxWidth = "";
    canvas.style.maxHeight = "";
    setStatus(app, "Screen preset: FULLSCREEN", "ok");
  } else {
    canvas.style.width = `${preset.w}px`;
    canvas.style.height = `${preset.h}px`;
    canvas.style.maxWidth = "100vw";
    canvas.style.maxHeight = "100vh";
    setStatus(app, `Screen preset: ${preset.label} (${preset.w}x${preset.h})`, "ok");
  }

  app?.renderer?.resize?.(app);
  window.UI?.updateLayout?.(canvas.width, canvas.height, app);
}

function handleKeyDown(ev, app) {
  if (!ev) return false;
  if (window.BCBSDC_DEBUG !== true) return false;

  const state = getAppState(app);

  if (!state) return false;

  initState(state);

  const ed = getEditorState(app);

  const key = String(ev.key || "");
  const code = String(ev.code || "");
  const low = key.toLowerCase();

  /**
   * ALT+P: Debug-Tool-Side-Menü.
   */
  if (ev.altKey && (low === "p" || code === "KeyP")) {
    ev.preventDefault();
    ev.stopPropagation();
    toggleToolPalette(app);
    return true;
  }

  /**
   * ALT+L: Positionen gegen versehentliches Bearbeiten sperren/entsperren.
   */
  if (ev.altKey && (low === "l" || code === "KeyL")) {
    ev.preventDefault();
    ev.stopPropagation();
    state.debugMode = true;
    ed.enabled = true;
    togglePositionLock(app);
    return true;
  }

  /**
   * ALT+F3:
   * Dauerhaftes Speichern in /config/project-config.json.
   * PHP ersetzt vorher genau 1 Backup: /config/project-config.backup.json.
   */
  if ((key === "F3" || code === "F3") && ev.altKey) {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    saveProjectConfig(app);

    return true;
  }

  if ((key === "F3" || code === "F3") && !ev.altKey) {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = !state.debugMode;

    setStatus(app, `Debug HUD ${state.debugMode ? "ON" : "OFF"}`, "ok");

    return true;
  }

  if (key === "F4" || code === "F4") {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    ed.enabled = true;
    ed.editMode = !ed.editMode;

    setStatus(app, `UI Edit Mode ${ed.editMode ? "ON" : "OFF"}`, "ok");

    return true;
  }

  if (key === "F5" || code === "F5") {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    ed.showRects = !ed.showRects;

    setStatus(app, `Bounding Boxes ${ed.showRects ? "ON" : "OFF"}`, "ok");

    return true;
  }

  if (key === "F6" || code === "F6") {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    ed.showGrid = !ed.showGrid;

    setStatus(app, `Grid ${ed.showGrid ? "ON" : "OFF"}`, "ok");

    return true;
  }

  if (key === "F7" || code === "F7") {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    ed.snapEnabled = !ed.snapEnabled;

    setStatus(app, `Snap ${ed.snapEnabled ? "ON" : "OFF - free positioning"}`, "ok");

    return true;
  }

  if (key === "F8" || code === "F8") {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    ed.showLabels = !ed.showLabels;

    setStatus(app, `Labels ${ed.showLabels ? "ON" : "OFF"}`, "ok");

    return true;
  }

  if (ev.ctrlKey && (low === "l" || code === "KeyL")) {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    const unlocked = unlockDebugLockedRects(app, { allPages: true });
    setStatus(app, unlocked > 0 ? `Unlocked ${unlocked} debug-locked UI rects` : "No debug-locked UI rects found", unlocked > 0 ? "ok" : "warning");

    return true;
  }

  if (ev.ctrlKey && (low === "f" || code === "KeyF")) {
    ev.preventDefault();
    ev.stopPropagation();
    toggleDebugScreenPreset(app);
    return true;
  }

  if (ev.ctrlKey && (low === "s" || code === "KeyS")) {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    saveProjectConfig(app);

    return true;
  }

  if (ev.ctrlKey && (low === "r" || code === "KeyR")) {
    ev.preventDefault();
    ev.stopPropagation();

    state.debugMode = true;
    loadProjectConfig(app, "./config/project-config.json");

    return true;
  }

  if (key === "Escape" || code === "Escape") {
    ev.preventDefault();
    ev.stopPropagation();

    ed.hovered = null;
    ed.selected = null;
    ed.dragging = false;
    ed.resizing = false;
    ed.rectStart = null;
    ed.toolPalette.open = false;
    ed.toolPalette.hoveredToolId = null;

    setStatus(app, "Selection cleared", "ok");

    return true;
  }

  if (ev.altKey && (low === "m" || code === "KeyM")) {
    ev.preventDefault();
    ev.stopPropagation();
    toggleBgm(app);
    return true;
  }

  if (ev.altKey && (low === "n" || code === "KeyN")) {
    ev.preventDefault();
    ev.stopPropagation();
    nextBgm(app);
    return true;
  }

  if (ev.altKey && (low === "b" || code === "KeyB")) {
    ev.preventDefault();
    ev.stopPropagation();
    prevBgm(app);
    return true;
  }

  if (ev.altKey && (low === "s" || code === "KeyS")) {
    ev.preventDefault();
    ev.stopPropagation();
    toggleCurrentSfx(app);
    return true;
  }

  if (ev.altKey && (low === "x" || code === "KeyX")) {
    ev.preventDefault();
    ev.stopPropagation();

    ed.sfxIndex = (ed.sfxIndex + 1) % ed.sfxList.length;
    setStatus(app, `Next SFX: ${ed.sfxList[ed.sfxIndex]}`, "ok");

    return true;
  }

  if (ev.altKey && (low === "z" || code === "KeyZ")) {
    ev.preventDefault();
    ev.stopPropagation();

    ed.sfxIndex = (ed.sfxIndex - 1 + ed.sfxList.length) % ed.sfxList.length;
    setStatus(app, `Prev SFX: ${ed.sfxList[ed.sfxIndex]}`, "ok");

    return true;
  }

  if (ev.altKey && (key === "ArrowRight" || code === "ArrowRight")) {
    ev.preventDefault();
    ev.stopPropagation();

    ed.spawnIndex = (ed.spawnIndex + 1) % ed.spawnList.length;
    setStatus(app, `Spawn selected: ${ed.spawnList[ed.spawnIndex]}`, "ok");

    return true;
  }

  if (ev.altKey && (key === "ArrowLeft" || code === "ArrowLeft")) {
    ev.preventDefault();
    ev.stopPropagation();

    ed.spawnIndex = (ed.spawnIndex - 1 + ed.spawnList.length) % ed.spawnList.length;
    setStatus(app, `Spawn selected: ${ed.spawnList[ed.spawnIndex]}`, "ok");

    return true;
  }

  if (ev.altKey && (low === "e" || code === "KeyE")) {
    ev.preventDefault();
    ev.stopPropagation();

    const type = ed.spawnList[ed.spawnIndex];

    if (isGameScene(app)) {
      debugSpawn(app, type);
      setStatus(app, `Spawned: ${type}`, "ok");
    } else {
      setStatus(app, "Spawn only available in GAME", "error");
    }

    return true;
  }

  if (ev.altKey && (key === "ArrowUp" || code === "ArrowUp")) {
    ev.preventDefault();
    ev.stopPropagation();

    ed.fxIndex = (ed.fxIndex + 1) % ed.fxList.length;
    setStatus(app, `FX selected: ${ed.fxList[ed.fxIndex]}`, "ok");

    return true;
  }

  if (ev.altKey && (key === "ArrowDown" || code === "ArrowDown")) {
    ev.preventDefault();
    ev.stopPropagation();

    ed.fxIndex = (ed.fxIndex - 1 + ed.fxList.length) % ed.fxList.length;
    setStatus(app, `FX selected: ${ed.fxList[ed.fxIndex]}`, "ok");

    return true;
  }

  if (ev.altKey && (low === "f" || code === "KeyF")) {
    ev.preventDefault();
    ev.stopPropagation();

    const fx = ed.fxList[ed.fxIndex];
    debugPlayFx(app, fx);
    setStatus(app, `Play FX: ${fx}`, "ok");

    return true;
  }

  if (ev.altKey && (low === "d" || code === "KeyD")) {
    ev.preventDefault();
    ev.stopPropagation();

    const dir = ev.shiftKey ? -1 : 1;
    ed.droneLevel = clamp(ed.droneLevel + dir, 0, 10);

    app.run = app.run || {};
    app.run.droneLevel = ed.droneLevel;

    setStatus(app, `Drone Level: ${ed.droneLevel}`, "ok");

    return true;
  }

  if (ev.altKey && (low === "w" || code === "KeyW")) {
    ev.preventDefault();
    ev.stopPropagation();

    const dir = ev.shiftKey ? -1 : 1;
    ed.weaponLevel = clamp(ed.weaponLevel + dir, 1, 15);

    app.run = app.run || {};
    app.run.weaponLevel = ed.weaponLevel;

    setStatus(app, `Weapon Level: ${ed.weaponLevel}`, "ok");

    return true;
  }

  return false;
}


/**
 * ---------------------------------------------------------------------------
 * POINTER INPUT / UI EDITOR / TOOL PALETTE
 * ---------------------------------------------------------------------------
 */

function getCanvas(app) {
  return (
    app?.canvas ||
    app?.renderer?.canvas ||
    document.getElementById("gameCanvas") ||
    null
  );
}

function canvasPointFromEvent(app, ev) {
  const canvas = getCanvas(app);

  if (!canvas) {
    return {
      x: ev.clientX || 0,
      y: ev.clientY || 0
    };
  }

  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / Math.max(1, rect.width);
  const sy = canvas.height / Math.max(1, rect.height);

  return {
    x: ((ev.clientX || 0) - rect.left) * sx,
    y: ((ev.clientY || 0) - rect.top) * sy
  };
}

function getToolPaletteRect(ctxOrCanvas, app) {
const canvas = ctxOrCanvas?.canvas || ctxOrCanvas || getCanvas(app);
const ed = getEditorState(app);

const cw = canvas?.width || 900;
const ch = canvas?.height || 600;

/**
 * Palette rechts als Side-Menü.
 * Die Höhe nutzt fast die komplette Canvas-Höhe.
 */
const margin = 16;
const top = 56;
const bottom = 16;

const w = ed.toolPalette.w || 292;
const h = Math.max(220, ch - top - bottom);

const x = Math.round(cw - w - margin);
const y = top;

ed.toolPalette.x = x;
ed.toolPalette.y = y;
ed.toolPalette.h = h;

return { x, y, w, h };
}

function findToolAt(app, x, y, canvas) {
  const ed = getEditorState(app);

  if (!ed.toolPalette.open) return null;

  const pr = getToolPaletteRect(canvas, app);

  if (!hitRectFallback(pr, x, y)) return null;

  const tools = getActiveDebugTools(app);
  const headerH = 76;
  const rowH = ed.toolPalette.rowH || 42;
  const localY = y - pr.y - headerH + ed.toolPalette.scroll;

  if (localY < 0) return null;

  const index = Math.floor(localY / rowH);
  const tool = tools[index];

  if (!tool) return null;

  const rowY = pr.y + headerH + index * rowH - ed.toolPalette.scroll;

  return {
    tool,
    rect: {
      x: pr.x + 10,
      y: rowY,
      w: pr.w - 20,
      h: rowH - 4
    }
  };
}

function handleToolPalettePointerMove(app, x, y) {
  const ed = getEditorState(app);
  const canvas = getCanvas(app);

  ed.toolPalette.lastPointerX = x;
  ed.toolPalette.lastPointerY = y;

  if (!ed.toolPalette.open) return false;

  const hit = findToolAt(app, x, y, canvas);

  ed.toolPalette.hoveredToolId = hit?.tool?.id || null;

  return !!hit;
}

function handleToolPalettePointerDown(app, x, y, ev = {}) {
  const ed = getEditorState(app);
  const canvas = getCanvas(app);

  if (!ed.toolPalette.open) return false;

  const hit = findToolAt(app, x, y, canvas);

  if (!hit) {
    const pr = getToolPaletteRect(canvas, app);

    /**
     * Klick außerhalb der Palette schließt sie nicht sofort.
     * Das verhindert versehentliches Schließen beim UI-Editieren.
     */
    return hitRectFallback(pr, x, y);
  }

  ev.preventDefault?.();
  ev.stopPropagation?.();

  ed.toolPalette.selectedToolId = hit.tool.id;

  runToolAction(app, hit.tool.id);

  return true;
}

function handlePointerDown(app, x, y, ev = {}) {
  if (!app?.state) return false;

  initState(app.state);

  const ed = getEditorState(app);

  /**
   * Tool-Palette bekommt Pointer-Priorität.
   */
  if (handleToolPalettePointerDown(app, x, y, ev)) {
    return true;
  }

  if (!app.state.debugMode || !ed.editMode) return false;
  if (!ev.ctrlKey) return false;
  if (ed.positionsLocked) {
    setStatus(app, "Positionen sind LOCKED - ALT+L zum Entsperren", "warning");
    return true;
  }

  const found = findTopUiRect(app, x, y);

  ed.hovered = found;
  ed.selected = found;
  ed.dragging = !!found;
  ed.resizing = !!found && !!ev.shiftKey;
  ed.pointerDown = !!found;
  ed.pointerId = ev.pointerId ?? null;

  if (!found) {
    setStatus(app, "No UI rect under pointer", "warning");
    return false;
  }

  ed.dragStartX = x;
  ed.dragStartY = y;
  ed.rectStart = window.Utils?.cloneRect?.(found.rect) || { ...found.rect };
  ed.dragGroup = buildLinkedDragGroup(app, found);

  const groupInfo = ed.dragGroup.length > 1 ? ` +${ed.dragGroup.length - 1} linked` : "";
  setStatus(app, `${ed.resizing ? "Resize" : "Move"}: ${found.path}${groupInfo}`, "ok");

  return true;
}

function handlePointerMove(app, x, y, ev = {}) {
  if (!app?.state) return false;

  initState(app.state);

  const ed = getEditorState(app);

  handleToolPalettePointerMove(app, x, y);

  if (!app.state.debugMode || !ed.editMode) {
    return ed.toolPalette.open;
  }

  if (!ed.dragging) {
    ed.hovered = findTopUiRect(app, x, y);
  }

  if (!ed.dragging || !ed.selected || !ed.rectStart) {
    return ed.toolPalette.open;
  }

  const dx = x - ed.dragStartX;
  const dy = y - ed.dragStartY;

  /**
   * Buttonbox und Hitbox werden als ein logisches UI-Control behandelt.
   * Falls der Debug-Editor mehrere Runtime-Rechtecke mit gleicher id/gateId/key
   * findet, werden alle gemeinsam verschoben oder skaliert.
   */
  applyLinkedDragGroup(app, ed, dx, dy, ev);

  return true;
}

function handlePointerUp(app) {
  if (!app?.state) return false;

  const ed = getEditorState(app);

  if (!ed.dragging) return false;

  ed.dragging = false;
  ed.resizing = false;
  ed.pointerDown = false;
  ed.pointerId = null;
  ed.rectStart = null;
  ed.dragGroup = [];

  if (ed.selected) {
    const r = ed.selected.rect;

    setStatus(
      app,
      `${ed.selected.path}: ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.w)}x${Math.round(r.h)}`,
      "ok"
    );
  }

  return true;
}
