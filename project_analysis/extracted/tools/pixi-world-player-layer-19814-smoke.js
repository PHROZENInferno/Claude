#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const pixi = fs.readFileSync(path.join(root, 'js/render/pixi-vfx-layer.js'), 'utf8');
const gameplay = fs.readFileSync(path.join(root, 'js/render/render-gameplay.js'), 'utf8');
function assert(rx, msg) {
  const ok = rx instanceof RegExp ? rx.test(pixi + '\n' + gameplay) : !!rx;
  if (!ok) {
    console.error('[pixi-world-player-layer-19814-smoke] FAIL:', msg);
    process.exit(1);
  }
}
assert(/function renderPlayerWorldLayer\(app\)[\s\S]*renderShield\(app\)[\s\S]*renderPlayerPod\(app\)[\s\S]*renderWeapons\(app\)[\s\S]*renderDrones\(app\)/, 'player pod, weapons and drones are rendered by Pixi world layer');
assert(/renderGameplay\(app, renderer\)[\s\S]*renderProjectiles\(app\)[\s\S]*renderPlayerWorldLayer\(app\)[\s\S]*state\.lastGameplayLayer = "pixi-world"[\s\S]*state\.lastGameplayIncludesPlayer = true/, 'Pixi gameplay path marks complete world-layer render');
assert(/same logical coordinate space as app\.net\/drops\/enemies[\s\S]*getLogicalCanvasSize/, 'Pixi canvas uses logical world coordinates, not DPR backing pixels');
assert(/!pixiGameplayRendered && typeof budGfx\.drawPlayerPod[\s\S]*!pixiGameplayRendered && typeof budGfx\.drawDrones[\s\S]*!pixiGameplayRendered && typeof budGfx\.drawWeapons/, 'Canvas player/drone/weapon drawing is fallback-only');
assert(/compositeGameplayToCanvas:\s*true[\s\S]*compositeGameplayToWorld\(renderer\)/, 'Pixi world can still composite into Canvas2D for HUD ordering');
console.log('[pixi-world-player-layer-19814-smoke] ok');
