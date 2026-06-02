/**
 * debug-ui-editor.js - UI-Rect-Sammlung, Page-Filter und Drag-/Resize-Logik
 * -----------------------------------------------------------------------------
 * Phase 7 Debug-Refactor. Dieses Modul ist absichtlich als klassisches Browser-
 * Script gehalten, damit alle Debug-Funktionen in der bestehenden Script-Order
 * direkt aufeinander zugreifen koennen. Die oeffentliche Fassade bleibt
 * window.BudDebug in js/debug/debug.js.
 */
"use strict";

/**
 * ---------------------------------------------------------------------------
 * UI RECT COLLECTION / EDITOR STORAGE
 * ---------------------------------------------------------------------------
 */

function isEditableRectPath(path) {
  const p = String(path || "").toLowerCase();

  /**
   * app.ui wird als "ui" gesammelt.
   * Bewusst keine Sprite-/Cache-/Image-Objekte editieren.
   */
  if (!p.startsWith("ui.")) return false;
  if (p.includes("cache")) return false;
  if (p.includes("image")) return false;
  if (p.includes("sprite")) return false;
  if (p.includes("canvas")) return false;
  if (p.includes("ctx")) return false;

  return true;
}

 function collectUiRects(app, options = {}) {
  const out = [];

  if (!app?.ui) return out;

  const seen = new WeakSet();

  /**
   * Standard:
   * Nur aktuelle Page anzeigen.
   *
   * Falls du später wirklich alles sehen willst:
   * collectUiRects(app, { allPages: true })
   */
  const allPages = !!options.allPages;

  function walk(obj, path, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 10) return;
    if (seen.has(obj)) return;

    seen.add(obj);

    if (window.Utils?.isRect?.(obj) || isRectLike(obj)) {
      if (!isEditableRectPath(path)) return;
      if (!options.includeVolatile && isVolatileRuntimeRectPath(path)) return;

      if (!allPages && !isUiRectVisibleOnCurrentPage(app, path, obj)) {
        return;
      }

      out.push({ path, rect: obj });
      return;
    }

    for (const key of Object.keys(obj)) {
      const val = obj[key];

      if (typeof val === "function") continue;

      walk(val, path ? `${path}.${key}` : key, depth + 1);
    }
  }

  walk(app.ui, "ui");

  return out;
}


function unlockDebugLockedRects(app, options = {}) {
  const allPages = options.allPages !== false;
  const rects = collectUiRects(app, { allPages });
  let count = 0;
  for (const item of rects) {
    const r = item?.rect;
    if (!r || !r.debugLocked) continue;
    r.debugLocked = false;
    count += 1;
  }

  const ed = getEditorState(app);
  if (ed?.selected?.rect?.debugLocked) ed.selected.rect.debugLocked = false;
  if (Array.isArray(ed?.dragGroup)) {
    for (const entry of ed.dragGroup) {
      if (entry?.rect?.debugLocked) entry.rect.debugLocked = false;
    }
  }

  return count;
}
function findTopUiRect(app, x, y) {
  const rects = collectUiRects(app);

  /**
   * Rückwärts laufen, weil spätere UI-Rechtecke visuell meistens oben liegen.
   */
  for (let i = rects.length - 1; i >= 0; i -= 1) {
    const r = rects[i].rect;
    const hit = window.Utils?.hitRect
      ? window.Utils.hitRect(r, x, y)
      : hitRectFallback(r, x, y);

    if (hit) return rects[i];
  }

  return null;
}

function getUiRectIdentity(item) {
  const rect = item?.rect || null;
  const path = String(item?.path || "");
  if (!rect) return "";

  const parts = [];

  if (rect.id) parts.push(`id:${rect.id}`);
  if (rect.gateId) parts.push(`gate:${rect.gateId}`);
  if (rect.key) parts.push(`key:${rect.key}`);
  if (rect.label) parts.push(`label:${String(rect.label).toLowerCase()}`);

  const normalizedPath = path
    .replace(/_/g, ".")
    .replace(/uiElements\./g, "ui.")
    .replace(/titleButtons\.(\d+)/g, "titleButtons.$1")
    .replace(/subButtons\.(\d+)/g, "subButtons.$1");

  parts.push(`path:${normalizedPath}`);

  return parts.join("|");
}

