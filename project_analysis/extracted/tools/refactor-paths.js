const fs = require('fs');
const path = require('path');
function read(root, file) { return fs.readFileSync(path.join(root, file), 'utf8'); }
function concat(root, files) { return files.map((f) => read(root, f)).join('\n'); }

const dataFiles = [
  'js/data/device-data.js',
  'js/data/enemy-data.js',
  'js/data/drop-data.js',
  'js/data/weapon-data.js',
  'js/data/assets.js',
  'js/data/content.js',
  'js/data/badge-registry.js',
  'js/data/badges-data.js',
  'js/data/campaign-data.js',
  'js/data/daily-data.js'
];

const renderFiles = [
  'js/render/renderer.js',
  'js/render/canvas-manager.js',
  'js/render/render-context.js',
  'js/render/render-pause-cache.js',
  'js/render/render-layout.js',
  'js/render/render-buffers.js',
  'js/render/render-background.js',
  'js/render/render-gameplay.js',
  'js/render/hud/hud-assets.js',
  'js/render/hud/hud-primitives.js',
  'js/render/hud/hud-panel.js',
  'js/render/hud/hud-overlay-canvas.js',
  'js/render/hud/hud-main.js',
  'js/render/render-hud.js',
  'js/render/render-overlays.js',
  'js/render/render-intro-screen.js',
  'js/render/render-menu-screens.js',
  'js/render/render-campaign-screens.js',
  'js/render/render-gameover-screen.js',
  'js/render/render-screens.js',
  'js/render/render-fx.js',
  'js/render/render-debug.js',
  'js/render/render-pipeline.js',
  'js/render/sprites.js'
];

const uiFiles = [
  'js/ui/ui.js',
  'js/ui/layout.js',
  'js/ui/hud-layout.js',
  'js/ui/menu-layout.js',
  'js/ui/campaign-layout.js',
  'js/ui/hit-testing.js',
  'js/ui/buttons.js',
  'js/ui/dialogs.js',
  'js/ui/screens.js'
];

const inputFiles = [
  'js/input/input.js',
  'js/input/input-actions.js',
  'js/input/dom-inputs.js',
  'js/input/pointer-input.js',
  'js/input/keyboard-input.js',
  'js/input/gamepad-input.js',
  'js/input/touch-input.js',
  'js/input/input-settings-router.js',
  'js/input/input-menu-router.js',
  'js/input/input-campaign-router.js',
  'js/input/input-profile-router.js',
  'js/input/input-pointer-router.js',
  'js/input/input-router.js'
];

const gfxFiles = [
  'js/gfx/helper-fx.js',
  'js/gfx/ambient-fx-core.js',
  'js/gfx/ambient-particle-fx.js',
  'js/gfx/dialog-fx.js',
  'js/gfx/menu-fx.js',
  'js/gfx/special-particle-fx.js',
  'js/gfx/ambient-fx.js',
  'js/gfx/gplay-fx.js',
  'js/gfx/gfx.js',
  'js/gfx/fx-gfx.js',
  'js/gfx/drop-gfx.js',
  'js/gfx/enemy-gfx.js',
  'js/gfx/boss-gfx.js',
  'js/gfx/projectile-gfx.js',
  'js/gfx/drone-gfx.js',
  'js/gfx/pod-gfx.js',
  'js/gfx/splash-gfx.js',
  'js/gfx/screen-gfx.js',
  'js/gfx/button-gfx.js',
  'js/gfx/text.js',
  'js/gfx/screen-hub-layout-gfx.js',
  'js/gfx/screen-credits-gfx.js',
  'js/gfx/screen-flame-gfx.js',
  'js/gfx/screen-shop-gfx.js',
  'js/gfx/screen-tutorial-gfx.js',
  'js/gfx/screen-status-gfx.js',
  'js/gfx/screen-hub-gfx.js',
  'js/gfx/screen-profile-gfx.js',
  'js/gfx/screen-settings-gfx.js',
  'js/gfx/screen-daily-gfx.js',
  'js/gfx/shapes.js',
  'js/gfx/gradients.js'
];

const audioFiles = [
  'js/audio/audio.js',
  'js/audio/music.js',
  'js/audio/sfx.js',
  'js/audio/boss-audio.js',
  'js/audio/audio-mix.js'
];

const gameFiles = [
  'js/game/game-loop.js',
  'js/game/run-state.js',
  'js/game/game-settings.js',
  'js/game/progression.js',
  'js/game/arcade-mode.js',
  'js/game/campaign-mode.js',
  'js/game/daily-core.js',
  'js/game/daily-spin.js',
  'js/game/daily-pesttrapper.js',
  'js/game/daily-sorter.js',
  'js/game/daily-terpmatch.js',
  'js/game/daily-render.js',
  'js/game/daily-router.js',
  'js/game/daily-mode.js',
  'js/game/game.js'
];

const debugFiles = [
  'js/debug/debug-core.js',
  'js/debug/debug-ui-editor.js',
  'js/debug/debug-persistence.js',
  'js/debug/debug-audio.js',
  'js/debug/debug-tools.js',
  'js/debug/debug-overlay.js',
  'js/debug/debug.js',
  'js/debug/debug-layout.js',
  'js/debug/debug-cheats.js',
  'js/debug/debug-console.js',
  'js/debug/debug-profiler.js'
];

const configFiles = [
  'js/config/config-build.js',
  'js/config/config-assets.js',
  'js/config/config-renderer.js',
  'js/data/device-data.js',
  'js/data/enemy-data.js',
  'js/data/drop-data.js',
  'js/data/weapon-data.js',
  'js/config/config-gameplay.js',
  'js/config/config-mobile.js',
  'js/config/config-bosses.js',
  'js/config/config-campaign.js',
  'js/config/config-ui.js',
  'js/config/config-audio.js',
  'js/config/config-debug.js',
  'js/config/config.js'
];

module.exports = {
  read,
  concat,
  dataFiles,
  renderFiles,
  uiFiles,
  inputFiles,
  gfxFiles,
  audioFiles,
  gameFiles,
  debugFiles,
  configFiles
};
