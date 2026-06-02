// audio/music.js
(function (global) {
  "use strict";
  const BudCatcherAudioEngine = global.BudCatcherAudioEngine;
  if (!BudCatcherAudioEngine) throw new Error("audio/audio.js must be loaded before audio/music.js");

BudCatcherAudioEngine.prototype.initMusicState = function initMusicState() {
  const CONFIG = global.CONFIG || global.BCBSDC_CONFIG || {};
  const defaultBgmTracks = {
    beat1: "arcadeslow1",
    levelbegin: "arcadeslow1",
    arcadeslow1: "arcadeslow1",
    arcadeslow2: "arcadeslow2",
    beat2: "arcademid1",
    levelmid: "arcademid1",
    arcademid1: "arcademid1",
    arcademid2: "arcademid2",
    levelhigh: "arcadefast1",
    arcadefast1: "arcadefast1",
    arcadefast2: "arcadefast2",
    arcadefast3: "arcadefast3",
    arcadefast4: "arcadefast4",
    boss1: "boss1",
    boss2: "boss2",
    boss3: "boss3",
    boss4: "boss4",
    boss5: "boss5",
    beat5: "beat5",
    intro: "beat5",
    menu2: "menu2",
    menu4: "menu4",
    titlesong: "titlesong"
  };

  this.musicMuted = false;
  this.defaultBgmTrack = String(CONFIG.AUDIO_DEFAULT_MUSIC_FALLBACK || "arcadeslow1").trim() || "arcadeslow1";
  this.bgmTracks = Object.assign({}, defaultBgmTracks, CONFIG.AUDIO_BGM_TRACKS || {});
  this.menuMusicPool = Array.isArray(CONFIG.AUDIO_MENU_MUSIC_POOL) && CONFIG.AUDIO_MENU_MUSIC_POOL.length
    ? CONFIG.AUDIO_MENU_MUSIC_POOL.map((track) => this.normalizeBgmKey(track)).filter(Boolean)
    : ["beat5"];

  this.bgmElements = new Map();
  this.bgmAvailability = new Map();
  this.activeBgmKey = this.defaultBgmTrack;
  this.activeBgmEl = null;
  this.musicAvailability = { beat1: true, beat2: true, intro: true };
  this.activeBeat = "beat1";
  this.trackSwitching = false;
  this.trackSwitchToken = 0;
  this.bgmOsc = null;
  this.bgmGain = null;
  this.introMusicEl = this.getOrCreateBgmElement(this.menuMusicPool[0] || "beat5");
};
BudCatcherAudioEngine.prototype.normalizeBgmKey = function normalizeBgmKey(track = "arcadeslow1") {
    const fallback = this.defaultBgmTrack || "arcadeslow1";
    const raw = String(track || fallback).trim().toLowerCase();
    return this.bgmTracks[raw] || raw || fallback;
  };
BudCatcherAudioEngine.prototype.pickMenuBgmTrack = function pickMenuBgmTrack() {
    const pool = Array.isArray(this.menuMusicPool) && this.menuMusicPool.length ? this.menuMusicPool : ["beat5"];
    const available = pool.filter((track) => this.isBgmAvailable(track));
    const candidates = available.length ? available : pool;
    return candidates[Math.floor(Math.random() * candidates.length)] || "beat5";
  };
BudCatcherAudioEngine.prototype.isMenuBgmTrack = function isMenuBgmTrack(track) {
    const key = this.normalizeBgmKey(track);
    const pool = Array.isArray(this.menuMusicPool) ? this.menuMusicPool : ["beat5"];
    return pool.includes(key);
  };
BudCatcherAudioEngine.prototype.getOrCreateBgmElement = function getOrCreateBgmElement(track = "arcadeslow1") {
    const key = this.normalizeBgmKey(track);

    if (this.bgmElements.has(key)) {
      return this.bgmElements.get(key);
    }

    const el = new Audio(`assets/audio/${key}.mp3`);
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;

    this.bgmAvailability.set(key, true);
    el.addEventListener("error", () => {
      this.bgmAvailability.set(key, false);

      if (key === "arcadeslow1") this.musicAvailability.beat1 = false;
      if (key === "arcademid1") this.musicAvailability.beat2 = false;
      if (key === "beat5") this.musicAvailability.intro = false;
    });

    this.bgmElements.set(key, el);
    return el;
  };
BudCatcherAudioEngine.prototype.isBgmAvailable = function isBgmAvailable(track) {
    const key = this.normalizeBgmKey(track);
    return this.bgmAvailability.get(key) !== false;
  };
BudCatcherAudioEngine.prototype.updateLegacyBeatState = function updateLegacyBeatState(key) {
    if (key === "arcadeslow1" || key === "arcadeslow2") {
      this.activeBeat = "beat1";
    } else if (key === "arcademid1" || key === "arcademid2" || key.startsWith("arcadefast")) {
      this.activeBeat = "beat2";
    }
  };
BudCatcherAudioEngine.prototype.isBeatAvailable = function isBeatAvailable(beat) {
    const key = beat === "beat2" ? "arcademid1" : "arcadeslow1";
    return this.isBgmAvailable(key);
  };
BudCatcherAudioEngine.prototype.getBeatElement = function getBeatElement(beat) {
    return this.getOrCreateBgmElement(beat === "beat2" ? "arcademid1" : "arcadeslow1");
  };
BudCatcherAudioEngine.prototype.resolvePreferredBeat = function resolvePreferredBeat(requestedBeat = "beat1") {
    const wanted = requestedBeat === "beat2" ? "beat2" : "beat1";
    if (this.isBeatAvailable(wanted)) return wanted;
    if (wanted === "beat1" && this.isBeatAvailable("beat2")) return "beat2";
    if (wanted === "beat2" && this.isBeatAvailable("beat1")) return "beat1";
    return null;
  };
BudCatcherAudioEngine.prototype.startBGM = async function startBGM(track = "arcadeslow1") {
    return this.setBgmTrack(track || "arcadeslow1", { immediate: true });
  };
BudCatcherAudioEngine.prototype.getCurrentMenuBgmKey = function getCurrentMenuBgmKey() {
    for (const [key, el] of this.bgmElements || []) {
      if (this.isMenuBgmTrack(key) && el && !el.paused) return key;
    }
    if (this.activeBgmKey && this.isMenuBgmTrack(this.activeBgmKey)) return this.activeBgmKey;
    return "";
  };
BudCatcherAudioEngine.prototype.startIntroBGM = async function startIntroBGM() {
    const audioReady = await this.unlockFromUserGesture({ requireGesture: true });
    if (!audioReady && this._isTouchAudioDevice?.()) return false;

    const introKey = this.getCurrentMenuBgmKey?.() || this.pickMenuBgmTrack();
    const intro = this.getOrCreateBgmElement(introKey);

    for (const [key, el] of this.bgmElements) {
      if (key !== introKey && !el.paused) {
        el.pause();
        el.volume = 0;
      }
    }

    if (!this.isBgmAvailable(introKey)) {
      await this.startBGM(this.defaultBgmTrack || "arcadeslow1");
      return;
    }

    this.stopFallbackDrone();

    if (!intro.paused) return;

    try {
      this.activeBgmKey = introKey;
      this.activeBgmEl = intro;
      this.introMusicEl = intro;
      intro.currentTime = intro.currentTime || 0;
      intro.volume = (this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume));
      await intro.play();
    } catch (_) {
      await this.startBGM(this.defaultBgmTrack || "arcadeslow1");
    }
  };
BudCatcherAudioEngine.prototype.stopIntroBGM = function stopIntroBGM() {
    for (const [key, el] of this.bgmElements) {
      if (this.isMenuBgmTrack(key) && !el.paused) {
        el.pause();
        el.volume = 0;
      }
    }
  };
BudCatcherAudioEngine.prototype.stopBGM = function stopBGM() {
    for (const el of this.bgmElements.values()) {
      if (!el.paused) el.pause();
      el.volume = 0;
    }
    this.stopFallbackDrone();
    this.activeBgmEl = null;
  };
BudCatcherAudioEngine.prototype.startFallbackDrone = function startFallbackDrone() {
    if (!this.ctx || this.bgmOsc) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.value = 92;
    gain.gain.value = (this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume)) * 0.04;
    osc.connect(gain).connect(this.ctx.destination);
    osc.start();

    this.bgmOsc = osc;
    this.bgmGain = gain;
  };
