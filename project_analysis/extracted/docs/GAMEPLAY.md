# Gameplay

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Diese Datei beschreibt die aktuelle spielbare Logik und die für Balancing/Admin relevanten Datenmodelle.

## Modi

| Modus | Status | Beschreibung |
|---|---|---|
| Arcade / Classic | aktiv | Hauptloop mit Drops, Enemys, Waffen, Drones, Leveldruck, Highscore |
| Daily Drop Control | per Admin-Gate aktivierbar | täglicher Challenge-Loop |
| Bud Sorter | per Admin-Gate aktivierbar | Daily-Minigame |
| Terp Match | per Admin-Gate aktivierbar | Daily-Minigame |
| Pest Trapper | per Admin-Gate aktivierbar | Daily-Minigame |
| Campaign | vorbereitet | 2.0.0-Ausbau geplant |

Daily Games sind nicht mehr hart in der Runtime deaktiviert. Der Admin Editor steuert Freigaben über `featureFlags` und `dailyUi`.

## Arcade Stage Ladder

Aktive Stagewechsel:

```txt
13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123
```

Bei Stagewechsel:

1. kurzer Stage-/Parallaxwechsel,
2. keine doppelte Triggerung über alte Boss-Pfade,
3. Spawner-Episode wird neu begonnen,
4. Folgestage wird leicht schwerer.

Die Difficulty erhöht sich pro Stage über Wave-Größe, Enemy-Budget, Cooldown, Delay, Special-Druck und Enemy-Typ-Bias. Ziel ist stetiger Druck, kein harter Bruch.

## Score und Highscores

Highscore-Posten ist nur für gebundene Accounts vorgesehen. Listen zeigen:

```txt
Name, Score, Level, Kills, Buds, Client-Version
```

Die Client-Version wird serverseitig gespeichert, damit spätere Balance-/Cheat-Auswertungen Versionen trennen können.

## Waffen

| Waffe | Rolle |
|---|---|
| Blaster | Standardprojektil |
| Spread / Multi | Flächen-/Mehrfachdruck |
| Tesla | Ketten-/Arc-Schaden |
| UV / TimeStop | Spezialeffekt/SFX-Pfad |
| Flamethrower | Feuerprojektil mit Burn-to-Ash-Impact |

### Flammenwerfer 1.9.7

Der Flammenwerfer behandelt Treffer als Feuerquelle. Gegner erhalten Burn-Markierung; bei Kills erzeugt die Runtime Funken/Rauch/Hit-FX und einen Burn-to-Ash-Impact. Normale Projectile-Collision, Splash-Damage und SFX-Pfade bleiben kompatibel.

## Items, Drops, Enemys, Drones

Die Detail-/Tutorialseiten und der Admin Editor nutzen normalisierte Vergleichswerte. Jede Objektfamilie wird intern gegen ihre eigenen Maximalwerte skaliert und auf sieben Punkte begrenzt.

Beispielattribute:

| Familie | Attribute |
|---|---|
| Drops/Items | Wert, XP, Gewicht/Spawnchance, Fallgeschwindigkeit, Größe, Risiko |
| Enemys/Bosse | Score-Multiplikator, HP, Speed X/Y, Größe, Gruppendruck, Min-Level |
| Drones | Schaden, Reichweite, Support, Tempo, Cooldown, Dauer |
| Projectiles/Waffen | Schaden, Reichweite, Feuergeschwindigkeit, Splash, Projektilanzahl, Größe |
| Pods | Kontrolle, Kantenreichweite, Magnetik, Größe, Defensive |

Diese Werte sind UI-Vergleichswerte. Sie ersetzen nicht die echten Balancingformeln.

## HUD

- Zwei Haupt-HUD-Zeilen bleiben getrennt.
- Weapon-/Downgrade-Timer liegen zwischen den HUD-Zeilen, halbiert und beschriftet.
- Aktive Timer leuchten dezent.
- Death-Warn-Heartbeat läuft bei Leben < 3.

## Mobile Gameplay

Mobile-spezifische Anpassungen:

- Pod kann näher zum Rand.
- VAC-MAG-Effekt ist kleiner und schwächer als Desktop.
- Fullscreen/PWA-Hinweis erscheint im Intro, wenn die App nicht standalone läuft.
- Dialoge werden in sichtbare Canvas-Zonen geklemmt.

## 2.0.0 Gameplay-Roadmap

- echte Endboss-Phasen,
- mehr Animationsframes pro Enemy/Boss/Weapon,
- Campaign-Kapitel und Account-Fortschritt,
- Boss-spezifische Musik/SFX,
- visuelle Auswahlstatistiken im Campaign-/Loadout-Flow,
- stärkerer Admin-Balancing-Export in die Runtime.

## 1.9.8:6 Enemy-Facing und Sprite-Ausrichtung

