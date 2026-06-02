#!/usr/bin/env node
const fs = require('fs');
function read(p){return fs.readFileSync(p,'utf8')}
function assert(x,m){if(!x)throw new Error(m)}
const schema = read('sql/001_create_schema.sql');
const playersBlock = schema.match(/CREATE TABLE IF NOT EXISTS players \([\s\S]*?\) ENGINE=InnoDB;/);
assert(playersBlock, 'players schema block missing');
assert(/\bplayer_name\s+VARCHAR\(64\)/.test(playersBlock[0]), 'players.player_name column missing');
assert(!/\bdisplay_name\b/.test(playersBlock[0]), 'players.display_name must not be assumed by runtime');
const accountsBlock = schema.match(/CREATE TABLE IF NOT EXISTS accounts \([\s\S]*?\) ENGINE=InnoDB;/);
assert(accountsBlock && /\bdisplay_name\s+VARCHAR\(96\)/.test(accountsBlock[0]), 'accounts.display_name column missing');
const accounts = read('server/sql_runtime/accounts.php');
assert(!accounts.includes('p.display_name'), 'SQL login resolver must not reference non-existing players.display_name');
assert(accounts.includes('LOWER(p.player_name) = :needle_name_player'), 'SQL login resolver must check linked players.player_name');
assert(accounts.includes("LOWER(CONCAT(p.player_name, '#', COALESCE(p.player_tag, '0000'))) = :needle_compact_player"), 'SQL login resolver must check Player#Tag via players schema');
assert(accounts.includes('bc_sql_account_find_by_identifier_and_password'), 'password-first account resolver missing');
const admin = read('server/sql_runtime/admin.php');
assert(admin.includes('bc_sql_admin_resolve_account_ids'), 'admin account resolver missing');
assert(admin.includes('password_hash($password, PASSWORD_DEFAULT)'), 'admin reset must use password_hash');
const security = read('server/security.php');
assert(security.includes('function bc_rate_limit_sql'), 'SQL backed anti-bot/rate limiter missing');
assert(security.includes('INSERT INTO rate_limits'), 'SQL rate limiter must use rate_limits table');
assert(security.includes('rate_limited_sql'), 'SQL rate-limit events must be logged');
const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker must be current after 1.9.7');
console.log('sql-schema-auth-security-antibot-159-smoke OK');
