USE bcdropcontrol;

-- r00152 / Resident-Account SQL-Integration + Online-Status
-- MySQL/MariaDB-safe migration: no ALTER ... ADD COLUMN IF NOT EXISTS dependency.
-- JSON bleibt nur Fallback, wenn SQL deaktiviert ist.

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_add_column_if_missing_008 $$
CREATE PROCEDURE bc_add_column_if_missing_008(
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
    SET @bc_add_column_sql_008 = p_column_sql;
    PREPARE bc_add_column_stmt_008 FROM @bc_add_column_sql_008;
    EXECUTE bc_add_column_stmt_008;
    DEALLOCATE PREPARE bc_add_column_stmt_008;
  END IF;
END $$

DELIMITER ;

CALL bc_add_column_if_missing_008('sessions', 'is_guest', 'ALTER TABLE sessions ADD COLUMN is_guest TINYINT(1) NOT NULL DEFAULT 1');
CALL bc_add_column_if_missing_008('sessions', 'account_id', 'ALTER TABLE sessions ADD COLUMN account_id VARCHAR(64) NULL');
CALL bc_add_column_if_missing_008('sessions', 'logout_ms', 'ALTER TABLE sessions ADD COLUMN logout_ms BIGINT UNSIGNED NULL');

DROP PROCEDURE IF EXISTS bc_add_column_if_missing_008;

CREATE TABLE IF NOT EXISTS accounts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_public_id VARCHAR(64) NOT NULL UNIQUE,
  player_public_id VARCHAR(64) NOT NULL UNIQUE,
  email_hash CHAR(64) NOT NULL UNIQUE,
  email_plain VARCHAR(190) NULL,
  password_hash VARCHAR(255) NOT NULL,
  player_name VARCHAR(64) NOT NULL,
  player_tag VARCHAR(16) NULL,
  display_name VARCHAR(96) NOT NULL,
  activated TINYINT(1) NOT NULL DEFAULT 0,
  account_status ENUM('pending','active','limited','blocked','deleted') NOT NULL DEFAULT 'pending',
  online_status ENUM('offline','online') NOT NULL DEFAULT 'offline',
  pending_code_hash CHAR(64) NULL,
  pending_expires_ms BIGINT UNSIGNED NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  updated_ms BIGINT UNSIGNED NOT NULL,
  verified_ms BIGINT UNSIGNED NULL,
  last_login_ms BIGINT UNSIGNED NULL,
  last_seen_ms BIGINT UNSIGNED NULL,
  last_logout_ms BIGINT UNSIGNED NULL,
  last_ip_hash CHAR(64) NULL,
  last_user_agent_hash CHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  verified_at TIMESTAMP NULL DEFAULT NULL,
  last_login_at TIMESTAMP NULL DEFAULT NULL,
  last_seen_at TIMESTAMP NULL DEFAULT NULL,
  last_logout_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_accounts_identifier (player_name, display_name),
  INDEX idx_accounts_player (player_public_id),
  INDEX idx_accounts_status_online (account_status, online_status),
  INDEX idx_accounts_last_seen (last_seen_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS account_status_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_public_id VARCHAR(64) NULL,
  player_public_id VARCHAR(64) NULL,
  session_public_id VARCHAR(64) NULL,
  event_type ENUM('bind_start','bind_verify','login','logout','heartbeat','expire','status') NOT NULL,
  online_status ENUM('offline','online') NOT NULL DEFAULT 'offline',
  ip_hash CHAR(64) NULL,
  user_agent_hash CHAR(64) NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_account_status_account_created (account_public_id, created_at),
  INDEX idx_account_status_player_created (player_public_id, created_at),
  INDEX idx_account_status_session_created (session_public_id, created_at),
  INDEX idx_account_status_type_created (event_type, created_at)
) ENGINE=InnoDB;
