/**
 * js/data/content.js
 * -----------------------------------------------------------------------------
 * Text-, Lore- und Microcopy-Katalog.
 *
 * Asset-Manifest und adaptive Background-Kandidaten wurden in Phase 6 nach
 * `assets.js` verschoben. Dadurch bleibt dieses Modul auf spielinterne Texte,
 * Run-Kommentare und UI-Microcopy konzentriert.
 */
window.GameContent = window.GameContent || {};


window.GameContent.oneMoreRun = {
  scoreClose: [
    "DU WARST 2 KILLS VOM REKORD ENTFERNT",
    "NUR +3 SCORE ZUM BESTEN RUN",
    "98% DEINES BESTS ERREICHT",
    "FAST NEUER HIGHSCORE",
    "NUR EIN WAVE MEHR GEFEHLT",
    "DU WARST SO NAH DRAN",
    "REKORD VERPASST UM 1 HIT",
    "+12 SCORE UND ES WÄRE DEIN BESTER RUN",
    "NUR 0.3 SEKUNDEN MEHR",
    "EIN PERFEKTER MOVE HÄTTE GEREICHT"
  ],

  comboClose: [
    "COMBO BEST: {combo} (REKORD: {record})",
    "NUR 1 TREFFER FEHLTE ZUR MAX COMBO",
    "COMBO ABGEBROCHEN – FAST PERFEKT",
    "DU HATTEST DEN FLOW",
    "EIN FEHLER ZU VIEL",
    "DAS WAR FAST FLAWLESS",
    "KOMBO GEBROCHEN IM LETZTEN MOMENT",
    "PERFEKTION VERPASST",
    "DU WARST IM ZONE MODE",
    "NOCH EIN HIT UND ES WÄRE DEIN BESTER"
  ],

  death: [
    "DU HAST ZU FRÜH AUFGEGEBEN",
    "DAS WAR RETTUNGSMÖGLICH",
    "EIN DODGE HÄTTE GEREICHT",
    "DU HATTEST DIE KONTROLLE",
    "DAS WAR KEIN PECH",
    "DU KANNST DAS BESSER",
    "DER RUN WAR NOCH NICHT VORBEI",
    "EIN SCHRITT ZU SPÄT",
    "DAS WAR DEIN FEHLER",
    "NOCHMAL UND DU PACKST ES"
  ],

  pressure: [
    "DU WEISST, DASS DU DAS KANNST",
    "DAS WAR DEIN RUN",
    "NOCH EIN VERSUCH",
    "DU BIST WARM",
    "NICHT JETZT STOPPEN",
    "JETZT BIST DU DRIN",
    "DU HAST DEN RHYTHMUS",
    "BLEIB IM FLOW",
    "DAS WAR KEIN ZUFALL",
    "DU WARST BESSER ALS SONST"
  ],

  progress: [
    "NOCH EIN RUN ZUM LEVEL UP",
    "90% ZUM NÄCHSTEN LEVEL",
    "EIN RUN BIS ZUM UNLOCK",
    "FAST NEUE WAFFE FREIGESCHALTET",
    "NUR 5 SEEDS FEHLEN",
    "NOCH EIN RUN → UPGRADE",
    "DU BIST KURZ VOR DEM BOOST",
    "LEVEL UP IN REICHWEITE",
    "FAST NEUER SKILL SLOT",
    "NOCH EIN RUN UND DU WIRST STÄRKER"
  ]
};

window.GameContent.skillChecks = {
  survival: [
    "SURVIVE 5 SECONDS",
    "HOLD THE LINE",
    "STAY ALIVE",
    "NO ESCAPE",
    "LAST STAND",
    "DON’T MOVE",
    "ZERO HIT WINDOW",
    "PRESSURE MODE",
    "DODGE OR DIE",
    "STAY FOCUSED"
  ],

  precision: [
    "PERFECT DODGE",
    "CENTER LOCK",
    "LEFT RIGHT MASTER",
    "PRECISION RUN",
    "EDGE CONTROL",
    "STAY IN LANE",
    "PERFECT POSITION",
    "ZERO OVERSTEP",
    "CLEAN MOVEMENT",
    "NO DRIFT"
  ],

  collection: [
    "COLLECT ALL",
    "GREED MODE",
    "NO DROP LEFT",
    "FULL HARVEST",
    "MAX PICKUP",
    "CLEAN SWEEP",
    "ALL OR NOTHING",
    "PERFECT GATHER",
    "ZERO MISS",
    "CATCH THEM ALL"
  ],

  combat: [
    "NO MISS",
    "FULL ELIMINATION",
    "CLEAR THE FIELD",
    "PRECISION FIRE",
    "HEADHUNTER",
    "KILL STREAK",
    "ZERO WASTE",
    "TARGET LOCK",
    "RAPID STRIKE",
    "OVERKILL MODE"
  ],

  challenge: [
    "NO DAMAGE",
    "ONE LIFE ONLY",
    "HITLESS RUN",
    "PERFECTION MODE",
    "GODLIKE",
    "FLAWLESS",
    "MASTER TEST",
    "SKILL PROOF",
    "ELITE MODE",
    "SHOW CONTROL"
  ],

  theme: [
    "HARVEST OR DIE",
    "PURE CANOPY CONTROL",
    "SCROG MASTER",
    "BUD STORM",
    "INFERNO MODE",
    "CLEAN GROW",
    "ZERO CONTAMINATION"
  ]
};

