# Technisches Audit – BudCatcher BudStorm – Drop Control v1.9.8

**Audit-Tiefe:** Vollständiges Audit (Tiefe 1c) · **Fokus:** Architektur, Performance, Cross-Platform, Sicherheit, Build, **UI-Überlagerungen** (mobil + Desktop) · **Sprache:** Deutsch

---

## 0. Projekt-Steckbrief

| Kategorie | Wert |
|---|---|
| Stack | HTML5 Canvas (Vanilla JS, IIFE-Module) + PHP-Backend + MySQL/JSON-Hybrid + Service-Worker-PWA |
| Codezeilen | **102 567 LOC** über JS/PHP/CSS/HTML |
| JS-Dateien | **222** (sequenziell via `loader-manifest.js`) |
| PHP-Dateien | **37** (api.php Router + 6 sql_runtime-Module) |
| SQL-Migrations | 21 Dateien (000–016) |
| Sprachen | 5 (de/en/pt/zh/nl) — je 2 435 Zeilen, identische Struktur |
| Größte Dateien | `pixi-vfx-layer.js` (1 763 LOC), `spawn-system.js` (1 451), `drop-system.js` (1 306), `storage.php` (2 131), `api.php` (1 519), `anticheat.php` (1 201) |
| Bauversion | `BCBSDC2-1.9.8` / Patch `1.9.8:25` |

---

## 1. Executive Summary (Top-Findings)

| # | Schweregrad | Bereich | Befund |
|---|---|---|---|
| 1 | **KRITISCH** | UI | Konkurrierende Layout-Quellen (Responsive ↔ Project-Config ↔ Debug-Lock) erzeugen reproduzierbare Überlagerungen |
| 2 | **KRITISCH** | UI | Vier verschiedene Design-Referenzauflösungen (2724×1440 / 2719×1045 / 1536×1024 / 3120×1200) ohne gemeinsame Quelle |
| 3 | **HOCH** | UI | HUD-Rechtecke mit zu kleinem Innenpadding (Mobile-Reihe-1: nur 0.030 Lücke zwischen Boxen) |
| 4 | **HOCH** | UI | Boss-Healthbar überlappt HUD-Reihe-2 (Combo/Drone) bei `r.y + r.h*0.118` |
| 5 | **HOCH** | UI | DOM-Inputs (z-50) vs. Attract-Video-Overlay (z-2 147 481 000) – nicht koordiniert |
| 6 | **HOCH** | UI | Auto-Checker `mobile-dialog-checker.js` warnt, **repariert aber nicht** (silent fail in Prod) |
| 7 | **MITTEL** | Perf. | 5 Sprachpacks werden **gleichzeitig synchron** geladen (≈ 12 200 Stringzeilen RAM, dauerhaft) |
| 8 | **MITTEL** | Perf. | 222 JS-Dateien sequenziell `async=false, defer=false` → blockiert First Paint |
| 9 | **MITTEL** | Perf. | `console.log` indirekt über `BCBSDCConsole`, aber Debug-Profiler-Frames werden auch ohne Debug-Flag aktualisiert |
| 10 | **MITTEL** | Sec. | 28× `@`-Error-Suppression in PHP – versteckt Probleme statt sie zu adressieren |
| 11 | **MITTEL** | Sec. | Hybrider Storage: JSON-File **und** SQL → Konsistenzrisiko bei Highscores/Profilen |
| 12 | **MITTEL** | Build | Service-Worker löscht ALLE alten Caches im `install` – bricht Offline während Update |
| 13 | **NIEDRIG** | Code | Riesige Funktionen (`updateMenuLayout` 470 LOC, `drawHud` ~700 LOC) – schwer wartbar |
| 14 | **NIEDRIG** | Code | Deutsch/Englisch gemischt in Kommentaren, Variablen und Labels |

---

## 2. Hauptfokus: UI-Überlagerungen (Mobile + Desktop)

### 2.1 Root-Cause-Analyse

