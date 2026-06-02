#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const pixi = fs.readFileSync(path.join(root, 'js/render/pixi-vfx-layer.js'), 'utf8');
const gameplay = fs.readFileSync(path.join(root, 'js/render/render-gameplay.js'), 'utf8');
const fx = fs.readFileSync(path.join(root, 'js/gfx/fx-gfx.js'), 'utf8');

function assert(rx, msg) {
  const ok = rx instanceof RegExp ? rx.test(pixi + '\n' + gameplay + '\n' + fx) : !!rx;
  if (!ok) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
}

assert(/renderGameplay\(app, renderer\)[\s\S]*renderDrops\(app\)[\s\S]*renderEnemies\(app\)[\s\S]*renderProjectiles\(app\)[\s\S]*renderPlayerWorldLayer\(app\)[\s\S]*renderParticles\(app\)/, 'Pixi gameplay renderer covers drops, enemies, projectiles, player layer and particles');
assert(/textureFromAtlas\(app, key\)[\s\S]*app\?\.spriteAtlases\?\.frames/, 'Pixi gameplay renderer consumes cached sprite atlases');
assert(/drawFxUnder[\s\S]*pixiGameplayRendered[\s\S]*!pixiGameplayRendered[\s\S]*drawDrops[\s\S]*!pixiGameplayRendered[\s\S]*drawEnemies[\s\S]*!pixiGameplayRendered[\s\S]*drawProjectiles[\s\S]*!pixiGameplayRendered[\s\S]*drawPlayerPod[\s\S]*!pixiGameplayRendered[\s\S]*drawDrones[\s\S]*!pixiGameplayRendered[\s\S]*drawWeapons/, 'Canvas2D gameplay sprite hotpaths including player/drone/weapon layer are fallback-only after world-under FX');
assert(/compositeGameplayToCanvas:\s*true/.test(pixi) && /compositeGameplayToWorld\(renderer\)/.test(pixi), 'Pixi gameplay sprites must be composited into the Canvas2D world layer');
assert(/setPixiCanvasVisible\(!composited\)/.test(pixi) && /state\.gameplayContainer\) state\.gameplayContainer\.visible = false/.test(pixi), 'Pixi gameplay sprites must not remain in the DOM overlay layer after world compositing');
assert(/gameplayActive !== true[\s\S]*drawParticles\(ctx, app\)/, 'Canvas2D particles are skipped after Pixi gameplay render');
assert(/global\.BCBSDCPixiVfxLayer = \{ state, init, render, renderGameplay, clearGameplay/, 'Pixi gameplay API is exported');

console.log('OK pixi gameplay renderer smoke');
