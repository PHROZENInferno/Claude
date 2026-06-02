// audio/audio-mix.js
(function (global) {
  "use strict";
  const BudCatcherAudioEngine = global.BudCatcherAudioEngine;
  if (!BudCatcherAudioEngine) throw new Error("audio/audio.js must be loaded before audio/audio-mix.js");

BudCatcherAudioEngine.prototype.initAudioCoreState = function initAudioCoreState() {
    this.ctx = null;
    this.musicMuted = false;
    this.masterVolume = 0.85;
    this.musicVolume = 0.7;
    this.sfxVolume = 0.8;
    this.musicBusTrim = Math.max(0.05, Math.min(1.5, Number((global.CONFIG || global.BCBSDC_CONFIG || {}).AUDIO_MUSIC_BUS_TRIM ?? 0.50)));
    this.sfxBusTrim = Math.max(0.05, Math.min(1.5, Number((global.CONFIG || global.BCBSDC_CONFIG || {}).AUDIO_SFX_BUS_TRIM ?? 1.0)));
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmOsc = null;
    this.bgmGain = null;
    this.activeMediaElements = new Set();
    this.unlocked = false;
    this._unlockInFlight = null;
    this._silentPrimeDone = false;
    this._lastUserGestureAt = 0;
    this._lastTrustedAudioGestureAt = 0;
    this._lastAudioGestureKind = "";
    this._audioGestureWindowMs = 2200;
    this._lastUnlockBlockedAt = 0;
  };

BudCatcherAudioEngine.prototype.markAudioUserGesture = function markAudioUserGesture(event = null, reason = "user-gesture") {
    const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    this._lastUserGestureAt = now;
    const trusted = !event || event.isTrusted !== false;
    if (trusted) {
      this._lastTrustedAudioGestureAt = now;
      this._lastAudioGestureKind = String(event?.pointerType || event?.type || reason || "trusted");
    }
    try { window.__BCBSDC_AUDIO_LAST_GESTURE_AT__ = now; } catch (_) {}
    try { window.__BCBSDC_AUDIO_LAST_TRUSTED_GESTURE_AT__ = this._lastTrustedAudioGestureAt || 0; } catch (_) {}
  };

BudCatcherAudioEngine.prototype.isAppleTouchAudioDevice = function isAppleTouchAudioDevice() {
    const nav = window.navigator || {};
    const ua = String(nav.userAgent || "");
    const platform = String(nav.platform || "");
    return /iP(hone|ad|od)/i.test(ua + " " + platform)
      || (platform === "MacIntel" && Number(nav.maxTouchPoints || 0) > 1);
  };

BudCatcherAudioEngine.prototype.hasUsableAudioGesture = function hasUsableAudioGesture(opts = {}) {
    const event = opts?.event || null;
    const activation = (typeof navigator !== "undefined" && navigator.userActivation) ? navigator.userActivation : null;
    if (activation && activation.isActive === true) return true;

    const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    const last = Number(this._lastUserGestureAt || 0);
    const trustedLast = Number(this._lastTrustedAudioGestureAt || 0);
    const windowMs = Math.max(350, Math.min(3200, Number(this._audioGestureWindowMs || 2200)));
    const trustedEvent = event && event.isTrusted !== false && /^(pointerdown|pointerup|touchstart|touchend|mousedown|mouseup|keydown|click)$/i.test(String(event.type || ""));
    const recentGesture = last > 0 && (now - last) <= windowMs;
    const recentTrustedGesture = trustedLast > 0 && (now - trustedLast) <= windowMs;

    // Chromium should still honor navigator.userActivation strictly unless this
    // call is backed by the raw trusted event. iOS Safari can expose a stale/false
    // activation state while the semantic EventBus handler is still inside the
    // user gesture, so trusted input receives a short fallback window.
    if (activation && activation.isActive === false && activation.hasBeenActive === true) {
      return trustedEvent || (this.isAppleTouchAudioDevice?.() === true && recentTrustedGesture);
    }

    return trustedEvent || recentGesture || (this.isAppleTouchAudioDevice?.() === true && recentTrustedGesture);
  };

BudCatcherAudioEngine.prototype.canStartAudioNow = function canStartAudioNow(opts = {}) {
    if (this.ctx && this.ctx.state === "running") return true;
    if (opts?.requireGesture === false) return true;
    return this.hasUsableAudioGesture?.(opts) === true;
  };

BudCatcherAudioEngine.prototype.bindUnlockHandlers = function bindUnlockHandlers() {
    if (typeof window === "undefined" || window.__BCBSDC_AUDIO_UNLOCK_BOUND__) return;
    window.__BCBSDC_AUDIO_UNLOCK_BOUND__ = true;

    const kick = (payload = {}) => {
      const gestureEvent = payload?.event || null;
      this.markAudioUserGesture?.(gestureEvent, payload?.reason || "system.userGesture");
      return this.unlockFromUserGesture({ requireGesture: true, event: gestureEvent, reason: payload?.reason || "system.userGesture" }).then((ok) => {
        if (this.unlocked) {
          try { window.__BCBSDC_AUDIO_UNLOCKED__ = true; } catch (_) {}
        }
        return ok;
      }).catch(() => false);
    };

    // 1.3.93: Audio unlock is driven only by the semantic EventBus action
    // `system.userGesture`. Input owns raw DOM events; audio does not bind
    // pointer/key/click listeners by itself anymore.
    if (window.BCBEventBus?.on) {
      this._offAudioGestureListener = window.BCBEventBus.on("system.userGesture", kick);
    } else {
      window.BCBSDCConsole?.warn?.("[AUDIO] EventBus missing; audio unlock will wait for explicit calls.");
    }
    // No automatic ctx.resume() on visibilitychange: browsers require a fresh
    // user gesture and otherwise log "AudioContext was not allowed to start".
  };

BudCatcherAudioEngine.prototype.initAudioMixState = function initAudioMixState() {
  this.ctx = null;
  this.masterVolume = 0.85;
  this.musicVolume = 0.7;
  this.musicBusTrim = Math.max(0.05, Math.min(1.5, Number((global.CONFIG || global.BCBSDC_CONFIG || {}).AUDIO_MUSIC_BUS_TRIM ?? this.musicBusTrim ?? 0.50)));
  this.sfxBusTrim = Math.max(0.05, Math.min(1.5, Number((global.CONFIG || global.BCBSDC_CONFIG || {}).AUDIO_SFX_BUS_TRIM ?? this.sfxBusTrim ?? 1.0)));
  this.masterGain = null;
  this.activeMediaElements ||= new Set();
  this._lastUserGestureAt ||= 0;
  this._lastTrustedAudioGestureAt ||= 0;
  this._lastAudioGestureKind ||= "";
  this._audioGestureWindowMs ||= 2200;
};
BudCatcherAudioEngine.prototype.unlockFromUserGesture = async function unlockFromUserGesture(opts = {}) {
    if (this._unlockInFlight) return this._unlockInFlight;

    const requireGesture = opts?.requireGesture !== false;
    if (requireGesture && !this.hasUsableAudioGesture?.(opts)) {
      const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
      if (now - Number(this._lastUnlockBlockedAt || 0) > 1500) {
        this._lastUnlockBlockedAt = now;
        window.BCBSDCConsole?.debug?.("[AUDIO] WebAudio unlock deferred until the next user gesture.");
      }
      return false;
    }

    this._unlockInFlight = (async () => {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) throw new Error("WebAudio unavailable");
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.masterGain.gain.value = this.masterVolume;
        this.sfxGain.gain.value = this.sfxVolume * (this.sfxBusTrim ?? 1);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === "suspended") {
        if (requireGesture && !this.hasUsableAudioGesture?.(opts)) {
          this.unlocked = false;
          try { window.__BCBSDC_AUDIO_UNLOCKED__ = false; } catch (_) {}
          return false;
        }
        // Never allow the browser audio resume promise to block intro/menu flow.
        const resumePromise = Promise.resolve(this.ctx.resume());
        const resumeTimeout = new Promise((resolve) => window.setTimeout(() => resolve(false), 450));
        await Promise.race([resumePromise, resumeTimeout]).catch(() => false);
      }

      // iOS/Safari often needs one silent graph start inside the gesture before later SFX work.
      if (!this._silentPrimeDone && this.ctx.state === "running") {
        const now = this.ctx.currentTime;
        const buffer = this.ctx.createBuffer(1, 1, 22050);
        const source = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        gain.gain.value = 0.00001;
        source.buffer = buffer;
        source.connect(gain);
        gain.connect(this.masterGain);
        source.start(now);
        source.stop(now + 0.01);
        this._silentPrimeDone = true;
      }

      this.unlocked = this.ctx.state === "running";
      try { window.__BCBSDC_AUDIO_UNLOCKED__ = this.unlocked; } catch (_) {}
      if (this.unlocked) {
        try { window.__BCBSDC_AUDIO_CONTEXT_STATE__ = this.ctx?.state || "running"; } catch (_) {}
        this.flushPendingSFX?.();
      }
      return this.unlocked;
    })();
    try {
      return await this._unlockInFlight;
    } finally {
      this._unlockInFlight = null;
    }
  };
