#!/usr/bin/env node
/**
 * Phase 8.4 Arcade Boss / Drone / HUD smoke.
 *
 * Static regression coverage for the arcade-only boss intro flow, boss sprite
 * manifest, episode-2 spawn reset, HUD timer simplification and delayed drone
 * orbit follow behavior.
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const device = read('js/data/device-data.js');
assert(/assets\/img\/endboss\/bugbuddyidle1\.png/.test(device), 'bugBuddy sprites must use assets/img/endboss/');
assert(/assets\/img\/endboss\/mechaidle1\.png/.test(device), 'mecha boss sprites must use assets/img/endboss/');
assert(!/assets\/img\/enemy\/bugbuddy/.test(device), 'bugBuddy sprites must not point to enemy folder');

const assets = read('js/data/assets.js');
assert(/attachBossSpriteManifest/.test(assets), 'boss sprite manifest augmentation missing');
assert(/domain:\s*"boss"/.test(assets), 'boss manifest entries must be tagged');
assert(/preloadPhase:\s*"loadingBarCore"/.test(assets), 'boss sprites must be available during core preload');

const bosses = read('js/data/boss-data.js');
assert(/introMusicLeadMs:\s*19000/.test(bosses), '19s boss music lead missing');
assert(/bgmByBoss:\s*\{[^}]*bugBuddy:\s*"boss1"/.test(bosses), 'bugBuddy must route to boss1 BGM');
assert(/arcadeEpisodeBosses/.test(bosses), 'arcade episode boss map missing');
assert(/arcade:\s*\{[\s\S]*enabled:\s*false[\s\S]*transitionInsteadOfBoss:\s*true/.test(bosses), 'arcade boss skip config missing');
assert(/BOSS_BALANCE_VERSION[\s\S]*balanceComment/.test(bosses), 'boss balance metadata missing');

const music = read('js/audio/music.js');
const bossAudio = read('js/audio/boss-audio.js');
assert(/opts\.fadeMs/.test(music), 'BGM crossfade duration must be configurable');
assert(/playBossBGM[\s\S]*immediate:\s*false[\s\S]*fadeMs:\s*2800/.test(bossAudio), 'boss BGM must crossfade, not hard switch');

const spawn = read('js/systems/spawn-system.js');
assert(/startBossAtmosphereAudio/.test(spawn), 'boss atmosphere audio phase missing');
assert(/bossAtmosphereLeadActive/.test(spawn), 'boss atmosphere lead state missing');
assert(/setTimeout\(setPreparePhase,\s*introCfg\.musicLeadMs\)/.test(spawn), 'video phase must wait for music lead');
assert(/beginArcadeEpisode/.test(spawn), 'arcade episode spawn reset missing');
assert(/episodeEnemyBias/.test(spawn), 'episode 2 enemy bias missing');
assert(/resetSpawnerAfterParallaxShift/.test(spawn), 'spawner reset must stay exported/available');

const combat = read('js/systems/combat-system.js');
assert(/beginArcadeEpisode\(app,\s*ep/.test(combat), 'stage transition must begin the resolved arcade episode');
assert(/skipArcadeBossLevelTransition/.test(combat), 'arcade boss skip transition helper missing');
assert(/setBgmTrack\?\.\("arcademid1"/.test(combat), 'boss BGM must end when new stage starts');
assert(/bossesKilled/.test(combat), 'boss kill tracking missing');

const hud = read('js/render/hud/hud-main.js');
const timerBlock = hud.slice(hud.indexOf('const timerCaps'), hud.indexOf('ctx.fillStyle = "#dffaff"', hud.indexOf('const timerCaps')));
assert(!/strokeRect\(weaponTimerRect/.test(timerBlock), 'weapon timer outline must be removed');
assert(!/rgba\(6,14,28/.test(timerBlock), 'weapon timer background box must be removed');
assert(/hud\.timer\.weapon/.test(timerBlock) && /downgradeText/.test(timerBlock), 'HUD timer label/downgrade text missing');

const drones = read('js/systems/drone-system.js');
assert(/updateDroneOrbitLag/.test(drones), 'drone orbit lag helper missing');
assert(/podSpeed/.test(drones) && /followRate/.test(drones), 'drone lag must depend on pod movement speed');
assert(!/d\.x\s*=\s*app\.net\.x\s*\+\s*Math\.cos/.test(drones), 'drone position must not stay hard-locked to pod orbit');
assert(/DRONE_TUNING[\s\S]*batteryMax[\s\S]*overheatAt[\s\S]*hpMax/.test(drones), 'drone battery/heat/hp tuning missing');
assert(/function damageDrone/.test(drones) && /function spendDroneEnergy/.test(drones), 'drone damage and energy helpers missing');
assert(/applyDroneContactDamage/.test(drones), 'drone contact damage missing');

const droneEntity = read('js/entities/drones.js');
assert(/battery:[\s\S]*heat:[\s\S]*hp:/.test(droneEntity), 'drone entity resource state missing');

const droneGfx = read('js/gfx/drone-gfx.js');
assert(/batteryRatio[\s\S]*heatRatio[\s\S]*hpRatio/.test(droneGfx), 'drone status bars missing');
assert(/DRONE_TUNING[\s\S]*batteryMax[\s\S]*overheatAt[\s\S]*contactDamage/.test(drones), 'drone battery/overheat/contact damage tuning missing');
assert(/function damageDrone[\s\S]*DRONE DOWN/.test(drones), 'drone damage/destruction path missing');
assert(/spendDroneEnergy[\s\S]*droneAttack/.test(drones), 'drone attacks must spend battery and heat');
const droneEntities = read('js/entities/drones.js');
assert(/batteryMax[\s\S]*heatMax[\s\S]*hpMax/.test(droneEntities), 'drone factory must hydrate battery/heat/hp values');

console.log('phase8-4-arcade-boss-drone-smoke ok');
