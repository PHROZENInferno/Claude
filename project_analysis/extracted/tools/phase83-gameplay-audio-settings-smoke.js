#!/usr/bin/env node
const fs = require('fs');
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } }
const mix = fs.readFileSync('js/audio/audio-mix.js', 'utf8');
const sfx = fs.readFileSync('js/audio/sfx.js', 'utf8');
const settings = fs.readFileSync('js/game/game-settings.js', 'utf8');
const input = fs.readFileSync('js/input/input.js', 'utf8');
const combat = fs.readFileSync('js/systems/combat-system.js', 'utf8');
assert(/getEffectiveSfxVolume/.test(mix), 'effective SFX volume helper missing');
assert(/applyMediaElementVolume/.test(mix), 'HTML media volume helper missing');
assert(/registerMediaElement/.test(mix), 'HTML media registration helper missing');
assert(/applyManagedMediaVolumes/.test(mix), 'managed media re-apply helper missing');
assert(/setMasterVolume[\s\S]*applyManagedMediaVolumes\?\.\("all"\)/.test(mix), 'master volume must update managed media');
assert(/setMusicVolume[\s\S]*applyManagedMediaVolumes\?\.\("music"\)/.test(mix), 'music volume must update music media');
assert(/setSfxVolume[\s\S]*applyManagedMediaVolumes\?\.\("sfx"\)/.test(mix), 'sfx volume must update sfx media');
assert(/hasUsableAudioGesture/.test(mix), 'AudioContext unlock must be gated by real user activation');
assert(/unlockFromUserGesture = async function unlockFromUserGesture\(opts = \{\}\)[\s\S]*!this\.hasUsableAudioGesture\?\.\((?:opts)?\)[\s\S]*return false/.test(mix), 'unlock must defer outside a usable user gesture');
assert(/new AudioCtx\(\)/.test(mix) && /navigator\.userActivation/.test(mix), 'AudioContext creation must remain behind userActivation-aware gating');
assert(/No automatic ctx\.resume\(\) on visibilitychange/.test(mix) && !/visibilitychange[\s\S]{0,180}ctx\.resume\(/.test(mix), 'visibility resume must not run without audio gesture');
assert(/registerMediaElement\?\.\(media, "sfx"/.test(sfx), 'HTMLAudio SFX path must register media');
assert(/applyManagedMediaVolumes\?\.\("all"\)/.test(settings), 'settings apply must refresh active media');
assert(!/Math\.max\(0\.05, Number\(window\.BCBSDCAudio\?\.masterVolume/.test(input), 'level intro videos must not bypass music slider with master-only floor');
assert(/registerMediaElement\?\.\(video, "sfx", levelIntroVolume\)/.test(input), 'level intro videos must register as SFX media');
assert(!/audio\.volume = 0\.92/.test(combat), 'boss death audio must not use hardcoded volume');
assert(/playMediaFileSFX\?\.\("assets\/vid\/bugbuddydead\.mp3"[\s\S]*volume:\s*0\.92/.test(combat), 'boss death audio must route through audio engine media SFX helper');
console.log('phase83 gameplay audio settings smoke ok');
