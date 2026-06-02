/**
 * debug-persistence.js - Layout-Serialisierung, Import/Export und Project-Config-I/O
 * -----------------------------------------------------------------------------
 * Phase 7 Debug-Refactor. Dieses Modul ist absichtlich als klassisches Browser-
 * Script gehalten, damit alle Debug-Funktionen in der bestehenden Script-Order
 * direkt aufeinander zugreifen koennen. Die oeffentliche Fassade bleibt
 * window.BudDebug in js/debug/debug.js.
 */
"use strict";

function serializeUiLayout(app) {
  const rects = collectUiRects(app, { allPages: true });
  const data = {};

  for (const item of rects) {
    data[item.path] = serializeRectForPath(app, item.path, item.rect);
  }

  return {
    type: "BudCatcherBudStormDropControl.DebugLayout",
    version: 2,
    createdAt: new Date().toISOString(),
    baseResolution: {
      w: app?.renderer?.canvas?.width || app?.canvas?.width || 0,
      h: app?.renderer?.canvas?.height || app?.canvas?.height || 0
    },
    scene: getSceneName(app),
    layout: data
  };
}

/**
 * ---------------------------------------------------------------------------
 * PROJECT CONFIG SERIALIZATION / PERSISTENCE
 * ---------------------------------------------------------------------------
 * Persistiert die Debug-/UI-Anpassungen dauerhaft ins Projekt.
 *
 * layout enthält nur x/y/w/h; uiElements enthält vollständige Elementdaten.
 * Dadurch können debug-generierte Buttons/Frames/Backgrounds nach einem
 * Neustart vollständig rekonstruiert werden.
 */

function serializeUiElements(app) {
  const out = {};

  if (!app?.ui) return out;

  function addElement(key, path, obj, kindFallback = "rect") {
    if (!obj || typeof obj !== "object") return;
    if (!Number.isFinite(obj.x) || !Number.isFinite(obj.y)) return;

    out[key] = {
      path,
      kind: obj.kind || kindFallback,

      id: obj.id || key,
      key: obj.key || null,
      gateId: obj.gateId || null,
      label: obj.label || "",
      target: obj.target || null,

      screen: obj.screen || obj.scene || obj.menu || "UNKNOWN",

      x: Math.round(obj.x),
      y: Math.round(obj.y),
      w: Math.round(obj.w || 0),
      h: Math.round(obj.h || 0),

      visible: obj.visible !== false,
      enabled: obj.enabled !== false,

      zIndex: Number.isFinite(obj.zIndex) ? obj.zIndex : 0,

      skin: obj.skin || null,
      skinKeys: Array.isArray(obj.skinKeys) ? obj.skinKeys.slice() : null,
      action: obj.action || null,

      debugLocked: !!obj.debugLocked,
      debugGenerated: !!obj.debugGenerated
    };

    if (String(path || "").startsWith("ui.hud.") || isCampaignRectPath(path) || isDialogRelativeRectPath(app, path)) {
      const rel = serializeRectForPath(app, path, obj);
      if (Number.isFinite(rel.rx) && Number.isFinite(rel.ry)) {
        out[key].rx = rel.rx;
        out[key].ry = rel.ry;
        out[key].rw = rel.rw;
        out[key].rh = rel.rh;
        out[key].anchor = rel.anchor;
        out[key].reference = rel.reference;
      }
    }
  }

  if (app.ui.startButton) addElement("startButton", "ui.startButton", app.ui.startButton, "button");
  if (app.ui.backButton) addElement("backButton", "ui.backButton", app.ui.backButton, "button");

  if (Array.isArray(app.ui.titleButtons)) {
    app.ui.titleButtons.forEach((btn, i) => addElement(`titleButtons.${i}`, `ui.titleButtons.${i}`, btn, "button"));
  }

  if (Array.isArray(app.ui.subButtons)) {
    app.ui.subButtons.forEach((btn, i) => addElement(`subButtons.${i}`, `ui.subButtons.${i}`, btn, "button"));
  }

  if (Array.isArray(app.ui.debugButtons)) {
    app.ui.debugButtons.forEach((btn, i) => addElement(`debugButtons.${i}`, `ui.debugButtons.${i}`, btn, "button"));
  }

  if (Array.isArray(app.ui.debugFrames)) {
    app.ui.debugFrames.forEach((frame, i) => addElement(`debugFrames.${i}`, `ui.debugFrames.${i}`, frame, "frame"));
  }

  if (Array.isArray(app.ui.debugBackgrounds)) {
    app.ui.debugBackgrounds.forEach((bg, i) => addElement(`debugBackgrounds.${i}`, `ui.debugBackgrounds.${i}`, bg, "background"));
  }

  for (const item of collectUiRects(app, { allPages: true })) {
    const key = item.path.replace(/^ui\./, "").replace(/\./g, "_");
    if (!out[key]) addElement(key, item.path, item.rect, item.rect.kind || "rect");
  }

  return out;
}

