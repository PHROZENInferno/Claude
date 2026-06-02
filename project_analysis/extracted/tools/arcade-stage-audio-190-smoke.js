#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const version = read('src/version.js');
const build = read('js/config/config-build.js');
const bossData = read('js/data/boss-data.js');
const systems = read('js/systems/systems.js');
const levelSystem = read('js/systems/level-system.js');
const bossSystem = read('js/systems/boss-system.js');
const spawnProfile = read('js/systems/spawn-profile.js');
const spawnSystem = read('js/systems/spawn-system.js');
const combat = read('js/systems/combat-system.js');
const input = read('js/input/input.js');
const drops = read('js/systems/drop-system.js');
const audioConfig = read('js/config/config-audio.js');
const gameLoop = read('js/game/game-loop.js');
const release = read('tools/release-smoke.js');

assert(/VERSION:\s*"1\.9\.8"/.test(version), 'version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(/BUILD_CHANNEL:\s*"admin-terpmatch-scroll-audit"/.test(build), 'build channel must identify stage13 legacy ladder highscore version patch');
assert(/BUILD_HASH:\s*"bcbsdc-1\.9\.8-admin-terpmatch-scroll-audit"/.test(build), 'build hash must identify 1.9.8 patch');

assert(/stageTransitionLevels:\s*\[13,\s*23,\s*31,\s*43/.test(bossData), 'arcade stage transition levels must include explicit level 13 first stage switch');
assert(/stageDifficultyStep:\s*0\.075/.test(bossData), 'arcade stage difficulty step must be configured');
assert(!/stageTransitionLevels:\s*\[11,\s*23/.test(bossData), 'old level-11 transition list must not remain active; first switch is level 13');
assert(/const DEFAULT_ARCADE_BOSS_LEVELS = \[13, 23, 31/.test(read('js/game/arcade-mode.js')), 'arcade-mode fallback transition levels must be updated');
assert(/const DEFAULT_ARCADE_BOSS_LEVELS = \[13, 23, 31/.test(read('js/game/progression.js')), 'progression fallback transition levels must be updated');

assert(/levelReached\s*=\s*Math\.floor\(Number\(levelBeforeUp/.test(systems), 'parallax rotation must test the reached level, not stale levelBeforeUp');
assert(/arcadeStageTransitionLevelScheduled/.test(systems) && /arcadeStageTransitionLevelHandled/.test(systems), 'parallax rotation must guard duplicate stage transitions');
assert(/transitionIndex\s*=\s*transitionLevels\.indexOf\(levelReached\)/.test(systems), 'parallax rotation must index configured stage levels');
assert(/beginArcadeEpisode\(app,\s*targetSlot/.test(systems), 'non-video parallax fallback must apply the stage spawn episode');
assert(/beginArcadeEpisode\(app,\s*stageEpisode/.test(levelSystem), 'video stage transition callback must apply the stage spawn episode');
assert(/getArcadeTransitionLevels/.test(bossSystem) && /stageTransitionLevels/.test(bossSystem), 'boss fallback path must read stage transition levels');
assert(/arcadeStageTransitionLevelScheduled/.test(bossSystem) && /arcadeStageTransitionLevelHandled/.test(bossSystem), 'boss fallback path must not double-trigger scheduled parallax shifts');

assert(/stagePressure/.test(spawnProfile) && /enemyCooldownMul/.test(spawnProfile), 'spawn profile must expose per-stage pressure and cooldown tuning');
assert(/function getArcadeStageTuning/.test(spawnSystem), 'spawn system must expose arcade stage tuning helper');
assert(/arcadeStageDifficulty/.test(spawnSystem) && /stagePressure/.test(spawnSystem), 'beginArcadeEpisode must store per-stage difficulty pressure');
assert(/episodeEnemyBias/.test(spawnSystem), 'beginArcadeEpisode must bias enemies per stage');
assert(/spawnBudget\.enemyCooldownMul/.test(spawnSystem), 'enemy cooldown must consume spawn budget multiplier');

assert(/configureStageVideo\(video,\s*src/.test(combat), 'stage video configuration helper must exist');
assert(/muted\s*=\s*options\.muted\s*===\s*true/.test(combat), 'stage video must not default to muted');
assert(/registerMediaElement\?\.\(video,\s*"sfx"/.test(combat), 'stage video must use SFX bus');
assert(/configureStageVideo\([^\n]+\{ muted:\s*false/.test(combat), 'stage transition videos must be configured unmuted');
assert(/overlay\.style\.background\s*=\s*"rgba\(0,0,0,0\.18\)"/.test(combat), 'stage transition overlay must avoid hard black screen');
assert(/mutedRetry:\s*false/.test(combat), 'stage transition play path must not silently force muted retry first');
assert(/overlay\.style\.background\s*=\s*"rgba\(0,0,0,0\.18\)"/.test(input), 'level intro overlay must avoid hard black screen');
assert(/registerMediaElement\?\.\(video,\s*"sfx"/.test(input), 'level intro videos must use SFX bus');

assert(/AUDIO_DEATH_WARNING_HEARTBEAT:[\s\S]{0,120}volume:\s*1\.0/.test(audioConfig), 'heartbeat volume must be normalized to full level');
assert(/AUDIO_CINEMATIC_VIDEO_VOLUME:\s*1\.0/.test(audioConfig), 'cinematic video base volume must be configured');
assert(/AUDIO_LEVEL_INTRO_VIDEO_VOLUME:\s*1\.0/.test(audioConfig), 'level intro video volume must be configured');
assert(/AUDIO_WEAPON_TRANSFORM_VIDEO_VOLUME:\s*1\.0/.test(audioConfig), 'weapon transform video volume must be configured');
assert(!/volume:\s*0\.82,\s*playbackRate:\s*1/.test(gameLoop), 'heartbeat loop must no longer hardcode low volume in game-loop');
assert(/AUDIO_DEATH_WARNING_HEARTBEAT/.test(gameLoop), 'game-loop heartbeat must read audio config');
assert(/AUDIO_WEAPON_TRANSFORM_VIDEO_VOLUME/.test(drops), 'weapon transform cinematic must read video volume config');
assert(/configure\(video,\s*\{ src:\s*videoSrc,\s*muted:\s*false/.test(drops), 'weapon transform MP4 must be configured unmuted');
assert(/registerMediaElement\?\.\(video,\s*"sfx"/.test(drops), 'weapon transform MP4 must use SFX bus');
assert(/AUDIO_WEAPON_TRANSFORM_SIBLING_VOLUME/.test(drops), 'weapon transform fallback SFX volume must be configured');

assert(release.includes('tools/arcade-stage-audio-190-smoke.js'), 'release-smoke must include 1.9.7 arcade-stage/audio smoke');
console.log('arcade-stage-audio-190-smoke ok');
