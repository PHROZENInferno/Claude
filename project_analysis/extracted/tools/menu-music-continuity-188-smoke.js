#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const version = read('src/version.js');
const loop = read('js/game/game-loop.js');
const music = read('js/audio/music.js');
const release = read('tools/release-smoke.js');

assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(/function\s+isMenuMusicScene\s*\(scene\)/.test(loop), 'menu music scene classifier must exist');
assert(/scene\s*===\s*Scenes\.PROFILE_MESSAGES/.test(loop), 'PROFILE_MESSAGES must be treated as menu music scene');
assert(/scene\s*===\s*Scenes\.CAMPAIGN_SELECT/.test(loop), 'CAMPAIGN_SELECT must be treated as menu music scene');
assert(/const\s+isMenuScene\s*=\s*isMenuMusicScene\(scene\)/.test(loop), 'current scene must use centralized menu music classifier');
assert(/const\s+wasMenuScene\s*=\s*isMenuMusicScene\(prevScene\)/.test(loop), 'previous scene must use centralized menu music classifier');
assert(/if\s*\(!isMenuScene\s*&&\s*wasMenuScene\)/.test(loop), 'music must stop only when leaving all menu music scenes');
assert(!/scene\s*===\s*Scenes\.GAME\s*\|\|[\s\S]{0,160}isMenuMusicScene/.test(loop), 'GAME must not be a menu music scene');

assert(/getCurrentMenuBgmKey/.test(music), 'audio engine must expose current menu BGM resolver');
assert(/!el\.paused\)\s*return\s+key/.test(music), 'resolver must prefer currently playing menu track');
assert(/activeBgmKey[\s\S]{0,120}isMenuBgmTrack\(this\.activeBgmKey\)[\s\S]{0,80}return\s+this\.activeBgmKey/.test(music), 'resolver must resume remembered menu track instead of randomizing');
assert(/const\s+introKey\s*=\s*this\.getCurrentMenuBgmKey\?\.\(\)\s*\|\|\s*this\.pickMenuBgmTrack\(\)/.test(music), 'startIntroBGM must not always randomize the menu track');

assert(release.includes('tools/menu-music-continuity-188-smoke.js'), 'release-smoke must include menu music continuity smoke');
console.log('menu-music-continuity-188-smoke ok');
