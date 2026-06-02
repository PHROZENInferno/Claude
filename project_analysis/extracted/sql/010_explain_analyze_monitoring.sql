USE bcdropcontrol;

-- EXPLAIN ANALYZE monitoring playbook for BudCatcher BudStorm SQL hotpaths.
--
-- Purpose:
-- - Validate that the real runtime queries use the intended indexes.
-- - Detect regressions after schema/index/runtime changes.
-- - Provide copy/paste probes for local, staging, or production diagnostics.
--
-- Requirements:
-- - MySQL 8.0.18+ supports EXPLAIN ANALYZE.
-- - MariaDB support/format differs by version. If EXPLAIN ANALYZE is unavailable,
--   use EXPLAIN FORMAT=JSON for the same SELECT/UPDATE-equivalent queries.
--
-- How to use:
-- 1) Pick real values from your DB:
--    SELECT public_id FROM sessions ORDER BY last_seen_ms DESC LIMIT 1;
--    SELECT run_public_id FROM game_runs ORDER BY started_ms DESC LIMIT 1;
--    SELECT public_id FROM players ORDER BY last_seen_at DESC LIMIT 1;
-- 2) Replace the SET variables below.
-- 3) Run one block at a time and verify the expected indexes.
--
-- Red flags:
-- - full table scan on highscores, sessions, game_runs, run_pings, api_logs, page_views, game_events
-- - filesort for leaderboard top queries
-- - actual rows much higher than LIMIT / expected selectivity
-- - runtime spikes from DELETE without created_at/created_ms index usage

SET @mode := 'arcade';
SET @limit := 20;
SET @session_public_id := 'REPLACE_WITH_REAL_SESSION_PUBLIC_ID';
SET @session_jti := 'REPLACE_WITH_REAL_JTI';
SET @player_public_id := 'REPLACE_WITH_REAL_PLAYER_PUBLIC_ID';
SET @run_public_id := 'REPLACE_WITH_REAL_RUN_PUBLIC_ID';
SET @run_nonce := 'REPLACE_WITH_REAL_RUN_NONCE';
SET @now_ms := UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000;
SET @old_rate_limit_ms := @now_ms - (7 * 24 * 60 * 60 * 1000);

-- -----------------------------------------------------------------------------
-- 0) Required security/cleanup index health
-- Expected after 011_security_runtime_hardening.sql:
--   every row from bc_monitor_security_indexes() reports status = 'ok'.
-- -----------------------------------------------------------------------------

CALL bc_monitor_security_indexes();

-- -----------------------------------------------------------------------------
-- 1) Leaderboard top list
-- Runtime endpoint: GET /api/highscores/top?mode=arcade&limit=20
-- Expected index after 006_hotpath_indexes.sql:
--   idx_highscores_mode_status_score_created
-- Fallback/base index:
--   idx_highscores_mode_score_created
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT
  id,
  run_id,
  player_id,
  player_public_id,
  player_name,
  player_tag,
  mode,
  score,
  client_score,
  level_reached,
  duration_ms,
  buds_collected,
  pests_killed,
  combo_max,
  anticheat_status,
  created_ms,
  created_at
FROM highscores
WHERE mode = @mode
  AND anticheat_status = 'valid'
ORDER BY score DESC, created_at ASC
LIMIT 20;

-- Same leaderboard query without anticheat filter.
-- Expected index:
--   idx_highscores_mode_score_created
EXPLAIN ANALYZE
SELECT
  id,
  player_public_id,
  player_name,
  mode,
  score,
  created_at
FROM highscores
WHERE mode = @mode
ORDER BY score DESC, created_at ASC
LIMIT 20;

-- -----------------------------------------------------------------------------
-- 2) Player leaderboard/history lookup
-- Expected index after 008_internal_ids_foreign_keys.sql:
--   idx_highscores_player_id_created
-- Fallback after 006_hotpath_indexes.sql:
--   idx_highscores_player_created
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT
  h.id,
  h.mode,
  h.score,
  h.level_reached,
  h.created_at
FROM highscores h
JOIN players p ON p.id = h.player_id
WHERE p.public_id = @player_public_id
ORDER BY h.created_at DESC
LIMIT 20;

EXPLAIN ANALYZE
SELECT
  id,
  mode,
  score,
  level_reached,
  created_at
FROM highscores
WHERE player_public_id = @player_public_id
ORDER BY created_at DESC
LIMIT 20;

