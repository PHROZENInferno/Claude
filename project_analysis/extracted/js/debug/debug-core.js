/**
 * debug-core.js - Debug-Grundlagen, Status, Boot-Log und Frame-Stats
 * -----------------------------------------------------------------------------
 * Phase 7 Debug-Refactor. Dieses Modul ist absichtlich als klassisches Browser-
 * Script gehalten, damit alle Debug-Funktionen in der bestehenden Script-Order
 * direkt aufeinander zugreifen koennen. Die oeffentliche Fassade bleibt
 * window.BudDebug in js/debug/debug.js.
 */
"use strict";

/**
 * ---------------------------------------------------------------------------
 * KONSTANTEN
 * ---------------------------------------------------------------------------
 */

const DEBUG_LOG_STORAGE_KEY = "budcatcher_debug_log_v1";
const DEBUG_UI_LAYOUT_STORAGE_KEY = "bcbsdc_ui_layout_v2";

/**
 * Nur lokale Hosts gelten als sichere Debug-Umgebung.
 * In Produktion soll Debug nicht unkontrolliert offen sein.
 */
const DEBUG_HOST_RE = /^(localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0)$/;

/**
 * Install-Marker direkt am app-Objekt.
 * Verhindert doppelte Eventlistener.
 */
const DEBUG_INSTALL_MARK = "__budDebugInstalledV5";

/**
 * Debug-Farben zentral.
 * Gelb ist bewusst für Funktionstasten, Menü-Tasten und Headline reserviert.
 */
const DBG = {
  bg: "rgba(5, 8, 16, 0.86)",
  panel: "rgba(3, 8, 14, 0.94)",
  panel2: "rgba(8, 14, 24, 0.92)",
  border: "rgba(101, 224, 255, 0.75)",
  borderHot: "rgba(57, 255, 20, 0.88)",
  text: "rgba(235, 245, 255, 0.96)",
  dim: "rgba(175, 195, 210, 0.78)",
  cyan: "#65e0ff",
  green: "#39ff14",
  yellow: "#ffea00",
  orange: "#ffb000",
  red: "#ff4a4a",
  purple: "#b026ff"
};

/**
 * ---------------------------------------------------------------------------
 * BASIS-HELPER
 * ---------------------------------------------------------------------------
 */