window.GameContent.splashEvents = {
  pests: [
    "THRIPSE INFESTATION",
    "SPIDER MITE ALERT",
    "WHITEFLY SWARM",
    "APHID INVASION",
    "FUNGUS GNATS",
    "PEST OUTBREAK",
    "INFESTATION WAVE",
    "PARASITE SURGE",
    "BIO THREAT",
    "CONTAMINATION ALERT"
  ],

  harvest: [
    "BUD STORM",
    "HARVEST RUSH",
    "CANOPY OVERFLOW",
    "MASSIVE GROWTH",
    "TERPENE BURST",
    "RESIN FLOOD",
    "SUPER BLOOM",
    "OVERGROWN ZONE",
    "HARVEST MODE",
    "PURE CANOPY"
  ],

  tech: [
    "UV OVERLOAD",
    "LASER OVERDRIVE",
    "ENERGY SPIKE",
    "SYSTEM BOOST",
    "OVERCHARGE ACTIVE",
    "REACTOR SURGE",
    "SIGNAL BURST",
    "PLASMA MODE",
    "NANO SWARM",
    "POWER MAXED"
  ],

  drones: [
    "DRONE SWARM",
    "DEFENSE GRID",
    "SUPPORT DEPLOYED",
    "AUTO DEFENSE ACTIVE",
    "ATTACK DRONES ONLINE",
    "SWARM CONTROL",
    "DRONE OVERWATCH",
    "TACTICAL SUPPORT",
    "DEFENSE MODE",
    "DRONE MATRIX"
  ],

  danger: [
    "DANGER ZONE",
    "CRITICAL STATE",
    "OVERLOAD WARNING",
    "CHAOS PHASE",
    "MAX PRESSURE",
    "NO SAFE SPACE",
    "FINAL PUSH",
    "BREAK POINT",
    "SURVIVAL MODE",
    "INFERNO ACTIVE"
  ],

  highImpact: [
    "INFERNO MODE",
    "REALITY BREAK",
    "SYSTEM FAILURE",
    "CORE MELTDOWN",
    "TIME DISTORTION"
  ],

  phaseBudRain: [
    "BUD RAIN!",
    "CANOPY RAIN!",
    "BUD FLOOD!"
  ],

  phaseHeavyDrop: [
    "HEAVY DROP!",
    "HEAVY DROP PHASE!",
    "DENSE DROP ZONE!"
  ],

  phaseInvisibleDrops: [
    "INVISIBLE DROPS!",
    "GHOST DROPS!",
    "WATCH THE VOID!"
  ],

  phaseGlitchDrops: [
    "GLITCH DROPS!",
    "CHAOS DROPS!",
    "GLITCH PHASE!"
  ],

  phaseGoldenRush: [
    "GOLDEN RUSH!",
    "GOLDEN CANOPY!"
  ],

  phaseBudTornado: [
    "BUD TORNADO!",
    "SWIRL HARVEST!"
  ],

  phaseWindShift: [
    "WIND SHIFT!",
    "AURA WIND!"
  ],

  dropVanish: [
    "ZU LANGSAM!",
    "DROP WEG!"
  ],

  dropDeflect: [
    "WIND HAT GEKLAUT!",
    "ABGETRIEBEN!"
  ],

  dropClean: [
    "SAUBER GELÖSCHT!",
    "PEST WEG!"
  ],

  dropMini: [
    "MINI DROP!",
    "KLEIN, ABER FRECH!"
  ],

  dropInvisible: [
    "INVISIBLE DROP!",
    "GHOST DROP!",
    "WO WAR DER?!"
  ],

  dropFast: [
    "SPEED DROP!",
    "FANG MICH DOCH!"
  ],

  dropMega: [
    "MEGA DROP!",
    "DICKER FANG!"
  ],

  dropHeavy: [
    "HEAVY DROP!",
    "SCHWERER DROP!"
  ],

  dropGlitch: [
    "GLITCH DROP!",
    "CHAOS DROP!"
  ],

  enemyMini: [
    "MINI ENEMY!",
    "SMALL PEST!"
  ],

  enemyFast: [
    "FAST ENEMY!",
    "SPEED PEST!"
  ],

  enemyMega: [
    "HEAVY ENEMY!",
    "RED THREAT!",
    "MEGA PEST!"
  ]
};

window.Content = window.Content || {};
window.Content.text = window.Content.text || {};
window.Content.text.oneMoreRun = window.GameContent.oneMoreRun;
window.Content.text.skillChecks = window.GameContent.skillChecks;
window.Content.text.splashEvents = window.GameContent.splashEvents;

window.ContentUtils = {
  pick(arr) {
    if (!arr || !arr.length) return "";
    return arr[(Math.random() * arr.length) | 0];
  },

  format(str, vars = {}) {
    return str.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  }
};
