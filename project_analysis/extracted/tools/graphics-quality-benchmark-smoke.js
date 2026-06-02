#!/usr/bin/env node
const fs = require('fs');
function read(p){ return fs.readFileSync(p,'utf8'); }
function assert(cond,msg){ if(!cond){ console.error('FAIL:',msg); process.exit(1); } }
const quality = read('js/core/quality-profile.js');
const profiles = read('js/render/render-profiles.js');
const loader = read('js/boot/loader.js') + '\n' + read('js/boot/loader-manifest.js');
const settings = read('js/gfx/screen-settings-gfx.js');
const input = read('js/input/input-pointer-router.js');
const benchmark = read('js/core/graphics-benchmark.js');
assert(/SELECTABLE_MODES\s*=\s*\["auto",\s*"low",\s*"medium",\s*"high",\s*"ultra"\]/.test(quality), 'five selectable graphics modes');
assert(/global\.BCBSDCFxQuality\s*=\s*api/.test(quality), 'legacy BCBSDCFxQuality adapter exported');
['mobileEco','mobileLow','mobileMedium','mobileHigh','mobileUltra','desktopEco','desktopLow','desktopMedium','desktopHigh','desktopUltra'].forEach((id)=>assert(profiles.includes(id), `profile ${id}`));
assert(/gpuShaders:\s*true/.test(profiles) && /maxGpuShaders:\s*40/.test(profiles), 'gpu shader budgets present');
assert(loader.includes('js/core/graphics-benchmark.js'), 'benchmark module loaded');
assert(settings.includes('BENCHMARK TEST') && settings.includes('settings:graphicsBenchmark'), 'benchmark button rendered');
assert(input.includes('runGraphicsBenchmark') && input.includes('BCBSDCGraphicsBenchmark'), 'benchmark input handler');
assert(/global\.BCBSDCGraphicsBenchmark/.test(benchmark), 'benchmark API exported');
console.log('graphics-quality-benchmark-smoke ok');
