#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond,msg){ if(!cond){ console.error(`appstart-community-1399-smoke failed: ${msg}`); process.exit(1); } }
assertCurrentBuild(read, assert);
const mf = read('js/core/mobile-fullscreen.js');
assert(mf.includes('browserFullscreen') && mf.includes('shellFullscreen') && mf.includes('iosStandalone') && mf.includes('fullscreenLike'), 'fullscreen state taxonomy missing');
assert(mf.includes('bc-fullscreen-shell-active') && mf.includes('bc-ios-fullscreen-shell'), 'iOS shell classes missing');
const gate = read('js/core/app-start-gate.js');
assert(gate.includes('system.userGesture') && gate.includes('unlockFromUserGesture') && gate.includes('requestFromGesture'), 'central app start gate incomplete');
const audio = read('js/audio/audio-mix.js');
assert(audio.includes('system.userGesture') && !/addEventListener\?\.\("pointerdown"/.test(audio), 'audio must be EventBus gesture gated only');
const arcade = read('js/game/arcade-variants.js');
assert(arcade.includes('Alles zählt. Sammeln, überleben, eskalieren.'), 'Classic role copy missing');
assert(arcade.includes('Nur Buds. Keine Waffen. Keine Shields. Reine Kontrolle.'), 'Bud Bunker role copy missing');
assert(arcade.includes('Nur Kills. Starte bewaffnet. Überlebe die Wellen.'), 'Bug Hunter role copy missing');
assert(arcade.includes('leaderboardContextFor') && arcade.includes('Verified global runs only'), 'leaderboard context missing');
const share = read('js/services/share-service.js');
assert(share.includes('buildShareText') && share.includes('navigator.share') && share.includes('clipboard.writeText'), 'share service missing');
const go = read('js/render/render-gameover-screen.js');
assert(go.includes('gameOverShare') && go.includes('TRUST:') && go.includes('Share Run'), 'gameover share/trust UI missing');
const ptr = read('js/input/input-pointer-router.js');
assert(ptr.includes('gameover:share') && ptr.includes('BCBSDCShare'), 'gameover share input missing');
const chall = read('js/data/community-challenges.js');
for (const text of ['Daily Bud Bunker','Daily Bug Hunter','Weekend Classic Storm','One-Weapon Challenge','No-Shield Challenge','Black Bud Rush']) assert(chall.includes(text), `challenge ${text} missing`);
const manifest = JSON.parse(read('manifest.json'));
assert(Array.isArray(manifest.display_override) && manifest.display_override.includes('fullscreen') && manifest.display_override.includes('standalone'), 'display_override missing');
const loader = read('js/boot/loader-manifest.js');
assert(loader.includes('js/core/app-start-gate.js') && loader.includes('js/services/share-service.js') && loader.includes('js/data/community-challenges.js'), 'loader not wired');
console.log('appstart-community-1399-smoke ok');