function nowMs() {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function safeText(v, fallback = "-") {
  const s = String(v ?? "").trim();
  return s || fallback;
}

function roundRect(ctx, x, y, w, h, r = 8) {
  if (window.Utils?.roundRect) {
    window.Utils.roundRect(ctx, x, y, w, h, r);
    return;
  }

  const rr = Math.max(0, Math.min(r, Math.min(w, h) * 0.5));

  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function hitRectFallback(r, x, y) {
  return !!r && x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h;
}

function isRectLike(obj) {
  return (
    obj &&
    typeof obj === "object" &&
    Number.isFinite(obj.x) &&
    Number.isFinite(obj.y) &&
    Number.isFinite(obj.w) &&
    Number.isFinite(obj.h)
  );
}

function isTrustedDebugRuntime() {
  const host = String(window.location.hostname || "").toLowerCase();
  const protocol = String(window.location.protocol || "").toLowerCase();

  return protocol === "file:" || DEBUG_HOST_RE.test(host);
}

/**
 * Offline-Debug ist nur automatisch erlaubt, wenn:
 * - lokaler Host / file://
 * - oder Browser offline ist
 *
 * Per URL kann lokal überschrieben werden:
 * ?offline=1
 * ?offline=0
 */
function isOfflineDebugMode() {
  const trusted = isTrustedDebugRuntime();

  if (!trusted) return !navigator.onLine;

  const params = new URLSearchParams(window.location.search);

  if (params.has("offline")) {
    const raw = String(params.get("offline") || "").trim().toLowerCase();

    if (["1", "true", "yes", "on"].includes(raw)) return true;
    if (["0", "false", "no", "off"].includes(raw)) return false;
  }

  return !navigator.onLine;
}

function getAppState(appOrState) {
  return appOrState?.state || appOrState || null;
}

function getSceneName(app) {
  const scene =
    app?.scene ||
    app?.state?.scene ||
    app?.state?.currentScreen ||
    app?.currentScreen ||
    "unknown";

  if (typeof scene === "string") return scene;

  for (const [k, v] of Object.entries(window.Scenes || {})) {
    if (v === scene) return k;
  }

  return String(scene || "unknown");
}

function isGameScene(app) {
  const scene = getSceneName(app).toLowerCase();
  const Scenes = window.Scenes || {};

  return (
    app?.scene === Scenes.GAME ||
    scene === "game" ||
    scene === "gamescreen" ||
    scene === "play"
  );
}

function isMenuLikeScene(app) {
  const scene = getSceneName(app).toLowerCase();

  return (
    scene.includes("intro") ||
    scene.includes("title") ||
    scene.includes("menu") ||
    scene.includes("profile") ||
    scene.includes("shop") ||
    scene.includes("tutorial")
  );
}
/**
 * ---------------------------------------------------------------------------
 * UI PAGE / SCENE FILTER
 * ---------------------------------------------------------------------------
 * Verhindert, dass Debug-Boxes aller Pages gleichzeitig angezeigt werden.
 *
 * Grund:
 * app.ui enthält oft Buttons/Frames für INTRO, TITLE, MENU, GAME, SHOP usw.
 * collectUiRects(app) darf aber nur Rects der aktuellen Page zurückgeben,
 * sonst werden unsichtbare/andere Page-Elemente editierbar und stören.
 */

function normalizeSceneName(value) {
  return String(value || "unknown")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function toUiPageKey(value) {
  const key = normalizeSceneName(value);
  if (key === "gamepadselect") return "gamepad_select";
  return key;
}

function getCurrentUiPage(app) {
  const raw =
    app?.uiPage ||
    app?.currentPage ||
    app?.currentScreen ||
    app?.state?.uiPage ||
    app?.state?.currentPage ||
    app?.state?.currentScreen ||
    app?.state?.scene ||
    app?.scene ||
    "unknown";

  const scene = normalizeSceneName(raw);

  if (scene.includes("intro") || scene.includes("boot") || scene.includes("loading")) {
    return "intro";
  }

  /**
   * Spezialseiten zuerst auswerten. Viele Runtime-States behalten noch
   * alte Menüarrays in app.ui, obwohl visuell bereits Campaign/Info/etc.
   * aktiv ist. Debug darf dann nur die aktive Page editieren.
   */
  if (scene.includes("campaign") || app?.gameMode === "campaign" || app?.campaignScreen) {
    return "campaign";
  }

  if (scene.includes("submenu")) {
    return "submenu";
  }

  if (scene.includes("profile") || scene.includes("slot")) {
    return "profile";
  }

  if (scene.includes("title")) {
    const selectedMain = toUiPageKey(app?.menu?.selectedMain || "");
    const activeSubmenu = toUiPageKey(app?.menu?.activeSubmenu || "");

    const mappedMain = selectedMain.replace("gamepadselect", "gamepad_select");
    const mappedSubmenu = activeSubmenu.replace("gamepadselect", "gamepad_select");
    if (mappedMain === "tutorial" || mappedMain === "anleitung") return "tutorial";
    if (mappedMain === "shop") return "shop";
    if (mappedMain === "scores" || mappedMain === "hallofflame") return "scores";
    if (["avsetup", "controls", "gamepad_select", "credits"].includes(mappedMain)) return mappedMain;
    if (mappedMain.startsWith("daily")) return mappedMain;
    if (mappedSubmenu === "gamepad_select") return mappedSubmenu;
    if (activeSubmenu) return mappedMain || "submenu";

    return "title";
  }

  if (scene.includes("menu") || scene.includes("main")) {
    return "menu";
  }

  if (scene.includes("shop")) {
    return "shop";
  }

  if (scene.includes("tutorial") || scene.includes("anleitung")) {
    return "tutorial";
  }

  if (scene.includes("pause")) {
    return "pause";
  }

  if (scene.includes("gameover")) {
    return "gameover";
  }

  if (scene.includes("game") || scene.includes("play")) {
    return "game";
  }

  return scene || "unknown";
}

function getUiRectPage(path, rect) {
  const p = String(path || "").toLowerCase();

  /**
   * Explizite Page-/Screen-Angaben am Objekt haben Priorität.
   */
  const explicitRaw =
    rect?.page ||
    rect?.screen ||
    rect?.scene ||
    rect?.uiPage ||
    rect?.menu ||
    "";

  /**
   * Viele migrierte uiElements tragen screen:"UNKNOWN". Das ist keine
   * echte Page-Zuordnung und darf die Pfad-Erkennung nicht aushebeln.
   */
  const explicitPage = toUiPageKey(explicitRaw);

  if (explicitPage && explicitPage !== "unknown") {
    if (explicitPage.includes("campaign")) return "campaign";
    if (explicitPage.includes("submenu")) return "submenu";
    return explicitPage;
  }

  /**
   * Fallback über bekannte Pfade.
   */
  if (p.includes("startbutton") || p.includes("intro")) {
    return "intro";
  }

  if (p.includes("titlebuttons") || p.includes("title")) {
    return "title";
  }

  if (p.includes("subbuttons") || p.includes("submenu")) {
    return "submenu";
  }

  if (p.includes("infobuttons")) {
    return "tutorial";
  }

  if (p.includes("dailybuttons") || p.includes("daily")) {
    const explicitDaily = toUiPageKey(rect?.screen || rect?.page || rect?.scene || "");
    if (explicitDaily.startsWith("daily")) return explicitDaily;
    return "daily";
  }

  if (p.includes("campaign")) {
    return "campaign";
  }

  if (p.includes("backbutton")) {
    /**
     * BackButton wird in mehreren Menüpages benutzt.
     * Deshalb als shared markieren.
     */
    return "shared-menu";
  }

  if (p.includes("hud") || p.includes("gamehud") || p.includes("weapon") || p.includes("drone")) {
    return "game";
  }

  if (p.includes("shop")) {
    return "shop";
  }

  if (p.includes("tutorial") || p.includes("anleitung")) {
    return "tutorial";
  }

  if (p.includes("profile") || p.includes("slot")) {
    return "profile";
  }

  if (p.includes("pause")) {
    return "pause";
  }

  if (p.includes("gameover")) {
    return "gameover";
  }

  /**
   * Debug-generierte Elemente bekommen standardmäßig die Page,
   * auf der sie erzeugt wurden. Falls das Feld fehlt, bleiben sie shared,
   * damit alte Debug-Elemente nicht verschwinden.
   */
  if (rect?.debugGenerated) {
    return "shared";
  }

  return "shared";
}

function isUiRectVisibleOnCurrentPage(app, path, rect) {
  const current = getCurrentUiPage(app);
  const page = getUiRectPage(path, rect);

  if (!rect) return false;

  /**
   * Explizit unsichtbare Elemente nicht editieren/anzeigen.
   */
  if (rect.visible === false) return false;

  /**
   * Shared-Elemente dürfen auf mehreren Pages sichtbar sein.
   */
  if (page === "shared") return true;

  if (page === "shared-menu") {
    return [
      "title",
      "menu",
      "submenu",
      "profile",
      "shop",
      "tutorial",
      "scores",
      "daily",
      "pause",
      "gameover",
      "campaign"
    ].includes(current);
  }

  /**
   * Title und Menu werden oft vermischt, Submenu bleibt aber eine eigene
   * Debug-Page. Sonst überlagern versteckte Submenu-Rects die Campaign-,
   * Info- oder Dialogelemente.
   */
  if ((current === "title" || current === "menu") && (page === "title" || page === "menu")) {
    return true;
  }

  if ((current === "daily" || current.startsWith("daily")) && (page === "daily" || page.startsWith("daily"))) {
    return true;
  }

  return page === current;
}

/**
 * ---------------------------------------------------------------------------
 * DEFAULT STATE FACTORIES
 * ---------------------------------------------------------------------------
 */

function createDefaultStatusBoxState() {
  return {
    title: "STATUS",
    message: "READY",
    level: "info",
    ttl: 0
  };
}

function createDefaultToolPaletteState() {
  return {
    open: false,
    hoveredToolId: null,
    selectedToolId: null,
    x: 0,
    y: 0,
    w: 292,
    rowH: 42,
    scroll: 0,
    lastPointerX: 0,
    lastPointerY: 0
  };
}

function createDefaultAudioDebugState() {
  return {
    enabled: true,
    patched: false,

    /**
     * SFX-Limits.
     * Schutz gegen Audio-Spam / mehrfach ausgelöste Effekte.
     */
    maxSameSfx: 2,
    maxTotalSfx: 8,
    minRepeatMs: 45,

    /**
     * Maps müssen echte Map-Instanzen bleiben.
     * JSON/LocalStorage kann sie kaputt serialisieren, daher wird später repariert.
     */
    activeSfx: new Map(),
    lastSfxAt: new Map(),

    /**
     * Audio-Trace.
     */
    events: [],
    blocked: [],

    /**
     * Aktuell im Debug-Browser abgespielter SFX.
     */
    currentSfxName: null,
    currentSfxStartedAt: 0,
    currentSfxStopper: null,

    traceLimit: 18
  };
}

function createDefaultDebugEditorState() {
  return {
    enabled: false,
    editMode: false,

    hovered: null,
    selected: null,

    dragging: false,
    resizing: false,
    pointerDown: false,
    pointerId: null,

    dragStartX: 0,
    dragStartY: 0,
    rectStart: null,
    dragGroup: [],

    gridSize: 10,
    snapEnabled: true,
    positionsLocked: false,

    showGrid: true,
    showRects: true,
    showLabels: true,
    showAudioTrace: true,

    lastMessage: "",
    lastMessageType: "info",
    lastMessageTs: 0,

    /**
     * Debug-BGM-Liste.
     * Kann später aus AudioConfig kommen.
     */
    bgmTracks: [
      "titlesong",
      "menu1",
      "menu2",
      "menu3",
      "menu4",
      "beat1",
      "arcadeslow1",
      "arcadeslow2",
      "arcademid1",
      "arcademid2",
      "arcadefast1",
      "arcadefast2",
      "arcadefast3",
      "arcadefast4"
    ],
    bgmIndex: 0,
    bgmPlaying: false,

    /**
     * Debug-SFX-Browser.
     */
    sfxList: [
      "collect1",
      "collect2",
      "collect3",
      "alarm",
      "laser",
      "laser2",
      "laser3",
      "medkit",
      "uplevel",
      "shieldup",
      "shielddrop",
      "gameover",
      "impact1",
      "impact2",
      "tezla",
      "machinegun",
      "missile",
      "implosion",
      "singularity",
      "reality"
    ],
    sfxIndex: 0,
    sfxPlaying: false,

    /**
     * Spawn-Browser.
     */
    spawnList: [
      "bud",
      "goldBud",
      "medkit",
      "shield",
      "thripse",
      "mite",
      "fungus",
      "enemyBasic",
      "enemyFast",
      "enemyTank"
    ],
    spawnIndex: 0,

    /**
     * FX-Browser.
     */
    fxList: [
      "screenShake",
      "chroma",
      "timeSlow",
      "blur",
      "medkitPop",
      "laserFlash",
      "impactBurst",
      "uvLaser"
    ],
    fxIndex: 0,

    droneLevel: 0,
    weaponLevel: 1,

    /**
     * Neues ALT+P Side-Menü.
     */
    toolPalette: createDefaultToolPaletteState(),

    /**
     * Allgemeine Statusbox.
     */
    statusBox: createDefaultStatusBoxState(),

    /**
     * Audio-Diagnose.
     */
    audioDebug: createDefaultAudioDebugState()
  };
}

/**
 * Fehlende Default-Felder nachziehen, ohne vorhandenen State zu zerstören.
 */
function mergeDefaults(target, defaults) {
  for (const key of Object.keys(defaults)) {
    if (target[key] === undefined) {
      target[key] = defaults[key];
      continue;
    }

    if (
      target[key] &&
      typeof target[key] === "object" &&
      !Array.isArray(target[key]) &&
      defaults[key] &&
      typeof defaults[key] === "object" &&
      !Array.isArray(defaults[key]) &&
      !(defaults[key] instanceof Map)
    ) {
      mergeDefaults(target[key], defaults[key]);
    }
  }
}

/**
 * Debug-State initialisieren/reparieren.
 */
function initState(state) {
  if (!state) return;

  state.debugMode = !!state.debugMode;
  state.debugFrozen = !!state.debugFrozen;
  state.debugFrameCount = state.debugFrameCount || 0;
  state.debugFps = state.debugFps || 0;
  state.debugFrameMs = state.debugFrameMs || 0;
  state.debugLastFpsAt = state.debugLastFpsAt || nowMs();
  state.debugDrawCalls = state.debugDrawCalls || 0;
  state.debugLastScreen = state.debugLastScreen || "unknown";
  state.debugHudTab = state.debugHudTab || "GENERAL";

  state.debugUiEditor = state.debugUiEditor || createDefaultDebugEditorState();
  mergeDefaults(state.debugUiEditor, createDefaultDebugEditorState());

  /**
   * Map-Reparatur.
   */
  if (!(state.debugUiEditor.audioDebug.activeSfx instanceof Map)) {
    state.debugUiEditor.audioDebug.activeSfx = new Map();
  }

  if (!(state.debugUiEditor.audioDebug.lastSfxAt instanceof Map)) {
    state.debugUiEditor.audioDebug.lastSfxAt = new Map();
  }
}

function getEditorState(appOrState) {
  const state = getAppState(appOrState);

  if (!state) return createDefaultDebugEditorState();

  initState(state);
  return state.debugUiEditor;
}

function setStatus(appOrState, message, level = "info", ttl = 2.8) {
  const ed = getEditorState(appOrState);

  ed.statusBox.message = String(message || "READY");
  ed.statusBox.level = String(level || "info");
  ed.statusBox.ttl = Number.isFinite(ttl) ? ttl : 2.8;

  ed.lastMessage = ed.statusBox.message;
  ed.lastMessageType = ed.statusBox.level;
  ed.lastMessageTs = nowMs();

  window.BCBSDCConsole.log(`[BudDebug:${ed.statusBox.level}]`, ed.statusBox.message);
}

function updateStatusBox(appOrState, dt) {
  const ed = getEditorState(appOrState);

  if (ed.statusBox.ttl > 0) {
    ed.statusBox.ttl = Math.max(0, ed.statusBox.ttl - Math.max(0, dt || 0));
  }
}

/**
 * ---------------------------------------------------------------------------
 * FPS / FRAME STATS
 * ---------------------------------------------------------------------------
 */

function updateFrameStats(state, now, dt) {
  if (!state) return;

  initState(state);

  state.debugFrameMs = Math.max(0, dt * 1000);
  state.debugFrameCount += 1;

  /**
   * FPS nicht jedes Frame neu berechnen.
   * 400 ms ergibt ruhige, gut lesbare Werte.
   */
  if (now - state.debugLastFpsAt >= 400) {
    state.debugFps =
      (state.debugFrameCount * 1000) /
      Math.max(1, now - state.debugLastFpsAt);

    state.debugFrameCount = 0;
    state.debugLastFpsAt = now;
  }

  updateStatusBox(state, dt);
}

/**
 * ---------------------------------------------------------------------------
 * BOOT DEBUG
 * ---------------------------------------------------------------------------
 */

function createBootDebug(options = {}) {
  const getIntroEl =
    typeof options.getIntroEl === "function"
      ? options.getIntroEl
      : () => document.getElementById("introScreen");

  const bootState = {
    started: false,
    finished: false,
    phase: "idle",
    progress: 0,
    summary: null,
    errors: [],
    criticalErrors: [],
    debugSteps: []
  };

  const debugLogEntries = [];
  let offlineStatusLineEl = null;

  /**
   * Vorherige Offline-Logs übernehmen.
   */
  try {
    const existing = isOfflineDebugMode()
      ? localStorage.getItem(DEBUG_LOG_STORAGE_KEY)
      : null;

    if (existing) {
      existing
        .split("\n")
        .slice(-120)
        .forEach((line) => {
          if (line.trim()) debugLogEntries.push(line);
        });
    }
  } catch (_) {}

  function appendDebugLog(code, message, level = "INFO") {
    const ts = new Date().toISOString();
    const line = `${ts} [${level}] [${code}] ${message}`;

    debugLogEntries.push(line);

    if (debugLogEntries.length > 400) {
      debugLogEntries.shift();
    }

    if (!isOfflineDebugMode()) return;

    try {
      localStorage.setItem(DEBUG_LOG_STORAGE_KEY, debugLogEntries.join("\n"));
    } catch (_) {}
  }

  function ensureOfflineStatusLine() {
    if (!isOfflineDebugMode()) return null;

    const existingNodes = Array.from(
      document.querySelectorAll("#offlineDebugStatusLine")
    );

    /**
     * Doppelte Statuslinien entfernen.
     */
    if (existingNodes.length > 1) {
      existingNodes.slice(1).forEach((node) => node.remove());
    }

    if (existingNodes[0]?.isConnected) {
      offlineStatusLineEl = existingNodes[0];
      return offlineStatusLineEl;
    }

    if (offlineStatusLineEl?.isConnected) {
      return offlineStatusLineEl;
    }

    const intro = getIntroEl();
    if (!intro) return null;

    const el = document.createElement("div");

    el.id = "offlineDebugStatusLine";
    el.style.position = "absolute";
    el.style.left = "0";
    el.style.right = "0";
    el.style.top = "0";
    el.style.padding = "6px 10px";
    el.style.font = "12px/1.4 monospace";
    el.style.color = "#a8ffcf";
    el.style.background = "rgba(5, 12, 20, 0.72)";
    el.style.border = "1px solid rgba(109, 229, 168, 0.35)";
    el.style.borderRadius = "0 0 8px 8px";
    el.style.zIndex = "9";
    el.style.pointerEvents = "none";
    el.textContent = "[DBG_INIT] Offline-Debug wird vorbereitet...";

    intro.appendChild(el);

    offlineStatusLineEl = el;
    return el;
  }

  function pushBootDebugStep(code, text) {
    const entry = `[${code}] ${text}`;

    if (bootState.debugSteps[bootState.debugSteps.length - 1] === entry) {
      return;
    }

    bootState.debugSteps.push(entry);

    if (bootState.debugSteps.length > 8) {
      bootState.debugSteps.shift();
    }

    const level = code.startsWith("ERR_")
      ? "ERROR"
      : code.startsWith("WARN_")
        ? "WARN"
        : "INFO";

    appendDebugLog(code, text, level);

    const line = ensureOfflineStatusLine();

    if (line) {
      line.textContent = bootState.debugSteps.slice(-2).join(" | ");
    }
  }

  function downloadDebugLogFile(trigger = "manual") {
    if (!isOfflineDebugMode()) return;

    const content = debugLogEntries.length
      ? debugLogEntries.join("\n")
      : `${new Date().toISOString()} [INFO] [DBG_EMPTY] Kein Debug-Log vorhanden.`;

    const stamp = new Date().toISOString().replace(/[:.]/g, "-");

    window.Utils?.downloadTextFile?.(
      `budcatcher-debug-${trigger}-${stamp}.log`,
      content,
      "text/plain;charset=utf-8"
    );
  }

  if (options.state && typeof options.state === "object") {
    options.state.boot = bootState;
  }

  return {
    bootState,
    pushBootDebugStep,
    downloadDebugLogFile,
    isOfflineDebugMode,
    getLogCount: () => debugLogEntries.length
  };
}
