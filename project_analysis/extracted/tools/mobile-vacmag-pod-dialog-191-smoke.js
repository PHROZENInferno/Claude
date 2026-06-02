#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) { console.error(`mobile-vacmag-pod-dialog-191-smoke failed: ${msg}`); process.exit(1); } }

const version = read('src/version.js');
const build = read('js/config/config-build.js');
assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(/BUILD_CHANNEL:\s*"admin-terpmatch-scroll-audit"/.test(build), 'build channel must identify 1.9.8 mobile fix');
assert(/BUILD_HASH:\s*"bcbsdc-1\.9\.8-admin-terpmatch-scroll-audit"/.test(build), 'build hash must identify 1.9.8 mobile fix');

const gameplay = read('js/config/config-gameplay.js');
assert(/vacMagMobileRadius:\s*152\b/.test(gameplay), 'mobile vac-mag radius must be reduced');
assert(/vacMagMobileVisualRadius:\s*64\b/.test(gameplay), 'mobile vac-mag visual radius must be reduced');
assert(/vacMagMobileAlphaMul:\s*0\.60\b/.test(gameplay), 'mobile vac-mag alpha multiplier must be reduced');
assert(/vacMagMobileFoamMul:\s*0\.46\b/.test(gameplay), 'mobile vac-mag foam multiplier must be reduced');
assert(/vacMagMobileFlowForceMul:\s*0\.46\b/.test(gameplay), 'mobile vac-mag force multiplier must be reduced');
assert(/vacMagMobileFlowMaxStepMul:\s*0\.52\b/.test(gameplay), 'mobile vac-mag step cap must be reduced');

const drops = read('js/systems/drop-system.js');
assert(/vacMagMobileFlowForceMul/.test(drops), 'drop flow must read mobile force multiplier');
assert(/vacMagMobileFlowMaxStepMul/.test(drops), 'drop flow must read mobile step multiplier');
assert(/Number\(global\.CONFIG\?\.gameplay\?\.vacMagMobileRadius \|\| 152\)/.test(drops), 'drop flow must use new mobile radius fallback');
assert(/minRange\s*=\s*app\.device\?\.isMobile \? 104 : 150/.test(drops), 'drop flow mobile min range must be reduced');

const fx = read('js/gfx/fx-gfx.js');
assert(/Math\.max\(48,\s*Math\.min\(78,\s*configuredRadius,\s*minSide \* 0\.112\)\)/.test(fx), 'mobile vac-mag visual radius clamp must be smaller');
assert(/vacMagMobileAlphaMul \|\| 0\.60/.test(fx), 'vac-mag fx must read reduced mobile alpha fallback');
assert(/vacMagMobileFoamMul \|\| 0\.46/.test(fx), 'vac-mag fx must read reduced mobile foam fallback');
assert(/const arms = isMobile \? 7 : 9/.test(fx), 'mobile vac-mag arms must be reduced');
assert(/const samplesPerArm = isMobile \? 5 : 9/.test(fx), 'mobile vac-mag samples must be reduced');

const mobile = read('js/config/config-mobile.js');
assert(/touchEdgeExtensionRatio:\s*0\.095\b/.test(mobile), 'mobile touch edge extension must be widened');
assert(/podEdgeHalfFactor:\s*0\.02\b/.test(mobile), 'mobile pod edge half factor must allow farther edge travel');
assert(/podEdgeOverflowRatio:\s*0\.105\b/.test(mobile), 'mobile pod edge overflow ratio must allow farther edge travel');
assert(/podEdgeVisibleHalfFactor:\s*0\.14\b/.test(mobile), 'mobile pod visible reserve must be lower');

