// audio/audio.js
// Phase 5: Audio engine core class. State initializers are split into music/sfx/audio-mix modules.
(function (global) {
  "use strict";

  class BudCatcherAudioEngine {
    constructor() {
      this.initAudioCoreState?.();
      this.initMusicState?.();
      this.initSfxState?.();
      this.bindUnlockHandlers?.();
    }
  }

  global.BudCatcherAudioEngine = BudCatcherAudioEngine;
})(window);
