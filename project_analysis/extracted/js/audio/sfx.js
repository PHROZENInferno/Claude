// audio/sfx.js
(function (global) {
  "use strict";
  const BudCatcherAudioEngine = global.BudCatcherAudioEngine;
  if (!BudCatcherAudioEngine) throw new Error("audio/audio.js must be loaded before audio/sfx.js");

BudCatcherAudioEngine.prototype.initSfxState = function initSfxState() {
  const CONFIG = global.CONFIG || global.BCBSDC_CONFIG || {};

  this.sfxVolume = 0.8;
  this.sfxBusTrim = Math.max(0.05, Math.min(1.5, Number(CONFIG.AUDIO_SFX_BUS_TRIM ?? this.sfxBusTrim ?? 1.0)));
  this.sfxGain = null;
  this.activeSfxElements = new Set();
  this.activeMediaElements ||= new Set();
  this.sfxBufferCache = new Map();
  this.audioSpriteBufferCache = new Map();
  this.audioSpriteManifest = CONFIG.AUDIO_SFX_SPRITES || CONFIG.AUDIO_SPRITE_MANIFEST || null;
  this.audioSpritesEnabled = this.audioSpriteManifest?.enabled === true || this.audioSpriteManifest?.disabled === false;
  this.missingSfxKeys = new Set();
  this.pendingSfxQueue = [];
  this.mediaSfxPreloadCache = new Map();
  this.loopingSfxElements = new Map();
  this.pendingSfxQueueLimit = Math.max(1, Number(CONFIG.AUDIO_PENDING_SFX_QUEUE_LIMIT) || 8);
  this.pendingSfxMaxAgeMs = Math.max(0, Number(CONFIG.AUDIO_PENDING_SFX_MAX_AGE_MS) || 3500);
  this.uiSfx = Object.assign({
    hover: "click1",
    click: "collect2"
  }, CONFIG.AUDIO_UI_SFX || {});
  this.lastUiHoverSoundAt = 0;
  this.uiHoverCooldownMs = Math.max(0, Number(CONFIG.AUDIO_UI_HOVER_COOLDOWN_MS) || 45);
};
BudCatcherAudioEngine.prototype.playUiHover = async function playUiHover() {
    const now = performance.now();

    if (now - this.lastUiHoverSoundAt < this.uiHoverCooldownMs) {
      return;
    }

    this.lastUiHoverSoundAt = now;

    return this.playSFX(this.uiSfx.hover, {
      volume: 0.75,
      playbackRate: 1
    });
  };
BudCatcherAudioEngine.prototype.playUiClick = async function playUiClick() {
    return this.playSFX(this.uiSfx.click, {
      volume: 0.9,
      playbackRate: 1
    });
  };
BudCatcherAudioEngine.prototype.normalizeSfxKey = function normalizeSfxKey(name) {
    const raw = String(name || "").trim();
    if (!raw) return "";
    const file = raw.split(/[\/]/).pop() || raw;
    return file.replace(/\.(mp3|wav|ogg)$/i, "").trim();
  };
BudCatcherAudioEngine.prototype.pickRandomSFXKey = function pickRandomSFXKey(keys) {
    const list = Array.isArray(keys) ? keys.map((item) => this.normalizeSfxKey(item)).filter(Boolean) : [];
    if (!list.length) return "";
    return list[Math.floor(Math.random() * list.length)] || list[0];
  };
BudCatcherAudioEngine.prototype.playRandomSFX = function playRandomSFX(keys, opts = {}) {
    const key = this.pickRandomSFXKey(keys);
    if (!key) return null;
    return this.playSFX(key, opts);
  };
BudCatcherAudioEngine.prototype.resolveSfxSource = function resolveSfxSource(nameOrSrc) {
    const raw = String(nameOrSrc || "").trim();
    if (!raw) return "";
    if (/^(?:https?:|data:|blob:)/i.test(raw) || /[\/]assets[\/]audio[\/]/i.test(raw) || /\.(?:mp3|wav|ogg)(?:[?#]|$)/i.test(raw)) {
      return raw;
    }
    const key = this.normalizeSfxKey(raw);
    return key ? `assets/audio/${key}.mp3` : "";
  };
BudCatcherAudioEngine.prototype._isTouchAudioDevice = function _isTouchAudioDevice() {
    return !!((navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window);
  };

BudCatcherAudioEngine.prototype.queuePendingSFX = function queuePendingSFX(key, opts = {}) {
    this.pendingSfxQueue ||= [];
    this.pendingSfxQueue.push({ key, opts: Object.assign({}, opts), queuedAt: performance.now() });
    const limit = this.pendingSfxQueueLimit || 8;
    if (this.pendingSfxQueue.length > limit) this.pendingSfxQueue.splice(0, this.pendingSfxQueue.length - limit);
  };

BudCatcherAudioEngine.prototype.flushPendingSFX = function flushPendingSFX() {
    const queue = this.pendingSfxQueue || [];
    this.pendingSfxQueue = [];
    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i];
      if (performance.now() - item.queuedAt > (this.pendingSfxMaxAgeMs || 3500)) continue;
      this.playSFX(item.key, Object.assign({}, item.opts, { __fromQueue: true })).catch(() => {});
    }
  };

BudCatcherAudioEngine.prototype.normalizeAudioSpriteMap = function normalizeAudioSpriteMap(manifest) {
    const entries = new Map();
    const raw = manifest && typeof manifest === "object" ? manifest : null;
    if (!raw || raw.enabled !== true || raw.disabled === true) return entries;
    const defaultSrc = String(raw?.src || raw?.url || raw?.file || "").trim();
    const sourceMap = raw?.sprites || raw?.map || raw?.entries || raw?.sounds || raw || {};
    Object.keys(sourceMap || {}).forEach((name) => {
      if (["src", "url", "file", "sprites", "map", "entries", "sounds"].includes(name)) return;
      const value = sourceMap[name];
      const src = String(value?.src || value?.url || defaultSrc || "").trim();
      const start = Array.isArray(value) ? Number(value[0]) : Number(value?.start ?? value?.offset ?? 0);
      const duration = Array.isArray(value) ? Number(value[1]) : Number(value?.duration ?? value?.dur ?? value?.length ?? 0);
      const key = this.normalizeSfxKey ? this.normalizeSfxKey(name) : String(name || "").trim();
      if (key && src && Number.isFinite(start) && Number.isFinite(duration) && duration > 0) {
        entries.set(key, { src, start: Math.max(0, start), duration: Math.max(0.001, duration) });
      }
    });
    return entries;
  };

BudCatcherAudioEngine.prototype.audioSpriteEntries = function audioSpriteEntries() {
    if (!this._audioSpriteEntries) this._audioSpriteEntries = this.normalizeAudioSpriteMap(this.audioSpriteManifest);
    return this._audioSpriteEntries;
  };

BudCatcherAudioEngine.prototype.resolveAudioSpriteEntry = function resolveAudioSpriteEntry(key) {
    return this.audioSpriteEntries?.().get(this.normalizeSfxKey ? this.normalizeSfxKey(key) : String(key || "").trim()) || null;
  };

BudCatcherAudioEngine.prototype.decodeAudioSpriteBuffer = async function decodeAudioSpriteBuffer(src) {
    if (!this.ctx || !src) return null;
    this.audioSpriteBufferCache ||= new Map();
    let buffer = this.audioSpriteBufferCache.get(src);
    if (buffer) return buffer;
    const promise = fetch(src, { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`audio sprite missing: ${src}`);
        return response.arrayBuffer();
      })
      .then(async (arrayBuffer) => {
        await window.BCB?.boot?.preload?.yieldFrame?.();
        return this.ctx.decodeAudioData(arrayBuffer);
      });
    this.audioSpriteBufferCache.set(src, promise);
    try {
      buffer = await promise;
      this.audioSpriteBufferCache.set(src, buffer);
      return buffer;
    } catch (error) {
      this.audioSpriteBufferCache.delete(src);
      throw error;
    }
  };

BudCatcherAudioEngine.prototype.playAudioSpriteSFX = async function playAudioSpriteSFX(key, opts = {}) {
    if (!this.audioSpritesEnabled || !this.ctx || this.ctx.state !== "running" || !this.sfxGain || opts.disableAudioSprite) return false;
    const entry = this.resolveAudioSpriteEntry?.(key);
    if (!entry) return false;
    const buffer = await this.decodeAudioSpriteBuffer(entry.src);
    if (!buffer) return false;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const volume = Math.max(0, Math.min(1.25, Number(opts.volume ?? 1)));
    const rate = Math.max(0.25, Math.min(4, Number(opts.playbackRate || 1)));
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.sfxGain);
    source.start(this.ctx.currentTime, entry.start, entry.duration);
    source.onended = () => {
      try { source.disconnect(); gain.disconnect(); } catch (_) {}
    };
    return true;
  };

BudCatcherAudioEngine.prototype.preloadAudioSprites = function preloadAudioSprites() {
    if (!this.audioSpritesEnabled || !this.ctx || this.ctx.state !== "running") return Promise.resolve(false);
    const entries = Array.from(this.audioSpriteEntries?.().values?.() || []);
    const sources = [...new Set(entries.map((entry) => entry.src).filter(Boolean))];
    return Promise.all(sources.map((src) => this.decodeAudioSpriteBuffer(src).catch(() => null))).then(() => sources.length > 0);
  };

BudCatcherAudioEngine.prototype.playDecodedSFX = async function playDecodedSFX(key, opts = {}) {
    if (!this.ctx || this.ctx.state !== "running" || !this.sfxGain) return false;
    try {
      if (await this.playAudioSpriteSFX(key, opts)) return true;
    } catch (error) {
      window.BCBSDCConsole?.debug?.("[AUDIO] audio sprite unavailable; using single SFX:", key, error);
    }
    const src = `assets/audio/${key}.mp3`;
    // Bus volume is applied by sfxGain -> masterGain. Keep the per-source gain
    // clean; otherwise decoded WebAudio SFX are attenuated twice and music feels
    // massively louder than effects.
    const volume = Math.max(0, Math.min(1.25, Number(opts.volume ?? 1)));
    const rate = Math.max(0.25, Math.min(4, Number(opts.playbackRate || 1)));
    if (this.missingSfxKeys?.has?.(key)) throw new Error(`SFX missing cached: ${src}`);
    let buffer = this.sfxBufferCache.get(key);
    if (!buffer) {
      const response = await fetch(src, { cache: "force-cache" });
      if (!response.ok) {
        this.missingSfxKeys?.add?.(key);
        throw new Error(`SFX missing: ${src}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      await window.BCB?.boot?.preload?.yieldFrame?.();
      buffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.sfxBufferCache.set(key, buffer);
    }
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.sfxGain);
    source.start(this.ctx.currentTime);
    source.onended = () => {
      try { source.disconnect(); gain.disconnect(); } catch (_) {}
    };
    return true;
  };

BudCatcherAudioEngine.prototype.playSFX = async function playSFX(name, opts = {}) {
    const key = this.normalizeSfxKey ? this.normalizeSfxKey(name) : String(name || "").trim();
    const bgmKey = this.normalizeBgmKey(key);

    if (!key || this.bgmTracks[key.toLowerCase()] || this.isMenuBgmTrack?.(bgmKey)) {
      return;
    }

    const isTouch = this._isTouchAudioDevice();

    try {
      if (this.ctx && this.ctx.state === "running" && this.sfxGain) {
        if (await this.playDecodedSFX(key, opts)) return;
      }
    } catch (error) {
      window.BCBSDCConsole?.debug?.("[AUDIO] decoded SFX unavailable; using fallback:", key, error);
      if (this.ctx && this.ctx.state === "running" && this.sfxGain) {
        const played = await this.playFallbackSFX(key, opts);
        if (played) return true;
      }
    }

    if (isTouch && (!this.ctx || this.ctx.state !== "running")) {
      if (!opts.__fromQueue) this.queuePendingSFX(key, opts);
      // 1.3.93: do not initiate WebAudio unlock from SFX playback.
      // The central system.userGesture EventBus action owns unlock timing.
      return;
    }

    const sample = `assets/audio/${key}.mp3`;

    try {
      const media = new Audio(sample);
      media.preload = "auto";
      this.registerMediaElement?.(media, "sfx", opts.volume ?? 1) || this.applyMediaElementVolume?.(media, "sfx", opts.volume ?? 1);
      if (!this.applyMediaElementVolume) media.volume = Math.max(0, Math.min(1, (opts.volume ?? 1) * this.sfxVolume * this.masterVolume));
      media.playbackRate = opts.playbackRate || 1;
      this.activeSfxElements.add(media);

      media.addEventListener("ended", () => {
        this.activeSfxElements.delete(media);
        media.pause();
        media.src = "";
      }, { once: true });

      media.addEventListener("error", () => {
        this.activeSfxElements.delete(media);
      }, { once: true });

      await media.play();
      return;
    } catch (_) {
      await this.playFallbackSFX(key, opts);
    }
  };

BudCatcherAudioEngine.prototype.createManagedMediaSFX = function createManagedMediaSFX(src, opts = {}) {
    const url = String(src || "").trim();
    if (!url) return null;
    const media = new Audio(url);
    media.preload = opts.preload || "auto";
    media.playbackRate = opts.playbackRate || 1;
    this.registerMediaElement?.(media, "sfx", opts.volume ?? 1) || this.applyMediaElementVolume?.(media, "sfx", opts.volume ?? 1);
    if (!this.applyMediaElementVolume) media.volume = Math.max(0, Math.min(1, (opts.volume ?? 1) * this.sfxVolume * this.masterVolume));
    return media;
  };
BudCatcherAudioEngine.prototype.preloadMediaSFX = function preloadMediaSFX(src, opts = {}) {
    const url = String(src || "").trim();
    if (!url) return null;
    this.mediaSfxPreloadCache ||= new Map();
    const cacheKey = String(opts.cacheKey || url);
    let media = this.mediaSfxPreloadCache.get(cacheKey);
    if (!media) {
      media = this.createManagedMediaSFX(url, Object.assign({}, opts, { preload: opts.preload || "auto" }));
      if (media) this.mediaSfxPreloadCache.set(cacheKey, media);
    }
    try { media?.load?.(); } catch (_) {}
    return media || null;
  };
BudCatcherAudioEngine.prototype.playMediaFileSFX = function playMediaFileSFX(src, opts = {}) {
    const url = String(src || "").trim();
    if (!url) return null;

    const cacheKey = String(opts.cacheKey || url);
    let media = this.mediaSfxPreloadCache?.get?.(cacheKey) || null;
    if (media) {
      try { media.currentTime = 0; } catch (_) {}
      this.applyMediaElementVolume?.(media, "sfx", opts.volume ?? media.__bcbsdcBaseVolume ?? 1);
      media.playbackRate = opts.playbackRate || media.playbackRate || 1;
    } else {
      media = this.createManagedMediaSFX(url, opts);
    }

    try { media?.play?.().catch?.(() => {}); } catch (_) {}
    return media || null;
  };

BudCatcherAudioEngine.prototype.startLoopingSFX = function startLoopingSFX(nameOrId, opts = {}) {
    const key = this.normalizeSfxKey ? this.normalizeSfxKey(opts.key || nameOrId) : String(opts.key || nameOrId || "").trim().replace(/\.(mp3|wav|ogg)$/i, "");
    const src = String(opts.src || (this.resolveSfxSource ? this.resolveSfxSource(key) : (key ? `assets/audio/${key}.mp3` : ""))).trim();
    const loopKey = String(opts.loopKey || key || nameOrId || "").trim();
    if (!loopKey || !src || typeof Audio === "undefined") return null;

    this.loopingSfxElements ||= new Map();
    const baseVolume = Math.max(0, Math.min(1, Number(opts.volume ?? 0.62)));
    let media = this.loopingSfxElements.get(loopKey) || null;

    if (!media || media.__bcbsdcLoopSrc !== src) {
      if (media) {
        try { media.pause(); media.currentTime = 0; media.src = ""; } catch (_) {}
        try { this.activeMediaElements?.delete?.(media); } catch (_) {}
      }
      media = this.createManagedMediaSFX(src, {
        volume: baseVolume,
        playbackRate: opts.playbackRate || 1,
        preload: opts.preload || "auto"
      });
      if (!media) return null;
      media.loop = true;
      media.__bcbsdcLoopSrc = src;
      media.__bcbsdcLoopSfx = true;
      media.__bcbsdcLoopKey = loopKey;
      this.loopingSfxElements.set(loopKey, media);
    }

    media.loop = true;
    media.playbackRate = opts.playbackRate || media.playbackRate || 1;
    this.applyMediaElementVolume?.(media, "sfx", baseVolume);

    if (media.paused) {
      try { media.currentTime = Number.isFinite(media.currentTime) ? media.currentTime : 0; } catch (_) {}
      try { media.play?.().catch?.(() => {}); } catch (_) {}
    }

    return media;
  };
BudCatcherAudioEngine.prototype.stopLoopingSFX = function stopLoopingSFX(loopKey = "") {
    this.loopingSfxElements ||= new Map();
    const key = String(loopKey || "").trim();
    const entries = key ? [[key, this.loopingSfxElements.get(key)]] : Array.from(this.loopingSfxElements.entries());
    for (const [entryKey, media] of entries) {
      if (!media) {
        this.loopingSfxElements.delete(entryKey);
        continue;
      }
      try { media.pause(); } catch (_) {}
      try { media.currentTime = 0; } catch (_) {}
      try { media.loop = false; } catch (_) {}
      try { media.src = ""; } catch (_) {}
      try { this.activeMediaElements?.delete?.(media); } catch (_) {}
      this.loopingSfxElements.delete(entryKey);
    }
    return true;
  };
BudCatcherAudioEngine.prototype.ensureLoopingSFX = function ensureLoopingSFX(name, active, opts = {}) {
    const loopKey = String(opts.loopKey || this.normalizeSfxKey?.(name) || name || "").trim();
    if (!loopKey) return null;
    if (!active) {
      this.stopLoopingSFX(loopKey);
      return null;
    }
    return this.startLoopingSFX(name, Object.assign({}, opts, { loopKey }));
  };
BudCatcherAudioEngine.prototype.setLoopingSFX = function setLoopingSFX(id, nameOrSrc, enabled, opts = {}) {
    const loopKey = String(id || "").trim();
    const src = String(nameOrSrc || opts.src || "").trim();
    if (!loopKey) return null;
    return this.ensureLoopingSFX(loopKey, enabled, Object.assign({}, opts, {
      loopKey,
      src: src || opts.src || this.resolveSfxSource?.(loopKey) || ""
    }));
  };
BudCatcherAudioEngine.prototype.playMediaSFX = async function playMediaSFX(name, opts = {}) {
    const key = this.normalizeSfxKey ? this.normalizeSfxKey(name) : String(name || "").trim().replace(/\.(mp3|wav|ogg)$/i, "");
    if (!key) return;

    const src = `assets/audio/${key}.mp3`;
    const rate = Math.max(0.25, Math.min(4, Number(opts.playbackRate || 1)));

    try {
      if (this.ctx && this.ctx.state === "running" && this.sfxGain) {
        if (await this.playDecodedSFX(key, opts)) return;
      }
    } catch (error) {
      window.BCBSDCConsole?.debug?.("[AUDIO] media SFX buffer unavailable; using playSFX:", key, error);
    }

    return this.playSFX(key, opts);
  };
BudCatcherAudioEngine.prototype.playFallbackSFX = async function playFallbackSFX(name, opts = {}) {
    // 1.3.93: fallback synthesis does not create/resume AudioContext by itself.
    // It only plays after the central system.userGesture EventBus unlock has run.
    if (!this.ctx || this.ctx.state !== "running" || !this.sfxGain) {
      if (!opts.__fromQueue) this.queuePendingSFX?.(name, opts);
      return false;
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const rate = opts.playbackRate || 1;
    const vol = opts.volume ?? 1;

    osc.connect(gain);
    gain.connect(this.sfxGain);

    if (name.includes("impact") || name === "pest" || name === "bugs") {
      osc.type = "square";
      osc.frequency.setValueAtTime(220 * rate, now);
      osc.frequency.exponentialRampToValueAtTime(70 * rate, now + 0.16);
    } else if (name.includes("collect") || name === "uplevel" || name === "medkit" || name === "heart") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420 * rate, now);
      osc.frequency.exponentialRampToValueAtTime(980 * rate, now + 0.11);
    } else if (name.includes("laser") || name === "tezla" || name === "graviton") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1400 * rate, now);
      osc.frequency.exponentialRampToValueAtTime(200 * rate, now + 0.2);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(320 * rate, now);
      osc.frequency.exponentialRampToValueAtTime(180 * rate, now + 0.08);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18 * vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.22);
    return true;
  };
})(window);
