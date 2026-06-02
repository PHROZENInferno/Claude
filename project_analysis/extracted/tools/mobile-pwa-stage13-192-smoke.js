#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };

const boss = read('js/data/boss-data.js');
const arcade = read('js/game/arcade-mode.js');
const prog = read('js/game/progression.js');
const pwa = read('js/core/pwa-install.js');
const manifest = read('js/boot/loader-manifest.js');
const intro = read('js/render/render-intro-screen.js');
const pointer = read('js/input/input-pointer-router.js');
const hover = read('js/input/pointer-input.js');
const build = read('js/config/config-build.js');

assert(/VERSION:\s*"1\.9\.8"/.test(build), 'build version must be 1.9.7');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build), 'client version must be BCBSDC2-1.9.8');
assert(/stageTransitionLevels:\s*\[13, 23, 31, 43/.test(boss), 'boss stage transition list must start with 13, 23, 31');
assert(/DEFAULT_ARCADE_BOSS_LEVELS\s*=\s*\[13, 23, 31, 43/.test(arcade), 'arcade fallback list must start with 13, 23, 31');
assert(/DEFAULT_ARCADE_BOSS_LEVELS\s*=\s*\[13, 23, 31, 43/.test(prog), 'progression fallback list must start with 13, 23, 31');
assert(manifest.includes('js/core/pwa-install.js'), 'pwa-install controller must be loaded');
assert(pwa.includes('beforeinstallprompt') && pwa.includes('promptInstall') && pwa.includes('getIntroHint'), 'PWA install bridge missing');
assert(intro.includes('drawIntroInstallHint') && intro.includes('pwaInstallButton'), 'intro PWA hint renderer missing');
assert(pointer.includes('INTRO PWA INSTALL-HINWEIS') && pointer.includes('BCBSDCPWAInstall') && pointer.includes('promptInstall'), 'pointer handler for install button missing');
assert(hover.includes('pwa:install') && hover.includes('pwaInstallButton'), 'hover path must include install button');
for (const code of ['de','en','pt','zh','nl']) {
  const pack = read(`js/config/config_strings_${code}.js`);
  assert(pack.includes('intro.pwa.title') && pack.includes('intro.pwa.install') && pack.includes('intro.pwa.ios') && pack.includes('intro.pwa.android'), `${code} language pack missing PWA keys`);
}
console.log('mobile-pwa-stage13-192-smoke ok');
