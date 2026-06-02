const fs = require('fs');
function read(p){ return fs.readFileSync(p,'utf8'); }
function assert(c,m){ if(!c){ throw new Error(m); } }
const build=read('js/config/config-build.js');
assert(/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build),'version 1.9.7');
const bench=read('js/core/graphics-benchmark.js');
assert(bench.includes('runPhase') && bench.includes('pixi-vfx') && bench.includes('gpu-shader') && bench.includes('p95Ms'),'proper multi-phase benchmark');
const menu=read('js/ui/menu-layout.js');
assert(menu.includes('placeProfileTopButton') && menu.includes('No per-menu/debug drift'),'central player button layout');
const arcade=read('js/game/arcade-mode.js');
assert(arcade.includes('135 + arcadeEventRandom(app) * 45') && arcade.includes('earlyGate = elapsed >= 95'),'arcade event interval 2.25-3 min');
const fx=read('js/systems/fx-system.js') + read('js/systems/vfx-subsystem.js');
assert(fx.includes('shader.windTrail') && fx.includes('fanGustBlownAway'),'wind trail shader and blow-away');
const combat=read('js/systems/combat-system.js');
assert(/10: \{[^\n]*hardpoints:\s*\[-16, 0, 16\]/.test(combat),'level 10 three projectiles');
const scoring=read('js/systems/scoring-system.js');
assert(scoring.includes('emitPodComboAura') && !scoring.includes('COMBO x${app.run.combo}'),'combo splash removed, glow kept');
const level=read('js/systems/level-system.js');
assert(level.includes('playLevelIntroForParallaxShift') && level.includes('rotateArcadeParallaxAfterBoss'),'level intro flow');
const loader=read('js/boot/loader.js')+'\n'+read('js/boot/loader-manifest.js');
assert(loader.includes('js/ui/dialog-guard.js'),'dialog guard loaded');
console.log('phase59-polish-smoke ok');
