/**
 * utils.js
 * ---------------------------------------------------------------------------
 * BudCatcher BudStorm Drop Control
 * ---------------------------------------------------------------------------
 * Zentrale, kleine Helferfunktionen.
 *
 * Wichtig:
 * - Keine Gameplay-Logik.
 * - Keine Debug-State-Logik.
 * - Keine direkten Abhängigkeiten zu app, renderer oder Audio.
 * - Diese Datei stellt nur generische Werkzeuge bereit.
 */

window.Utils = {
  /**
   * -------------------------------------------------------------------------
   * clamp(value, min, max)
   * -------------------------------------------------------------------------
   * Begrenzung eines Zahlenwertes.
   *
   * Beispiel:
   * Utils.clamp(120, 0, 100) → 100
   */
  clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  },

  /**
   * -------------------------------------------------------------------------
   * lerp(a, b, t)
   * -------------------------------------------------------------------------
   * Lineare Interpolation zwischen a und b.
   * t = 0 → a
   * t = 1 → b
   */
  lerp(a, b, t) {
    return a + (b - a) * this.clamp(t, 0, 1);
  },

  /**
   * -------------------------------------------------------------------------
   * isFiniteNumber(value)
   * -------------------------------------------------------------------------
   * Sichere Prüfung auf echte finite Zahl.
   */
  isFiniteNumber(value) {
    return Number.isFinite(Number(value));
  },

  /**
   * -------------------------------------------------------------------------
   * isRect(obj)
   * -------------------------------------------------------------------------
   * Erkennt UI-/Canvas-Rechtecke im Format:
   * { x, y, w, h }
   *
   * Wird vom Debug-UI-Editor genutzt, ist aber bewusst generisch gehalten.
   */
  isRect(obj) {
    return (
      obj &&
      typeof obj === "object" &&
      Number.isFinite(obj.x) &&
      Number.isFinite(obj.y) &&
      Number.isFinite(obj.w) &&
      Number.isFinite(obj.h)
    );
  },

  /**
   * -------------------------------------------------------------------------
   * hitRect(rect, x, y)
   * -------------------------------------------------------------------------
   * Prüft, ob ein Punkt innerhalb eines Rechtecks liegt.
   */
  hitRect(rect, x, y) {
    if (!this.isRect(rect)) return false;

    return (
      x >= rect.x &&
      x <= rect.x + rect.w &&
      y >= rect.y &&
      y <= rect.y + rect.h
    );
  },

  /**
   * -------------------------------------------------------------------------
   * snapValue(value, grid)
   * -------------------------------------------------------------------------
   * Rundet einen Wert auf ein Raster.
   *
   * Beispiel:
   * Utils.snapValue(113, 10) → 110
   */
  snapValue(value, grid = 10) {
    const g = Math.max(1, Number(grid) || 1);
    return Math.round(value / g) * g;
  },

  /**
   * -------------------------------------------------------------------------
   * snapRect(rect, grid)
   * -------------------------------------------------------------------------
   * Rastert x/y/w/h eines Rechtecks.
   */
  snapRect(rect, grid = 10) {
    if (!this.isRect(rect)) return rect;

    rect.x = this.snapValue(rect.x, grid);
    rect.y = this.snapValue(rect.y, grid);
    rect.w = Math.max(4, this.snapValue(rect.w, grid));
    rect.h = Math.max(4, this.snapValue(rect.h, grid));

    return rect;
  },

  /**
   * -------------------------------------------------------------------------
   * cloneRect(rect)
   * -------------------------------------------------------------------------
   * Erstellt eine einfache Kopie eines Rechtecks.
   */
  cloneRect(rect) {
    if (!this.isRect(rect)) {
      return { x: 0, y: 0, w: 0, h: 0 };
    }

    return {
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h
    };
  },

  /**
   * -------------------------------------------------------------------------
   * clampRect(rect, bounds)
   * -------------------------------------------------------------------------
   * Begrenzung eines Rechtecks innerhalb eines anderen Rechtecks.
   * Nützlich für UI-Editor und Canvas-Safe-Area.
   */
  clampRect(rect, bounds) {
    if (!this.isRect(rect) || !this.isRect(bounds)) return rect;

    rect.w = Math.max(1, Math.min(rect.w, bounds.w));
    rect.h = Math.max(1, Math.min(rect.h, bounds.h));

    rect.x = this.clamp(rect.x, bounds.x, bounds.x + bounds.w - rect.w);
    rect.y = this.clamp(rect.y, bounds.y, bounds.y + bounds.h - rect.h);

    return rect;
  },

  /**
   * -------------------------------------------------------------------------
   * getByPath(root, path)
   * -------------------------------------------------------------------------
   * Liest verschachtelte Werte über einen String-Pfad.
   *
   * Beispiel:
   * Utils.getByPath(app, "ui.gameStartButton")
   */
  getByPath(root, path) {
    if (!root || !path) return undefined;

    const parts = String(path).split(".");
    let obj = root;

    for (const part of parts) {
      if (!part) continue;
      obj = obj?.[part];
      if (obj === undefined || obj === null) return undefined;
    }

    return obj;
  },

  /**
   * -------------------------------------------------------------------------
   * setByPath(root, path, value)
   * -------------------------------------------------------------------------
   * Setzt verschachtelte Werte über einen String-Pfad.
   *
   * Gibt true zurück, wenn der Wert gesetzt werden konnte.
   */
  setByPath(root, path, value) {
    if (!root || !path) return false;

    const parts = String(path).split(".").filter(Boolean);
    if (!parts.length) return false;

    let obj = root;

    for (let i = 0; i < parts.length - 1; i += 1) {
      const key = parts[i];

      if (!obj[key] || typeof obj[key] !== "object") {
        return false;
      }

      obj = obj[key];
    }

    obj[parts[parts.length - 1]] = value;
    return true;
  },

  /**
   * -------------------------------------------------------------------------
   * downloadTextFile(filename, content, mime)
   * -------------------------------------------------------------------------
   * Kleiner Export-Helper.
   *
   * Hinweis:
   * Das erzeugt kurzzeitig ein <a>-Element, ist aber kein UI-/Gameplay-DOM.
   * Es wird nur bei explizitem Export genutzt.
   */
  downloadTextFile(filename, content, mime = "text/plain;charset=utf-8") {
    const blob = new Blob([String(content ?? "")], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = filename || "download.txt";

    document.body.appendChild(a);
    a.click();
    a.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  /**
   * -------------------------------------------------------------------------
   * downloadJson(filename, data)
   * -------------------------------------------------------------------------
   * Exportiert ein Objekt als formatierte JSON-Datei.
   */
  downloadJson(filename, data) {
    this.downloadTextFile(
      filename || "data.json",
      JSON.stringify(data ?? {}, null, 2),
      "application/json;charset=utf-8"
    );
  },

  /**
   * -------------------------------------------------------------------------
   * roundRect(ctx, x, y, w, h, r)
   * -------------------------------------------------------------------------
   * Erzeugt einen abgerundeten Rechteck-Pfad.
   *
   * Wichtig:
   * Diese Funktion zeichnet noch nicht selbst.
   * Danach ctx.fill() oder ctx.stroke() aufrufen.
   */
  roundRect(ctx, x, y, w, h, r) {
    // Defensiv: negative/ungültige Maße und Radius robust normalisieren.
    // Wir nutzen bewusst keine arcTo-API mehr, da diese bei negativen Radien
    // sofort mit IndexSizeError abbricht (browserseitig hard error).
    const rawX = Number(x) || 0;
    const rawY = Number(y) || 0;
    const rawW = Number(w) || 0;
    const rawH = Number(h) || 0;

    const x0 = rawW >= 0 ? rawX : rawX + rawW;
    const y0 = rawH >= 0 ? rawY : rawY + rawH;
    const wAbs = Math.abs(rawW);
    const hAbs = Math.abs(rawH);

    const reqRadius = Math.max(0, Number(r) || 0);
    const rr = Math.max(0, Math.min(reqRadius, wAbs / 2, hAbs / 2));

    ctx.beginPath();

    if (wAbs <= 0 || hAbs <= 0) {
      ctx.rect(x0, y0, wAbs, hAbs);
      return;
    }

    if (rr <= 0) {
      ctx.rect(x0, y0, wAbs, hAbs);
      return;
    }

    ctx.moveTo(x0 + rr, y0);
    ctx.lineTo(x0 + wAbs - rr, y0);
    ctx.quadraticCurveTo(x0 + wAbs, y0, x0 + wAbs, y0 + rr);
    ctx.lineTo(x0 + wAbs, y0 + hAbs - rr);
    ctx.quadraticCurveTo(x0 + wAbs, y0 + hAbs, x0 + wAbs - rr, y0 + hAbs);
    ctx.lineTo(x0 + rr, y0 + hAbs);
    ctx.quadraticCurveTo(x0, y0 + hAbs, x0, y0 + hAbs - rr);
    ctx.lineTo(x0, y0 + rr);
    ctx.quadraticCurveTo(x0, y0, x0 + rr, y0);
    ctx.closePath();
  }
};