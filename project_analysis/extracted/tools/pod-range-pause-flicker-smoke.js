#!/usr/bin/env node
/* 1.4.9 guard: player pod edge travel and frozen pause menu render path. */
const fs = require('fs');
function read(rel) { return fs.readFileSync(rel, 'utf8'); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const loop = read('js/game/game-loop.js');
const data = read('js/data/device-data.js');
const gameplay = read('js/render/render-gameplay.js');
const pauseCache = read('js/render/render-pause-cache.js');
const loader = read('js/boot/loader.js') + '\n' + read('js/boot/loader-manifest.js');
assert(/podEdgeHalfFactor:\s*0\.18/.test(data), 'desktop/default pod edge half factor must keep pod near gameplay edge');
assert(/podEdgeOverflowRatio:\s*0\.035/.test(data), 'desktop/default pod edge overflow ratio must stay near playfield edge');
assert(/gameplayControl\.podEdgeHalfFactor/.test(loop), 'pod edge bounds must read gameplay control config');
assert(/effectiveHalfW\s*=\s*Math\.max\(-maxOut,\s*halfW\s*\*\s*safeFactor\s*-\s*overflow\)/.test(loop), 'pod effective clamp must allow only bounded playfield-edge overhang');
assert(loader.includes('js/render/render-pause-cache.js'), 'loader must load pause cache before gameplay rendering');
assert(/drawPauseSnapshot/.test(pauseCache) && /capturePauseSnapshot/.test(pauseCache), 'pause snapshot capture/draw functions missing');
assert(/runPaused/.test(gameplay) && /drawPauseSnapshot/.test(gameplay) && /capturePauseSnapshot/.test(gameplay), 'renderGame must use frozen pause snapshot');
assert(/drawPauseOverlay\(app\);\s*return;/.test(gameplay), 'paused render path must return after pause overlay');
console.log('pod-range-pause-flicker-smoke ok');
