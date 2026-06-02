#!/usr/bin/env node
/**
 * Gameplay Flow / Hitch Smoke
 * -----------------------------------------------------------------------------
 * Static regression smoke for the Phase 8.4 boss-intro/audio lead and first-splash fixes.
 * It checks the exact classes of bugs that created visible gameplay freezes:
 * - no long pre-video freeze timer before boss-intro playback
 * - boss intro has a non-freezing preparing phase and timeout fail-safe
 * - first-use banner/skill texts are prewarmed from the real string catalogs
 * - early COMBO/COLLECT ALL/BOSS texts use cache-stable visuals
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const spawn = read('js/systems/spawn-system.js');
assert(!/freezeMs\s*=\s*bossKey\s*===\s*["']bugBuddy["']\s*\?\s*19000/.test(spawn), 'bugBuddy must not freeze 19s before video.play');
assert(/bossIntroPreparing/.test(spawn), 'bossIntroPreparing phase missing');
assert(/introMusicLeadMs/.test(read('js/config/config-bosses.js')) || /musicLeadMs/.test(spawn), 'boss music lead config missing');
assert(/bossAtmosphereLeadActive/.test(spawn), 'non-freezing boss atmosphere lead missing');
assert(/maxIntroMs/.test(spawn) && /bossIntroMediaTimedOut/.test(spawn), 'boss intro timeout fail-safe missing');
assert(/startBossAtmosphereAudio[\s\S]*playBossBGM/.test(spawn), 'boss lead must crossfade to boss BGM');
assert(/startVideoPhase[\s\S]*cinematicFreezeGameplay\s*=\s*true/.test(spawn), 'freeze must start inside video phase');
const updateSpawningBody = spawn.slice(spawn.indexOf('function updateSpawning'), spawn.indexOf('const difficulty', spawn.indexOf('function updateSpawning')));
assert(/bossIntroPreparing/.test(updateSpawningBody) && /bossIntroActive/.test(updateSpawningBody) && /cinematicFreezeGameplay/.test(updateSpawningBody), 'spawner must pause while video intro is preparing/active');
assert(!/bossAtmosphereLeadActive/.test(updateSpawningBody), 'boss atmosphere audio lead must not block normal spawning');

const splash = read('js/gfx/splash-gfx.js');
assert(/typeof entry === "string" \? entry/.test(splash), 'prewarm must use real string catalog entries');
assert(/getSkillCheckCanvas/.test(splash), 'skill-check text cache missing');
assert(/COMBO x\$\{combo\}/.test(splash), 'combo banner prewarm missing');
assert(/COLLECT ALL/.test(splash), 'collect-all skill prewarm missing');
assert(/BOSS INBOUND/.test(splash) && /BOSS FIGHT/.test(splash), 'boss banner prewarm missing');

const fx = read('js/systems/fx-system.js');
assert(/deterministic by default/.test(fx), 'deterministic splash visual note missing');
const bannerPush = fx.slice(fx.indexOf('app.fx.banners.push'), fx.indexOf('const stinger'));
assert(!/Math\.random/.test(bannerPush), 'runtime banner push still uses random visual cache keys');

const scoring = read('js/systems/scoring-system.js');
assert(/emitPodComboAura/.test(scoring) && !/COMBO x\$\{app\.run\.combo\}/.test(scoring), 'combo trigger must use subtle pod glow and no blinking splash');

console.log('gameplay-flow-hitch-smoke ok');
