USE bcdropcontrol;

-- 1.3.7 / Security runtime hardening
-- Adds chainable run seeds/proofs, submit metric snapshots, security indexes,
-- cleanup procedures, and an index-monitoring procedure for production checks.
-- Safe to run repeatedly on MySQL/MariaDB installations.

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_add_security_column $$
CREATE PROCEDURE bc_add_security_column(
  IN p_table_name VARCHAR(64),
  IN p_column_name VARCHAR(64),
  IN p_column_sql TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = p_table_name
      AND column_name = p_column_name
  ) THEN
    SET @bc_security_column_sql = p_column_sql;
    PREPARE bc_security_column_stmt FROM @bc_security_column_sql;
    EXECUTE bc_security_column_stmt;
    DEALLOCATE PREPARE bc_security_column_stmt;
  END IF;
END $$

DROP PROCEDURE IF EXISTS bc_add_security_index $$
CREATE PROCEDURE bc_add_security_index(
  IN p_table_name VARCHAR(64),
  IN p_index_name VARCHAR(64),
  IN p_index_sql TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = p_table_name
      AND index_name = p_index_name
  ) THEN
    SET @bc_security_index_sql = p_index_sql;
    PREPARE bc_security_index_stmt FROM @bc_security_index_sql;
    EXECUTE bc_security_index_stmt;
    DEALLOCATE PREPARE bc_security_index_stmt;
  END IF;
END $$

DELIMITER ;

-- Run-start chain fields. The server returns run_seed only to the client that
-- started the run; submit must echo seed/seed_hash/serverProof for acceptance.
CALL bc_add_security_column(
  'game_runs',
  'run_seed',
  'ALTER TABLE game_runs ADD COLUMN run_seed VARCHAR(96) NULL AFTER tick_salt'
);
CALL bc_add_security_column(
  'game_runs',
  'seed_hash',
  'ALTER TABLE game_runs ADD COLUMN seed_hash CHAR(64) NULL AFTER run_seed'
);
CALL bc_add_security_column(
  'game_runs',
  'client_seed_hash',
  'ALTER TABLE game_runs ADD COLUMN client_seed_hash CHAR(64) NULL AFTER seed_hash'
);
CALL bc_add_security_column(
  'game_runs',
  'start_chain_hash',
  'ALTER TABLE game_runs ADD COLUMN start_chain_hash CHAR(64) NULL AFTER server_proof'
);
CALL bc_add_security_column(
  'game_runs',
  'submit_chain_hash',
  'ALTER TABLE game_runs ADD COLUMN submit_chain_hash CHAR(64) NULL AFTER start_chain_hash'
);
CALL bc_add_security_column(
  'game_runs',
  'client_started_ms',
  'ALTER TABLE game_runs ADD COLUMN client_started_ms BIGINT UNSIGNED NULL AFTER started_ms'
);
CALL bc_add_security_column(
  'game_runs',
  'submit_metrics_json',
  'ALTER TABLE game_runs ADD COLUMN submit_metrics_json JSON NULL AFTER anticheat_flags'
);
CALL bc_add_security_column(
  'game_runs',
  'daily_metrics_json',
  'ALTER TABLE game_runs ADD COLUMN daily_metrics_json JSON NULL AFTER submit_metrics_json'
);

-- Submit/replay lookup and cleanup indexes.
CALL bc_add_security_index(
  'game_runs',
  'idx_runs_public_nonce_state',
  'CREATE INDEX idx_runs_public_nonce_state ON game_runs (run_public_id, nonce, used, expires_ms)'
);
CALL bc_add_security_index(
  'game_runs',
  'idx_runs_ac_status_created',
  'CREATE INDEX idx_runs_ac_status_created ON game_runs (anticheat_status, created_at)'
);
CALL bc_add_security_index(
  'game_runs',
  'idx_runs_cleanup_used_expires',
  'CREATE INDEX idx_runs_cleanup_used_expires ON game_runs (used, expires_ms, submitted_ms)'
);
CALL bc_add_security_index(
  'rate_limits',
  'idx_rate_endpoint_window',
  'CREATE INDEX idx_rate_endpoint_window ON rate_limits (endpoint, window_start_ms)'
);
CALL bc_add_security_index(
  'accounts',
  'idx_accounts_pending_expires',
  'CREATE INDEX idx_accounts_pending_expires ON accounts (account_status, activated, pending_expires_ms)'
);
CALL bc_add_security_index(
  'account_status_events',
  'idx_account_status_created',
  'CREATE INDEX idx_account_status_created ON account_status_events (created_at)'
);
CALL bc_add_security_index(
  'player_create_attempts',
  'idx_player_create_attempts_created',
  'CREATE INDEX idx_player_create_attempts_created ON player_create_attempts (created_at)'
);
CALL bc_add_security_index(
  'cleanup_jobs',
  'idx_cleanup_jobs_processed_created',
  'CREATE INDEX idx_cleanup_jobs_processed_created ON cleanup_jobs (processed_at, created_at)'
);

