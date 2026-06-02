/**
 * data/drop-data.js
 * -----------------------------------------------------------------------------
 * Drop-/Pickup-Katalog und Drop-Datenzugriff.
 *
 * DropSystem, SpawnSystem und Info-Screens koennen ueber dieses Modul mit
 * stabilen Keys arbeiten; config-gameplay.js uebernimmt den Katalog nur noch.
 */
(function attachDropData(global) {
  "use strict";

  /** Statische Drop-Type-Map fuer CONFIG.DROP_TYPES. */
  const DROP_TYPES = {
  bud: {
    label: "Green Bud",
    spriteKey: "itemBud",
    size: 56,
    vy: 135,
    value: 10,
    xp: 1,
    weight: 54,
    givesScore: true,
    givesXp: true,
    givesSeeds: false,
    givesTerps: false,
    temporaryBuff: false,
    dangerous: false,
    color: "#39FF14",
    note: "Standard-Score-Drop"
  },
  primeBud: {
    label: "Prime Bud",
    spriteKey: "itemPrimeBud",
    size: 60,
    vy: 128,
    value: 25,
    xp: 3,
    seedChance: 0.08,
    seedAmount: 1,
    weight: 8,
    givesScore: true,
    givesXp: true,
    givesSeeds: "chance",
    givesTerps: false,
    temporaryBuff: false,
    dangerous: false,
    color: "#8DFF7A",
    note: "Seltener guter Drop"
  },
  goldenBud: {
    label: "Golden Bud",
    spriteKey: "itemGoldenBud",
    size: 64,
    vy: 118,
    value: 75,
    xp: 6,
    seeds: 2,
    terpChance: 0.08,
    terpAmount: 1,
    weight: 3.2,
    givesScore: true,
    givesXp: true,
    givesSeeds: true,
    givesTerps: "chance",
    temporaryBuff: false,
    dangerous: false,
    color: "#FFD700",
    note: "Premium-Run-Drop"
  },
  crystalBud: {
    label: "Crystal Bud",
    spriteKey: "itemCrystalBud",
    size: 66,
    vy: 112,
    value: 150,
    xp: 5,
    seeds: 1,
    terpChance: 0.18,
    terpAmount: 1,
    weight: 2.2,
    givesScore: true,
    givesXp: true,
    givesSeeds: true,
    givesTerps: "rare",
    temporaryBuff: false,
    dangerous: false,
    color: "#C2F5FF",
    note: "High-End-Drop"
  },
  giantBud: {
    label: "Giant Bud",
    spriteKey: "itemGiantBud",
    size: 112,
    vy: 92,
    value: 120,
    xp: 5,
    seedChance: 0.12,
    seedAmount: 1,
    terpChance: 0.05,
    terpAmount: 1,
    weight: 0,
    givesScore: true,
    givesXp: true,
    givesSeeds: "chance",
    givesTerps: "chance",
    temporaryBuff: false,
    dangerous: false,
    color: "#B8FF58",
    note: "Nur durch NERO TerpBooster ausgelöster Giant-Bud-Burst",
    spawnedBy: "neroTerpBooster"
  },
  dryBud: {
    label: "Dry Bud",
    spriteKey: "itemDryBud",
    size: 60,
    vy: 125,
    value: 2,
    xp: 1,
    weight: 10,
    givesScore: "low",
    givesXp: "low",
    givesSeeds: false,
    givesTerps: false,
    temporaryBuff: false,
    dangerous: "light",
    breaksChain: true,
    color: "#D6B76A",
    note: "Bricht perfekte Chain"
  },
  moldBud: {
    label: "Mold Bud",
    spriteKey: "itemMoldBud",
    size: 64,
    vy: 145,
    value: -25,
    xp: 0,
    weight: 8,
    givesScore: "negative",
    givesXp: false,
    givesSeeds: false,
    givesTerps: false,
    temporaryBuff: false,
    dangerous: true,
    color: "#85E9FF",
    note: "Infiziert/Strafe"
  },
  infectedBud: {
    label: "Infected Bud",
    spriteKey: "itemInfectedBud",
    size: 66,
    vy: 152,
    value: -50,
    xp: 0,
    weight: 3.8,
    givesScore: "negative",
    givesXp: false,
    givesSeeds: false,
    givesTerps: false,
    temporaryBuff: false,
    dangerous: true,
    color: "#FF4F7A",
    note: "Staerker als Mold Bud"
  },
  medikit: {
    label: "Medikit",
    spriteKey: "itemMedikit",
    size: 60,
    vy: 115,
    value: 0,
    xp: 0,
    weight: 4,
    temporaryBuff: true,
    dangerous: false,
    color: "#FF3B3B",
    note: "+1 Leben Player"
  },
  shield: {
    label: "Shield Cell",
    spriteKey: "itemShield",
    size: 60,
    vy: 115,
    value: 0,
    xp: 0,
    weight: 5,
    temporaryBuff: true,
    dangerous: false,
    color: "#7AA0FF",
    note: "Schutzschild"
  },
  vacMag: {
    label: "VAC-MAG",
    spriteKey: "itemVacMag",
    size: 64,
    vy: 110,
    value: 0,
    xp: 0,
    weight: 4,
    temporaryBuff: true,
    dangerous: false,
    color: "#00E5FF",
    note: "Magnet sammelt Buds"
  },
  pestcontrol: {
    label: "Pest Control",
    spriteKey: "itemPestcontrol",
    size: 68,
    vy: 110,
    value: 0,
    xp: 1,
    weight: 3,
    temporaryBuff: true,
    dangerous: false,
    color: "#00E5FF",
    note: "Killt alle Bug-Gegner"
  },
  systemClean: {
    label: "EPI Clean",
    spriteKey: "itemSystemClean",
    size: 66,
    vy: 112,
    value: 0,
    xp: 1,
    weight: 2.4,
    temporaryBuff: true,
    dangerous: false,
    color: "#9CFFEF",
    note: "Reinigt Mold/Infected"
  },
  uvLaser: {
    label: "UV Laser",
    spriteKey: "itemLaser",
    size: 64,
    vy: 120,
    value: 0,
    xp: 0,
    weight: 4,
    temporaryBuff: true,
    dangerous: false,
    color: "#B026FF",
    note: "Legacy-Spezialdrop"
  },
  weapons: {
    label: "Weapon Boost",
    spriteKey: "itemWeapons",
    size: 64,
    vy: 115,
    value: 0,
    xp: 1,
    weight: 5,
    temporaryBuff: true,
    dangerous: false,
    color: "#FFD700",
    note: "Erhoeht Waffenlevel temporaer"
  },
  drone: {
    label: "Drone Core",
    spriteKey: "itemDrone",
    size: 64,
    vy: 105,
    value: 0,
    xp: 2,
    weight: 3,
    temporaryBuff: true,
    dangerous: false,
    color: "#39FF14",
    note: "Aktiviert Drone"
  },
  comboSpark: {
    label: "Combo Spark",
    spriteKey: "itemComboSpark",
    size: 54,
    vy: 130,
    value: 10,
    xp: 0,
    weight: 4.2,
    temporaryBuff: true,
    dangerous: false,
    color: "#FFEE7A",
    note: "Haelt/boostet Combo",
    comboBoost: 3,
    comboTimerMin: 5
  },
  seedCache: {
    label: "Seed Cache",
    spriteKey: "itemSeedCache",
    size: 58,
    vy: 112,
    value: 0,
    xp: 0,
    seeds: 5,
    weight: 1.8,
    temporaryBuff: false,
    dangerous: false,
    color: "#A8FF60",
    note: "Meta-Waehrung"
  },
  terpShard: {
    label: "Terp Shard",
    spriteKey: "itemTerpShard",
    size: 52,
    vy: 108,
    value: 0,
    xp: 0,
    terps: 1,
    weight: 0.8,
    temporaryBuff: false,
    dangerous: false,
    color: "#D4A8FF",
    note: "Selten/Event/Elite"
  },
  neroTerpBooster: {
    label: "NERO TerpBooster",
    spriteKey: "itemNeroTerpBooster",
    size: 68,
    vy: 104,
    value: 0,
    xp: 2,
    weight: 0.65,
    temporaryBuff: true,
    dangerous: false,
    color: "#66FFD9",
    note: "Triggert beim Einsammeln einen Giant-Bud-Drop-Burst",
    effect: "giantBudBurst",
    giantBudCount: 8,
    giantBudSpread: 0.82
  },
  blackBud: {
    label: "Black Bud",
    spriteKey: "itemBlackBud",
    size: 70,
    vy: 162,
    value: -150,
    xp: 0,
    weight: 1.2,
    temporaryBuff: false,
    dangerous: true,
    color: "#111111",
    note: "Boss-/Hardmode-Falle"
  },
  glitchDrop: {
    label: "Glitch Drop",
    spriteKey: "itemGlitchDrop",
    size: 64,
    vy: 138,
    value: 0,
    xp: 0,
    weight: 0.9,
    temporaryBuff: "variable",
    dangerous: true,
    color: "#FF4FFF",
    note: "Event-/Chaosdrop"
  }
};

  /** Legacy-Drop-Keylisten fuer CONFIG.gameplay.drops. */
  const GAMEPLAY_DROP_KEYS = {
  normal: {
    color: "#39FF14"
  },
  rare: {
    color: "#FFD700"
  },
  reward: {
    color: "#00E5FF"
  },
  utility: [
    "Shield",
    "Vacuum",
    "Laser",
    "Medikit"
  ]
};

  /** Liefert die Drop-Type-Map aus CONFIG oder den statischen Fallback. */
  function map() {
    return global.CONFIG?.DROP_TYPES || DROP_TYPES;
  }

  /** Normalisiert die Drop-Map in ein Array mit stabilem `key` je Eintrag. */
  function entries() {
    return Object.entries(map()).map(([key, value]) => Object.freeze({ key, ...(value || {}) }));
  }

  /** Findet einen Drop ueber seinen stabilen Key. */
  function byKey(key) {
    const normalized = String(key || "").trim();
    const value = map()[normalized];
    return value ? Object.freeze({ key: normalized, ...value }) : null;
  }

  /** Selektiert Drops mit Spezial-, Reward- oder Buff-Semantik. */
  function specialDrops() {
    return entries().filter((drop) => drop.special || drop.kind === "special" || drop.reward || drop.buff || drop.temporaryBuff);
  }

  /** Selektiert Drops, die direkt Score/Value beitragen. */
  function scoreDrops() {
    return entries().filter((drop) => Number(drop.score || drop.value || 0) > 0);
  }

  /** Kompakte Drop-Statistik fuer Doku, Smoke-Tests und Debug-Konsole. */
  function summary() {
    const all = entries();
    return Object.freeze({
      count: all.length,
      specialCount: specialDrops().length,
      scoreCount: scoreDrops().length,
      keys: all.map((drop) => drop.key)
    });
  }

  global.BCBSDCDropData = Object.freeze({
    DROP_TYPES,
    GAMEPLAY_DROP_KEYS,
    get types() { return map(); },
    entries,
    byKey,
    specialDrops,
    scoreDrops,
    summary
  });
})(window);