-- -----------------------------------------------------------------------------
-- 3) Session verify hotpath
-- Runtime endpoint: POST /api/sessions/verify
-- Current runtime reads by public_id and validates jti/revoked/expires_ms in PHP.
-- Expected index:
--   UNIQUE(public_id) or idx_sessions_public_active when predicates are in SQL
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT
  public_id,
  player_id,
  player_public_id,
  jti,
  ip_hash,
  user_agent_hash,
  client_version,
  created_ms,
  updated_ms,
  last_seen_ms,
  expires_ms,
  revoked,
  is_guest,
  account_id
FROM sessions
WHERE public_id = @session_public_id
LIMIT 1;

-- Recommended stricter SQL predicate shape.
-- Expected index after 006_hotpath_indexes.sql:
--   idx_sessions_public_active
EXPLAIN ANALYZE
SELECT
  public_id,
  player_id,
  player_public_id,
  jti,
  expires_ms,
  revoked
FROM sessions
WHERE public_id = @session_public_id
  AND revoked = 0
  AND expires_ms >= @now_ms
LIMIT 1;

-- JTI audit/strict validation path.
-- Expected index after 006_hotpath_indexes.sql:
--   idx_sessions_jti_active
EXPLAIN ANALYZE
SELECT
  public_id,
  player_id,
  player_public_id,
  jti,
  expires_ms,
  revoked
FROM sessions
WHERE jti = @session_jti
  AND revoked = 0
  AND expires_ms >= @now_ms
LIMIT 1;

-- -----------------------------------------------------------------------------
-- 4) Session refresh/update candidate lookup
-- Runtime endpoint: POST /api/sessions/refresh
-- EXPLAIN ANALYZE does not execute UPDATE safely in all environments, so inspect
-- the equivalent SELECT predicate used by the UPDATE.
-- Expected index:
--   idx_sessions_public_active or UNIQUE(public_id)
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT id
FROM sessions
WHERE public_id = @session_public_id
  AND revoked = 0
LIMIT 1;

-- Player recent sessions.
-- Expected index after 008_internal_ids_foreign_keys.sql:
--   idx_sessions_player_id_last_seen
EXPLAIN ANALYZE
SELECT
  s.id,
  s.public_id,
  s.last_seen_ms,
  s.expires_ms,
  s.revoked
FROM sessions s
JOIN players p ON p.id = s.player_id
WHERE p.public_id = @player_public_id
ORDER BY s.last_seen_ms DESC
LIMIT 20;

-- -----------------------------------------------------------------------------
-- 5) Run lookup / submit hotpath
-- Runtime submit searches a run by public run id and nonce, then consumes it.
-- Expected index:
--   UNIQUE(run_public_id) from base schema
-- Upgrade candidate if query frequently includes nonce/used/expires_ms:
--   CREATE INDEX idx_runs_public_nonce_state ON game_runs (run_public_id, nonce, used, expires_ms);
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT
  id,
  run_public_id,
  nonce,
  session_id,
  session_public_id,
  player_id,
  player_public_id,
  mode,
  started_ms,
  expires_ms,
  used,
  debug
FROM game_runs
WHERE run_public_id = @run_public_id
LIMIT 1;

EXPLAIN ANALYZE
SELECT
  id,
  run_public_id,
  nonce,
  used,
  expires_ms
FROM game_runs
WHERE run_public_id = @run_public_id
  AND used = 0
  AND expires_ms >= @now_ms
LIMIT 1;

-- Stricter replay/duplicate-submit lookup using nonce + unused + expiry.
-- Expected index after 011_security_runtime_hardening.sql:
--   idx_runs_public_nonce_state
EXPLAIN ANALYZE
SELECT
  id,
  run_public_id,
  nonce,
  run_seed,
  seed_hash,
  start_chain_hash,
  server_proof,
  client_started_ms,
  used,
  expires_ms
FROM game_runs
WHERE run_public_id = @run_public_id
  AND nonce = @run_nonce
  AND used = 0
  AND expires_ms >= @now_ms
LIMIT 1;

-- Open runs by IP abuse/rate check.
-- Expected index:
--   idx_runs_ip_open
EXPLAIN ANALYZE
SELECT id, run_public_id, started_ms, expires_ms
FROM game_runs
WHERE ip_hash IS NOT NULL
  AND used = 0
  AND expires_ms >= @now_ms
ORDER BY expires_ms ASC
LIMIT 50;

-- -----------------------------------------------------------------------------
-- 6) Run pings lookup and retention
-- Expected indexes:
--   idx_run_pings_run_created
--   idx_run_pings_created_at_id from 007_retention_cleanup.sql
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT rp.id, rp.client_ticks, rp.client_duration_ms, rp.score, rp.created_ms
FROM run_pings rp
JOIN game_runs gr ON gr.id = rp.run_id
WHERE gr.run_public_id = @run_public_id
ORDER BY rp.created_ms DESC
LIMIT 20;

