# Documentation Audit

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

## Ergebnis

Die primäre Projektdokumentation wurde auf 1.9.8 nachgezogen. Veraltete 1.4.x-Kopfangaben wurden in den Hauptdokumenten entfernt oder ersetzt. Drittanbieter-README-Dateien unter `vendor/` bleiben unverändert, weil sie zur externen Bibliothek gehören.

## Aktualisierte Dokumente

| Datei | Status |
|---|---|
| `README.md` | neu auf 1.9.8 ausgerichtet |
| `docs/API.md` | Public Config, Highscore-Version, Social/Admin-Routen ergänzt |
| `docs/ARCHITECTURE.md` | Runtime Config Bridge, Stage-System, 2.0-Vorbereitung ergänzt |
| `docs/GAMEPLAY.md` | Daily Gates, Flamethrower, 7-Punkt-Stats, Stage Ladder ergänzt |
| `docs/INSTALLATION.md` | SQL Snapshot, DS220, PWA, Daily Config ergänzt |
| `docs/SECURITY.md` | Public Config Whitelist und Highscore-Schutz aktualisiert |
| `docs/PRELOAD_AND_ASSETS.md` | Asset-Pack-Risiken und 1.9.x-Audio/Videoassets ergänzt |
| `docs/RUNTIME_DIAGNOSTICS_AND_DEVICE_SMOKES.md` | neuer 1.9.8 Smoke dokumentiert |
| `docs/OPTIMIZATION_AUDIT.md` | Game-Development-Audit neu aufgebaut |
| `docs/PROJECT_FILE_INVENTORY.md` | wird beim Release-Snapshot neu erzeugt |
| `sql/README.md` | Migrationen vs. Snapshot erklärt |
| `server/maintenance/README_DS220_Aufgabenplaner.md` | DSM-Aufgabenplaner aktualisiert |

## Changelog

`docs/CHANGELOG.md` enthält einen neuen Kopf für 1.9.8 und behält die bestehende Historie darunter bei.

## Bekannte Dokumentationsgrenze

Die Spielwerte im Admin Editor sind teilweise Balancingwerte, teilweise UI-Vergleichswerte. Die Dokumentation trennt beide Begriffe, ersetzt aber noch kein vollständiges Game Design Document. Für 2.0.0 sollte ein eigenes `docs/GDD.md` entstehen.