function rectsAreSameUiControl(base, candidate) {
  if (!base?.rect || !candidate?.rect) return false;
  if (base.rect === candidate.rect) return true;

  const a = base.rect;
  const b = candidate.rect;

  if (a.id && b.id && a.id === b.id) return true;
  if (a.gateId && b.gateId && a.gateId === b.gateId) return true;

  const basePath = String(base.path || "");
  const candPath = String(candidate.path || "");
  if (basePath && candPath && basePath.replace(/_/g, ".") === candPath.replace(/_/g, ".")) {
    return true;
  }

  const sameLabel = a.label && b.label && String(a.label).toLowerCase() === String(b.label).toLowerCase();
  const sameKey = a.key && b.key && a.key === b.key;
  const overlap = Math.abs((a.x || 0) - (b.x || 0)) < 2 &&
    Math.abs((a.y || 0) - (b.y || 0)) < 2 &&
    Math.abs((a.w || 0) - (b.w || 0)) < 2 &&
    Math.abs((a.h || 0) - (b.h || 0)) < 2;

  return Boolean((sameKey || sameLabel) && overlap);
}

function buildLinkedDragGroup(app, selected) {
  if (!selected?.rect) return [];

  /**
   * Nur sichtbare Elemente der aktiven Page verlinken. Offpage-Controls
   * wie UI.subButtons bleiben zwar im app.ui-State, dürfen aber nicht mit
   * Campaign-/Dialog-/Info-Rects gekoppelt oder mitverschoben werden.
   */
  const all = collectUiRects(app);
  const seenRects = new WeakSet();
  const group = [];

  for (const item of all) {
    if (!item?.rect || seenRects.has(item.rect)) continue;
    if (!rectsAreSameUiControl(selected, item)) continue;

    seenRects.add(item.rect);
    group.push({
      path: item.path,
      rect: item.rect,
      start: window.Utils?.cloneRect?.(item.rect) || { ...item.rect },
      identity: getUiRectIdentity(item)
    });
  }

  if (!group.length) {
    group.push({
      path: selected.path,
      rect: selected.rect,
      start: window.Utils?.cloneRect?.(selected.rect) || { ...selected.rect },
      identity: getUiRectIdentity(selected)
    });
  }

  return group;
}

function getLiveUiRectByPath(app, path) {
  if (!app || !path) return null;

  if (window.Utils?.getByPath) {
    const direct = window.Utils.getByPath(app, path);
    if (isRectLike(direct)) return direct;
  }

  const fallback = getByPathFallback(app, path);
  return isRectLike(fallback) ? fallback : null;
}

function rebindDragItemToLiveRect(app, item) {
  if (!item?.path) return item?.rect || null;

  const live = getLiveUiRectByPath(app, item.path);
  if (!live || live === item.rect) return item?.rect || live || null;

  /**
   * Dynamische Renderer-Listen, besonders ui.campaignStationButtons,
   * werden pro Frame neu aufgebaut. Ohne Rebind zeigt der Editor nach dem
   * nächsten Render-Tick auf ein veraltetes Rect-Objekt und die Station wirkt
   * im F4-Modus nicht editierbar.
   */
  item.rect = live;
  return live;
}

