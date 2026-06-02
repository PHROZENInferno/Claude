/**
 * js/boot/loader-manifest.js
 * Block-based runtime script manifest for BudCatcher BudStorm - Drop Control.
 * Loader keeps orchestration here so boot order is auditable without editing loader core.
 */
(function installBCBSDCLoaderManifest(global) {
  "use strict";

  // Legacy smoke cache token: BCBSDC2-1.9.8-pi-gameplay-perf-r11
  // Legacy smoke cache token: BCBSDC2-1.9.8-level-transition-spawn-reset-r12
  const manifest = {
    version: "1.9.8",
    clientVersion: "BCBSDC2-1.9.8",
    cacheVersion: "BCBSDC2-1.9.8-pixi-migration-hud-r28",
    css: [
          "css/base.css",
          "css/mobile.css"
    ],
    optional: {
      pixi: [
              "vendor/pixi/pixi.min.js"
      ]
    },
    blocks: [
      {
        id: "boot-core",
        required: true,
        scripts: [
                  "src/version.js",
                  "js/boot/globals.js",
                  "js/boot/runtime-env.js",
                  "js/boot/boot.js",
                  "js/boot/preload.js"
        ]
      },
      {
        id: "config-data",
        required: true,
        scripts: [
                  "js/config/config-build.js",
                  "js/config/config_strings_de.js",
                  "js/config/config_language.js",
                  "js/config/config-assets.js",
                  "js/config/config-renderer.js",
                  "js/render/render-profiles.js",
                  "js/data/device-data.js",
                  "js/data/enemy-data.js",
                  "js/data/drop-data.js",
                  "js/data/weapon-data.js",
                  "js/data/attract-mode-data.js",
                  "js/config/config-gameplay.js",
                  "js/config/config-mobile.js",
                  "js/data/boss-data.js",
                  "js/config/config-bosses.js",
                  "js/config/config-campaign.js",
                  "js/config/config-ui.js",
                  "js/config/config-audio.js",
                  "js/config/config-debug.js",
                  "js/config/config.js",
                  "js/config/config.generated.js"
        ]
      },
      {
        id: "core-runtime",
        required: true,
        scripts: [
                  "js/services/security-client.js",
                  "js/core/constants.js",
                  "js/core/math.js",
                  "js/core/rect.js",
                  "js/core/event-bus.js",
                  "js/core/clock.js",
                  "js/core/game-core.js",
                  "js/core/quality-profile.js",
                  "js/core/performance-mode.js",
                  "js/core/graphics-benchmark.js",
                  "js/core/viewport.js",
                  "js/core/mobile-fullscreen.js",
                  "js/core/pwa-install.js",
                  "js/core/app-start-gate.js",
                  "js/core/pwa-update-manager.js",
                  "js/core/storage-cache.js",
                  "js/core/utils.js",
                  "js/core/video-guard.js",
                  "js/core/app-state.js"
        ]
      },
      {
        id: "content-services",
        required: true,
        scripts: [
                  "js/data/assets.js",
                  "js/data/asset-pipeline.js",
                  "js/data/content.js",
                  "js/data/badge-registry.js",
                  "js/data/daily-data.js",
                  "js/data/community-challenges.js",
                  "js/data/badges-data.js",
                  "js/data/campaign-data.js",
                  "js/services/api-client.js",
                  "js/services/runtime-config-service.js",
                  "js/services/share-service.js",
                  "js/core/build-diagnostics.js",
                  "js/ui/player-name.js",
                  "js/services/profile-service.js",
                  "js/services/score-service.js",
                  "js/services/session-service.js",
                  "js/services/daily-service.js"
        ]
      },
      {
        id: "entities-game",
        required: true,
        scripts: [
                  "js/entities/player.js",
                  "js/entities/enemies.js",
                  "js/entities/projectiles.js",
                  "js/entities/bosses.js",
                  "js/entities/particles.js",
                  "js/entities/drops.js",
                  "js/entities/drones.js",
                  "js/game/tutorial-focus.js",
                  "js/game/game-loop.js",
                  "js/core/game-loop-core.js",
                  "js/game/run-state.js",
                  "js/game/game-settings.js",
                  "js/game/progression.js",
                  "js/game/arcade-variants.js",
                  "js/game/arcade-mode.js",
                  "js/game/campaign-mode.js",
                  "js/game/daily-core.js",
                  "js/game/daily-spin.js",
                  "js/game/daily-pesttrapper.js",
                  "js/game/daily-sorter.js",
                  "js/game/daily-terpmatch.js",
                  "js/game/daily-render.js",
                  "js/game/daily-router.js",
                  "js/game/daily-mode.js"
        ]
      },
      {
        id: "gameplay-systems",
        required: true,
        scripts: [
                  "js/systems/systems.js",
                  "js/systems/scoring-system.js",
                  "js/systems/level-system.js",
                  "js/systems/spawn-profile.js",
                  "js/systems/spawn-system.js",
                  "js/systems/drop-system.js",
                  "js/systems/enemy-system.js",
                  "js/systems/combat-system.js",
                  "js/systems/hotpaths/spawn-hotpath.js",
                  "js/systems/hotpaths/drop-hotpath.js",
                  "js/systems/hotpaths/combat-hotpath.js",
                  "js/systems/weapon-system.js",
                  "js/systems/drone-system.js",
                  "js/systems/boss-system.js",
                  "js/systems/fx-system.js",
                  "js/systems/vfx-subsystem.js",
                  "js/systems/badge-system.js",
                  "js/systems/mission-system.js",
                  "js/systems/anticheat-system.js"
        ]
      },
      {
        id: "gfx",
        required: true,
        scripts: [
                  "js/gfx/helper-fx.js",
                  "js/gfx/ambient-fx-core.js",
                  "js/gfx/ambient-particle-fx.js",
                  "js/gfx/dialog-fx.js",
                  "js/gfx/menu-fx.js",
                  "js/gfx/special-particle-fx.js",
                  "js/gfx/ambient-fx.js",
                  "js/gfx/gplay-fx.js",
                  "js/gfx/gfx.js",
                  "js/gfx/fx-gfx.js",
                  "js/gfx/drop-gfx.js",
                  "js/gfx/enemy-gfx.js",
                  "js/gfx/boss-gfx.js",
                  "js/gfx/projectile-gfx.js",
                  "js/gfx/drone-gfx.js",
                  "js/gfx/pod-gfx.js",
                  "js/gfx/splash-gfx.js",
                  "js/gfx/screen-gfx.js",
                  "js/gfx/button-gfx.js",
                  "js/gfx/text.js",
                  "js/gfx/screen-hub-layout-gfx.js",
                  "js/gfx/screen-credits-gfx.js",
                  "js/gfx/screen-flame-gfx.js",
                  "js/gfx/screen-shop-gfx.js",
                  "js/gfx/screen-tutorial-gfx.js",
                  "js/gfx/screen-status-gfx.js",
                  "js/gfx/screen-hub-gfx.js",
                  "js/gfx/screen-profile-gfx.js",
                  "js/gfx/screen-settings-gfx.js",
                  "js/gfx/screen-daily-gfx.js",
                  "js/gfx/shapes.js",
                  "js/gfx/gradients.js"
        ]
      },
      {
        id: "audio",
        required: true,
        scripts: [
                  "js/audio/audio.js",
                  "js/audio/music.js",
                  "js/audio/sfx.js",
                  "js/audio/boss-audio.js",
                  "js/audio/audio-mix.js"
        ]
      },
      {
        id: "ui",
        required: true,
        scripts: [
                  "js/ui/ui.js",
                  "js/ui/dialog-guard.js",
                  "js/ui/mobile-dialog-checker.js",
                  "js/ui/layout.js",
                  "js/ui/hud-layout.js",
                  "js/ui/hud-state-api.js",
                  "js/ui/menu-layout.js",
                  "js/ui/campaign-layout.js",
                  "js/ui/hit-testing.js",
                  "js/ui/buttons.js",
                  "js/ui/attract-video-overlay.js",
                  "js/systems/idle-attract-system.js",
                  "js/ui/dialogs.js",
                  "js/ui/screens.js"
        ]
      },
      {
        id: "renderer",
        required: true,
        scripts: [
                  "js/render/dirty-tracker.js",
                  "js/render/offscreen-cache.js",
                  "js/render/render-backend.js",
                  "js/render/pixi-vfx-layer.js",
                  "js/render/pixi-stage-manager.js",
                  "js/render/pixi-assets-bridge.js",
                  "js/render/gpu-shader-layer.js",
                  "js/render/canvas2d-renderer-adapter.js",
                  "js/render/renderer.js",
                  "js/render/sprite-atlas.js",
                  "js/render/sprite-atlas-prebuilt.js",
                  "js/render/render-profiler.js",
                  "js/render/canvas-manager.js",
                  "js/render/render-context.js",
                  "js/render/render-pause-cache.js",
                  "js/render/render-layout.js",
                  "js/render/render-buffers.js",
                  "js/render/render-background.js",
                  "js/render/render-gameplay.js",
                  "js/render/hud/hud-assets.js",
                  "js/render/hud/hud-primitives.js",
                  "js/render/hud/hud-panel.js",
                  "js/render/hud/hud-overlay-canvas.js",
                  "js/render/hud/hud-main.js",
                  "js/render/hud/hud-pixi.js",
                  "js/render/render-hud.js",
                  "js/render/render-overlays.js",
                  "js/render/render-intro-screen.js",
                  "js/render/render-menu-screens.js",
                  "js/render/render-campaign-screens.js",
                  "js/render/render-gameover-screen.js",
                  "js/render/render-screens.js",
                  "js/render/render-fx.js",
                  "js/render/render-debug.js",
                  "js/render/render-pipeline.js",
                  "js/render/sprites.js"
        ]
      },
      {
        id: "input",
        required: true,
        scripts: [
                  "js/input/input.js",
                  "js/input/input-actions.js",
                  "js/input/dom-inputs.js",
                  "js/input/pointer-input.js",
                  "js/input/keyboard-input.js",
                  "js/input/gamepad-input.js",
                  "js/input/touch-input.js",
                  "js/input/input-settings-router.js",
                  "js/input/input-menu-router.js",
                  "js/input/input-campaign-router.js",
                  "js/input/input-profile-router.js",
                  "js/input/input-pointer-router.js",
                  "js/input/input-router.js"
        ]
      },
      {
        id: "game-entry",
        required: true,
        scripts: [
                  "js/game/game.js"
        ]
      }
    ],
    debugBlocks: [
      {
        id: "debug-core",
        required: false,
        scripts: [
                  "js/debug/debug-profiler.js",
                  "js/debug/debug-core.js",
                  "js/debug/debug-ui-editor.js",
                  "js/debug/debug-persistence.js",
                  "js/debug/debug-audio.js"
        ]
      },
      {
        id: "debug-tools",
        required: false,
        scripts: [
                  "js/debug/debug-tools.js",
                  "js/debug/debug-overlay.js",
                  "js/debug/debug.js",
                  "js/debug/debug-layout.js",
                  "js/debug/debug-cheats.js",
                  "js/debug/debug-console.js"
        ]
      }
    ]
  };

  global.BCBSDC_LOADER_MANIFEST = Object.freeze(manifest);
})(window);

/* Source baseline: 1.4.0 */
