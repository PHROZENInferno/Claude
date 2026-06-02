#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const mustContain = (rel, pattern, label) => {
  const text = read(rel);
  assert(pattern.test(text), `${rel} must contain ${label}`);
};

const marker = read('src/version.js');
const activeVersion = (marker.match(/\bVERSION:\s*"([^"]+)"/) || [])[1];
const activeClient = (marker.match(/\bCLIENT_VERSION:\s*"([^"]+)"/) || [])[1];
assert(activeVersion, 'src/version.js must expose active VERSION');
assert(activeClient, 'src/version.js must expose active CLIENT_VERSION');
const build = read('js/config/config-build.js');
assert(
  build.includes(`buildMarker.VERSION || "${activeVersion}"`) || build.includes(`VERSION: "${activeVersion}"`),
  `js/config/config-build.js must derive or fallback to active version ${activeVersion}`
);
assert(
  build.includes(`buildMarker.CLIENT_VERSION || ("BCBSDC2-" + version)`) || build.includes(`CLIENT_VERSION: "${activeClient}"`),
  `js/config/config-build.js must derive or fallback to active client ${activeClient}`
);
mustContain('server/config.php', /'api_version'\s*=>\s*bcbsdc_app_version\(\)[\s\S]*'client_version_min_submit'\s*=>\s*bcbsdc_client_version\(\)/, 'dynamic server version gate');
mustContain('index.php', /bcbsdc_asset_version\(BCBSDC_DEBUG\)/, 'dynamic cache bust helper');
mustContain('server/sql_runtime.php', /SQL Runtime Facade[\s\S]*sql_runtime\/core\.php[\s\S]*sql_runtime\/rewards_runs\.php[\s\S]*sql_runtime\/accounts\.php/, 'SQL runtime facade split');

mustContain('server/utils.php', /function bc_version_number[\s\S]*\(\$major \* 1000000\)[\s\S]*\(\$minor \* 1000\)[\s\S]*\$patch/, 'semantic patch-aware version number');
mustContain('js/services/api-client.js', /function clientVersionValue\(\)[\s\S]*CONFIG\?\.CLIENT_VERSION[\s\S]*serverProof[\s\S]*seedHash[\s\S]*startedAtClient/, 'canonical client version and run proof submit payload');

mustContain('server/anticheat.php', /bc_anticheat_build_run_seed[\s\S]*bc_anticheat_run_proof[\s\S]*server_proof_mismatch[\s\S]*seed_mismatch/, 'run proof and seed verification');
mustContain('server/anticheat.php', /score_rate_high[\s\S]*kills_rate_high[\s\S]*buds_rate_high[\s\S]*combo_rate_high[\s\S]*shots_rate_high/, 'submit rate plausibility checks');
mustContain('server/anticheat.php', /daily_mode_missing[\s\S]*daily_duration_too_short[\s\S]*daily_score_rate_high[\s\S]*daily_actions_rate_high/, 'daily minigame metric checks');

mustContain('server/sql_runtime/rewards_runs.php', /function bc_sql_find_and_consume_run[\s\S]*nonce\s*=\s*:nonce[\s\S]*FOR UPDATE[\s\S]*UPDATE game_runs SET used = 1[\s\S]*used = 0/, 'nonce-bound one-time SQL run consume');
mustContain('server/sql_runtime/rewards_runs.php', /function bc_sql_submit_highscore[\s\S]*\$pdo->beginTransaction\(\)[\s\S]*submit_metrics_json[\s\S]*bc_sql_apply_run_progression\(\$score\['playerId'\], \$score, \$serverScore, \$pdo, \(int\)\$run\['sqlId'\]\)[\s\S]*\$pdo->commit\(\)/, 'transactional SQL score submit progression');
mustContain('server/sql_runtime/rewards_runs.php', /function bc_sql_award_server_badges[\s\S]*INSERT IGNORE INTO player_badges[\s\S]*unlockedVerified/, 'server-side badge unlocks');
mustContain('server/sql_runtime/accounts.php', /function bc_sql_account_bind_verify[\s\S]*\$pdo->beginTransaction\(\)[\s\S]*bc_sql_set_player_linked[\s\S]*bc_sql_create_linked_session[\s\S]*\$pdo->commit\(\)/, 'transactional account activation');

mustContain('sql/000_install_all.sql', /SOURCE 011_security_runtime_hardening\.sql;/, 'security hardening migration in install order');
mustContain('sql/011_security_runtime_hardening.sql', /run_seed[\s\S]*seed_hash[\s\S]*start_chain_hash[\s\S]*submit_chain_hash[\s\S]*submit_metrics_json[\s\S]*daily_metrics_json/, 'run chain and submit metric columns');
mustContain('sql/011_security_runtime_hardening.sql', /idx_runs_public_nonce_state[\s\S]*idx_rate_endpoint_window[\s\S]*idx_accounts_pending_expires[\s\S]*bc_security_cleanup_once[\s\S]*bc_monitor_security_indexes/, 'security indexes, cleanup and monitoring procedures');
mustContain('sql/010_explain_analyze_monitoring.sql', /CALL bc_monitor_security_indexes\(\)[\s\S]*idx_runs_public_nonce_state[\s\S]*idx_rate_endpoint_window[\s\S]*idx_accounts_pending_expires/, 'EXPLAIN monitoring for security indexes');

mustContain('docs/SECURITY.md', /Security-\/Cheat-Schutz ab 1\.3\.7[\s\S]*Run-Chain[\s\S]*Einmalverbrauch[\s\S]*Plausibilitätsmetriken[\s\S]*SQL-Monitoring/, 'security documentation');
mustContain('docs/CHANGELOG.md', /1\.3\.7[\s\S]*Run-Chain[\s\S]*Replay-\/Duplicate-Submit[\s\S]*SQL-Score-Submit[\s\S]*bc_monitor_security_indexes/, '1.3.7 changelog');

console.log('phase9 security sql smoke ok');

/* Source baseline: 1.4.9 */
/* Active runtime: 1.9.8 / BCBSDC2-1.9.8 */