BudCatcherAudioEngine.prototype.getEffectiveMasterVolume = function getEffectiveMasterVolume() {
    return Math.max(0, Math.min(1, Number(this.masterVolume) || 0));
  };
BudCatcherAudioEngine.prototype.getEffectiveSfxVolume = function getEffectiveSfxVolume(baseVolume = 1) {
    const base = Math.max(0, Math.min(1, Number(baseVolume) || 0));
    return base * Math.max(0, Math.min(1, Number(this.sfxVolume) || 0)) * this.getEffectiveMasterVolume() * Math.max(0.05, Math.min(1.5, Number(this.sfxBusTrim ?? 1)));
  };
BudCatcherAudioEngine.prototype.applyMediaElementVolume = function applyMediaElementVolume(media, kind = "sfx", baseVolume = 1) {
    if (!media) return 0;
    const normalized = String(kind || "sfx").toLowerCase() === "music" ? "music" : "sfx";
    const base = Math.max(0, Math.min(1, Number(baseVolume) || 0));
    media.__bcbsdcAudioKind = normalized;
    media.__bcbsdcBaseVolume = base;
    const vol = normalized === "music"
      ? base * (this.getEffectiveMusicVolume ? this.getEffectiveMusicVolume() : (this.musicMuted ? 0 : this.musicVolume))
      : this.getEffectiveSfxVolume(base);
    try { media.volume = Math.max(0, Math.min(1, vol)); } catch (_) {}
    return vol;
  };
