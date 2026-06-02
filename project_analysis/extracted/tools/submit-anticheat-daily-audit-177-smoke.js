#!/usr/bin/env node
const fs = require('fs');
const assert = require('assert');

function read(rel) { return fs.readFileSync(rel, 'utf8'); }

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version must be 1.9.8');
assert(version.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), 'build hash must identify active 1.9.8 patch');

const apiClient = read('js/services/api-client.js');
assert(apiClient.includes('function sanitizeScoreSubmitPayload'), 'client submit sanitizer missing');
assert(apiClient.includes('delete clean.dailyMetrics') && apiClient.includes('delete clean.dailyMode'), 'non-daily submit must strip daily fields');
assert(apiClient.includes('hasExplicitDailySubmit'), 'explicit daily submit detector missing');
assert(apiClient.includes('body: JSON.stringify(submitPayload)'), 'submit must send sanitized payload');

const anticheat = read('server/anticheat.php');
assert(anticheat.includes('$hasDailySignal'), 'empty daily metrics guard missing');
assert(anticheat.includes('return $hasDailySignal ? $normalized : [];'), 'empty daily metrics must normalize to []');
assert(anticheat.includes('$isDailySubmit = ($score[\'mode\'] ?? \'\') === \'daily\' || $dailyMode !== \'\';'), 'daily checks must be explicit-mode only');
assert(anticheat.includes('return max(0, (int)($score[\'score\'] ?? 0));'), 'server score must use authorized normalized client score until replay exists');
assert(!anticheat.includes("|| !empty($score['dailyMetrics']) ||"), 'dailyMetrics must not implicitly trigger daily validation');

const sql = read('server/sql_runtime/rewards_runs.php');
assert(sql.includes('$securityFlags = array_values(array_unique($check[\'flags\'] ?? []));'), 'SQL security flags missing');
assert(sql.includes('$scoreAuditFlags = array_values(array_unique($scoreCompare[\'flags\'] ?? []));'), 'SQL score audit flags missing');
assert(sql.includes("$status = $risk === 0 ? 'valid' : 'flagged';"), 'SQL status must not become audit_flagged from score compare');
assert(!sql.includes('$mergedFlags'), 'SQL must not merge score-audit flags into anticheat flags');
assert(!sql.includes('audit_flagged'), 'score audit must not alter anticheat status');

const api = read('server/api.php');
assert(api.includes('$securityFlags = array_values(array_unique($check[\'flags\'] ?? []));'), 'file-storage security flags missing');
assert(api.includes('$scoreAuditFlags = array_values(array_unique($scoreCompare[\'flags\'] ?? []));'), 'file-storage score audit flags missing');
assert(api.includes("'auditOnly' => true"), 'score compare must be marked audit-only');

console.log('submit-anticheat-daily-audit-177-smoke ok');
