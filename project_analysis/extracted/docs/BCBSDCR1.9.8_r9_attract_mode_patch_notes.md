# BCBSDCR1.9.8:9 — Attract Mode / Idle Demo Loop

## Ziel

Nach 120–180 Sekunden ohne Input im Menü soll der Client wie ein Arcade-Automat automatisch Vorschaucontent abspielen und danach kurz ins Menü zurückkehren.

## Ablauf

```txt
Menü idle 120–180s
→ Intro-Video
→ assets/vid/actionplay.mp4
→ assets/vid/tutorialplay.mp4
→ Hall-of-Flame Live-Sweep
→ 30s Menü
→ Loop
```

## Videopfade

```txt
assets/vid/actionplay.mp4
assets/vid/tutorialplay.mp4
```

`actionplay.mp4` ist für vier Action-Ausschnitte à 28 Sekunden gedacht. `tutorialplay.mp4` ist für einen 28s Tutorial-/Autoplay-Ausschnitt gedacht.

## Highscore-Sweep

Die Highscorelisten werden live gerendert, nicht als MP4. Der Sweep nutzt die aktuellen Hall-of-Flame-Daten und zeigt Leaderboards sowie Rekordtafeln nacheinander mit Fade-/Slide-Übergang.

## Input-Abbruch

Pointer, Touch, Keyboard und Wheel beenden die Vorschau sofort und verhindern Klick-through auf darunterliegende Menüs.

## Cache / Service Worker

Codecache: `BCBSDC2-1.9.8-attract-nero-r9`. Video-Range-Requests werden am Service Worker vorbei direkt aus dem Netz/Browserstream geholt, damit MP4-Streaming auf Mobile funktioniert.


## NERO TerpBooster

Neu in 1.9.8:9: `neroTerpBooster` verwendet `assets/img/items/nero-item.png` und triggert beim Einsammeln einen Giant-Bud-Drop-Burst. `giantBud` ist ein Folgedrop des Boosters, verwendet vorhandene Bud-Sprites als Fallback und wird nicht direkt aus der normalen Drop-Gewichtung gezogen.