BudCatcherAudioEngine.prototype.stopFallbackDrone = function stopFallbackDrone() {
    if (this.bgmOsc) {
      this.bgmOsc.stop();
      this.bgmOsc.disconnect();
      this.bgmOsc = null;
    }

    if (this.bgmGain) {
      this.bgmGain.disconnect();
      this.bgmGain = null;
    }
  };
BudCatcherAudioEngine.prototype.setBgmTrack = async function setBgmTrack(track = "arcadeslow1", opts = {}) {
    const nextKey = this.normalizeBgmKey(track);

    if (this.isMenuBgmTrack(nextKey)) {
      return this.startIntroBGM();
    }

    const audioReady = await this.unlockFromUserGesture({ requireGesture: true });
    if (!audioReady && this._isTouchAudioDevice?.()) return false;

    if (this.trackSwitching && !opts.force) return;

    const next = this.getOrCreateBgmElement(nextKey);

    if (!this.isBgmAvailable(nextKey)) {
      this.startFallbackDrone();
      return;
    }

    this.stopFallbackDrone();

    this.stopIntroBGM();

    if (nextKey === this.activeBgmKey && next && !next.paused) {
      next.volume = (this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume));
      return;
    }

    const from = this.activeBgmEl;
    this.activeBgmKey = nextKey;
    this.activeBgmEl = next;
    this.updateLegacyBeatState(nextKey);

    try {
      next.currentTime = next.currentTime || 0;
      next.volume = opts.immediate ? ((this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume))) : 0;
      if (next.paused) await next.play();
    } catch (_) {
      this.startFallbackDrone();
      return;
    }

    if (!from || from === next || opts.immediate) {
      if (from && from !== next) {
        from.pause();
        from.volume = 0;
      }
      next.volume = (this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume));
      return;
    }

    this.trackSwitching = true;
    const token = ++this.trackSwitchToken;

    try {
      const dur = Math.max(120, Math.min(8000, Number(opts.fadeMs ?? 480) || 480));
      const steps = Math.max(6, Math.min(48, Math.round(dur / 40)));

      for (let i = 0; i <= steps; i += 1) {
        if (token !== this.trackSwitchToken) return;

        const t = i / steps;
        const eased = t * t * (3 - 2 * t);
        const vol = (this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume));

        next.volume = vol * eased;
        from.volume = vol * (1 - eased);

        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, dur / steps));
      }

      from.pause();
      from.volume = 0;
      next.volume = (this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume));
    } finally {
      this.trackSwitching = false;
    }
  };
BudCatcherAudioEngine.prototype.toggleMusicMute = function toggleMusicMute() {
    this.musicMuted = !this.musicMuted;

    for (const el of this.bgmElements.values()) {
      el.muted = this.musicMuted;
    }

    this.setMusicVolume(this.musicVolume);
    return this.musicMuted;
  };
})(window);
