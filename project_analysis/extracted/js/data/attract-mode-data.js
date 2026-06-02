/**
 * data/attract-mode-data.js
 * -----------------------------------------------------------------------------
 * 1.9.8:12 Attract Mode playlist/config.
 * Videos stay as MP4 assets; highscore boards are rendered live so the sweep
 * always reflects the current Hall-of-Flame data instead of a stale recording.
 */
(function installBCBSDCAttractModeData(global) {
  "use strict";
  // Legacy smoke marker: version: "1.9.8:10"

  const videoRoot = "assets/vid/";

  const config = {
    version: "1.9.8:12",
    cacheVersion: "BCBSDC2-1.9.8-version-hall-profile-return-r25",
    enabled: true,
    idleDelayMs: { min: 120000, max: 180000 },
    abortOnInput: true,
    menuReturnMs: 30000,
    transitionMs: 900,
    video: {
      objectFit: "cover",
      mutedUntilGesture: true,
      intro: {
        role: "intro",
        pick: "random",
        playFull: true,
        fallbackMaxMs: 180000,
        maxMs: 0,
        clips: [
          `${videoRoot}intro1.mp4`,
          `${videoRoot}intro2.mp4`,
          `${videoRoot}budcatcher-x-drop-control-cinematic-intro.mp4`,
          `${videoRoot}budcatcher-x-drop-control-unified-hero-intro.mp4`
        ]
      },
      action: {
        role: "actionplay",
        src: `${videoRoot}actionplay.mp4`,
        fallbackClips: [
          `${videoRoot}budcatcher-x-drop-control-intense-gameplay.mp4`,
          `${videoRoot}level1in.mp4`,
          `${videoRoot}level2.mp4`,
          `${videoRoot}level3.mp4`,
          `${videoRoot}level4.mp4`,
          `${videoRoot}level5.mp4`,
          `${videoRoot}level6.mp4`,
          `${videoRoot}level7.mp4`,
          `${videoRoot}level9.mp4`
        ],
        segmentCount: 4,
        segmentMs: 28000,
        playFull: true,
        fallbackMaxMs: 1800000,
        maxMs: 0
      },
      tutorial: {
        role: "tutorialplay",
        src: `${videoRoot}tutorialplay.mp4`,
        fallbackClips: [
          `${videoRoot}drop-control-precision-catch.mp4`,
          `${videoRoot}budcatcher-drop-incoming.mp4`,
          `${videoRoot}budcatcher-game-or-grow.mp4`
        ],
        segmentCount: 1,
        segmentMs: 28000,
        playFull: true,
        fallbackMaxMs: 900000,
        maxMs: 0
      }
    },
    adSweep: {
      enabled: true,
      titleKey: "attract.ads.title",
      secondsPerAd: 6,
      transitionMs: 900,
      objectFit: "contain",
      background: "#020405",
      assets: [
        { key: "ad1", src: "assets/img/ads/ad_01.png" },
        { key: "ad2", src: "assets/img/ads/ad_02.png" },
        { key: "ad3", src: "assets/img/ads/ad_03.png" },
        { key: "ad4", src: "assets/img/ads/ad_04.png" },
        { key: "ad5", src: "assets/img/ads/ad_05.png" },
        { key: "ad6", src: "assets/img/ads/ad_06.png" }
      ]
    },
    highscoreSweep: {
      enabled: true,
      secondsPerBoard: 7,
      transitionMs: 900,
      maxBoards: 14,
      includeRecords: true,
      boards: [
        "classic_desktop",
        "classic_mobile",
        "bud_bunker_desktop",
        "bud_bunker_mobile",
        "bug_hunter_desktop",
        "bug_hunter_mobile",
        "record_combo",
        "record_kills",
        "record_survival",
        "record_clean"
      ]
    },
    labels: {
      skip: "attract.skipHint",
      action: "attract.action.title",
      tutorial: "attract.tutorial.title",
      scores: "attract.scores.title",
      live: "attract.scores.live",
      ads: "attract.ads.title"
    }
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function get() {
    return clone(config);
  }

  global.BCBSDC_ATTRACT_MODE = Object.freeze(config);
  global.BCBSDCAttractModeData = Object.freeze({ get, config });
})(window);