**Drei Layout-Pipelines schreiben dieselben Rechtecke nacheinander:**

```
1. Responsive Compute   (ui/menu-layout.js, ui/dialogs.js)
        │
        ▼
2. applyFixedProjectRect(rect, "ui.xxx")     ← überschreibt mit project-config.json
        │
        ▼
3. applyDebugLockedRect(rect, prev, "ui.xxx") ← überschreibt mit Runtime-Edit
```

Datei: `js/ui/dialogs.js`, Zeilen 271–316 → 23 Felder werden zweifach überschrieben. Die initiale responsive Berechnung wird damit teilweise verworfen, **ohne dass die Reihenfolge Mobile vs. Desktop einheitlich erzwungen wird**.

**Konsequenz:** Auf Geräten mit Viewport, der nicht der Design-Referenz entspricht, landen `profileLogin`, `profileNew`, `profileBack` und `profileConfirmPlay` auf überlappenden y-Koordinaten.

### 2.2 Vier konkurrierende Design-Referenzen

| Datei | Referenz | Verwendung |
|---|---|---|
| `js/ui/menu-layout.js:223` | **2724 × 1440** | Intro-Start-Button |
| `js/render/render-overlays.js:65` | **2719 × 1045** | Campaign-Back-Button |
| `js/render/hud/hud-main.js:173` | **1536 × 1024** | HUD-Legacy-Fallback |
| `js/ui/layout.js:199` | **3120 × 1200** | Heuristik für Editor-Locks |
| `manifest.json (project-config)` | **900 × 600** | baseWidth/baseHeight |

→ Skalierungs-Drift: Ein Rect, das mit Basis 2724 berechnet wurde und auf einem Editor-Lock mit Basis 3120 sitzt, wird bei DPR ≠ 1 systematisch fehlpositioniert.

**Empfehlung:** Eine **einzige `DESIGN_REF = { w: 2724, h: 1440 }`** in `js/core/constants.js` exportieren, alle Module konsumieren ausschließlich diese Quelle.

### 2.3 HUD-Selbstüberlappungen

`js/render/hud/hud-main.js:77–96` (Mobile-Layout):

```js
buds:  { rx: 0.018, ry: 0.018, rw: 0.235, rh: 0.042 },
kills: { rx: 0.265, ry: 0.018, rw: 0.235, rh: 0.042 }, // Gap: 0.012 (≈ 5 px @ 414 br)
level: { rx: 0.512, ry: 0.018, rw: 0.145, rh: 0.042 }, // Gap: 0.012
time:  { rx: 0.669, ry: 0.018, rw: 0.313, rh: 0.042 }, // Gap: 0.012
```

Bei 320 px Breite ist die Lücke zwischen den Boxen nur **3,8 px**. Sobald Stroke-Outline (Zeile 491 `lineWidth = valuePx*0.15`) und Glow (`shadowBlur=10`) auf eine 11-px-Font geschrieben werden, beträgt der visuelle Overflow ~6 px → **Boxen berühren sich, Werte rutschen unter Nachbar-Boxen**.

**Fix:** Mindestens 0.020 Gap, Glow nur Desktop, `ctx.save()/clip()`-Block in `drawPanelValue` mit `roundRect`-Clipping (existiert in Zeile 480 – aber Glow ist Teil des Shadow vor Clip, daher unwirksam).

### 2.4 Z-Index-Chaos der DOM-Overlays

| Layer | z-index | Datei |
|---|---|---|
| `#gameCanvas` | implizit 0 | `css/base.css` |
| `#pixiVfxCanvas` | **2** | `css/base.css:61` |
| `.bc-dom-input` | **50** | `css/mobile.css:46` |
| Attract-Video-Overlay | **2 147 481 000** (≈ INT-MAX) | `js/ui/attract-video-overlay.js:37` |

→ Wenn Attract-Mode getriggert wird, während ein DOM-Input fokussiert ist (z.B. Profil-Erstellen), bleibt das Overlay über dem Input und der User kann nicht weiterschreiben – auf iOS hat das den zusätzlichen Nebeneffekt, dass die Bildschirmtastatur einfriert.

