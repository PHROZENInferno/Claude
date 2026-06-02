/**
 * gfx/screen-tutorial-gfx.js
 * -----------------------------------------------------------------------------
 * Anleitungs-/Lore-Hub, Tutorial-Katalog, Detail-Popup und Kartenlayout.
 *
 * Phase 6 trennt die Hub-Screen-Zeichnung in fachliche Module. Alle Module
 * schreiben bewusst in BudGfxScreenParts, damit BudGfxInfo/BudGfx ihre
 * bisherigen öffentlichen Funktionsnamen behalten.
 */
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);
  const drawDialogButton = (...args) => parts.drawDialogButton?.(...args);
  const getWeaponGuideMap = (...args) => parts.getWeaponGuideMap?.(...args);
  const drawHubTitle = (...args) => parts.drawHubTitle?.(...args);
  const getInfoButtonColumns = (...args) => parts.getInfoButtonColumns?.(...args);
  const getHubFooterHeight = (...args) => parts.getHubFooterHeight?.(...args);
  const drawHubScrollShell = (...args) => parts.drawHubScrollShell?.(...args);
  const beginHubScrollClip = (...args) => parts.beginHubScrollClip?.(...args);
  const endHubScrollClip = (...args) => parts.endHubScrollClip?.(...args);
  const drawHubFooterButtons = (...args) => parts.drawHubFooterButtons?.(...args);
  const drawSectionHeader = (...args) => parts.drawSectionHeader?.(...args);
  const drawSmallText = (...args) => parts.drawSmallText?.(...args);
  const wrapTextLines = (...args) => parts.wrapTextLines?.(...args);
  const clampText = (...args) => parts.clampText?.(...args);
  const drawWrappedLines = (...args) => parts.drawWrappedLines?.(...args);
  const drawScrollBar = (...args) => parts.drawScrollBar?.(...args);
  const getUiScroll = (...args) => (parts.getUiScroll ? parts.getUiScroll(...args) : 0);
  const setUiScroll = (...args) => (parts.setUiScroll ? parts.setUiScroll(...args) : 0);
  const drawPanel = (...args) => parts.drawPanel?.(...args);
  const fitText = (...args) => parts.fitText?.(...args);

