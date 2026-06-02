# BCBSDC 1.9.8:6 — Enemy Facing / Sprite Orientation Patch Notes

## Ziel

Dieser Patch ergänzt eine zentrale Kopf-/Schuss-/Maul-Ausrichtung für E##-Enemy-Sprites, damit Gegner nicht rückwärts fliegen, wenn ihre Bewegungsrichtung nicht zur ursprünglichen Sprite-Ausrichtung passt.

## Codes

```txt
L = links
R = rechts
O = oben
U = unten
```

Mehrfachcodes wie `LROU`, `LRU` oder `LU` kennzeichnen Sprite-Serien, die in mehreren Richtungen ohne Korrektur plausibel sind.

## Implementierung

- `js/data/enemy-data.js` enthält `ENEMY_ASSET_FACING_BY_NR`.
- `js/entities/enemies.js` und `js/systems/spawn-system.js` kopieren `assetFacing`, `assetFacingCodes` und `assetFacingPrimary` auf jedes Spawn-Objekt.
- `js/gfx/enemy-gfx.js` erkennt die aktuelle Bewegungsrichtung und spiegelt/rotiert die Sprite-Zeichnung, wenn die native Ausrichtung nicht passt.
- `js/data/device-data.js` hält die Facing-Metadaten zusätzlich unter `GAMEPLAY_VISUALS.enemySpriteFacing` für Debug-/Admin-/Dev-Editor-Kontexte.

## Asset-Regel

E1-E12 verwenden jetzt primär großgeschriebene Pfade `E1_*.png` bis `E12_*.png`. Kleine `e1_*.png` bis `e12_*.png` bleiben nur als defensiver Fallback für ältere Assetpacks erhalten.

## Cache

```txt
Patch Stand: 1.9.8:6
Code Cache:  BCBSDC2-1.9.8-enemy-facing-orientation-r6
Build Hash:  bcbsdc-1.9.8-enemy-facing-orientation-r6
```
