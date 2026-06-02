#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
function read(file) { return fs.readFileSync(path.join(__dirname, '..', file), 'utf8'); }
function assert(condition, message) { if (!condition) { console.error(`FAIL: ${message}`); process.exit(1); } }
const variants = read('js/game/arcade-variants.js');
const menu = read('js/input/input-menu-router.js');
const anticheat = read('js/systems/anticheat-system.js');
const atlas = read('js/render/sprite-atlas.js');
const sfx = read('js/audio/sfx.js');
const audioConfig = read('js/config/config-audio.js');
assert(/const scope = "all";\s*const period = "all";/.test(variants), 'Hall leaderboard metadata must request persistent all-time boards');
assert(/api\.loadTopScores\(board\.key, 10, board\.period \|\| "all"\)/.test(menu), 'Hall loader must default board requests to all-time scores');
assert(/retryAll/.test(menu) && /api\.loadTopScores\(board\.key, 10, "all"\)/.test(menu), 'Hall loader must retry all-time if scoped boards are empty');
assert(/ensureHallOfFlameLoad\?\.\(true\)/.test(anticheat) && /loadedAt: 0/.test(anticheat), 'Accepted submits must invalidate and refresh Hall of Flame data');
assert(/restorePersistentCache = options\.restorePersistentCache === true/.test(atlas), 'Persistent atlas restore must be opt-in to avoid splash flicker');
assert(/saveToCache\(app\.spriteAtlases/.test(atlas) && /catch\?\.\(\(\) => \{\}\)/.test(atlas), 'Atlas persistence must not block the loading renderer');
assert(/enabled: false/.test(audioConfig), 'Default audio-sprite manifest must stay disabled until the packed MP3 ships');
assert(/raw\.enabled !== true/.test(sfx) && /!this\.audioSpritesEnabled/.test(sfx), 'Audio sprite playback must not fetch missing sprite packs when disabled');
console.log('highscore hall period/refresh regression smoke ok');