Enemy-Sprites bekommen eine zentrale Kopf-/Maul-/Schussausrichtung. Die Codes sind `L` links, `R` rechts, `O` oben und `U` unten. Mehrfachcodes wie `LROU` bedeuten, dass eine Sprite-Serie in mehreren Bewegungsrichtungen ohne Korrektur plausibel bleibt. Aktive Gegner übernehmen diese Daten als `assetFacing`, `assetFacingCodes` und `assetFacingPrimary`; der Renderer nutzt die aktuelle Bewegungsrichtung und spiegelt oder rotiert die Sprite-Zeichnung, wenn der Gegner sonst rückwärts fliegen würde.

Die aktiven Gruppen bleiben aus 1.9.8:5 erhalten: E1-E12 Mutated, E13-E24 Organic, E25-E36 Horizontal Flyby, E46-E54/E65-E67 Standard Growbox und E55-E61 Cyber Drone. E1-E12 referenzieren jetzt primär großgeschriebene `E##_*.png`-Pfade; kleine `e##_*.png` bleiben nur Alt-Fallbacks.

## 1.9.8:5 Enemy-Gruppen, Spawner und Progression

Die neuen E##-Gegner sind nicht nur Asset-Mapping, sondern aktive Gameplay-Typen:

| Bereich | Asset-IDs | Gameplay-Rolle | Progression |
|---|---|---|---|
| Mutated | E1-E12 | zähe Spezialgegner und spätere Prioritätsziele | mittlere bis hohe Level |
| Organic | E13-E24 | organische Parasiten, Infektions-/Spawnerdruck | mittlere Progression |
| Horizontal Flyby | E25-E36 | Querflieger mit Timing-Fokus | ab früher/mittlerer Progression |
| Standard Growbox | E46-E54, E65-E67 | normale Growbox-Schädlinge und Schwärme | Basis bis spätere Varianten |
| Cyber Drone | E55-E61 | schnelle Stör- und Präzisionsgegner | spätere Progression |

Der Spawner liest `taxonomy`, `family`, `minLevel`, `baseWeight` und `weightGrowth` aus `CONFIG.ENEMY_TYPES`. Arcade-Profile setzen `enemyFamilyBias`, damit spätere Level mehr Mutated-, Organic-, Flyby- und Cyber-Drone-Druck erzeugen. Campaign-Missionen wählen `early`, `support` und `late` Enemy-Bursts aus diesem Katalog.

Hilfe und Arcade-Tutorial nutzen dieselbe Taxonomie. Dadurch erscheinen neue Gegnergruppen inklusive E##-Frame-Serie, HP/Speed/Gruppe und Kontertext in den Tutorialkarten.

### Waffe Level 6 — Flame Ball Purger

Level 6 ist jetzt ein Projektilmodus: `kind: fire`, `projectileMode: flameballs`, `burnImpact: true`. Die Waffe wirft vier echte Flammenbälle aus den Hardpoints. Treffer erzeugen Verbrennen-/Asche-Impact. Die alte `flamethrower`-Säulenaggregation wird dafür nicht mehr genutzt.

## Historische Arcade-Upgrade-Ideen und bestehende Mechaniken

Random-Schwenkventilator ist als Windhazard-Konzept weiterhin in der Gameplay-Konfiguration vorhanden und beeinflusst Drops/Entities über laterale Windkräfte. Gegner-Flugverhalten 1.3.6 beschreibt die gewachsene Flugprofil-Logik mit Zielimpulsen, Flutter-Fall und unterschiedlichen Bewegungsprofilen. Arcade-Upgrade-Ideen bleiben als Designpool für 2.0.0 relevant: mehr Bossphasen, bessere Animationsstates, stärkere Hazard-Kommunikation, Loadout-Statistiken und Campaign-spezifische Gegnerwellen.

### 1.9.8-r4 — TerpMatch Fine-Tuning und Enemy-Asset-Mapping
- TerpMatch-Karten nochmals verkleinert (`TERP_CARD_SCALE_198_R3 = 0.86`) und die HUD-Zeile weiter nach unten in den gemalten Innenrahmen gesetzt.
- Zentrale Enemy-Asset-Mappingtabelle in `js/data/enemy-data.js` ergänzt; aktive Spawn-Gegner referenzieren jetzt `spriteFrames`.
- `E54_1.png` bis `E54_3.png` ist als `Weiße-Fliege-Schwarm` / `whitefly_swarm` festgelegt.
- `E50_1.png` bis `E50_3.png` ist `Trauermücke`, `E51_1.png` bis `E51_3.png` ist `Minierfliege`.
- `js/data/assets.js` übernimmt Enemy-Frame-Keys dynamisch aus `CONFIG.gameplay.enemySprites`; damit muss die Frame-Serie nicht zusätzlich hart im Content-Manifest dupliziert werden.
- Code-/Service-Worker-Cache auf `BCBSDC2-1.9.8-project-stats-r4` erhöht.

## 1.9.8:5 Enemy Progression und Arcade-Tutorial

