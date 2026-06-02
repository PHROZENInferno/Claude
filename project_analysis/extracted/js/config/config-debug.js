// config/config-debug.js
// Compatibility marker: debug config currently has no runtime tunables, but this
// manifest slot is kept stable for debug builds and external tooling.
(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  root.debug = Object.assign(root.debug || {}, {
    __compatibilityMarker: "config-debug-reserved"
  });
  global.BCBSDCDebugConfigMarker = Object.freeze({
    compatibilityOnly: true,
    owner: "js/config/config.js",
    section: "debug"
  });
})(window);
