#!/usr/bin/env node
/* 1.4.9 compatibility guard: diagnostics/device-smoke harness public entrypoints. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => { if (!fs.existsSync(path.join(root, rel))) throw new Error(rel + ' missing'); };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const marker = read('src/version.js');
const ACTIVE_CLIENT = (marker.match(/\bCLIENT_VERSION:\s*["']([^"']+)/) || [])[1] || 'BCBSDC2-1.9.8';

['runtime-diagnostics.html','device-smokes.html','js/diagnostics/runtime-diagnostics.js','js/diagnostics/device-smokes.js','js/core/build-diagnostics.js','js/boot/loader-manifest.js'].forEach(exists);
const diagHtml = read('runtime-diagnostics.html');
const devHtml = read('device-smokes.html');
const diagJs = read('js/diagnostics/runtime-diagnostics.js');
const devJs = read('js/diagnostics/device-smokes.js');
assert(diagHtml.includes('viewport-fit=cover') && devHtml.includes('viewport-fit=cover'), 'diagnostic/device pages must keep viewport-fit=cover');
assert(diagHtml.includes(`js/diagnostics/runtime-diagnostics.js?v=${ACTIVE_CLIENT}`) || diagHtml.includes('js/diagnostics/runtime-diagnostics.js?v=BCBSDC2-1.9.8-attract-ads-fullplay-r10'), 'runtime diagnostics script must be versioned');
assert(devHtml.includes(`js/diagnostics/device-smokes.js?v=${ACTIVE_CLIENT}`) || devHtml.includes('js/diagnostics/device-smokes.js?v=BCBSDC2-1.9.8-attract-ads-fullplay-r10'), 'device smoke script must be versioned');
assert(diagJs.includes('server/api.php/api/health') && diagJs.includes('manifestProbe') && diagJs.includes('Loader Manifest Blocks'), 'runtime diagnostics probes incomplete');
['ios-safari','android-chrome','desktop-retina'].forEach((id) => assert(devJs.includes(`"${id}"`), `device smoke target missing: ${id}`));
assert(devJs.includes('AudioContext') && devJs.includes('requestFullscreen') && devJs.includes('canvas-buffer') && devJs.includes('manifest.json'), 'device smoke coverage incomplete');
assert(read('js/core/build-diagnostics.js').includes('loaderStatus') && read('js/core/build-diagnostics.js').includes('deviceStatus'), 'build diagnostics must include loader/device status');
console.log('diagnostics-device-smoke ok');
