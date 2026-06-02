# BCBSDCR 1.9.8:16 — Pixi Shield Anchor Hotfix

## Ziel

Die Shield-Bubble wurde nach der Pixi-World-Umstellung nicht auf dem Player-Pod, sondern sichtbar am linken oberen Ursprung `(0,0)` gerendert.

## Ursache

Die Pixi-Graphics-Helfer setzten `pivot` und `rotation`, aber nicht die dazugehörige `position`. In Pixi bedeutet `pivot.set(x, y)` ohne `position.set(x, y)`, dass die lokalen Zeichenkoordinaten um den Pivot in Richtung Ursprung verschoben werden. Dadurch landeten Shield-Ellipsen und andere rotierte Graphics teilweise bei `(0,0)` statt am Pod-World-Anchor.

## Änderungen

- `resetDisplayTransform(display)` ergänzt.
- `setRotationAround(g, x, y, rot)` setzt jetzt `rotation`, `pivot` und `position` gemeinsam.
- `strokeEllipse`, `fillEllipse`, `fillRect`, `strokeLine`, `strokePolyline` und der Pod-Vektor-Fallback nutzen saubere Transform-Resets beziehungsweise den gemeinsamen Rotationsanker.
- `getGameGraphic()` setzt jede wiederverwendete Pixi-Graphics-Instanz vor dem Zeichnen vollständig zurück.
- Shield-Bubble, Rim, Hit-Spots und Cracks bleiben damit am `app.net.x/y`-Podanker plus Pod-FX-Offset.

## Version

- `PATCH_VERSION`: `1.9.8:16`
- `CODE_CACHE_VERSION`: `BCBSDC2-1.9.8-pixi-shield-anchor-r16`
