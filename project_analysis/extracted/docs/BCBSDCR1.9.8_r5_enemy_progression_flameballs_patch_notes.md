# BCBSDC 1.9.8:5 — Enemy Progression / Flameball Weapon Patch Notes

## Ursachen

- Die E##-Enemy-Dateien waren zwar als Asset-Mapping vorbereitet, aber nicht vollständig als aktive `ENEMY_TYPES` in Spawner, Progression, Tutorial-Hilfe und Arcade-Tutorial verdrahtet.
- Die Asset-Manifestierung hing noch am historischen `CONFIG.gameplay.enemySprites`-Pfad; die neue Taxonomie musste deshalb zentral in Device-/Manifestdaten nachgezogen werden.
- Waffe Level 6 lief im alten Code als `flamethrower`-Spezialpfad. Dieser Pfad aggregierte Projektilkörper zu einer festen Flammensäule und unterdrückte einzelne Feuertrails.

## Umsetzung

- E1-E12: mutierte Gegner.
- E13-E24: organische Gegner.
- E25-E36: horizontale Flyby-Gegner.
- E46-E54 plus E65-E67: normale Growbox-Gegner.
- E55-E61: Cyber-Drone-Gegner.
- Alle Familien sind in `ENEMY_ASSET_MAPPING`, `ENEMY_TYPES`, Spawner-Family-Bias, Device-Asset-Manifest und Tutorial-Hilfe enthalten.
- Das Arcade-Tutorial nutzt eine feste Demonstrationsfolge, die Standard-, Mutanten-, organische, Flyby-, Cyber- und Growbox-Spätgegner live zeigt.
- Waffe Level 6 heißt `Flame Ball Purger`, wirft vier echte Flammenball-Projektile und erzeugt Burn-/Ash-Impact bei Treffern.
- Die feste Flammen-Säulenaggregation ist für diesen Pfad deaktiviert; Flame-Trails bleiben an sichtbaren Projektilen.

## Cache / Stand

```txt
Patch Stand: 1.9.8:5
Code Cache:  BCBSDC2-1.9.8-enemy-progression-flameballs-r5
Build Hash:  bcbsdc-1.9.8-enemy-progression-flameballs-r5
```
