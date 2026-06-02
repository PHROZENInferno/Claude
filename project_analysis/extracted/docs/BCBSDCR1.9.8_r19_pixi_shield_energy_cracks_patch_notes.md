# BCBSDCR 1.9.8 r19 - Pixi Shield Energy / Crack Visibility Hotfix

## Summary
This hotfix improves two remaining shield presentation issues in the Pixi world layer:
1. shield cracks were too subtle or effectively invisible
2. the bubble should feel more like an energy shield while staying close to the existing soap-bubble style

## Changes
- crack rendering now has a cyan glow pass, a white core pass, and clearer magenta branch fractures
- crack anchor points receive a small bright node highlight
- added animated internal energy bands / plasma-like contours inside the shield
- retained the existing refractive rim and specular bubble highlights

## Result
The shield should now read as an energy bubble with visible damage cracks while remaining visually tied to the previous Canvas2D-inspired style.
