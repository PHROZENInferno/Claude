const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exit(1); } }
const level = read('js/systems/level-system.js');
const systems = read('js/systems/systems.js');
const combat = read('js/systems/combat-system.js');
const build = read('js/config/config-build.js');
assert(/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build), 'version 1.9.7');
assert(/rotateArcadeParallaxAfterBoss\(app, levelBeforeUp, \{ deferApply: true \}\)/.test(level), 'level-system defers parallax apply');
assert(/playLevelIntroForParallaxShift/.test(level), 'parallax shift intro function exists');
assert(!/safeLevel\s*%\s*5/.test(level), 'old every-5-level intro rule removed');
assert(/options\.deferApply === true/.test(systems), 'system core supports deferred parallax apply');
assert(/return shift;/.test(systems), 'parallax rotation returns shift descriptor');
assert(/parallaxSrcOverride/.test(combat), 'combat intro accepts parallax src override');
assert(/applyArcadeParallax\(app, episode, options\)/.test(combat), 'intro applies override through transition finish');
console.log('parallax-levelintro-flow-smoke OK');
