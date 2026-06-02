#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
const version = read('src/version.js');
if (!version.includes('VERSION: "1.9.8"')) throw new Error('version marker not bumped to 1.4.9');
if (!version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"')) throw new Error('client version not bumped to BCBSDC2-1.9.8');
const cfg = read('js/config/config-ui.js');
const variants = read('js/game/arcade-variants.js');
const render = read('js/render/render-menu-screens.js');
const required = [
  ['CLASSIC', 'Alles zählt. Sammeln, überleben, eskalieren.'],
  ['BUD BUNKER', 'Nur Buds. Keine Waffen. Keine Shields. Reine Kontrolle.'],
  ['BUG HUNTER', 'Nur Kills. Starte bewaffnet. Überlebe die Wellen.'],
];
for (const [label, desc] of required) {
  if (!cfg.includes(`"${label}"`)) throw new Error(`config-ui missing label fallback ${label}`);
  if (!cfg.includes(`"${desc}"`)) throw new Error(`config-ui missing exact description fallback for ${label}`);
  const titleCase = label.toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase());
  if (!variants.includes(`label: "${titleCase}"`) && !variants.includes(`label: "${label}"`)) {
    throw new Error(`arcade-variants missing label ${label}`);
  }
  if (!variants.includes(`description: "${desc}"`)) throw new Error(`arcade-variants missing exact description for ${label}`);
}
if (!render.includes('btn.labelKey && window.BCBSDCLanguage?.t') || !render.includes('fallbackLabel')) {
  throw new Error('tooltip renderer does not resolve translated title line from mode/button label');
}
if (!render.includes('btn.descriptionKey && lang?.t') || !render.includes('fallbackDescription') || !render.includes('const body = String(desc || "").trim();')) {
  throw new Error('tooltip renderer does not resolve translated body line from exact description');
}
if (!render.includes('ctx.fillText(label, tx + boxW * 0.5, ty + padY);')) {
  throw new Error('tooltip renderer missing title draw call');
}
if (!render.includes('ctx.fillText(bodyLines[i], tx + boxW * 0.5, ty + padY + titleSize + lineGap + i * bodyLineH);')) {
  throw new Error('tooltip renderer missing wrapped body draw call below title');
}
console.log('arcade-tooltip-exact-144-smoke ok');
