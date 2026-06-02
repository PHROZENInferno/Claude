// gfx/screen-gfx.js
// Phase 5: Screen-GFX core helpers + BudGfxInfo facade. Screen pages live in screen-*-gfx.js.
(function (global) {
  "use strict";

function getLayoutSizeFromContext(ctx) {
  if (window.BudFX?.getLayoutSizeFromContext) {
    return window.BudFX.getLayoutSizeFromContext(ctx);
  }
  const renderer = window.BCBSDC_RENDERER || null;
  const rect = ctx?.canvas?.getBoundingClientRect?.();
  return {
    w: Math.max(1, Number(renderer?.layoutWidth || rect?.width || window.innerWidth || ctx?.canvas?.width || 960)),
    h: Math.max(1, Number(renderer?.layoutHeight || rect?.height || window.innerHeight || ctx?.canvas?.height || 600))
  };
}



function uiPathKey(value, fallback = "rect") {
  const key = String(value || fallback).trim().replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "");
  return key || fallback;
}

function getDynamicDialogAnchorRect(app, path) {
  const key = String(path || "");
  const ui = app?.ui || {};
  const { w, h } = getLayoutSizeFromContext(window.BCBSDC_RENDERER?.ctx || {});
  const overlay = { x: 0, y: 0, w: Math.max(1, w), h: Math.max(1, h) };

  if (key === "ui.profileStatsDialog" || key === "ui.settingsPanel" || key === "ui.tutorialPopupDialog") return overlay;
  if (key === "ui.profileStatsClose") return ui.profileStatsDialog || overlay;
  if (key === "ui.settingsClose" || key.startsWith("ui.settingControlRects.")) return ui.settingsPanel || overlay;
  if (key === "ui.tutorialPopupClose" || key === "ui.tutorialPopupScrollArea") return ui.tutorialPopupDialog || overlay;
  return null;
}

function applyRelativeDebugRect(app, rect, path, source) {
  if (!rect || !source) return false;
  const anchor = getDynamicDialogAnchorRect(app, path);
  if (!anchor || anchor.w <= 0 || anchor.h <= 0) return false;

  const rx = Number(source.rx);
  const ry = Number(source.ry);
  const rw = Number(source.rw);
  const rh = Number(source.rh);
  if (!Number.isFinite(rx) || !Number.isFinite(ry)) return false;

  rect.x = Math.round(anchor.x + rx * anchor.w);
  rect.y = Math.round(anchor.y + ry * anchor.h);
  if (Number.isFinite(rw) && rw > 0) rect.w = Math.max(1, Math.round(rw * anchor.w));
  if (Number.isFinite(rh) && rh > 0) rect.h = Math.max(1, Math.round(rh * anchor.h));
  rect.rx = rx;
  rect.ry = ry;
  if (Number.isFinite(rw)) rect.rw = rw;
  if (Number.isFinite(rh)) rect.rh = rh;
  rect.anchor = source.anchor || "overlay";
  rect.reference = source.reference || "dialog_relative";
  rect.debugLocked = source.debugLocked !== false;
  rect.debugRuntimeEdited = true;
  return true;
}

function applyDynamicDebugRect(app, rect, path, previous = null) {
  if (!rect || !path) return rect;

  if (app?.useDebugLayout && previous?.debugLocked && previous.w > 0 && previous.h > 0) {
    if (!applyRelativeDebugRect(app, rect, path, previous)) {
      rect.x = previous.x;
      rect.y = previous.y;
      rect.w = previous.w;
      rect.h = previous.h;
      rect.debugLocked = true;
    }
  }

  const projectRect = window.BCBSDC_PROJECT_CONFIG?.layout?.[String(path || "")] || null;
  if (projectRect) {
    applyRelativeDebugRect(app, rect, path, projectRect);
  }

  if (window.UI?.applyFixedProjectRect) {
    window.UI.applyFixedProjectRect(rect, path);
  }

  rect.debugPath = path;
  return rect;
}

  const parts = global.BudGfxScreenParts = Object.assign(global.BudGfxScreenParts || {}, {
    getLayoutSizeFromContext,
    uiPathKey,
    getDynamicDialogAnchorRect,
    applyRelativeDebugRect,
    applyDynamicDebugRect
  });

  const noop = () => undefined;
  function pick(name) {
    return parts[name] || noop;
  }

  function refreshBudGfxInfo() {
    global.BudGfxInfo = Object.freeze({
      drawProfileDialog: pick("drawProfileDialog"),
      drawProfileSelect: pick("drawProfileSelect"),
      drawProfileCreate: pick("drawProfileCreate"),
      drawProfileConfirm: pick("drawProfileConfirm"),
      drawPlayerStatsPage: pick("drawPlayerStatsPage"),
      drawSocialMessagesPage: pick("drawSocialMessagesPage"),
      drawSettingsScreen: pick("drawSettingsScreen"),
      drawMenuInfoScreen: pick("drawMenuInfoScreen"),
      drawTutorialDetailPopup: pick("drawTutorialDetailPopup"),
      drawDailyInfoScreen: pick("drawDailyInfoScreen"),
      drawButton: pick("drawButton"),
      drawDialogButton: pick("drawDialogButton")
    });
    global.BCBGfxRefresh?.();
    return global.BudGfxInfo;
  }

  global.BudGfxScreenRefresh = refreshBudGfxInfo;
  refreshBudGfxInfo();
})(window);