function buildProjectConfigFromRuntime(app) {
  const current = window.BCBSDC_PROJECT_CONFIG || window.BCBSDC_CONFIG || {};
  const ed = getEditorState(app);
  const layoutPacket = serializeUiLayout(app);
  const canvas = app?.renderer?.canvas || app?.canvas || null;

  return {
    type: "BudCatcherBudStormDropControl.ProjectConfig",
    version: Number(current.version || 1),
    updatedAt: new Date().toISOString(),

    game: {
      ...(current.game || {}),
      title: current.game?.title || document.title || "BudCatcher BudStorm Drop Control",
      baseWidth: current.game?.baseWidth || 1536,
      baseHeight: current.game?.baseHeight || 1024,
      designWidth: current.game?.designWidth || 1536,
      designHeight: current.game?.designHeight || 1024,
      hudReference: "hud_slices_1536x1024",
      debugAllowed: current.game?.debugAllowed !== undefined ? !!current.game.debugAllowed : isTrustedDebugRuntime()
    },

    layout: layoutPacket.layout,
    uiElements: serializeUiElements(app),

    audio: { ...(current.audio || {}) },
    debug: {
      ...(current.debug || {}),
      gridSize: ed.gridSize,
      showGrid: ed.showGrid,
      showBoxes: ed.showRects,
      showLabels: ed.showLabels,
      toolPaletteEnabled: true
    },
    tools: { ...(current.tools || {}) },
    assets: { ...(current.assets || {}) },
    uiStyle: { ...(current.uiStyle || {}) }
  };
}

