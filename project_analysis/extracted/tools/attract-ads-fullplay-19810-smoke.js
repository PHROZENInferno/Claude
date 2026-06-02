#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) { console.error('[attract-ads-fullplay-19810-smoke] FAIL:', msg); process.exit(1); } }
function has(rel, rx, msg) { const s = read(rel); assert(rx.test(s), `${rel}: ${msg}`); }

const token = 'BCBSDC2-1.9.8-attract-ads-fullplay-r10';
has('src/version.js', /PATCH_VERSION:\s*"1\.9\.8:10"/, 'patch marker 1.9.8:10');
has('src/version.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'active r10 cache token');
has('js/config/config-build.js', /BUILD_CHANNEL:\s*"attract-ads-fullplay-audit"/, 'build channel');
has('service-worker.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'service worker cache token');

has('js/data/attract-mode-data.js', /version:\s*"1\.9\.8:10"/, 'attract config version');
has('js/data/attract-mode-data.js', /action:\s*\{[\s\S]*actionplay\.mp4[\s\S]*playFull:\s*true[\s\S]*fallbackMaxMs:\s*1800000[\s\S]*maxMs:\s*0/, 'actionplay full playback config');
has('js/data/attract-mode-data.js', /tutorial:\s*\{[\s\S]*tutorialplay\.mp4[\s\S]*playFull:\s*true[\s\S]*fallbackMaxMs:\s*900000[\s\S]*maxMs:\s*0/, 'tutorialplay full playback config');
has('js/data/attract-mode-data.js', /adSweep:\s*\{[\s\S]*secondsPerAd:\s*6[\s\S]*assets\/img\/ads\/ad1\.png[\s\S]*assets\/img\/ads\/ad6\.png/, 'ad sweep ad1-ad6 configured');

has('js/ui/attract-video-overlay.js', /wantsFullPlayback[\s\S]*natural end[\s\S]*loadedmetadata/, 'video overlay treats maxMs as watchdog for full playback');
has('js/systems/idle-attract-system.js', /sequence\s*=\s*\["intro",\s*"action",\s*"tutorial",\s*"scores",\s*"ads",\s*"menu_return"\]/, 'attract sequence includes ads before menu return');
has('js/systems/idle-attract-system.js', /function\s+startAdSweep[\s\S]*state\.phase\s*=\s*"ads"/, 'ad phase start implemented');
has('js/systems/idle-attract-system.js', /function\s+renderAdSweep[\s\S]*drawImageContain[\s\S]*attract\.ads\.title/, 'canvas ad sweep renderer implemented');
has('js/systems/idle-attract-system.js', /state\.phase === "ads"[\s\S]*renderAdSweep/, 'ad phase rendered by canvas overlay');

for (let i = 1; i <= 6; i += 1) {
  has('js/data/assets.js', new RegExp(`key:\\s*"ad${i}"[\\s\\S]*assets/img/ads/ad${i}\\.png[\\s\\S]*domain:\\s*"ads"`), `ad${i} manifest asset`);
}
for (const lang of ['de','en','nl','pt','zh']) {
  assert(read(`js/config/config_strings_${lang}.js`).includes('"attract.ads.title"'), `${lang} missing attract.ads.title`);
}

has('docs/CHANGELOG.md', /1\.9\.8:10[\s\S]*ad1\.png[\s\S]*ad6\.png[\s\S]*natürlichen Videoende/, 'changelog documents ads and full playback');
has('docs/PRELOAD_AND_ASSETS.md', /1\.9\.8:10[\s\S]*assets\/img\/ads\/ad1\.png[\s\S]*assets\/img\/ads\/ad6\.png[\s\S]*Watchdog-Fallbacks/, 'asset docs document ads and full playback');
console.log('[attract-ads-fullplay-19810-smoke] ok');
