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

  /**
   * 1.9.8 hotfix-r26: Auto-Repair fuer interaktive Ueberlappungen.
   *
   * Wenn zwei klickbare Elemente sich auf einem Standard-Mobile-Viewport
   * ueberschneiden, wird das untere/laengere Rect vertikal nach unten
   * verschoben, bis die Ueberlappung verschwindet. Der Fix wird auch in das
   * Live-app.ui-Objekt geschrieben (nicht nur in den skalierten Snapshot),
   * damit der naechste Frame schon die korrigierte Position rendert.
   *
   * Die Funktion ist konservativ: sie nimmt nur eine vertikale Verschiebung
   * vor, niemals horizontale Re-Layouts. Falls die Korrektur das Element
   * unter den Viewport schiebt, wird der Fix nicht angewendet und das Pair
   * weiterhin als Warning gemeldet.
   */
  function resolveInteractiveOverlap(app, fromW, fromH, target, a, b) {
    if (!app || !app.ui) return false;
    const sx = fromW / Math.max(1, target.w);
    const sy = fromH / Math.max(1, target.h);

    // Reach the live runtime rect from the dotted key path (e.g. "ui.profileBack").
    const resolveLiveRect = (dottedKey) => {
      const parts = String(dottedKey || "").split(".");
      if (parts.shift() !== "ui") return null;
      let node = app.ui;
      for (const segment of parts) {
        if (!node || typeof node !== "object") return null;
        node = node[segment];
      }
      return (node && Number.isFinite(node.x) && Number.isFinite(node.y) && Number.isFinite(node.w) && Number.isFinite(node.h)) ? node : null;
    };

    const liveA = resolveLiveRect(a.key);
    const liveB = resolveLiveRect(b.key);
    if (!liveA || !liveB) return false;

    // Move the lower/larger one downward in target space, scale back to live coords.
    const lower = (a.scaled.y + a.scaled.h / 2) >= (b.scaled.y + b.scaled.h / 2) ? { live: liveA, scaled: a.scaled } : { live: liveB, scaled: b.scaled };
    const upper = lower.live === liveA ? { live: liveB, scaled: b.scaled } : { live: liveA, scaled: a.scaled };
    const requiredScaledY = upper.scaled.y + upper.scaled.h + PAD + 1;
    if (lower.scaled.y >= requiredScaledY) return false;

    const deltaScaled = requiredScaledY - lower.scaled.y;
    const deltaLive = Math.ceil(deltaScaled * sy);
    const proposedY = lower.live.y + deltaLive;
    if (proposedY + lower.live.h > fromH - 4) return false; // would leave viewport

    lower.live.y = proposedY;
    lower.scaled.y += deltaScaled;
    return true;
  }

  /**
   * Auto-Repair fuer Overflow ueber den Viewport hinaus.
   * Nutzt BCBSDCDialogGuard.clampRect falls vorhanden.
   */
  function resolveOverflow(app, fromW, fromH, target, item) {
    if (!app || !app.ui || !global.BCBSDCDialogGuard?.clampRect) return false;
    const parts = String(item.key || "").split(".");
    if (parts.shift() !== "ui") return false;
    let node = app.ui;
    for (const segment of parts) {
      if (!node || typeof node !== "object") return false;
      node = node[segment];
    }
    if (!node || !Number.isFinite(node.x) || !Number.isFinite(node.y)) return false;

    const bounds = global.BCBSDCDialogGuard.viewportBounds(fromW, fromH, 4);
    global.BCBSDCDialogGuard.clampRect(node, bounds, 4);
    // Update scaled snapshot for further pair-checks in same pass.
    const sx = target.w / Math.max(1, fromW);
    const sy = target.h / Math.max(1, fromH);
    item.scaled = { x: node.x * sx, y: node.y * sy, w: node.w * sx, h: node.h * sy };
    return true;
  }

  function validate(app, screen, width, height) {
    const fromW = Math.max(1, Number(width || global.innerWidth || 1));
    const fromH = Math.max(1, Number(height || global.innerHeight || 1));
    const rects = collectRects(app);
    const warnings = [];
    const repairs = [];
    // 1.9.8 hotfix-r26: Auto-Repair-Modus kann ueber BCBSDC_AUTO_REPAIR_UI
    // deaktiviert werden (Debug-Editor). Standard: aktiv.
    const autoRepairEnabled = global.BCBSDC_AUTO_REPAIR_UI !== false;
    for (const target of TARGETS) {
      const scaled = rects.map((item) => ({ ...item, scaled: scaleRect(item.rect, fromW, fromH, target.w, target.h) }));
      for (const item of scaled) {
        const r = item.scaled;
        if (r.x < -PAD || r.y < -PAD || r.x + r.w > target.w + PAD || r.y + r.h > target.h + PAD) {
          if (autoRepairEnabled && resolveOverflow(app, fromW, fromH, target, item)) {
            repairs.push({ target: `${target.w}x${target.h}`, key: item.key, fix: "overflow_clamped" });
          } else {
            warnings.push({ target: `${target.w}x${target.h}`, key: item.key, issue: "overflow", rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } });
          }
        }
        if (isInteractiveKey(item.key) && (r.w < MIN_TOUCH || r.h < MIN_TOUCH)) {
          warnings.push({ target: `${target.w}x${target.h}`, key: item.key, issue: "touch_too_small", rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } });
        }
      }
      const interactive = scaled.filter((item) => isInteractiveKey(item.key) && item.scaled.w > 1 && item.scaled.h > 1);
      for (let i = 0; i < interactive.length; i += 1) {
        for (let j = i + 1; j < interactive.length; j += 1) {
          if (rectsOverlap(interactive[i].scaled, interactive[j].scaled, 3)) {
            if (autoRepairEnabled && resolveInteractiveOverlap(app, fromW, fromH, target, interactive[i], interactive[j])) {
              repairs.push({ target: `${target.w}x${target.h}`, key: `${interactive[i].key}<->${interactive[j].key}`, fix: "shifted_down" });
            } else {
              warnings.push({ target: `${target.w}x${target.h}`, key: `${interactive[i].key}<->${interactive[j].key}`, issue: "interactive_overlap" });
            }
          }
        }
      }
    }
    const result = { screen: String(screen || app?.scene || "unknown"), width: fromW, height: fromH, targets: TARGETS, warnings, repairs, ok: warnings.length === 0, autoRepaired: repairs.length, checkedAt: Date.now() };
    if (app) app.mobileDialogCheck = result;
    if (warnings.length && (global.BCBSDC_DEBUG || app?.debugMode || app?.state?.debugMode)) {
      global.BCBSDCConsole?.warn?.("[MOBILE_DIALOG_CHECK]", result);
    }
    if (repairs.length && (global.BCBSDC_DEBUG || app?.debugMode || app?.state?.debugMode)) {
      global.BCBSDCConsole?.log?.("[MOBILE_DIALOG_CHECK] auto-repaired", repairs.length, "issues");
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
