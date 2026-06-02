#!/usr/bin/env node
const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
function assert(cond, msg){ if(!cond){ throw new Error(msg); } }
const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker must be 1.9.8');
const manifest = read('js/boot/loader-manifest.js');
assert(manifest.includes('js/config/config_strings_zh.js'), 'zh language pack missing from loader manifest');
assert(manifest.includes('js/config/config_strings_nl.js'), 'nl language pack missing from loader manifest');
const lang = read('js/config/config_language.js');
assert(lang.includes('code: "zh"') && lang.includes('available: true'), 'Mandarin must be available');
assert(lang.includes('code: "nl"') && lang.includes('available: true'), 'Dutch must be available');
assert(lang.includes('getShortCode'), 'language controller must expose visible short code fallback');
assert(lang.includes('raw === "holland"') && lang.includes('raw = "nl"'), 'Holland alias must normalize to nl');
const render = read('js/render/render-menu-screens.js');
assert(render.includes('shortLabel') && !render.includes('fillText("LANG"'), 'language flag button must render only the round language-code button');
assert(render.includes('profileTopButton'), 'language flag placement must avoid profile button collision');
const input = read('js/input/input-pointer-router.js');
assert(input.includes('Menümusik darf nicht unter dem Introvideo loslaufen'), 'intro/menu audio delay comment missing');
assert(input.indexOf('await videoPromise') < input.indexOf('startIntroBGM'), 'menu music must wait until intro video promise settles');
const keyCounts = ['de','en','pt','zh','nl'].map((code) => {
  const body = read(`js/config/config_strings_${code}.js`);
  return [code, (body.match(/^\s*"(?:\\.|[^"]*)"\s*:/gm) || []).length];
});
const ref = keyCounts[0][1];
for (const [code, keys] of keyCounts) assert(keys === ref && keys >= 1881, `${code} key count mismatch: ${keys} vs ${ref}`);
console.log('language-intro-flag-181-smoke ok');
