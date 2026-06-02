#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"'), 'src/version.js must expose 1.9.7');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must expose BCBSDC2-1.9.8');
assert(version.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), '1.9.7 build hash missing');

function makeContext(initial = {}) {
  const storage = {
    _data: { ...initial },
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
    setItem(k, v) { this._data[k] = String(v); }
  };
  const context = {
    console,
    window: null,
    location: { search: '', hash: '' },
    document: { documentElement: {}, cookie: '' },
    localStorage: storage,
    sessionStorage: { _data: {}, getItem(k) { return this._data[k] || null; }, setItem(k, v) { this._data[k] = String(v); } },
    CustomEvent: function CustomEvent(type, init) { return { type, detail: init && init.detail }; },
    dispatchEvent(event) { this.lastEvent = event; },
    CanvasRenderingContext2D: function CanvasRenderingContext2D() {},
    BCBSDC_CONFIG_SECTIONS: {}
  };
  context.window = context;
  context.CanvasRenderingContext2D.prototype.fillText = function fillText() {};
  context.CanvasRenderingContext2D.prototype.strokeText = function strokeText() {};
  vm.createContext(context);
  return context;
}

function loadLanguageAndConfig(context) {
  for (const rel of [
    'js/config/config_strings_de.js',
    'js/config/config_strings_en.js',
    'js/config/config_strings_pt.js',
    'js/config/config_strings_zh.js',
    'js/config/config_strings_nl.js',
    'js/config/config_language.js',
    'js/config/config-ui.js',
    'js/config/config.js'
  ]) {
    vm.runInContext(read(rel), context, { filename: rel });
  }
}

const ctx = makeContext({ bcbsdc_language_v1: 'pt' });
loadLanguageAndConfig(ctx);
assert(ctx.BCBSDCLanguage.code === 'pt', 'legacy stored language must be restored at startup');
assert(ctx.document.documentElement.lang === 'pt', 'document lang must be set from startup language');
assert(ctx.BCBSDCLanguage.t('menu.play.label', 'PLAY') === 'JOGAR', 'Portuguese active pack must translate menu.play.label');
assert(ctx.CONFIG.MENU.main[0].label === 'JOGAR', 'CONFIG.MENU labels must be localized on boot');
assert(ctx.CONFIG.MENU.main[4].label === 'OPÇÕES', 'settings label must be Portuguese on boot');

ctx.BCBSDCLanguage.setLanguage('nl');
assert(ctx.BCBSDCLanguage.code === 'nl', 'setLanguage must change selected code');
assert(ctx.localStorage._data.bcbsdc_language_v2 === 'nl', 'new storage key must be written');
assert(ctx.localStorage._data.bcbsdc_language_v1 === 'nl', 'legacy storage key must be updated');
assert(ctx.sessionStorage._data.bcbsdc_language_v2 === 'nl', 'session storage must be updated');
assert(/bcbsdc_lang=nl/.test(ctx.document.cookie), 'cookie fallback must be written');
assert(ctx.document.documentElement.lang === 'nl', 'document lang must update on setLanguage');
assert(ctx.CONFIG.MENU.main[0].label === 'SPELEN', 'CONFIG.MENU labels must refresh on setLanguage');
assert(ctx.CONFIG.MENU.main[4].label === 'OPTIES', 'settings label must refresh on setLanguage');
assert(ctx.BCBSDCLanguage.literal('DAS WAR DEIN FEHLER') === 'DAT WAS JOUW FOUT', 'literal canvas translation must use active language');

ctx.BCBSDCLanguage.cycleLanguage();
assert(ctx.BCBSDCLanguage.code === 'de', 'cycle from nl must wrap to de');
ctx.BCBSDCLanguage.cycleLanguage();
assert(ctx.BCBSDCLanguage.code === 'en', 'cycle from de must go to en');
assert(ctx.BCBSDCLanguage.t('menu.settings.label', 'EINSTELLUNGEN') === 'SETTINGS', 'cycle must apply English immediately');

const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('LANGUAGE BUTTON GEOMETRIC FALLBACK'), 'pointer router must contain geometric language fallback');
assert(pointer.includes('core.hitRect(core.app.ui?.languageButton, x, y)'), 'language button must be clickable without relying only on hover/down ids');
assert(pointer.includes('cycleLanguage?.({ source: "round-button", relayout: false, reloadIntro: true })'), 'round language button must call robust cycleLanguage with intro reload');

const menuRouter = read('js/input/input-menu-router.js');
assert(menuRouter.includes('setLanguage?.(code, { source: "settings-menu", relayout: false, reloadIntro: true })'), 'settings language list must call robust setLanguage with intro reload');

console.log('language-switch-persistence-185-smoke ok');