function downloadProjectConfigJson(data, filename = "project-config.debug.json") {
  if (window.Utils?.downloadJson) {
    window.Utils.downloadJson(filename, data);
    return;
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const a = document.createElement("a");

  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();

  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}

async function saveProjectConfig(app) {
  const data = buildProjectConfigFromRuntime(app);

  try {
    localStorage.setItem("bcbsdc_project_config_v1", JSON.stringify(data, null, 2));
  } catch (_) {}

  try {
    const res = await fetch("./server/save-project-config.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw new Error(json?.error || `HTTP ${res.status}`);

    window.BCBSDC_PROJECT_CONFIG = data;
    setStatus(app, `Project config saved: ${json.uiElementCount} UI / ${json.layoutCount} rects + 1 backup`, "ok");
    return true;
  } catch (err) {
    window.BCBSDCConsole.warn("[BudDebug] Project config save failed:", err);
    downloadProjectConfigJson(data);
    setStatus(app, "Server save failed -> project-config downloaded", "warning");
    return false;
  }
}

function setByPath(root, path, value) {
  const parts = String(path || "").split(".");
  let cur = root;

  for (let i = 0; i < parts.length - 1; i += 1) {
    const p = parts[i];
    const next = parts[i + 1];
    if (cur[p] == null) cur[p] = /^\d+$/.test(next) ? [] : {};
    cur = cur[p];
  }

  cur[parts[parts.length - 1]] = value;
}

function applyUiElements(app, elements) {
  if (!app || !elements || typeof elements !== "object") return 0;

  app.ui = app.ui || {};
  let count = 0;

  for (const [key, el] of Object.entries(elements)) {
    if (!el || !el.path) continue;

    const obj = {
      id: el.id || key,
      key: el.key || null,
      gateId: el.gateId || null,
      label: el.label || "",
      target: el.target || null,
      kind: el.kind || "rect",
      screen: el.screen || "UNKNOWN",
      x: Number(el.x || 0),
      y: Number(el.y || 0),
      w: Number(el.w || 0),
      h: Number(el.h || 0),
      visible: el.visible !== false,
      enabled: el.enabled !== false,
      zIndex: Number(el.zIndex || 0),
      skin: el.skin || null,
      skinKeys: Array.isArray(el.skinKeys) ? el.skinKeys.slice() : null,
      action: el.action || null,
      debugLocked: !!el.debugLocked,
      debugGenerated: !!el.debugGenerated
    };

    if (String(el.path || "").startsWith("ui.hud.") || isCampaignRectPath(el.path) || ["overlay","profileDialog","profileStatsDialog","settingsPanel","tutorialPopupDialog"].includes(String(el.anchor || ""))) {
      obj.rx = Number(el.rx);
      obj.ry = Number(el.ry);
      obj.rw = Number(el.rw);
      obj.rh = Number(el.rh);
      obj.anchor = el.anchor || (isCampaignRectPath(el.path) ? "campaignImageRect" : "overlay");
      obj.reference = el.reference || (isCampaignRectPath(el.path) ? "campaign_image" : "hud_slices_1536x1024");
      obj.debugRuntimeEdited = Number.isFinite(obj.rx) && Number.isFinite(obj.ry);
    }

    setByPath(app, el.path, obj);
    count += 1;
  }

  app.useDebugLayout = true;
  return count;
}

function applyProjectConfig(app, config) {
  if (!app || !config || typeof config !== "object") return 0;

  let count = 0;

  if (config.uiElements) count += applyUiElements(app, config.uiElements);
  if (config.layout) count += applyUiLayout(app, { layout: config.layout }, { lock: true });

  app.projectConfig = config;
  app.useDebugLayout = true;

  if (app?.renderer?.updateUILayout) {
    app.renderer.updateUILayout(app);
  } else if (window.UI?.updateLayout && app?.renderer?.canvas) {
    const b = app.renderer.canvas.getBoundingClientRect?.();
    window.UI.updateLayout(b?.width || window.innerWidth, b?.height || window.innerHeight, app);
  }

  setStatus(app, `Project config applied: ${count} entries`, "ok");
  return count;
}

async function loadProjectConfig(app, url = "./config/project-config.json") {
  try {
    const res = await fetch(url, { cache: "no-store" });

    if (!res.ok) {
      setStatus(app, `Project config not found: ${res.status}`, "warning");
      return 0;
    }

    const json = await res.json();
    const count = applyProjectConfig(app, json);
    window.BCBSDC_PROJECT_CONFIG = json;
    setStatus(app, `Project config loaded: ${count} entries`, "ok");
    return count;
  } catch (err) {
    window.BCBSDCConsole.warn("[BudDebug] Project config load failed:", err);
    setStatus(app, "Project config load failed", "warning");
    return 0;
  }
}

function getByPathFallback(root, path) {
  if (!root || !path) return null;

  const parts = String(path).split(".");
  let cur = root;

  for (const p of parts) {
    if (!cur || typeof cur !== "object") return null;
    cur = cur[p];
  }

  return cur;
}

function applyUiLayout(app, data, options = {}) {
  if (!app || !data || typeof data !== "object") return 0;

  /**
   * Akzeptiert beide Formen:
   * - neues Format: { type, version, layout: { "ui.x": rect } }
   * - altes Format: { "ui.x": rect }
   */
  const layout = data.layout && typeof data.layout === "object" ? data.layout : data;

  let count = 0;

  for (const path of Object.keys(layout)) {
    const target = window.Utils?.getByPath
      ? window.Utils.getByPath(app, path)
      : getByPathFallback(app, path);

    const src = layout[path];

    if (isRectLike(target) && src && typeof src === "object") {
      const appliedRelative = applyRelativeRectToTarget(app, path, target, src);
      if (!appliedRelative && Number.isFinite(Number(src.x))) target.x = Number(src.x);
      if (!appliedRelative && Number.isFinite(Number(src.y))) target.y = Number(src.y);
      if (!appliedRelative && Number.isFinite(Number(src.w))) target.w = Number(src.w);
      if (!appliedRelative && Number.isFinite(Number(src.h))) target.h = Number(src.h);

      if (String(path || "").startsWith("ui.hud.") || isCampaignRectPath(path) || ["overlay","profileDialog","profileStatsDialog","settingsPanel","tutorialPopupDialog"].includes(String(src.anchor || ""))) {
        target.rx = Number(src.rx);
        target.ry = Number(src.ry);
        target.rw = Number(src.rw);
        target.rh = Number(src.rh);
        target.anchor = src.anchor || (isCampaignRectPath(path) ? "campaignImageRect" : "overlay");
        target.reference = src.reference || (isCampaignRectPath(path) ? "campaign_image" : "hud_slices_1536x1024");
        target.debugRuntimeEdited = Number.isFinite(target.rx) && Number.isFinite(target.ry);
      }

      /**
       * Lock-Flag verhindert, dass updateLayout() importierte Positionen
       * sofort wieder überschreibt, sofern updateLayout dieses Flag beachtet.
       */
      if (options.lock !== false || src.debugLocked) {
        target.debugLocked = true;
      }

      count += 1;
    }
  }

  app.useDebugLayout = true;

  return count;
}

function saveUiLayout(app) {
  const data = serializeUiLayout(app);

  try {
    localStorage.setItem(
      DEBUG_UI_LAYOUT_STORAGE_KEY,
      JSON.stringify(data, null, 2)
    );

    setStatus(app, `Saved ${Object.keys(data.layout).length} UI rects`, "ok");
  } catch (err) {
    window.BCBSDCConsole.error("[BudDebug] UI layout save failed:", err);
    setStatus(app, "Save failed", "error");
  }

  return data;
}

function loadUiLayout(app) {
  let raw = null;

  try {
    raw = localStorage.getItem(DEBUG_UI_LAYOUT_STORAGE_KEY);
  } catch (_) {}

  if (!raw) {
    setStatus(app, "No saved UI layout", "warning");
    return 0;
  }

  try {
    const data = JSON.parse(raw);
    const count = applyUiLayout(app, data, { lock: true });

    /**
     * Nach dem Import Layout aktualisieren, aber importierte Rects dürfen
     * durch debugLocked nicht überschrieben werden.
     */
    if (app?.renderer?.updateUILayout) {
      app.renderer.updateUILayout(app);
    } else if (window.UI?.updateLayout && app?.renderer?.canvas) {
      const b = app.renderer.canvas.getBoundingClientRect?.();
      window.UI.updateLayout(b?.width || window.innerWidth, b?.height || window.innerHeight, app);
    }

    setStatus(app, `Loaded ${count} UI rects`, "ok");

    return count;
  } catch (err) {
    window.BCBSDCConsole.error("[BudDebug] UI layout load failed:", err);
    setStatus(app, "Load failed", "error");
    return 0;
  }
}

function exportUiLayout(app) {
  const data = saveUiLayout(app);

  if (window.Utils?.downloadJson) {
    window.Utils.downloadJson("bcbsdc-ui-layout.debug.json", data);
  } else {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json;charset=utf-8"
    });

    const a = document.createElement("a");

    a.href = URL.createObjectURL(blob);
    a.download = "bcbsdc-ui-layout.debug.json";
    a.click();

    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }

  setStatus(app, "Exported UI layout JSON", "ok");
}

