# BCBSDC 1.9.8:7 — TerpMatch Mobile Layout Patch Notes

## Ursache

Der aktive Portrait-Renderpfad verwendete noch exportnahe Layout-Annahmen: Die sechs HUD-Felder waren zu breit und schoben `Best` nach rechts aus dem gemalten HUD-Rahmen. Die Footer-Controls saßen zu tief, wodurch `ANLEITUNG` in den unteren Skin-/Logo-Bereich lief. Zusätzlich wurde der Hinweistext auch dann gezeichnet, wenn zwischen Kartenblock und Buttons zu wenig freie Höhe vorhanden war.

## Korrektur

- Portrait-Kartenskalierung: 0.80 Max-Fit.
- Landscape-Kartenskalierung: 0.84 Max-Fit.
- Portrait-HUD: sechs gleichmäßige Spalten von 8.8% bis 91.4% Panelbreite.
- Footer-Controls: nach oben verschoben, Guide-Button mit Safe-Bottom vor dem Skin-Logo.
- Statuszeile: wird nur in freier Bandhöhe zwischen Deck und Buttons gezeichnet; keine Fallback-Überlagerung.
- Regression: `tools/terpmatch-mobile-layout-1987-smoke.js`.

## Build

Patch Stand: 1.9.8:7
Code Cache:  BCBSDC2-1.9.8-terpmatch-mobile-layout-r7
Build Hash:  bcbsdc-1.9.8-terpmatch-mobile-layout-r7
