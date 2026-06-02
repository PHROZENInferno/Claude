/**
 * data/device-data.js
 * -----------------------------------------------------------------------------
 * Gameplay-/Device-Balancingdaten, die vor CONFIG geladen werden.
 *
 * Zweck:
 * - config-gameplay.js bleibt ein schlanker Assembler.
 * - Systeme bekommen optional eine datenorientierte API fuer Device-, Spawn- und
 *   Run-Tuning, ohne in Config-Literalen suchen zu muessen.
 * - Alle Funktionen lesen defensiv und liefern stabile Fallbacks fuer Smoke-Tests.
 */
(function attachDeviceData(global) {
  "use strict";

  /** Gewichtung und Zielrahmen des Core-Gameplays. */
  const GAMEPLAY_PILLARS = {
  coreFunWeights: {
    collecting: 30,
    dodging: 20,
    comboControl: 20,
    chaosControl: 15,
    shooting: 10,
    progression: 5
  },
  coreFormula: "Sammle gierig, bleib sauber, kontrolliere Chaos, halte die Combo, ueberlebe den BudStorm.",
  runTargets: {
    arcadeMinutesMin: 5,
    arcadeMinutesMax: 15,
    missionSecondsMin: 180,
    missionSecondsMax: 600
  },
  chainRules: {
    cleanChain: {
      requiredGoodBuds: 10,
      scoreBonusPct: 10,
      comboWindowSec: 3
    },
    pureHarvest: {
      requiredGoodBuds: 25,
      scoreBonusPct: 25
    },
    perfectTrim: {
      requiredGoodBuds: 50,
      reward: "badge_plus_seeds"
    },
    infernoChain: {
      requiredChain: 100,
      reward: "terp_chance"
    }
  },
  scoreTable: {
    buds: {
      green: 10,
      prime: 25,
      golden: 75,
      crystal: 150,
      dry: 2,
      mold: -25,
      infected: -50,
      black: -150
    },
    enemies: {
      fungusGnat: 5,
      thrips: 10,
      spiderMite: 20
    }
  }
};

  /** Unlock-/Difficulty-Multiplikatoren fuer Desktop und Mobile. */
  const DEVICE_PROGRESSION = {
  desktop: {
    weaponUnlockLevel: 3,
    weaponUnlockElapsed: 25,
    droneUnlockLevel: 5,
    droneUnlockElapsed: 45,
    enemyGraceMul: 0.75,
    enemyCooldownMul: 0.62,
    enemyMaxAdd: 16,
    enemyGroupBonus: 1,
    enemyDifficultyMul: 1.16
  },
  mobile: {
    weaponUnlockLevel: 4,
    weaponUnlockElapsed: 35,
    droneUnlockLevel: 6,
    droneUnlockElapsed: 60,
    enemyGraceMul: 1.12,
    enemyCooldownMul: 1.05,
    enemyMaxAdd: 0,
    enemyGroupBonus: 0,
    enemyDifficultyMul: 0.92
  }
};

  /** Asset- und Visual-Gruppen unter CONFIG.gameplay. */
  const GAMEPLAY_VISUALS = {
  playerPod: {
    visualOffsetY: -5
  },
  podSprites: {
    pod0: "assets/img/pod/pod0.png",
    pod1: "assets/img/pod/pod1.png",
    pod2: "assets/img/pod/pod2.png",
    pod3: "assets/img/pod/pod3.png",
    pod4: "assets/img/pod/pod4.png",
    pod5: "assets/img/pod/pod5.png",
    pod6: "assets/img/pod/pod6.png",
    pod7: "assets/img/pod/pod7.png",
    pod8: "assets/img/pod/pod8.png",
    pod9: "assets/img/pod/pod9.png",
    pod10: "assets/img/pod/pod10.png",
    pod11: "assets/img/pod/pod11.png",
    pod12: "assets/img/pod/pod12.png",
    pod13: "assets/img/pod/pod13.png",
    pod14: "assets/img/pod/pod14.png",
    pod15: "assets/img/pod/pod15.png"
  },
  projectileSprites: {
    flame1: "assets/img/projectile/flame1.png",
    flame2: "assets/img/projectile/flame2.png",
    flame3: "assets/img/projectile/flame3.png",
    flame4: "assets/img/projectile/flame4.png",
    flame5: "assets/img/projectile/flame5.png",
    flame6: "assets/img/projectile/flame6.png",
    flame7: "assets/img/projectile/flame7.png",
    flame8: "assets/img/projectile/flame8.png",
    flame9: "assets/img/projectile/flame9.png",
    flame10: "assets/img/projectile/flame10.png",
    flame11: "assets/img/projectile/flame11.png",
    flame12: "assets/img/projectile/flame12.png",
    flame13: "assets/img/projectile/flame13.png",
    flame14: "assets/img/projectile/flame14.png",
    flame15: "assets/img/projectile/flame15.png",
    flame16: "assets/img/projectile/flame16.png",
    bens1: "assets/img/projectile/bens1.png",
    bens2: "assets/img/projectile/bens2.png",
    bens3: "assets/img/projectile/bens3.png",
    bens4: "assets/img/projectile/bens4.png",
    bens5: "assets/img/projectile/bens5.png",
    bens6: "assets/img/projectile/bens6.png",
    bens7: "assets/img/projectile/bens7.png",
    bens8: "assets/img/projectile/bens8.png",
    bens9: "assets/img/projectile/bens9.png",
    bens10: "assets/img/projectile/bens10.png",
    bens11: "assets/img/projectile/bens11.png",
    bens12: "assets/img/projectile/bens12.png",
    bens13: "assets/img/projectile/bens13.png",
    bens14: "assets/img/projectile/bens14.png",
    bens15: "assets/img/projectile/bens15.png",
    bens16: "assets/img/projectile/bens16.png"
  },
  droneSprites: {
    atkIdle: "assets/img/drone/atkdroneidle.png",
    atkAttack: "assets/img/drone/atkdroneatk.png",
    defIdle: "assets/img/drone/defdroneidle.png",
    defAttack: "assets/img/drone/defdroneatk.png",
    magnetIdle: "assets/img/drone/magdroneidle.png",
    magnetAttack: "assets/img/drone/magdroneatk.png",
    antiPestIdle: "assets/img/drone/apedroneidle.png",
    antiPestAttack: "assets/img/drone/apedroneatk.png",
    atkExplosion: [
      "assets/img/drone/atkdroneex1.png",
      "assets/img/drone/atkdroneex2.png",
      "assets/img/drone/atkdroneex3.png",
      "assets/img/drone/atkdroneex4.png",
      "assets/img/drone/atkdroneex5.png",
      "assets/img/drone/atkdroneex6.png"
    ],
    defExplosion: [
      "assets/img/drone/defdroneex1.png",
      "assets/img/drone/defdroneex2.png",
      "assets/img/drone/defdroneex3.png",
      "assets/img/drone/defdroneex4.png",
      "assets/img/drone/defdroneex5.png",
      "assets/img/drone/defdroneex6.png"
    ],
    magExplosion: [
      "assets/img/drone/magdroneatk.png",
      "assets/img/drone/magdroneex1.png",
      "assets/img/drone/magdroneex2.png"
    ],
    apeExplosion: [
      "assets/img/drone/apedroneidle.png",
      "assets/img/drone/apedroneex1.png",
      "assets/img/drone/apedroneex2.png"
    ]
  },
  enemySprites: {
    // 1.9.8-r4: canonical enemy frame series. Each frame key prefers the
    // E##_## export and falls back to the legacy single-image asset where available.
    enemyCrystalCarapace1: ["assets/img/enemy/E1_1.png", "assets/img/enemy/e1_1.png"],
    enemyCrystalCarapace2: ["assets/img/enemy/E1_2.png", "assets/img/enemy/e1_2.png", "assets/img/enemy/e1_1.png"],
    enemyCrystalCarapace3: ["assets/img/enemy/E1_3.png", "assets/img/enemy/e1_3.png", "assets/img/enemy/e1_1.png"],
    enemyNeonSapAphid1: ["assets/img/enemy/E2_1.png", "assets/img/enemy/e2_1.png"],
    enemyNeonSapAphid2: ["assets/img/enemy/E2_2.png", "assets/img/enemy/e2_2.png", "assets/img/enemy/e2_1.png"],
    enemyNeonSapAphid3: ["assets/img/enemy/E2_3.png", "assets/img/enemy/e2_3.png", "assets/img/enemy/e2_1.png"],
    enemySporeCupLarva1: ["assets/img/enemy/E3_1.png", "assets/img/enemy/e3_1.png"],
    enemySporeCupLarva2: ["assets/img/enemy/E3_2.png", "assets/img/enemy/e3_2.png", "assets/img/enemy/e3_1.png"],
    enemySporeCupLarva3: ["assets/img/enemy/E3_3.png", "assets/img/enemy/e3_3.png", "assets/img/enemy/e3_1.png"],
    enemyVioletRazorThrip1: ["assets/img/enemy/E4_1.png", "assets/img/enemy/e4_1.png"],
    enemyVioletRazorThrip2: ["assets/img/enemy/E4_2.png", "assets/img/enemy/e4_2.png", "assets/img/enemy/e4_1.png"],
    enemyVioletRazorThrip3: ["assets/img/enemy/E4_3.png", "assets/img/enemy/e4_3.png", "assets/img/enemy/e4_1.png"],
    enemyPsiFurMite1: ["assets/img/enemy/E5_1.png", "assets/img/enemy/e5_1.png"],
    enemyPsiFurMite2: ["assets/img/enemy/E5_2.png", "assets/img/enemy/e5_2.png", "assets/img/enemy/e5_1.png"],
    enemyPsiFurMite3: ["assets/img/enemy/E5_3.png", "assets/img/enemy/e5_3.png", "assets/img/enemy/e5_1.png"],
    enemyIronHuskGrub1: ["assets/img/enemy/E6_1.png", "assets/img/enemy/e6_1.png"],
    enemyIronHuskGrub2: ["assets/img/enemy/E6_2.png", "assets/img/enemy/e6_2.png", "assets/img/enemy/e6_1.png"],
    enemyIronHuskGrub3: ["assets/img/enemy/E6_3.png", "assets/img/enemy/e6_3.png", "assets/img/enemy/e6_1.png"],
    enemyCorewingDronebug1: ["assets/img/enemy/E7_1.png", "assets/img/enemy/e7_1.png"],
    enemyCorewingDronebug2: ["assets/img/enemy/E7_2.png", "assets/img/enemy/e7_2.png", "assets/img/enemy/e7_1.png"],
    enemyCorewingDronebug3: ["assets/img/enemy/E7_3.png", "assets/img/enemy/e7_3.png", "assets/img/enemy/e7_1.png"],
    enemyThornEggCrawler1: ["assets/img/enemy/E8_1.png", "assets/img/enemy/e8_1.png"],
    enemyThornEggCrawler2: ["assets/img/enemy/E8_2.png", "assets/img/enemy/e8_2.png", "assets/img/enemy/e8_1.png"],
    enemyThornEggCrawler3: ["assets/img/enemy/E8_3.png", "assets/img/enemy/e8_3.png", "assets/img/enemy/e8_1.png"],
    enemyAquaPulseMaggot1: ["assets/img/enemy/E9_1.png", "assets/img/enemy/e9_1.png"],
    enemyAquaPulseMaggot2: ["assets/img/enemy/E9_2.png", "assets/img/enemy/e9_2.png", "assets/img/enemy/e9_1.png"],
    enemyAquaPulseMaggot3: ["assets/img/enemy/E9_3.png", "assets/img/enemy/e9_3.png", "assets/img/enemy/e9_1.png"],
    enemyHollowShellParasite1: ["assets/img/enemy/E10_1.png", "assets/img/enemy/e10_1.png"],
    enemyHollowShellParasite2: ["assets/img/enemy/E10_2.png", "assets/img/enemy/e10_2.png", "assets/img/enemy/e10_1.png"],
    enemyHollowShellParasite3: ["assets/img/enemy/E10_3.png", "assets/img/enemy/e10_3.png", "assets/img/enemy/e10_1.png"],
    enemyVoidNeedleMite1: ["assets/img/enemy/E11_1.png", "assets/img/enemy/e11_1.png"],
    enemyVoidNeedleMite2: ["assets/img/enemy/E11_2.png", "assets/img/enemy/e11_2.png", "assets/img/enemy/e11_1.png"],
    enemyVoidNeedleMite3: ["assets/img/enemy/E11_3.png", "assets/img/enemy/e11_3.png", "assets/img/enemy/e11_1.png"],
    enemyInfernoMicrodrone1: ["assets/img/enemy/E12_1.png", "assets/img/enemy/e12_1.png"],
    enemyInfernoMicrodrone2: ["assets/img/enemy/E12_2.png", "assets/img/enemy/e12_2.png", "assets/img/enemy/e12_1.png"],
    enemyInfernoMicrodrone3: ["assets/img/enemy/E12_3.png", "assets/img/enemy/e12_3.png", "assets/img/enemy/e12_1.png"],

    enemyHornetRaider1: ["assets/img/enemy/E44_1.png", "assets/img/enemy/enemy9.png"],
    enemyHornetRaider2: ["assets/img/enemy/E44_2.png", "assets/img/enemy/E44_1.png", "assets/img/enemy/enemy9.png"],
    enemyHornetRaider3: ["assets/img/enemy/E44_3.png", "assets/img/enemy/E44_1.png", "assets/img/enemy/enemy9.png"],
    enemyWhitefly1: ["assets/img/enemy/E46_1.png", "assets/img/enemy/fly-enemy.png"],
    enemyWhitefly2: ["assets/img/enemy/E46_2.png", "assets/img/enemy/E46_1.png", "assets/img/enemy/fly-enemy.png"],
    enemyWhitefly3: ["assets/img/enemy/E46_3.png", "assets/img/enemy/E46_1.png", "assets/img/enemy/fly-enemy.png"],
    enemySpiderMite1: ["assets/img/enemy/E47_1.png", "assets/img/enemy/spider-enemy.png"],
    enemySpiderMite2: ["assets/img/enemy/E47_2.png", "assets/img/enemy/E47_1.png", "assets/img/enemy/spider-enemy.png"],
    enemySpiderMite3: ["assets/img/enemy/E47_3.png", "assets/img/enemy/E47_1.png", "assets/img/enemy/spider-enemy.png"],
    enemyThrips1: ["assets/img/enemy/E48_1.png", "assets/img/enemy/thrips-enemy.png"],
    enemyThrips2: ["assets/img/enemy/E48_2.png", "assets/img/enemy/E48_1.png", "assets/img/enemy/thrips-enemy.png"],
    enemyThrips3: ["assets/img/enemy/E48_3.png", "assets/img/enemy/E48_1.png", "assets/img/enemy/thrips-enemy.png"],
    enemyCaterpillar1: ["assets/img/enemy/E49_1.png", "assets/img/enemy/worm-enemy.png"],
    enemyCaterpillar2: ["assets/img/enemy/E49_2.png", "assets/img/enemy/E49_1.png", "assets/img/enemy/worm-enemy.png"],
    enemyCaterpillar3: ["assets/img/enemy/E49_3.png", "assets/img/enemy/E49_1.png", "assets/img/enemy/worm-enemy.png"],
    enemyFungusGnat1: ["assets/img/enemy/E50_1.png", "assets/img/enemy/grief-enemy.png"],
    enemyFungusGnat2: ["assets/img/enemy/E50_2.png", "assets/img/enemy/E50_1.png", "assets/img/enemy/grief-enemy.png"],
    enemyFungusGnat3: ["assets/img/enemy/E50_3.png", "assets/img/enemy/E50_1.png", "assets/img/enemy/grief-enemy.png"],
    enemyLeafMinerFly1: ["assets/img/enemy/E51_1.png", "assets/img/enemy/fly-enemy.png"],
    enemyLeafMinerFly2: ["assets/img/enemy/E51_2.png", "assets/img/enemy/E51_1.png", "assets/img/enemy/fly-enemy.png"],
    enemyLeafMinerFly3: ["assets/img/enemy/E51_3.png", "assets/img/enemy/E51_1.png", "assets/img/enemy/fly-enemy.png"],
    enemyWhiteflySwarm1: ["assets/img/enemy/E54_1.png", "assets/img/enemy/whiteflyswarm-enemy.png"],
    enemyWhiteflySwarm2: ["assets/img/enemy/E54_2.png", "assets/img/enemy/E54_1.png", "assets/img/enemy/whiteflyswarm-enemy.png"],
    enemyWhiteflySwarm3: ["assets/img/enemy/E54_3.png", "assets/img/enemy/E54_1.png", "assets/img/enemy/whiteflyswarm-enemy.png"],
    enemyMealybug1: ["assets/img/enemy/E65_1.png", "assets/img/enemy/grief-enemy.png"],
    enemyMealybug2: ["assets/img/enemy/E65_2.png", "assets/img/enemy/E65_1.png", "assets/img/enemy/grief-enemy.png"],
    enemyMealybug3: ["assets/img/enemy/E65_3.png", "assets/img/enemy/E65_1.png", "assets/img/enemy/grief-enemy.png"],
    enemyScaleInsect1: ["assets/img/enemy/E66_1.png", "assets/img/enemy/spider-enemy.png"],
    enemyScaleInsect2: ["assets/img/enemy/E66_2.png", "assets/img/enemy/E66_1.png", "assets/img/enemy/spider-enemy.png"],
    enemyScaleInsect3: ["assets/img/enemy/E66_3.png", "assets/img/enemy/E66_1.png", "assets/img/enemy/spider-enemy.png"],
    enemyAphidSwarm1: ["assets/img/enemy/E67_1.png", "assets/img/enemy/enemy8.png", "assets/img/enemy/aphidblob-enemy.png"],
    enemyAphidSwarm2: ["assets/img/enemy/E67_2.png", "assets/img/enemy/E67_1.png", "assets/img/enemy/enemy8.png", "assets/img/enemy/aphidblob-enemy.png"],
    enemyAphidSwarm3: ["assets/img/enemy/E67_3.png", "assets/img/enemy/E67_1.png", "assets/img/enemy/enemy8.png", "assets/img/enemy/aphidblob-enemy.png"],

    // Legacy keys retained so older saves/tools still resolve to the new frame-1 assets.
    spinnenmilbe: ["assets/img/enemy/E47_1.png", "assets/img/enemy/spider-enemy.png"],
    trauermuecke: ["assets/img/enemy/E50_1.png", "assets/img/enemy/grief-enemy.png"],
    raupe: ["assets/img/enemy/E49_1.png", "assets/img/enemy/worm-enemy.png"],
    weisseFliege: ["assets/img/enemy/E46_1.png", "assets/img/enemy/fly-enemy.png"],
    weisseFliegeSchwarm: ["assets/img/enemy/E54_1.png", "assets/img/enemy/whiteflyswarm-enemy.png"],
    thripse: ["assets/img/enemy/E48_1.png", "assets/img/enemy/thrips-enemy.png"],
    enemyNew1: ["assets/img/enemy/E1_1.png", "assets/img/enemy/e1_1.png", "assets/img/enemy/enemy1.png"],
    enemyNew2: ["assets/img/enemy/E2_1.png", "assets/img/enemy/e2_1.png", "assets/img/enemy/enemy2.png"],
    enemyNew3: ["assets/img/enemy/E3_1.png", "assets/img/enemy/e3_1.png", "assets/img/enemy/enemy3.png"],
    enemyNew4: ["assets/img/enemy/E4_1.png", "assets/img/enemy/e4_1.png", "assets/img/enemy/enemy4.png"],
    enemyNew5: ["assets/img/enemy/E5_1.png", "assets/img/enemy/e5_1.png", "assets/img/enemy/enemy5.png"],
    enemyNew6: ["assets/img/enemy/E6_1.png", "assets/img/enemy/e6_1.png", "assets/img/enemy/enemy6.png"],
    enemyNew7: ["assets/img/enemy/E7_1.png", "assets/img/enemy/e7_1.png", "assets/img/enemy/enemy7.png"],
    enemyNew8: ["assets/img/enemy/E67_1.png", "assets/img/enemy/enemy8.png", "assets/img/enemy/aphidblob-enemy.png"],
    enemyNew9: ["assets/img/enemy/E44_1.png", "assets/img/enemy/enemy9.png"],
    bugbuddyidle1: "assets/img/endboss/bugbuddyidle1.png",
    bugbuddyidle2: "assets/img/endboss/bugbuddyidle2.png",
    bugbuddyidle3: "assets/img/endboss/bugbuddyidle3.png",
    bugbuddy_atk1: "assets/img/endboss/bugbuddy_atk1.png",
    bugbuddy_atk2: "assets/img/endboss/bugbuddy_atk2.png",
    bugbuddy_atk3: "assets/img/endboss/bugbuddy_atk3.png",
    bugbuddy_atk12: "assets/img/endboss/bugbuddy_atk12.png",
    bugbuddy_atk123: "assets/img/endboss/bugbuddy_atk123.png",
    bugbuddy_dmg: "assets/img/endboss/bugbuddy_dmg.png",
    bugbuddy_dmg2: "assets/img/endboss/bugbuddy_dmg2.png",
    bugbuddy_dmg3: "assets/img/endboss/bugbuddy_dmg3.png",
    bugbuddy_idle: "assets/img/endboss/bugbuddy_idle.png",
    mechaidle1: "assets/img/endboss/mechaidle1.png",
    mechaidle2: "assets/img/endboss/mechaidle2.png",
    mechaidle3: "assets/img/endboss/mechaidle3.png",
    mechaidle4: "assets/img/endboss/mechaidle4.png",
    mechashot1: "assets/img/endboss/mechashot1.png",
    mechashot2: "assets/img/endboss/mechashot2.png",
    mechashot3: "assets/img/endboss/mechashot3.png",
    mechashot4: "assets/img/endboss/mechashot4.png",
    mechadmg1: "assets/img/endboss/mechadmg1.png",
    mechadmg2: "assets/img/endboss/mechadmg2.png",
    mechadmg3: "assets/img/endboss/mechadmg3.png",
    mechadmg4: "assets/img/endboss/mechadmg4.png",
    mechadead1: "assets/img/endboss/mechadead1.png",
    mechadead2: "assets/img/endboss/mechadead2.png",
    mechadead3: "assets/img/endboss/mechadead3.png",
    mechadead4: "assets/img/endboss/mechadead4.png"
  },
  itemSprites: {
    bud: "assets/img/items/bud-item.png",
    primeBud: [
      "assets/img/items/primebud-item.png"
    ],
    goldenBud: [
      "assets/img/items/goldenbud-item.png"
    ],
    crystalBud: [
      "assets/img/items/crystalbud-item.png"
    ],
    giantBud: [
      "assets/img/items/bud-item.png",
      "assets/img/items/primebud-item.png",
      "assets/img/items/goldenbud-item.png"
    ],
    dryBud: "assets/img/items/drybud-item.png",
    moldBud: "assets/img/items/moldbud-item.png",
    infectedBud: [
      "assets/img/items/infectedbud-item.png"
    ],
    shield: "assets/img/items/shield-item.png",
    medikit: "assets/img/items/medkit-item.png",
    uvLaser: "assets/img/items/laser-item.png",
    pestcontrol: "assets/img/items/pestcontrol-item.png",
    systemClean: [
      "assets/img/items/epiclean-item.png"
    ],
    vacMag: "assets/img/items/vacmag-item.png",
    weapons: "assets/img/items/weapons-item.png",
    drone: "assets/img/items/drone-item.png",
    comboSpark: [
      "assets/img/items/combospark-item.png"
    ],
    seedCache: [
      "assets/img/items/seedcache-item.png"
    ],
    terpShard: [
      "assets/img/items/terpshard-item.png"
    ],
    neroTerpBooster: [
      "assets/img/items/nero-item.png",
      "assets/img/items/terpshard-item.png"
    ],
    blackBud: [
      "assets/img/items/blackbud-item.png"
    ],
    glitchDrop: [
      "assets/img/items/glitch-item.png"
    ]
  }
};

  /** Pod-Steuerung und PlayRect-Inset. */

  // 1.9.8:6: Register the full E## enemy frame taxonomy in the active
  // runtime asset map. Each animation key prefers uppercase E##_1..E##_3.
  // E1-E12 keep lowercase e##_*.png only as defensive legacy fallback.
  const ENEMY_FRAME_SERIES_1986 = [
    [1, "crystal_carapace", ["enemy1.png"], true],
    [2, "neon_sap_aphid", ["enemy2.png"], true],
    [3, "spore_cup_larva", ["enemy3.png"], true],
    [4, "violet_razor_thrip", ["enemy4.png"], true],
    [5, "psi_fur_mite", ["enemy5.png"], true],
    [6, "iron_husk_grub", ["enemy6.png"], true],
    [7, "corewing_dronebug", ["enemy7.png"], true],
    [8, "thorn_egg_crawler", ["enemy8.png", "aphidblob-enemy.png"], true],
    [9, "aqua_pulse_maggot", ["enemy9.png"], true],
    [10, "hollow_shell_parasite", ["enemy10.png"], true],
    [11, "void_needle_mite", ["enemy10.png"], true],
    [12, "inferno_microdrone", ["jammerdrone-enemy.png"], true],
    [13, "organic_root_leech", ["rootleech-enemy.png"]],
    [14, "bloom_sap_crawler", ["aphidblob-enemy.png"]],
    [15, "pollen_wasplet", ["fly-enemy.png"]],
    [16, "moss_shell_beetle", ["razorbeetle-enemy.png"]],
    [17, "nectar_leech_midge", ["grief-enemy.png"]],
    [18, "vine_hook_larva", ["worm-enemy.png"]],
    [19, "amber_spore_tick", ["moldspore-enemy.png"]],
    [20, "petal_thorn_imp", ["thrips-enemy.png"]],
    [21, "root_mold_nester", ["moldspore-enemy.png"]],
    [22, "resin_maw_grub", ["toxicslug-enemy.png"]],
    [23, "orchid_shade_mite", ["spider-enemy.png"]],
    [24, "bloom_core_parasite", ["magnetparasite-enemy.png"]],
    [25, "glasswing_flyby", ["fly-enemy.png"]],
    [26, "razorline_gnat", ["thrips-enemy.png"]],
    [27, "comet_thrip", ["thrips-enemy.png"]],
    [28, "sidewinder_mite", ["spider-enemy.png"]],
    [29, "needle_dash_wasp", ["fly-enemy.png"]],
    [30, "spiral_wing_midge", ["fly-enemy.png"]],
    [31, "phantom_line_fly", ["grief-enemy.png"]],
    [32, "ember_skimmer", ["fly-enemy.png"]],
    [33, "hookwing_raider", ["enemy9.png"]],
    [34, "pulse_needle_fly", ["fly-enemy.png"]],
    [35, "warpwing_pest", ["grief-enemy.png"]],
    [36, "rift_skater_dronebug", ["jammerdrone-enemy.png"]],
    [44, "hornet_raider", ["enemy9.png"]],
    [46, "whitefly", ["fly-enemy.png"]],
    [47, "spider_mite", ["spider-enemy.png"]],
    [48, "thrips", ["thrips-enemy.png"]],
    [49, "caterpillar", ["worm-enemy.png"]],
    [50, "fungus_gnat", ["grief-enemy.png"]],
    [51, "leaf_miner_fly", ["fly-enemy.png"]],
    [52, "root_aphid", ["aphidblob-enemy.png"]],
    [53, "bud_gnat", ["grief-enemy.png"]],
    [54, "whitefly_swarm", ["whiteflyswarm-enemy.png"]],
    [55, "jammer_drone", ["jammerdrone-enemy.png"]],
    [56, "scanner_drone", ["policedrone-enemy.png"]],
    [57, "tesla_drone", ["lasergrid-enemy.png"]],
    [58, "nano_hunter_drone", ["jammerdrone-enemy.png"]],
    [59, "shielded_cyber_drone", ["policedrone-enemy.png"]],
    [60, "rotor_guard_drone", ["jammerdrone-enemy.png"]],
    [61, "null_signal_drone", ["magnetparasite-enemy.png"]],
    [65, "mealybug", ["grief-enemy.png"]],
    [66, "scale_insect", ["spider-enemy.png"]],
    [67, "aphid_swarm", ["enemy8.png", "aphidblob-enemy.png"]]
  ];

  function enemyPascalKey1985(key) {
    return String(key || "")
      .split(/[_\s-]+/g)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("");
  }

  function enemyFrameFallbacks1985(nr, frame, legacy, lowerCase) {
    const out = [`assets/img/enemy/E${nr}_${frame}.png`];
    if (frame !== 1) out.push(`assets/img/enemy/E${nr}_1.png`);
    if (lowerCase) {
      out.push(`assets/img/enemy/e${nr}_${frame}.png`);
      if (frame !== 1) out.push(`assets/img/enemy/e${nr}_1.png`);
    }
    (legacy || []).forEach((name) => out.push(`assets/img/enemy/${name}`));
    return Array.from(new Set(out.filter(Boolean)));
  }

  GAMEPLAY_VISUALS.enemySprites ||= {};
  ENEMY_FRAME_SERIES_1986.forEach(([nr, key, legacy, lowerCase]) => {
    const prefix = `enemy${enemyPascalKey1985(key)}`;
    for (let frame = 1; frame <= 3; frame += 1) {
      GAMEPLAY_VISUALS.enemySprites[`${prefix}${frame}`] = enemyFrameFallbacks1985(nr, frame, legacy, lowerCase === true);
    }
  });

  Object.assign(GAMEPLAY_VISUALS.enemySprites, {
    // Legacy keys retained so older saves/tools still resolve to canonical frame-1 assets.
    spinnenmilbe: GAMEPLAY_VISUALS.enemySprites.enemySpiderMite1,
    trauermuecke: GAMEPLAY_VISUALS.enemySprites.enemyFungusGnat1,
    raupe: GAMEPLAY_VISUALS.enemySprites.enemyCaterpillar1,
    weisseFliege: GAMEPLAY_VISUALS.enemySprites.enemyWhitefly1,
    weisseFliegeSchwarm: GAMEPLAY_VISUALS.enemySprites.enemyWhiteflySwarm1,
    thripse: GAMEPLAY_VISUALS.enemySprites.enemyThrips1,
    enemyNew1: GAMEPLAY_VISUALS.enemySprites.enemyCrystalCarapace1,
    enemyNew2: GAMEPLAY_VISUALS.enemySprites.enemyNeonSapAphid1,
    enemyNew3: GAMEPLAY_VISUALS.enemySprites.enemySporeCupLarva1,
    enemyNew4: GAMEPLAY_VISUALS.enemySprites.enemyVioletRazorThrip1,
    enemyNew5: GAMEPLAY_VISUALS.enemySprites.enemyPsiFurMite1,
    enemyNew6: GAMEPLAY_VISUALS.enemySprites.enemyIronHuskGrub1,
    enemyNew7: GAMEPLAY_VISUALS.enemySprites.enemyCorewingDronebug1,
    enemyNew8: GAMEPLAY_VISUALS.enemySprites.enemyAphidSwarm1,
    enemyNew9: GAMEPLAY_VISUALS.enemySprites.enemyHornetRaider1
  });

  GAMEPLAY_VISUALS.enemyTaxonomy = Object.freeze({
    mutated: { range: "E1-E12", label: "Mutierte Gegner" },
    organic: { range: "E13-E24", label: "Organische Gegner" },
    horizontal_flyby: { range: "E25-E36", label: "Horizontale Flyby-Gegner" },
    standard_growbox: { range: "E46-E54, E65-E67", label: "Normale Growbox-Gegner" },
    cyber_drone: { range: "E55-E61", label: "Cyber-Drone-Gegner" }
  });

  GAMEPLAY_VISUALS.enemySpriteFacingLegend = Object.freeze({
    L: "links",
    R: "rechts",
    O: "oben",
    U: "unten"
  });

  GAMEPLAY_VISUALS.enemySpriteFacing = Object.freeze({
    1: "U", 2: "U", 3: "U", 4: "U", 5: "O", 6: "U", 7: "O", 8: "U", 9: "O", 10: "U", 11: "O", 12: "O",
    25: "L", 26: "L", 27: "LROU", 28: "R", 29: "L", 30: "L", 31: "L", 32: "L", 33: "L", 34: "L", 35: "L", 36: "L",
    37: "U", 38: "U", 39: "U", 40: "U", 41: "U", 42: "U", 43: "U", 44: "U", 45: "U",
    46: "L", 47: "U", 48: "U", 49: "U", 50: "U", 51: "L", 52: "L", 53: "L",
    54: "LROU", 55: "LROU", 56: "LRU", 57: "LRU", 58: "LROU", 59: "LRU", 60: "LROU", 61: "LU", 62: "LRU", 63: "LRU", 64: "LROU",
    65: "U", 66: "U", 67: "U"
  });

  const GAMEPLAY = {
  podControl: {
    desktopSmoothing: 0.42,
    mobileSmoothing: 0.24,
    desktopInertia: 0.09,
    mobileInertia: 0.3,
    desktopDeadzonePx: 0,
    mobileDeadzonePx: 1,
    desktopFollowImpulse: 260,
    mobileFollowImpulse: 230,
    desktopNetFollowGain: 170,
    mobileNetFollowGain: 165,
    edgeVelocityDamping: 0.25,
    edgeVxDamping: 0.2,
    edgeAngleDamping: 0.55,
    angleMax: 0.18,
    velocityToAngle: 1900,
    angleSpring: 14,
    angleDamping: 14,
    stopVelocityThreshold: 28,
    stopAngleThreshold: 0.035,
    stopAngVelBrake: 34,
    stopAngleBrake: 26,
    meshLagFollow: 8.5,
    // 1.3.93: allow the pod center to reach the visible left/right edge.
    // The sprite may overhang the play rect; collisions and spawns stay tied to
    // the normal playfield while controls feel less boxed-in.
    podEdgeHalfFactor: 0.18,
    podEdgeOverflowPx: 0,
    podEdgeOverflowRatio: 0.035,
    podEdgeVisibleHalfFactor: 0.45
  },
  playRectInset: {
    x: 0.06,
    y: 0.08
  }
};

  /** Globale Skalierungsfaktoren fuer Entity-Groessen. */
  const SCALE = {
  WORLD: 1,
  PLAYER: 1.5,
  WEAPON: 1.5,
  PROJECTILE: 1.25,
  ITEM: 1.25,
  ENEMY: 1.35,
  DRONE: 1.15,
  FX: 1
};

  /** Drop-/Enemy-Spawn-Druck und Objektlimits. */
  const SPAWNER = {
  waveMinPause: 0.35,
  waveMaxPause: 0.95,
  baseWaveSize: 3,
  maxWaveSize: 9,
  intraWaveDelay: 0.16,
  intraWaveDelayFast: 0.09,
  enemyGraceTime: 7.5,
  dangerGraceTime: 5,
  specialGraceTime: 8,
  enemyBaseCooldown: 2.8,
  enemyMinCooldown: 0.65,
  specialBaseCooldown: 5.5,
  specialMinCooldown: 2.4,
  maxDropsOnScreen: 26,
  maxEnemiesOnScreen: 22
};

  /** Wellen- und Boss-Progressionsparameter. */
  const WAVES = {
  ENABLED: true,
  BASE_DURATION: 28,
  INTENSITY_START: 1,
  INTENSITY_GROWTH: 0.16,
  REST_DURATION: 4,
  ELITE_START_WAVE: 4,
  BOSS_EVERY: 5
};

  /**
   * Liefert Device-Balancing fuer "desktop" oder "mobile".
   * Unbekannte Keys fallen bewusst auf Desktop zurueck, weil das die strengere
   * Spawn-/Enemy-Konfiguration ist.
   */
  function progressionFor(device) {
    const key = String(device || "desktop").toLowerCase();
    return DEVICE_PROGRESSION[key] || DEVICE_PROGRESSION.desktop;
  }

  /** Fasst die wichtigsten Runtime-Grenzen fuer Debug/Doku zusammen. */
  function summary() {
    return Object.freeze({
      devices: Object.keys(DEVICE_PROGRESSION),
      maxDropsOnScreen: SPAWNER.maxDropsOnScreen,
      maxEnemiesOnScreen: SPAWNER.maxEnemiesOnScreen,
      waveBossEvery: WAVES.BOSS_EVERY,
      scaleKeys: Object.keys(SCALE)
    });
  }

  global.BCBSDCDeviceData = Object.freeze({
    GAMEPLAY_PILLARS,
    DEVICE_PROGRESSION,
    GAMEPLAY_VISUALS,
    GAMEPLAY,
    SCALE,
    SPAWNER,
    WAVES,
    progressionFor,
    summary
  });
})(window);
