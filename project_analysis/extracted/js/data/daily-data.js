/**
 * data/daily-data.js
 * -----------------------------------------------------------------------------
 * Zentrale Daily-/Minigame-Datenbasis.
 *
 * Diese Datei enthält ausschließlich stabile Daten und Asset-Pfade fuer Daily
 * Spin, Daily Quests, Pest Trapper, Bud Sorter und Terp Match. Die Runtime-
 * Logik bleibt in game/daily-mode.js; dadurch koennen Balancing, Rewards und
 * Minigame-Karten ohne Eingriff in Render-/Inputcode gepflegt werden.
 */
(function (global) {
  "use strict";

  const STORE_KEY = "bcbsdc_daily_v3";
  const LEGACY_STORE_KEY = "bcbsdc_daily_v2";
  const DAY_MS = 86400000;
  const PEST_DURATION = 45;
  const SORTER_DURATION = 60;
  const TERP_DURATION = 90;
  const SPIN_DURATION = 10.0;
  const TAU = Math.PI * 2;

  const DAILY_UI_VERSION = "v0.12";
  const BUD_SORTER_ENABLED = true;
  const TERP_MATCH_PAIR_COUNT = 8;
  const TERP_SKIN_LANDSCAPE = "assets/img/minigame/minigame_terpmatch-horizontal.png";
  const TERP_SKIN_PORTRAIT = "assets/img/minigame/minigame_terpmatch-vertical.png";
  const TERP_SKIN_BG = TERP_SKIN_LANDSCAPE;
  const TERP_CARD_BACK = "assets/img/minigame/minigame_terpmatch-card.png";
  const MINIGAME_BACK_BUTTON = "assets/img/minigame/minigame_button-back.png";
  const MINIGAME_START_BUTTON = "assets/img/minigame/minigame_button-start.png";
  const MINIGAME_LOCKED_BUTTON = "assets/img/minigame/minigame_button-locked.png";
  const DAILY_SPIN_TITLE = "assets/img/minigame/minigame_daily-spin.png";
  const SPIN_BG_LANDSCAPE = "assets/img/minigame/minigame_wheel-off-horizontal.png";
  const SPIN_BG_PORTRAIT = "assets/img/minigame/minigame_wheel-off-vertical.png";
  const SPIN_WHEEL_SKIN = "assets/img/minigame/minigame_wheel-on-horizontal.png";
  const PEST_BG_LANDSCAPE = "assets/img/minigame/minigame_pesttrapper-horizontal.png";
  const PEST_BG_PORTRAIT = "assets/img/minigame/minigame_pesttrapper-vertical.png";
  const PEST_BUTTONS_LANDSCAPE = "assets/img/minigame/minigame_pesttrapper-full-horizontal.png";
  const PEST_BUTTONS_PORTRAIT = "assets/img/minigame/minigame_pesttrapper-full-vertical.png";
  const TERP_BUTTONS_LANDSCAPE = "assets/img/minigame/minigame_terpmatch-full-horizontal.png";
  const TERP_BUTTONS_PORTRAIT = "assets/img/minigame/minigame_terpmatch-full-vertical.png";
  const PEST_ITEM_SPRITES = [
    { src: "assets/img/minigame/minigame_pest-trap-item_01.png", label: "Spinnenmilbe", role: "pest" },
    { src: "assets/img/minigame/minigame_pest-trap-item_02.png", label: "Thripse", role: "pest" },
    { src: "assets/img/minigame/minigame_pest-trap-item_03.png", label: "Trauermuecke", role: "pest" },
    { src: "assets/img/minigame/minigame_pest-trap-item_04.png", label: "Weisse Fliege", role: "pest" },
    { src: "assets/img/minigame/minigame_pest-trap-item_05.png", label: "Schimmel", role: "pest" },
    { src: "assets/img/minigame/minigame_pest-trap-item_06.png", label: "Ladybug", role: "ally" },
    { src: "assets/img/minigame/minigame_pest-trap-item_07.png", label: "Crystalbud", role: "bud" },
    { src: "assets/img/minigame/minigame_pest-trap-item_08.png", label: "Primebud", role: "bud" },
    { src: "assets/img/minigame/minigame_pest-trap-item_09.png", label: "Bud", role: "bud" },
    { src: "assets/img/minigame/minigame_pest-trap-item_10.png", label: "Blattlaeuse", role: "pest" },
    { src: "assets/img/minigame/minigame_pest-trap-item_11.png", label: "Raupe", role: "pest" },
    { src: "assets/img/minigame/minigame_pest-trap-item_12.png", label: "Kaefer", role: "pest" }
  ];



  /**
   * Daily-Economy v1.3.5
   * ---------------------------------------------------------------------------
   * Ziel: Alle Daily-Minispiele zahlen aus derselben kanonischen Kurve aus.
   * - Spin bleibt ein One-Claim-Low-Effort-Reward mit begrenzter Jackpot-Spitze.
   * - PestTrapper, BudSorter und TerpMatch nutzen identische kumulative Tier-
   *   Budgets. Beim Upgrade von Bronze -> Silver -> Gold wird nur die Differenz
   *   ausgezahlt; dadurch ist mehrfaches Zwischenclaimen nicht exploitbarer als
   *   direkt Gold zu claimen.
   * - Der Server spiegelt diese Tabelle in server/daily_balance.php und ignoriert
   *   manipulierte Client-Beträge.
   */
  const DAILY_BALANCE_VERSION = "daily-reward-curve-v1.3.5";
  const DAILY_REWARD_CURVES = Object.freeze({
    spin: {
      mode: "spin",
      maxClaimsPerDay: 1,
      comment: "One-click daily; erwarteter Wert klar unter einem Skill-Gold-Run, Jackpot hart gedeckelt.",
      outcomes: [
        { id: "spin_shield", label: "Startbuff: Shield", type: "buff", amount: 1, buff: "shield", weight: 12, budget: 40 },
        { id: "spin_40_seeds", label: "40 Seeds", type: "seeds", amount: 40, seeds: 40, weight: 18, budget: 40 },
        { id: "spin_90_xp", label: "90 XP", type: "xp", amount: 90, xp: 90, weight: 18, budget: 45 },
        { id: "spin_weapon", label: "Startbuff: Weapon", type: "buff", amount: 1, buff: "weapon", weight: 10, budget: 45 },
        { id: "spin_75_seeds", label: "75 Seeds", type: "seeds", amount: 75, seeds: 75, weight: 14, budget: 75 },
        { id: "spin_140_xp", label: "140 XP", type: "xp", amount: 140, xp: 140, weight: 14, budget: 70 },
        { id: "spin_terp_1", label: "1 Terpshard", type: "terps", amount: 1, terps: 1, weight: 9, budget: 105 },
        { id: "spin_jackpot", label: "Jackpot: 120 XP + 180 Seeds + 1 Terp", type: "bundle", xp: 120, seeds: 180, terps: 1, weight: 5, budget: 300 }
      ]
    },
    quests: {
      mode: "quest",
      comment: "Vier Quest-Claims plus Full-Clear; jeder Claim hat festen Serverwert.",
      perQuest: { id: "quest_daily", label: "Daily Quest Reward", xp: 120, seeds: 35, terps: 0 },
      fullClear: { id: "quest_full_clear", label: "Full Clear Bonus", xp: 260, seeds: 120, terps: 1 }
    },
    pesttrapper: {
      mode: "pesttrapper",
      duration: PEST_DURATION,
      scoreModel: "25 Basis + Age-Bonus + Combo-Bonus, Trefferrollen mit Safe-Target-Penalty",
      comment: "45s Reflexspiel; identisches Tierbudget, niedrigere Scoreschwellen wegen kurzer Laufzeit.",
      thresholds: { bronze: { score: 120 }, silver: { score: 350 }, gold: { score: 650 } },
      cumulativeRewards: {
        bronze: { id: "pesttrapper_bronze", label: "Pest Trapper Bronze", xp: 90, seeds: 30, terps: 0 },
        silver: { id: "pesttrapper_silver", label: "Pest Trapper Silver", xp: 180, seeds: 70, terps: 0 },
        gold: { id: "pesttrapper_gold", label: "Pest Trapper Gold", xp: 300, seeds: 130, terps: 1 }
      }
    },
    budsorter: {
      mode: "budsorter",
      duration: SORTER_DURATION,
      scoreModel: "40 Basis + Streak-Bonus bis 120 + Time-Bonus, Fehler-Penalty -65",
      comment: "60s Sortierspiel; identisches Tierbudget, höhere Scoreschwellen wegen längerer, planbarer Scoringrate.",
      thresholds: { bronze: { score: 300 }, silver: { score: 700 }, gold: { score: 1200 } },
      cumulativeRewards: {
        bronze: { id: "budsorter_bronze", label: "Bud Sorter Bronze", xp: 90, seeds: 30, terps: 0 },
        silver: { id: "budsorter_silver", label: "Bud Sorter Silver", xp: 180, seeds: 70, terps: 0 },
        gold: { id: "budsorter_gold", label: "Bud Sorter Gold", xp: 300, seeds: 130, terps: 1 }
      }
    },
    terpmatch: {
      mode: "terpmatch",
      duration: TERP_DURATION,
      scoreModel: "150 Match-Basis + Restzeit + Zug-Effizienz, Wrong-Penalty -30",
      comment: "90s Memoryspiel; identisches Goldbudget, Match-Mindestwerte verhindern Low-Move-Farming.",
      thresholds: { bronze: { score: 220, matches: 2 }, silver: { score: 520, matches: 4 }, gold: { score: 950, matches: 6 } },
      cumulativeRewards: {
        bronze: { id: "terpmatch_bronze", label: "Terp Match Bronze", xp: 90, seeds: 30, terps: 0 },
        silver: { id: "terpmatch_silver", label: "Terp Match Silver", xp: 180, seeds: 70, terps: 0 },
        gold: { id: "terpmatch_gold", label: "Terp Match Gold", xp: 300, seeds: 130, terps: 1 }
      }
    }
  });

  const REWARDS = {
    spin: DAILY_REWARD_CURVES.spin.outcomes,
    quest: DAILY_REWARD_CURVES.quests.perQuest,
    questFull: DAILY_REWARD_CURVES.quests.fullClear,
    pestBronze: DAILY_REWARD_CURVES.pesttrapper.cumulativeRewards.bronze,
    pestSilver: DAILY_REWARD_CURVES.pesttrapper.cumulativeRewards.silver,
    pestGold: DAILY_REWARD_CURVES.pesttrapper.cumulativeRewards.gold,
    sorterBronze: DAILY_REWARD_CURVES.budsorter.cumulativeRewards.bronze,
    sorterSilver: DAILY_REWARD_CURVES.budsorter.cumulativeRewards.silver,
    sorterGold: DAILY_REWARD_CURVES.budsorter.cumulativeRewards.gold,
    terpBronze: DAILY_REWARD_CURVES.terpmatch.cumulativeRewards.bronze,
    terpSilver: DAILY_REWARD_CURVES.terpmatch.cumulativeRewards.silver,
    terpGold: DAILY_REWARD_CURVES.terpmatch.cumulativeRewards.gold
  };

  const QUEST_POOL = [
    { id: "buds_150", title: "Harvest Push", text: "Sammle 150 Buds in Arcade-/Daily-Runs.", metric: "buds", target: 150 },
    { id: "buds_300", title: "Green Collector", text: "Sammle 300 Buds.", metric: "buds", target: 300 },
    { id: "kills_40", title: "Pest Purge", text: "Eliminiere 40 Pests.", metric: "kills", target: 40 },
    { id: "kills_90", title: "No-Fly Zone", text: "Eliminiere 90 Pests.", metric: "kills", target: 90 },
    { id: "score_5000", title: "Score Bloom", text: "Erreiche 5.000 Punkte Tagesfortschritt.", metric: "score", target: 5000 },
    { id: "combo_25", title: "Clean Combo", text: "Erreiche mindestens eine 25er Combo.", metric: "combo", target: 25, maxMetric: true },
    { id: "survive_90", title: "Steady Hands", text: "Überlebe insgesamt 90 Sekunden.", metric: "seconds", target: 90 },
    { id: "pesttrap_20", title: "Trap Specialist", text: "Fange 20 Pests im Pest Trapper.", metric: "pestTrap", target: 20 },
    { id: "sorter_40", title: "Trim Table", text: "Sortiere 40 Items im Bud Sorter korrekt.", metric: "budSorter", target: 40 },
    { id: "terp_6", title: "Aroma Memory", text: "Finde 6 Terp-Paare im Terp Match.", metric: "terpMatch", target: 6 }
  ];

  const SORTER_ITEMS = [
    { kind: "bud", label: "BUD", icon: "✿", color: "#39FF14", good: true },
    { kind: "seed", label: "SEED", icon: "●", color: "#ffe066", good: true },
    { kind: "terp", label: "TERP", icon: "◆", color: "#00E5FF", good: true },
    { kind: "trash", label: "TRASH", icon: "☣", color: "#ff5b5b", good: false }
  ];

  const SORTER_BINS = [
    { id: "bud", label: "BUDS", hint: "grün" },
    { id: "seed", label: "SEEDS", hint: "gelb" },
    { id: "terp", label: "TERPS", hint: "cyan" },
    { id: "trash", label: "WASTE", hint: "rot" }
  ];

    /**
   * ---------------------------------------------------------------------------
   * TERP MATCH PAIR DEFINITIONS
   * ---------------------------------------------------------------------------
   * Jede Zeile beschreibt genau ein Memory-Paar:
   *
   * - terp:
   *   Sichtbarer Terpen-Name auf der Namenskarte.
   *
   * - note:
   *   Sichtbarer Aroma-/Notenname auf der Aromakarte.
   *
   * - icon:
   *   Fallback-Icon, falls kein PNG geladen werden kann.
   *
   * - img.terp / img.note:
   *   PNG-Dateinamen müssen exakt dem Asset-Pack entsprechen.
   *
   * Wichtig:
   * Die sichtbaren Texte dürfen Umlaute enthalten, z. B. "Süß" oder "Kräuter".
   * Die Bilddateien verwenden die Namen aus dem Asset-Pack; Alias-Fallbacks
   * im Renderer fangen ältere ASCII-Prototypen ab.
   *
   * Gesuchter Asset-Pfad beim Rendern:
   * assets/img/minigame/<img-dateiname>
   *
   * Beispiel:
   * note: "Süß" -> img.note: "suess.png"
   */
  const TERP_PAIRS = [
    { terp: "Pinen", note: "Kiefer", icon: "🌲", img: { terp: "pinen.png", note: "kiefer.png" } },
    { terp: "Limonen", note: "Zitrus", icon: "🍋", img: { terp: "limonen.png", note: "zitrus.png" } },
    { terp: "Caryophyllen", note: "Pfeffer", icon: "🌶️", img: { terp: "caryophyllen.png", note: "pfeffer.png" } },
    { terp: "Linalool", note: "Lavendel", icon: "🪻", img: { terp: "linalool.png", note: "lavendel.png" } },
    { terp: "Myrcen", note: "Erdig", icon: "🍃", img: { terp: "myrcen.png", note: "erdig.png" } },
    { terp: "Humulen", note: "Hopfen", icon: "🌿", img: { terp: "humulen.png", note: "hopfen.png" } },
    { terp: "Terpinolen", note: "Kräuter", icon: "🌱", img: { terp: "terpinolen.png", note: "kräuter.png" } },
    { terp: "Ocimen", note: "Süß", icon: "🍬", img: { terp: "ocimen.png", note: "suess.png" } },
    { terp: "Geraniol", note: "Rose", icon: "🌹", img: { terp: "geraniol.png", note: "rose.png" } },
    { terp: "Bisabolol", note: "Kamille", icon: "🌼", img: { terp: "bisabolol.png", note: "kamille.png" } },
    { terp: "Nerolidol", note: "Holzig", icon: "🪵", img: { terp: "nerolidol.png", note: "holzig.png" } },
    { terp: "Valencen", note: "Orange", icon: "🍊", img: { terp: "valencen.png", note: "orange.png" } },
    { terp: "Eucalyptol", note: "Eukalyptus", icon: "🍃", img: { terp: "eucalyptol.png", note: "eukalyptus.png" } },
    { terp: "Terpineol", note: "Floral", icon: "🌸", img: { terp: "terpineol.png", note: "floral.png" } },
    { terp: "Sabinen", note: "Spicy", icon: "✨", img: { terp: "sabinen.png", note: "spicy.png" } },
    { terp: "Borneol", note: "Kampfer", icon: "💎", img: { terp: "borneol.png", note: "kampfer.png" } },
    { terp: "Citral", note: "Zitronengras", icon: "🌾", img: { terp: "citral.png", note: "zitronengras.png" } },
    { terp: "Pulegon", note: "Minze", icon: "🌿", img: { terp: "pulegon.png", note: "minze.png" } },
    { terp: "Farnesen", note: "Apfel", icon: "🍎", img: { terp: "farnesen.png", note: "apfel.png" } },
    { terp: "Guaiol", note: "Waldig", icon: "🌲", img: { terp: "guaiol.png", note: "waldig.png" } },
    { terp: "Camphen", note: "Tanne", icon: "🌲", img: { terp: "camphen.png", note: "tanne.png" } },
    { terp: "Fenchol", note: "Basilikum", icon: "🌿", img: { terp: "fenchol.png", note: "basilikum.png" } },
    { terp: "Terpinen", note: "Harzig", icon: "💧", img: { terp: "terpinen.png", note: "harzig.png" } },
    { terp: "Cedren", note: "Zedernholz", icon: "🪵", img: { terp: "cedren.png", note: "zedernholz.png" } }
  ];

  global.BCBSDCDailyData = Object.freeze({
    STORE_KEY,
    LEGACY_STORE_KEY,
    DAY_MS,
    PEST_DURATION,
    SORTER_DURATION,
    TERP_DURATION,
    SPIN_DURATION,
    TAU,
    DAILY_UI_VERSION,
    DAILY_BALANCE_VERSION,
    DAILY_REWARD_CURVES,
    BUD_SORTER_ENABLED,
    TERP_MATCH_PAIR_COUNT,
    TERP_SKIN_LANDSCAPE,
    TERP_SKIN_PORTRAIT,
    TERP_SKIN_BG,
    TERP_CARD_BACK,
    MINIGAME_BACK_BUTTON,
    MINIGAME_START_BUTTON,
    MINIGAME_LOCKED_BUTTON,
    DAILY_SPIN_TITLE,
    SPIN_BG_LANDSCAPE,
    SPIN_BG_PORTRAIT,
    SPIN_WHEEL_SKIN,
    PEST_BG_LANDSCAPE,
    PEST_BG_PORTRAIT,
    PEST_BUTTONS_LANDSCAPE,
    PEST_BUTTONS_PORTRAIT,
    TERP_BUTTONS_LANDSCAPE,
    TERP_BUTTONS_PORTRAIT,
    PEST_ITEM_SPRITES,
    REWARDS,
    QUEST_POOL,
    SORTER_ITEMS,
    SORTER_BINS,
    TERP_PAIRS
  });
})(window);
