CREATE DATABASE IF NOT EXISTS bcdropcontrol CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bcdropcontrol;

CREATE TABLE IF NOT EXISTS players (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  public_id VARCHAR(64) NOT NULL UNIQUE,
  player_name VARCHAR(64) NOT NULL,
  player_tag VARCHAR(16) NULL,
  is_guest TINYINT(1) NOT NULL DEFAULT 1,
  level INT UNSIGNED NOT NULL DEFAULT 1,
  xp BIGINT UNSIGNED NOT NULL DEFAULT 0,
  total_xp BIGINT UNSIGNED NOT NULL DEFAULT 0,
  seeds BIGINT UNSIGNED NOT NULL DEFAULT 0,
  terps BIGINT UNSIGNED NOT NULL DEFAULT 0,
  best_score INT UNSIGNED NOT NULL DEFAULT 0,
  total_runs INT UNSIGNED NOT NULL DEFAULT 0,
  total_play_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
  total_buds BIGINT UNSIGNED NOT NULL DEFAULT 0,
  total_kills BIGINT UNSIGNED NOT NULL DEFAULT 0,
  profile_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_players_name (player_name),
  INDEX idx_players_guest (is_guest),
  INDEX idx_players_best_score (best_score),
  INDEX idx_players_last_seen (last_seen_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  public_id VARCHAR(64) NOT NULL UNIQUE,
  player_public_id VARCHAR(64) NULL,
  jti VARCHAR(80) NOT NULL,
  ip_hash CHAR(64) NULL,
  user_agent_hash CHAR(64) NULL,
  client_version VARCHAR(40) NULL,
  build_version VARCHAR(40) NULL,
  device_type VARCHAR(32) NULL,
  screen_w SMALLINT UNSIGNED NULL,
  screen_h SMALLINT UNSIGNED NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  updated_ms BIGINT UNSIGNED NOT NULL,
  last_seen_ms BIGINT UNSIGNED NOT NULL,
  expires_ms BIGINT UNSIGNED NOT NULL,
  revoked TINYINT(1) NOT NULL DEFAULT 0,
  is_guest TINYINT(1) NOT NULL DEFAULT 1,
  account_id VARCHAR(64) NULL,
  logout_ms BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_player (player_public_id),
  INDEX idx_sessions_expires (expires_ms),
  INDEX idx_sessions_last_seen (last_seen_ms),
  INDEX idx_sessions_public_jti (public_id, jti)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_runs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_public_id VARCHAR(64) NOT NULL UNIQUE,
  nonce VARCHAR(96) NOT NULL,
  tick_salt VARCHAR(32) NOT NULL,
  server_proof CHAR(64) NOT NULL,
  session_public_id VARCHAR(64) NULL,
  player_public_id VARCHAR(64) NULL,
  mode VARCHAR(32) NOT NULL DEFAULT 'arcade',
  client_version VARCHAR(40) NULL,
  ip_hash CHAR(64) NULL,
  user_agent_hash CHAR(64) NULL,
  started_ms BIGINT UNSIGNED NOT NULL,
  expires_ms BIGINT UNSIGNED NOT NULL,
  submitted_ms BIGINT UNSIGNED NULL,
  last_ping_ms BIGINT UNSIGNED NULL,
  used TINYINT(1) NOT NULL DEFAULT 0,
  debug TINYINT(1) NOT NULL DEFAULT 0,
  score INT UNSIGNED NOT NULL DEFAULT 0,
  client_score INT UNSIGNED NOT NULL DEFAULT 0,
  level_reached INT UNSIGNED NOT NULL DEFAULT 0,
  buds_collected INT UNSIGNED NOT NULL DEFAULT 0,
  pests_killed INT UNSIGNED NOT NULL DEFAULT 0,
  combo_max INT UNSIGNED NOT NULL DEFAULT 0,
  client_duration_ms INT UNSIGNED NOT NULL DEFAULT 0,
  server_duration_ms INT UNSIGNED NOT NULL DEFAULT 0,
  valid_score TINYINT(1) NOT NULL DEFAULT 0,
  anticheat_status VARCHAR(32) NOT NULL DEFAULT 'pending',
  anticheat_flags JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_runs_player_started (player_public_id, started_ms),
  INDEX idx_runs_session (session_public_id),
  INDEX idx_runs_mode_score (mode, score),
  INDEX idx_runs_ip_open (ip_hash, used, expires_ms),
  INDEX idx_runs_used_valid (used, valid_score),
  INDEX idx_runs_expires (expires_ms)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS run_pings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_id BIGINT UNSIGNED NOT NULL,
  client_ticks INT UNSIGNED NOT NULL DEFAULT 0,
  client_duration_ms INT UNSIGNED NOT NULL DEFAULT 0,
  score INT UNSIGNED NOT NULL DEFAULT 0,
  level_reached INT UNSIGNED NOT NULL DEFAULT 0,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_run_pings_run FOREIGN KEY (run_id) REFERENCES game_runs(id) ON DELETE CASCADE,
  INDEX idx_run_pings_run_created (run_id, created_ms)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS highscores (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_id BIGINT UNSIGNED NULL,
  player_public_id VARCHAR(64) NULL,
  player_name VARCHAR(64) NOT NULL,
  player_tag VARCHAR(16) NULL,
  mode VARCHAR(32) NOT NULL DEFAULT 'arcade',
  score INT UNSIGNED NOT NULL,
  client_score INT UNSIGNED NOT NULL DEFAULT 0,
  level_reached INT UNSIGNED NOT NULL DEFAULT 0,
  duration_ms INT UNSIGNED NOT NULL DEFAULT 0,
  buds_collected INT UNSIGNED NOT NULL DEFAULT 0,
  pests_killed INT UNSIGNED NOT NULL DEFAULT 0,
  combo_max INT UNSIGNED NOT NULL DEFAULT 0,
  anticheat_status VARCHAR(32) NOT NULL DEFAULT 'valid',
  flags_json JSON NULL,
  client_version VARCHAR(40) NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_highscores_run FOREIGN KEY (run_id) REFERENCES game_runs(id) ON DELETE SET NULL,
  INDEX idx_highscores_mode_score_created (mode, score DESC, created_at ASC),
  INDEX idx_highscores_player (player_public_id),
  INDEX idx_highscores_created (created_at),
  INDEX idx_highscores_mode_created (mode, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS badges (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  badge_key VARCHAR(64) NOT NULL UNIQUE,
  badge_name VARCHAR(96) NOT NULL,
  description VARCHAR(255) NOT NULL,
  category VARCHAR(32) NOT NULL,
  rarity ENUM('Common','Uncommon','Rare','Epic','Legendary') NOT NULL DEFAULT 'Common',
  xp_reward INT UNSIGNED NOT NULL DEFAULT 0,
  seeds_reward INT UNSIGNED NOT NULL DEFAULT 0,
  terps_reward INT UNSIGNED NOT NULL DEFAULT 0,
  icon_path VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_badges_category (category),
  INDEX idx_badges_rarity (rarity),
  INDEX idx_badges_active (is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS player_badges (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  player_public_id VARCHAR(64) NOT NULL,
  badge_id BIGINT UNSIGNED NOT NULL,
  run_id BIGINT UNSIGNED NULL,
  unlocked_ms BIGINT UNSIGNED NOT NULL,
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_player_badges_badge FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE,
  CONSTRAINT fk_player_badges_run FOREIGN KEY (run_id) REFERENCES game_runs(id) ON DELETE SET NULL,
  UNIQUE KEY uq_player_badge (player_public_id, badge_id),
  INDEX idx_player_badges_player (player_public_id),
  INDEX idx_player_badges_unlocked (unlocked_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS active_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_key VARCHAR(64) NOT NULL UNIQUE,
  event_name VARCHAR(96) NOT NULL,
  event_type VARCHAR(32) NOT NULL,
  starts_ms BIGINT UNSIGNED NOT NULL,
  ends_ms BIGINT UNSIGNED NOT NULL,
  mode VARCHAR(32) NULL,
  payload_json JSON NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_active_events_window (is_active, starts_ms, ends_ms),
  INDEX idx_active_events_key (event_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_public_id VARCHAR(64) NULL,
  player_public_id VARCHAR(64) NULL,
  run_public_id VARCHAR(64) NULL,
  event_type VARCHAR(64) NOT NULL,
  event_key VARCHAR(96) NOT NULL,
  payload_json JSON NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_game_events_session (session_public_id),
  INDEX idx_game_events_player_created (player_public_id, created_at),
  INDEX idx_game_events_run (run_public_id),
  INDEX idx_game_events_type_key (event_type, event_key),
  INDEX idx_game_events_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS page_views (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_public_id VARCHAR(64) NULL,
  player_public_id VARCHAR(64) NULL,
  path VARCHAR(255) NOT NULL,
  referrer VARCHAR(255) NULL,
  ip_hash CHAR(64) NULL,
  user_agent_hash CHAR(64) NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_page_views_session (session_public_id),
  INDEX idx_page_views_player (player_public_id),
  INDEX idx_page_views_path_created (path, created_at),
  INDEX idx_page_views_created (created_at)
) ENGINE=InnoDB;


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

CREATE TABLE IF NOT EXISTS rate_limits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bucket_key CHAR(64) NOT NULL,
  endpoint VARCHAR(96) NOT NULL,
  hits INT UNSIGNED NOT NULL DEFAULT 1,
  window_start_ms BIGINT UNSIGNED NOT NULL,
  last_hit_ms BIGINT UNSIGNED NOT NULL,
  UNIQUE KEY uq_rate_bucket_endpoint (bucket_key, endpoint),
  INDEX idx_rate_window (window_start_ms),
  INDEX idx_rate_endpoint (endpoint)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS api_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_public_id VARCHAR(64) NULL,
  player_public_id VARCHAR(64) NULL,
  endpoint VARCHAR(128) NOT NULL,
  method VARCHAR(8) NOT NULL,
  status_code SMALLINT UNSIGNED NOT NULL,
  duration_ms INT UNSIGNED NOT NULL DEFAULT 0,
  ip_hash CHAR(64) NULL,
  user_agent_hash CHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_api_logs_endpoint_created (endpoint, created_at),
  INDEX idx_api_logs_status (status_code),
  INDEX idx_api_logs_created (created_at)
) ENGINE=InnoDB;
