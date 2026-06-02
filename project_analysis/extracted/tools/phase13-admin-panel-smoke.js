#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const must = (rel, re, label) => assert(re.test(read(rel)), `${rel} must contain ${label}`);

must('server/config.php', /'api_version'\s*=>\s*bcbsdc_app_version\(\)[\s\S]*'client_version_min_submit'\s*=>\s*bcbsdc_client_version\(\)/, 'dynamic version gate');
must('server/config.php', /'admin_password'\s*=>[\s\S]*'admin_password_hash'\s*=>/, 'admin password config keys');
must('server/config.local.example.php', /'admin_password'\s*=>[\s\S]*CHANGE_ME_ADMIN_PASSWORD/, 'config.local admin password example');
must('server/admin_auth.php', /HTTP_X_ADMIN_PASSWORD[\s\S]*password_verify/, 'shared admin password auth');
must('server/api.php', /\/api\/admin\/dashboard[\s\S]*\/api\/admin\/config[\s\S]*\/api\/admin\/items[\s\S]*\/api\/admin\/backups/, 'admin API routes');
must('server/sql_runtime/admin.php', /function bc_sql_admin_dashboard[\s\S]*function bc_sql_admin_config_save[\s\S]*function bc_sql_admin_item_upsert[\s\S]*function bc_sql_admin_backup_restore/, 'SQL admin functions');
must('server/storage.php', /function bc_admin_dashboard[\s\S]*function bc_admin_config_save[\s\S]*function bc_admin_item_upsert[\s\S]*function bc_admin_backup_restore/, 'file admin functions');
must('sql/013_admin_panel.sql', /CREATE TABLE IF NOT EXISTS admin_config[\s\S]*CREATE TABLE IF NOT EXISTS admin_items[\s\S]*CREATE TABLE IF NOT EXISTS admin_backups[\s\S]*INTERVAL 30 DAY/, 'admin migration and 30d retention');
must('sql/000_install_all.sql', /SOURCE 013_admin_panel\.sql;/, 'admin migration in install order');
must('admin.html', /BCBSDC Admin Panel[\s\S]*Adminkennwort[\s\S]*Config[\s\S]*Backups/, 'visual admin panel');
console.log('phase13 admin panel smoke ok');
