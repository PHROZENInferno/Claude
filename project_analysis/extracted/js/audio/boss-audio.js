// audio/boss-audio.js
(function (global) {
  "use strict";
  const BudCatcherAudioEngine = global.BudCatcherAudioEngine;
  if (!BudCatcherAudioEngine) throw new Error("audio/audio.js must be loaded before audio/boss-audio.js");

BudCatcherAudioEngine.prototype.playBossBGM = function playBossBGM(key = "boss1", options = {}) {
  return this.setBgmTrack(key, Object.assign({ immediate: false, fadeMs: 2800, force: true }, options));
};
})(window);
