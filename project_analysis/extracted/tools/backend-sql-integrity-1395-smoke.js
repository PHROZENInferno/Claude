#!/usr/bin/env node
/* 1.4.9 backend/SQL integrity guard. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function contains(rel, needle, label = needle) { assert(read(rel).includes(needle), `${rel} missing ${label}`); }
function regex(rel, re, label) { assert(re.test(read(rel)), `${rel} missing ${label}`); }

contains('server/config.php', "require_once __DIR__ . '/modes.php';", 'mode registry include');
contains('server/modes.php', 'function bc_canonical_score_mode', 'canonical score mode helper');
contains('server/modes.php', "'bud_hunter_desktop' => 'bud_bunker_desktop'", 'bud hunter desktop alias');
contains('server/modes.php', "'bud_hunter_mobile' => 'bud_bunker_mobile'", 'bud hunter mobile alias');
contains('server/modes.php', 'function bc_score_mode_equivalent_modes', 'equivalent mode lookup');
contains('server/modes.php', "$deviceRaw = strtolower", 'device-aware mode normalization');
contains('server/modes.php', "'classic_' . $device", 'classic device bucket inference');
contains('server/sql_runtime/core.php', 'bc_canonical_score_mode($mode ?:', 'SQL clean mode canonicalization');
contains('server/anticheat.php', 'bc_canonical_score_mode((string)($payload', 'submit payload canonicalization');
contains('server/api.php', 'bc_normalize_score_mode_in_payload($runPayload)', 'SQL run start mode normalization');
contains('server/api.php', 'bc_normalize_score_mode_in_payload($payload)', 'JSON run start mode normalization');
contains('server/api.php', 'bc_score_mode_equivalent_modes($mode)', 'JSON top equivalent mode read');
contains('server/sql_runtime/rewards_runs.php', 'WHERE mode IN (', 'SQL top equivalent mode read');
contains('server/sql_runtime/rewards_runs.php', "'mode' => $mode", 'SQL top canonical response mode');

const install = read('sql/000_install_all.sql');
const i006 = install.indexOf('SOURCE 006_bot_protection_and_cleanup.sql;');
const i005 = install.indexOf('SOURCE 005_views.sql;');
const i016 = install.indexOf('SOURCE 016_backend_sql_integrity_1395.sql;');
const i015 = install.indexOf('SOURCE 015_admin_messaging_moderator.sql;');
assert(i006 >= 0 && i005 > i006, '005_views.sql must run after bot protection columns/tables');
assert(i015 >= 0 && i016 > i015 && i005 > i016, '015/016 migrations must be included before final views');

assert(!/ALTER TABLE\s+\w+\s+ADD COLUMN IF NOT EXISTS/i.test(read('sql/006_bot_protection_and_cleanup.sql')), '006 must not use ADD COLUMN IF NOT EXISTS');
assert(!/ALTER TABLE\s+\w+\s+ADD COLUMN IF NOT EXISTS/i.test(read('sql/008_accounts.sql')), '008 must not use ADD COLUMN IF NOT EXISTS');
contains('sql/006_bot_protection_and_cleanup.sql', 'bc_add_column_if_missing_006', 'MySQL-safe 006 column helper');
contains('sql/008_accounts.sql', 'bc_add_column_if_missing_008', 'MySQL-safe 008 column helper');
contains('sql/016_backend_sql_integrity_1395.sql', "CREATE TABLE IF NOT EXISTS schema_migrations", 'schema migrations table');
contains('sql/016_backend_sql_integrity_1395.sql', "UPDATE highscores SET mode = 'bud_bunker_desktop' WHERE mode = 'bud_hunter_desktop'", 'highscore desktop mode migration');
contains('sql/016_backend_sql_integrity_1395.sql', "UPDATE game_runs SET mode = 'bud_bunker_mobile' WHERE mode = 'bud_hunter_mobile'", 'game runs mobile mode migration');
contains('sql/016_backend_sql_integrity_1395.sql', 'v_top_highscores_arcade_buckets', 'arcade bucket view');
contains('sql/016_backend_sql_integrity_1395.sql', 'v_backend_route_mode_health', 'backend mode health view');
contains('sql/005_views.sql', 'v_top_highscores_arcade_buckets', 'final arcade bucket view');
contains('sql/005_views.sql', "'bud_bunker_desktop'", 'bud bunker bucket in views');
contains('tools/sql-schema-doctor.php', "'schema_migrations'", 'schema doctor migration table check');
contains('tools/sql-schema-doctor.php', "'v_backend_route_mode_health'", 'schema doctor backend view check');
contains('server/install-check.php', "'sql_schema_1395'", 'install check 1.4.9 schema check');
contains('sql/README.md', '016_backend_sql_integrity_1395.sql', 'SQL README migration documentation');

console.log('arcade-submenu-ui-1395-smoke ok');
