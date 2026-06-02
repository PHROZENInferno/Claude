USE bcdropcontrol;

-- r00151 / Bot-Schutz + Guest-Cleanup + Abbruch-Run-Tracking
-- MySQL/MariaDB-safe migration: no ALTER ... ADD COLUMN IF NOT EXISTS dependency.
-- Existing installations can run this file repeatedly.

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_add_column_if_missing_006 $$
CREATE PROCEDURE bc_add_column_if_missing_006(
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
    SET @bc_add_column_sql_006 = p_column_sql;
    PREPARE bc_add_column_stmt_006 FROM @bc_add_column_sql_006;
    EXECUTE bc_add_column_stmt_006;
    DEALLOCATE PREPARE bc_add_column_stmt_006;
  END IF;
END $$

DELIMITER ;

CALL bc_add_column_if_missing_006('players', 'account_status', 'ALTER TABLE players ADD COLUMN account_status ENUM(''active'',''limited'',''blocked'',''deleted'') NOT NULL DEFAULT ''active''');
CALL bc_add_column_if_missing_006('players', 'trust_score', 'ALTER TABLE players ADD COLUMN trust_score SMALLINT NOT NULL DEFAULT 0');
CALL bc_add_column_if_missing_006('players', 'profile_source', 'ALTER TABLE players ADD COLUMN profile_source ENUM(''guest'',''registered'',''imported'',''admin'') NOT NULL DEFAULT ''guest''');
CALL bc_add_column_if_missing_006('players', 'is_persistent', 'ALTER TABLE players ADD COLUMN is_persistent TINYINT(1) NOT NULL DEFAULT 0');
CALL bc_add_column_if_missing_006('players', 'created_ip_hash', 'ALTER TABLE players ADD COLUMN created_ip_hash CHAR(64) NULL');
CALL bc_add_column_if_missing_006('players', 'created_user_agent_hash', 'ALTER TABLE players ADD COLUMN created_user_agent_hash CHAR(64) NULL');
CALL bc_add_column_if_missing_006('players', 'aborted_runs', 'ALTER TABLE players ADD COLUMN aborted_runs INT UNSIGNED NOT NULL DEFAULT 0');
CALL bc_add_column_if_missing_006('players', 'first_seen_at', 'ALTER TABLE players ADD COLUMN first_seen_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP');
CALL bc_add_column_if_missing_006('players', 'last_run_at', 'ALTER TABLE players ADD COLUMN last_run_at TIMESTAMP NULL DEFAULT NULL');
CALL bc_add_column_if_missing_006('players', 'deleted_at', 'ALTER TABLE players ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL');

CALL bc_add_column_if_missing_006('sessions', 'guest_player_public_id', 'ALTER TABLE sessions ADD COLUMN guest_player_public_id VARCHAR(64) NULL');
CALL bc_add_column_if_missing_006('sessions', 'request_count', 'ALTER TABLE sessions ADD COLUMN request_count INT UNSIGNED NOT NULL DEFAULT 0');
CALL bc_add_column_if_missing_006('sessions', 'suspicious_score', 'ALTER TABLE sessions ADD COLUMN suspicious_score SMALLINT NOT NULL DEFAULT 0');
CALL bc_add_column_if_missing_006('sessions', 'blocked_until', 'ALTER TABLE sessions ADD COLUMN blocked_until TIMESTAMP NULL DEFAULT NULL');

CALL bc_add_column_if_missing_006('game_runs', 'ended_ms', 'ALTER TABLE game_runs ADD COLUMN ended_ms BIGINT UNSIGNED NULL');
CALL bc_add_column_if_missing_006('game_runs', 'ended_reason', 'ALTER TABLE game_runs ADD COLUMN ended_reason VARCHAR(32) NULL');
CALL bc_add_column_if_missing_006('game_runs', 'abandoned', 'ALTER TABLE game_runs ADD COLUMN abandoned TINYINT(1) NOT NULL DEFAULT 0');

CALL bc_add_column_if_missing_006('run_pings', 'buds_collected', 'ALTER TABLE run_pings ADD COLUMN buds_collected INT UNSIGNED NOT NULL DEFAULT 0');
CALL bc_add_column_if_missing_006('run_pings', 'pests_killed', 'ALTER TABLE run_pings ADD COLUMN pests_killed INT UNSIGNED NOT NULL DEFAULT 0');
CALL bc_add_column_if_missing_006('run_pings', 'combo_max', 'ALTER TABLE run_pings ADD COLUMN combo_max INT UNSIGNED NOT NULL DEFAULT 0');

DROP PROCEDURE IF EXISTS bc_add_column_if_missing_006;

CREATE TABLE IF NOT EXISTS player_create_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip_hash CHAR(64) NULL,
  user_agent_hash CHAR(64) NULL,
  session_public_id VARCHAR(64) NULL,
  requested_player_id VARCHAR(64) NULL,
  requested_name VARCHAR(64) NULL,
  result ENUM('allowed','reused','limited','blocked','invalid') NOT NULL,
  reason VARCHAR(128) NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_attempts_ip_created (ip_hash, created_at),
  INDEX idx_attempts_ua_created (user_agent_hash, created_at),
  INDEX idx_attempts_session_created (session_public_id, created_at),
  INDEX idx_attempts_result_created (result, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cleanup_jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_type VARCHAR(64) NOT NULL,
  target_table VARCHAR(64) NOT NULL,
  target_id BIGINT UNSIGNED NOT NULL,
  reason VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_cleanup_pending (processed_at, created_at),
  INDEX idx_cleanup_target (target_table, target_id)
) ENGINE=InnoDB;