function applyLinkedDragGroup(app, ed, dx, dy, ev = {}) {
  const group = Array.isArray(ed.dragGroup) && ed.dragGroup.length
    ? ed.dragGroup
    : [{ path: ed.selected?.path || "", rect: ed.selected?.rect, start: ed.rectStart }];

  const g = Math.max(1, ed.gridSize || 10);
  /**
   * Snap-to-grid ist jetzt strikt an den Debug-Schalter gekoppelt.
   * Wenn Snap OFF ist, bleibt die Positionierung frei und pixelgenau.
   * ALT dient als temporärer Free-Move-Override, falls Snap ON ist.
   */
  const snap = !!ed.snapEnabled && !ev.altKey;

  for (const item of group) {
    const r = rebindDragItemToLiveRect(app, item);
    const s = item.start;
    if (!r || !s) continue;

    if (ed.resizing) {
      r.w = Math.max(8, s.w + dx);
      r.h = Math.max(8, s.h + dy);
    } else {
      r.x = s.x + dx;
      r.y = s.y + dy;
    }

    if (snap) {
      r.x = Math.round(r.x / g) * g;
      r.y = Math.round(r.y / g) * g;
      r.w = Math.round(r.w / g) * g;
      r.h = Math.round(r.h / g) * g;
    }

    r.debugLocked = true;

    if (String(item.path || "").startsWith("ui.hud.") || isCampaignRectPath(item.path) || isDialogRelativeRectPath(app, item.path)) {
      const rel = serializeRectForPath(app, item.path, r);
      r.rx = rel.rx;
      r.ry = rel.ry;
      r.rw = rel.rw;
      r.rh = rel.rh;
      r.anchor = rel.anchor;
      r.reference = rel.reference;
      r.debugRuntimeEdited = true;
    }
  }

  app.useDebugLayout = true;
}

function getCurrentOverlayRect(app) {
  const renderer = app?.renderer || null;
  const r = renderer?.lastOverlayRect || (typeof renderer?.computeOverlayRect === "function" ? renderer.computeOverlayRect(app) : null);

  if (r && Number.isFinite(r.x) && Number.isFinite(r.y) && r.w > 0 && r.h > 0) {
    return r;
  }

  const canvas = renderer?.canvas || app?.canvas || null;
  const bounds = canvas?.getBoundingClientRect?.();
  return {
    x: 0,
    y: 0,
    w: Math.max(1, Number(bounds?.width || renderer?.layoutWidth || window.innerWidth || canvas?.width || 1)),
    h: Math.max(1, Number(bounds?.height || renderer?.layoutHeight || window.innerHeight || canvas?.height || 1))
  };
}

function isCampaignRectPath(path) {
  const key = String(path || "");
  return (
    key.startsWith("ui.campaign") ||
    key.startsWith("ui.campaignChapterButtons.") ||
    key.startsWith("ui.campaignStationButtons.") ||
    key.startsWith("ui.campaignLoadoutButtons.") ||
    key.startsWith("ui.campaignPickerButtons.")
  );
}

function isVolatileRuntimeRectPath(path) {
  const key = String(path || "");
  return (
    key === "ui.gameStartButton" ||
    key.endsWith(".gameStartButton") ||
    key === "ui.pointer" ||
    key.startsWith("ui._")
  );
}

function getDialogAnchorForPath(app, path) {
  const key = String(path || "");
  const ui = app?.ui || {};

  const overlay = () => {
    const r = getCurrentOverlayRect(app);
    return { name: "overlay", rect: r };
  };

  if (key === "ui.profileDialog") return overlay();
  if (key.startsWith("ui.profile") && key !== "ui.profileStatsBack" && key !== "ui.profileStatsDialog" && key !== "ui.profileStatsClose") {
    return ui.profileDialog ? { name: "profileDialog", rect: ui.profileDialog } : overlay();
  }

  if (key === "ui.profileStatsDialog") return overlay();
  if (key === "ui.profileStatsClose") {
    return ui.profileStatsDialog ? { name: "profileStatsDialog", rect: ui.profileStatsDialog } : overlay();
  }

  if (key === "ui.settingsPanel") return overlay();
  if (key === "ui.settingsClose" || key.startsWith("ui.settingControlRects.")) {
    return ui.settingsPanel ? { name: "settingsPanel", rect: ui.settingsPanel } : overlay();
  }

  if (key === "ui.tutorialPopupDialog") return overlay();
  if (key === "ui.tutorialPopupClose" || key === "ui.tutorialPopupScrollArea") {
    return ui.tutorialPopupDialog ? { name: "tutorialPopupDialog", rect: ui.tutorialPopupDialog } : overlay();
  }

  return null;
}

function isDialogRelativeRectPath(app, path) {
  return !!getDialogAnchorForPath(app, path);
}

