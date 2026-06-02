#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) { console.error('[pi-gameplay-performance-19811-smoke] FAIL:', msg); process.exit(1); } }
function has(rel, rx, msg) { const s = read(rel); assert(rx.test(s), `${rel}: ${msg}`); }

const token = 'BCBSDC2-1.9.8-pi-gameplay-perf-r11';
has('src/version.js', /PATCH_VERSION:\s*"1\.9\.8:11"/, 'patch marker 1.9.8:11');
has('src/version.js', /BUILD_CHANNEL:\s*"pi-gameplay-performance-audit"/, 'performance build channel');
has('src/version.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'r11 cache token in version');
has('js/config/config-build.js', /PATCH_VERSION:\s*"1\.9\.8:11"/, 'config-build patch marker');
has('service-worker.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'service worker cache token');
has('service-worker.js', /\.\/js\/core\/performance-mode\.js/, 'performance-mode precached');
has('js/boot/loader-manifest.js', /js\/core\/performance-mode\.js/, 'performance-mode in loader manifest');
has('js/boot/loader-manifest.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'loader manifest r11 cache token');

has('js/core/performance-mode.js', /bcbsdc\.performanceMode/, 'localStorage override key');
has('js/core/performance-mode.js', /linux-arm-desktop/, 'Pi/Linux ARM detection reason');
has('js/core/performance-mode.js', /dprCap:\s*pi \? 0\.82/, 'Pi DPR cap');
has('js/core/performance-mode.js', /bufferDprCap:\s*pi \? 0\.82/, 'Pi buffer DPR cap');
has('js/core/performance-mode.js', /disableShadowBlur/, 'shadow blur disabled in lite render');
has('js/core/performance-mode.js', /collisionGrid:\s*true/, 'collision grid flag enabled');

has('js/render/render-profiles.js', /desktopPi:\s*\{[\s\S]*label:\s*"RASPBERRY PI \/ SBC"/, 'desktopPi profile');
has('js/render/render-profiles.js', /function\s+isArmDesktopLike/, 'ARM desktop detector');
has('js/render/render-profiles.js', /return\s+"desktopPi"/, 'auto profile returns desktopPi');
has('js/render/render-profiles.js', /if \(cores <= 4\) return "desktopLow"/, 'low-core desktops no longer desktopHigh');
has('js/render/render-profiles.js', /allowSpriteFilter:\s*profile\.allowSpriteFilter !== false/, 'sprite filter budget exported');
has('js/render/canvas-manager.js', /BCBSDCPerformanceMode\?\.dprCap/, 'visible canvas DPR cap');
has('js/render/canvas-manager.js', /BCBSDCPerformanceMode\?\.bufferDprCap/, 'offscreen buffer DPR cap');
has('js/systems/systems.js', /registerSystem\(app,\s*"performance"[\s\S]*BCBSDCPerformanceMode\?\.beginFrame/, 'performance system registered');

has('js/systems/combat-system.js', /function\s+buildEnemyCollisionGrid/, 'enemy collision grid builder');
has('js/systems/combat-system.js', /function\s+getProjectileCollisionCandidates/, 'collision candidate lookup');
has('js/systems/combat-system.js', /trailGapMul/, 'projectile trail gap multiplier');
has('js/systems/combat-system.js', /projectiles\.length\s*=\s*writeIndex/, 'projectiles compacted in-place');
has('js/systems/enemy-system.js', /enemies\.length\s*=\s*writeIndex/, 'enemies compacted in-place');
has('js/systems/drop-system.js', /drops\.length\s*=\s*writeIndex/, 'drops compacted in-place');
has('js/systems/fx-system.js', /maxParticlesPerFrame/, 'per-frame particle budget');
has('js/systems/fx-system.js', /maxHitShaders/, 'hit shader cap');
has('js/systems/vfx-subsystem.js', /maxVfxTransient/, 'transient VFX cap');
has('js/gfx/projectile-gfx.js', /projectileRenderCap/, 'projectile render cap');
has('js/gfx/enemy-gfx.js', /disableSpriteFilter/, 'enemy sprite filters disabled in lite mode');
has('js/gfx/drop-gfx.js', /disableSpriteFilter/, 'drop sprite filters disabled in lite mode');
has('js/render/render-gameplay.js', /liteRender[\s\S]*allowInGameAmbientFx/, 'gameplay ambient FX disabled in lite render');
has('js/boot/preload.js', /function\s+isLowPowerPreloadTarget/, 'low-power preload target detection');
has('js/boot/preload.js', /phaseConcurrency/, 'phase concurrency helper');
has('js/boot/preload.js', /phaseYieldEvery/, 'phase yield helper');

has('docs/CHANGELOG.md', /1\.9\.8:11[\s\S]*Raspberry Pi[\s\S]*Gameplay Performance/, 'changelog documents r11 performance');
has('docs/BCBSDCR1.9.8_r11_pi_gameplay_performance_patch_notes.md', /desktopPi[\s\S]*Kollisionsgrid[\s\S]*Preload/, 'r11 patch notes document fixes');
console.log('[pi-gameplay-performance-19811-smoke] ok');
