/**
 * core/app-state.js
 * Zentraler App-State, aus game/game.js extrahiert.
 */
(function (global) {
  "use strict";

  function createBCBSDCAppState() {
    return {
  // Startzustand.
  scene: Scenes.INTRO,

  /**
   * Globaler Gameplay-Zeitfaktor.
   *
   * 1.00 = normale Geschwindigkeit.
   * 0.35 = Slow-Motion durch UV-Laser-Time-Slow.
   *
   * Renderer, Audio und Debug laufen weiter mit echter Zeit; nur die Gameplay-
   * Simulation bekommt den daraus berechneten gameDt.
   */
  timeScale: 1,

  // Geladene Bildassets aus Content.manifest.images.
  assets: {},

  // Intro-/Loading-State.
  loadingProgress: 0,
  readyToStart: false,
  loadStartTs: 0,
  lastTs: 0,

  // Fehlertext für Scenes.ERROR.
  errorMessage: "",

  // Aktiver Spielmodus, z. B. "arcade" oder "campaign".
  gameMode: "",

  // Konkrete Campaign-Mission; getrennt von scene/gameMode.
  campaignLevel: 1,

  // Wird false, sobald initialize() erfolgreich durch ist.
  isInitializing: true,

  // Wird true, wenn im GameScreen "Click to Play" bestätigt wurde.
  gameplayStarted: false,

  /**
   * Menü-State.
   * selectedMain = Hauptmenüpunkt.
   * selectedSub = Unterpunkt, z. B. Arcade.
   */
  menu: {
    selectedMain: "",
    selectedSub: ""
  },

  /**
   * Pointer-/Hover-State.
   * hoverId = aktuell getroffene UI-Hitbox.
   * downId = UI-Hitbox beim PointerDown; verhindert Fehlklicks bei Drag.
   */
  pointer: {
    hoverId: "",
    downId: "",
    x: 0,
    y: 0
  },

  // Vorherige Scene für Musik-/Transition-Erkennung.
  prevScene: "intro",

  /**
   * Allgemeiner Laufzeit-State.
   * time wird in ms geführt und vom Renderer für Animationen benutzt.
   */
  state: {
    time: 0,

    /**
     * pointerX ist der geglättete Ziel-Follower.
     * Maus/Tastatur setzen targetX, nicht direkt net.x.
     */
    pointerX: 0,

    /**
     * meshLag erzeugt sichtbares Netz-Nachschwingen im Pod.
     */
    meshLag: 0,

    /**
     * Verhindert Drift vor der ersten aktiven Eingabe.
     */
    hasPointerInput: false  },

  /**
   * Geräteerkennung.
   * Wird für Steuerfeeling und Layout genutzt.
   */
  device: {
    isTouch: false,
    isMobile: false,
    isPortrait: false,
    isLandscape: true,
    viewportW: 0,
    viewportH: 0,
    dpr: 1,
    screen: "desktop"
  },

  /**
   * Touch-Hilfsstate.
   * Aktuell hauptsächlich für Mobile-Erkennung/Drag vorbereitet.
   */
  touch: {    active: false,    lastX: 0  },

  /**
   * Player-Pod / ScroG-Netz.
   *
   * Wichtig:
   * - x wird niemals direkt durch Input verändert.
   * - input.targetX -> state.pointerX -> net.x.
   * - net.vx wird aus Positionsdelta berechnet.
   * - angle entsteht aus net.vx.
   */
  net: {
    x: 480,    y: 530,
    w: 112,    h: 24,
    vx: 0,    angle: 0,    angVel: 0,

    /**
     * Basisgeschwindigkeit für Tastatursteuerung.
     * Ziel: ca. 1 Sekunde von Rand zu Rand.
     */
    speed: 2200
  },
  
    /**
   * Aktuelle Gameplay-Spielfläche.
   * Wird pro Frame aus GAME_TUNING.playRectInset und Renderer/Layout-Größe berechnet.
   * Systems nutzt diesen Wert, statt einen freien globalen playRect-Namen zu erwarten.
   */
  playRect: {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    left: 0,
    top: 0,
    right: 0,
    bottom: 0
  },

  /**
   * Eingabe-State.
   * targetX ist der einzige Positionssteuerwert für Maus, Touch und Tastatur.
   */
  input: {    targetX: 0,    velocity: 0,    left: false,    right: false,

    /**
     * Key-State als Objekt.
     * Beispiel: keys.ArrowLeft = true.
     */
    keys: {}
  },

  /**
   * Persistente Spiel-Einstellungen.
   * Werte liegen bewusst im App-State, damit Renderer, Input, Audio und GameLoop
   * dieselbe Quelle nutzen.
   */
  settings: {
    audio: { master: 0.85, music: 0.70, sfx: 0.80 },
    video: { effects: 0.85, dpr: 1.0, menuFx: 1, vfxQuality: "auto", fxQuality: "auto", renderProfile: "auto" },
    controls: { keyboardSpeed: 1.0, mouseSpeed: 1.0, gamepadSpeed: 1.0, selectedGamepadIndex: -1 }
  },

  connectedGamepads: [],

  /**
   * UI-Hitboxen.
   * Werden vom Renderer gesetzt und von updateHover/onPointerUp ausgewertet.
   */
  ui: {
    gameStartButton: { x: 0, y: 0, w: 0, h: 0 },
    gameOverRestart: { x: 0, y: 0, w: 0, h: 0 },
    gameOverMenu: { x: 0, y: 0, w: 0, h: 0 },
    pauseResume: { x: 0, y: 0, w: 0, h: 0 },
    pauseRestart: { x: 0, y: 0, w: 0, h: 0 },
    pauseMenu: { x: 0, y: 0, w: 0, h: 0 }
  },

  /**
   * Run-State für Arcade-Spielablauf.
   */
  run: {
    active: false,    paused: false,    gameOver: false,
    elapsed: 0,
    level: 1,
    difficulty: 1,
    scoreBuds: 0,    scoreKills: 0,    scoreTotal: 0,
    combo: 0,    comboMax: 0,    comboTimer: 0,    lives: 3,
    maxLives: 5,
    spawnTimer: 0,    enemySpawnTimer: 0,    shotTimer: 0,    eventTimer: 0,
    nextLevelAt: 30,
    runSeed: Date.now()
  },

  /**
   * FX-State.
   * Rein visuelle Effekte, keine eigentliche Spielmechanik.
   */
  fx: {
	  impacts: [],
	  particles: [],
	  shockwaves: [],
	  floatTexts: [],
	  flashes: [],
	  trails: [],
	  screenShake: 0,
	  chroma: 0,
	  blur: 0,
/**
 * Slow-Motion / UV-Laser-Time-Slow.
 *
 * Wichtig:
 * timeSlow ist ab jetzt ein Objekt, kein Zahlenwert mehr.
 *
 * active:
 * true, solange der Effekt laufen soll.
 *
 * startedAt / until:
 * echte Zeitstempel aus performance.now().
 * Dadurch läuft der Effekt exakt 10 Sekunden Echtzeit,
 * unabhängig davon, ob das Gameplay verlangsamt wird.
 *
 * scale:
 * Multiplikator für Gameplay-Zeit.
 * 0.35 bedeutet: Gameplay läuft mit 35 % Geschwindigkeit.
 *
 * intensity:
 * Render-Intensität für UV-Overlay/Fade.
 */
timeSlow: {
  active: false,
  startedAt: 0,
  until: 0,
  durationMs: 10000,
  scale: 0.35,
  intensity: 0
},

/**
 * Kompatibilitätswert für Renderer/FX,
 * falls ältere Renderfunktionen noch app.fx.timeSlowIntensity lesen.
 */
  timeSlowIntensity: 0},

  /**
   * Combat-/Gameplay-Objekte.
   */
  combat: {
    projectiles: [],
    impacts: [],
    particles: [],
    drones: [],
    enemies: [],
    drops: [],
    weaponLevel: 0,
    shield: 0,
    shieldPower: 1,
    shieldCracks: 0,
    shieldHitFx: [],
    weaponTransform: 0,
    activeBuffs: {
      vacMag: 0,
      pestcontrol: 0,
      rapidFire: 0,
      weaponBoost: 0,
      systemClean: 0
    }
  },

  /**
   * Offscreen-/Buffer-Canvas-Platzhalter.
   * Diese werden nur verwendet, wenn renderer.js sie aktiv erzeugt.
   */
  buffers: {
    background: null,
    hudFrame: null,
    uiSkin: null,
    spriteAtlas: null,
    fx: null
  },
  
  // 🔥 NEU: PROFILE SYSTEM
  profileScrollY: 0,
  selectedProfile: null,
  profileInputName: "",
  profileInputActive: false,
  profiles: [],
  accountInputActive: "",
  accountDialog: {
    mode: "",
    email: "",
    password: "",
    identifier: "",
    code: "",
    message: "",
    error: "",
    pending: false,
    resendAt: 0
  },

  // optional (empfohlen)
  pendingGameMode: "",
  profile: null,   // aktives Profil (local slot)
  player: null     // server-sync Player-Daten
};
  }

  global.createBCBSDCAppState = createBCBSDCAppState;
  global.BCBSDCAppState = global.BCBSDCAppState || createBCBSDCAppState();
  global.BCB = global.BCB || {};
  global.BCB.core = global.BCB.core || {};
  global.BCB.core.appState = global.BCBSDCAppState;
})(window);
