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
const redirects = [];
const alerts = [];
const confirms = [];
const prompts = [];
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
    replace(url) { redirects.push(String(url)); this.href = String(url); },
    assign(url) { redirects.push(String(url)); this.href = String(url); },
    reload() { redirects.push('reload'); }
  },
  document: { documentElement: {}, cookie: '' },
  localStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); }
  },
  sessionStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, `s:${k}`) ? store[`s:${k}`] : null; },
    setItem(k, v) { store[`s:${k}`] = String(v); }
  },
  CustomEvent: function CustomEvent(type, init) { return { type, detail: init && init.detail }; },
  dispatchEvent(event) { this.lastEvent = event; },
  setTimeout(fn) { fn(); return 1; },
  alert(message) { alerts.push(String(message)); },
  confirm(message) { confirms.push(String(message)); return true; },
  prompt(message, value) { prompts.push(String(message)); return value || ''; },
  CanvasRenderingContext2D: function CanvasRenderingContext2D() {}
};
context.window = context;
context.CanvasRenderingContext2D.prototype.fillText = function fillText(text) { this.lastFillText = text; };
context.CanvasRenderingContext2D.prototype.strokeText = function strokeText(text) { this.lastStrokeText = text; };
context.CanvasRenderingContext2D.prototype.measureText = function measureText(text) { return { width: String(text || '').length * 10 }; };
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
const deCount = Object.keys(packs.de.strings).length;
assert(deCount >= 2200, 'German reference pack must include extracted runtime/detail/dialog strings');
for (const code of ['en', 'pt', 'zh', 'nl']) {
  assert(packs[code], `missing ${code} language pack`);
  assert(Object.keys(packs[code].strings).length === deCount, `${code} key count must match German reference`);
}

const checks = {
  en: [
    ['Noch kein lokaler Player vorhanden. Melde dich mit E-Mail oder Player-Nickname + Passwort an oder erstelle einen neuen Player.', 'No local player yet.'],
    ['ATK Drone: Orbitiert nahe am Pod, priorisiert Ziele im Suchradius und unterstützt aktives Clearing. Ideal für mehr Bildschirmdruck, sichere Chains und zusätzlichen DPS in längeren Runs.', 'ATK Drone: Orbits'],
    ['Golden Bud Rain: Event-Typ mit goldglühenden Standard-Buds – ideal für sichere Score- und Collect-Routen.', 'Golden Bud Rain: event type'],
    ['Hinweis: Nur gebundene Accounts können Highscores posten.', 'Notice: only bound accounts'],
    ['Passwort braucht mindestens 1 Großbuchstaben.', 'Password needs'],
    ['Spieler suchen (Name oder Name#Tag):', 'Search players'],
    ['QUIT RUN?', 'QUIT RUN?']
  ],
  pt: [
    ['Noch kein lokaler Player vorhanden. Melde dich mit E-Mail oder Player-Nickname + Passwort an oder erstelle einen neuen Player.', 'Ainda não há jogador local.'],
    ['ATK Drone: Orbitiert nahe am Pod, priorisiert Ziele im Suchradius und unterstützt aktives Clearing. Ideal für mehr Bildschirmdruck, sichere Chains und zusätzlichen DPS in längeren Runs.', 'ATK Drone: orbita'],
    ['Golden Bud Rain: Event-Typ mit goldglühenden Standard-Buds – ideal für sichere Score- und Collect-Routen.', 'Golden Bud Rain: tipo de evento'],
    ['Hinweis: Nur gebundene Accounts können Highscores posten.', 'Nota: só contas vinculadas'],
    ['Passwort braucht mindestens 1 Großbuchstaben.', 'A senha precisa'],
    ['Spieler suchen (Name oder Name#Tag):', 'Procurar jogadores'],
    ['QUIT RUN?', 'SAIR DA RUN?']
  ],
  zh: [
    ['Noch kein lokaler Player vorhanden. Melde dich mit E-Mail oder Player-Nickname + Passwort an oder erstelle einen neuen Player.', '还没有本地玩家。'],
    ['ATK Drone: Orbitiert nahe am Pod, priorisiert Ziele im Suchradius und unterstützt aktives Clearing. Ideal für mehr Bildschirmdruck, sichere Chains und zusätzlichen DPS in längeren Runs.', 'ATK Drone：靠近 Pod'],
    ['Golden Bud Rain: Event-Typ mit goldglühenden Standard-Buds – ideal für sichere Score- und Collect-Routen.', 'Golden Bud Rain：'],
    ['Hinweis: Nur gebundene Accounts können Highscores posten.', '提示：只有已绑定账号'],
    ['Passwort braucht mindestens 1 Großbuchstaben.', '密码至少需要'],
    ['Spieler suchen (Name oder Name#Tag):', '搜索玩家'],
    ['QUIT RUN?', '退出本局？']
  ],
  nl: [
    ['Noch kein lokaler Player vorhanden. Melde dich mit E-Mail oder Player-Nickname + Passwort an oder erstelle einen neuen Player.', 'Nog geen lokale speler.'],
    ['ATK Drone: Orbitiert nahe am Pod, priorisiert Ziele im Suchradius und unterstützt aktives Clearing. Ideal für mehr Bildschirmdruck, sichere Chains und zusätzlichen DPS in längeren Runs.', 'ATK Drone: draait'],
    ['Golden Bud Rain: Event-Typ mit goldglühenden Standard-Buds – ideal für sichere Score- und Collect-Routen.', 'Golden Bud Rain: eventtype'],
    ['Hinweis: Nur gebundene Accounts können Highscores posten.', 'Let op: alleen gekoppelde accounts'],
    ['Passwort braucht mindestens 1 Großbuchstaben.', 'Wachtwoord heeft'],
    ['Spieler suchen (Name oder Name#Tag):', 'Spelers zoeken'],
    ['QUIT RUN?', 'RUN STOPPEN?']
  ]
};

