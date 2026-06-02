# BCBSDC 1.9.8:4 — Project Stats / Build Fairplay Patch Notes

## Ziel

InfernoHub und Admin sollen im Build-/Fairplay-Kontext die echten Projekt- und Assetmetriken anzeigen:

- Bilddaten: Anzahl und Speicherverbrauch
- Videodaten: Anzahl und Speicherverbrauch
- Textdaten: Anzahl und Speicherverbrauch
- Audiodaten: Anzahl und Speicherverbrauch
- Projektdateien insgesamt
- Projekt-Codezeilen insgesamt
- Projekt-Entwicklungsdauer in Tage:Stunden:Minuten

## Umsetzung

Neu:

```txt
server/project_stats.php
```

Neue API-Routen:

```txt
/api/project/stats
/api/info/project-stats
/api/admin/project-stats
```

Frontend-Anbindung:

```txt
js/services/api-client.js
js/input/input-menu-router.js
js/gfx/screen-status-gfx.js
admin.html
admin/js/admin-sections.js
service-worker.js
```

## Cache-Regel

Projektstatistik ist Live-Diagnostik. Die Endpunkte setzen `Cache-Control: no-store`; der Service Worker leitet diese Requests direkt an das Netzwerk weiter und speichert sie nicht im Runtime-Cache.

## Version

```txt
Patch Stand: 1.9.8:4
Code Cache:  BCBSDC2-1.9.8-project-stats-r4
Build Hash:  bcbsdc-1.9.8-project-stats-r4
```
