#!/usr/bin/env node
'use strict';
const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exit(1); } }

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version must be 1.9.8');
assert(version.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), 'build hash must identify active 1.9.8 patch');

const menu = read('js/ui/menu-layout.js');
assert(menu.includes('mobileIntroGate') && menu.includes('Math.max(196') && menu.includes('Math.max(52'), 'intro start button must have mobile minimum touch size');
assert(!menu.includes('this.startButton.h = Math.max(1, Math.round(START_REF_BTN_H * sy));'), 'old tiny intro start height must not remain');

const mobileCss = read('css/mobile.css');
assert(mobileCss.includes('color: #39ff14') && mobileCss.includes('-webkit-text-fill-color: #39ff14'), 'DOM input text must be visible for caret alignment');
assert(mobileCss.includes('.bc-dom-input::placeholder'), 'DOM input placeholder styling missing');
assert(mobileCss.includes('caret-color: #39ff14') && mobileCss.includes('touch-action: manipulation'), 'DOM input mobile keyboard/caret CSS missing');

const domInputs = read('js/input/dom-inputs.js');
assert(domInputs.includes('placeholder: "Name oder E-Mail"') && domInputs.includes('placeholder: "Passwort"'), 'account DOM placeholders missing');
assert(domInputs.includes('function localizeAccountText') && domInputs.includes('localizedPlaceholder'), 'account DOM inputs must localize labels/placeholders');
assert(domInputs.includes('const cssH = Math.max(1, Math.round(rect.h * sy));') && domInputs.includes('input.style.paddingTop = "0px"'), 'account DOM input vertical alignment missing');

const input = read('js/input/input.js');
assert((input.includes('input.placeholder = "Grower Name"') || input.includes('input.placeholder = growerLabel')) && input.includes('const fontPx = Math.max(17'), 'profile name DOM input alignment missing');

const profile = read('js/gfx/screen-profile-gfx.js');
assert(profile.includes('DOM-Input rendert Text + Caret sichtbar') && profile.includes('Canvas-Text wurde absichtlich entfernt'), 'duplicate canvas input text must be removed');
assert(profile.includes('stackActions') && profile.includes('actionRect'), 'profile action layout must stack on narrow mobile screens');
assert(profile.includes('BBCode erlaubt · keine Links/Bilder/Anhänge'), 'compact messenger footer text missing');

const flame = read('js/gfx/screen-flame-gfx.js');
assert(flame.includes('Nur gebundene Accounts können Highscores posten'), 'Hall of Flame bound-account highscore hint missing');

const gameover = read('js/render/render-gameover-screen.js');
assert(gameover.includes('boundAccountHint') && gameover.includes('Nur gebundene Accounts können Highscores posten'), 'Game Over highscore bound-account hint missing');

const release = read('tools/release-smoke.js');
assert(release.includes('tools/mobile-ui-bound-highscore-178-smoke.js'), 'release smoke must include mobile UI/highscore smoke');

console.log('mobile-ui-bound-highscore-178-smoke ok');
