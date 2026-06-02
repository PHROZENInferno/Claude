# BCBSDC 1.9.8:8 — Mobile-Hilfe Layout Patch Notes

Patch Stand: 1.9.8:8
Code Cache:  BCBSDC2-1.9.8-mobile-help-layout-r8
Build Hash:  bcbsdc-1.9.8-mobile-help-layout-r8

## Ursache

Die mobile Hilfe nutzte noch mehrere Desktop- bzw. Prototyp-Annahmen: feste Briefing-Höhen, zweispaltige Phone-Karten, einen zu knapp gesetzten Titel-/Scroll-Abstand und zu niedrige mobile Strategieboxen im Detail-Popup. Lange deutsche Texte wurden zwar gewrappt, die nächste Box wurde aber trotzdem nach festen Höhen gezeichnet. Dadurch entstanden sichtbare Überlagerungen.

## Korrektur

- `measureBriefingPanelHeight()` berechnet die Panelhöhe aus tatsächlichen Textumbrüchen.
- `drawBriefingPanel()` clippt seine Inhalte defensiv im Panel.
- `getTutorialMobileColumns()` erzwingt auf Phone-Portrait einspaltige Hilfe-Karten.
- `calcTutorialSectionHeight()` berechnet Section-Höhen so, dass Kartenzeilen nicht in die nächste Section laufen.
- Der mobile Scrollbereich startet unter dem kompletten dreizeiligen Titel und endet oberhalb einer größeren Footer-Safe-Zone.
- Mobile Detail-Popups erhalten höhere Strategie-/Tipp-Boxen.

## Regression

`tools/tutorial-mobile-help-layout-1988-smoke.js` prüft Patchstand, Cachetoken, dynamische Briefing-Höhen, einspaltige Phone-Karten, Section-Höhen und Dokumentation.
