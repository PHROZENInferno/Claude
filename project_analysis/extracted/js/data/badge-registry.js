/**
 * js/data/badge-registry.js
 * -----------------------------------------------------------------------------
 * Statischer Badge-Katalog.
 *
 * Dieses Modul entkoppelt die umfangreichen Badge-Definitionen von der
 * Laufzeitlogik in `badges-data.js`. Dadurch bleibt die Datenpflege an einer
 * Stelle, während Bewertung, Ledger-Persistenz und Reward-Feedback separat
 * getestet und refaktoriert werden können.
 */
(function attachBCBSDCBadgeRegistry(global) {
  "use strict";

  const RARITY_ORDER = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
  const BADGES = [
  {
    "id": "BADGE_XP_001",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 1",
    "description": "Unlock Signal XP 1 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 100
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_001.png"
  },
  {
    "id": "BADGE_XP_002",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 2",
    "description": "Unlock Signal XP 2 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 250
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_002.png"
  },
  {
    "id": "BADGE_XP_003",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 3",
    "description": "Unlock Signal XP 3 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 500
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_003.png"
  },
  {
    "id": "BADGE_XP_004",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 4",
    "description": "Unlock Signal XP 4 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 750
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_004.png"
  },
  {
    "id": "BADGE_XP_005",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 5",
    "description": "Unlock Signal XP 5 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 1000
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_005.png"
  },
  {
    "id": "BADGE_XP_006",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 6",
    "description": "Unlock Signal XP 6 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 1500
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_006.png"
  },
  {
    "id": "BADGE_XP_007",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 7",
    "description": "Unlock Signal XP 7 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 2000
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_007.png"
  },
  {
    "id": "BADGE_XP_008",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 8",
    "description": "Unlock Signal XP 8 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 2750
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_008.png"
  },
  {
    "id": "BADGE_XP_009",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 9",
    "description": "Unlock Signal XP 9 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 3500
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_009.png"
  },
  {
    "id": "BADGE_XP_010",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 10",
    "description": "Unlock Signal XP 10 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 4500
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_010.png"
  },
  {
    "id": "BADGE_XP_011",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 11",
    "description": "Unlock Signal XP 11 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 6000
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_011.png"
  },
  {
    "id": "BADGE_XP_012",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 12",
    "description": "Unlock Signal XP 12 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 8000
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_012.png"
  },
  {
    "id": "BADGE_XP_013",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 13",
    "description": "Unlock Signal XP 13 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 10000
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_013.png"
  },
  {
    "id": "BADGE_XP_014",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 14",
    "description": "Unlock Signal XP 14 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 12500
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_014.png"
  },
  {
    "id": "BADGE_XP_015",
    "category": "xp",
    "rarity": "common",
    "title": "Signal XP 15",
    "description": "Unlock Signal XP 15 by reaching the required xp milestone.",
    "condition": {
      "metric": "xp",
      "op": ">=",
      "value": 15000
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_015.png"
  },
  {
    "id": "BADGE_LEVEL_016",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 1",
    "description": "Unlock Storm Level 1 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 2
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_016.png"
  },
  {
    "id": "BADGE_LEVEL_017",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 2",
    "description": "Unlock Storm Level 2 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 3
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_017.png"
  },
  {
    "id": "BADGE_LEVEL_018",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 3",
    "description": "Unlock Storm Level 3 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 4
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_018.png"
  },
  {
    "id": "BADGE_LEVEL_019",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 4",
    "description": "Unlock Storm Level 4 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 5
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_019.png"
  },
  {
    "id": "BADGE_LEVEL_020",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 5",
    "description": "Unlock Storm Level 5 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 6
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_020.png"
  },
  {
    "id": "BADGE_LEVEL_021",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 6",
    "description": "Unlock Storm Level 6 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 7
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_021.png"
  },
  {
    "id": "BADGE_LEVEL_022",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 7",
    "description": "Unlock Storm Level 7 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 8
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_022.png"
  },
  {
    "id": "BADGE_LEVEL_023",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 8",
    "description": "Unlock Storm Level 8 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 9
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_023.png"
  },
  {
    "id": "BADGE_LEVEL_024",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 9",
    "description": "Unlock Storm Level 9 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 10
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_024.png"
  },
  {
    "id": "BADGE_LEVEL_025",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 10",
    "description": "Unlock Storm Level 10 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 12
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_025.png"
  },
  {
    "id": "BADGE_LEVEL_026",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 11",
    "description": "Unlock Storm Level 11 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 14
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_026.png"
  },
  {
    "id": "BADGE_LEVEL_027",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 12",
    "description": "Unlock Storm Level 12 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 16
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_027.png"
  },
  {
    "id": "BADGE_LEVEL_028",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 13",
    "description": "Unlock Storm Level 13 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 18
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_028.png"
  },
  {
    "id": "BADGE_LEVEL_029",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 14",
    "description": "Unlock Storm Level 14 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 20
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_029.png"
  },
  {
    "id": "BADGE_LEVEL_030",
    "category": "level",
    "rarity": "common",
    "title": "Storm Level 15",
    "description": "Unlock Storm Level 15 by reaching the required level milestone.",
    "condition": {
      "metric": "level",
      "op": ">=",
      "value": 25
    },
    "reward": {
      "xp": 25,
      "seeds": 1,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_030.png"
  },
  {
    "id": "BADGE_CATCH_031",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 1",
    "description": "Unlock Drop Catch 1 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 1
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_031.png"
  },
  {
    "id": "BADGE_CATCH_032",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 2",
    "description": "Unlock Drop Catch 2 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 5
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_032.png"
  },
  {
    "id": "BADGE_CATCH_033",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 3",
    "description": "Unlock Drop Catch 3 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 10
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_033.png"
  },
  {
    "id": "BADGE_CATCH_034",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 4",
    "description": "Unlock Drop Catch 4 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 25
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_034.png"
  },
  {
    "id": "BADGE_CATCH_035",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 5",
    "description": "Unlock Drop Catch 5 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 50
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_035.png"
  },
  {
    "id": "BADGE_CATCH_036",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 6",
    "description": "Unlock Drop Catch 6 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 75
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_036.png"
  },
  {
    "id": "BADGE_CATCH_037",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 7",
    "description": "Unlock Drop Catch 7 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 100
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_037.png"
  },
  {
    "id": "BADGE_CATCH_038",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 8",
    "description": "Unlock Drop Catch 8 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 150
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_038.png"
  },
  {
    "id": "BADGE_CATCH_039",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 9",
    "description": "Unlock Drop Catch 9 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 200
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_039.png"
  },
  {
    "id": "BADGE_CATCH_040",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 10",
    "description": "Unlock Drop Catch 10 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 300
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_040.png"
  },
  {
    "id": "BADGE_CATCH_041",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 11",
    "description": "Unlock Drop Catch 11 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 400
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_041.png"
  },
  {
    "id": "BADGE_CATCH_042",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 12",
    "description": "Unlock Drop Catch 12 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 550
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_042.png"
  },
  {
    "id": "BADGE_CATCH_043",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 13",
    "description": "Unlock Drop Catch 13 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 700
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_043.png"
  },
  {
    "id": "BADGE_CATCH_044",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 14",
    "description": "Unlock Drop Catch 14 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 850
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_044.png"
  },
  {
    "id": "BADGE_CATCH_045",
    "category": "catch",
    "rarity": "uncommon",
    "title": "Drop Catch 15",
    "description": "Unlock Drop Catch 15 by reaching the required catch milestone.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 1000
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_045.png"
  },
  {
    "id": "BADGE_COMBO_046",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 1",
    "description": "Unlock Combo Chain 1 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 5
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_046.png"
  },
  {
    "id": "BADGE_COMBO_047",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 2",
    "description": "Unlock Combo Chain 2 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 10
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_047.png"
  },
  {
    "id": "BADGE_COMBO_048",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 3",
    "description": "Unlock Combo Chain 3 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 15
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_048.png"
  },
  {
    "id": "BADGE_COMBO_049",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 4",
    "description": "Unlock Combo Chain 4 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 20
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_049.png"
  },
  {
    "id": "BADGE_COMBO_050",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 5",
    "description": "Unlock Combo Chain 5 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 25
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_050.png"
  },
  {
    "id": "BADGE_COMBO_051",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 6",
    "description": "Unlock Combo Chain 6 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 30
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_051.png"
  },
  {
    "id": "BADGE_COMBO_052",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 7",
    "description": "Unlock Combo Chain 7 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 40
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_052.png"
  },
  {
    "id": "BADGE_COMBO_053",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 8",
    "description": "Unlock Combo Chain 8 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 50
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_053.png"
  },
  {
    "id": "BADGE_COMBO_054",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 9",
    "description": "Unlock Combo Chain 9 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 75
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_054.png"
  },
  {
    "id": "BADGE_COMBO_055",
    "category": "combo",
    "rarity": "uncommon",
    "title": "Combo Chain 10",
    "description": "Unlock Combo Chain 10 by reaching the required combo milestone.",
    "condition": {
      "metric": "comboMax",
      "op": ">=",
      "value": 100
    },
    "reward": {
      "xp": 60,
      "seeds": 2,
      "terps": 0
    },
    "iconPath": "../assets/img/badges/badge_055.png"
  },
  {
    "id": "BADGE_PEST_056",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 1",
    "description": "Unlock Pest Purge 1 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 1
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_056.png"
  },
  {
    "id": "BADGE_PEST_057",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 2",
    "description": "Unlock Pest Purge 2 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 5
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_057.png"
  },
  {
    "id": "BADGE_PEST_058",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 3",
    "description": "Unlock Pest Purge 3 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 10
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_058.png"
  },
  {
    "id": "BADGE_PEST_059",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 4",
    "description": "Unlock Pest Purge 4 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 20
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_059.png"
  },
  {
    "id": "BADGE_PEST_060",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 5",
    "description": "Unlock Pest Purge 5 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 35
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_060.png"
  },
  {
    "id": "BADGE_PEST_061",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 6",
    "description": "Unlock Pest Purge 6 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 50
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_061.png"
  },
  {
    "id": "BADGE_PEST_062",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 7",
    "description": "Unlock Pest Purge 7 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 75
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_062.png"
  },
  {
    "id": "BADGE_PEST_063",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 8",
    "description": "Unlock Pest Purge 8 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 100
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_063.png"
  },
  {
    "id": "BADGE_PEST_064",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 9",
    "description": "Unlock Pest Purge 9 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 150
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_064.png"
  },
  {
    "id": "BADGE_PEST_065",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 10",
    "description": "Unlock Pest Purge 10 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 200
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_065.png"
  },
  {
    "id": "BADGE_PEST_066",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 11",
    "description": "Unlock Pest Purge 11 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 300
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_066.png"
  },
  {
    "id": "BADGE_PEST_067",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 12",
    "description": "Unlock Pest Purge 12 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 400
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_067.png"
  },
  {
    "id": "BADGE_PEST_068",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 13",
    "description": "Unlock Pest Purge 13 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 550
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_068.png"
  },
  {
    "id": "BADGE_PEST_069",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 14",
    "description": "Unlock Pest Purge 14 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 700
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_069.png"
  },
  {
    "id": "BADGE_PEST_070",
    "category": "pest",
    "rarity": "rare",
    "title": "Pest Purge 15",
    "description": "Unlock Pest Purge 15 by reaching the required pest milestone.",
    "condition": {
      "metric": "enemiesKilled",
      "op": ">=",
      "value": 1000
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_070.png"
  },
  {
    "id": "BADGE_WEAPON_071",
    "category": "weapon",
    "rarity": "rare",
    "title": "Arsenal Signal 1",
    "description": "Unlock Arsenal Signal 1 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 1
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_071.png"
  },
  {
    "id": "BADGE_WEAPON_072",
    "category": "weapon",
    "rarity": "rare",
    "title": "Arsenal Signal 2",
    "description": "Unlock Arsenal Signal 2 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 2
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_072.png"
  },
  {
    "id": "BADGE_WEAPON_073",
    "category": "weapon",
    "rarity": "rare",
    "title": "Arsenal Signal 3",
    "description": "Unlock Arsenal Signal 3 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 3
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_073.png"
  },
  {
    "id": "BADGE_WEAPON_074",
    "category": "weapon",
    "rarity": "rare",
    "title": "Arsenal Signal 4",
    "description": "Unlock Arsenal Signal 4 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 4
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_074.png"
  },
  {
    "id": "BADGE_WEAPON_075",
    "category": "weapon",
    "rarity": "rare",
    "title": "Arsenal Signal 5",
    "description": "Unlock Arsenal Signal 5 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 5
    },
    "reward": {
      "xp": 140,
      "seeds": 4,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_075.png"
  },
  {
    "id": "BADGE_WEAPON_076",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 6",
    "description": "Unlock Arsenal Signal 6 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 6
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_076.png"
  },
  {
    "id": "BADGE_WEAPON_077",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 7",
    "description": "Unlock Arsenal Signal 7 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 7
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_077.png"
  },
  {
    "id": "BADGE_WEAPON_078",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 8",
    "description": "Unlock Arsenal Signal 8 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 8
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_078.png"
  },
  {
    "id": "BADGE_WEAPON_079",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 9",
    "description": "Unlock Arsenal Signal 9 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 9
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_079.png"
  },
  {
    "id": "BADGE_WEAPON_080",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 10",
    "description": "Unlock Arsenal Signal 10 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 10
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_080.png"
  },
  {
    "id": "BADGE_WEAPON_081",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 11",
    "description": "Unlock Arsenal Signal 11 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 11
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_081.png"
  },
  {
    "id": "BADGE_WEAPON_082",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 12",
    "description": "Unlock Arsenal Signal 12 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 12
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_082.png"
  },
  {
    "id": "BADGE_WEAPON_083",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 13",
    "description": "Unlock Arsenal Signal 13 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 13
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_083.png"
  },
  {
    "id": "BADGE_WEAPON_084",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 14",
    "description": "Unlock Arsenal Signal 14 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 14
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_084.png"
  },
  {
    "id": "BADGE_WEAPON_085",
    "category": "weapon",
    "rarity": "epic",
    "title": "Arsenal Signal 15",
    "description": "Unlock Arsenal Signal 15 by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 15
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_085.png"
  },
  {
    "id": "BADGE_WEAPON_086",
    "category": "weapon",
    "rarity": "epic",
    "title": "Full Arsenal",
    "description": "Unlock Full Arsenal by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 15,
      "tag": "full_arsenal"
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_086.png"
  },
  {
    "id": "BADGE_WEAPON_087",
    "category": "weapon",
    "rarity": "epic",
    "title": "Laser Doctrine",
    "description": "Unlock Laser Doctrine by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 15,
      "tag": "laser_doctrine"
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_087.png"
  },
  {
    "id": "BADGE_WEAPON_088",
    "category": "weapon",
    "rarity": "epic",
    "title": "Rocket Doctrine",
    "description": "Unlock Rocket Doctrine by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 15,
      "tag": "rocket_doctrine"
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_088.png"
  },
  {
    "id": "BADGE_WEAPON_089",
    "category": "weapon",
    "rarity": "epic",
    "title": "Singularity Doctrine",
    "description": "Unlock Singularity Doctrine by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 15,
      "tag": "singularity_doctrine"
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_089.png"
  },
  {
    "id": "BADGE_WEAPON_090",
    "category": "weapon",
    "rarity": "epic",
    "title": "Reality Eraser Certified",
    "description": "Unlock Reality Eraser Certified by reaching the required weapon milestone.",
    "condition": {
      "metric": "weaponLevel",
      "op": ">=",
      "value": 15,
      "tag": "reality_eraser_certified"
    },
    "reward": {
      "xp": 320,
      "seeds": 8,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_090.png"
  },
  {
    "id": "BADGE_DRONE_091",
    "category": "drone",
    "rarity": "legendary",
    "title": "Signal Swarm 1",
    "description": "Unlock Signal Swarm 1 by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 1
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_091.png"
  },
  {
    "id": "BADGE_DRONE_092",
    "category": "drone",
    "rarity": "legendary",
    "title": "Signal Swarm 2",
    "description": "Unlock Signal Swarm 2 by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 2
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_092.png"
  },
  {
    "id": "BADGE_DRONE_093",
    "category": "drone",
    "rarity": "legendary",
    "title": "Signal Swarm 3",
    "description": "Unlock Signal Swarm 3 by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 3
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_093.png"
  },
  {
    "id": "BADGE_DRONE_094",
    "category": "drone",
    "rarity": "legendary",
    "title": "Signal Swarm 4",
    "description": "Unlock Signal Swarm 4 by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 4
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_094.png"
  },
  {
    "id": "BADGE_DRONE_095",
    "category": "drone",
    "rarity": "legendary",
    "title": "Signal Swarm 5",
    "description": "Unlock Signal Swarm 5 by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 5
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_095.png"
  },
  {
    "id": "BADGE_DRONE_096",
    "category": "drone",
    "rarity": "legendary",
    "title": "Shield Drone Core",
    "description": "Unlock Shield Drone Core by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 5,
      "tag": "shield_drone_core"
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_096.png"
  },
  {
    "id": "BADGE_DRONE_097",
    "category": "drone",
    "rarity": "legendary",
    "title": "Attack Drone Core",
    "description": "Unlock Attack Drone Core by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 5,
      "tag": "attack_drone_core"
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_097.png"
  },
  {
    "id": "BADGE_DRONE_098",
    "category": "drone",
    "rarity": "legendary",
    "title": "Drone Wing Online",
    "description": "Unlock Drone Wing Online by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 5,
      "tag": "drone_wing_online"
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_098.png"
  },
  {
    "id": "BADGE_DRONE_099",
    "category": "drone",
    "rarity": "legendary",
    "title": "Drone Net Controller",
    "description": "Unlock Drone Net Controller by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 5,
      "tag": "drone_net_controller"
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_099.png"
  },
  {
    "id": "BADGE_DRONE_100",
    "category": "drone",
    "rarity": "legendary",
    "title": "Full Signal Swarm",
    "description": "Unlock Full Signal Swarm by reaching the required drone milestone.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 5,
      "tag": "full_signal_swarm"
    },
    "reward": {
      "xp": 800,
      "seeds": 20,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_100.png"
  },
  {
    "id": "BADGE_DROP_101",
    "category": "drop",
    "rarity": "rare",
    "title": "Green Bud Runner",
    "description": "250 Drops gesammelt.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 250,
      "tag": "green_bud_runner"
    },
    "reward": {
      "xp": 200,
      "seeds": 20,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_101.png"
  },
  {
    "id": "BADGE_DROP_102",
    "category": "drop",
    "rarity": "rare",
    "title": "Prime Bud Scout",
    "description": "750 Drops gesammelt.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 750,
      "tag": "prime_bud_scout"
    },
    "reward": {
      "xp": 200,
      "seeds": 20,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_102.png"
  },
  {
    "id": "BADGE_DROP_103",
    "category": "drop",
    "rarity": "epic",
    "title": "Golden Bud Bunker",
    "description": "1.500 Drops gesammelt.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 1500,
      "tag": "golden_bud_hunter"
    },
    "reward": {
      "xp": 350,
      "seeds": 35,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_103.png"
  },
  {
    "id": "BADGE_DROP_104",
    "category": "drop",
    "rarity": "epic",
    "title": "Crystal Bud Drifter",
    "description": "3.000 Drops gesammelt.",
    "condition": {
      "metric": "dropsCollected",
      "op": ">=",
      "value": 3000,
      "tag": "crystal_bud_drifter"
    },
    "reward": {
      "xp": 350,
      "seeds": 35,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_104.png"
  },
  {
    "id": "BADGE_ECON_105",
    "category": "economy",
    "rarity": "rare",
    "title": "Seed Cache Banker",
    "description": "100 Seeds gehalten.",
    "condition": {
      "metric": "seeds",
      "op": ">=",
      "value": 100,
      "tag": "seed_cache_banker"
    },
    "reward": {
      "xp": 200,
      "seeds": 20,
      "terps": 1
    },
    "iconPath": "../assets/img/badges/badge_105.png"
  },
  {
    "id": "BADGE_ECON_106",
    "category": "economy",
    "rarity": "epic",
    "title": "Terp Shard Keeper",
    "description": "25 Terps gehalten.",
    "condition": {
      "metric": "terps",
      "op": ">=",
      "value": 25,
      "tag": "terp_shard_keeper"
    },
    "reward": {
      "xp": 350,
      "seeds": 35,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_106.png"
  },
  {
    "id": "BADGE_DRONE_107",
    "category": "drone",
    "rarity": "epic",
    "title": "Magnet Drone Pilot",
    "description": "Sechs Drones gleichzeitig aktiv.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 6,
      "tag": "magnet_drone_pilot"
    },
    "reward": {
      "xp": 350,
      "seeds": 35,
      "terps": 2
    },
    "iconPath": "../assets/img/badges/badge_107.png"
  },
  {
    "id": "BADGE_DRONE_108",
    "category": "drone",
    "rarity": "legendary",
    "title": "Anti-Pest Drone Pilot",
    "description": "Sieben Drones gleichzeitig aktiv.",
    "condition": {
      "metric": "droneCount",
      "op": ">=",
      "value": 7,
      "tag": "anti_pest_drone_pilot"
    },
    "reward": {
      "xp": 600,
      "seeds": 60,
      "terps": 5
    },
    "iconPath": "../assets/img/badges/badge_108.png"
  }
];

  global.BCBSDCBadgeRegistry = Object.freeze({
    BADGES: Object.freeze(BADGES.slice()),
    RARITY_ORDER: Object.freeze(Object.assign({}, RARITY_ORDER))
  });
})(window);
