#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const store = Object.create(null);
store.bcbsdc_language_v1 = 'pt';
const events = [];
const context = {
  console,
  window: null,
  location: { search: '' },
  document: { cookie: '', documentElement: {} },
  localStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); }
  },
  sessionStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, `s:${k}`) ? store[`s:${k}`] : null; },
    setItem(k, v) { store[`s:${k}`] = String(v); }
  },
  CustomEvent: function CustomEvent(type, init) { return { type, detail: init && init.detail }; },
  dispatchEvent(event) { events.push(event); },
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
  'js/config/config_language.js',
  'js/config/config-ui.js'
]) {
  vm.runInContext(read(rel), context, { filename: rel });
}

const lang = context.BCBSDCLanguage;
assert(lang.code === 'pt', 'startup must restore legacy saved language instead of forcing German');
assert(context.document.documentElement.lang === 'pt', 'document language must follow restored language');
assert(lang.t('menu.play.label', 'PLAY') === 'JOGAR', 'restored PT pack must translate menu.play.label');
assert(context.BCBSDC_CONFIG_SECTIONS.ui.MENU.main[0].label === 'JOGAR', 'config-ui must load with restored PT label');

lang.setLanguage('nl');
assert(lang.code === 'nl', 'setLanguage must update active language');
assert(store.bcbsdc_language_v2 === 'nl', 'primary v2 storage key must persist selected language');
assert(store.bcbsdc_language_v1 === 'nl', 'legacy v1 storage key must stay synchronized');
assert(store['s:bcbsdc_language_v2'] === 'nl', 'session fallback storage must persist selected language');
assert(/bcbsdc_lang=nl/.test(context.document.cookie), 'cookie fallback must persist selected language');
assert(context.document.documentElement.lang === 'nl', 'document lang must switch to Dutch');
assert(context.BCBSDC_CONFIG_SECTIONS.ui.MENU.main[0].label === 'SPELEN', 'runtime menu label must refresh to Dutch');
assert(context.BCBSDC_CONFIG_SECTIONS.ui.MENU.main[4].label === 'OPTIES', 'runtime settings label must refresh to Dutch');

lang.setLanguage('zh');
assert(context.BCBSDC_CONFIG_SECTIONS.ui.MENU.main[0].label === '开始', 'runtime menu label must refresh to Mandarin');
assert(context.BCBSDC_CONFIG_SECTIONS.ui.MENU.main[4].label === '设置', 'runtime settings label must refresh to Mandarin');
assert(events.some((event) => event.type === 'bcbsdc:language-change' && event.detail?.code === 'zh'), 'language change event must fire with selected code');

const languageSource = read('js/config/config_language.js');
assert(languageSource.includes('readInitialLanguage'), 'language startup reader missing');
assert(!/for \(const candidate of candidates\)[\s\S]{0,120}normalize\(candidate\)/.test(languageSource), 'startup reader must not normalize empty candidates to German before storage is checked');

console.log('language-persistence-live-184-smoke ok');