function importUiLayoutFromFile(app) {
  const input = document.createElement("input");

  input.type = "file";
  input.accept = "application/json,.json";

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];

    if (!file) {
      setStatus(app, "Import canceled", "warning");
      return;
    }

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const count = applyUiLayout(app, json, { lock: true });

      localStorage.setItem(
        DEBUG_UI_LAYOUT_STORAGE_KEY,
        JSON.stringify(json, null, 2)
      );

      if (window.UI?.updateLayout && app?.renderer?.canvas) {
        window.UI.updateLayout(app.renderer.canvas.width, app.renderer.canvas.height, app);
      }

      setStatus(app, `Imported ${count} UI rects`, "ok");
    } catch (err) {
      window.BCBSDCConsole.error("[BudDebug] Layout import failed:", err);
      setStatus(app, "Layout import failed", "error");
    }
  });

  input.click();
}

async function loadProjectLayout(app, url = "./data/ui-layout.debug.json") {
  try {
    const res = await fetch(url, { cache: "no-store" });

    if (!res.ok) {
      setStatus(app, `Project layout not found: ${res.status}`, "warning");
      return 0;
    }

    const json = await res.json();
    const count = applyUiLayout(app, json, { lock: true });

    if (window.UI?.updateLayout && app?.renderer?.canvas) {
      window.UI.updateLayout(app.renderer.canvas.width, app.renderer.canvas.height, app);
    }

    setStatus(app, `Project layout loaded: ${count} rects`, "ok");
    return count;
  } catch (err) {
    window.BCBSDCConsole.warn("[BudDebug] Project layout load failed:", err);
    setStatus(app, "Project layout load failed", "warning");
    return 0;
  }
}
