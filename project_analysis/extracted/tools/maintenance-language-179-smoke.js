#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond, msg) { if (!cond) { console.error('maintenance-language-180-smoke failed:', msg); process.exit(1); } }
const maintenance = read('maintenance.html');
assert(!maintenance.includes('<?php'), 'maintenance.html must be static html without PHP');
assert(maintenance.includes('index1.html?offline=1'), 'maintenance offline game link missing');
assert(maintenance.includes('Offline Game Mode'), 'offline game button label missing');
const script = read('server/maintenance/ds220_daily_maintenance.sh');
assert(script.includes('DSM Aufgabenplaner'), 'DS220 scheduler comment missing');
assert(script.includes('MAINTENANCE_SECONDS'), 'maintenance duration variable missing');
assert(script.includes('1800'), '30 minute default missing');
assert(script.includes('index1.html'), 'index swap missing');
assert(script.includes('mysqldump'), 'SQL backup via mysqldump missing');
assert(read('server/maintenance/sql_cleanup.php').includes('bc_cleanup_retention_until_done'), 'SQL cleanup call missing');
assert(fs.existsSync(path.join(root, 'server/maintenance/sql_cleanup.php')), 'sql_cleanup.php missing');
assert(fs.existsSync(path.join(root, 'server/maintenance/ds220_db_env.php')), 'ds220_db_env.php missing');
const lang = read('js/config/config_language.js');
assert(lang.includes('BCBSDCLanguage'), 'language controller missing');
assert(lang.includes('cycleLanguage'), 'language cycle missing');
assert(lang.includes('CanvasRenderingContext2D'), 'canvas text fallback missing');
for (const code of ['de', 'en', 'pt', 'zh', 'nl']) assert(lang.includes(`code: "${code}"`), `available language ${code} missing`);
assert(fs.existsSync(path.join(root, 'js/config/config_strings_en.js')), 'English string pack missing');
assert(fs.existsSync(path.join(root, 'js/config/config_strings_pt.js')), 'Portuguese string pack missing');
assert(read('js/config/config_strings_en.js').includes('BCBSDC_LANGUAGE_PACKS.en'), 'English pack registration missing');
assert(read('js/config/config_strings_pt.js').includes('BCBSDC_LANGUAGE_PACKS.pt'), 'Portuguese pack registration missing');
assert(read('js/boot/loader-manifest.js').includes('config_strings_en.js'), 'English pack not loaded');
assert(read('js/boot/loader-manifest.js').includes('config_strings_pt.js'), 'Portuguese pack not loaded');
const strings = read('js/config/config_strings_de.js');
assert(strings.includes('BCBSDC_LANGUAGE_PACKS.de'), 'German string pack registration missing');
assert(strings.includes('language.notice.pending'), 'language pending notice missing');
const render = read('js/render/render-menu-screens.js');
assert(render.includes('drawLanguageFlagButton'), 'language flag render missing');
const input = read('js/input/input-pointer-router.js');
assert(input.includes('clickedId === "language:cycle"'), 'language click route missing');
console.log('maintenance-language-180-smoke ok');
