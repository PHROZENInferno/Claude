#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
}

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
}

const atlas = read('js/render/sprite-atlas.js');
const sfx = read('js/audio/sfx.js');
const configAudio = read('js/config/config-audio.js');
const assets = read('js/data/assets.js');
const pixi = read('js/render/pixi-vfx-layer.js');

assert(/caches\.open\(CACHE_NAME\)/.test(atlas), 'sprite atlases must persist through Cache Storage');
assert(/restoreFromCache/.test(atlas) && /saveToCache/.test(atlas), 'sprite atlas cache restore/save paths must exist');
assert(/atlasSource\(atlas\)/.test(atlas), 'cached atlas images must be drawable like canvas atlases');
assert(/AUDIO_SFX_SPRITES/.test(configAudio), 'audio sprite manifest must be configurable');
assert(/playAudioSpriteSFX/.test(sfx) && /source\.start\(this\.ctx\.currentTime, entry\.start, entry\.duration\)/.test(sfx), 'SFX must be playable from audio sprite offsets');
assert(/preloadAudioSprites/.test(sfx) && /audioSpriteBufferCache/.test(sfx), 'audio sprite buffers must be cached and pre-loadable');
assert(/markImmutableImageHints/.test(assets) && /decodeImage\(img\)/.test(assets), 'image loading must decode and set cache-friendly hints');
assert(/texturePromises/.test(pixi) && /alias: key/.test(pixi), 'Pixi VFX textures must be alias-cached and promise-coalesced');

console.log('performance pixi/audio/cache smoke passed');
