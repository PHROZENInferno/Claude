#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){return fs.readFileSync(path.join(root, rel), 'utf8');}
function assert(cond, msg){if(!cond){console.error('[attract-mode-1989-smoke] FAIL:', msg); process.exit(1);}}
function has(rel, pattern, msg){const s=read(rel); assert(pattern.test(s), `${rel}: ${msg}`);}

has('src/version.js', /PATCH_VERSION:\s*"1\.9\.8:10"/, 'patch version 1.9.8:10');
has('src/version.js', /BCBSDC2-1\.9\.8-attract-ads-fullplay-r10/, 'r9 cache token');
has('js/config/config-build.js', /BUILD_CHANNEL:\s*"attract-ads-fullplay-audit"/, 'build channel');
has('service-worker.js', /BCBSDC2-1\.9\.8-attract-ads-fullplay-r10/, 'service worker cache token');
has('service-worker.js', /isVideoAsset[\s\S]*request\.headers\.has\('range'\)[\s\S]*fetch\(request\)/, 'video range requests bypass cache');

has('js/boot/loader-manifest.js', /js\/data\/attract-mode-data\.js/, 'attract data in loader manifest');
has('js/boot/loader-manifest.js', /js\/ui\/attract-video-overlay\.js/, 'video overlay in loader manifest');
has('js/boot/loader-manifest.js', /js\/systems\/idle-attract-system\.js/, 'idle system in loader manifest');

has('js/data/attract-mode-data.js', /idleDelayMs:\s*\{\s*min:\s*120000,\s*max:\s*180000\s*\}/, '120-180s idle delay');
has('js/data/attract-mode-data.js', /menuReturnMs:\s*30000/, '30s menu return loop');
has('js/data/attract-mode-data.js', /actionplay\.mp4/, 'actionplay.mp4 configured');
has('js/data/attract-mode-data.js', /tutorialplay\.mp4/, 'tutorialplay.mp4 configured');
has('js/data/attract-mode-data.js', /segmentCount:\s*4[\s\S]*segmentMs:\s*28000/, 'four 28s action segments configured');
has('js/data/attract-mode-data.js', /adSweep:[\s\S]*assets\/img\/ads\/ad1\.png[\s\S]*assets\/img\/ads\/ad6\.png/, 'ad sweep assets configured');
has('js/data/attract-mode-data.js', /highscoreSweep:\s*\{[\s\S]*secondsPerBoard:\s*7[\s\S]*record_combo[\s\S]*record_clean/, 'live highscore sweep boards and records');

has('js/systems/idle-attract-system.js', /sequence\s*=\s*\["intro",\s*"action",\s*"tutorial",\s*"scores",\s*"ads",\s*"menu_return"\]/, 'sequence intro/action/tutorial/scores/ads/menu_return');
has('js/systems/idle-attract-system.js', /computeScoreBoards[\s\S]*getHallBoards/, 'score sweep uses live Hall boards');
has('js/systems/idle-attract-system.js', /drawLeaderboardList/, 'score sweep draws live leaderboard lists');
has('js/systems/idle-attract-system.js', /Highest Combo[\s\S]*Clean Run Champion[\s\S]*drawRecordBoard/, 'record boards included');
has('js/systems/idle-attract-system.js', /handleInput[\s\S]*abort\(/, 'input aborts attract mode');
has('js/systems/idle-attract-system.js', /system\.userGesture[\s\S]*abort/, 'EventBus user gesture abort');
has('js/game/game-loop.js', /BCBSDCAttractMode\?\.update/, 'game loop updates attract mode');
has('js/render/render-pipeline.js', /BCBSDCAttractMode\?\.renderCanvasOverlay/, 'render pipeline draws highscore sweep');
has('js/input/input-router.js', /BCBSDCAttractMode\?\.handleInput[\s\S]*canvas:pointerdown/, 'pointer input abort guard');
has('js/input/input-router.js', /BCBSDCAttractMode\?\.handleInput[\s\S]*keyboard:keydown/, 'keyboard input abort guard');
has('js/input/input-router.js', /BCBSDCAttractMode\?\.handleInput[\s\S]*canvas:wheel/, 'wheel input abort guard');


// NERO TerpBooster drop item: real asset path is external asset-pack data, code path is active.
has('js/data/drop-data.js', /neroTerpBooster:\s*\{[\s\S]*label:\s*"NERO TerpBooster"[\s\S]*spriteKey:\s*"itemNeroTerpBooster"[\s\S]*effect:\s*"giantBudBurst"/, 'NERO TerpBooster drop type');
has('js/data/drop-data.js', /giantBud:\s*\{[\s\S]*label:\s*"Giant Bud"[\s\S]*spawnedBy:\s*"neroTerpBooster"/, 'Giant Bud reward drop type');
has('js/data/device-data.js', /neroTerpBooster:\s*\[[\s\S]*assets\/img\/items\/nero-item\.png/, 'nero-item asset path');
has('js/data/assets.js', /itemNeroTerpBooster[\s\S]*neroTerpBooster/, 'nero asset manifest key');
has('js/systems/spawn-system.js', /neroTerpBooster:\s*allowHighTier/, 'NERO spawn weighting');
has('js/systems/drop-system.js', /function\s+triggerNeroGiantBudDrops[\s\S]*type:\s*"giantBud"[\s\S]*neroTerpBoosterBursts/, 'NERO triggers Giant Bud drops');
has('js/systems/drop-system.js', /if \(type === "neroTerpBooster"\)[\s\S]*triggerNeroGiantBudDrops[\s\S]*NERO TERPBOOSTER/, 'NERO collect path');
has('js/game/arcade-variants.js', /UTILITY_ITEM_TYPES[\s\S]*neroTerpBooster/, 'NERO allowed as utility item');
has('js/gfx/screen-tutorial-gfx.js', /neroTerpBooster[\s\S]*triggert Giant-Bud-Drops/, 'help includes NERO');
has('js/game/tutorial-focus.js', /neroTerpBooster[\s\S]*Giant-Bud-Drop-Burst/, 'arcade tutorial focus includes NERO');

for (const lang of ['de','en','nl','pt','zh']) {
  const s = read(`js/config/config_strings_${lang}.js`);
  for (const key of ['attract.skipHint','attract.action.title','attract.tutorial.title','attract.scores.title','attract.scores.live','attract.ads.title','drop.neroTerpBooster.name','drop.neroTerpBooster.help','drop.giantBud.name','drop.giantBud.help']) {
    assert(s.includes(`"${key}"`), `language ${lang} missing ${key}`);
  }
}

has('README.md', /1\.9\.8:10[\s\S]*Attract Mode[\s\S]*NERO TerpBooster/, 'README documents 1.9.8:10 Attract Mode and NERO');
has('docs/CHANGELOG.md', /1\.9\.8:10[\s\S]*actionplay\.mp4[\s\S]*tutorialplay\.mp4[\s\S]*Highscore[\s\S]*NERO/, 'changelog documents attract mode and NERO');
has('docs/PRELOAD_AND_ASSETS.md', /actionplay\.mp4[\s\S]*tutorialplay\.mp4[\s\S]*Range Requests[\s\S]*nero-item\.png/, 'asset docs mention videos, range requests and NERO asset');

console.log('[attract-mode-1989-smoke] ok');
