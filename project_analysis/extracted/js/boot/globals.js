/**
 * boot/globals.js
 * Zentrale Projektwurzel für den browserglobalen Phase-1-Refactor.
 * Keine Monkey-Patches, keine Runtime-Shims: nur Namespaces und Diagnostics.
 */
(function () {
  "use strict";
  window.BCB = window.BCB || {
    boot: {},
    config: {},
    core: {},
    data: {},
    services: {},
    game: {},
    systems: {},
    entities: {},
    input: {},
    ui: {},
    render: {},
    gfx: {},
    audio: {},
    debug: {}
  };
})();
