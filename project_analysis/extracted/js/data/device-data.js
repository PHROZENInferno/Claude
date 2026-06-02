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
    pod0: "assets/img/pod/pod_skin-00.png",
    pod1: "assets/img/pod/pod_skin-01.png",
    pod2: "assets/img/pod/pod_skin-02.png",
    pod3: "assets/img/pod/pod_skin-03.png",
    pod4: "assets/img/pod/pod_skin-04.png",
    pod5: "assets/img/pod/pod_skin-05.png",
    pod6: "assets/img/pod/pod_skin-06.png",
    pod7: "assets/img/pod/pod_skin-07.png",
    pod8: "assets/img/pod/pod_skin-08.png",
    pod9: "assets/img/pod/pod_skin-09.png",
    pod10: "assets/img/pod/pod_skin-10.png",
    pod11: "assets/img/pod/pod_skin-11.png",
    pod12: "assets/img/pod/pod_skin-12.png",
    pod13: "assets/img/pod/pod_skin-13.png",
    pod14: "assets/img/pod/pod_skin-14.png",
    pod15: "assets/img/pod/pod_skin-15.png"
  },
  projectileSprites: {
    flame1: "assets/img/projectile/projectile_flame_01.png",
    flame2: "assets/img/projectile/projectile_flame_02.png",
    flame3: "assets/img/projectile/projectile_flame_03.png",
    flame4: "assets/img/projectile/projectile_flame_04.png",
    flame5: "assets/img/projectile/projectile_flame_05.png",
    flame6: "assets/img/projectile/projectile_flame_06.png",
    flame7: "assets/img/projectile/projectile_flame_07.png",
    flame8: "assets/img/projectile/projectile_flame_08.png",
    flame9: "assets/img/projectile/projectile_flame_09.png",
    flame10: "assets/img/projectile/projectile_flame_10.png",
    flame11: "assets/img/projectile/projectile_flame_11.png",
    flame12: "assets/img/projectile/projectile_flame_12.png",
    flame13: "assets/img/projectile/projectile_flame_13.png",
    flame14: "assets/img/projectile/projectile_flame_14.png",
    flame15: "assets/img/projectile/projectile_flame_15.png",
    flame16: "assets/img/projectile/projectile_flame_16.png",
    bens1: "assets/img/projectile/projectile_bens_01.png",
    bens2: "assets/img/projectile/projectile_bens_02.png",
    bens3: "assets/img/projectile/projectile_bens_03.png",
    bens4: "assets/img/projectile/projectile_bens_04.png",
    bens5: "assets/img/projectile/projectile_bens_05.png",
    bens6: "assets/img/projectile/projectile_bens_06.png",
    bens7: "assets/img/projectile/projectile_bens_07.png",
    bens8: "assets/img/projectile/projectile_bens_08.png",
    bens9: "assets/img/projectile/projectile_bens_09.png",
    bens10: "assets/img/projectile/projectile_bens_10.png",
    bens11: "assets/img/projectile/projectile_bens_11.png",
    bens12: "assets/img/projectile/projectile_bens_12.png",
    bens13: "assets/img/projectile/projectile_bens_13.png",
    bens14: "assets/img/projectile/projectile_bens_14.png",
    bens15: "assets/img/projectile/projectile_bens_15.png",
    bens16: "assets/img/projectile/projectile_bens_16.png"
  },
  droneSprites: {
    atkIdle: "assets/img/drone/drone_atk-idle.png",
    atkAttack: "assets/img/drone/drone_atk-atk.png",
    defIdle: "assets/img/drone/drone_def-idle.png",
    defAttack: "assets/img/drone/drone_def-atk.png",
    magnetIdle: "assets/img/drone/drone_magnet-idle.png",
    magnetAttack: "assets/img/drone/drone_magnet-atk.png",
    antiPestIdle: "assets/img/drone/drone_anti-pest-idle.png",
    antiPestAttack: "assets/img/drone/drone_anti-pest-atk.png",
    atkExplosion: [
      "assets/img/drone/drone_atk-ex_01.png",
      "assets/img/drone/drone_atk-ex_02.png",
      "assets/img/drone/drone_atk-ex_03.png",
      "assets/img/drone/drone_atk-ex_04.png",
      "assets/img/drone/drone_atk-ex_05.png",
      "assets/img/drone/drone_atk-ex_06.png"
    ],
    defExplosion: [
      "assets/img/drone/drone_def-ex_01.png",
      "assets/img/drone/drone_def-ex_02.png",
      "assets/img/drone/drone_def-ex_03.png",
      "assets/img/drone/drone_def-ex_04.png",
      "assets/img/drone/drone_def-ex_05.png",
      "assets/img/drone/drone_def-ex_06.png"
    ],
    magExplosion: [
      "assets/img/drone/drone_magnet-atk.png",
      "assets/img/drone/drone_magnet-ex_01.png",
      "assets/img/drone/drone_magnet-ex_02.png"
    ],
    apeExplosion: [
      "assets/img/drone/drone_anti-pest-idle.png",
      "assets/img/drone/drone_anti-pest-ex_01.png",
      "assets/img/drone/drone_anti-pest-ex_02.png"
    ]
  },
  enemySprites: {
    // 1.9.8-r4: canonical enemy frame series. Each frame key prefers the
    // E##_## export and falls back to the legacy single-image asset where available.
    enemyCrystalCarapace1: ["assets/img/enemy/enemy_E01-frame_01.png", "assets/img/enemy/enemy_E01-frame_01.png"],
    enemyCrystalCarapace2: ["assets/img/enemy/enemy_E01-frame_02.png", "assets/img/enemy/enemy_E01-frame_02.png", "assets/img/enemy/enemy_E01-frame_01.png"],
    enemyCrystalCarapace3: ["assets/img/enemy/enemy_E01-frame_03.png", "assets/img/enemy/enemy_E01-frame_03.png", "assets/img/enemy/enemy_E01-frame_01.png"],
    enemyNeonSapAphid1: ["assets/img/enemy/enemy_E02-frame_01.png", "assets/img/enemy/enemy_E02-frame_01.png"],
    enemyNeonSapAphid2: ["assets/img/enemy/enemy_E02-frame_02.png", "assets/img/enemy/enemy_E02-frame_02.png", "assets/img/enemy/enemy_E02-frame_01.png"],
    enemyNeonSapAphid3: ["assets/img/enemy/enemy_E02-frame_03.png", "assets/img/enemy/enemy_E02-frame_03.png", "assets/img/enemy/enemy_E02-frame_01.png"],
    enemySporeCupLarva1: ["assets/img/enemy/enemy_E03-frame_01.png", "assets/img/enemy/enemy_E03-frame_01.png"],
    enemySporeCupLarva2: ["assets/img/enemy/enemy_E03-frame_02.png", "assets/img/enemy/enemy_E03-frame_02.png", "assets/img/enemy/enemy_E03-frame_01.png"],
    enemySporeCupLarva3: ["assets/img/enemy/enemy_E03-frame_03.png", "assets/img/enemy/enemy_E03-frame_03.png", "assets/img/enemy/enemy_E03-frame_01.png"],
    enemyVioletRazorThrip1: ["assets/img/enemy/enemy_E04-frame_01.png", "assets/img/enemy/enemy_E04-frame_01.png"],
    enemyVioletRazorThrip2: ["assets/img/enemy/enemy_E04-frame_02.png", "assets/img/enemy/enemy_E04-frame_02.png", "assets/img/enemy/enemy_E04-frame_01.png"],
    enemyVioletRazorThrip3: ["assets/img/enemy/enemy_E04-frame_03.png", "assets/img/enemy/enemy_E04-frame_03.png", "assets/img/enemy/enemy_E04-frame_01.png"],
    enemyPsiFurMite1: ["assets/img/enemy/enemy_E05-frame_01.png", "assets/img/enemy/enemy_E05-frame_01.png"],
    enemyPsiFurMite2: ["assets/img/enemy/enemy_E05-frame_02.png", "assets/img/enemy/enemy_E05-frame_02.png", "assets/img/enemy/enemy_E05-frame_01.png"],
    enemyPsiFurMite3: ["assets/img/enemy/enemy_E05-frame_03.png", "assets/img/enemy/enemy_E05-frame_03.png", "assets/img/enemy/enemy_E05-frame_01.png"],
    enemyIronHuskGrub1: ["assets/img/enemy/enemy_E06-frame_01.png", "assets/img/enemy/enemy_E06-frame_01.png"],
    enemyIronHuskGrub2: ["assets/img/enemy/enemy_E06-frame_02.png", "assets/img/enemy/enemy_E06-frame_02.png", "assets/img/enemy/enemy_E06-frame_01.png"],
    enemyIronHuskGrub3: ["assets/img/enemy/enemy_E06-frame_03.png", "assets/img/enemy/enemy_E06-frame_03.png", "assets/img/enemy/enemy_E06-frame_01.png"],
    enemyCorewingDronebug1: ["assets/img/enemy/enemy_E07-frame_01.png", "assets/img/enemy/enemy_E07-frame_01.png"],
    enemyCorewingDronebug2: ["assets/img/enemy/enemy_E07-frame_02.png", "assets/img/enemy/enemy_E07-frame_02.png", "assets/img/enemy/enemy_E07-frame_01.png"],
    enemyCorewingDronebug3: ["assets/img/enemy/enemy_E07-frame_03.png", "assets/img/enemy/enemy_E07-frame_03.png", "assets/img/enemy/enemy_E07-frame_01.png"],
    enemyThornEggCrawler1: ["assets/img/enemy/enemy_E08-frame_01.png", "assets/img/enemy/enemy_E08-frame_01.png"],
    enemyThornEggCrawler2: ["assets/img/enemy/enemy_E08-frame_02.png", "assets/img/enemy/enemy_E08-frame_02.png", "assets/img/enemy/enemy_E08-frame_01.png"],
    enemyThornEggCrawler3: ["assets/img/enemy/enemy_E08-frame_03.png", "assets/img/enemy/enemy_E08-frame_03.png", "assets/img/enemy/enemy_E08-frame_01.png"],
    enemyAquaPulseMaggot1: ["assets/img/enemy/enemy_E09-frame_01.png", "assets/img/enemy/enemy_E09-frame_01.png"],
    enemyAquaPulseMaggot2: ["assets/img/enemy/enemy_E09-frame_02.png", "assets/img/enemy/enemy_E09-frame_02.png", "assets/img/enemy/enemy_E09-frame_01.png"],
    enemyAquaPulseMaggot3: ["assets/img/enemy/enemy_E09-frame_03.png", "assets/img/enemy/enemy_E09-frame_03.png", "assets/img/enemy/enemy_E09-frame_01.png"],
    enemyHollowShellParasite1: ["assets/img/enemy/enemy_E10-frame_01.png", "assets/img/enemy/enemy_E10-frame_01.png"],
    enemyHollowShellParasite2: ["assets/img/enemy/enemy_E10-frame_02.png", "assets/img/enemy/enemy_E10-frame_02.png", "assets/img/enemy/enemy_E10-frame_01.png"],
    enemyHollowShellParasite3: ["assets/img/enemy/enemy_E10-frame_03.png", "assets/img/enemy/enemy_E10-frame_03.png", "assets/img/enemy/enemy_E10-frame_01.png"],
    enemyVoidNeedleMite1: ["assets/img/enemy/enemy_E11-frame_01.png", "assets/img/enemy/enemy_E11-frame_01.png"],
    enemyVoidNeedleMite2: ["assets/img/enemy/enemy_E11-frame_02.png", "assets/img/enemy/enemy_E11-frame_02.png", "assets/img/enemy/enemy_E11-frame_01.png"],
    enemyVoidNeedleMite3: ["assets/img/enemy/enemy_E11-frame_03.png", "assets/img/enemy/enemy_E11-frame_03.png", "assets/img/enemy/enemy_E11-frame_01.png"],
    enemyInfernoMicrodrone1: ["assets/img/enemy/enemy_E12-frame_01.png", "assets/img/enemy/enemy_E12-frame_01.png"],
    enemyInfernoMicrodrone2: ["assets/img/enemy/enemy_E12-frame_02.png", "assets/img/enemy/enemy_E12-frame_02.png", "assets/img/enemy/enemy_E12-frame_01.png"],
    enemyInfernoMicrodrone3: ["assets/img/enemy/enemy_E12-frame_03.png", "assets/img/enemy/enemy_E12-frame_03.png", "assets/img/enemy/enemy_E12-frame_01.png"],

    enemyHornetRaider1: ["assets/img/enemy/enemy_E44-frame_01.png", "assets/img/enemy/enemy_legacy_09.png"],
    enemyHornetRaider2: ["assets/img/enemy/enemy_E44-frame_02.png", "assets/img/enemy/enemy_E44-frame_01.png", "assets/img/enemy/enemy_legacy_09.png"],
    enemyHornetRaider3: ["assets/img/enemy/enemy_E44-frame_03.png", "assets/img/enemy/enemy_E44-frame_01.png", "assets/img/enemy/enemy_legacy_09.png"],
    enemyWhitefly1: ["assets/img/enemy/enemy_E46-frame_01.png", "assets/img/enemy/enemy_fly.png"],
    enemyWhitefly2: ["assets/img/enemy/enemy_E46-frame_02.png", "assets/img/enemy/enemy_E46-frame_01.png", "assets/img/enemy/enemy_fly.png"],
    enemyWhitefly3: ["assets/img/enemy/enemy_E46-frame_03.png", "assets/img/enemy/enemy_E46-frame_01.png", "assets/img/enemy/enemy_fly.png"],
    enemySpiderMite1: ["assets/img/enemy/enemy_E47-frame_01.png", "assets/img/enemy/enemy_spider.png"],
    enemySpiderMite2: ["assets/img/enemy/enemy_E47-frame_02.png", "assets/img/enemy/enemy_E47-frame_01.png", "assets/img/enemy/enemy_spider.png"],
    enemySpiderMite3: ["assets/img/enemy/enemy_E47-frame_03.png", "assets/img/enemy/enemy_E47-frame_01.png", "assets/img/enemy/enemy_spider.png"],
    enemyThrips1: ["assets/img/enemy/enemy_E48-frame_01.png", "assets/img/enemy/enemy_thrips.png"],
    enemyThrips2: ["assets/img/enemy/enemy_E48-frame_02.png", "assets/img/enemy/enemy_E48-frame_01.png", "assets/img/enemy/enemy_thrips.png"],
    enemyThrips3: ["assets/img/enemy/enemy_E48-frame_03.png", "assets/img/enemy/enemy_E48-frame_01.png", "assets/img/enemy/enemy_thrips.png"],
    enemyCaterpillar1: ["assets/img/enemy/enemy_E49-frame_01.png", "assets/img/enemy/enemy_worm.png"],
    enemyCaterpillar2: ["assets/img/enemy/enemy_E49-frame_02.png", "assets/img/enemy/enemy_E49-frame_01.png", "assets/img/enemy/enemy_worm.png"],
    enemyCaterpillar3: ["assets/img/enemy/enemy_E49-frame_03.png", "assets/img/enemy/enemy_E49-frame_01.png", "assets/img/enemy/enemy_worm.png"],
    enemyFungusGnat1: ["assets/img/enemy/enemy_E50-frame_01.png", "assets/img/enemy/enemy_grief.png"],
    enemyFungusGnat2: ["assets/img/enemy/enemy_E50-frame_02.png", "assets/img/enemy/enemy_E50-frame_01.png", "assets/img/enemy/enemy_grief.png"],
    enemyFungusGnat3: ["assets/img/enemy/enemy_E50-frame_03.png", "assets/img/enemy/enemy_E50-frame_01.png", "assets/img/enemy/enemy_grief.png"],
    enemyLeafMinerFly1: ["assets/img/enemy/enemy_E51-frame_01.png", "assets/img/enemy/enemy_fly.png"],
    enemyLeafMinerFly2: ["assets/img/enemy/enemy_E51-frame_02.png", "assets/img/enemy/enemy_E51-frame_01.png", "assets/img/enemy/enemy_fly.png"],
    enemyLeafMinerFly3: ["assets/img/enemy/enemy_E51-frame_03.png", "assets/img/enemy/enemy_E51-frame_01.png", "assets/img/enemy/enemy_fly.png"],
    enemyWhiteflySwarm1: ["assets/img/enemy/enemy_E54-frame_01.png", "assets/img/enemy/enemy_whiteflyswarm.png"],
    enemyWhiteflySwarm2: ["assets/img/enemy/enemy_E54-frame_02.png", "assets/img/enemy/enemy_E54-frame_01.png", "assets/img/enemy/enemy_whiteflyswarm.png"],
    enemyWhiteflySwarm3: ["assets/img/enemy/enemy_E54-frame_03.png", "assets/img/enemy/enemy_E54-frame_01.png", "assets/img/enemy/enemy_whiteflyswarm.png"],
    enemyMealybug1: ["assets/img/enemy/enemy_E65-frame_01.png", "assets/img/enemy/enemy_grief.png"],
    enemyMealybug2: ["assets/img/enemy/enemy_E65-frame_02.png", "assets/img/enemy/enemy_E65-frame_01.png", "assets/img/enemy/enemy_grief.png"],
    enemyMealybug3: ["assets/img/enemy/enemy_E65-frame_03.png", "assets/img/enemy/enemy_E65-frame_01.png", "assets/img/enemy/enemy_grief.png"],
    enemyScaleInsect1: ["assets/img/enemy/enemy_E66-frame_01.png", "assets/img/enemy/enemy_spider.png"],
    enemyScaleInsect2: ["assets/img/enemy/enemy_E66-frame_02.png", "assets/img/enemy/enemy_E66-frame_01.png", "assets/img/enemy/enemy_spider.png"],
    enemyScaleInsect3: ["assets/img/enemy/enemy_E66-frame_03.png", "assets/img/enemy/enemy_E66-frame_01.png", "assets/img/enemy/enemy_spider.png"],
    enemyAphidSwarm1: ["assets/img/enemy/enemy_E67-frame_01.png", "assets/img/enemy/enemy_legacy_08.png", "assets/img/enemy/enemy_aphidblob.png"],
    enemyAphidSwarm2: ["assets/img/enemy/enemy_E67-frame_02.png", "assets/img/enemy/enemy_E67-frame_01.png", "assets/img/enemy/enemy_legacy_08.png", "assets/img/enemy/enemy_aphidblob.png"],
    enemyAphidSwarm3: ["assets/img/enemy/enemy_E67-frame_03.png", "assets/img/enemy/enemy_E67-frame_01.png", "assets/img/enemy/enemy_legacy_08.png", "assets/img/enemy/enemy_aphidblob.png"],

    // Legacy keys retained so older saves/tools still resolve to the new frame-1 assets.
    spinnenmilbe: ["assets/img/enemy/enemy_E47-frame_01.png", "assets/img/enemy/enemy_spider.png"],
    trauermuecke: ["assets/img/enemy/enemy_E50-frame_01.png", "assets/img/enemy/enemy_grief.png"],
    raupe: ["assets/img/enemy/enemy_E49-frame_01.png", "assets/img/enemy/enemy_worm.png"],
    weisseFliege: ["assets/img/enemy/enemy_E46-frame_01.png", "assets/img/enemy/enemy_fly.png"],
    weisseFliegeSchwarm: ["assets/img/enemy/enemy_E54-frame_01.png", "assets/img/enemy/enemy_whiteflyswarm.png"],
    thripse: ["assets/img/enemy/enemy_E48-frame_01.png", "assets/img/enemy/enemy_thrips.png"],
    enemyNew1: ["assets/img/enemy/enemy_E01-frame_01.png", "assets/img/enemy/enemy_E01-frame_01.png", "assets/img/enemy/enemy_legacy_01.png"],
    enemyNew2: ["assets/img/enemy/enemy_E02-frame_01.png", "assets/img/enemy/enemy_E02-frame_01.png", "assets/img/enemy/enemy_legacy_02.png"],
    enemyNew3: ["assets/img/enemy/enemy_E03-frame_01.png", "assets/img/enemy/enemy_E03-frame_01.png", "assets/img/enemy/enemy_legacy_03.png"],
    enemyNew4: ["assets/img/enemy/enemy_E04-frame_01.png", "assets/img/enemy/enemy_E04-frame_01.png", "assets/img/enemy/enemy_legacy_04.png"],
    enemyNew5: ["assets/img/enemy/enemy_E05-frame_01.png", "assets/img/enemy/enemy_E05-frame_01.png", "assets/img/enemy/enemy_legacy_05.png"],
    enemyNew6: ["assets/img/enemy/enemy_E06-frame_01.png", "assets/img/enemy/enemy_E06-frame_01.png", "assets/img/enemy/enemy_legacy_06.png"],
    enemyNew7: ["assets/img/enemy/enemy_E07-frame_01.png", "assets/img/enemy/enemy_E07-frame_01.png", "assets/img/enemy/enemy_legacy_07.png"],
    enemyNew8: ["assets/img/enemy/enemy_E67-frame_01.png", "assets/img/enemy/enemy_legacy_08.png", "assets/img/enemy/enemy_aphidblob.png"],
    enemyNew9: ["assets/img/enemy/enemy_E44-frame_01.png", "assets/img/enemy/enemy_legacy_09.png"],
    bugbuddyidle1: "assets/img/endboss/boss_bugbuddy-idle_01.png",
    bugbuddyidle2: "assets/img/endboss/boss_bugbuddy-idle_02.png",
    bugbuddyidle3: "assets/img/endboss/boss_bugbuddy-idle_03.png",
    bugbuddy_atk1: "assets/img/endboss/boss_bugbuddy-atk_01.png",
    bugbuddy_atk2: "assets/img/endboss/boss_bugbuddy-atk_02.png",
    bugbuddy_atk3: "assets/img/endboss/boss_bugbuddy-atk_03.png",
    bugbuddy_atk12: "assets/img/endboss/boss_bugbuddy-atk_12.png",
    bugbuddy_atk123: "assets/img/endboss/boss_bugbuddy-atk_123.png",
    bugbuddy_dmg: "assets/img/endboss/boss_bugbuddy-dmg.png",
    bugbuddy_dmg2: "assets/img/endboss/boss_bugbuddy-dmg_02.png",
    bugbuddy_dmg3: "assets/img/endboss/boss_bugbuddy-dmg_03.png",
    bugbuddy_idle: "assets/img/endboss/boss_bugbuddy-idle.png",
    mechaidle1: "assets/img/endboss/boss_mecha-idle_01.png",
    mechaidle2: "assets/img/endboss/boss_mecha-idle_02.png",
    mechaidle3: "assets/img/endboss/boss_mecha-idle_03.png",
    mechaidle4: "assets/img/endboss/boss_mecha-idle_04.png",
    mechashot1: "assets/img/endboss/boss_mecha-shot_01.png",
    mechashot2: "assets/img/endboss/boss_mecha-shot_02.png",
    mechashot3: "assets/img/endboss/boss_mecha-shot_03.png",
    mechashot4: "assets/img/endboss/boss_mecha-shot_04.png",
    mechadmg1: "assets/img/endboss/boss_mecha-dmg_01.png",
    mechadmg2: "assets/img/endboss/boss_mecha-dmg_02.png",
    mechadmg3: "assets/img/endboss/boss_mecha-dmg_03.png",
    mechadmg4: "assets/img/endboss/boss_mecha-dmg_04.png",
    mechadead1: "assets/img/endboss/boss_mecha-dead_01.png",
    mechadead2: "assets/img/endboss/boss_mecha-dead_02.png",
    mechadead3: "assets/img/endboss/boss_mecha-dead_03.png",
    mechadead4: "assets/img/endboss/boss_mecha-dead_04.png"
  },
  itemSprites: {
    bud: "assets/img/items/item_drop-bud.png",
    primeBud: [
      "assets/img/items/item_drop-primebud.png"
    ],
    goldenBud: [
      "assets/img/items/item_drop-goldenbud.png"
    ],
    crystalBud: [
      "assets/img/items/item_drop-crystalbud.png"
    ],
    giantBud: [
      "assets/img/items/item_drop-bud.png",
      "assets/img/items/item_drop-primebud.png",
      "assets/img/items/item_drop-goldenbud.png"
    ],
    dryBud: "assets/img/items/item_drop-drybud.png",
    moldBud: "assets/img/items/item_drop-moldbud.png",
    infectedBud: [
      "assets/img/items/item_drop-infectedbud.png"
    ],
    shield: "assets/img/items/item_pickup-shield.png",
    medikit: "assets/img/items/item_pickup-medkit.png",
    uvLaser: "assets/img/items/item_pickup-laser.png",
    pestcontrol: "assets/img/items/item_pickup-pestcontrol.png",
    systemClean: [
      "assets/img/items/item_pickup-epiclean.png"
    ],
    vacMag: "assets/img/items/item_pickup-vacmag.png",
    weapons: "assets/img/items/item_pickup-weapons.png",
    drone: "assets/img/items/item_pickup-drone.png",
    comboSpark: [
      "assets/img/items/item_pickup-combospark.png"
    ],
    seedCache: [
      "assets/img/items/item_pickup-seedcache.png"
    ],
    terpShard: [
      "assets/img/items/item_pickup-terpshard.png"
    ],
    neroTerpBooster: [
      "assets/img/items/item_pickup-nero.png",
      "assets/img/items/item_pickup-terpshard.png"
    ],
    blackBud: [
      "assets/img/items/item_drop-blackbud.png"
    ],
    glitchDrop: [
      "assets/img/items/item_drop-glitch.png"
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