**Fix:** Definierte z-index-Skala in `css/base.css`:

```css
:root {
  --z-game: 0;
  --z-pixi-vfx: 5;
  --z-hud-overlay: 10;
  --z-dom-input: 50;
  --z-dialog-modal: 100;
  --z-attract-overlay: 200;
  --z-toast: 300;
}
```

### 2.5 Dialog-Stacking auf Profil-Scenes

`js/ui/dialogs.js:144–151`:

```js
if (mobileProfileActions) {
  app.ui.profileBack   = { x: ..., y: dialogButtonY, ... };
  app.ui.profileNew    = { x: ..., y: dialogButtonY - dialogButtonH - dialogButtonGap, ... };
  app.ui.profileLogin  = { x: ..., y: dialogButtonY - (dialogButtonH + dialogButtonGap) * 2, ... };
}
```

`profileLogin.y` kann bei kompaktem Dialog (`compactDialog = d.h < 360`) negativ werden, sobald drei Buttons + Account-Form gestapelt sind. Es gibt **keine Untergrenze** gegen `d.y + headerH`. Folge: Login-Button wandert über den Dialog-Header.

**Fix:**
```js
const minY = d.y + Math.round(d.h * 0.18);
app.ui.profileLogin.y = Math.max(minY, app.ui.profileLogin.y);
```

### 2.6 Boss-Healthbar überlappt HUD-Reihe-2

`js/render/hud/hud-main.js:709`:
```js
const y = Math.max(r.y + r.h * (mobileHud ? 0.155 : 0.118), ...);
```

Desktop HUD-Reihe-2 (`droneLevel`, `combo`) liegt bei `ry: 0.084 + rh: 0.052 = 0.136`. Boss-Bar startet bei 0.118 → **Überlappung 18 % der Bar-Höhe**.

**Fix:** y-Anker für Boss-Bar auf `r.y + r.h * 0.145` (Desktop) anheben oder Reihe-2-HUD während Boss-Fight unsichtbar.

### 2.7 Auto-Checker existiert – aber repariert nicht

`js/ui/mobile-dialog-checker.js:80–85`:
```js
if (warnings.length && (global.BCBSDC_DEBUG || ...)) {
  global.BCBSDCConsole?.warn?.("[MOBILE_DIALOG_CHECK]", result);
}
```

Der Checker **läuft auf 5 Zielgrößen** (320×568, 360×640, 390×844, 430×932, 768×1024) und erkennt `overflow`, `touch_too_small`, `interactive_overlap` – die Warnungen werden aber **nur in Debug-Mode geloggt** und **niemals zur Korrektur verwendet**.

**Empfehlung:** Pipeline einbauen, die `interactive_overlap`-Warnungen automatisch über `dialog-guard.js::clampRect` auflöst, mindestens für die fünf Standard-Mobile-Targets.

---

## 3. Performance

### 3.1 Sprachpakete

`js/boot/loader-manifest.js:41–46`: Alle 5 Sprachfiles werden **vor** der ersten Spielausgabe sequenziell geladen — 5 × ~150 KB minified = **750 KB Strings RAM** dauerhaft. Auf einem 1 GB-RAM-Android-Browser ist das 6–8 % des verfügbaren JS-Heaps.

**Fix:** Lazy-Loader pro Sprache, Default-Sprache aus `navigator.language` + Fallback `de`.

### 3.2 Sequentielles Script-Loading

`js/boot/loader.js:87–88`:
```js
script.async = false;
script.defer = false;
```

Bei 222 Scripts × ~30 ms HTTP/2-RTT = **6,6 s First Contentful Paint** auf 3G. Kein Bundling, kein Tree-Shaking, kein Code-Splitting.

**Sofortmaßnahmen:**
1. `js/data/*.js` (Static Content) parallel laden (kein execution-order-Zwang nach Boot-Block).
2. `esbuild --bundle --splitting --format=esm` als reine Build-Stufe — keine Source-Änderung nötig.
3. Service-Worker-Precache umstellen auf **einen** gebündelten `app.js?v=…`.

