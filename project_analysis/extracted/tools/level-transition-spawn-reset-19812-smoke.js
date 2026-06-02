#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) { console.error('[level-transition-spawn-reset-19812-smoke] FAIL:', msg); process.exit(1); } }
function has(rel, rx, msg) { const s = read(rel); assert(rx.test(s), `${rel}: ${msg}`); }

const token = 'BCBSDC2-1.9.8-level-transition-spawn-reset-r12';
has('src/version.js', /PATCH_VERSION:\s*"1\.9\.8:12"/, 'patch marker 1.9.8:12');
has('src/version.js', /BUILD_CHANNEL:\s*"level-transition-spawn-reset-audit"/, 'r12 build channel');
has('src/version.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'r12 code cache token');
has('js/config/config-build.js', /PATCH_VERSION:\s*"1\.9\.8:12"/, 'config-build patch marker');
has('service-worker.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'service worker r12 token');
has('js/boot/loader-manifest.js', new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'loader manifest r12 token');

has('js/data/boss-data.js', /transitionPlayFull:\s*true/, 'stage transition videos are full-play');
has('js/data/boss-data.js', /transitionAllowSkip:\s*false/, 'stage transition skip disabled by default');
has('js/data/boss-data.js', /transitionMaxMs:\s*90000/, 'stage transition fallback watchdog raised');
has('js/data/boss-data.js', /transitionStallMs:\s*12000/, 'stage transition stall guard raised');
has('js/data/boss-data.js', /stageEnemyGraceSec:\s*6\.0/, 'stage enemy grace configured');
has('js/data/boss-data.js', /2:\s*"assets\/vid\/level2\.mp4"/, 'level2 mp4 mapped');

const combat = read('js/systems/combat-system.js');
assert(/playFull:\s*pickBool\(cfg\.transitionPlayFull,\s*true\)/.test(combat), 'combat config must expose playFull');
assert(/allowSkip:\s*pickBool\(cfg\.transitionAllowSkip,\s*false\)/.test(combat), 'combat config must expose disabled skip default');
assert(!/Math\.min\(Math\.max\(Number\(durationMs\), transitionCfg\.minMs\), transitionCfg\.maxMs\)/.test(combat), 'metadata duration must not be clamped to transition max');
assert(/hasDuration && transitionCfg\.playFull[\s\S]*Math\.max\(metadataDuration, transitionCfg\.minMs\)/.test(combat), 'metadata duration used for full playback watchdog');
assert(/const skipEnabled = options\.allowSkip === true \|\| transitionCfg\.allowSkip === true/.test(combat), 'skip must be opt-in');
assert(/stageTransitionExpectedDurationMs/.test(combat), 'expected duration recorded for diagnostics');

const profile = read('js/systems/spawn-profile.js');
assert(/arcadeEpisodeStartLevel/.test(profile), 'spawn profile must use episode start level');
assert(/const elapsed = episode >= 2 \? getArcadeEpisodeElapsed\(app\) : absoluteElapsed/.test(profile), 'spawn budget elapsed resets per episode');
assert(/const level = episode >= 2 \? Math\.max\(1, absoluteLevel - episodeStartLevel \+ 1\) : absoluteLevel/.test(profile), 'spawn budget level resets per episode');

const spawn = read('js/systems/spawn-system.js');
assert(/function\s+getSpawnTimelineElapsed/.test(spawn), 'spawn timeline elapsed helper');
assert(/function\s+getSpawnTimelineLevel/.test(spawn), 'spawn timeline level helper');
assert(/function\s+resetArcadeEventProgression/.test(spawn), 'arcade event reset helper');
assert(/arcadeEpisodeStartLevel = Math\.max/.test(spawn), 'episode start level is stored');
assert(/arcadeEpisodeResetSerial/.test(spawn), 'episode reset serial is tracked');
assert(/stageEnemyGrace/.test(spawn) && /stageSpecialGrace/.test(spawn), 'stage grace cooldowns applied');
assert(/spawnBudget:\s*Object\.assign\(\{\}, stageBudget\)/.test(spawn), 'new episode budget must not merge previous budget');
assert(/resetArcadeEventProgression\(app, normalizedEpisode\)/.test(spawn), 'arcade events reset on episode begin');
assert(/const elapsed = getSpawnTimelineElapsed\(app\)/.test(spawn), 'spawner uses local elapsed');

has('docs/CHANGELOG.md', /1\.9\.8:12[\s\S]*level2\.mp4[\s\S]*Spawner-Progression/, 'changelog documents r12');
has('docs/BCBSDCR1.9.8_r12_level_transition_spawn_reset_patch_notes.md', /level2\.mp4[\s\S]*vollständig[\s\S]*Episode-local/, 'r12 patch notes document fix');
console.log('[level-transition-spawn-reset-19812-smoke] ok');
