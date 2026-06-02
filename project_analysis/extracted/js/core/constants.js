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

/**
 * 1.9.8 hotfix-r27: ONE design reference for all layout/scaling code.
 *
 * Previously the codebase had four conflicting design references:
 *   - menu-layout.js:        2724 x 1440  (intro start button)
 *   - render-overlays.js:    2719 x 1045  (campaign back button)
 *   - hud-main.js fallback:  1536 x 1024  (HUD legacy fallback)
 *   - layout.js heuristic:   3120 x 1200  (editor lock heuristic)
 *
 * That drift caused subtle layout mismatches across resolutions. From r27
 * forward, modules MUST consume BCBSDCDesignRef.* instead of hard-coded
 * numbers. The values below were chosen to match the dominant exported
 * intro layout (2724x1440) but expose section-specific aliases so callers
 * can stay declarative.
 *
 * Aliases exist for backward compatibility and to make code self-documenting.
 */
global.BCBSDCDesignRef = Object.freeze({
  VERSION: "design-ref-v1.9.8-r27",
  // Canonical reference resolution (used as the master for all scaling).
  CANONICAL_W: 2724,
  CANONICAL_H: 1440,
  // Section aliases — all resolve to the canonical pair so that the
  // historical "different references" cannot drift apart anymore.
  MENU: { w: 2724, h: 1440 },
  CAMPAIGN: { w: 2724, h: 1440 },
  HUD_FALLBACK: { w: 2724, h: 1440 },
  EDITOR_LOCK: { w: 2724, h: 1440 },
  // Project base size (from project-config.json baseWidth/baseHeight).
  // Kept separate so any tooling that needs it can read it explicitly.
  PROJECT_BASE_W: 900,
  PROJECT_BASE_H: 600,
  /**
   * Returns the canonical reference {w, h}. Always non-zero. Modules should
   * use this in favour of any hard-coded design constants.
   */
  get() { return { w: 2724, h: 1440 }; },
  /**
   * Compute uniform scale factor from current canvas size to design ref.
   * sx = currentW / refW; sy = currentH / refH; uniform = min(sx, sy).
   */
  scale(currentW, currentH) {
    const w = Math.max(1, Number(currentW) || 1);
    const h = Math.max(1, Number(currentH) || 1);
    const sx = w / 2724;
    const sy = h / 1440;
    return { sx, sy, uniform: Math.min(sx, sy) };
  }
});

  global.BCB = global.BCB || {};
  global.BCB.core = global.BCB.core || {};
  global.BCB.core.constants = {
    get Scenes() { return global.Scenes; },
    get DesignRef() { return global.BCBSDCDesignRef; }
  };
})(window);
