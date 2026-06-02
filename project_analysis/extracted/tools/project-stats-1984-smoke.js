#!/usr/bin/env node
/* 1.9.8:8 guard: live project/asset statistics for InfernoHub and Admin. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`project-stats-1984-smoke failed: ${message}`);
    process.exit(1);
  }
}

const version = read('src/version.js');
const build = read('js/config/config-build.js');
const sw = read('service-worker.js');
assert(version.includes('PATCH_VERSION: "1.9.8:10"'), 'src/version must expose patch stand 1.9.8:10');
assert(version.includes('CODE_CACHE_VERSION: "BCBSDC2-1.9.8-attract-ads-fullplay-r10"'), 'src/version r5 cache token missing');
assert(build.includes('project-stats-fairplay-audit') || build.includes('BUILD_CHANNEL: "mobile-help-layout-audit"'), 'config-build stats lineage/channel missing');
assert(build.includes('PATCH_VERSION: "1.9.8:10"'), 'config-build patch version missing');
assert(sw.includes('BCBSDC2-1.9.8-attract-ads-fullplay-r10'), 'service worker r5 cache token missing');
assert(/function isLiveStatsRequest/.test(sw) && /offline_project_stats/.test(sw), 'service worker live stats bypass missing');

const projectStats = read('server/project_stats.php');
['bc_project_stats_snapshot','Bilddaten','Videodaten','Textdaten','Audiodaten','developmentDuration','codeLinesTotal','filesTotal','no-store'].forEach((needle) => {
  assert(projectStats.includes(needle), `server/project_stats.php missing ${needle}`);
});
assert(/assets\s*=>\s*\[|assets/.test(projectStats), 'asset stats block missing');
assert(/bc_project_stats_asset_categories/.test(projectStats), 'asset category classifier missing');

const api = read('server/api.php');
assert(api.includes("require_once __DIR__ . '/project_stats.php';"), 'api.php must load project stats runtime');
['/api/project/stats','/project/stats','/api/info/project-stats','/info/project-stats','/api/admin/project-stats'].forEach((route) => assert(api.includes(route), `${route} route missing`));
assert(api.includes('bc_project_stats_send_no_store_headers()'), 'api stats route must send no-store headers');

const apiClient = read('js/services/api-client.js');
assert(/function loadProjectStats/.test(apiClient) && /\/api\/project\/stats/.test(apiClient), 'BCBSDC_API.loadProjectStats missing');
assert(/cache:\s*"no-store"/.test(apiClient), 'API client must request no-store');

const inputMenu = read('js/input/input-menu-router.js');
assert(/loadProjectStats/.test(inputMenu) && /projectStatsLoading/.test(inputMenu), 'runtime status refresh must load project stats');

const statusGfx = read('js/gfx/screen-status-gfx.js');
['Bilddaten','Videodaten','Textdaten','Audiodaten','Projektdateien','Codezeilen','Entwicklungsdauer','BUILD / FAIR PLAY'].forEach((needle) => assert(statusGfx.includes(needle), `Build/Fairplay missing ${needle}`));
assert(/requestProjectStatsRefresh/.test(statusGfx), 'InfernoHub lazy stats refresh missing');

const admin = read('admin.html');
assert(admin.includes('Projektstatistik'), 'admin Projektstatistik tab missing');
assert(admin.includes('/api/admin/project-stats'), 'admin project stats endpoint missing');
['Bilddaten','Videodaten','Textdaten','Audiodaten','Projektdateien gesamt','Projekt-Codezeilen','Entwicklungsdauer'].forEach((needle) => assert(admin.includes(needle), `admin missing ${needle}`));
assert(admin.includes('PATCH_VERSION=\'1.9.8:10\''), 'admin visible patch version missing');

const adminSections = read('admin/js/admin-sections.js');
assert(adminSections.includes('projectStats') && adminSections.includes('PATCH_VERSION = "1.9.8:10"'), 'admin sections must expose projectStats tab and patch version');

console.log('project-stats-1984-smoke ok');