### 3.3 Service-Worker Cache-Strategie

`service-worker.js:18`:
```js
caches.keys().then(keys => Promise.all(
  keys.filter(key => /^bcbsdc-/i.test(key)).map(key => caches.delete(key))
))
```

→ **Alle alten Caches** werden bei `install` gelöscht. Während des Updates ist die App offline-untauglich. Korrekt wäre Löschen erst in `activate` (was unten ebenfalls passiert – also doppelt).

**Fix:** Install-Block-Cleanup entfernen, nur in `activate` aufräumen.

### 3.4 HUD Static-Cache nutzt OffscreenCanvas

`js/render/hud/hud-main.js:416`: Korrekt, aber Mobile setzt `dpr = 1` (Zeile 412), während VFX-Layer bei höherer DPR rendert → Pixel-Mismatch zwischen HUD und VFX (1-px-Säume auf iPhone 14 Pro). **Fix:** Beide Layer auf `dpr = window.devicePixelRatio` ausrichten oder beide auf `1` cappen.

### 3.5 Per-Frame-Garbage-Erzeugung

`render-hud.js:80` allokiert ein neues Objekt pro Field pro Frame (`{ x: r.x + ... }`). Bei 12 HUD-Boxen × 60 fps = 720 Objekte/s → 43 200 Objekte/min. Auf älteren Mobile-Devices sichtbar als GC-Pausen alle 4–6 s.

**Fix:** Rect-Pool in `js/core/rect.js` einsetzen (existiert bereits!) und in `ensureHudRect` wiederverwenden.

---

## 4. Cross-Platform-Kompatibilität

| Plattform | Befund |
|---|---|
| **iOS Safari** | `position: fixed` + `100dvh` + safe-area-inset korrekt gehandhabt (`css/mobile.css`). ABER: Mobile-Fullscreen-Shell erfordert Geste – ohne erste Berührung bleibt iOS-Toolbar sichtbar → Layout-Sprung von ~40 px |
| **Android Chrome** | `viewport-fit=cover` korrekt, `overscroll-behavior: none` gut |
| **Desktop Chrome/Edge/FF** | OK |
| **PWA Installiert** | manifest.json `display: fullscreen` ohne Fallback-Trigger bei Display-Mode-Wechsel |
| **Gamepad** | `js/input/gamepad-input.js` vorhanden, aber **keine** PointerLock-API für Maussteuerung → Hover-State der Buttons springt |

**Bekannter Bug iOS Safari < 16.4:** `100dvh` nicht supportet → Fallback `100vh` greift, lässt aber 60–90 px unter dem Viewport offen. Vorhanden als `min-height: -webkit-fill-available` (gut), aber `#gameCanvas` selbst hat nur `height: var(--bc-vh, 100vh)`.

---

## 5. Sicherheit

### 5.1 PHP-Backend

