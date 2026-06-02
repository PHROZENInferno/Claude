// ui/canvas-menu-system.js
// DOM-Menues werden als Canvas-UI behandelt: zentrale Flag-/Bridge-Schicht fuer spaetere Full-Canvas-Menues.
(function (global) {
  "use strict";

  const menuScenes = new Set([
    "INTRO", "TITLE", "SUBMENU", "SETTINGS", "PROFILE_SELECT", "PROFILE_CREATE",
    "PROFILE_CONFIRM", "PROFILE_BIND", "PROFILE_BIND_CODE", "PROFILE_LOGIN",
    "PROFILE_STATS", "PROFILE_MESSAGES", "SHOP", "STATUS", "CREDITS", "TUTORIAL"
  ]);

  function isMenuScene(app) {
    const sceneName = Object.keys(global.Scenes || {}).find((key) => global.Scenes[key] === app?.scene) || String(app?.scene || "");
    return menuScenes.has(sceneName) || app?.scene !== global.Scenes?.GAME;
  }

  function install(app) {
    app.ui = app.ui || {};
    app.ui.canvasMenus = true;
    app.ui.domMenusDisabled = true;
    return app.ui;
  }

  function beforeRender(app, renderer) {
    if (!app) return;
    install(app);
    app.ui.currentMenuIsCanvas = isMenuScene(app);
    app.ui.canvasMenuViewport = renderer?.getLayoutSize?.() || { width: global.innerWidth || 960, height: global.innerHeight || 600 };
  }

  function afterRender() {}

  global.BCBSDCCanvasMenuSystem = { install, beforeRender, afterRender, isMenuScene };
})(window);