function getTutorialCatalog(app) {
  const cfg = window.CONFIG || {};
  const gp = cfg.gameplay || {};
  const combatLevels = global.CombatSystem?.WEAPON_LEVELS || {};
  const dropLabels = {
    bud: "Green Bud",
    primeBud: "Prime Bud",
    goldenBud: "Golden Bud",
    crystalBud: "Crystal Bud",
    giantBud: "Giant Bud",
    dryBud: "Dry Bud",
    moldBud: "Mold Bud",
    infectedBud: "Infected Bud",
    shield: "Shield Cell",
    medikit: "Medikit",
    uvLaser: "UV Laser",
    pestcontrol: "Pest Control",
    systemClean: "EPI Clean",
    vacMag: "VAC-MAG",
    weapons: "Weapon Boost",
    drone: "Drone Core",
    comboSpark: "Combo Spark",
    seedCache: "Seed Cache",
    terpShard: "Terp Shard",
    neroTerpBooster: "NERO TerpBooster",
    blackBud: "Black Bud",
    glitchDrop: "Glitch Drop"
  };

  const itemEffects = {
    bud: { kind: "Reward", headline: "+Score, +XP", tags: ["SAFE", "SCORE"], details: "Basisdrop für saubere Catch-Chains. Kein Risiko, guter Rhythmusfüller.", tactic: "Perfekt als Lane-Anker: erst sichere Buds fangen, dann riskante Specials." },
    primeBud: { kind: "Reward", headline: "+Score, +XP, Seed-Chance", tags: ["RARE", "SEEDS"], details: "Stärkerer Score-Drop mit zusätzlicher Seed-Chance.", tactic: "Bei dichtem Screen Prime Bud über Standard-Bud priorisieren." },
    goldenBud: { kind: "Premium Reward", headline: "+viel Score, +XP, +Seeds, Terp-Chance", tags: ["PREMIUM", "TERPS"], details: "Goldener Jackpot-Drop für Run-Score und Meta-Fortschritt.", tactic: "Ideal mit VAC-MAG oder freien Lanes einsammeln, nicht in Mold-Zonen erzwingen." },
    crystalBud: { kind: "High-End Reward", headline: "+Score, +XP, +Seeds, seltene Terps", tags: ["ELITE", "TERPS"], details: "Sehr wertvoller High-End-Drop mit seltener Terp-Auszahlung.", tactic: "Crystal Buds sind priorisiert, solange Schild oder freie Route vorhanden ist." },
    giantBud: { kind: "Burst Reward", headline: "+viel Score aus NERO-Burst", tags: ["GIANT", "NERO"], details: "Großer Bud-Drop, der durch NERO TerpBooster-Bursts ausgelöst wird.", tactic: "Nach NERO ruhig bleiben: Giant Buds fallen breit verteilt, nicht blind in schlechte Lanes ziehen." },
    dryBud: { kind: "Light Debuff", headline: "Low Reward, bricht perfekte Chain", tags: ["LOW", "CHAIN"], details: "Gibt nur wenig Ertrag und stört perfekte Chain-/Combo-Routen.", tactic: "Nur fangen, wenn die Ausweichbewegung gefährlicher wäre als der Chain-Bruch." },
    moldBud: { kind: "Debuff", headline: "-Score, Schaden, Combo Reset", tags: ["DANGER", "DAMAGE"], details: "Strafdrop: verursacht Schaden, Score-Abzug und Combo-Bruch.", tactic: "Meiden. EPI Clean kann Mold Buds vom Screen entfernen." },
    infectedBud: { kind: "Heavy Debuff", headline: "-Score, Schaden, Infection-FX", tags: ["DANGER", "INFECTION"], details: "Stärkere Mold-Variante mit sichtbarem Pest-/Infection-Druck.", tactic: "Nicht heroisch fangen. Clean/Shield/UV helfen, Druckphasen zu stabilisieren." },
    shield: { kind: "Defensiv-Buff", headline: "+1 Shield bis Cap, repariert Cracks", tags: ["BUFF", "SHIELD"], details: "Schutzschild absorbiert Treffer, bevor Leben verloren gehen.", tactic: "Vor dichten Enemy-Waves priorisieren; Shield macht riskante Collect-Routen sicherer." },
    medikit: { kind: "Heal", headline: "+1 Leben bis Run-Max", tags: ["HEAL", "SAFE"], details: "Stellt ein Leben wieder her und startet Heal-/Cinematic-FX.", tactic: "Bei niedrigem Leben immer vor Score-Drops priorisieren." },
    uvLaser: { kind: "Control-Buff", headline: "UV Splash + Time-Slow ca. 10s", tags: ["SLOW", "CONTROL"], details: "Verlangsamt das Gameplay deutlich und gibt Zeit, Screen-Chaos zu sortieren.", tactic: "In Pest-/Fan-/Boss-Druckphasen aktiv nehmen, danach Rewards einsammeln." },
    pestcontrol: { kind: "Screen-Clear", headline: "Killt aktive Gegner, +kleine XP", tags: ["CLEAR", "ANTI-PEST"], details: "Löscht alle aktiven Bug-Gegner und entschärft volle Screens sofort.", tactic: "Am stärksten, wenn mehrere Gegner gleichzeitig sichtbar sind." },
    systemClean: { kind: "Clean-Buff", headline: "Entfernt Mold/Infected, beruhigt Pest-FX", tags: ["CLEAN", "SAFE"], details: "Reinigt gefährliche Mold- und Infected-Drops. Black Bud bleibt absichtlich als Hardmode-Falle aktiv.", tactic: "Nimm EPI Clean, wenn schlechte Drops gute Lanes blockieren." },
    vacMag: { kind: "Magnet-Buff", headline: "Zieht sichere Drops zum Pod ca. 7s", tags: ["MAGNET", "COLLECT"], details: "VAC-MAG zieht Buds und sichere Rewards an, ohne bewusst gefährliche Drops zu priorisieren.", tactic: "Sehr stark bei Golden/Crystal Buds; bleib ruhig und lass den Sog arbeiten." },
    weapons: { kind: "Arsenal-Buff", headline: "+Weapon Level, refresht Decay", tags: ["WEAPON", "DPS"], details: "Erhöht das Waffenlevel temporär und setzt den Weapon-Decay-Timer zurück.", tactic: "Weapon Drops früh nehmen: mehr DPS = sichere Combos und weniger Enemy-Druck." },
    drone: { kind: "Companion-Buff", headline: "+nächste Drohne", tags: ["DRONE", "SUPPORT"], details: "Aktiviert nacheinander ATK, DEF, Magnet oder Anti-Pest Drone.", tactic: "Drohnen skalieren über den Run: frühe Cores zahlen lange zurück." },
    comboSpark: { kind: "Combo-Buff", headline: "+Score, +Combo, längeres Combo-Fenster", tags: ["COMBO", "TEMPO"], details: "Stärkt Combo und hält das Zeitfenster offen.", tactic: "Ideal zwischen zwei riskanten Catch-Lanes, wenn der Combo-Timer kippt." },
    seedCache: { kind: "Meta Reward", headline: "+Seeds direkt", tags: ["SEEDS", "META"], details: "Zahlt Seeds als Meta-Währung direkt aus, ohne Score-Fokus.", tactic: "Für Progress immer wertvoll; in Score-Runs hinter Golden/Crystal priorisieren." },
    terpShard: { kind: "Rare Reward", headline: "+Terps direkt", tags: ["TERPS", "RARE"], details: "Seltene Terps für Event-/Elite-Fortschritt.", tactic: "Terp Shards sind High-Priority, solange die Route nicht tödlich ist." },
    neroTerpBooster: { kind: "TerpBooster", headline: "triggert Giant-Bud-Drops", tags: ["NERO", "BURST"], details: "NERO TerpBooster erzeugt beim Einsammeln einen ganzen Burst großer Bud-Drops.", tactic: "Erst NERO nehmen, dann die breiten Giant-Bud-Lanes sortiert abräumen." },
    blackBud: { kind: "Hard Debuff", headline: "hoher -Score, 2 Schaden, Shockwave", tags: ["HARD", "AVOID"], details: "Massive Hardmode-Falle mit starkem Score-Abzug, doppeltem Schaden und dunklem Screen-FX.", tactic: "Black Bud nie freiwillig fangen. Wegdrücken lassen, ausweichen oder mit Shield nur im Notfall tanken." },
    glitchDrop: { kind: "Chaos", headline: "Reward, Buff oder Strafe per Roll", tags: ["CHAOS", "RISK"], details: "Kann Ressourcen/Score geben, temporäre Buffs aktivieren oder Schaden und Strafe verursachen.", tactic: "Glitch nur nehmen, wenn du Schild/Leben übrig hast oder Score-Risiko akzeptierst." }
  };

  const rewardLine = (data) => {
    const parts = [];
    if (data.givesScore || Number(data.value || 0) !== 0) parts.push(`Score ${data.value ?? 0}`);
    if (data.givesXp || Number(data.xp || 0) > 0) parts.push(`XP ${data.xp ?? 0}`);
    if (data.seeds || data.seedAmount || data.seedChance) parts.push(data.seedChance ? `Seeds ${Math.round(Number(data.seedChance) * 100)}%` : `Seeds ${data.seeds || data.seedAmount || "ja"}`);
    if (data.terps || data.terpChance) parts.push(data.terpChance ? `Terps ${Math.round(Number(data.terpChance) * 100)}%` : `Terps ${data.terps || "ja"}`);
    return parts.join(" · ") || "kein direkter Reward";
  };

  const clampStat = (value) => Math.max(0, Math.min(7, Math.round(Number(value) || 0)));
  const buildNormalizedStats = (rows, spec) => {
    const source = Array.isArray(rows) ? rows : [];
    const maxByKey = {};
    spec.forEach(([key, label, getter]) => {
      maxByKey[key] = Math.max(1, ...source.map((row) => Math.abs(Number(getter(row)) || 0)));
    });
    return (row) => spec.map(([key, label, getter]) => {
      const raw = Math.abs(Number(getter(row)) || 0);
      const max = maxByKey[key] || 1;
      return { label, value: clampStat((raw / max) * 7), raw };
    });
  };

  const itemSource = Object.entries(cfg.DROP_TYPES || {}).map(([key, data]) => Object.assign({ key }, data || {}));
  const itemStatsFor = buildNormalizedStats(itemSource, [
    ["reward", "Reward", (d) => Math.abs(Number(d.value || 0))],
    ["xp", "XP", (d) => Number(d.xp || 0)],
    ["speed", "Speed", (d) => Number(d.vy || 0)],
    ["presence", "Präsenz", (d) => Number(d.weight || 0)],
    ["size", "Größe", (d) => Number(d.size || 0)],
    ["risk", "Risiko", (d) => d.dangerous ? 7 : 1]
  ]);

  const items = Object.entries(cfg.DROP_TYPES || {}).map(([key, data]) => {
    const fx = itemEffects[key] || { kind: data.dangerous ? "Debuff" : "Drop", headline: data.note || "Gameplay Drop", tags: [data.dangerous ? "DANGER" : "DROP"], details: data.note || "Gameplay-Drop.", tactic: "Achte auf Farbe, Sprite und Lane-Druck." };
    return {
      section: data.dangerous ? "Gefahren-Drops" : "Items & Buffs",
      type: "item",
      key,
      name: dropLabels[key] || data.label || key,
      spriteKey: data.spriteKey,
      color: data.color || "#39FF14",
      tags: fx.tags,
      summary: `${fx.kind}: ${fx.headline}.`,
      details: `${dropLabels[key] || key}: ${fx.details} ${fx.tactic}`,
      strategy: fx.tactic,
      detailLines: 8,
      stats: itemStatsFor(Object.assign({ key }, data || {})),
      fields: [
        ["Effekt", fx.headline],
        ["Buff/Debuff", fx.kind],
        ["Reward", rewardLine(data)],
        ["Gefahr", data.dangerous ? "ja" : "nein"],
        ["Spawn Weight", data.weight ?? "?"],
        ["Speed", data.vy ?? "?"],
        ["Sprite", data.spriteKey || "fallback"]
      ]
    };
  });

  const enemyTips = {
    silkDescend: { tags: ["GROUP", "SLOW"], threat: "Cluster-Lane", counter: "früh ausdünnen, nicht unter Gruppen stehen" },
    flutterFall: { tags: ["FLUTTER", "DART"], threat: "Zickzack-Fall", counter: "kurz vor Catch korrigieren, nicht zu früh committen" },
    screenFly: { tags: ["FLY", "TURN"], threat: "echter Querflug", counter: "Mitte halten, Flugkurve lesen, Darts abwarten" },
    fastFly: { tags: ["FAST", "FLYBY"], threat: "schneller horizontaler Skillcheck", counter: "Feuerlinien vorhalten, nicht chase’n" },
    glide: { tags: ["GLIDE", "DRIFT"], threat: "lange Screenpräsenz", counter: "mit Splash/Drone sauber abräumen" },
    heavyFall: { tags: ["TANK", "HEAVY"], threat: "träges HP-Ziel", counter: "früh fokussieren, nicht mit Drops verwechseln" },
    heavyClusterFall: { tags: ["CLUSTER", "TANK"], threat: "dichter Tank-Block", counter: "Splash-Waffen und Pest Control nutzen" },
    bossHover: { tags: ["BOSS", "PHASE"], threat: "Phasen-Boss", counter: "Mechanik lesen, Shield/Medikit sparen" }
  };
  const enemyFamilyTips = {
    standard_growbox: { title: "Normale Growbox-Gegner", tags: ["GROWBOX"], help: "Basis-Schädlinge. Sauber ausdünnen, dann wieder auf Drops und Combo gehen." },
    mutated: { title: "Mutierte Gegner", tags: ["MUTANT"], help: "Spätere Spezialgegner. Priorisieren, bevor sie den Screen blockieren." },
    organic: { title: "Organische Gegner", tags: ["ORGANIC"], help: "Bio-/Infektionsdruck mit längerer Präsenz. Nicht in enge Lanes drücken lassen." },
    horizontal_flyby: { title: "Horizontale Flyby-Gegner", tags: ["FLYBY"], help: "Seitliche Gegner. Vorhalten, Mitte halten und nicht hinterherjagen." },
    cyber_drone: { title: "Cyber-Drone-Gegner", tags: ["CYBER"], help: "Technische Flugziele. Anti-Pest Drone, UV Laser und frühes Fokussieren helfen." },
    raider_special: { title: "Raider-Spezialgegner", tags: ["RAIDER"], help: "Aggressive Sondergegner für Alarmphasen. Kleine Gruppen, aber hoher Druck." }
  };

  const enemySource = Array.isArray(cfg.ENEMY_TYPES) ? cfg.ENEMY_TYPES : [];
  const enemyStatsFor = buildNormalizedStats(enemySource, [
    ["hp", "Leben", (e) => Number(e.hpMul || 1)],
    ["agility", "Agilität", (e) => (Number(e.speedX || 0) + Number(e.speedY || 0))],
    ["damage", "Schaden", (e) => Number(e.damage || e.scoreMul || 1)],
    ["group", "Schwarm", (e) => Number(e.groupMax || e.groupMin || 1)],
    ["pressure", "Druck", (e) => Number(e.baseWeight || 0)],
    ["size", "Größe", (e) => Number(e.sizeMul || 1)]
  ]);

  const enemies = (cfg.ENEMY_TYPES || []).map((e) => {
    const behavior = e.behavior || "fall";
    const taxonomy = String(e.taxonomy || "standard_growbox");
    const tip = enemyTips[behavior] || { tags: ["PEST"], threat: behavior, counter: "sauber ausweichen und priorisiert schießen" };
    const family = enemyFamilyTips[taxonomy] || { title: "Gegner", tags: ["PEST"], help: "Bewegungsmuster lesen und priorisiert schießen." };
    const assetNr = Number(e.assetNr || 0);
    return {
      section: family.title,
      taxonomy,
      type: "enemy",
      key: e.key,
      name: e.label || e.key,
      spriteKey: e.spriteKey,
      color: e.color || "#ff6a6a",
      tags: [...(family.tags || []), ...(tip.tags || [])].slice(0, 3),
      summary: `E${assetNr || "?"} · ${tip.threat}, ab Level ${e.minLevel || 1}, Score x${e.scoreMul || 1}.`,
      details: `${e.label || e.key}: ${e.descriptionDe || "Enemy"}. ${e.flightProfile || behavior}. ${family.help} ${e.balanceComment || ""} Counter: ${tip.counter}.`,
      strategy: `${family.help} Counter: ${tip.counter}`,
      detailLines: 9,
      stats: enemyStatsFor(e),
      fields: [
        ["Asset", assetNr ? `E${assetNr}_1-E${assetNr}_3` : "-"],
        ["Klasse", family.title],
        ["Ab Level", e.minLevel || 1],
        ["HP", `x${e.hpMul || 1}`],
        ["Speed", `X ${e.speedX ?? "?"} / Y ${e.speedY ?? "?"}`],
        ["Gruppe", `${e.groupMin || 1}-${e.groupMax || 1}`],
        ["Flugprofil", e.flightProfile || behavior],
        ["Counter", tip.counter]
      ]
    };
  });
  const enemySectionOrder = ["standard_growbox", "mutated", "organic", "horizontal_flyby", "cyber_drone", "raider_special"];
  const enemySections = enemySectionOrder
    .map((taxonomy) => {
      const entries = enemies.filter((entry) => entry.taxonomy === taxonomy);
      if (!entries.length) return null;
      return { key: taxonomy, title: enemyFamilyTips[taxonomy]?.title || "Gegner", entries };
    })
    .filter(Boolean);

  const weaponRows = Object.entries(gp.weapons?.levels || {})
    .map(([levelKey, wpn]) => {
      const level = Math.max(0, Math.min(15, Number(String(levelKey).replace(/\D+/g, "")) || 0));
      return { levelKey, wpn, level, combat: combatLevels[level] || null };
    });
  const weaponStatsFor = buildNormalizedStats(weaponRows, [
    ["damage", "Schaden", (w) => Number(w.combat?.damage || 0)],
    ["firerate", "Feuerrate", (w) => w.combat?.interval ? (1 / Number(w.combat.interval || 1)) : 0],
    ["range", "Reichweite", (w) => Number(w.combat?.speed || 0)],
    ["splash", "Splash", (w) => Number(w.combat?.splash || 0)],
    ["projectiles", "Projektile", (w) => Array.isArray(w.combat?.hardpoints) ? w.combat.hardpoints.length : 0],
    ["size", "Kaliber", (w) => Number(w.combat?.size || 0)]
  ]);

  const weaponGuide = getWeaponGuideMap();
  const weapons = Object.entries(gp.weapons?.levels || {})
    .sort((a, b) => Number(String(a[0]).replace(/\D+/g, "")) - Number(String(b[0]).replace(/\D+/g, "")))
    .map(([levelKey, wpn]) => {
      const level = Math.max(0, Math.min(15, Number(String(levelKey).replace(/\D+/g, "")) || 0));
      const lore = weaponGuide[levelKey] || weaponGuide.L0 || { codename: levelKey, profile: "Arsenal-Stufe", description: "Waffenstufe.", fireMode: "Auto", role: "DPS" };
      const combat = combatLevels[level] || null;
      const cadence = combat ? `${Number(combat.interval || 0).toFixed(2)}s` : "-";
      const projectile = combat ? `${combat.kind || "shot"} · size ${combat.size ?? "?"}` : "kein Projektil";
      const l14Note = level === 14 ? " Riesige Nanite-Orbs: 3x größer, langsamer 0.68s-Takt, dafür klarer Impact und mehr Splash." : "";
      return {
        section: "Waffen",
        type: "weapon",
        key: levelKey,
        name: `Level ${level} · ${lore.codename}`,
        spriteKey: `pod${level}`,
        color: wpn.color || "#FFD700",
        thumbGlowColor: wpn.color || "#FFD700",
        tags: [combat?.kind ? String(combat.kind).toUpperCase() : "POD", level >= 10 ? "ELITE" : level >= 5 ? "POWER" : "BASIC"],
        summary: `${lore.profile}. ${cadence} Takt, ${projectile}.${l14Note}`,
        details: `${lore.description}${l14Note}`,
        strategy: lore.role || "DPS",
        detailLines: 8,
        stats: weaponStatsFor({ levelKey, wpn, level, combat }),
        fields: [
          ["Level", level],
          ["Codename", lore.codename],
          ["Feuerprofil", lore.fireMode],
          ["Rolle", lore.role],
          ["Schuss-Takt", cadence],
          ["Damage", combat?.damage ?? "-"],
          ["Splash", combat?.splash ?? 0],
          ["Projektil", projectile]
        ]
      };
    });

  const drones = [
    {
      section: "Drohnen",
      type: "drone",
      key: "atk",
      name: "ATK Drone",
      spriteKey: "atkDroneIdle",
      color: "#4fb6ff",
      tags: ["DPS", "TARGET"],
      summary: "Angriffsdrohne, sucht Gegner und feuert Drone-Projektile.",
      details: "ATK Drone: Orbitiert nahe am Pod, priorisiert Ziele im Suchradius und unterstützt aktives Clearing. Ideal für mehr Bildschirmdruck, sichere Chains und zusätzlichen DPS in längeren Runs.",
      strategy: "Hilft besonders gegen schnelle Flyby-Gegner.",
      detailLines: 6,
      fields: [["Rolle", "Attack"], ["Max", 3], ["Buff", "zusätzlicher Auto-DPS"], ["Sprite", "atkDroneIdle"]]
    },
    {
      section: "Drohnen",
      type: "drone",
      key: "def",
      name: "DEF Drone",
      spriteKey: "defDroneIdle",
      color: "#62ff78",
      tags: ["DEF", "SAFE"],
      summary: "Defensivdrohne, stabilisiert den Shield-Power-Boden.",
      details: "DEF Drone: Orbitiert weiter außen und verbessert defensive Stabilität, besonders ohne aktive Shield Bubble. Starker Begleiter für sichere Survival-Runs und schwierigere Missions-Setups.",
      strategy: "Priorität in Survival- und Boss-Runs.",
      detailLines: 6,
      fields: [["Rolle", "Defense"], ["Max", 2], ["Buff", "mehr defensive Stabilität"], ["Sprite", "defDroneIdle"]]
    },
    {
      section: "Drohnen",
      type: "drone",
      key: "magnet",
      name: "Magnet Drone",
      spriteKey: "magnetDroneIdle",
      color: "#00e5ff",
      tags: ["MAGNET", "COLLECT"],
      summary: "Collector-Drohne, zieht sichere Buds und Reward-Drops zum Pod.",
      details: "Magnet Drone: Orbitiert im weiteren Collect-Radius, ignoriert gefährliche Buds und hilft, gute Drops sowie Ressourcen sauberer in die Route zu ziehen.",
      strategy: "Sehr stark mit Golden/Crystal Bud Rain.",
      detailLines: 6,
      fields: [["Rolle", "Collector"], ["Max", 1], ["Buff", "sichere Drops anziehen"], ["Sprite", "magnetDroneIdle"]]
    },
    {
      section: "Drohnen",
      type: "drone",
      key: "antiPest",
      name: "Anti-Pest Drone",
      spriteKey: "antiPestDroneIdle",
      color: "#ffb84f",
      tags: ["ANTI-PEST", "SPLASH"],
      summary: "Anti-Pest-Drohne mit stärkerem Zielprojektil gegen Gegnerdruck.",
      details: "Anti-Pest Drone: Priorisiert Gegner im erweiterten Suchradius und feuert stärkere Drone-Projektile mit kleinem Splash. Sie ist für dichte Pest-Phasen und schnelle Entlastung gedacht.",
      strategy: "Beste Drone gegen Raid-/Alarmphasen.",
      detailLines: 6,
      fields: [["Rolle", "Anti-Pest"], ["Max", 1], ["Buff", "gezielter Pest-Clear"], ["Sprite", "antiPestDroneIdle"]]
    }
  ];

  const droneStatsMap = {
    atk: [
      { label: "Schaden", value: 6, raw: 6 },
      { label: "Reichweite", value: 5, raw: 5 },
      { label: "Feuerrate", value: 5, raw: 5 },
      { label: "Support", value: 3, raw: 3 },
      { label: "Leben", value: 3, raw: 3 }
    ],
    def: [
      { label: "Schaden", value: 2, raw: 2 },
      { label: "Reichweite", value: 4, raw: 4 },
      { label: "Feuerrate", value: 2, raw: 2 },
      { label: "Support", value: 7, raw: 7 },
      { label: "Leben", value: 6, raw: 6 }
    ],
    magnet: [
      { label: "Schaden", value: 1, raw: 1 },
      { label: "Reichweite", value: 7, raw: 7 },
      { label: "Feuerrate", value: 1, raw: 1 },
      { label: "Support", value: 6, raw: 6 },
      { label: "Leben", value: 4, raw: 4 }
    ],
    antiPest: [
      { label: "Schaden", value: 5, raw: 5 },
      { label: "Reichweite", value: 6, raw: 6 },
      { label: "Feuerrate", value: 4, raw: 4 },
      { label: "Support", value: 5, raw: 5 },
      { label: "Leben", value: 4, raw: 4 }
    ]
  };
  drones.forEach((d) => { d.stats = droneStatsMap[d.key] || []; });

  return { items, enemies, enemySections, weapons, drones };
}

