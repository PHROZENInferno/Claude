#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };

const input = read('js/input/input.js');
assert(/overlay\.dataset\.bcIntroVideo\s*=\s*"1"/.test(input), 'intro video overlay marker missing');
assert(/let\s+skipArmed\s*=\s*false/.test(input) && /skipArmed\s*=\s*true/.test(input), 'intro video skip arm delay missing');
assert(/return\s+result\s*\|\|\s*core\.app\?\.introVideoLastFinishReason/.test(input), 'intro video result not returned');

const pointer = read('js/input/input-pointer-router.js');
assert(/videoPromise\s*=\s*core\.playIntroVideoSkippable\?\.\(\)/.test(pointer), 'start button does not start intro video immediately');
assert(/finishIntroToTitle\("start-click-sync"\)/.test(pointer), 'intro must switch to title synchronously');
assert(/runIntroSideEffects/.test(pointer), 'intro video/audio/fullscreen side effects must be separated from title switch');

const vfx = read('js/systems/vfx-subsystem.js');
assert(/function\s+purgeVacMagTransient/.test(vfx), 'vacmag transient purge missing');
assert(/return\s+null;\s*\n\s*}\s*\n\s*\n\s*function\s+emitBackgroundPulse/.test(vfx), 'vacmag emitter is not cleanup-only');
assert(/activeBuffs\?\.vacMag[\s\S]*purgeVacMagTransient/.test(vfx), 'active vacmag does not purge old transient echoes');
assert(!/nextVacWarpAt\s*=\s*now\s*\+\s*0\.42[\s\S]{0,140}emitVacMagWarp/.test(vfx), 'periodic vacmag echo spawn still present');

const gameplay = read('js/config/config-gameplay.js');
assert(/vacMagMobileRadius:\s*152/.test(gameplay), 'mobile vacmag pull radius must be reduced');
assert(/vacMagMobileVisualRadius:\s*64/.test(gameplay), 'mobile vacmag visual radius missing');
const gfx = read('js/gfx/fx-gfx.js');
assert(/vacMagMobileVisualRadius/.test(gfx) && /minSide\s*\*\s*0\.112/.test(gfx), 'canvas vacmag mobile visual cap missing');

const settings = read('js/game/game-settings.js');
assert(/app\.device\?\.isMobile[\s\S]*app\.settings\.video\.menuFx\s*=\s*0/.test(settings), 'mobile menuFx startup off missing');
assert(/vfxQuality\s*===\s*"auto"[\s\S]*vfxQuality\s*=\s*"low"/.test(settings), 'mobile auto quality not lowered to low');
const renderMenu = read('js/render/render-menu-screens.js') + read('js/render/render-pipeline.js');
assert(/menuFx\s*!==\s*0\s*&&\s*!app\.device\?\.isMobile/.test(renderMenu), 'mobile menu idle fx not gated');
const renderFx = read('js/render/render-fx.js');
assert(/app\.device\?\.isMobile\s*&&\s*app\.settings\?\.video\?\.menuFx\s*===\s*0/.test(renderFx), 'mobile menu fall fx not disabled');

console.log('phase69 bug sweep smoke ok');
