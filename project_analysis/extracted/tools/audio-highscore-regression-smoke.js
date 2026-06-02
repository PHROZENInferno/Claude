#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

const audioMix = read('js/audio/audio-mix.js');
assert(/hasUsableAudioGesture/.test(audioMix), 'audio gesture gate missing');
assert(/canStartAudioNow/.test(audioMix), 'audio start predicate missing');
assert(/No automatic ctx\.resume\(\) on visibilitychange/.test(audioMix), 'visibilitychange resume guard comment missing');
assert(!/visibilitychange[\s\S]{0,180}ctx\.resume\(/.test(audioMix), 'visibilitychange must not resume AudioContext');
assert(/if \(requireGesture && !this\.hasUsableAudioGesture\?\.\((?:opts)?\)\)/.test(audioMix), 'unlock must bail out without gesture');
assert(/new AudioCtx\(\)/.test(audioMix), 'AudioContext creation missing');
assert(audioMix.indexOf('if (requireGesture && !this.hasUsableAudioGesture?.(') < audioMix.indexOf('new AudioCtx()'), 'AudioContext must be created only after gesture gate');

const music = read('js/audio/music.js');
assert(/const audioReady = await this\.unlockFromUserGesture\(\{ requireGesture: true \}\)/.test(music), 'BGM must use gesture-gated unlock');
assert(/if \(!audioReady && this\._isTouchAudioDevice\?\.\(\)\) return false/.test(music), 'BGM must bail on touch devices without gesture');

const sfx = read('js/audio/sfx.js');
assert(!/unlockFromUserGesture/.test(sfx), 'SFX must not unlock WebAudio directly; system.userGesture owns unlock timing');
assert(/playFallbackSFX[\s\S]*if \(!this\.ctx \|\| this\.ctx\.state !== "running" \|\| !this\.sfxGain\)/.test(sfx), 'fallback oscillator must bail if WebAudio is not running');

const api = read('server/api.php');
assert(/bc_highscore_soft_reject_payload[\s\S]*offline_local_not_publishable/.test(api), 'JSON highscore submit must soft-reject local/offline payloads');
assert(/catch \(RuntimeException \$e\)[\s\S]*str_starts_with\(\$code, 'submit_'\)[\s\S]*bc_highscore_soft_reject_payload/.test(api), 'JSON highscore submit must soft-reject run token failures');
assert(/anticheat_reject[\s\S]*bc_highscore_soft_reject_payload/.test(api), 'JSON highscore submit must soft-reject anticheat failures');

const sql = read('server/sql_runtime/rewards_runs.php');
assert(/function bc_sql_submit_highscore[\s\S]*bc_highscore_soft_reject_payload/.test(sql), 'SQL highscore submit must use soft reject payloads');
assert(/throw new RuntimeException\('submit_invalid_run_token'\)/.test(sql), 'SQL run consumption must throw typed submit token errors');
assert(/catch \(RuntimeException \$e\)[\s\S]*str_starts_with\(\$code, 'submit_'\)[\s\S]*bc_highscore_soft_reject_payload/.test(sql), 'SQL submit token errors must become soft rejects');

const client = read('js/services/api-client.js');
assert(/result\?\.accepted === false[\s\S]*rejected:\s*true/.test(client), 'client must expose accepted:false submit as explicit reject');
assert(/queued:\s*false/.test(client), 'client must not masquerade server rejects as queued local success');
assert(/\[403, 409, 422, 426\]\.includes/.test(client), 'client must still detect legacy publish HTTP errors');

console.log('audio-highscore-regression-smoke ok');
