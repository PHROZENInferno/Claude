#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}
function assert(cond, msg) {
  if (!cond) {
    console.error(`audio-social-hud-shield-186-smoke failed: ${msg}`);
    process.exit(1);
  }
}

const gameLoop = read('js/game/game-loop.js');
assert(gameLoop.includes('app.introVideoPlaying === true'), 'menu music gate must respect introVideoPlaying');
assert(gameLoop.includes('data-bc-intro-video="1"'), 'menu music gate must detect active intro video overlay');
assert(gameLoop.includes('menuMusicDeferredUntilIntroDone'), 'menu music must be deferred until intro finishes');

const input = read('js/input/input.js');
assert(input.includes('core.app.introVideoPlaying = true'), 'intro video must mark playback active');
assert(input.includes('stopIntroBGM'), 'intro video must stop menu music before playback');
assert(input.includes('stopFallbackDrone'), 'intro video must stop fallback drone before playback');

const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('await videoPromise'), 'start handler must await intro video before menu BGM');
assert(pointer.includes('core.app.menuMusicStarted !== true'), 'start handler must not duplicate menu BGM');

const mix = read('js/audio/audio-mix.js');
assert(mix.includes('AUDIO_MUSIC_BUS_TRIM'), 'audio config must expose music bus trim');
assert(mix.includes('AUDIO_SFX_BUS_TRIM'), 'audio config must expose sfx bus trim');
assert(!mix.includes('this.sfxVolume * 0.55'), 'SFX bus must not keep old hard 0.55 damping');
assert(mix.includes('musicBusTrim'), 'music bus trim must be applied');
assert(mix.includes('sfxBusTrim'), 'sfx bus trim must be applied');

const sfx = read('js/audio/sfx.js');
const decodedStart = sfx.indexOf('BudCatcherAudioEngine.prototype.playDecodedSFX');
const decodedEnd = sfx.indexOf('BudCatcherAudioEngine.prototype.playSFX', decodedStart + 1);
const decodedBody = sfx.slice(decodedStart, decodedEnd > decodedStart ? decodedEnd : sfx.length);
assert(!decodedBody.includes('this.sfxVolume * this.masterVolume'), 'decoded SFX source gain must not double-apply master/sfx volumes');

const profileGfx = read('js/gfx/screen-profile-gfx.js');
assert(profileGfx.includes('function drawSocialSearchInput'), 'social search input must be drawn in canvas dialog style');
assert(profileGfx.includes('socialSearchSubmit'), 'social search submit button must be canvas-handled');

const profileRouter = read('js/input/input-profile-router.js');
assert(!profileRouter.includes('window.prompt("Spieler suchen'), 'legacy browser prompt for player search must be removed');
assert(profileRouter.includes('submitSocialSearchFromInput'), 'player search submit handler must exist');

const domInputs = read('js/input/dom-inputs.js');
assert(domInputs.includes('ensureSocialSearchDomInput'), 'DOM search input must be synchronized to canvas rect');
assert(domInputs.includes('bc-social-search-dom-input'), 'social search input must use dedicated DOM input class');

const gfx = read('js/gfx/gfx.js');
assert(gfx.includes('shieldCracks'), 'shield crack rendering must consume shieldCracks');
assert(gfx.includes('shieldBreakFxUntil'), 'shield crack rendering must support break FX window');

const pod = read('js/gfx/pod-gfx.js');
assert(pod.includes('shieldBreakFxUntil'), 'pod renderer must render shield crack/break FX even after shield reaches zero');

const enemy = read('js/systems/enemy-system.js');
assert(enemy.includes('lastShieldCrackAngle'), 'enemy shield hits must record crack angle');
assert(enemy.includes('shieldBreakFxUntil'), 'enemy shield break must start break FX timer');

const hud = read('js/render/hud/hud-main.js');
assert(hud.includes('hud.timer.weapon'), 'weapon timer label key missing');
assert(hud.includes('hud.timer.downgrade'), 'downgrade timer label key missing');
assert(hud.includes('weaponText'), 'weapon timer text missing');
assert(hud.includes('downgradeText'), 'downgrade timer text missing');

for (const code of ['de', 'en', 'pt', 'zh', 'nl']) {
  const strings = read(`js/config/config_strings_${code}.js`);
  assert(strings.includes('"hud.timer.weapon"'), `${code} string pack missing weapon timer label`);
  assert(strings.includes('"hud.timer.downgrade"'), `${code} string pack missing downgrade timer label`);
  assert(strings.includes('"Spieler suchen"'), `${code} string pack missing player search label`);
}

console.log('audio-social-hud-shield-186-smoke ok');