| Befund | Datei | Risiko |
|---|---|---|
| 120× `prepare()` vs. 14× `query()` – SQL-Injection-Risiko in den 14 raw queries | server/api.php, server/sql_runtime/* | mittel |
| 28× `@`-Error-Suppression verbirgt File-/DB-Fehler | server/storage.php (11×), smtp* (12×) | mittel |
| JSON-Files **und** SQL parallel als Storage | server/storage.php | hoch (Konsistenz) |
| `bc_account_password_error()` als einzige Passwort-Policy – keine Pepper-/Argon2-Validierung im Code sichtbar | server/storage.php:375 | mittel |
| CAPTCHA selbstgebaut (`captcha_render.php`, `captcha_verify.php`) statt reCAPTCHA/hCaptcha | server/captcha* | niedrig (Cheat-Schutz) |
| Admin-Endpunkte (`admin.html` = 104 KB Datei + admin_auth.php) – keine 2FA sichtbar | admin/, server/admin_auth.php | hoch |

**Sofortmaßnahmen:**
- Alle `@`-Operatoren entfernen, durch `try/catch` ersetzen.
- Doppel-Storage auflösen: SQL als Single Source, JSON nur als Read-Through-Cache.
- Admin: 2FA über TOTP einbauen (RFC 6238, in PHP < 80 LOC).

### 5.2 Anticheat

`server/anticheat.php` (1 201 LOC) + `js/systems/anticheat-system.js` – Client-Seite ist per Definition unsicher. Die Datei `js/systems/anticheat-system.js` enthält Score-Validierung am Client – sollte ausschließlich serverseitig laufen.

### 5.3 Frontend-Storage

`localStorage`/`storage-cache.js` enthält Spielerprofile inkl. Highscores. Keine Signatur, keine HMAC-Validierung beim Server-Sync sichtbar → Score-Manipulation trivial (passt zum Patch-Namen `cache-highscore-display-repair-hotfix`).

---

## 6. Build & Deployment

### 6.1 Cache-Versionierung

Vorhanden in `BCBSDC_CLIENT_VERSION`, `BCBSDC_PATCH_VERSION`, `BCBSDC_CODE_CACHE_VERSION`, `BCBSDC_ASSET_VERSION` – **vier** Versionsvariablen, manuell synchronisiert in `index.html`, `manifest.json`, `loader-manifest.js`, `service-worker.js`. Hohe Drift-Wahrscheinlichkeit bei Releases.

**Fix:** Eine `src/version.js` als Single Source, alle anderen Stellen ziehen dort.

### 6.2 .htaccess

Korrekt: HTML/Manifest = no-store, Assets = `immutable, max-age=31536000`. Aber: `.js`-Cache 1 Jahr immutable **und** Loader fügt `?v=…` an – funktioniert nur, solange Versions-Cache-Buster konsistent gesetzt ist (siehe 6.1).

### 6.3 Fehlende CI/CD-Artefakte

Keine `package.json`, kein `composer.json`, kein Build-Skript, keine Tests sichtbar. Manuelles Deployment via ZIP. **Empfehlung:** GitHub Actions (oder `ds220_daily_maintenance.sh` erweitern) für Lint (`php -l`, `eslint`), Build (`esbuild`), SW-Version-Bump und ZIP-Release.

---

## 7. Code-Qualität

### 7.1 Funktionsgröße

| Funktion | LOC | Datei |
|---|---|---|
| `drawHud` | ~700 | render/hud/hud-main.js |
| `updateMenuLayout` | 470 | ui/menu-layout.js |
| `updateProfileDialogLayout` | 310 | ui/dialogs.js |
| `drawPauseOverlay` | 112 | render/render-overlays.js |

→ Aufteilen in private Helfer (eines pro Sektion: Title, Submenu, Back, Profile-Top, Exit).

### 7.2 Sprachen-Mix

Kommentare und Variablennamen wechseln deutsch ↔ englisch (`getSelectedMainKey`, `Untermenüeinträge`, `slotBlockH`, `Hauptmenü-Geometrie`). Für ein internationales Team unangenehm.

**Empfehlung:** **Englisch** als Code-Sprache, Deutsch nur für UI-Strings (in `config_strings_de.js`).

### 7.3 Globale Namespace-Pollution

`window.BCBSDC_*` (12+ Variablen), `window.UI`, `window.CONFIG`, `window.Renderer`, `window.BCBSDCConsole`, `window.BCBSDCDialogGuard`, `window.BCBSDCMobileDialogCheck`, `window.BCBSDCLanguage`, `window.BCBSDCPlayerNames`, `window.BCBSDCMobileFullscreen`, `window.BudGfx`. Konfliktrisiko mit Browser-Extensions hoch.

**Empfehlung:** Ein `window.BCBSDC = Object.freeze({ ...allModules })` statt 30+ Top-Level-Globals.

---

## 8. Konkrete Refactoring-Vorschläge (Priorität)

### P0 – Sofort fixbar (1–3 Std je Punkt)

1. **HUD-Boxen-Abstand erhöhen** (`hud-main.js:77+`): Alle Mobile-Boxen-Gaps von 0.012 → 0.020.
2. **Boss-Healthbar y-Offset** (`hud-main.js:709`): `0.118` → `0.155` Desktop.
3. **`profileLogin` y-Clamp** (`dialogs.js:147`): `Math.max(d.y + d.h*0.18, ...)`.
4. **`pauseSettings`-Hitbox** (`render-overlays.js:520`): Sichtbarkeit auch in Listener prüfen, nicht nur Rect.
5. **DOM-Z-Index-Skala** in `css/base.css` als CSS-Variablen.

### P1 – Strukturell (1–2 Tage)

6. **Eine Design-Referenz** in `js/core/constants.js`, alle 4 Stellen migrieren.
7. **mobile-dialog-checker** in Auto-Repair-Mode: `interactive_overlap` ⇒ `BCBSDCDialogGuard.clampRect`.
8. **Lazy-Load Sprachpacks**: nur aktive Sprache laden, Switch async.
9. **Service-Worker `install`-Cleanup entfernen.**
10. **Rect-Pool** in `ensureHudRect` reuse.

### P2 – Architektur (1–2 Wochen)

11. **Bundling** (esbuild/rollup) – 222 → 4 Bundles (boot, runtime, gameplay, gfx).
12. **Storage konsolidieren** auf SQL-only, JSON nur Cache.
13. **Anticheat** vollständig serverseitig, Client-Score nur als Hint.
14. **TOTP-2FA** für Admin-Endpunkte.
15. **Funktionen aufsplitten** (drawHud, updateMenuLayout).

---

## 9. Quick-Win-Patches (anwendbar in 1 Commit)

```diff
# js/render/hud/hud-main.js (Mobile Layout)
- buds:  { rx: 0.018, ry: 0.018, rw: 0.235, rh: 0.042 },
- kills: { rx: 0.265, ry: 0.018, rw: 0.235, rh: 0.042 },
- level: { rx: 0.512, ry: 0.018, rw: 0.145, rh: 0.042 },
- time:  { rx: 0.669, ry: 0.018, rw: 0.313, rh: 0.042 },
+ buds:  { rx: 0.018, ry: 0.018, rw: 0.225, rh: 0.042 },
+ kills: { rx: 0.265, ry: 0.018, rw: 0.225, rh: 0.042 },
+ level: { rx: 0.512, ry: 0.018, rw: 0.135, rh: 0.042 },
+ time:  { rx: 0.665, ry: 0.018, rw: 0.317, rh: 0.042 },

# js/render/hud/hud-main.js:709
- const y = Math.max(r.y + r.h * (mobileHud ? 0.155 : 0.118), ...);
+ const y = Math.max(r.y + r.h * (mobileHud ? 0.165 : 0.155), ...);

# js/ui/dialogs.js:147 (innerhalb if mobileProfileActions)
+ const minStackY = d.y + Math.round(d.h * 0.18);
+ app.ui.profileLogin.y = Math.max(minStackY, app.ui.profileLogin.y);

# css/base.css (oben)
+ :root {
+   --z-game: 0; --z-pixi-vfx: 5; --z-hud-overlay: 10;
+   --z-dom-input: 50; --z-dialog-modal: 100;
+   --z-attract-overlay: 200; --z-toast: 300;
+ }
```

---

## 10. Test-Empfehlung

Eingebaute Tools nutzen:
- `runtime-diagnostics.html` (vorhanden!) → erweitern um automatischen Mobile-Dialog-Check-Run auf 5 Targets, Output als JSON-Bericht.
- `device-smokes.html` → Headless-Playwright-Lauf einbauen, der den Bericht parsed und CI-Status setzt.

---

**Erstellt:** 02. Juni 2026 · **Analysierte Version:** BCBSDC2-1.9.8 (Hotfix r25) · **Audit-Sprache:** Deutsch
