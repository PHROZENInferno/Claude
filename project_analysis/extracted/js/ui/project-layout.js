/**
 * ui/project-layout.js
 * -----------------------------------------------------------------------------
 * Compatibility marker only.
 *
 * Project/debug layout helpers were folded into `js/ui/layout.js`, which is the
 * runtime-owned manifest module. This file intentionally stays out of the boot
 * manifest so old diagnostics or external editor bookmarks can still discover a
 * `BCBSDCProjectLayout` facade when it is loaded after `layout.js`.
 */
(function attachUiProjectLayoutCompatibility(global) {
  "use strict";

  const UI = global.UI;
  if (!UI) throw new Error("UI/layout.js must be loaded before project-layout.js compatibility facade");

  const bind = (name) => (typeof UI[name] === "function" ? UI[name].bind(UI) : undefined);

  global.BCBSDCProjectLayout = Object.freeze({
    compatibilityOnly: true,
    owner: "js/ui/layout.js",
    getConfig: bind("getConfig"),
    normalizeUiPath: bind("normalizeUiPath"),
    getFixedProjectLayoutRect: bind("getFixedProjectLayoutRect"),
    getResponsiveProjectDesignSize: bind("getResponsiveProjectDesignSize"),
    isResponsiveDialogPath: bind("isResponsiveDialogPath"),
    shouldIgnoreFixedProjectRect: bind("shouldIgnoreFixedProjectRect"),
    getProjectAnchorRect: bind("getProjectAnchorRect"),
    applyProjectRelativeRect: bind("applyProjectRelativeRect"),
    applyDebugLockedRect: bind("applyDebugLockedRect"),
    applyFixedProjectRect: bind("applyFixedProjectRect")
  });
})(window);