function getRelativeRectForAnchor(rect, anchorName, ref) {
  if (!rect || !ref || ref.w <= 0 || ref.h <= 0) return null;
  return {
    rx: Number(((rect.x - ref.x) / ref.w).toFixed(6)),
    ry: Number(((rect.y - ref.y) / ref.h).toFixed(6)),
    rw: Number((rect.w / ref.w).toFixed(6)),
    rh: Number((rect.h / ref.h).toFixed(6)),
    anchor: anchorName,
    reference: `${anchorName}_${Math.round(ref.w)}x${Math.round(ref.h)}`
  };
}

function applyRelativeRectToTarget(app, path, target, src) {
  const anchor = getDialogAnchorForPath(app, path);
  const ref = anchor?.rect || null;
  const rx = Number(src?.rx);
  const ry = Number(src?.ry);
  const rw = Number(src?.rw);
  const rh = Number(src?.rh);

  if (!target || !ref || ref.w <= 0 || ref.h <= 0 || !Number.isFinite(rx) || !Number.isFinite(ry)) return false;

  target.x = Math.round(ref.x + rx * ref.w);
  target.y = Math.round(ref.y + ry * ref.h);
  if (Number.isFinite(rw) && rw > 0) target.w = Math.max(1, Math.round(rw * ref.w));
  if (Number.isFinite(rh) && rh > 0) target.h = Math.max(1, Math.round(rh * ref.h));
  target.rx = rx;
  target.ry = ry;
  if (Number.isFinite(rw)) target.rw = rw;
  if (Number.isFinite(rh)) target.rh = rh;
  target.anchor = src.anchor || anchor.name;
  target.reference = src.reference || `${anchor.name}_${Math.round(ref.w)}x${Math.round(ref.h)}`;
  target.debugRuntimeEdited = true;
  return true;
}

function getCurrentCampaignReferenceRect(app) {
  const ref = app?.ui?.campaignImageRect || null;

  if (ref && Number.isFinite(ref.x) && Number.isFinite(ref.y) && ref.w > 0 && ref.h > 0) {
    return ref;
  }

  const canvas = app?.renderer?.canvas || app?.canvas || null;
  return {
    x: 0,
    y: 0,
    w: Math.max(1, Number(canvas?.width || app?.renderer?.layoutWidth || window.innerWidth || 1)),
    h: Math.max(1, Number(canvas?.height || app?.renderer?.layoutHeight || window.innerHeight || 1))
  };
}

function serializeRectForPath(app, path, rect) {
  const out = {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    w: Math.round(rect.w),
    h: Math.round(rect.h),
    debugLocked: !!rect.debugLocked
  };

  if (String(path || "").startsWith("ui.hud.")) {
    const overlay = getCurrentOverlayRect(app);
    out.rx = Number(((rect.x - overlay.x) / overlay.w).toFixed(6));
    out.ry = Number(((rect.y - overlay.y) / overlay.h).toFixed(6));
    out.rw = Number((rect.w / overlay.w).toFixed(6));
    out.rh = Number((rect.h / overlay.h).toFixed(6));
    out.anchor = "overlay";
    out.reference = "hud_slices_1536x1024";
  } else if (isCampaignRectPath(path) && !String(path || "").startsWith("ui.campaignImageRect")) {
    const ref = getCurrentCampaignReferenceRect(app);
    out.rx = Number(((rect.x - ref.x) / ref.w).toFixed(6));
    out.ry = Number(((rect.y - ref.y) / ref.h).toFixed(6));
    out.rw = Number((rect.w / ref.w).toFixed(6));
    out.rh = Number((rect.h / ref.h).toFixed(6));
    out.anchor = "campaignImageRect";
    out.reference = `campaign_image_${Math.round(ref.w)}x${Math.round(ref.h)}`;
  } else {
    const anchor = getDialogAnchorForPath(app, path);
    const rel = anchor ? getRelativeRectForAnchor(rect, anchor.name, anchor.rect) : null;
    if (rel) {
      out.rx = rel.rx;
      out.ry = rel.ry;
      out.rw = rel.rw;
      out.rh = rel.rh;
      out.anchor = rel.anchor;
      out.reference = rel.reference;
    }
  }

  return out;
}
