#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(rel){ if(!fs.existsSync(path.join(root, rel))) throw new Error(`${rel} missing`); }
function assert(cond,msg){ if(!cond) throw new Error(msg); }
['service-worker.js','offline.html','js/core/pwa-update-manager.js','js/services/share-service.js','js/data/community-challenges.js','js/game/arcade-variants.js','js/gfx/screen-tutorial-gfx.js','js/render/render-menu-screens.js'].forEach(exists);
const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker must be 1.4.9');
const sw = read('service-worker.js');
assert(sw.includes('BCBSDC2-1.9.8') && sw.includes('networkFirst') && sw.includes('cacheFirst') && sw.includes('offline.html'), 'service worker must implement version cache/offline shell/network/cache strategies');
assert(sw.includes('SKIP_WAITING') && sw.includes('CLEAR_BCBSDC_CACHES'), 'service worker must support update and cache clear messages');
const pwa = read('js/core/pwa-update-manager.js');
assert(pwa.includes('bcbsdc-update-overlay') && pwa.includes('clearCaches') && pwa.includes('runtime-diagnostics.html'), 'PWA manager must expose update overlay + clear/debug controls');
const share = read('js/services/share-service.js');
assert(share.includes('drawScorecard') && share.includes('toDataURL("image/png")') && share.includes('new File') && share.includes('navigator.share'), 'share service must generate scorecard PNG and share it');
const challenges = read('js/data/community-challenges.js');
assert(challenges.includes('stableSeed') && challenges.includes('Daily Bud Bunker') && challenges.includes('Weekend Classic Storm'), 'community challenges must expose daily/weekly seeds');
const variants = read('js/game/arcade-variants.js');
assert(variants.includes('accentColor') && variants.includes('sfxStart') && variants.includes('period: context.period'), 'arcade variants must include colors/sfx/leaderboard period context');
const menu = read('js/render/render-menu-screens.js');
assert(menu.includes('activeSubmenu === "arcade"') && menu.includes('mode?.description'), 'arcade submenu must draw mode descriptions');
const tutorial = read('js/gfx/screen-tutorial-gfx.js');
assert(tutorial.includes('First-Run Mini-Tutorial') && tutorial.includes('Classic: alles zählt'), 'tutorial must contain first-run mini tutorial');
const api = read('server/api.php');
const sql = read('server/sql_runtime/rewards_runs.php');
assert(api.includes("$_GET['period']") && sql.includes('periodStartMs'), 'backend highscore top must support period filtering');
console.log('pwa-community-141-smoke ok');
