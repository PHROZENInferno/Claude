#!/usr/bin/env node
const assert = require('assert');
const path = require('path');
const { read, concat, gfxFiles, audioFiles, gameFiles } = require('./refactor-paths');

const root = path.resolve(__dirname, '..');
const { scriptsFromHtml: resolveBootScriptsFromHtml } = require('./boot-script-list');
const fs = require('fs');
function scriptsFromHtml(htmlFile = 'index.html') {
  return resolveBootScriptsFromHtml(root, htmlFile);
}
const html = read(root, 'index.html');
const scripts = scriptsFromHtml('index.html');

for (const rel of [
  'js/gfx/gfx.js',
  'js/gfx/projectile-gfx.js',
  'js/gfx/screen-gfx.js',
  'js/gfx/screen-hub-gfx.js',
  'js/gfx/screen-profile-gfx.js',
  'js/gfx/screen-settings-gfx.js',
  'js/gfx/screen-daily-gfx.js',
  'js/audio/audio.js',
  'js/audio/music.js',
  'js/audio/sfx.js',
  'js/audio/audio-mix.js',
  'js/game/run-state.js',
  'js/game/game-settings.js',
  'js/game/progression.js',
  'js/game/game-loop.js',
  'js/game/game.js'
]) {
  assert(scripts.includes(rel), `index.html must load ${rel}`);
}

const pos = (rel) => scripts.indexOf(rel);
assert(pos('js/gfx/gfx.js') < pos('js/gfx/projectile-gfx.js'), 'gfx core must load before projectile-gfx');
assert(pos('js/gfx/screen-gfx.js') < pos('js/gfx/screen-hub-gfx.js'), 'screen-gfx core must load before screen page modules');
assert(pos('js/audio/audio.js') < pos('js/audio/music.js'), 'audio class must load before music prototype module');
assert(pos('js/audio/audio-mix.js') > pos('js/audio/sfx.js'), 'audio instance must be created after SFX prototypes');
assert(pos('js/game/run-state.js') < pos('js/game/game.js'), 'runtime helpers must load before game facade');

const gfx = concat(root, gfxFiles);
const audio = concat(root, audioFiles);
const game = concat(root, gameFiles);

assert(/global\.BCBGfxCore\s*=/.test(gfx), 'gfx.js must expose BCBGfxCore');
assert(/function drawProjectiles\(/.test(gfx), 'projectile-gfx must own drawProjectiles');
assert(/function drawPlayerPod\(/.test(gfx), 'pod-gfx must own drawPlayerPod');
assert(/function drawMenuInfoScreen\(/.test(gfx), 'screen hub module must own drawMenuInfoScreen');
assert(/function drawDailyInfoScreen\(/.test(gfx), 'screen daily module must own drawDailyInfoScreen');
assert(/function drawProfileDialog\(/.test(gfx), 'screen profile module must own drawProfileDialog');
assert(/function drawSettingsScreen\(/.test(gfx), 'screen settings module must own drawSettingsScreen');

assert(/class BudCatcherAudioEngine/.test(audio), 'audio.js must define BudCatcherAudioEngine');
assert(/initMusicState/.test(audio), 'music.js must own BGM state initialization');
assert(/initSfxState/.test(audio), 'sfx.js must own SFX state initialization');
assert(/initAudioMixState/.test(audio), 'audio-mix.js must own mix state initialization');

assert(/function getViewportMetrics\(/.test(game), 'run-state.js must own viewport metrics');
assert(/function loadGameSettings\(/.test(game), 'game-settings.js must own settings loader');
assert(/function triggerUvLaserTimeSlow\(/.test(game), 'progression.js must own UV time slow trigger');
assert(/function gameLoop\(/.test(game), 'game-loop.js must own RAF loop');
assert(/startGame/.test(game) && /DOMContentLoaded/.test(game), 'game.js must remain the boot facade');

console.log(`phase5-audio-gfx-game-smoke ok ${scripts.length} scripts`);
