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

const store = Object.create(null);
const session = Object.create(null);
const assigned = [];
const posted = [];
const context = {
  console,
  window: null,
  Date,
  URL,
  URLSearchParams,
  location: {
    href: 'https://example.test/game/index.html',
    search: '',
    hash: '',
    assign(url) { assigned.push(['assign', String(url)]); this.href = String(url); },
    replace(url) { assigned.push(['replace', String(url)]); this.href = String(url); },
    reload() { assigned.push(['reload', '']); }
  },
  navigator: { serviceWorker: { controller: { postMessage(msg) { posted.push(msg); } } } },
  document: { documentElement: { attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); } }, cookie: '' },
  localStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); }
  },
  sessionStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(session, k) ? session[k] : null; },
    setItem(k, v) { session[k] = String(v); }
  },
  CustomEvent: function CustomEvent(type, init) { return { type, detail: init && init.detail }; },
  dispatchEvent(event) { this.lastEvent = event; },
  // No usable timer: reload must not depend on delayed setTimeout.
  setTimeout() { throw new Error('language reload must be immediate'); },
  CanvasRenderingContext2D: function CanvasRenderingContext2D() {}
};
context.window = context;
context.CanvasRenderingContext2D.prototype.fillText = function fillText() {};
context.CanvasRenderingContext2D.prototype.strokeText = function strokeText() {};
context.CanvasRenderingContext2D.prototype.measureText = function measureText(text) { return { width: String(text || '').length * 8 }; };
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

assert(context.BCBSDCLanguage.code === 'de', 'default language must still be German');
const result = context.BCBSDCLanguage.cycleLanguage({ source: 'round-button', relayout: false, reloadIntro: true });
assert(result === 'en', 'round language button must cycle from de to en');
assert(store.bcbsdc_language_v2 === 'en', 'language must be persisted before navigation');
assert(session.bcbsdc_language_v2 === 'en', 'session fallback must be persisted before navigation');
assert(session.bcbsdc_language_reload_pending && session.bcbsdc_language_reload_pending.includes('"code":"en"'), 'pending reload marker missing');
assert(context.document.documentElement.attrs['data-bcbsdc-language-reload'] === 'en', 'DOM reload marker missing');
assert(assigned.length === 1, `expected exactly one immediate navigation, got ${JSON.stringify(assigned)}`);
assert(assigned[0][0] === 'assign', 'hard reload must use assign() first for PWA/Safari reliability');
assert(/index\.html/.test(assigned[0][1]), 'reload target must be index.html');
assert(/[?&]lang=en(?:&|$)/.test(assigned[0][1]), 'reload target must carry selected lang');
assert(/[?&]bc_i18n=\d+/.test(assigned[0][1]), 'reload target must carry cache-buster');
assert(posted.some((msg) => msg && msg.type === 'BCBSDC_LANGUAGE_SWITCH' && msg.code === 'en'), 'service worker freshen message missing');

const languageSource = read('js/config/config_language.js');
assert(languageSource.includes('performHardIntroReload'), 'hard intro reload helper missing');
assert(languageSource.includes('markReloadPending'), 'reload pending marker helper missing');
assert(languageSource.includes('assign(target)'), 'hard restart must call location.assign(target)');
assert(!/reloadDelayMs \?\? 35/.test(languageSource), 'old delayed 35ms language reload path must be removed');

console.log('language-hard-restart-187-smoke ok');
