const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exit(1); } }
const splash = read('js/gfx/splash-gfx.js');
const game = read('js/game/game.js');
const intro = read('js/render/render-intro-screen.js');
const build = read('js/config/config-build.js');
assert(/async function prewarmSplashAtlases/.test(splash), 'splash prewarm must be async');
assert(/mobileCoreLimit/.test(splash) && /deferredSplashPrewarm/.test(splash), 'mobile deferred splash prewarm must exist');
assert(/await Promise\.resolve\(window\.BudGfx\.prewarmSplashAtlases/.test(game), 'game init must await async prewarm');
assert(/registerTask\(app, "splash"/.test(game), 'splash must have its own loading task');
assert(/loading\?\.label/.test(intro) && /dots/.test(intro), 'loading screen must show active label and dots');
assert(/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build), 'build version must be 1.9.7');
console.log('mobile-loading-progress-smoke OK');