function drawTutorialThumb(ctx, app, entry, x, y, size) {
  const img = app?.assets?.[entry.spriteKey];
  const ready = img && img.complete && img.naturalWidth > 0;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  Utils.roundRect(ctx, x, y, size, size, 14);
  ctx.fill();
  ctx.strokeStyle = entry.color || "#39FF14";
  ctx.lineWidth = 1.5;
  Utils.roundRect(ctx, x, y, size, size, 14);
  ctx.stroke();

  if (entry.thumbGlowColor) {
    ctx.save();
    const glow = entry.thumbGlowColor;
    const cx = x + size / 2;
    const cy = y + size / 2;
    const radius = size * 0.22;
    const grad = ctx.createRadialGradient(cx, cy, radius * 0.35, cx, cy, radius * 2.2);
    grad.addColorStop(0, `${glow}cc`);
    grad.addColorStop(0.55, `${glow}55`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (ready) {
    const isPodSprite = String(entry.spriteKey || "").startsWith("pod");
    const pad = isPodSprite ? Math.max(4, size * 0.06) : Math.max(5, size * 0.10);
    ctx.drawImage(img, x + pad, y + pad, size - pad * 2, size - pad * 2);
  } else {
    ctx.shadowColor = entry.color || "#39FF14";
    ctx.shadowBlur = 14;
    ctx.fillStyle = entry.color || "#39FF14";
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.84)";
    ctx.font = `900 ${Math.max(10, size * 0.18)}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(entry.type || "?").slice(0, 2).toUpperCase(), x + size / 2, y + size / 2);
  }

  ctx.restore();
}

function drawTutorialTagChips(ctx, tags, x, y, w, color, maxTags = 2) {
  const list = Array.isArray(tags) ? tags.filter(Boolean).slice(0, maxTags) : [];
  if (!list.length) return 0;
  let xx = x;
  let drawn = 0;
  ctx.save();
  ctx.font = "900 9px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (const tag of list) {
    const label = String(tag).toUpperCase();
    const chipW = Math.min(Math.max(36, ctx.measureText(label).width + 16), Math.max(36, w - (xx - x)));
    if (xx + chipW > x + w + 1) break;
    ctx.fillStyle = "rgba(255,255,255,0.085)";
    Utils.roundRect(ctx, xx, y, chipW, 18, 9);
    ctx.fill();
    ctx.strokeStyle = color || "#39FF14";
    ctx.globalAlpha = 0.76;
    Utils.roundRect(ctx, xx, y, chipW, 18, 9);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(clampText(ctx, label, chipW - 12, "900 9px Arial"), xx + 8, y + 9);
    xx += chipW + 6;
    drawn += 1;
  }
  ctx.restore();
  return drawn ? 18 : 0;
}


function measureBriefingPanelHeight(ctx, w, lines, compact = false) {
  const padX = compact ? 12 : 16;
  const bodyFont = compact ? "700 11px Arial" : "700 12px Arial";
  const lineH = compact ? 15 : 17;
  const bodyW = Math.max(40, w - padX * 2 - 14);
  let bodyH = 0;
  for (const line of (lines || []).slice(0, compact ? 4 : 5)) {
    const wrapped = wrapTextLines(ctx, line, bodyW, bodyFont, compact ? 2 : 2);
    bodyH += Math.max(1, wrapped.length) * lineH + (compact ? 4 : 5);
  }
  return Math.ceil((compact ? 49 : 52) + bodyH + (compact ? 12 : 14));
}

function getTutorialMobileColumns(viewportW, tiny) {
  if (tiny) return 1;
  // 1.9.8:8: Phone portrait cards need list-card width. Two columns are
  // only allowed on wide tablets; otherwise thumbnail, chips and DETAIL fight
  // for the same vertical pixels.
  return viewportW >= 620 ? 2 : 1;
}

function calcTutorialSectionHeight(entries, columns, tiny, mobile) {
  const count = Math.max(1, Array.isArray(entries) ? entries.length : 0);
  const cols = Math.max(1, Number(columns || 1));
  const rows = Math.max(1, Math.ceil(count / cols));
  const rowGap = mobile ? (tiny ? 8 : 10) : 10;
  const titleBlock = mobile ? (tiny ? 34 : 36) : 30;
  const cardH = mobile
    ? (cols === 1 ? (tiny ? 92 : 104) : (tiny ? 78 : 90))
    : (tiny ? 74 : 84);
  return Math.ceil(titleBlock + rows * cardH + Math.max(0, rows - 1) * rowGap + (mobile ? 6 : 0));
}

function drawTutorialCard(ctx, app, entry, x, y, w, h, index) {
  const id = `tutorial:card:${entry.type}:${entry.key}`;
  const hover = app.pointer?.hoverId === id;
  const color = entry.color || "#39FF14";

  const rect = { id, x, y, w, h, label: entry.name, entry };
  app.ui.tutorialCards.push(rect);

  ctx.save();
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, hover ? "rgba(23,54,45,0.98)" : "rgba(7,22,24,0.94)");
  bg.addColorStop(1, "rgba(2,8,12,0.96)");
  ctx.fillStyle = bg;
  Utils.roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = hover ? "#fff4d8" : color;
  ctx.lineWidth = hover ? 2.2 : 1.2;
  Utils.roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.save();
  Utils.roundRect(ctx, x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2), 15);
  ctx.clip();

  ctx.globalAlpha = 0.18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + w - 18, y + 14, Math.max(24, Math.min(58, w * 0.18)), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const compact = h < 84 || w < 134;
  const wide = w >= 168 && h >= 82;
  const titleFont = compact ? "900 11px Arial" : "900 13px Arial";
  let thumbBottomY = y;

  if (wide) {
    const thumbSize = Math.max(40, Math.min(60, h - 34));
    const thumbX = x + 10;
    const thumbY = y + 26;
    drawTutorialThumb(ctx, app, entry, thumbX, thumbY, thumbSize);
    thumbBottomY = thumbY + thumbSize;

    const textX = thumbX + thumbSize + 10;
    const textW = Math.max(48, w - (textX - x) - 10);
    ctx.fillStyle = "#ffffff";
    ctx.font = titleFont;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(clampText(ctx, entry.name, textW, titleFont), textX, y + 22);

    drawTutorialTagChips(ctx, entry.tags, textX, y + 30, textW, color, 2);

    if (h >= 98) {
      const summaryFont = "700 10px Arial";
      const lines = wrapTextLines(ctx, entry.summary || "", textW, summaryFont, 2);
      drawWrappedLines(ctx, lines, textX, y + 60, "#d7fff4", summaryFont, 13);
    }
  } else {
    const titleW = Math.max(24, w - 20);
    ctx.fillStyle = "#ffffff";
    ctx.font = titleFont;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(clampText(ctx, entry.name, titleW, titleFont), x + w / 2, y + (compact ? 18 : 21));

    const chipY = y + (compact ? 22 : 26);
    if (!compact && w >= 110) drawTutorialTagChips(ctx, entry.tags, x + 8, chipY, w - 16, color, 1);

    const thumbTop = y + (compact ? 24 : 46);
    // 1.9.7: Tutorial card footer/detail guard. Thumbnail never forces itself into the detail footer.
    const canShowDetail = h >= (compact ? 72 : 82) && w >= 82;
    const thumbBottomPad = compact ? (canShowDetail ? 24 : 8) : (canShowDetail ? 24 : 12);
    const thumbMaxW = Math.max(18, w - 20);
    const thumbMaxH = Math.max(10, h - (thumbTop - y) - thumbBottomPad);
    const thumbSize = Math.max(16, Math.min(thumbMaxW, thumbMaxH));
    const thumbX = x + Math.max(10, (w - thumbSize) * 0.5);
    const thumbY = thumbTop;
    drawTutorialThumb(ctx, app, entry, thumbX, thumbY, thumbSize);
    thumbBottomY = thumbY + thumbSize;
  }

  const detailFont = compact ? "900 9px Arial" : "900 10px Arial";
  const detailY = y + h - (compact ? 9 : 10);
  const detailTop = detailY - (compact ? 9 : 10);
  const canDrawDetail = h >= (compact ? 72 : 82) && thumbBottomY <= detailTop - 3;
  if (canDrawDetail) {
    ctx.fillStyle = hover ? "#ffd88a" : "#39FF14";
    ctx.font = detailFont;
    ctx.textAlign = "right";
    ctx.fillText("DETAIL", x + w - 12, detailY);
  }
  ctx.restore();
  ctx.restore();
}

function drawTutorialSection(ctx, app, title, entries, x, y, w, h, columns) {
  const safeEntries = Array.isArray(entries) ? entries : [];
  const cols = Math.max(1, Math.min(Math.max(1, safeEntries.length), Math.floor(Number(columns || 1))));
  const compact = w < 520 || h < 260;
  const titleFont = compact ? "900 15px Sport, Urban, Arial" : "900 18px Sport, Urban, Arial";
  const titleBlock = compact ? 24 : 28;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 2, y - 22, w + 4, Math.max(1, h + 24));
  ctx.clip();
  ctx.fillStyle = "#ffffff";
  ctx.font = titleFont;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(clampText(ctx, String(title || "").toUpperCase(), w, titleFont), x, y);

  const gap = compact ? 8 : 10;
  const rows = Math.max(1, Math.ceil(safeEntries.length / cols));
  const available = Math.max(1, h - titleBlock - gap * (rows - 1));
  // Never force a card taller than the section can contain. Earlier mobile
  // sections could reserve 62px rows while drawTutorialCard forced 64px+, so
  // lower rows bled into the next section.
  const cardH = Math.max(46, Math.min(124, Math.floor(available / rows)));
  const cardW = Math.max(42, (w - gap * (cols - 1)) / cols);
  const cy = y + (compact ? 20 : 22);

  safeEntries.forEach((entry, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    drawTutorialCard(ctx, app, entry, x + col * (cardW + gap), cy + row * (cardH + gap), cardW, cardH, i);
  });
  ctx.restore();
}

function drawBriefingPanel(ctx, x, y, w, h, title, lines, accent, compact = false) {
  ctx.save();
  ctx.fillStyle = "rgba(4,12,16,0.92)";
  Utils.roundRect(ctx, x, y, w, h, compact ? 14 : 18);
  ctx.fill();
  ctx.strokeStyle = accent || "#39FF14";
  ctx.lineWidth = 1.5;
  Utils.roundRect(ctx, x, y, w, h, compact ? 14 : 18);
  ctx.stroke();
  ctx.save();
  Utils.roundRect(ctx, x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2), compact ? 13 : 17);
  ctx.clip();

  const padX = compact ? 12 : 16;
  const titleFont = compact ? "900 13px Sport, Urban, Arial" : "900 16px Sport, Urban, Arial";
  const bodyFont = compact ? "700 11px Arial" : "700 12px Arial";
  const bodySize = compact ? 11 : 12;
  const lineH = compact ? 15 : 17;
  let yy = y + (compact ? 23 : 24);

  ctx.fillStyle = "#ffffff";
  ctx.font = titleFont;
  ctx.textAlign = "left";
  ctx.fillText(clampText(ctx, String(title).toUpperCase(), w - padX * 2, titleFont), x + padX, yy);

  yy += compact ? 23 : 22;
  for (const line of (lines || []).slice(0, compact ? 4 : 5)) {
    const wrapped = wrapTextLines(ctx, line, w - padX * 2 - 14, bodyFont, compact ? 2 : 2);
    ctx.fillStyle = accent || "#39FF14";
    ctx.font = bodyFont;
    ctx.fillText("•", x + padX, yy);
    drawWrappedLines(ctx, wrapped, x + padX + 12, yy, "#d7fff4", bodyFont, lineH);
    yy += wrapped.length * lineH + (compact ? 4 : 5);
    if (yy > y + h - 8) break;
  }
  ctx.restore();
  ctx.restore();
}

function drawLoreTutorialHub(ctx, app, x, y, w, h, t) {
  app.ui = app.ui || {};
  app.ui.tutorialCards = app.ui.tutorialCards || [];
  app.ui.tutorialCards.length = 0;

  const catalog = getTutorialCatalog(app);
  const isMobile = w < 760 || h < 620;
  const tiny = w < 460 || h < 520;
  const pad = Math.max(14, Math.min(34, Math.round(w * 0.035)));
  const scrollTrackW = tiny ? 5 : isMobile ? 5 : 6;
  const scrollOutsideGap = tiny ? 4 : isMobile ? 6 : 10;
  const footerButtons = [
    ["PLAY GAME", "play"], ["INFERNO EVENTS", "events"], ["HALL OF FLAME", "hall"], ["SHOP", "shop"]
  ];
  const footerColumns = getInfoButtonColumns(footerButtons, w, tiny ? 2 : undefined);
  const footerH = Math.max(tiny ? 110 : isMobile ? 98 : 72, getHubFooterHeight(footerButtons, w, footerColumns));
  // 1.9.8:8: mobile help title has three text lines; keep the scroll pane
  // below the claim instead of starting six pixels after its baseline.
  const titleH = tiny ? 104 : isMobile ? 116 : 112;
  const viewport = {
    x: x + pad,
    y: y + titleH,
    w: Math.max(1, w - pad * 2),
    h: Math.max(64, h - titleH - footerH - (isMobile ? 26 : 18)),
    scrollbarOutside: true,
    scrollbarOutsideGap: scrollOutsideGap,
    scrollbarWidth: scrollTrackW,
    scrollbarMaxX: Math.round(x + w - Math.max(5, Math.round(pad * 0.30)) - scrollTrackW)
  };

  drawHubTitle(ctx, x, y, w, "BudStorm Field Briefing", "First-Run Mini-Tutorial / Buffs / Debuffs / Arsenal", "Erst 10 Sekunden verstehen: bewegen, fangen/ausweichen, Modusziel lesen, dann Run starten.");

  const scrollKey = "tutorial";
  const scroll = getUiScroll(app, scrollKey);
  const contentX = viewport.x;
  let cy = viewport.y - scroll;
  const gap = tiny ? 10 : isMobile ? 12 : 18;

  ctx.save();
  ctx.beginPath();
  ctx.rect(viewport.x, viewport.y, viewport.w, viewport.h);
  ctx.clip();

  if (isMobile) {
    const miniLines = [
      "1) Pod bewegen: unten links/rechts ausweichen und nur sichere Lanes öffnen.",
      "2) Classic: alles zählt. Bud Bunker: nur Buds, keine Shields. Bug Hunter: nur Kills.",
      "3) Grün/gold sammeln, schwarze/infizierte Buds meiden, bei Bug Hunter auf Waves fokussieren.",
      "4) Nach dem Run: Trust-Status prüfen, Scorecard teilen oder erneut challengen."
    ];
    const gameflowLines = [
      "Bewege den Pod am unteren Bildschirmrand, sammle gute Drops und halte freie Fanglinien offen.",
      "Score und Combo steigen über schnelle Kills und saubere Catch-Chains. Das Combo-Fenster hält etwa 3 Sekunden.",
      "Weapon Drops bauen das Arsenal Stufe für Stufe aus; Drone-, Shield- und Medikit-Drops stabilisieren Runs.",
      "Random-Schwenkventilatoren blasen Drops und Gegner seitlich weg – Windboeen in den Ecken warnen dich vor der Physik.",
      "Campaign, Daily- und Inferno-Event-Runs erhöhen Druck, Dichte und Belohnungen – erst Kontrolle, dann Risiko."
    ];
    const tipsLines = [
      "Golden Bud Rain: Event-Typ mit goldglühenden Standard-Buds – ideal für sichere Score- und Collect-Routen.",
      "Raids / Alarmphasen treten in fortgeschrittenen Chapters oder Event-Setups mit dichterem Mixed-Spawn und Elite-Druck auf.",
      "Für stabile Combos: früh zentrieren, riskante Fehl-Drops meiden, Kill-Cadence hoch halten und VAC-MAG smart nutzen.",
      "Wenn der Screen kippt: Shield und Medikit priorisieren, dann mit UV Laser, Pest Control oder VAC-MAG Tempo zurückholen.",
      "L14 BeNS feuert jetzt riesige Nanite-Orbs: langsamer, klarer lesbar, stärkerer Splash-Impact."
    ];
    const miniH = Math.max(tiny ? 136 : 146, measureBriefingPanelHeight(ctx, viewport.w, miniLines, tiny));
    drawBriefingPanel(ctx, contentX, cy, viewport.w, miniH, "First-Run Mini-Tutorial", miniLines, "#00E5FF", tiny);
    cy += miniH + gap;

    const gameflowH = Math.max(tiny ? 132 : 146, measureBriefingPanelHeight(ctx, viewport.w, gameflowLines, tiny));
    drawBriefingPanel(ctx, contentX, cy, viewport.w, gameflowH, "Gameflow / How to play", gameflowLines, "#39FF14", tiny);
    cy += gameflowH + gap;
    const tipsH = Math.max(tiny ? 132 : 146, measureBriefingPanelHeight(ctx, viewport.w, tipsLines, tiny));
    drawBriefingPanel(ctx, contentX, cy, viewport.w, tipsH, "Tipps, Tricks & Event-Überblick", tipsLines, "#FFD700", tiny);
    cy += tipsH + gap + 4;

    const mobileCols = getTutorialMobileColumns(viewport.w, tiny);
    const sections = [
      ["Items & Buffs", catalog.items, mobileCols],
      ...catalog.enemySections.map((section) => [section.title, section.entries, mobileCols]),
      ["Waffenstufen", catalog.weapons, mobileCols],
      ["Drohnen", catalog.drones, 1]
    ];
    for (const [title, entries, cols] of sections) {
      const secH = calcTutorialSectionHeight(entries, cols, tiny, true);
      drawTutorialSection(ctx, app, title, entries, contentX, cy, viewport.w, secH, cols);
      cy += secH + gap;
    }
  } else {
    const miniH = 92;
    drawBriefingPanel(ctx, contentX, cy, viewport.w, miniH, "First-Run Mini-Tutorial", [
      "Pod unten bewegen. Classic: alles zählt. Bud Bunker: nur Buds/keine Shields. Bug Hunter: nur Kills und Waves.",
      "Gute Drops sammeln, gefährliche Buds meiden, Trust-Status am Ende prüfen und Scorecard teilen."
    ], "#00E5FF");
    cy += miniH + 16;

    const briefH = 118;
    const briefGap = 16;
    const briefW = (viewport.w - briefGap) / 2;
    drawBriefingPanel(ctx, contentX, cy, briefW, briefH, "Gameflow / How to play", [
      "Bewege den Pod am unteren Bildschirmrand, sammle gute Drops und halte freie Fanglinien offen.",
      "Score und Combo steigen über schnelle Kills und saubere Catch-Chains. Das Combo-Fenster hält etwa 3 Sekunden.",
      "Weapon Drops bauen das Arsenal Stufe für Stufe aus; Drone-, Shield- und Medikit-Drops stabilisieren Runs.",
      "Random-Schwenkventilatoren blasen Drops und Gegner seitlich weg – Windboeen in den Ecken warnen dich vor der Physik.",
      "Campaign, Daily- und Inferno-Event-Runs erhöhen Druck, Dichte und Belohnungen – erst Kontrolle, dann Risiko."
    ], "#39FF14");
    drawBriefingPanel(ctx, contentX + briefW + briefGap, cy, briefW, briefH, "Tipps, Tricks & Event-Überblick", [
      "Golden Bud Rain: Event-Typ mit goldglühenden Standard-Buds – ideal für sichere Score- und Collect-Routen.",
      "Raids / Alarmphasen treten in fortgeschrittenen Chapters oder Event-Setups mit dichterem Mixed-Spawn und Elite-Druck auf.",
      "Für stabile Combos: früh zentrieren, riskante Fehl-Drops meiden, Kill-Cadence hoch halten und VAC-MAG smart nutzen.",
      "Wenn der Screen kippt: Shield und Medikit priorisieren, dann mit UV Laser, Pest Control oder VAC-MAG Tempo zurückholen.",
      "L14 BeNS feuert jetzt riesige Nanite-Orbs: langsamer, klarer lesbar, stärkerer Splash-Impact."
    ], "#FFD700");
    cy += briefH + 22;

    const colGap = 18;
    const leftW = Math.round((viewport.w - colGap) * 0.50);
    const rightW = viewport.w - colGap - leftW;
    const leftX = contentX;
    const rightX = leftX + leftW + colGap;
    const rowGap = 24;
    const calcSectionH = (entries, cols, cardBase = 88, titlePad = 30, cardGap = 10) => {
      const rows = Math.max(1, Math.ceil((entries?.length || 0) / Math.max(1, cols)));
      return titlePad + rows * cardBase + Math.max(0, rows - 1) * cardGap;
    };
    const standardEnemies = catalog.enemySections.find((section) => section.key === "standard_growbox")?.entries || [];
    const row1H = Math.max(
      calcSectionH(catalog.items, 2, 90),
      calcSectionH(standardEnemies, 3, 90)
    );
    drawTutorialSection(ctx, app, "Items & Buffs", catalog.items, leftX, cy, leftW, row1H, 2);
    drawTutorialSection(ctx, app, "Normale Growbox-Gegner", standardEnemies, rightX, cy, rightW, row1H, 3);
    cy += row1H + rowGap;

    for (const section of catalog.enemySections.filter((entry) => entry.key !== "standard_growbox")) {
      const cols = section.entries.length >= 10 ? 4 : 3;
      const secH = calcSectionH(section.entries, cols, 84, 30, 10);
      drawTutorialSection(ctx, app, section.title, section.entries, contentX, cy, viewport.w, secH, cols);
      cy += secH + rowGap;
    }

    const row2H = Math.max(
      calcSectionH(catalog.weapons, 4, 84),
      calcSectionH(catalog.drones, 1, 92)
    );
    drawTutorialSection(ctx, app, "Waffenstufen", catalog.weapons, leftX, cy, leftW, row2H, 4);
    drawTutorialSection(ctx, app, "Drohnen", catalog.drones, rightX, cy, rightW, row2H, 1);
    cy += row2H + gap;
  }

  ctx.restore();

  const contentBottom = cy + scroll;
  const contentH = Math.max(0, contentBottom - viewport.y);
  const maxScroll = Math.max(0, Math.ceil(contentH - viewport.h));
  const clamped = setUiScroll(app, scrollKey, scroll, maxScroll);
  app.ui.infoScrollArea = {
    id: "info:scroll:tutorial",
    key: scrollKey,
    x: viewport.x,
    y: viewport.y,
    w: Math.max(viewport.w, (viewport.scrollbarMaxX || (viewport.x + viewport.w)) + scrollTrackW + 8 - viewport.x),
    h: viewport.h,
    maxScroll,
    contentRect: { x: viewport.x, y: viewport.y, w: viewport.w, h: viewport.h }
  };
  drawScrollBar(ctx, viewport, clamped, maxScroll);

  drawHubFooterButtons(ctx, app, x, y, w, h, footerButtons, footerColumns);
}

function drawTutorialDetailPopup(ctx, app) {
  const popup = app?.ui?.tutorialDetailPopup;
  if (!popup?.entry) return false;

  const entry = popup.entry;
  const { w, h } = getLayoutSizeFromContext(ctx);
  const isMobile = w < 700 || h < 560;
  const margin = Math.max(10, Math.min(28, Math.min(w, h) * 0.035));
  const desktopMaxW = Math.min(900, Math.max(760, w - margin * 2));
  const pw = Math.min(isMobile ? w - margin * 2 : desktopMaxW, Math.max(300, w - margin * 2));
  const ph = Math.min(isMobile ? h - margin * 2 : 580, Math.max(300, h - margin * 2));
  const x = Math.round(w * 0.5 - pw / 2);
  const y = Math.round(h * 0.5 - ph / 2);
  const prevPopupDialog = app.ui.tutorialPopupDialog || null;
  app.ui.tutorialPopupDialog = applyDynamicDebugRect(app, {
    id: "tutorial:popup:dialog",
    x,
    y,
    w: pw,
    h: ph,
    kind: "dialog",
    label: entry.name || "DETAIL"
  }, "ui.tutorialPopupDialog", prevPopupDialog);
  const panel = app.ui.tutorialPopupDialog;
  const closeSize = isMobile ? 38 : 32;
  const close = applyDynamicDebugRect(app, { id: "tutorial:popup:close", x: panel.x + panel.w - closeSize - 12, y: panel.y + 10, w: closeSize, h: closeSize, label: "X", kind: "button" }, "ui.tutorialPopupClose", app.ui.tutorialPopupClose || null);

  app.ui.tutorialPopupClose = close;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.66)";
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(4,12,16,0.98)";
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 22);
  ctx.fill();

  ctx.strokeStyle = entry.color || "#39FF14";
  ctx.lineWidth = 2.2;
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 22);
  ctx.stroke();

  const headerH = isMobile ? 58 : 62;
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(panel.x + 1, panel.y + 1, panel.w - 2, headerH - 8);

  const titleFont = isMobile ? "900 18px Sport, Urban, Arial" : "900 24px Sport, Urban, Arial";
  ctx.fillStyle = "#ffffff";
  ctx.font = titleFont;
  ctx.textAlign = "left";
  ctx.fillText(clampText(ctx, entry.name, panel.w - closeSize - 58, titleFont), panel.x + 20, panel.y + (isMobile ? 35 : 38));

  drawDialogButton(ctx, app, close, "X", "#ff6a6a");

  const popupPadX = isMobile ? 18 : 26;
  const popupScrollTrackW = isMobile ? 5 : 6;
  const popupScrollGap = isMobile ? 6 : 12;
  const viewport = {
    x: panel.x + popupPadX,
    y: panel.y + headerH + 8,
    w: panel.w - popupPadX * 2,
    h: panel.h - headerH - (isMobile ? 28 : 36),
    scrollbarOutside: true,
    scrollbarOutsideGap: popupScrollGap,
    scrollbarWidth: popupScrollTrackW,
    scrollbarMaxX: Math.round(panel.x + panel.w - Math.max(7, Math.round(popupPadX * 0.36)) - popupScrollTrackW)
  };
  const scrollKey = "tutorialPopup";
  const scroll = getUiScroll(app, scrollKey);
  let cy = viewport.y - scroll;

  ctx.beginPath();
  ctx.rect(viewport.x, viewport.y, viewport.w, viewport.h);
  ctx.clip();

  const thumbSize = isMobile ? Math.min(92, viewport.w * 0.28) : 132;
  const textX = isMobile ? viewport.x : viewport.x + thumbSize + 20;
  const textW = isMobile ? viewport.w : viewport.w - thumbSize - 20;
  if (!isMobile) {
    drawTutorialThumb(ctx, app, entry, viewport.x, cy + 8, thumbSize);
  }

  ctx.fillStyle = entry.color || "#39FF14";
  ctx.font = "900 13px Arial";
  ctx.textAlign = "left";
  ctx.fillText(String(entry.section || entry.type || "DETAIL").toUpperCase(), textX, cy + 24);

  const detailFont = isMobile ? "700 13px Arial" : "700 15px Arial";
  const detailLineH = isMobile ? 18 : 21;
  const maxDetailLines = Math.max(4, Math.floor((viewport.h - (isMobile ? 120 : 86)) / detailLineH));
  const detailLines = wrapTextLines(ctx, entry.details || entry.summary || "Keine Detaildaten vorhanden.", textW, detailFont, maxDetailLines);
  drawWrappedLines(ctx, detailLines, textX, cy + 52, "#d7fff4", detailFont, detailLineH);

  let infoExtraH = 0;
  const chipsY = cy + 58 + detailLines.length * detailLineH;
  const chipH = drawTutorialTagChips(ctx, entry.tags, textX, chipsY, textW, entry.color || "#39FF14", isMobile ? 3 : 4);
  if (chipH > 0) infoExtraH += chipH + 8;
  if (entry.strategy) {
    const tipY = chipsY + infoExtraH;
    // Mobile two-line strategy text needs enough height for title + both lines.
    const tipH = isMobile ? 62 : 42;
    ctx.fillStyle = "rgba(255,255,255,0.065)";
    Utils.roundRect(ctx, textX, tipY, textW, tipH, 11);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,216,138,0.40)";
    Utils.roundRect(ctx, textX, tipY, textW, tipH, 11);
    ctx.stroke();
    ctx.fillStyle = "#ffd88a";
    ctx.font = "900 10px Arial";
    ctx.textAlign = "left";
    ctx.fillText("SPIELER-TIPP", textX + 12, tipY + 17);
    const tipFont = isMobile ? "700 11px Arial" : "700 12px Arial";
    const tipLines = wrapTextLines(ctx, entry.strategy, textW - 24, tipFont, 2);
    drawWrappedLines(ctx, tipLines, textX + 12, tipY + 33, "#ffffff", tipFont, isMobile ? 13 : 14);
    infoExtraH += tipH + 10;
  }

  if (isMobile) {
    cy += 58 + detailLines.length * detailLineH + 16 + infoExtraH;
    drawTutorialThumb(ctx, app, entry, viewport.x + Math.max(0, (viewport.w - thumbSize) / 2), cy, thumbSize);
    cy += thumbSize + 18;
  } else {
    cy += Math.max(thumbSize + 26, 70 + detailLines.length * detailLineH + infoExtraH);
  }

  const stats = Array.isArray(entry.stats) ? entry.stats : [];
  if (stats.length) {
    const statLabelFont = isMobile ? "900 10px Arial" : "900 11px Arial";
    const statRowH = isMobile ? 20 : 22;
    const dotGap = isMobile ? 3 : 4;
    const dotH = isMobile ? 8 : 9;
    const dotW = Math.max(12, Math.floor((viewport.w * 0.56 - dotGap * 6) / 7));
    const titleVisible = cy + 18 <= viewport.y + viewport.h;
    if (titleVisible) {
      ctx.fillStyle = "#ffd88a";
      ctx.font = "900 11px Arial";
      ctx.textAlign = "left";
      ctx.fillText("VERGLEICHSWERTE 1-7", viewport.x + 4, cy + 12);
    }
    cy += 22;
    for (const stat of stats) {
      const visible = cy + statRowH <= viewport.y + viewport.h;
      if (visible) {
        ctx.fillStyle = "#8fb0aa";
        ctx.font = statLabelFont;
        ctx.textAlign = "left";
        ctx.fillText(clampText(ctx, String(stat.label || "STAT").toUpperCase(), viewport.w * 0.30, statLabelFont), viewport.x + 6, cy + 13);
        const startX = viewport.x + Math.max(82, viewport.w * 0.34);
        const count = Math.max(0, Math.min(7, Math.round(Number(stat.value || 0))));
        for (let i = 0; i < 7; i += 1) {
          const bx = startX + i * (dotW + dotGap);
          ctx.fillStyle = i < count ? "rgba(116,255,157,0.86)" : "rgba(116,255,157,0.12)";
          Utils.roundRect(ctx, bx, cy + 5, dotW, dotH, 5);
          ctx.fill();
          ctx.strokeStyle = i < count ? "rgba(255,216,138,0.42)" : "rgba(116,255,157,0.18)";
          Utils.roundRect(ctx, bx, cy + 5, dotW, dotH, 5);
          ctx.stroke();
        }
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 10px Arial";
        ctx.textAlign = "right";
        ctx.fillText(`${count}/7`, viewport.x + viewport.w - 8, cy + 13);
      }
      cy += statRowH;
    }
    cy += 8;
  }

  const fields = entry.fields || [];
  const rowH = isMobile ? 42 : 38;
  const rowGap = isMobile ? 8 : 8;
  ctx.font = "900 13px Arial";
  for (const [label, value] of fields) {
    const rowVisible = cy + rowH <= viewport.y + viewport.h;
    if (!rowVisible) {
      cy += rowH + rowGap;
      continue;
    }
    ctx.fillStyle = "rgba(8,24,28,0.92)";
    Utils.roundRect(ctx, viewport.x, cy, viewport.w, rowH, 11);
    ctx.fill();
    ctx.strokeStyle = "rgba(57,255,20,0.25)";
    ctx.lineWidth = 1;
    Utils.roundRect(ctx, viewport.x, cy, viewport.w, rowH, 11);
    ctx.stroke();
    ctx.fillStyle = "#8fb0aa";
    ctx.textAlign = "left";
    ctx.font = "900 11px Arial";
    ctx.fillText(clampText(ctx, String(label).toUpperCase(), viewport.w * 0.42, "900 11px Arial"), viewport.x + 14, cy + 25);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "right";
    ctx.font = "900 12px Arial";
    ctx.fillText(clampText(ctx, String(value), viewport.w * 0.48, "900 12px Arial"), viewport.x + viewport.w - 14, cy + 25);
    cy += rowH + rowGap;
  }

  ctx.restore();

  const contentH = Math.max(0, cy + scroll - viewport.y + 8);
  const maxScroll = Math.max(0, Math.ceil(contentH - viewport.h));
  const clamped = setUiScroll(app, scrollKey, scroll, maxScroll);
  app.ui.tutorialPopupScrollArea = {
    id: "tutorial:popup:scroll",
    key: scrollKey,
    x: viewport.x,
    y: viewport.y,
    w: Math.max(viewport.w, (viewport.scrollbarMaxX || (viewport.x + viewport.w)) + popupScrollTrackW + 8 - viewport.x),
    h: viewport.h,
    maxScroll,
    contentRect: { x: viewport.x, y: viewport.y, w: viewport.w, h: viewport.h }
  };
  drawScrollBar(ctx, viewport, clamped, maxScroll);
  return true;
}

  Object.assign(parts, {
    getTutorialCatalog,
    drawTutorialThumb,
    drawTutorialTagChips,
    measureBriefingPanelHeight,
    getTutorialMobileColumns,
    calcTutorialSectionHeight,
    drawTutorialCard,
    drawTutorialSection,
    drawBriefingPanel,
    drawLoreTutorialHub,
    drawTutorialDetailPopup
  });

  global.BudGfxScreenRefresh?.();
})(window);
