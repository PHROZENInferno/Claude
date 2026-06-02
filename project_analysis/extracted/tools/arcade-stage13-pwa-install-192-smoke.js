#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };

const version = read('src/version.js');
assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(version.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), '1.9.8 build hash missing');

const bosses = read('js/data/boss-data.js');
assert(/stageTransitionLevels:\s*\[13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123\]/.test(bosses), 'stage transition list must use level 13 plus the legacy ladder 23/31/43/...');
assert(/13:\s*"assets\/img\/backgnd\/parallax11\.png"/.test(bosses), 'boss data must define parallax slot 13');

const systems = read('js/systems/systems.js');
assert(/const DEFAULT_ARCADE_BOSS_LEVELS = \[13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123\]/.test(systems), 'systems fallback transition list must be 1.9.7 legacy ladder with level 13');
assert(/\{ slot: 13, desktop: "assets\/img\/backgnd\/parallax11\.png" \}/.test(systems), 'rotation must include slot 13');

const helper = read('js/core/pwa-install.js');
assert(/beforeinstallprompt/.test(helper), 'PWA install helper must capture Android install prompt');
assert(/displayMode/.test(helper) && /isStandalone/.test(helper), 'PWA install helper must detect installed/fullscreen mode');
assert(/shouldShowHint/.test(helper) && /getIntroHint/.test(helper), 'PWA helper must expose intro hint state');

const manifest = read('js/boot/loader-manifest.js');
assert(manifest.includes('js/core/pwa-install.js'), 'loader must include PWA install helper');

const intro = read('js/render/render-intro-screen.js');
assert(/BCBSDCPWAInstall/.test(intro), 'intro renderer must consume PWA install hint state');
assert(/drawIntroInstallHint/.test(intro), 'intro renderer must render platform-specific install instructions');

for (const code of ['de','en','pt','zh','nl']) {
  const pack = read(`js/config/config_strings_${code}.js`);
  for (const key of ['intro.install.title','intro.install.ios.line1','intro.install.android.line1','intro.install.android.line2','intro.install.noauto']) {
    assert(pack.includes(`"${key}"`), `${code} missing ${key}`);
  }
}
console.log('arcade-stage13-pwa-install-192-smoke OK');
