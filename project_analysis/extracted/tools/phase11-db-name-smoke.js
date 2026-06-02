#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const legacyDbName = ['bud', 'storm', '_game'].join('');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const mustContain = (rel, pattern, label) => assert(pattern.test(read(rel)), `${rel} must contain ${label}`);
const mustNotContain = (rel, pattern, label) => assert(!pattern.test(read(rel)), `${rel} must not contain ${label}`);

const directEnvFallback = /'name'\s*=>\s*getenv\('BCBSDC_DB_NAME'\)\s*\?:\s*'bcdropcontrol'/;
const helperEnvFallback = /bc_sql_config_string\(\$cfg,\s*'name',\s*'BCBSDC_DB_NAME',\s*'bcdropcontrol'\)/;
const dbNameFallback = new RegExp(`${directEnvFallback.source}|${helperEnvFallback.source}`);

mustContain('sql/001_create_schema.sql', /CREATE DATABASE IF NOT EXISTS bcdropcontrol[\s\S]*USE bcdropcontrol;/, 'bcdropcontrol schema creation and use');
for (const rel of [
  'sql/002_seed_badges.sql',
  'sql/003_seed_events.sql',
  'sql/004_indexes.sql',
  'sql/005_views.sql',
  'sql/006_bot_protection_and_cleanup.sql',
  'sql/006_hotpath_indexes.sql',
  'sql/007_cleanup_job.sql',
  'sql/007_retention_cleanup.sql',
  'sql/008_accounts.sql',
  'sql/008_internal_ids_foreign_keys.sql',
  'sql/009_internal_id_sync_triggers.sql',
  'sql/010_explain_analyze_monitoring.sql',
  'sql/011_security_runtime_hardening.sql'
]) {
  mustContain(rel, /^USE bcdropcontrol;/m, `${rel} uses bcdropcontrol`);
}

mustContain('server/config.php', dbNameFallback, 'central config default database name');
mustContain('server/config.local.example.php', dbNameFallback, 'config.local default database name');
mustContain('server/sql_runtime/core.php', helperEnvFallback, 'runtime helper fallback database name');
mustContain('server/sql_runtime/core.php', /unix_socket=.*dbname=.*charset/s, 'socket DSN with dbname and charset');
mustContain('server/sql_runtime/core.php', /host=.*port=.*dbname=.*charset/s, 'tcp DSN with host, port, dbname and charset');
mustContain('.env.example', /BCBSDC_DB_NAME=bcdropcontrol/, '.env default database name');
mustContain('tools/publish-patcher.php', /\? 'bcdropcontrol' : ask\('DB Name', 'bcdropcontrol'\)[\s\S]*\?\? 'bcdropcontrol'/, 'publish patcher default database name');
mustContain('docs/INSTALLATION.md', /Standard-Datenbankname: `bcdropcontrol`[\s\S]*mysql -u USER -p < 000_install_all\.sql/, 'installation doc db name');
mustContain('sql/README.md', /Standard-Datenbankname ist `bcdropcontrol`[\s\S]*mysql -u USER -p < 000_install_all\.sql/, 'sql readme db name');
mustContain('sql/000_install_all.sql', /mysql -u USER -p < 000_install_all\.sql/, 'install-all import command');

const binaryExt = new Set(['.png','.ico','.jpg','.jpeg','.gif','.webp','.mp3','.mp4','.fods','.zip']);
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name);
    const st = fs.statSync(abs);
    if (st.isDirectory()) walk(abs);
    else if (!binaryExt.has(path.extname(name).toLowerCase())) {
      const rel = path.relative(root, abs);
      const txt = fs.readFileSync(abs, 'utf8');
      assert(!txt.includes(legacyDbName), `${rel} still contains legacy database name`);
    }
  }
}
walk(root);
for (const rel of ['server/config.php', 'server/config.local.example.php', 'server/sql_runtime/core.php']) {
  mustNotContain(rel, new RegExp(legacyDbName), 'legacy database default');
}

const diagPath = path.join(root, 'server/diag.xxx');
if (fs.existsSync(diagPath)) {
  const diag = fs.readFileSync(diagPath, 'utf8');
  assert(!diag.includes(legacyDbName), 'server/diag.xxx must not contain legacy database name');
  assert(!/Runtime DSN[\s\S]{0,160}ignor/i.test(diag), 'server/diag.xxx must not contain outdated runtime DSN diagnosis');
}
console.log('phase11-db-name-smoke ok');
