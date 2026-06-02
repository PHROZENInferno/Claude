#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const game = read('js/game/game.js');
const settings = read('js/game/game-settings.js');
const runState = read('js/game/run-state.js');
const profiles = read('js/render/render-profiles.js');
const quality = read('js/core/quality-profile.js');
const splash = read('js/gfx/splash-gfx.js');

assert(/runtime\.detectDevice\(app\);[\s\S]*runtime\.loadGameSettings\?\.\(app\);[\s\S]*new Renderer\(canvas\)/.test(game), 'settings must load before renderer creation');
assert(/window\.BCBSDCRenderProfiles\?\.apply\?\.\(app\)/.test(game), 'render profile apply must still exist');
assert(/mobileCoreLimit:\s*12/.test(game) && /chunkSize:[\s\S]*\?\s*1\s*:\s*8/.test(game), 'mobile splash prewarm must use tiny chunks');
assert(/targetApp\.isMobile\s*=\s*mobile/.test(runState), 'detectDevice must sync top-level app.isMobile');
assert(/app\.settings\.video\.menuFx\s*=\s*0/.test(settings), 'mobile boot must disable menuFx');
assert(/app\.settings\.video\.vfxQuality\s*=\s*"low"/.test(settings), 'mobile boot must force low when no explicit quality saved or auto');
assert(/mobileLowFxBoot/.test(settings), 'mobile low-fx boot marker missing');
assert(/return "mobileLow"/.test(profiles) && /AUTO on mobile must be safe/.test(profiles), 'mobile AUTO profile must resolve to low');
assert(/configured !== "auto" \? configured : stored/.test(quality), 'quality currentMode must consult stored value when configured is auto');
assert(/requestIdleCallback/.test(splash) && /setTimeout\(launch, 1600\)/.test(splash), 'deferred mobile splash prewarm must wait for idle/timeout');
console.log('phase75 mobile menu low quality boot smoke ok');
