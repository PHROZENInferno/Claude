#!/usr/bin/env node
/**
 * Regression smoke for arcade MP4 freeze hardening.
 * Ensures DOM videos cannot hold the arcade loop in cinematicFreezeGameplay
 * when currentTime stops advancing, playback pauses, or levelX.mp4 does not end.
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const guard = read('js/core/video-guard.js');
assert(!/readyState\s*>=\s*2\s*\|\|\s*t\s*>\s*lastTime/.test(guard), 'video guard must not treat readyState as playback progress');
assert(/eventType\s*===\s*"playing"/.test(guard), 'video guard must mark actual playback start');
assert(/finish\("paused"\)/.test(guard), 'video guard must finish paused/throttled cinematic videos');
assert(/finish\("stalled"\)/.test(guard), 'video guard must finish stalled cinematic videos');

const combat = read('js/systems/combat-system.js');
assert(/transitionMaxMs/.test(combat) && /12000/.test(combat), 'stage transition needs a short fallback max');
assert(/transitionStallMs/.test(combat) && /1400/.test(combat), 'stage transition needs short stall fallback');
assert(/stageTransitionVideoTimedOut/.test(combat), 'stage transition timeout flag missing');
assert(/level\$\{episode\}-transition/.test(combat), 'levelX transition guard label missing');
assert(/overlay\.addEventListener\("pointerdown", onSkip/.test(combat), 'stage transition must be skippable');
assert(/applyArcadeParallax\(app,\s*episode(?:,\s*options)?\)/.test(combat), 'stage transition must apply next parallax before resume');
assert(/cinematicFreezeGameplay\s*=\s*false/.test(combat), 'stage transition must release cinematic freeze');
assert(/skipArcadeBossLevelTransition/.test(combat), 'arcade boss skip transition helper missing');

const bosses = read('js/data/boss-data.js');
assert(/arcade:\s*\{[\s\S]*enabled:\s*false/.test(bosses), 'arcade boss disable switch missing/default must be off');
assert(/videos:\s*\{[\s\S]*2:\s*"assets\/vid\/level2\.mp4"/.test(bosses), 'level2.mp4 transition mapping missing');
assert(/parallax:\s*\{[\s\S]*2:\s*"assets\/img\/backgnd\/arcadeparallax3\.png"/.test(bosses), 'episode 2 parallax mapping missing');

const bossSystem = read('js/systems/boss-system.js');
assert(/arcadeBossesEnabled\s*=\s*arcadeBossCfg\.enabled\s*!==\s*false/.test(bossSystem), 'boss queue must read arcade enabled switch');
assert(/skipArcadeBossLevelTransition/.test(bossSystem), 'boss queue must route disabled arcade bosses to transition');

console.log('video-freeze-guard-smoke ok');
