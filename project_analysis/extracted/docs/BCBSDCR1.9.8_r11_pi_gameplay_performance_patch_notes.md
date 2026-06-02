# BCBSDCR1.9.8:11 — Raspberry Pi / Gameplay Performance Audit

## Ursache

Der Raspberry Pi 5 wurde im automatischen Desktop-Pfad wie ein normaler Desktop behandelt. Dadurch konnte der Renderer auf `desktopHigh` laufen: zu hohe Canvas-DPR, große Offscreen-Buffer, Sprite-Filter, ShadowBlur, Vollbild-Chroma/Shader-FX, Pixi-/GPU-FX und sehr viele Partikel/Impact-Bundles. Im Gameplay kamen zusätzlich Hotpaths hinzu: Projektil-gegen-Gegner-Kollisionen liefen im Worst Case als O(Projektile × Gegner), Projektile/Enemies/Drops wurden pro Frame über neue Arrays verdichtet, und die Preload-/Decode-Queue durfte auf Low-Power-Desktops zu viele Bilder parallel dekodieren.

## Änderungen

- Neuer Runtime-Guard `js/core/performance-mode.js` erkennt Raspberry-Pi-/Linux-ARM-/Low-Power-Desktop-Profile und kann über `localStorage.bcbsdc.performanceMode = "on" | "off" | "auto"` gesteuert werden.
- Neues Renderprofil `desktopPi` mit Canvas2D, DPR-Cap 0.82, reduzierten Partikel-/Trail-/Impact-Budgets und deaktivierten Glow-/Shader-/Pixi-/Weather-/Heat-/Distortion-FX.
- `canvas-manager.js` deckelt sichtbare Canvas-DPR und Offscreen-Buffer-DPR über das Performance-Profil.
- Gameplay-Renderer deaktiviert auf Low-Power-Profilen fullscreen Chroma, schwere Ambient-FX und teure Zusatzarcs.
- Enemy-/Drop-/Projectile-Renderer verzichten auf Sprite-Filter und ShadowBlur im Lite-Pfad.
- Projektil-Renderer hat einen Draw-Cap und überspringt dekorative Trails selektiv, lässt aber Flameball-/Beam-Kerne sichtbar.
- FX-System begrenzt Partikel, Hit-Shader, Shockwaves, Splashtexte und Transient-VFX deutlich härter.
- Combat-System nutzt eine räumliche Enemy-Kollisionsgrid-Suche statt jedes Projektil gegen jeden Gegner zu testen.
- Projectiles, Enemies und Drops werden im Gameplay-Loop in-place kompaktiert, damit pro Frame weniger Garbage entsteht.
- Preload reduziert auf Low-Power-Desktops die Decode-Concurrency auf 2/1 und yielded häufiger zwischen Assets.

## Version

```txt
Patch Stand:   1.9.8:11
Client:        BCBSDC2-1.9.8
Cache-Token:   BCBSDC2-1.9.8-pi-gameplay-perf-r11
Build Hash:    bcbsdc-1.9.8-pi-gameplay-perf-r11
Build Channel: pi-gameplay-performance-audit
```

## Erwartete Wirkung

Auf Raspberry Pi 5 sollte das Spiel nicht mehr automatisch in `desktopHigh` laufen. Die größten Framerate-Gewinne kommen aus der niedrigeren DPR, reduzierten Offscreen-Buffergröße, deaktivierten Filter-/ShadowBlur-/Shader-Pfaden, weniger VFX-Objekten und der räumlichen Kollisionssuche im Projektil-Hotpath.
