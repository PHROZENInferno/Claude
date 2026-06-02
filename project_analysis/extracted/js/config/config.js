/**
 * config/config.js
 * Aggregiert die fachlichen CONFIG-Teilbereiche. Die Teilfiles muessen vorher
 * geladen werden.
 */
(function (global) {
  "use strict";
  const sections = global.BCBSDC_CONFIG_SECTIONS || {};
  const CONFIG = Object.assign(
    {},
    sections.build || {},
    sections.assets || {},
    sections.renderer || {},
    sections.gameplay || {},
    sections.mobile || {},
    sections.bosses || {},
    sections.campaign || {},
    sections.ui || {},
    sections.audio || {},
    sections.debug || {}
  );

  global.CONFIG = CONFIG;
  global.BCBSDC_CONFIG = CONFIG;
  global.BCBSDC_BACKEND_URL = CONFIG.BACKEND_URL;
  global.BCB = global.BCB || {};
  global.BCB.config = Object.assign(global.BCB.config || {}, { sections, CONFIG });
})(window);
