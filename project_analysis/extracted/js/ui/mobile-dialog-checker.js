/**
 * ui/mobile-dialog-checker.js
 * -----------------------------------------------------------------------------
 * Automatische Mobile-Dialog-Pruefung gegen Zielgroessen bei jedem Screenwechsel
 * und jedem Layout-Refresh.
 */
(function attachMobileDialogChecker(global) {
  "use strict";

  const TARGETS = Object.freeze([
    { w: 320, h: 568 },
    { w: 360, h: 640 },
    { w: 390, h: 844 },
    { w: 430, h: 932 },
    { w: 768, h: 1024 }
  ]);
  const MIN_TOUCH = 36;
  const PAD = 4;

  function isRect(value) {
    return value && Number.isFinite(Number(value.x)) && Number.isFinite(Number(value.y)) && Number.isFinite(Number(value.w)) && Number.isFinite(Number(value.h));
  }

  function collectRects(app) {
    const ui = app?.ui || {};
    const out = [];
    for (const [key, value] of Object.entries(ui)) {
      if (isRect(value) && /dialog|profile|account|confirm|settings|tutorial|loadout|close|back|ok|input|button/i.test(key)) {
        out.push({ key: `ui.${key}`, rect: value });
      } else if (value && typeof value === "object") {
        for (const [subKey, sub] of Object.entries(value)) {
          if (isRect(sub)) out.push({ key: `ui.${key}.${subKey}`, rect: sub });
        }
      }
    }
    return out;
  }

  function scaleRect(rect, fromW, fromH, toW, toH) {
    const sx = toW / Math.max(1, fromW);
    const sy = toH / Math.max(1, fromH);
    return { x: rect.x * sx, y: rect.y * sy, w: rect.w * sx, h: rect.h * sy };
  }

  function isInteractiveKey(key) {
    return /button|back|ok|close|play|start|new|login|bind|resend|input|slider|submit|share|restart|menu/i.test(String(key || ""));
  }

  function rectsOverlap(a, b, pad = 3) {
    return global.BCBSDCDialogGuard?.rectsOverlap
      ? global.BCBSDCDialogGuard.rectsOverlap(a, b, pad)
      : !(a.x + a.w + pad <= b.x || b.x + b.w + pad <= a.x || a.y + a.h + pad <= b.y || b.y + b.h + pad <= a.y);
  }

  function validate(app, screen, width, height) {
    const fromW = Math.max(1, Number(width || global.innerWidth || 1));
    const fromH = Math.max(1, Number(height || global.innerHeight || 1));
    const rects = collectRects(app);
    const warnings = [];
    for (const target of TARGETS) {
      const scaled = rects.map((item) => ({ ...item, scaled: scaleRect(item.rect, fromW, fromH, target.w, target.h) }));
      for (const item of scaled) {
        const r = item.scaled;
        if (r.x < -PAD || r.y < -PAD || r.x + r.w > target.w + PAD || r.y + r.h > target.h + PAD) {
          warnings.push({ target: `${target.w}x${target.h}`, key: item.key, issue: "overflow", rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } });
        }
        if (isInteractiveKey(item.key) && (r.w < MIN_TOUCH || r.h < MIN_TOUCH)) {
          warnings.push({ target: `${target.w}x${target.h}`, key: item.key, issue: "touch_too_small", rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } });
        }
      }
      const interactive = scaled.filter((item) => isInteractiveKey(item.key) && item.scaled.w > 1 && item.scaled.h > 1);
      for (let i = 0; i < interactive.length; i += 1) {
        for (let j = i + 1; j < interactive.length; j += 1) {
          if (rectsOverlap(interactive[i].scaled, interactive[j].scaled, 3)) {
            warnings.push({ target: `${target.w}x${target.h}`, key: `${interactive[i].key}<->${interactive[j].key}`, issue: "interactive_overlap" });
          }
        }
      }
    }
    const result = { screen: String(screen || app?.scene || "unknown"), width: fromW, height: fromH, targets: TARGETS, warnings, ok: warnings.length === 0, checkedAt: Date.now() };
    if (app) app.mobileDialogCheck = result;
    if (warnings.length && (global.BCBSDC_DEBUG || app?.debugMode || app?.state?.debugMode)) {
      global.BCBSDCConsole?.warn?.("[MOBILE_DIALOG_CHECK]", result);
    }
    return result;
  }

  function validateOnScreen(app, width, height) {
    const screen = String(app?.scene || "unknown");
    const key = `${screen}:${Math.round(width || global.innerWidth)}x${Math.round(height || global.innerHeight)}`;
    if (app && app._mobileDialogCheckKey === key) return app.mobileDialogCheck || null;
    if (app) app._mobileDialogCheckKey = key;
    return validate(app, screen, width, height);
  }

  global.BCBSDCMobileDialogCheck = Object.freeze({ version: "mobile-dialog-check-v1.9.8", targets: TARGETS, validate, validateOnScreen });
})(window);
