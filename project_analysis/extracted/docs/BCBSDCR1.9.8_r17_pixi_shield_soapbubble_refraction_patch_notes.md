# BCBSDCR 1.9.8 r17 - Pixi Shield Soap-Bubble Refraction Hotfix

## Summary
This hotfix refines the PixiJS shield bubble so it better matches the former Canvas2D soap-bubble appearance while staying in the Pixi world layer.

## Changes
- strengthened translucent bubble-film look instead of a simple flat blue oval
- stronger edge refraction with layered chromatic rim strokes (cyan / pink / lime accents)
- restored specular soap-bubble highlights and inner film bands
- preserved pod-anchored world-space rendering and shield hit / crack overlays

## Technical note
The Pixi shield remains fully gameplay-layer based; Canvas2D is not used for the live shield rendering path.
