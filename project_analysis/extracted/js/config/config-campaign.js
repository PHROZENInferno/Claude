
(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  root.campaign = Object.assign(root.campaign || {}, {
  DAILY_UI: {
      // 1.9.7: Daily games are no longer hard-disabled in runtime.
      // Admin Config can still lock individual daily modes via public runtime config.
      disableBudSorterButton: false,
      disableTerpMatchButton: false,
      disablePestTrapperButton: false,
      disableDailyDropControlButton: false
    },



  /**
   * ---------------------------------------------------------------------------
   * CAMPAIGN MAP / CHAPTER FLOW
   * ---------------------------------------------------------------------------
   * Bildgestützte Kampagnen-Navigation. Der Main-Screen nutzt eine feste
   * Hintergrundgrafik mit sechs klickbaren Chapter-Flächen. Die Chapter-Screens
   * nutzen eigene Stationsgrafiken; die eigentlichen Stations-Hitboxen werden
   * proportional darübergelegt, damit die UI auch ohne DOM-Overlays exakt im
   * Canvas bleibt.
   */
  CAMPAIGN_UI: {
    /**
     * Campaign-Hauptscreen nutzt wieder das Single-PNG (campaign.png).
     */
	disableChapterButton: true,
    mainImage: "assets/img/backgnd/bg_campaign.png",
    visibleChapterCount: 6,
    totalMissions: 114,
    missionPerChapter: 23,
    chapters: [
      { index: 1, key: "chapter1", image: "assets/img/backgnd/bg_chapter_01.png", firstMission: 1,   missionCount: 23, levelStart: 1,   label: "CHAPTER I" },
      { index: 2, key: "chapter2", image: "assets/img/backgnd/bg_chapter_02.png", firstMission: 24,  missionCount: 21, levelStart: 24,  label: "CHAPTER II" },
      { index: 3, key: "chapter3", image: "assets/img/backgnd/bg_chapter_03.png", firstMission: 45,  missionCount: 22, levelStart: 45,  label: "CHAPTER III" },
      { index: 4, key: "chapter4", image: "assets/img/backgnd/bg_chapter_04.png", firstMission: 67,  missionCount: 19, levelStart: 67,  label: "CHAPTER IV" },
      { index: 5, key: "chapter5", image: "assets/img/backgnd/bg_chapter_05.png", firstMission: 86,  missionCount: 20, levelStart: 86,  label: "CHAPTER V" },
      { index: 6, key: "chapter6", image: "assets/img/backgnd/bg_chapter_06.png", firstMission: 106, missionCount: 9,  levelStart: 106, label: "CHAPTER VI" }
    ],
    /**
     * Relative Hotspots auf campaign.png.
     * Die Werte sind anhand der sechs farbigen Chapter-Felder links->rechts
     * auf grün, violett, cyan, orange, pink und rot abgestimmt.
     */
    chapterButtons: [
      { chapter: 1, key: "green",  image: "assets/img/backgnd/bg_campaign_01.png", x: 0.020, y: 0.180, w: 0.158, h: 0.655 },
      { chapter: 2, key: "violet", image: "assets/img/backgnd/bg_campaign_02.png", x: 0.180, y: 0.180, w: 0.160, h: 0.655 },
      { chapter: 3, key: "cyan",   image: "assets/img/backgnd/bg_campaign_03.png", x: 0.341, y: 0.180, w: 0.160, h: 0.655 },
      { chapter: 4, key: "orange", image: "assets/img/backgnd/bg_campaign_04.png", x: 0.502, y: 0.180, w: 0.160, h: 0.655 },
      { chapter: 5, key: "pink",   image: "assets/img/backgnd/bg_campaign_05.png", x: 0.663, y: 0.180, w: 0.150, h: 0.655 },
      { chapter: 6, key: "red",    image: "assets/img/backgnd/bg_campaign_06.png", x: 0.814, y: 0.180, w: 0.164, h: 0.655 }
    ],
    /**
     * HUD / Informations-Panels innerhalb der Chapter-Grafiken.
     * Alle Werte sind relativ zum gezeichneten Chapter-Bild.
     */
    progressPanel: { x: 0.030, y: 0.792, w: 0.255, h: 0.160 },
    crtPanel:      { x: 0.300, y: 0.792, w: 0.330, h: 0.160 },
    leftIndicators:{ x: 0.010, y: 0.176, w: 0.025, h: 0.532, count: 7 },
    /**
     * Exakte Stations-Hotspots auf den Chapter-Grafiken.
     * x/y/r sind relative Werte auf die gezeichnete Chapter-Grafik.
     * type=level bekommt automatisch eine saubere Standardnummer;
     * type=special bleibt ein Geschenk und ignoriert die Bitmap-Zahlen.
     * optional: displayLabel überschreibt die Standardnummer, z. B. in Chapter 6.
     */
    stationNodes: {
      chapter1: [
	    { type: "level", x: 134/1448,  y: 715/1086, r: 0.029 },  //1
		{ type: "level", x: 215/1448,  y: 662/1086, r: 0.029 },//2
		{ type: "level", x: 315/1448,  y: 623/1086, r: 0.0310 },//3
		{ type: "level", x: 422/1448,  y: 651/1086, r: 0.029 },//4
		{ type: "special", x: 408/1448,  y: 371/1086, r: 0.029 },//sx1
		{ type: "level", x: 517/1448,  y: 543/1086, r: 0.029 },//5
		{ type: "level", x: 644/1448,  y: 683/1086, r: 0.029 },//6
		{ type: "level", x: 754/1448,  y: 654/1086, r: 0.029 },//7
		{ type: "level", x: 740/1448,  y: 557/1086, r: 0.029 },//8
		{ type: "level", x: 624/1448,  y: 489/1086, r: 0.0310 },//9
		{ type: "level", x: 699/1448,  y: 364/1086, r: 0.029 },//10
		{ type: "special", x: 948/1448,  y: 456/1086, r: 0.029 },//sx2
		{ type: "level", x: 806/1448,  y: 320/1086, r: 0.029 },//11
		{ type: "level", x: 933/1448,  y: 361/1086, r: 0.029 },//12
		{ type: "level", x: 1046/1448, y: 376/1086, r: 0.029 },//13
		{ type: "level", x: 1124/1448, y: 488/1086, r: 0.0310 },//14
		{ type: "level", x: 1054/1448, y: 682/1086, r: 0.029 },//15
		{ type: "level", x: 1183/1448, y: 700/1086, r: 0.029 }, //16
		{ type: "level", x: 1305/1448, y: 703/1086, r: 0.029 },//17
		{ type: "level", x: 1249/1448, y: 593/1086, r: 0.029 },//18
		{ type: "level", x: 1276/1448, y: 486/1086, r: 0.029 },//19
		{ type: "level", x: 1312/1448, y: 329/1086, r: 0.040 },//20   
		{ type: "special", x: 903/1448,  y: 657/1086, r: 0.029 }//sx3
      ],
      chapter2: [
        { type: "level", x: 1314/1448, y: 332/1086, r: 0.030 },
        { type: "level", x: 1043/1448, y: 428/1086, r: 0.030 },
        { type: "level", x: 357/1448,  y: 429/1086, r: 0.030 },
        { type: "level", x: 891/1448,  y: 453/1086, r: 0.030 },
        { type: "level", x: 818/1448,  y: 458/1086, r: 0.030 },
        { type: "level", x: 965/1448,  y: 483/1086, r: 0.030 },
        { type: "level", x: 1290/1448, y: 489/1086, r: 0.030 },
        { type: "level", x: 675/1448,  y: 549/1086, r: 0.030 },
        { type: "level", x: 1023/1448, y: 549/1086, r: 0.030 },
        { type: "level", x: 1274/1448, y: 602/1086, r: 0.030 },
        { type: "level", x: 583/1448,  y: 618/1086, r: 0.030 },
        { type: "level", x: 772/1448,  y: 624/1086, r: 0.030 },
        { type: "level", x: 1113/1448, y: 625/1086, r: 0.030 },
        { type: "level", x: 295/1448,  y: 635/1086, r: 0.030 },
        { type: "level", x: 414/1448,  y: 642/1086, r: 0.030 },
        { type: "level", x: 216/1448,  y: 672/1086, r: 0.030 },
        { type: "level", x: 509/1448,  y: 680/1086, r: 0.030 },
        { type: "level", x: 669/1448,  y: 691/1086, r: 0.030 },
        { type: "level", x: 1197/1448, y: 693/1086, r: 0.030 },
        { type: "level", x: 1326/1448, y: 702/1086, r: 0.030 },
        { type: "level", x: 135/1448,  y: 722/1086, r: 0.030 }
      ],
      chapter3: [
        { type: "level", x: 868/1448,  y: 372/1086, r: 0.030 },
        { type: "level", x: 972/1448,  y: 393/1086, r: 0.030 },
        { type: "level", x: 338/1448,  y: 395/1086, r: 0.030 },
        { type: "level", x: 921/1448,  y: 468/1086, r: 0.030 },
        { type: "level", x: 743/1448,  y: 496/1086, r: 0.030 },
        { type: "level", x: 598/1448,  y: 505/1086, r: 0.030 },
        { type: "level", x: 1115/1448, y: 507/1086, r: 0.030 },
        { type: "level", x: 514/1448,  y: 549/1086, r: 0.030 },
        { type: "level", x: 847/1448,  y: 560/1086, r: 0.030 },
        { type: "level", x: 984/1448,  y: 566/1086, r: 0.030 },
        { type: "level", x: 1213/1448, y: 577/1086, r: 0.030 },
        { type: "level", x: 373/1448,  y: 580/1086, r: 0.030 },
        { type: "level", x: 638/1448,  y: 616/1086, r: 0.030 },
        { type: "level", x: 259/1448,  y: 642/1086, r: 0.030 },
        { type: "level", x: 454/1448,  y: 643/1086, r: 0.030 },
        { type: "level", x: 1013/1448, y: 653/1086, r: 0.030 },
        { type: "level", x: 187/1448,  y: 687/1086, r: 0.030 },
        { type: "level", x: 1146/1448, y: 691/1086, r: 0.030 },
        { type: "level", x: 1355/1448, y: 691/1086, r: 0.030 },
        { type: "level", x: 547/1448,  y: 709/1086, r: 0.030 },
        { type: "level", x: 1240/1448, y: 711/1086, r: 0.030 },
        { type: "level", x: 103/1448,  y: 724/1086, r: 0.030 }
      ],
      chapter4: [
        { type: "level", x: 1313/1448, y: 329/1086, r: 0.030 },
        { type: "level", x: 1025/1448, y: 386/1086, r: 0.030 },
        { type: "level", x: 887/1448,  y: 398/1086, r: 0.030 },
        { type: "level", x: 710/1448,  y: 436/1086, r: 0.030 },
        { type: "level", x: 586/1448,  y: 459/1086, r: 0.030 },
        { type: "level", x: 1278/1448, y: 480/1086, r: 0.030 },
        { type: "level", x: 934/1448,  y: 488/1086, r: 0.030 },
        { type: "level", x: 1113/1448, y: 534/1086, r: 0.030 },
        { type: "level", x: 1003/1448, y: 564/1086, r: 0.030 },
        { type: "level", x: 421/1448,  y: 573/1086, r: 0.030 },
        { type: "level", x: 631/1448,  y: 574/1086, r: 0.030 },
        { type: "level", x: 1258/1448, y: 599/1086, r: 0.030 },
        { type: "level", x: 314/1448,  y: 606/1086, r: 0.030 },
        { type: "level", x: 538/1448,  y: 612/1086, r: 0.030 },
        { type: "level", x: 927/1448,  y: 658/1086, r: 0.030 },
        { type: "level", x: 227/1448,  y: 659/1086, r: 0.030 },
        { type: "level", x: 1184/1448, y: 704/1086, r: 0.030 },
        { type: "level", x: 1315/1448, y: 706/1086, r: 0.030 },
        { type: "level", x: 138/1448,  y: 714/1086, r: 0.030 }
      ],
      chapter5: [
        { type: "level", x: 1346/1448, y: 319/1086, r: 0.030 },
        { type: "level", x: 315/1448,  y: 419/1086, r: 0.030 },
        { type: "level", x: 1041/1448, y: 433/1086, r: 0.030 },
        { type: "level", x: 584/1448,  y: 440/1086, r: 0.030 },
        { type: "level", x: 898/1448,  y: 448/1086, r: 0.030 },
        { type: "level", x: 823/1448,  y: 452/1086, r: 0.030 },
        { type: "level", x: 1305/1448, y: 467/1086, r: 0.030 },
        { type: "level", x: 519/1448,  y: 488/1086, r: 0.030 },
        { type: "level", x: 968/1448,  y: 490/1086, r: 0.030 },
        { type: "level", x: 710/1448,  y: 500/1086, r: 0.030 },
        { type: "level", x: 1021/1448, y: 548/1086, r: 0.030 },
        { type: "level", x: 1272/1448, y: 553/1086, r: 0.030 },
        { type: "level", x: 405/1448,  y: 569/1086, r: 0.030 },
        { type: "level", x: 296/1448,  y: 582/1086, r: 0.030 },
        { type: "level", x: 1106/1448, y: 600/1086, r: 0.030 },
        { type: "level", x: 265/1448,  y: 652/1086, r: 0.030 },
        { type: "level", x: 684/1448,  y: 654/1086, r: 0.030 },
        { type: "level", x: 1236/1448, y: 658/1086, r: 0.030 },
        { type: "level", x: 215/1448,  y: 706/1086, r: 0.030 },
        { type: "level", x: 149/1448,  y: 733/1086, r: 0.030 }
      ],
      chapter6: [
        { type: "level", x: 592/1448,  y: 527/1086, r: 0.030, displayLabel: "99" },
        { type: "level", x: 729/1448,  y: 552/1086, r: 0.030, displayLabel: "99" },
        { type: "level", x: 962/1448,  y: 566/1086, r: 0.030, displayLabel: "99" },
        { type: "level", x: 499/1448,  y: 632/1086, r: 0.030, displayLabel: "99" },
        { type: "level", x: 1162/1448, y: 625/1086, r: 0.030, displayLabel: "99" },
        { type: "level", x: 622/1448,  y: 633/1086, r: 0.030, displayLabel: "100" },
        { type: "level", x: 292/1448,  y: 650/1086, r: 0.030, displayLabel: "100" },
        { type: "level", x: 932/1448,  y: 673/1086, r: 0.030, displayLabel: "100" },
        { type: "level", x: 375/1448,  y: 709/1086, r: 0.095, boss: true, displayLabel: "100" }
      ]
    },
    /**
     * Fallback-Raster, falls eine Chapter-Grafik ohne stationNodes ergänzt wird.
     */
    stationGrid: {
      x: 0.105,
      y: 0.250,
      w: 0.790,
      h: 0.470,
      cols: 6,
      rows: 4,
      gapX: 0.022,
      gapY: 0.040
    }
  },

  /**
   * ---------------------------------------------------------------------------
   * BACKEND / API
   * ---------------------------------------------------------------------------
   * Zentrale Backend-URL.
   * Wird zusätzlich unten als window.BCBSDC_BACKEND_URL exportiert,
   * damit ältere Module kompatibel bleiben.
   */
  CAMPAIGN: {
    ENABLED: true,

    START_LEVEL: 1,
    MAX_LEVEL: 100,

    XP_BASE: 100,
    XP_GROWTH: 1.22,

    UNLOCK_WEAPON_EVERY: 5,
    UNLOCK_DRONE_EVERY: 5,

    SCORE_MULTIPLIER_BASE: 1.0,
    SCORE_MULTIPLIER_PER_LEVEL: 0.06,

    LIVES_START: 3,
    LIVES_MAX: 7
  }
});
})(window);
