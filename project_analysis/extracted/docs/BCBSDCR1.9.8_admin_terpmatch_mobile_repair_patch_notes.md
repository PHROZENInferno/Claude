# BCBSDCR1.9.8 – Admin / TerpMatch / Mobile Scroll Repair

## Zweck

Dieser Stand korrigiert aktive Pfade, die im 1.9.7-Paket sichtbar nicht aktualisiert wurden: InfernoHub/Admin-Versionen, TerpMatch-Layout, TerpMatch-Anleitung, Button-Tooltips, Admin-Struktur und ruckelige Mobile-Scrollpfade.

## Enthalten

### 1.9.8-r4 TerpMatch Size/HUD/Enemy Mapping Hotfix

- Einzelkarten im TerpMatch-4x4-Block sind jetzt per `TERP_CARD_SCALE_198_R3 = 0.86` kleiner, der Block bleibt auf dem sichtbaren Panelzentrum ausgerichtet.
- HUD-Zeile wurde weiter nach unten in den vorhandenen Skinrahmen gesetzt: Landscape `0.180`, Portrait `0.120`.
- Zentrale Enemy-Asset-Mappingtabelle ergänzt; `E54_1.png` bis `E54_3.png` ist `Weiße-Fliege-Schwarm`, `E50_*` ist `Trauermücke`, `E51_*` ist `Minierfliege`.
- Neuer Codecache `BCBSDC2-1.9.8-project-stats-r4`, damit Service Worker und Browser den Hotfix sicher nachladen.
- Regression: `tools/terpmatch-size-hud-198-smoke.js` und `tools/terpmatch-enemy-mapping-198-smoke.js`.

### 1.9.8 Basisfix

- Versionssynchronisierung auf `1.9.8 / BCBSDC2-1.9.8`.
- Neuer Codecache `BCBSDC2-1.9.8-project-stats-r4`.
- Admin-Shell mit aktiv geladenem Modul `admin/js/admin-sections.js`.
- Drei Admin-Hauptbereiche: Spielerverwaltung, Spiel- und Eventverwaltung, Spiel Dev Editor.
- Spielerübersicht mit Accountbindung, Aktivierung und Online-Status.
- Dashboard-Aggregat: aktuell online / alle Accounts insgesamt.
- TerpMatch: HUD im Skinrahmen, 4x4-Kartenblock mittig und auf 86% der Max-Fit-Größe skalierte Einzelkarten, alte Projekt-/Debug-Rects blockiert.
- TerpMatch-Anleitung: Thumbnailraster aus realen `assets/img/minigame`-Pfade; Icon-Fallback nur bei fehlenden Assets.
- Mobile Scroll: `visualViewport`-Scroll wird nicht mehr als Resize behandelt; Canvas-Rect-Cache für Pointer-Move.
- Tooltip-Handling für Menü-/Submenübuttons inkl. kurzer Touch-Persistenz.

## Validierung

Siehe `tools/admin-terpmatch-mobile-198-smoke.js` und `tools/release-smoke.js`.

### 1.9.8-r4 — TerpMatch Fine-Tuning und Enemy-Asset-Mapping
- TerpMatch-Karten nochmals verkleinert (`TERP_CARD_SCALE_198_R3 = 0.86`) und die HUD-Zeile weiter nach unten in den gemalten Innenrahmen gesetzt.
- Zentrale Enemy-Asset-Mappingtabelle in `js/data/enemy-data.js` ergänzt; aktive Spawn-Gegner referenzieren jetzt `spriteFrames`.
- `E54_1.png` bis `E54_3.png` ist als `Weiße-Fliege-Schwarm` / `whitefly_swarm` festgelegt.
- `E50_1.png` bis `E50_3.png` ist `Trauermücke`, `E51_1.png` bis `E51_3.png` ist `Minierfliege`.
- `js/data/assets.js` übernimmt Enemy-Frame-Keys dynamisch aus `CONFIG.gameplay.enemySprites`; damit muss die Frame-Serie nicht zusätzlich hart im Content-Manifest dupliziert werden.
- Code-/Service-Worker-Cache auf `BCBSDC2-1.9.8-project-stats-r4` erhöht.

