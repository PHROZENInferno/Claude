#!/usr/bin/env node
const fs = require('fs');
function read(path){ return fs.readFileSync(path,'utf8'); }
function assert(cond,msg){ if(!cond){ console.error('[intro-start-desktop-smoke] FAIL:',msg); process.exit(1);} }
const game = read('js/game/game.js');
const router = read('js/input/input-pointer-router.js');
const build = read('js/config/config-build.js');
assert(!/installIntroFullscreenGate\(\);/.test(game), 'proactive intro fullscreen gate call must stay disabled');
assert(/Fullscreens?.*actual Start handler|Proactive fullscreen/.test(game), 'game.js should document disabled proactive fullscreen gate');
assert(/finishIntroToTitle\("start-click-sync"\);/.test(router), 'intro start must switch title synchronously before async side effects');
assert(/runIntroSideEffects/.test(router), 'intro async side effects must be separated from title transition');
assert(!/await window\.BCBSDCAudio\?\.unlockFromUserGesture[\s\S]{0,300}finishIntroToTitle/.test(router), 'intro transition must not wait for audio before title');
assert(/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build), 'build version must be 1.9.7');
console.log('[intro-start-desktop-smoke] OK');
