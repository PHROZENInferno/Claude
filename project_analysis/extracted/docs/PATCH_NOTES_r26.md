# Patch Notes – BCBSDC 1.9.8 Hotfix r26
## Overlay / Anti-Cheat / Lazy-i18n

**Cache-Token:** `BCBSDC2-1.9.8-overlay-anticheat-lazyi18n-r26`
**Patch-Version:** `1.9.8:26` · **Build-Datum:** 2026-06-02

---

## Geänderte Dateien

| Datei | Zweck | Größe Δ |
|---|---|---|
| `js/render/hud/hud-main.js` | HUD-Box-Gaps + Boss-HP y-Offset | +6 / −5 Z. |
| `js/ui/dialogs.js` | profileLogin/New/Back Min-Y-Clamp | +12 Z. |
| `css/base.css` | Zentrale z-index-CSS-Variablen | +14 Z. |
| `css/mobile.css` | DOM-Input z-index via Variable | ±0 |
| `js/ui/attract-video-overlay.js` | Attract-Overlay nutzt z-index-Variable statt INT-MAX | +3 / −1 |
| `js/ui/mobile-dialog-checker.js` | Auto-Repair (Overflow-Clamp + Overlap-Shift) | +90 Z. |
| `js/boot/loader-manifest.js` | Nur DE-Sprachpaket initial laden + Cache-Bump | +1 / −5 |
| `js/config/config_language.js` | Lazy-Loader für EN/PT/ZH/NL + API | +75 Z. |
| `server/anticheat.php` | `bc_calculate_server_score` als Score-Ceiling + neue Ceiling-Flags | +52 / −18 |
| `server/api.php` | Score-Ceiling in Submit-Pipeline + Hard-Reject auf `_critical` | +35 / −10 |
| `server/sql_runtime/rewards_runs.php` | Score-Ceiling in SQL-Submit-Pipeline | +20 / −3 |
| `src/version.js` | Patch-Version r26 + Build-Channel | +5 / −3 |

---

## P0 – UI-Überlagerungen behoben

1. **HUD Mobile-Reihe-1 Gaps** erweitert von `0.012` → `0.020` (rw der Boxen entsprechend reduziert). Verhindert Stroke-/Glow-Overflow auf <360 px-Viewports.
2. **Boss-Healthbar y-Offset** von `r.h*0.118` → `r.h*0.155` (Desktop) bzw. `0.155` → `0.165` (Mobile). Keine Kollision mehr mit HUD-Reihe-2.
3. **Stacked Profile-Buttons** in `dialogs.js` erhalten eine `stackedMinY = d.y + d.h*0.18` Untergrenze. `profileLogin/profileNew/profileBack` können nicht mehr über den Dialog-Header rutschen.
4. **DOM-Z-Index-Skala** zentral in `:root` als CSS-Variablen:
   ```
   --bc-z-game: 0; --bc-z-pixi-vfx: 5; --bc-z-hud-overlay: 10;
   --bc-z-dom-input: 50; --bc-z-dialog-modal: 100;
   --bc-z-attract-overlay: 200; --bc-z-toast: 300;
   ```
   Attract-Overlay wurde von `z-index:2147481000` auf `var(--bc-z-attract-overlay, 200)` umgestellt → DOM-Inputs werden nicht mehr blockiert.

## P1 – Auto-Repair-Checker

`js/ui/mobile-dialog-checker.js` repariert jetzt zwei Klassen von Issues automatisch (nicht nur Warnungen loggen):

- **`overflow`** → `BCBSDCDialogGuard.clampRect` zieht das Rect in den Viewport (Fix-Type: `overflow_clamped`).
- **`interactive_overlap`** → das untere Rect wird vertikal abwärts geschoben, bis die Überlappung verschwindet (Fix-Type: `shifted_down`). Wird die Korrektur das Element aus dem Viewport drücken, bleibt es bei einer Warning (sicheres Verhalten).

Schalter: `window.BCBSDC_AUTO_REPAIR_UI = false` deaktiviert Auto-Repair für Debug-Sessions.

Der Validation-Bericht (`app.mobileDialogCheck`) enthält jetzt zusätzlich `repairs[]` und `autoRepaired` (Zähler).

## P1 – Lazy-Sprachpakete

