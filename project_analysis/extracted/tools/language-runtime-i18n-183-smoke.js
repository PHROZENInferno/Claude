#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"'), 'src/version.js must expose 1.9.8');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must expose BCBSDC2-1.9.8');
assert(version.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), '1.9.8 build hash missing');

const context = {
  console,
  window: null,
  localStorage: {
    _data: Object.create(null),
    getItem(k) { return this._data[k] || null; },
    setItem(k, v) { this._data[k] = String(v); }
  },
  CustomEvent: function CustomEvent(type, init) { return { type, detail: init && init.detail }; },
  dispatchEvent() {},
  CanvasRenderingContext2D: function CanvasRenderingContext2D() {}
};
context.window = context;
context.CanvasRenderingContext2D.prototype.fillText = function fillText() {};
context.CanvasRenderingContext2D.prototype.strokeText = function strokeText() {};
vm.createContext(context);
for (const rel of [
  'js/config/config_strings_de.js',
  'js/config/config_strings_en.js',
  'js/config/config_strings_pt.js',
  'js/config/config_strings_zh.js',
  'js/config/config_strings_nl.js',
  'js/config/config_language.js'
]) {
  vm.runInContext(read(rel), context, { filename: rel });
}

const packs = context.BCBSDC_LANGUAGE_PACKS;
for (const code of ['de', 'en', 'pt', 'zh', 'nl']) {
  assert(packs[code], `missing ${code} language pack`);
  assert(Object.keys(packs[code].strings).length === Object.keys(packs.de.strings).length, `${code} key count must match German reference`);
}

const lang = context.BCBSDCLanguage;
const expected = {
  de: ['PLAY', 'OPTIONEN', 'SPRACHE', 'DAS WAR DEIN FEHLER'],
  en: ['PLAY', 'SETTINGS', 'LANGUAGE', 'THAT WAS YOUR MISTAKE'],
  pt: ['JOGAR', 'OPÇÕES', 'IDIOMA', 'ESSE FOI O TEU ERRO'],
  zh: ['开始', '设置', '语言', '那是你的失误'],
  nl: ['SPELEN', 'OPTIES', 'TAAL', 'DAT WAS JOUW FOUT']
};
for (const [code, values] of Object.entries(expected)) {
  lang.setLanguage(code);
  assert(lang.t('menu.play.label', 'PLAY') === values[0], `${code} menu.play.label translated wrong`);
  assert(lang.t('menu.settings.label', 'EINSTELLUNGEN') === values[1], `${code} settings label translated wrong`);
  assert(lang.t('menu.language.label', 'SPRACHE') === values[2], `${code} language label translated wrong`);
  assert(lang.literal('DAS WAR DEIN FEHLER') === values[3], `${code} literal gameover text translated wrong`);
  assert(!/^menu\./.test(lang.t('menu.play.label', 'PLAY')), `${code} leaked raw menu key`);
}

const configUi = read('js/config/config-ui.js');
assert(configUi.includes('labelKey') && configUi.includes('fallbackLabel'), 'config-ui buttons must carry runtime i18n metadata');
assert(configUi.includes('target: "submenu:language"'), 'settings submenu must link to language list');
for (const code of ['de', 'en', 'pt', 'zh', 'nl']) {
  assert(configUi.includes(`target: "language:${code}"`), `language submenu missing ${code}`);
}

const router = read('js/input/input-menu-router.js');
assert(router.includes('target.startsWith("language:")'), 'submenu language target handler missing');
const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('cycleLanguage?.({ source: "round-button", relayout: false, reloadIntro: true })'), 'round language button must cycle language and reload intro');
assert(!pointer.includes('Sprache: ${String(code).toUpperCase()}'), 'centered language notice must be removed');

const menuRender = read('js/render/render-menu-screens.js');
assert(!menuRender.includes('fillText("LANG"'), 'round language button must not draw extra LANG caption');
assert(menuRender.includes('Only the round language button is rendered'), 'language button single-render marker missing');

console.log('language-runtime-i18n-183-smoke ok');