DROP PROCEDURE IF EXISTS bc_add_security_column;
DROP PROCEDURE IF EXISTS bc_add_security_index;

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_security_cleanup_once $$
CREATE PROCEDURE bc_security_cleanup_once(IN p_batch_size INT UNSIGNED)
BEGIN
  DECLARE v_batch INT UNSIGNED DEFAULT 1000;
  DECLARE v_now_ms BIGINT UNSIGNED DEFAULT 0;
  DECLARE v_old_rate_limit_ms BIGINT UNSIGNED DEFAULT 0;
  DECLARE v_deleted_runs INT DEFAULT 0;
  DECLARE v_deleted_rates INT DEFAULT 0;
  DECLARE v_cleared_activation INT DEFAULT 0;
  DECLARE v_deleted_attempts INT DEFAULT 0;
  DECLARE v_deleted_cleanup_jobs INT DEFAULT 0;

  SET v_batch = IFNULL(NULLIF(p_batch_size, 0), 1000);
  SET v_now_ms = UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000;
  SET v_old_rate_limit_ms = v_now_ms - (7 * 24 * 60 * 60 * 1000);

  DELETE FROM game_runs
  WHERE used = 0
    AND expires_ms < v_now_ms
  ORDER BY expires_ms, id
  LIMIT v_batch;
  SET v_deleted_runs = ROW_COUNT();

  DELETE FROM rate_limits
  WHERE window_start_ms < v_old_rate_limit_ms
  ORDER BY window_start_ms, id
  LIMIT v_batch;
  SET v_deleted_rates = ROW_COUNT();

  UPDATE accounts
  SET pending_code_hash = NULL,
      pending_expires_ms = NULL,
      updated_ms = v_now_ms,
      updated_at = NOW()
  WHERE account_status = 'pending'
    AND activated = 0
    AND pending_expires_ms IS NOT NULL
    AND pending_expires_ms < v_now_ms
  LIMIT v_batch;
  SET v_cleared_activation = ROW_COUNT();

  DELETE FROM player_create_attempts
  WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
  ORDER BY created_at, id
  LIMIT v_batch;
  SET v_deleted_attempts = ROW_COUNT();

  DELETE FROM cleanup_jobs
  WHERE processed_at IS NOT NULL
    AND processed_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
  ORDER BY processed_at, id
  LIMIT v_batch;
  SET v_deleted_cleanup_jobs = ROW_COUNT();

  SELECT
    v_deleted_runs AS expired_open_runs_deleted,
    v_deleted_rates AS rate_limit_rows_deleted,
    v_cleared_activation AS activation_codes_cleared,
    v_deleted_attempts AS player_create_attempts_deleted,
    v_deleted_cleanup_jobs AS cleanup_jobs_deleted;
END $$

DROP PROCEDURE IF EXISTS bc_security_cleanup_until_done $$
CREATE PROCEDURE bc_security_cleanup_until_done(IN p_batch_size INT UNSIGNED, IN p_max_loops INT UNSIGNED)
BEGIN
  DECLARE v_loop INT UNSIGNED DEFAULT 0;
  SET p_batch_size = IFNULL(NULLIF(p_batch_size, 0), 1000);
  SET p_max_loops = IFNULL(NULLIF(p_max_loops, 0), 10);
  WHILE v_loop < p_max_loops DO
    CALL bc_security_cleanup_once(p_batch_size);
    SET v_loop = v_loop + 1;
  END WHILE;
END $$

DROP PROCEDURE IF EXISTS bc_monitor_security_indexes $$
CREATE PROCEDURE bc_monitor_security_indexes()
BEGIN
  SELECT
    required.table_name,
    required.index_name,
    CASE WHEN COUNT(s.index_name) > 0 THEN 'ok' ELSE 'missing' END AS status,
    GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index SEPARATOR ', ') AS actual_columns
  FROM (
    SELECT 'game_runs' AS table_name, 'idx_runs_public_nonce_state' AS index_name
    UNION ALL SELECT 'game_runs', 'idx_runs_ac_status_created'
    UNION ALL SELECT 'game_runs', 'idx_runs_cleanup_used_expires'
    UNION ALL SELECT 'rate_limits', 'idx_rate_endpoint_window'
    UNION ALL SELECT 'accounts', 'idx_accounts_pending_expires'
    UNION ALL SELECT 'account_status_events', 'idx_account_status_created'
    UNION ALL SELECT 'player_create_attempts', 'idx_player_create_attempts_created'
    UNION ALL SELECT 'cleanup_jobs', 'idx_cleanup_jobs_processed_created'
  ) required
  LEFT JOIN information_schema.statistics s
    ON s.table_schema = DATABASE()
   AND s.table_name = required.table_name
   AND s.index_name = required.index_name
  GROUP BY required.table_name, required.index_name
  ORDER BY required.table_name, required.index_name;
END $$

DELIMITER ;

-- Optional scheduler, only if DB user has EVENT privilege and event_scheduler is enabled:
-- SET GLOBAL event_scheduler = ON;
-- CREATE EVENT bc_security_cleanup_hourly
--   ON SCHEDULE EVERY 1 HOUR
--   DO CALL bc_security_cleanup_until_done(1000, 5);