-- Retention candidate rows. Equivalent to DELETE predicate, but safe.
EXPLAIN ANALYZE
SELECT id
FROM run_pings
WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
ORDER BY created_at, id
LIMIT 1000;

-- -----------------------------------------------------------------------------
-- 7) Log/event retention hotpaths
-- Expected indexes from base schema / 007_retention_cleanup.sql:
--   idx_api_logs_created
--   idx_page_views_created
--   idx_game_events_created
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT id
FROM api_logs
WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)
ORDER BY created_at, id
LIMIT 1000;

EXPLAIN ANALYZE
SELECT id
FROM page_views
WHERE created_at < DATE_SUB(NOW(), INTERVAL 180 DAY)
ORDER BY created_at, id
LIMIT 1000;

EXPLAIN ANALYZE
SELECT id
FROM game_events
WHERE created_at < DATE_SUB(NOW(), INTERVAL 365 DAY)
ORDER BY created_at, id
LIMIT 1000;

-- -----------------------------------------------------------------------------
-- 8) Event analytics hotpaths
-- Expected indexes:
--   idx_game_events_player_id_created after 008
--   idx_game_events_type_key from base schema
--   idx_game_events_created from base schema / 007
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT ge.id, ge.event_type, ge.event_key, ge.created_at
FROM game_events ge
JOIN players p ON p.id = ge.player_id
WHERE p.public_id = @player_public_id
ORDER BY ge.created_at DESC
LIMIT 50;

EXPLAIN ANALYZE
SELECT event_type, event_key, COUNT(*) AS hits
FROM game_events
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY event_type, event_key
ORDER BY hits DESC
LIMIT 20;


-- -----------------------------------------------------------------------------
-- 9) Security cleanup and bot/rate-limit hotpaths
-- Expected indexes after 011_security_runtime_hardening.sql:
--   idx_rate_endpoint_window
--   idx_accounts_pending_expires
--   idx_runs_cleanup_used_expires
--   idx_player_create_attempts_created
--   idx_cleanup_jobs_processed_created
-- -----------------------------------------------------------------------------

EXPLAIN ANALYZE
SELECT id, endpoint, hits, window_start_ms
FROM rate_limits
WHERE endpoint = 'submit'
  AND window_start_ms < @old_rate_limit_ms
ORDER BY window_start_ms, id
LIMIT 1000;

EXPLAIN ANALYZE
SELECT id, account_public_id, pending_expires_ms
FROM accounts
WHERE account_status = 'pending'
  AND activated = 0
  AND pending_expires_ms IS NOT NULL
  AND pending_expires_ms < @now_ms
LIMIT 1000;

EXPLAIN ANALYZE
SELECT id, run_public_id, expires_ms, submitted_ms
FROM game_runs
WHERE used = 0
  AND expires_ms < @now_ms
ORDER BY expires_ms, id
LIMIT 1000;

EXPLAIN ANALYZE
SELECT id
FROM player_create_attempts
WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
ORDER BY created_at, id
LIMIT 1000;

EXPLAIN ANALYZE
SELECT id
FROM cleanup_jobs
WHERE processed_at IS NOT NULL
  AND processed_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
ORDER BY processed_at, id
LIMIT 1000;

-- -----------------------------------------------------------------------------
-- 10) Index inventory snapshot
-- Use this before/after migrations to confirm expected indexes exist.
-- -----------------------------------------------------------------------------

SELECT
  table_name,
  index_name,
  GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ', ') AS columns,
  non_unique
FROM information_schema.statistics
WHERE table_schema = DATABASE()
  AND table_name IN (
    'players',
    'sessions',
    'game_runs',
    'run_pings',
    'highscores',
    'game_events',
    'page_views',
    'api_logs',
    'rate_limits',
    'accounts',
    'account_status_events',
    'player_create_attempts',
    'cleanup_jobs'
  )
GROUP BY table_name, index_name, non_unique
ORDER BY table_name, index_name;

-- -----------------------------------------------------------------------------
-- 11) Slow query log helpers, optional and privilege-dependent
-- -----------------------------------------------------------------------------

-- SHOW VARIABLES LIKE 'slow_query_log';
-- SHOW VARIABLES LIKE 'long_query_time';
-- SHOW VARIABLES LIKE 'log_queries_not_using_indexes';
--
-- If permitted on your server, enable temporarily during load testing:
-- SET GLOBAL slow_query_log = 'ON';
-- SET GLOBAL long_query_time = 0.2;
-- SET GLOBAL log_queries_not_using_indexes = 'ON';
--
-- Disable noisy setting after test:
-- SET GLOBAL log_queries_not_using_indexes = 'OFF';