BudCatcherAudioEngine.prototype.registerMediaElement = function registerMediaElement(media, kind = "sfx", baseVolume = 1) {
    if (!media) return media;
    this.activeMediaElements ||= new Set();
    this.activeMediaElements.add(media);
    this.applyMediaElementVolume(media, kind, baseVolume);
    const cleanup = () => {
      try { this.activeMediaElements?.delete(media); } catch (_) {}
    };
    try { media.addEventListener?.("ended", cleanup, { once: true }); } catch (_) {}
    try { media.addEventListener?.("error", cleanup, { once: true }); } catch (_) {}
    try { media.addEventListener?.("emptied", cleanup, { once: true }); } catch (_) {}
    return media;
  };
BudCatcherAudioEngine.prototype.applyManagedMediaVolumes = function applyManagedMediaVolumes(kind = "all") {
    const list = Array.from(this.activeMediaElements || []);
    const wanted = String(kind || "all").toLowerCase();
    for (const media of list) {
      if (!media) { this.activeMediaElements?.delete(media); continue; }
      const mediaKind = media.__bcbsdcAudioKind || "sfx";
      if (wanted !== "all" && wanted !== mediaKind) continue;
      if (media.ended || (media.paused && !media.src)) {
        this.activeMediaElements?.delete(media);
        continue;
      }
      this.applyMediaElementVolume(media, mediaKind, media.__bcbsdcBaseVolume ?? 1);
    }
  };
BudCatcherAudioEngine.prototype.getEffectiveMusicVolume = function getEffectiveMusicVolume() {
    // BGM uses HTMLAudio elements, not the WebAudio masterGain. Therefore the
    // effective music level must explicitly include master * music here.
    // 1.9.7: BGM assets are mastered far hotter than gameplay SFX. Trim the
    // music bus once here instead of forcing users to run 15% music / 85% SFX.
    return this.musicMuted ? 0 : Math.max(0, Math.min(1, Number(this.musicVolume) || 0)) * Math.max(0, Math.min(1, Number(this.masterVolume) || 0)) * Math.max(0.05, Math.min(1.5, Number(this.musicBusTrim ?? 0.50)));
  };
BudCatcherAudioEngine.prototype.applyBgmVolumes = function applyBgmVolumes() {
    const vol = this.getEffectiveMusicVolume();
    for (const [key, el] of this.bgmElements || []) {
      el.volume = key === this.activeBgmKey ? vol : 0;
    }
    if (this.bgmGain) this.bgmGain.gain.value = vol * 0.04;
  };
BudCatcherAudioEngine.prototype.setMasterVolume = function setMasterVolume(value01) {
    this.masterVolume = Math.max(0, Math.min(1, Number(value01) || 0));
    if (this.masterGain) this.masterGain.gain.value = this.masterVolume;
    this.applyBgmVolumes?.();
    this.applyManagedMediaVolumes?.("all");
  };
BudCatcherAudioEngine.prototype.setMusicVolume = function setMusicVolume(value01) {
    this.musicVolume = Math.max(0, Math.min(1, Number(value01) || 0));
    this.applyBgmVolumes?.();
    this.applyManagedMediaVolumes?.("music");
  };
BudCatcherAudioEngine.prototype.setSfxVolume = function setSfxVolume(value01) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(value01) || 0));
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume * Math.max(0.05, Math.min(1.5, Number(this.sfxBusTrim ?? 1)));
    this.applyManagedMediaVolumes?.("sfx");
  };

if (!global.BCBSDCAudio) {
  global.BCBSDCAudio = new global.BudCatcherAudioEngine();
}
})(window);
