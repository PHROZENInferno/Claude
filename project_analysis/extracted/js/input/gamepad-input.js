// input/gamepad-input.js - gamepad discovery
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before gamepad-input.js");

  core.define("refreshConnectedGamepads", function refreshConnectedGamepads() {
      const pads = typeof navigator.getGamepads === "function" ? Array.from(navigator.getGamepads()) : [];
      core.app.connectedGamepads = pads
        .filter(Boolean)
        .map((pad) => ({ index: pad.index, id: pad.id || `Gamepad ${pad.index}`, buttons: pad.buttons?.length || 0, axes: pad.axes?.length || 0 }));
    
  });

})(window);
