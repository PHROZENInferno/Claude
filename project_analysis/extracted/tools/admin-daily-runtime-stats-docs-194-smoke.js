#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const version = read('src/version.js');
const build = read('js/config/config-build.js');
assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(build.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), 'build hash must identify 1.9.8 patch');

const loader = read('js/boot/loader-manifest.js');
assert(loader.includes('js/services/runtime-config-service.js'), 'runtime config service must be loaded');

const service = read('js/services/runtime-config-service.js');
assert(service.includes('/api/config/public') || service.includes('api/config/public'), 'runtime service must request public config');
assert(service.includes('dailyBudSorter') && service.includes('disableBudSorterButton'), 'runtime service must bridge daily feature flags');

const api = read('server/api.php');
assert(api.includes('bc_public_config_from_admin_items'), 'api public config helper missing');
assert(api.includes("/api/config/public") && api.includes('admin_config_public_whitelist'), 'api public config route/source missing');
assert(api.includes('dailyBudSorter') && api.includes('dailyPestTrapper'), 'api public config daily whitelist missing');

const campaign = read('js/config/config-campaign.js');
assert(/disableBudSorterButton:\s*false/.test(campaign), 'Bud Sorter must not be hard-disabled by default');
assert(/disableTerpMatchButton:\s*false/.test(campaign), 'Terp Match must not be hard-disabled by default');
assert(/disablePestTrapperButton:\s*false/.test(campaign), 'Pest Trapper must not be hard-disabled by default');
assert(/disableDailyDropControlButton:\s*false/.test(campaign), 'Daily Drop Control must not be hard-disabled by default');

const admin = read('admin.html');
assert(admin.includes('unlockAllDailyGames'), 'admin must expose unlock all daily games');
assert(admin.includes('lockAllDailyGames'), 'admin must expose lock all daily games');
assert(admin.includes('dailyUi'), 'admin must edit dailyUi config');
assert(admin.includes('entityStatBars') && admin.includes('statDots'), 'admin must render normalized entity stats');
assert((admin.match(/repeat\(7,1fr\)/g) || []).length >= 1, 'admin stat bars must be 7-point bars');

const tutorial = read('js/gfx/screen-tutorial-gfx.js');
assert(tutorial.includes('buildNormalizedStats'), 'tutorial/detail stats normalizer missing');
assert(tutorial.includes('VERGLEICHSWERTE 1-7'), 'tutorial/detail stats title missing');
assert(tutorial.includes('${count}/7') || tutorial.includes('count}/7'), 'tutorial/detail stats must show 7-point values');

const combat = read('js/systems/combat-system.js');
assert(combat.includes('spawnBurnToAshImpact'), 'flamethrower burn-to-ash impact missing');
assert(combat.includes('burnToAshKills'), 'burn-to-ash run metric missing');
assert(combat.includes('isFireSource'), 'fire-source helper missing');

const sql = read('sql/CURRENT_SCHEMA.sql');
assert(sql.includes('Snapshot: 1.9.8') && sql.includes('BEGIN 014_admin_game_editor_seed.sql'), 'CURRENT_SCHEMA.sql snapshot incomplete');
assert(read('sql/014_admin_game_editor_seed.sql').includes('dailyUi'), 'admin editor seed must include dailyUi');

for (const rel of ['README.md','docs/API.md','docs/ARCHITECTURE.md','docs/GAMEPLAY.md','docs/INSTALLATION.md','docs/SECURITY.md','docs/OPTIMIZATION_AUDIT.md','docs/DOCUMENTATION_AUDIT.md','docs/PRELOAD_AND_ASSETS.md','docs/RUNTIME_DIAGNOSTICS_AND_DEVICE_SMOKES.md','sql/README.md','server/maintenance/README_DS220_Aufgabenplaner.md']) {
  const body = read(rel);
  assert(body.includes('1.9.8 / BCBSDC2-1.9.8') || body.includes('Revision: **1.9.8**'), `${rel} must mention current 1.9.8 stand`);
}

console.log('admin-daily-runtime-stats-docs-194-smoke ok');
