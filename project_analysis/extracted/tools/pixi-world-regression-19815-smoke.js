#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
function assert(cond, msg) {
  if (!cond) {
    console.error('[pixi-world-regression-19815-smoke] FAIL:', msg);
    process.exit(1);
  }
}
const pixi = read('js/render/pixi-vfx-layer.js');
const pointer = read('js/input/input-pointer-router.js');
const progression = read('js/game/progression.js');
const dropSystem = read('js/systems/drop-system.js');
const spawnSystem = read('js/systems/spawn-system.js');
const drops = read('js/entities/drops.js');
const version = read('src/version.js');
const build = read('js/config/config-build.js');

assert(/PATCH_VERSION:\s*"1\.9\.8:16"/.test(version), 'src/version patch marker 1.9.8:16 missing');
assert(/CODE_CACHE_VERSION:\s*"BCBSDC2-1\.9\.8-pixi-shield-anchor-r16"/.test(build), 'config-build r16 cache token missing');
assert(/One-click player select[\s\S]*await core\.startWithSelectedProfile\(core\.app, core\.renderer\)/.test(pointer), 'profile row must activate selected player with one click');
assert(!/core\.app\.scene\s*=\s*Scenes\.PROFILE_CONFIRM;\s*core\.relayoutUI\(\);\s*return;/.test(pointer), 'profile row must not force confirm click for normal select');
assert(/function drawPixiProjectileTrail\(app, p, size, life\)/.test(pixi), 'Pixi projectile trail port missing');
assert(/trail === "beam"[\s\S]*beamBurst[\s\S]*trail === "spark" \|\| trail === "swarm"[\s\S]*trail === "flame"[\s\S]*trail === "vortex"/.test(pixi), 'Pixi trails must cover Canvas2D beam/spark/flame/vortex branches');
assert(/function drawPixiProjectileCore\(app, p, size, life\)/.test(pixi), 'Pixi projectile core port missing');
assert(/shape === "beamBurst"[\s\S]*shape === "needle" \|\| shape === "beam"[\s\S]*shape === "rocket" \|\| shape === "missile"[\s\S]*shape === "grenade"[\s\S]*shape === "flame"[\s\S]*shape === "nanite"[\s\S]*shape === "fracture"/.test(pixi), 'Pixi projectile cores must cover Canvas2D shape branches');
assert(/getPlayerPodFxOffsetY\(\)[\s\S]*fillRotatedEllipse\(center\.x, center\.y[\s\S]*strokeRotatedEllipse\(center\.x, center\.y[\s\S]*combat\.shieldHitFx = nextFx/.test(pixi), 'shield bubble must render in Pixi world with visible layers and hit cleanup');
assert(/triggerUvLaserTimeSlow\(app, durationMs = 10000, scale = 0\.30\)/.test(progression), 'UV timeSlow default scale must be stronger');
assert(/fadeInMs:\s*260[\s\S]*fadeOutMs:\s*1450/.test(progression), 'UV fade timings must be stronger/readable');
assert(/triggerUvLaserTimeSlow\(app, 10000, 0\.30\)/.test(dropSystem), 'UV pickup must request stronger slow scale');
assert(/function getEarlyDropTempoScale\(app\)/.test(spawnSystem) && /function getEarlyDropTempoScale\(app\)/.test(drops), 'drop speed ramp helper missing from spawn and entity fallback');
assert(/0\.70 \+ difficulty \* 0\.028/.test(spawnSystem) && /baseDropVy = cfg\.vy \* \(1 \+ app\.run\.difficulty \* 0\.038\) \* 0\.34 \* earlyTempo/.test(spawnSystem), 'spawn-system early bud fall speed ramp not applied');
assert(/baseVy = cfg\.vy \* \(1 \+ app\.run\.difficulty \* 0\.038\) \* 0\.34 \* earlyTempo/.test(drops), 'drop entity fallback early bud fall speed ramp not applied');
console.log('[pixi-world-regression-19815-smoke] ok');
