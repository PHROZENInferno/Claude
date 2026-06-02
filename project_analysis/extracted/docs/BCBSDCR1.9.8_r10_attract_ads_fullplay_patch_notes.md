# BCBSDCR1.9.8:10 — Attract Ads / Full MP4 Playback

## Ziel

Der Menü-Idle-/Attract-Loop soll neben Intro, Actionplay, Tutorialplay und Hall-of-Flame-Sweep auch die Anzeigenbilder `assets/img/ads/ad1.png` bis `assets/img/ads/ad6.png` zeigen. Außerdem dürfen `actionplay.mp4` und `tutorialplay.mp4` nicht nach festen 28s/112s gekappt werden, sondern sollen vollständig bis zum natürlichen Videoende laufen.

## Umsetzung

- `js/data/attract-mode-data.js` erweitert `adSweep.assets` mit `ad1` bis `ad6`.
- `js/systems/idle-attract-system.js` nutzt die Sequenz `intro → action → tutorial → scores → ads → menu_return`.
- Die Ad-Phase rendert die PNGs live als Canvas-Overlay mit Fade/Slide-Übergang und Versions-Query.
- `js/ui/attract-video-overlay.js` behandelt `playFull: true` als natürliche Vollwiedergabe. Die Watchdog-Zeit ist nur Fallback, bis der Browser `loadedmetadata` und `ended` liefert.
- `js/data/assets.js` führt `ad1` bis `ad6` als Manifest-Assets mit Domain `ads`.

## Cache

Codecache: `BCBSDC2-1.9.8-attract-ads-fullplay-r10`. Der Service Worker bleibt bei Video-Range-Requests auf Direkt-Fetch, damit MP4-Streaming auf Mobile stabil bleibt.
