/**
 * data/boss-data.js
 * -----------------------------------------------------------------------------
 * Versionierter Boss-Katalog mit Balancing-Kommentaren.
 *
 * Boss-Tuning lebt absichtlich in data/*-data.js, damit config-bosses.js nur
 * noch den Katalog in CONFIG injiziert. Kommentare sind Teil der Datenbasis und
 * sollen beim Balancing mitversioniert werden.
 */
(function attachBossData(global) {
  "use strict";

  const BOSS_BALANCE_VERSION = "boss-balance-v1.3.5";

  const BOSSES = {
    firstRelease: ["bugBuddy", "shieldBug", "mechamiteOverlord"],
    introMusicLeadMs: 19000,
    introVideoLeadMs: 360,
    introCrossfadeMs: 2800,
    bgmByBoss: { bugBuddy: "boss1", shieldBug: "boss1", mechamiteOverlord: "boss2" },
    arcadeEpisodeBosses: { 1: "bugBuddy", 2: "shieldBug", 3: "mechamiteOverlord" },
    introMaxMs: { bugBuddy: 21000, shieldBug: 12000, mechamiteOverlord: 14000 },
    balanceVersion: BOSS_BALANCE_VERSION,
    balanceComment: "1.3.5 trennt Bossdaten von Config und dokumentiert Rollen: Tutorial, Chapter-Final, Release-Endboss.",
    arcade: {
      // Arcade kann Bosskaempfe komplett umgehen. Boss-Level werden dann als
      // Stage-Transition behandelt: levelX.mp4 -> naechste Parallax-/Spawn-Episode.
      // Campaign-Bosse bleiben davon unberuehrt.
      enabled: false,
      transitionInsteadOfBoss: true,
      // 1.9.8:12: Level-transition videos are authored cinematics.
      // They must play to their natural ended event; maxMs is only a hard
      // fallback for missing metadata/broken media, not a 12s content cap.
      transitionPlayFull: true,
      transitionAllowSkip: false,
      transitionMaxMs: 90000,
      transitionMinMs: 2600,
      transitionSkipGraceMs: 1400,
      transitionFallbackHoldMs: 900,
      transitionStallMs: 12000,
      transitionDurationPadMs: 2200,
      stageEnemyGraceSec: 6.0,
      stageSpecialGraceSec: 8.0,
      // Arcade-Stagewechsel sind bewusst langsamer als frueher.
      // 1.9.7: Stagewechsel nutzen wieder die urspruengliche Ladder-Logik
      // ab Level 23/31/43/...; nur der erste Alt-Level-11-Trigger bleibt
      // bewusst auf Level 13 angehoben. Jede Zahl markiert das erreichte
      // Level fuer die naechste Stage.
      stageTransitionLevels: [13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123],
      stageDifficultyStep: 0.075,
      videos: {
        2: "assets/vid/vid_level_02.mp4",
        3: "assets/vid/vid_level_03.mp4",
        4: "assets/vid/vid_level_04.mp4"
      },
      parallax: {
        1: "assets/img/backgnd/bg_parallax_01.png",
        2: "assets/img/backgnd/bg_arcade-parallax_03.png",
        3: "assets/img/backgnd/bg_parallax_05.png",
        4: "assets/img/backgnd/bg_parallax_10.png",
        5: "assets/img/backgnd/bg_arcade-parallax_02.png",
        6: "assets/img/backgnd/bg_parallax_04.png",
        7: "assets/img/backgnd/bg_parallax_06.png",
        8: "assets/img/backgnd/bg_parallax_07.png",
        9: "assets/img/backgnd/bg_parallax_08.png",
        10: "assets/img/backgnd/bg_parallax_12.png",
        11: "assets/img/backgnd/bg_parallax_13.png",
        12: "assets/img/backgnd/bg_parallax_09.png",
        13: "assets/img/backgnd/bg_parallax_11.png"
      },
      parallaxMobile: {
        4: "assets/img/backgnd/bg_parallax_10-vertical.png",
        10: "assets/img/backgnd/bg_parallax_12-vertical.png",
        11: "assets/img/backgnd/bg_parallax_13-vertical.png"
      }
    },
    missions: {
      11: "bugBuddy", 23: "shieldBug", 34: "bugBuddy", 44: "shieldBug",
      56: "bugBuddy", 66: "shieldBug", 76: "bugBuddy", 85: "shieldBug",
      95: "bugBuddy", 105: "shieldBug", 110: "bugBuddy", 114: "shieldBug"
    },
    definitions: {
      bugBuddy: {
        key: "bugBuddy",
        label: "BugBuddy",
        phases: 2,
        role: "Glitch-Tutorial-Boss",
        arena: "tutorial_arena",
        rewardTag: "boss_badge_bugbuddy",
        balanceVersion: BOSS_BALANCE_VERSION,
        balanceComment: "Frueher Boss: geringe Phasenzahl, Lesbarkeit vor DPS-Druck; attack telegraphs muessen Mobile-freundlich bleiben.",
        sprites: { idle: ["bugbuddyidle1", "bugbuddyidle2", "bugbuddyidle3"], attack: ["bugbuddy_atk1", "bugbuddy_atk2", "bugbuddy_atk3"], damage: ["bugbuddy_dmg", "bugbuddy_dmg2", "bugbuddy_dmg3"], dead: ["bugbuddy_dmg3", "bugbuddy_dmg2", "bugbuddy_dmg"] }
      },
      shieldBug: {
        key: "shieldBug",
        label: "ShieldBug",
        phases: 2,
        role: "Chapter-1-Finalboss",
        arena: "shieldbug_arena",
        rewardTag: "boss_badge_shieldbug",
        balanceVersion: BOSS_BALANCE_VERSION,
        balanceComment: "Defensiver Skillcheck: Schildfenster sollen Timing fordern, aber nicht durch HP-Sponging verlaengern.",
        sprites: { idle: ["bugbuddy_idle"], attack: ["bugbuddy_atk12", "bugbuddy_atk123"], damage: ["bugbuddy_dmg2", "bugbuddy_dmg3"], dead: ["bugbuddy_dmg3"] }
      },
      mechamiteOverlord: {
        key: "mechamiteOverlord",
        label: "Mechamite Overlord",
        phases: 4,
        role: "Release-Endboss 3",
        arena: "mechamite_core",
        rewardTag: "boss_badge_mechamite_overlord",
        balanceVersion: BOSS_BALANCE_VERSION,
        balanceComment: "Mehrphasiger Abschlussboss: Phasenwechsel statt Einzel-HP-Skalierung, damit Lernkurve und Audio-/Video-Intros planbar bleiben.",
        sprites: { idle: ["mechaidle1", "mechaidle2", "mechaidle3", "mechaidle4"], attack: ["mechashot1", "mechashot2", "mechashot3", "mechashot4"], damage: ["mechadmg1", "mechadmg2", "mechadmg3", "mechadmg4"], dead: ["mechadead1", "mechadead2", "mechadead3", "mechadead4"] }
      }
    },
    chapterEvents: {
      chapter1: {
        mainLevels: {
          3: { type: "bigEvent", boss: "bugBuddy", encounter: "firstAppearance", label: "BugBuddy tritt auf", balanceComment: "Fruehes Telegraph-Training ohne Full-Boss-Commit." },
          9: { type: "bossFight", boss: "bugBuddy", encounter: "bossFight", phases: [1, 2], label: "BugBuddy Bossfight", balanceComment: "Erster echter Zwei-Phasen-Test." },
          14: { type: "bigEvent", boss: "shieldBug", encounter: "phaseIntro", phases: [1, 2], label: "ShieldBug Phase 1/2", balanceComment: "Shield-Regeln vor Finalfight isoliert zeigen." },
          20: { type: "finalBossFight", boss: "shieldBug", encounter: "chapterFinal", phases: [1, 2], label: "ShieldBug Final Bossfight", balanceComment: "Chapter-Abschluss; Progression-Starwertung bleibt missionsbasiert." }
        },
        specialBranches: {
          afterLevel3: { unlockAfterLevel: 3, specialKey: "chapter1_special_01", label: "Special Stage nach Level 3", condition: "special_ch1_after_l3" },
          afterLevel7: { unlockAfterLevel: 7, specialKey: "chapter1_special_02", label: "Special Stage nach Level 7", condition: "special_ch1_after_l7" },
          afterLevel14: { unlockAfterLevel: 14, specialKey: "chapter1_special_03", label: "Special Stage nach Level 14", condition: "special_ch1_after_l14" }
        }
      }
    }
  };

  function byKey(key) {
    const id = String(key || "").trim();
    return BOSSES.definitions[id] || null;
  }

  function summary() {
    const definitions = Object.values(BOSSES.definitions || {});
    return Object.freeze({
      version: BOSS_BALANCE_VERSION,
      count: definitions.length,
      maxPhases: Math.max(...definitions.map((boss) => Number(boss.phases || 1)), 1)
    });
  }

  global.BCBSDCBossData = Object.freeze({
    BOSS_BALANCE_VERSION,
    BOSSES,
    byKey,
    summary
  });
})(window);