- Nur das **Default-Pack `config_strings_de.js`** wird initial geladen.
- Andere Pakete (`en`, `pt`, `zh`, `nl`) werden erst geladen, wenn `BCBSDCLanguage.setLanguage(code)` gerufen wird.
- Ladevorgang asynchron via injiziertem `<script>`-Tag mit Cache-Buster aus `BCBSDC_CODE_CACHE_VERSION`.
- Konkurrierende Ladeversuche werden über `LAZY_LOAD_INFLIGHT` deduppliziert.
- Fehlgeschlagene Loads werden in `LAZY_LOAD_FAILED` gemerkt (kein Endlosretry).
- Neue API:
  - `BCBSDCLanguage.loadPack(code)` → `Promise<boolean>`
  - `BCBSDCLanguage.listLoadedLanguages()` → bereits im Speicher befindliche Sprachen
  - `availableLanguages()` zeigt weiterhin alle geplanten Sprachen (UI-Selector bleibt vollständig).

**Spareffekt:** ~480 KB Strings (4 × ~120 KB) werden nicht mehr beim Boot geladen.

## P2 – Server-seitiges Anti-Cheat

### `bc_calculate_server_score()` – jetzt echte Score-Obergrenze

Vorher: gab den Client-Score 1:1 zurück (1.9.7 Hotfix wegen False-Positives).

Jetzt:
```
ceiling = (buds*220 + kills*180 + level*400 + combo*35
         + seconds*35) * (1 + accuracyBonus)
         * 1.35  +  5000   // +35% Variance-Buffer
ceiling = min(ceiling, anticheat.max_abs_score)
```

Der Ranking-Score = **`min(clientScore, ceiling)`** — legitime Top-Runs bleiben unverändert, Overclaims werden hart gekappt.

### `bc_compare_client_server_score()` – Ceiling-Flags

Neue Flags:
- `score_ceiling_exceeded` – Client überschreitet Ceiling
- `score_ceiling_exceeded_high` – Ratio > 25 %
- `score_ceiling_exceeded_critical` – Ratio > 100 % → **Hard-Reject**

### Wirkung in der Submit-Pipeline

`server/api.php` und `server/sql_runtime/rewards_runs.php`:
1. Berechnen das Ceiling.
2. Setzen `$serverScore = min(clientScore, ceiling)` für das Leaderboard.
3. Fügen Ceiling-Flags zu `securityFlags` hinzu.
4. Bei `score_ceiling_exceeded_critical`: Run wird per `bc_highscore_soft_reject_payload` abgelehnt und in `bc_log_security('score_ceiling_critical_reject', …)` protokolliert.

### Erhaltene Sicherheits-Pipeline

Alle bisherigen Checks bleiben aktiv:
- `runId/nonce/serverProof/seed`-Bindung
- Duration-, Activity-, Rate-, Accuracy-Plausibilität
- Daily-Submit-Validierung
- Bound-Account-Pflicht für Global-Submit

---

## Validierung

- ✅ ESLint: alle 6 geänderten JS-Dateien `No issues found`
- ✅ `php -l` für 3 geänderte PHP-Dateien `No syntax errors`
- ✅ `vm.Script`-Parse-Test für alle 6 JS-Dateien
- ✅ Auto-Repair-Smoke-Test (Overflow-Clamp triggert + bewegt Rect; Overlap-Shift fällt sicher auf Warning zurück, wenn kein Platz)

---

## Bekannte Nicht-Fixes (bleiben offen)

Die folgenden P1/P2-Punkte aus dem Audit-Bericht wurden NICHT in r26 angefasst und stehen weiter im Backlog:

- **Eine Design-Referenz** (4 unterschiedliche Werte 2724×1440 / 2719×1045 / 1536×1024 / 3120×1200 koexistieren weiterhin).
- **Bundling/esbuild** (222 sequenzielle Scripts unverändert).
- **Service-Worker `install`-Cleanup** (löscht weiterhin alle alten Caches).
- **Rect-Pool in `ensureHudRect`** (Per-Frame-Allokation unverändert).
- **Admin-2FA** und **Storage-Konsolidierung** (PHP-seitig nicht angefasst, außer Anti-Cheat).
- **Funktions-Splits** (`drawHud` ~700 LOC weiterhin monolithisch).

---

Erstellt: 02. Juni 2026.
