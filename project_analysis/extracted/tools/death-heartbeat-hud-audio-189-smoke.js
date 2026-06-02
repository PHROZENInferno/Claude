#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const version = read('src/version.js');
const build = read('js/config/config-build.js');
const sfx = read('js/audio/sfx.js');
const systems = read('js/systems/systems.js');
const drops = read('js/systems/drop-system.js');
const drones = read('js/systems/drone-system.js');
const audioConfig = read('js/config/config-audio.js');
const debugTools = read('js/debug/debug-tools.js');
const hud = read('js/render/hud/hud-main.js');
const release = read('tools/release-smoke.js');

assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(/BUILD_CHANNEL:\s*"admin-terpmatch-scroll-audit"/.test(build), 'build channel must describe 1.9.7 audio/HUD patch');
assert(/BUILD_HASH:\s*"bcbsdc-1\.9\.8-admin-terpmatch-scroll-audit"/.test(build), 'build hash must describe 1.9.7 audio/HUD patch');

assert(/loopingSfxElements\s*=\s*new\s+Map\(\)/.test(sfx), 'audio engine must track looping SFX media elements');
assert(/startLoopingSFX\s*\((?:id,\s*nameOrSrc|nameOrId),/.test(sfx), 'audio engine must expose startLoopingSFX');
assert(/stopLoopingSFX\s*\((?:id|loopKey)/.test(sfx), 'audio engine must expose stopLoopingSFX');
assert(/ensureLoopingSFX\s*\((?:id|name),\s*active,\s*opts\s*=\s*\{\}\)/.test(sfx), 'audio engine must expose ensureLoopingSFX');
assert(/setLoopingSFX\s*\(id,\s*nameOrSrc,\s*enabled/.test(sfx), 'audio engine must expose setLoopingSFX compatibility wrapper');

assert(/deathWarningHeartbeatActive:\s*false/.test(systems), 'run state must store death warning heartbeat state');
assert(/function\s+updateDeathWarningHeartbeat\s*\(app\)/.test(systems), 'systems must update death-warning heartbeat');
assert(/Number\(run\.lives\s*\|\|\s*0\)\s*<\s*3/.test(systems), 'heartbeat must activate below three lives');
assert(/assets\/audio\/heart\.mp3/.test(systems), 'heartbeat loop must use heart.mp3');
assert(/death-warning-heartbeat/.test(systems), 'heartbeat loop must use a stable loop key');
assert(/function\s+stopDeathWarningHeartbeat\s*\(app\)/.test(systems), 'systems must stop death-warning heartbeat');
assert(/updateDeathWarningHeartbeat\(app\);\s*\n\s*if\s*\(app\.run\.lives\s*<=\s*0\)/.test(systems), 'heartbeat must be updated during active gameplay before game-over resolution');

assert(/AUDIO_UV_LASER_SFX_POOL/.test(drops) && /assets\/audio\/timestop1\.mp3/.test(audioConfig) && /assets\/audio\/timestop2\.mp3/.test(audioConfig), 'UV laser must randomize timestop SFX from explicit asset pool');
assert(!/if\s*\(type\s*===\s*"uvLaser"\)\s*\{\s*playArcadeSFX\("laser2"/.test(drops), 'UV laser must no longer use laser2 directly');
assert(/function\s+playDroneSpawnSfx\s*\(app\)/.test(drones), 'new drone must use centralized spawn SFX helper');
assert(/AUDIO_DRONE_SPAWN_SFX_POOL/.test(drones) && /assets\/audio\/mech1\.mp3/.test(audioConfig) && /assets\/audio\/drone1\.mp3/.test(audioConfig) && /assets\/audio\/drone2\.mp3/.test(audioConfig), 'new drone must randomize mech/drone SFX from explicit asset pool');
assert(/drones\.push\(drone\);\s*\n\s*playDroneSpawnSfx\(app\)/.test(drones), 'drone SFX must only play when a drone was actually added');
assert(!/if\s*\(type\s*===\s*"drone"\)\s*\{[\s\S]{0,120}playArcadeSFX\("transform"/.test(drops), 'drone collect path must not play transform directly');
assert(/timestop1/.test(debugTools) && /timestop2/.test(debugTools) && !/fx\s*===\s*"uvLaser"[\s\S]{0,220}callSfx\(app,\s*"laser3"/.test(debugTools), 'debug UV laser path must use timestop SFX too');

assert(/topRowBottom/.test(hud) && /secondRowTop/.test(hud), 'weapon timer must be positioned between HUD rows');
assert(/Math\.max\(5,\s*weaponTimerRect\.h\)/.test(hud), 'weapon timer bar height must allow compact half-height rendering');
assert(/globalCompositeOperation\s*=\s*"lighter"/.test(hud), 'active timer bars must render with glow/lighten pass');
assert(/shadowBlur\s*=\s*Math\.max\(10,\s*barH\s*\*\s*1\.8\)/.test(hud), 'active timer bars must have glow blur');
assert(/timerFont\s*=\s*Math\.max\(6,\s*Math\.min\(10,\s*Math\.floor\(barH\s*\*\s*0\.82\)\)\)/.test(hud), 'timer labels must be compact enough for half-height bars');

assert(release.includes('tools/death-heartbeat-hud-audio-189-smoke.js'), 'release-smoke must include 1.9.7 audio/HUD smoke');
console.log('death-heartbeat-hud-audio-189-smoke ok');