for (const [code, rows] of Object.entries(checks)) {
  context.BCBSDCLanguage.setLanguage(code, { relayout: false });
  for (const [source, expectedPrefix] of rows) {
    const translated = context.BCBSDCLanguage.literal(source);
    assert(translated !== source || code === 'en' && source === 'QUIT RUN?', `${code} must not leak German source: ${source}`);
    assert(String(translated).startsWith(expectedPrefix), `${code} bad translation for ${source}: ${translated}`);
  }
}

context.BCBSDCLanguage.setLanguage('pt', { source: 'round-button', relayout: false, reloadIntro: true, reloadDelayMs: 0 });
assert(context.BCBSDCLanguage.code === 'pt', 'setLanguage must set Portuguese before reload');
assert(store.bcbsdc_language_v2 === 'pt', 'selected language must persist before reload');
assert(redirects.some((url) => /index\.html/.test(url) && /lang=pt/.test(url) && /bc_i18n=/.test(url)), 'language switch must reload intro/index with lang parameter');
context.alert('Hinweis: Nur gebundene Accounts können Highscores posten.');
assert(alerts[0] === 'Nota: só contas vinculadas podem publicar highscores.', 'browser alert text must be localized');

const ctx2d = new context.CanvasRenderingContext2D();
context.BCBSDCLanguage.setLanguage('nl', { relayout: false });
ctx2d.fillText('Spieler suchen (Name oder Name#Tag):', 0, 0);
assert(ctx2d.lastFillText === 'Spelers zoeken (naam of Naam#Tag):', 'canvas fillText safety net must localize legacy direct draw calls');

const hub = read('js/gfx/screen-hub-layout-gfx.js');
assert(hub.includes('function localizeText'), 'hub layout text localization helper missing');
assert(hub.includes('const source = localizeText(text, "")'), 'wrapTextLines must localize before line wrapping');
assert(hub.includes('const value = localizeText(line, line)'), 'drawWrappedLines must localize wrapped lines');
const button = read('js/gfx/button-gfx.js');
assert(button.includes('localizeButtonLabel'), 'dialog buttons must localize labels before drawing');
const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('reloadIntro: true'), 'round language button must request intro reload');
const menuRouter = read('js/input/input-menu-router.js');
assert(menuRouter.includes('reloadIntro: true'), 'settings language list must request intro reload');
const languageSource = read('js/config/config_language.js');
assert(languageSource.includes('installBrowserDialogLocalization'), 'browser dialog localization hook missing');
assert(languageSource.includes('buildIntroReloadUrl'), 'intro reload URL builder missing');

console.log('language-full-runtime-reload-185-smoke ok');
