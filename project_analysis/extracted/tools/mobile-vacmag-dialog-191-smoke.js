#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const version = read('src/version.js');
const build = read('js/config/config-build.js');
const gameplay = read('js/config/config-gameplay.js');
const mobile = read('js/config/config-mobile.js');
const drops = read('js/systems/drop-system.js');
const fx = read('js/gfx/fx-gfx.js');
const dialogs = read('js/ui/dialogs.js');
const profileGfx = read('js/gfx/screen-profile-gfx.js');
const release = read('tools/release-smoke.js');

assert(/VERSION:\s*"1\.9\.8"/.test(version), 'version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(/BUILD_CHANNEL:\s*"admin-terpmatch-scroll-audit"/.test(build), 'build channel must identify 1.9.8 mobile fix');
assert(/BUILD_HASH:\s*"bcbsdc-1\.9\.8-admin-terpmatch-scroll-audit"/.test(build), 'build hash must identify 1.9.8 mobile fix');

assert(/vacMagMobileRadius:\s*152/.test(gameplay), 'mobile VAC-MAG gameplay radius must be reduced');
assert(/vacMagMobileVisualRadius:\s*64/.test(gameplay), 'mobile VAC-MAG visual radius must be reduced');
assert(/vacMagMobileFlowForceMul:\s*0\.46/.test(gameplay), 'mobile VAC-MAG force multiplier must be reduced');
assert(/vacMagMobileFlowMaxStepMul:\s*0\.52/.test(gameplay), 'mobile VAC-MAG max-step multiplier must be reduced');
assert(/vacMagMobileAlphaMul:\s*0\.60/.test(gameplay), 'mobile VAC-MAG alpha multiplier must be configured');
assert(/vacMagMobileFoamMul:\s*0\.46/.test(gameplay), 'mobile VAC-MAG foam multiplier must be configured');
assert(/mobileForceMul/.test(drops) && /mobileStepMul/.test(drops), 'VAC-MAG physics must consume mobile force/step multipliers');
assert(/const minRange = app\.device\?\.isMobile \? 104 : 150/.test(drops), 'mobile VAC-MAG minimum range must be lower than desktop');
assert(/mobileAlphaMul/.test(fx) && /mobileFoamMul/.test(fx), 'VAC-MAG renderer must consume mobile visual multipliers');
assert(/const arms = isMobile \? 7 : 9/.test(fx), 'mobile VAC-MAG foam sample count must be reduced');

assert(/touchEdgeExtensionRatio:\s*0\.095/.test(mobile), 'mobile touch edge extension must be enlarged');
assert(/podEdgeHalfFactor:\s*0\.02/.test(mobile), 'mobile pod edge half-factor must allow closer edge travel');
assert(/podEdgeOverflowRatio:\s*0\.105/.test(mobile), 'mobile pod edge overflow must allow closer edge travel');
assert(/podEdgeVisibleHalfFactor:\s*0\.14/.test(mobile), 'mobile pod visible reserve must be reduced');

assert(/const isLoginScene = app\.scene === Scenes\.PROFILE_LOGIN/.test(dialogs), 'account layout must branch for login scene');
assert(/const loginFormTop = Math\.round/.test(dialogs), 'login layout must have a dedicated form top');
assert(/const accountPasswordTop = isLoginScene/.test(dialogs), 'login password field must be positioned from login form top');
assert(/messageLimitY/.test(profileGfx), 'account messages must be bounded before buttons');
assert(/scene === Scenes\.PROFILE_LOGIN[\s\S]*profileAccountIdentifierInput/.test(profileGfx), 'login message layout must use only visible login fields');
assert(/Number\(firstInput\?\.y/.test(profileGfx), 'login subtitle must be tied to first input and not fixed-overlap');

function layout(width, height, scene) {
  const dialogMaxW = 620;
  const dialogMaxH = 430;
  const dialogWidthFactor = 0.88;
  const dialogHeightFactor = 0.68;
  const safeLeftInset = 0;
  const safeRightInset = 0;
  const safeContentW = Math.max(1, width - safeLeftInset - safeRightInset);
  const dialogUsableW = Math.max(1, safeContentW - 16);
  const safeTop = Math.round(Math.max(12, Math.min(34, height * 0.045)));
  const safeBottom = Math.round(Math.max(12, Math.min(44, height * 0.06)));
  const availableDialogH = Math.max(220, height - safeTop - safeBottom);
  const dialogW = Math.min(dialogMaxW, dialogUsableW, Math.max(Math.min(240, dialogUsableW), safeContentW * dialogWidthFactor));
  const isAccountOverlayScene = true;
  const minDialogH = isAccountOverlayScene ? Math.min(420, Math.max(360, availableDialogH)) : 260;
  const targetDialogH = Math.max(minDialogH, height * Math.max(dialogHeightFactor, 0.78));
  const dialogH = Math.min(Math.max(dialogMaxH, 500), availableDialogH, targetDialogH);
  const dialogY = Math.max(safeTop, Math.min(Math.round(height * 0.5 - dialogH / 2), Math.max(safeTop, height - safeBottom - dialogH)));
  const d = { x: Math.round(safeLeftInset + safeContentW * 0.5 - dialogW / 2), y: Math.round(dialogY), w: Math.round(dialogW), h: Math.round(dialogH) };
  const compactDialog = d.h < 360 || width < 520;
  const dialogPadX = compactDialog ? 20 : 32;
  const dialogButtonGap = compactDialog ? 10 : 14;
  const dialogButtonH = compactDialog ? 36 : 42;
  const dialogButtonY = d.y + d.h - dialogButtonH - (compactDialog ? 26 : 34);
  const dialogFullW = Math.round(d.w - dialogPadX * 2);
  const inputPadX = compactDialog ? Math.max(20, Math.min(28, d.w * 0.075)) : 48;
  const formInputH = compactDialog ? 40 : 46;
  const formGap = compactDialog ? 8 : 10;
  const formTop = Math.round(d.y + (compactDialog ? 74 : 102));
  const loginFormTop = Math.round(d.y + (compactDialog ? 104 : 132));
  const bindToggleH = compactDialog ? 28 : 34;
  const bindInputTop = formTop + bindToggleH + formGap;
  const isLoginScene = scene === 'login';
  const accountPasswordTop = isLoginScene ? loginFormTop + formInputH + formGap : bindInputTop + formInputH + formGap;
  const ok = { x: d.x + dialogPadX, y: dialogButtonY - dialogButtonH - dialogButtonGap, w: dialogFullW, h: dialogButtonH };
  const back = { x: d.x + dialogPadX, y: dialogButtonY, w: dialogFullW, h: dialogButtonH };
  const identifier = { x: d.x + inputPadX, y: isLoginScene ? loginFormTop : formTop, w: d.w - inputPadX * 2, h: formInputH };
  const password = { x: d.x + inputPadX, y: accountPasswordTop, w: d.w - inputPadX * 2, h: formInputH };
  const subtitleY = Math.max(d.y + 58, identifier.y - 16);
  return { d, compactDialog, ok, back, identifier, password, subtitleY, firstButtonY: Math.min(ok.y, back.y) };
}

function overlap(a, b, pad = 3) {
  return !(a.x + a.w + pad <= b.x || b.x + b.w + pad <= a.x || a.y + a.h + pad <= b.y || b.y + b.h + pad <= a.y);
}

for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932], [768, 1024]]) {
  const r = layout(w, h, 'login');
  assert(r.d.x >= 0 && r.d.y >= 0 && r.d.x + r.d.w <= w && r.d.y + r.d.h <= h, `login dialog overflows viewport at ${w}x${h}`);
  assert(r.subtitleY + 10 <= r.identifier.y - 4, `login subtitle overlaps identifier input at ${w}x${h}`);
  assert(!overlap(r.identifier, r.password), `login inputs overlap at ${w}x${h}`);
  assert(r.password.y + r.password.h + 28 <= r.firstButtonY, `login fields too close to button zone at ${w}x${h}`);
  assert(!overlap(r.ok, r.back), `login buttons overlap at ${w}x${h}`);
  assert(r.ok.h >= 36 && r.back.h >= 36, `login buttons too small at ${w}x${h}`);
}

assert(release.includes('tools/mobile-vacmag-dialog-191-smoke.js'), 'release-smoke must include 1.9.7 mobile VAC-MAG/dialog smoke');
console.log('mobile-vacmag-dialog-191-smoke ok');