const gameLoop = read('js/game/game-loop.js');
const touchInput = read('js/input/touch-input.js');
assert(/Math\.max\(-maxOut,\s*halfW \* safeFactor - overflow\)/.test(gameLoop), 'game-loop clamp must allow negative effective half width');
assert(/hardLeft[\s\S]*hardRight/.test(gameLoop), 'game-loop clamp must still enforce visible safe bounds');
assert(/Math\.max\(-maxOut,\s*halfW \* Math\.max/.test(touchInput), 'touch mapper must mirror extended pod clamp');

const dialogs = read('js/ui/dialogs.js');
assert(/isLoginScene/.test(dialogs) && /loginFormTop/.test(dialogs), 'profile login must use dedicated form top');
assert(/Login-Hinweistext/.test(dialogs), 'profile login overlap fix marker missing');
assert(/capBottomLimit/.test(dialogs) && /maxCapImgH/.test(dialogs), 'captcha stack must be bounded above buttons');
assert(/ui\.profileAccountIdentifierInput = \{ x: d\.x \+ inputPadX, y: isLoginScene \? loginFormTop : formTop/.test(dialogs), 'identifier input must not share login subtitle y');

function accountLayout(width, height, scene) {
  const safeTop = Math.round(Math.max(12, Math.min(34, height * 0.045)));
  const safeBottom = Math.round(Math.max(12, Math.min(44, height * 0.06)));
  const safeContentW = width;
  const dialogUsableW = Math.max(1, safeContentW - 16);
  const dialogW = Math.min(620, dialogUsableW, Math.max(Math.min(240, dialogUsableW), safeContentW * 0.88));
  const availableDialogH = Math.max(220, height - safeTop - safeBottom);
  const minDialogH = Math.min(420, Math.max(360, availableDialogH));
  const targetDialogH = Math.max(minDialogH, height * 0.78);
  const dialogH = Math.min(500, availableDialogH, targetDialogH);
  const dialogY = Math.max(safeTop, Math.min(Math.round(height * 0.5 - dialogH / 2), Math.max(safeTop, height - safeBottom - dialogH)));
  const d = { x: Math.round(safeContentW * 0.5 - dialogW / 2), y: dialogY, w: Math.round(dialogW), h: Math.round(dialogH) };
  const compact = d.h < 360 || width < 520;
  const dialogPadX = compact ? 20 : 32;
  const inputPadX = compact ? Math.max(20, Math.min(28, d.w * 0.075)) : 48;
  const dialogButtonGap = compact ? 10 : 14;
  const dialogButtonH = compact ? 36 : 42;
  const dialogButtonY = d.y + d.h - dialogButtonH - (compact ? 26 : 34);
  const formInputH = compact ? 40 : 46;
  const formGap = compact ? 8 : 10;
  const formTop = Math.round(d.y + (compact ? 74 : 102));
  const loginFormTop = Math.round(d.y + (compact ? 104 : 132));
  const bindToggleH = compact ? 28 : 34;
  const bindInputTop = formTop + bindToggleH + formGap;
  const identifier = { y: scene === 'login' ? loginFormTop : formTop, h: formInputH };
  const password = { y: scene === 'login' ? loginFormTop + formInputH + formGap : bindInputTop + formInputH + formGap, h: formInputH };
  const ok = { y: compact ? dialogButtonY - dialogButtonH - dialogButtonGap : dialogButtonY, h: dialogButtonH };
  const back = { y: dialogButtonY, h: dialogButtonH };
  const loginHintY = d.y + (compact ? 74 : 94);
  const captchaTop = bindInputTop + formInputH * 2 + formGap * 2;
  const captchaH = compact ? 36 : 34;
  const captchaFullW = Math.max(1, d.w - inputPadX * 2);
  const capBottomLimit = Math.max(captchaTop + captchaH * 2 + formGap, dialogButtonY - dialogButtonH - dialogButtonGap - (compact ? 8 : 12));
  const maxCapImgH = Math.max(captchaH, capBottomLimit - captchaTop - captchaH - formGap);
  const capImgH = Math.max(captchaH, Math.min(compact ? 52 : 82, Math.round(captchaFullW * (compact ? 0.18 : 0.30)), maxCapImgH));
  const captchaInput = { y: captchaTop + capImgH + formGap, h: captchaH };
  return { d, compact, loginHintY, identifier, password, ok, back, captchaInput };
}

for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932]]) {
  const login = accountLayout(w, h, 'login');
  assert(login.identifier.y >= login.loginHintY + 24, `login identifier overlaps hint at ${w}x${h}`);
  assert(login.identifier.y + login.identifier.h + 6 <= login.password.y, `login inputs overlap at ${w}x${h}`);
  assert(login.password.y + login.password.h + 36 <= login.ok.y, `login password overlaps buttons at ${w}x${h}`);
  const bind = accountLayout(w, h, 'bind');
  assert(bind.captchaInput.y + bind.captchaInput.h + 8 <= bind.ok.y, `captcha stack overlaps buttons at ${w}x${h}`);
  assert(bind.ok.y + bind.ok.h + 6 <= bind.back.y, `stacked account buttons overlap at ${w}x${h}`);
}

const release = read('tools/release-smoke.js');
assert(release.includes('tools/mobile-vacmag-pod-dialog-191-smoke.js'), 'release-smoke must include 1.9.7 mobile smoke');
console.log('mobile-vacmag-pod-dialog-191-smoke ok');
