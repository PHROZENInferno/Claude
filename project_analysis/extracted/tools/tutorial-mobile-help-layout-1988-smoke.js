#!/usr/bin/env node
/* 1.9.8:8 guard: mobile help/tutorial screen must not use fixed-height panels or two-column phone cards. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`tutorial-mobile-help-layout-1988-smoke failed: ${message}`);
    process.exit(1);
  }
}
const token = 'BCBSDC2-1.9.8-attract-ads-fullplay-r10';
const version = read('src/version.js');
const build = read('js/config/config-build.js');
const sw = read('service-worker.js');
const indexHtml = read('index.html');
const indexDebug = read('index.debug.html');
assert(version.includes('PATCH_VERSION: "1.9.8:10"'), 'src/version patch marker missing');
assert(version.includes(`CODE_CACHE_VERSION: "${token}"`), 'src/version r8 token missing');
assert(build.includes('BUILD_CHANNEL: "attract-ads-fullplay-audit"') || build.includes('BUILD_CHANNEL: "mobile-help-layout-audit"'), 'current/legacy build channel missing');
assert(sw.includes(token), 'service worker r8 token missing');
assert(indexHtml.includes(`BCBSDC_CODE_CACHE_VERSION = "${token}"`), 'index.html must expose r8 cache token');
assert(indexDebug.includes(`BCBSDC_CODE_CACHE_VERSION = "${token}-" + Date.now()`), 'debug index must force r8 fresh cache token');

const source = read('js/gfx/screen-tutorial-gfx.js');
assert(source.includes('measureBriefingPanelHeight'), 'dynamic briefing measurement helper missing');
assert(source.includes('getTutorialMobileColumns'), 'mobile tutorial columns helper missing');
assert(source.includes('calcTutorialSectionHeight'), 'section height calculator missing');
assert(source.includes('const titleH = tiny ? 104 : isMobile ? 116 : 112'), 'mobile title safe-zone not enlarged');
assert(source.includes('h - titleH - footerH - (isMobile ? 26 : 18)'), 'mobile scroll/footer safe gap missing');
assert(source.includes('ctx.clip();') && source.includes('Math.max(1, h - 2)'), 'briefing panel clipping missing');
assert(source.includes('const tipH = isMobile ? 62 : 42'), 'mobile popup strategy box height not guarded');
assert(!source.includes('catalog.items, tiny ? 1 : 2'), 'legacy two-column phone cards still present');

const sandbox = { console };
sandbox.window = {};
sandbox.window.window = sandbox.window;
sandbox.global = sandbox.window;
sandbox.window.Utils = { roundRect() {} };
sandbox.Utils = sandbox.window.Utils;
sandbox.window.BudGfxScreenParts = {
  wrapTextLines(ctx, text, maxW, font, maxLines) {
    const raw = String(text || '');
    const avg = /11px/.test(font || '') ? 6.1 : 6.8;
    const chars = Math.max(8, Math.floor(Number(maxW || 1) / avg));
    const words = raw.split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (next.length > chars && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
      if (Number(maxLines) > 0 && lines.length >= maxLines) break;
    }
    if (line && (!Number(maxLines) || lines.length < maxLines)) lines.push(line);
    return lines.length ? lines : [''];
  },
  clampText(_ctx, text) { return String(text || ''); }
};
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: 'js/gfx/screen-tutorial-gfx.js' });
const parts = sandbox.window.BudGfxScreenParts;
assert(typeof parts.measureBriefingPanelHeight === 'function', 'measureBriefingPanelHeight not exported');
assert(typeof parts.getTutorialMobileColumns === 'function', 'getTutorialMobileColumns not exported');
assert(typeof parts.calcTutorialSectionHeight === 'function', 'calcTutorialSectionHeight not exported');

const ctx = { measureText: (txt) => ({ width: String(txt || '').length * 6.5 }) };
const gameflowLines = [
  'Bewege den Pod am unteren Bildschirmrand, sammle gute Drops und halte freie Fanglinien offen.',
  'Score und Combo steigen über schnelle Kills und saubere Catch-Chains. Das Combo-Fenster hält etwa 3 Sekunden.',
  'Weapon Drops bauen das Arsenal Stufe für Stufe aus; Drone-, Shield- und Medikit-Drops stabilisieren Runs.',
  'Random-Schwenkventilatoren blasen Drops und Gegner seitlich weg – Windboeen in den Ecken warnen dich vor der Physik.',
  'Campaign, Daily- und Inferno-Event-Runs erhöhen Druck, Dichte und Belohnungen – erst Kontrolle, dann Risiko.'
];
assert(parts.measureBriefingPanelHeight(ctx, 320, gameflowLines, true) > 132, 'compact briefing panel would still overflow fixed height');
assert(parts.measureBriefingPanelHeight(ctx, 430, gameflowLines, false) > 146, 'mobile briefing panel would still overflow fixed height');
for (const [viewportW, tiny] of [[288, true], [328, true], [390, false], [500, false], [600, false]]) {
  assert(parts.getTutorialMobileColumns(viewportW, tiny) === 1, `phone viewport ${viewportW} must use one-column help cards`);
}
assert(parts.getTutorialMobileColumns(640, false) === 2, 'wide mobile/tablet viewport may use two columns');
function sectionCardsFit(count, cols, tiny) {
  const h = parts.calcTutorialSectionHeight(new Array(count).fill({}), cols, tiny, true);
  const compact = true; // drawTutorialSection sees mobile sections as compact by height/width.
  const titleBlock = compact ? 24 : 28;
  const gap = compact ? 8 : 10;
  const rows = Math.max(1, Math.ceil(count / cols));
  const cardH = Math.max(46, Math.min(124, Math.floor((h - titleBlock - gap * (rows - 1)) / rows)));
  const bottom = 20 + Math.max(0, rows - 1) * (cardH + gap) + cardH;
  assert(bottom <= h + 0.1, `section rows overflow calculated height for count=${count}, cols=${cols}, tiny=${tiny}`);
  assert(cardH >= (tiny ? 88 : 100) || cols > 1, `one-column mobile cards too short: ${cardH}`);
}
[1, 4, 12, 24].forEach((count) => { sectionCardsFit(count, 1, true); sectionCardsFit(count, 1, false); });
const docs = read('README.md') + read('docs/CHANGELOG.md') + (fs.existsSync(path.join(root, 'docs/BCBSDCR1.9.8_r8_mobile_help_layout_patch_notes.md')) ? read('docs/BCBSDCR1.9.8_r8_mobile_help_layout_patch_notes.md') : '');
assert(docs.includes('1.9.8:8') && docs.includes('Mobile-Hilfe') && docs.includes('Überlager'), 'r8 mobile help docs missing');
console.log('tutorial-mobile-help-layout-1988-smoke ok');
