/**
 * core/constants.js
 * Globale Konstanten und Scene-Keys.
 */
(function (global) {
  "use strict";
global.Scenes = {
  INTRO: "intro",
  TITLE: "title",
  SUBMENU: "submenu",
  CAMPAIGN_SELECT: "campaign_select",
  GAME: "game",
  GAME_OVER: "gameover",
  ERROR: "error",
  PROFILE_SELECT:  "profile_select",
  PROFILE_CREATE:  "profile_create",
  PROFILE_CONFIRM: "profile_confirm",
  PROFILE_BIND:    "profile_bind",
  PROFILE_BIND_CODE: "profile_bind_code",
  PROFILE_LOGIN:   "profile_login",
  PROFILE_STATS:   "profile_stats",
  PROFILE_MESSAGES: "profile_messages",
  DAILY: "daily"
};

  global.BCB = global.BCB || {};
  global.BCB.core = global.BCB.core || {};
  global.BCB.core.constants = { get Scenes() { return global.Scenes; } };
})(window);