Die neuen E##-Gegner sind jetzt aktiv im Spawn- und Progressionssystem enthalten: Mutanten, organische Gegner, horizontale Flybys, Standard-Growbox-Gegner und Cyber-Drones. Das Arcade-Tutorial nutzt eine feste Demonstrationsfolge, damit diese Familien nicht nur im Assetkatalog existieren, sondern im Gameplay erklärt und geübt werden. Waffe Level 6 verwendet echte Flammenball-Projektile mit Verbrennen-/Asche-Impact statt einer festen Flammensäule.

## 1.9.8:7 TerpMatch Mobile Layout

TerpMatch verwendet im Portrait einen eigenen Safe-Zone-Pfad. Die sechs HUD-Werte werden gleichmäßig innerhalb des gemalten oberen Rahmens verteilt, der 4x4-Kartenblock wird auf 80% der Max-Fit-Größe skaliert, die Statuszeile wird nur bei ausreichendem Freiraum zwischen Karten und Footer gezeichnet, und BACK/START/LOCKED/ANLEITUNG bleiben oberhalb des unteren Skin-Logos.


## 1.9.8:8 Mobile-Hilfe Layout

Die mobile Hilfe/Anleitung nutzt ab 1.9.8:8 dynamisch berechnete Briefing-Höhen und einspaltige Phone-Portrait-Karten. Der Codecache ist `BCBSDC2-1.9.8-mobile-help-layout-r8`. Die Korrektur betrifft nur Canvas-Layout, Scroll-Safe-Zones und Detail-Popup-Abstände; Bild-, Audio- und Videoassets bleiben unverändert.

## 1.9.8:9 Attract Mode / Idle Demo Loop

Wenn der Client im Menü 120–180 Sekunden lang keinen Input bekommt, startet ein Attract-Mode-Loop. Die Reihenfolge ist fest: Intro-Video, `actionplay.mp4`, `tutorialplay.mp4`, Hall-of-Flame-Highscore-Sweep, danach 30 Sekunden normales Menü. Danach beginnt der Loop erneut. Jede Eingabe beendet den Modus.

Die Highscorephase ist live gerendert und nutzt die aktuellen Hall-of-Flame-Daten statt eines Videos. Dadurch schweift der Client automatisch durch Classic, Bud Bunker, Bug Hunter, Mobile/Desktop-Boards und Rekordtafeln.


## 1.9.8:9 NERO TerpBooster

`neroTerpBooster` ist ein neues High-Tier-Spezialitem. Es verwendet `assets/img/items/nero-item.png`. Beim Einsammeln wird kein normaler Sofortscore vergeben; stattdessen erzeugt der Drop einen breiten Burst aus `giantBud`-Drops. Diese Giant Buds sind große Score-/XP-Rewards, die anschließend normal gefangen werden müssen. Dadurch bleibt der Booster ein spielbarer Risiko-/Reward-Moment statt eines reinen Auto-Bonus.

## 1.9.8:10 Attract Ads / Full MP4 Playback

Der Menü-Idle-Loop spielt `actionplay.mp4` und `tutorialplay.mp4` ab 1.9.8:10 vollständig bis zum natürlichen Videoende. Die früheren 28s-/Segmentwerte bleiben als Fallback-Metadaten erhalten, begrenzen aber den Normalfall nicht mehr.

Nach dem live gerenderten Hall-of-Flame-Sweep folgt ein Anzeigen-Sweep durch `assets/img/ads/ad1.png` bis `assets/img/ads/ad6.png`. Die Anzeigen werden als Canvas-Overlay geladen, auf den Viewport eingepasst und mit Überblendung/leichtem Slide gewechselt. Danach kehrt der Client für 30 Sekunden ins Menü zurück und startet den Loop erneut, solange kein User-Input erfolgt.

## 1.9.8:11 Raspberry Pi / Gameplay Performance

1.9.8:11 reduziert die Runtime-Last auf Raspberry Pi 5 und anderen Low-Power-Desktops. Das neue `desktopPi`-Profil deckelt DPR/Buffer, schaltet teure Filter-/Shader-/ShadowBlur-Pfade ab und begrenzt VFX/Trails/Impact-Bundles. Der Gameplay-Loop nutzt räumliche Projektil/Gegner-Kollisionskandidaten und in-place Kompaktierung für Enemies, Drops und Projectiles. Die Preload-Queue reduziert auf Low-Power-Zielen die Decode-Concurrency und yielded häufiger zwischen Assets.
## 1.9.8:12 Level-Transition und Spawner-Reset

Arcade-Stagewechsel spielen `assets/vid/level2.mp4` und weitere `levelX.mp4`-Transitionvideos jetzt vollstaendig bis `ended`. Der Watchdog ist kein Inhaltslimit mehr, sondern nur Fallback fuer fehlende Metadaten oder defekte Medien. Beim Wechsel in eine neue Arcade-Episode setzt der Spawner seine lokale Progression zurueck: Wave-State, Cooldowns, Arcade-Events, Stage-Budget, lokale Level-/Zeit-Ramps und on-screen Combat-Objekte werden neu initialisiert.

