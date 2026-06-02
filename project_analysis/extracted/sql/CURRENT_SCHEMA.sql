-- BudCatcher BudStorm Drop Control - CURRENT_SCHEMA.sql
-- Snapshot: 1.9.8 / BCBSDC2-1.9.8
-- Generated: 2026-05-29
-- Purpose: one-file fresh-install snapshot. Existing databases should prefer numbered migrations.

SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS;
SET FOREIGN_KEY_CHECKS=0;

-- -----------------------------------------------------------------------------
-- BEGIN 001_create_schema.sql
-- -----------------------------------------------------------------------------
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
-- -----------------------------------------------------------------------------
-- END 001_create_schema.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 002_seed_badges.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

INSERT INTO badges
(badge_key, badge_name, description, category, rarity, xp_reward, seeds_reward, terps_reward, icon_path, is_active)
VALUES
('BADGE_XP_001', 'First Drop', 'Erste XP erhalten', 'XP', 'Common', 50, 5, 0, '../assets/img/badges/badge_001.png', 1),
('BADGE_XP_002', 'XP Seed', '100 XP gesammelt', 'XP', 'Common', 50, 5, 0, '../assets/img/badges/badge_002.png', 1),
('BADGE_XP_003', 'Reflex Sprout', '250 XP gesammelt', 'XP', 'Common', 50, 5, 0, '../assets/img/badges/badge_003.png', 1),
('BADGE_XP_004', 'Bud Collector', '500 XP gesammelt', 'XP', 'Common', 50, 5, 0, '../assets/img/badges/badge_004.png', 1),
('BADGE_XP_005', 'Green Starter', '1.000 XP gesammelt', 'XP', 'Common', 50, 5, 0, '../assets/img/badges/badge_005.png', 1),
('BADGE_XP_006', 'Grow Grinder', '2.500 XP gesammelt', 'XP', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_006.png', 1),
('BADGE_XP_007', 'Harvest Runner', '5.000 XP gesammelt', 'XP', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_007.png', 1),
('BADGE_XP_008', 'Drop Machine', '10.000 XP gesammelt', 'XP', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_008.png', 1),
('BADGE_XP_009', 'Storm Climber', '25.000 XP gesammelt', 'XP', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_009.png', 1),
('BADGE_XP_010', 'XP Inferno', '50.000 XP gesammelt', 'XP', 'Rare', 200, 20, 1, '../assets/img/badges/badge_010.png', 1),
('BADGE_XP_011', 'Signal Farmer', '75.000 XP gesammelt', 'XP', 'Rare', 200, 20, 1, '../assets/img/badges/badge_011.png', 1),
('BADGE_XP_012', 'ThreadCore Operator', '100.000 XP gesammelt', 'XP', 'Rare', 200, 20, 1, '../assets/img/badges/badge_012.png', 1),
('BADGE_XP_013', 'Blaze Veteran', '150.000 XP gesammelt', 'XP', 'Epic', 350, 35, 2, '../assets/img/badges/badge_013.png', 1),
('BADGE_XP_014', 'XP Overdrive', '250.000 XP gesammelt', 'XP', 'Epic', 350, 35, 2, '../assets/img/badges/badge_014.png', 1),
('BADGE_XP_015', 'Inferno Legend', '500.000 XP gesammelt', 'XP', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_015.png', 1),
('BADGE_LEVEL_016', 'Level Ignited', 'Level 2 erreicht', 'Level', 'Common', 50, 5, 0, '../assets/img/badges/badge_016.png', 1),
('BADGE_LEVEL_017', 'Pod Pilot', 'Level 5 erreicht', 'Level', 'Common', 50, 5, 0, '../assets/img/badges/badge_017.png', 1),
('BADGE_LEVEL_018', 'Storm Trainee', 'Level 10 erreicht', 'Level', 'Common', 50, 5, 0, '../assets/img/badges/badge_018.png', 1),
('BADGE_LEVEL_019', 'Grow-Tech Adept', 'Level 15 erreicht', 'Level', 'Common', 50, 5, 0, '../assets/img/badges/badge_019.png', 1),
('BADGE_LEVEL_020', 'Reflex Operator', 'Level 20 erreicht', 'Level', 'Common', 50, 5, 0, '../assets/img/badges/badge_020.png', 1),
('BADGE_LEVEL_021', 'BudStorm Veteran', 'Level 25 erreicht', 'Level', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_021.png', 1),
('BADGE_LEVEL_022', 'Inferno Runner', 'Level 30 erreicht', 'Level', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_022.png', 1),
('BADGE_LEVEL_023', 'Drop Control Elite', 'Level 40 erreicht', 'Level', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_023.png', 1),
('BADGE_LEVEL_024', 'ThreadCore Legend', 'Level 50 erreicht', 'Level', 'Rare', 200, 20, 1, '../assets/img/badges/badge_024.png', 1),
('BADGE_LEVEL_025', 'Blaze Ascended', 'Level 60 erreicht', 'Level', 'Rare', 200, 20, 1, '../assets/img/badges/badge_025.png', 1),
('BADGE_LEVEL_026', 'Storm Master', 'Level 70 erreicht', 'Level', 'Rare', 200, 20, 1, '../assets/img/badges/badge_026.png', 1),
('BADGE_LEVEL_027', 'Signal Commander', 'Level 80 erreicht', 'Level', 'Epic', 350, 35, 2, '../assets/img/badges/badge_027.png', 1),
('BADGE_LEVEL_028', 'Arcade Cultivator', 'Level 90 erreicht', 'Level', 'Epic', 350, 35, 2, '../assets/img/badges/badge_028.png', 1),
('BADGE_LEVEL_029', 'Inferno Maxed', 'Level 100 erreicht', 'Level', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_029.png', 1),
('BADGE_LEVEL_030', 'Prestige Ready', 'Max-Level + Prestige verfügbar', 'Level', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_030.png', 1),
('BADGE_CATCH_031', 'Clean Catch', '25 Buds ohne Fehler gefangen', 'Catch', 'Common', 50, 5, 0, '../assets/img/badges/badge_031.png', 1),
('BADGE_CATCH_032', 'Perfect Hands', '50 Buds ohne Fehler gefangen', 'Catch', 'Common', 50, 5, 0, '../assets/img/badges/badge_032.png', 1),
('BADGE_CATCH_033', 'No Waste Run', 'Kein Bud verloren in einer Runde', 'Catch', 'Common', 50, 5, 0, '../assets/img/badges/badge_033.png', 1),
('BADGE_CATCH_034', 'Sharp Reflex', '10 schnelle Catches hintereinander', 'Catch', 'Common', 50, 5, 0, '../assets/img/badges/badge_034.png', 1),
('BADGE_CATCH_035', 'Last Second Save', 'Bud kurz vor Bildschirmende gefangen', 'Catch', 'Common', 50, 5, 0, '../assets/img/badges/badge_035.png', 1),
('BADGE_CATCH_036', 'Needle Catch', 'Sehr kleinen Drop gefangen', 'Catch', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_036.png', 1),
('BADGE_CATCH_037', 'Edge Control', '10 Edge-Catches geschafft', 'Catch', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_037.png', 1),
('BADGE_CATCH_038', 'Panic Catcher', '5 kritische Saves in einer Runde', 'Catch', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_038.png', 1),
('BADGE_CATCH_039', 'Drop Reader', '100 Buds insgesamt gefangen', 'Catch', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_039.png', 1),
('BADGE_CATCH_040', 'Harvest Magnet', '500 Buds insgesamt gefangen', 'Catch', 'Rare', 200, 20, 1, '../assets/img/badges/badge_040.png', 1),
('BADGE_CATCH_041', 'Catch Engine', '1.000 Buds insgesamt gefangen', 'Catch', 'Rare', 200, 20, 1, '../assets/img/badges/badge_041.png', 1),
('BADGE_CATCH_042', 'Storm Hands', '2.500 Buds insgesamt gefangen', 'Catch', 'Rare', 200, 20, 1, '../assets/img/badges/badge_042.png', 1),
('BADGE_CATCH_043', 'Zero Miss', '100 Buds in Folge ohne Verlust', 'Catch', 'Epic', 350, 35, 2, '../assets/img/badges/badge_043.png', 1),
('BADGE_CATCH_044', 'Drop Sensei', '250 Buds in Folge ohne Verlust', 'Catch', 'Epic', 350, 35, 2, '../assets/img/badges/badge_044.png', 1),
('BADGE_CATCH_045', 'Perfect Harvest', 'Perfekte Runde abgeschlossen', 'Catch', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_045.png', 1),
('BADGE_COMBO_046', 'Combo Starter', '5er Combo erreicht', 'Combo', 'Common', 50, 5, 0, '../assets/img/badges/badge_046.png', 1),
('BADGE_COMBO_047', 'Combo Grower', '10er Combo erreicht', 'Combo', 'Common', 50, 5, 0, '../assets/img/badges/badge_047.png', 1),
('BADGE_COMBO_048', 'Combo Storm', '25er Combo erreicht', 'Combo', 'Common', 50, 5, 0, '../assets/img/badges/badge_048.png', 1),
('BADGE_COMBO_049', 'Combo Inferno', '50er Combo erreicht', 'Combo', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_049.png', 1),
('BADGE_COMBO_050', 'Combo Overdrive', '75er Combo erreicht', 'Combo', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_050.png', 1),
('BADGE_COMBO_051', 'Combo Reactor', '100er Combo erreicht', 'Combo', 'Rare', 200, 20, 1, '../assets/img/badges/badge_051.png', 1),
('BADGE_COMBO_052', 'Chain Reaction', '3 Combos über 25 in einer Runde', 'Combo', 'Rare', 200, 20, 1, '../assets/img/badges/badge_052.png', 1),
('BADGE_COMBO_053', 'Combo Lock', 'Combo 60 Sekunden gehalten', 'Combo', 'Epic', 350, 35, 2, '../assets/img/badges/badge_053.png', 1),
('BADGE_COMBO_054', 'No Break Flow', 'Runde ohne Combo-Bruch beendet', 'Combo', 'Epic', 350, 35, 2, '../assets/img/badges/badge_054.png', 1),
('BADGE_COMBO_055', 'Reflex Symphony', '5 perfekte Combo-Fenster getroffen', 'Combo', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_055.png', 1),
('BADGE_PEST_056', 'Pest Control', '10 Schädlinge zerstört', 'Pest', 'Common', 50, 5, 0, '../assets/img/badges/badge_056.png', 1),
('BADGE_PEST_057', 'Bug Hunter', '50 Schädlinge zerstört', 'Pest', 'Common', 50, 5, 0, '../assets/img/badges/badge_057.png', 1),
('BADGE_PEST_058', 'Swarm Breaker', '100 Schädlinge zerstört', 'Pest', 'Common', 50, 5, 0, '../assets/img/badges/badge_058.png', 1),
('BADGE_PEST_059', 'Clean Canopy', 'Alle Pests in einer Wave zerstört', 'Pest', 'Common', 50, 5, 0, '../assets/img/badges/badge_059.png', 1),
('BADGE_PEST_060', 'Pest Exterminator', '500 Schädlinge insgesamt zerstört', 'Pest', 'Common', 50, 5, 0, '../assets/img/badges/badge_060.png', 1),
('BADGE_PEST_061', 'Thrips Terminator', '25 Thripse zerstört', 'Pest', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_061.png', 1),
('BADGE_PEST_062', 'Mite Crusher', '25 Spinnmilben zerstört', 'Pest', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_062.png', 1),
('BADGE_PEST_063', 'Gnat Blaster', '25 Trauermücken zerstört', 'Pest', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_063.png', 1),
('BADGE_PEST_064', 'Whitefly Wiper', '25 Weiße Fliegen zerstört', 'Pest', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_064.png', 1),
('BADGE_PEST_065', 'Larva Lockdown', '25 Raupen zerstört', 'Pest', 'Rare', 200, 20, 1, '../assets/img/badges/badge_065.png', 1),
('BADGE_PEST_066', 'Shieldbreaker', '25 Schildläuse zerstört', 'Pest', 'Rare', 200, 20, 1, '../assets/img/badges/badge_066.png', 1),
('BADGE_PEST_067', 'Swarm Cleaner', '10 Pests in 10 Sekunden zerstört', 'Pest', 'Rare', 200, 20, 1, '../assets/img/badges/badge_067.png', 1),
('BADGE_PEST_068', 'No Bite Zone', 'Runde ohne Pest-Schaden beendet', 'Pest', 'Epic', 350, 35, 2, '../assets/img/badges/badge_068.png', 1),
('BADGE_PEST_069', 'Infestation Breaker', 'Pest-Rush überlebt', 'Pest', 'Epic', 350, 35, 2, '../assets/img/badges/badge_069.png', 1),
('BADGE_PEST_070', 'Biohazard Clear', 'Spezial-Pest-Wave perfekt beendet', 'Pest', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_070.png', 1),
('BADGE_WEAPON_071', 'First Upgrade', 'Erste Waffenstufe erhalten', 'Weapon', 'Common', 50, 5, 0, '../assets/img/badges/badge_071.png', 1),
('BADGE_WEAPON_072', 'Gun Runner', 'Gun Bullets gemeistert', 'Weapon', 'Common', 50, 5, 0, '../assets/img/badges/badge_072.png', 1),
('BADGE_WEAPON_073', 'Machinegun Mood', 'Machinegun freigeschaltet', 'Weapon', 'Common', 50, 5, 0, '../assets/img/badges/badge_073.png', 1),
('BADGE_WEAPON_074', 'Laser Licensed', 'Laser Beam freigeschaltet', 'Weapon', 'Common', 50, 5, 0, '../assets/img/badges/badge_074.png', 1),
('BADGE_WEAPON_075', 'Rocket Grower', 'Rockets freigeschaltet', 'Weapon', 'Common', 50, 5, 0, '../assets/img/badges/badge_075.png', 1),
('BADGE_WEAPON_076', 'Cluster Bloom', 'Cluster Bombs freigeschaltet', 'Weapon', 'Common', 50, 5, 0, '../assets/img/badges/badge_076.png', 1),
('BADGE_WEAPON_077', 'Fireblaster', 'Fireblaster freigeschaltet', 'Weapon', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_077.png', 1),
('BADGE_WEAPON_078', 'Plasma Bloom', 'Plasmathrower freigeschaltet', 'Weapon', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_078.png', 1),
('BADGE_WEAPON_079', 'Cruise Control', 'Cruise Missiles freigeschaltet', 'Weapon', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_079.png', 1),
('BADGE_WEAPON_080', 'Implosion Core', 'Implosion Gun freigeschaltet', 'Weapon', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_080.png', 1),
('BADGE_WEAPON_081', 'Atomizer Combo', 'Atomizer Combo freigeschaltet', 'Weapon', 'Rare', 200, 20, 1, '../assets/img/badges/badge_081.png', 1),
('BADGE_WEAPON_082', 'Singularity Seed', 'Singularity Gun freigeschaltet', 'Weapon', 'Rare', 200, 20, 1, '../assets/img/badges/badge_082.png', 1),
('BADGE_WEAPON_083', 'Tezla Charged', 'Tezla Gun freigeschaltet', 'Weapon', 'Rare', 200, 20, 1, '../assets/img/badges/badge_083.png', 1),
('BADGE_WEAPON_084', 'Graviton Grip', 'Graviton Cannon freigeschaltet', 'Weapon', 'Rare', 200, 20, 1, '../assets/img/badges/badge_084.png', 1),
('BADGE_WEAPON_085', 'Nanite Bloom', 'Nanite Swarm freigeschaltet', 'Weapon', 'Epic', 350, 35, 2, '../assets/img/badges/badge_085.png', 1),
('BADGE_WEAPON_086', 'Reality Eraser', 'Waffenlevel 15 erreicht', 'Weapon', 'Epic', 350, 35, 2, '../assets/img/badges/badge_086.png', 1),
('BADGE_WEAPON_087', 'Full Arsenal', 'Alle Waffen einmal genutzt', 'Weapon', 'Epic', 350, 35, 2, '../assets/img/badges/badge_087.png', 1),
('BADGE_WEAPON_088', 'Weapon Specialist', 'Eine Waffe 100 Kills genutzt', 'Weapon', 'Epic', 350, 35, 2, '../assets/img/badges/badge_088.png', 1),
('BADGE_WEAPON_089', 'Weapon Mastery', 'Drei Waffen-Masteries erreicht', 'Weapon', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_089.png', 1),
('BADGE_WEAPON_090', 'Inferno Arsenal', 'Alle Waffen-Masteries erreicht', 'Weapon', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_090.png', 1),
('BADGE_DRONE_091', 'Drone Online', 'Erste Drone freigeschaltet', 'Drone', 'Common', 50, 5, 0, '../assets/img/badges/badge_091.png', 1),
('BADGE_DRONE_092', 'Attack Drone', 'Erste Attack-Drone aktiv', 'Drone', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_092.png', 1),
('BADGE_DRONE_093', 'Shield Drone', 'Erste Shield-Drone aktiv', 'Drone', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_093.png', 1),
('BADGE_DRONE_094', 'Drone Pair', 'Zwei Drones gleichzeitig aktiv', 'Drone', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_094.png', 1),
('BADGE_DRONE_095', 'Drone Grid', 'Vier Drones gleichzeitig aktiv', 'Drone', 'Uncommon', 100, 10, 0, '../assets/img/badges/badge_095.png', 1),
('BADGE_DRONE_096', 'Drone Commander', '7 Drone-LEDs aktiv', 'Drone', 'Rare', 200, 20, 1, '../assets/img/badges/badge_096.png', 1),
('BADGE_DRONE_097', 'Shield Wall', '10 Treffer durch Shield-Drones geblockt', 'Drone', 'Rare', 200, 20, 1, '../assets/img/badges/badge_097.png', 1),
('BADGE_DRONE_098', 'Drone Strike', '25 Pest-Kills durch Drones', 'Drone', 'Epic', 350, 35, 2, '../assets/img/badges/badge_098.png', 1),
('BADGE_DRONE_099', 'Autonomous Defense', '100 Drone-Kills insgesamt', 'Drone', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_099.png', 1),
('BADGE_DRONE_100', 'Full Signal Swarm', 'Max-Drones + Max-Waffe gleichzeitig aktiv', 'Drone', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_100.png', 1),
('BADGE_DROP_101', 'Green Bud Runner', '250 Drops gesammelt', 'Drop', 'Rare', 200, 20, 1, '../assets/img/badges/badge_101.png', 1),
('BADGE_DROP_102', 'Prime Bud Scout', '750 Drops gesammelt', 'Drop', 'Rare', 200, 20, 1, '../assets/img/badges/badge_102.png', 1),
('BADGE_DROP_103', 'Golden Bud Bunker', '1.500 Drops gesammelt', 'Drop', 'Epic', 350, 35, 2, '../assets/img/badges/badge_103.png', 1),
('BADGE_DROP_104', 'Crystal Bud Drifter', '3.000 Drops gesammelt', 'Drop', 'Epic', 350, 35, 2, '../assets/img/badges/badge_104.png', 1),
('BADGE_ECON_105', 'Seed Cache Banker', '100 Seeds gehalten', 'Economy', 'Rare', 200, 20, 1, '../assets/img/badges/badge_105.png', 1),
('BADGE_ECON_106', 'Terp Shard Keeper', '25 Terps gehalten', 'Economy', 'Epic', 350, 35, 2, '../assets/img/badges/badge_106.png', 1),
('BADGE_DRONE_107', 'Magnet Drone Pilot', 'Sechs Drones gleichzeitig aktiv', 'Drone', 'Epic', 350, 35, 2, '../assets/img/badges/badge_107.png', 1),
('BADGE_DRONE_108', 'Anti-Pest Drone Pilot', 'Sieben Drones gleichzeitig aktiv', 'Drone', 'Legendary', 600, 60, 5, '../assets/img/badges/badge_108.png', 1)
ON DUPLICATE KEY UPDATE
  badge_name = VALUES(badge_name),
  description = VALUES(description),
  category = VALUES(category),
  rarity = VALUES(rarity),
  xp_reward = VALUES(xp_reward),
  seeds_reward = VALUES(seeds_reward),
  terps_reward = VALUES(terps_reward),
  icon_path = VALUES(icon_path),
  is_active = VALUES(is_active);
-- -----------------------------------------------------------------------------
-- END 002_seed_badges.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 003_seed_events.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;
INSERT IGNORE INTO active_events (event_key,event_name,event_type,starts_ms,ends_ms,mode,payload_json,is_active) VALUES
('inferno_weekend_001','Inferno Weekend','highscore_event',1777593600000,1777852799000,'arcade',JSON_OBJECT('scoreMultiplier',1.25,'shopCta','budcatcher','rewardBadge','BADGE_EVENT_001'),1);
-- -----------------------------------------------------------------------------
-- END 003_seed_events.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 004_indexes.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;
-- Zusatzindex-Datei für r00150.
-- Die kritischen Indexes sind bereits in 001_create_schema.sql enthalten, damit diese Datei
-- auf MySQL/MariaDB ohne CREATE INDEX IF NOT EXISTS kompatibel bleibt.
-- Falls du bestehende Tabellen manuell migrierst, prüfe mit SHOW INDEX FROM <table> und lege
-- fehlende Indexes gezielt nach:
-- highscores: (mode, score, created_at)
-- game_runs: (player_public_id, started_ms), (ip_hash, used, expires_ms)
-- game_events: (player_public_id, created_at), (event_type, event_key)
-- sessions: (player_public_id, last_seen_ms), (public_id, jti)
-- -----------------------------------------------------------------------------
-- END 004_indexes.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 006_bot_protection_and_cleanup.sql
-- -----------------------------------------------------------------------------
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
-- -----------------------------------------------------------------------------
-- END 006_bot_protection_and_cleanup.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 006_hotpath_indexes.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

-- Hotpath index migration for leaderboard and session runtime queries.
-- Safe to run repeatedly on MySQL/MariaDB installations that do not support
-- CREATE INDEX IF NOT EXISTS. Each index is created only when it is missing.
--
-- Targets confirmed from server/api.php and server/sql_runtime.php:
-- - GET /api/highscores/top -> bc_sql_highscore_top(mode, limit)
-- - POST /api/sessions/verify -> lookup by public_id, then validate jti/revoked/expires_ms
-- - POST /api/sessions/refresh -> update active session by public_id + revoked
-- - Account/session dashboards and cleanup paths using player_public_id/last_seen/expires.

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_add_hotpath_index $$
CREATE PROCEDURE bc_add_hotpath_index(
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
    SET @bc_hotpath_sql = p_index_sql;
    PREPARE bc_hotpath_stmt FROM @bc_hotpath_sql;
    EXECUTE bc_hotpath_stmt;
    DEALLOCATE PREPARE bc_hotpath_stmt;
  END IF;
END $$

DELIMITER ;

-- Leaderboard top list:
-- WHERE mode = ? [AND anticheat_status = 'valid']
-- ORDER BY score DESC, created_at ASC
-- LIMIT ?
CALL bc_add_hotpath_index(
  'highscores',
  'idx_highscores_mode_status_score_created',
  'CREATE INDEX idx_highscores_mode_status_score_created ON highscores (mode, anticheat_status, score DESC, created_at ASC)'
);

-- Player-specific leaderboard/profile history:
-- WHERE player_public_id = ?
-- ORDER BY created_at DESC
CALL bc_add_hotpath_index(
  'highscores',
  'idx_highscores_player_created',
  'CREATE INDEX idx_highscores_player_created ON highscores (player_public_id, created_at DESC)'
);

-- Session verify/refresh hotpath:
-- SELECT ... FROM sessions WHERE public_id = ? LIMIT 1
-- UPDATE sessions ... WHERE public_id = ? AND revoked = 0
-- The UNIQUE(public_id) index already exists, but this composite index lets MySQL satisfy
-- active-session predicates without a post-filter when queries include revoked/expires_ms.
CALL bc_add_hotpath_index(
  'sessions',
  'idx_sessions_public_active',
  'CREATE INDEX idx_sessions_public_active ON sessions (public_id, revoked, expires_ms)'
);

-- Session lookup by token rotation id, useful for audits and optional stricter validation paths:
-- WHERE jti = ? AND revoked = 0 AND expires_ms >= ?
CALL bc_add_hotpath_index(
  'sessions',
  'idx_sessions_jti_active',
  'CREATE INDEX idx_sessions_jti_active ON sessions (jti, revoked, expires_ms)'
);

-- Player session dashboard / recent activity:
-- WHERE player_public_id = ?
-- ORDER BY last_seen_ms DESC
CALL bc_add_hotpath_index(
  'sessions',
  'idx_sessions_player_last_seen',
  'CREATE INDEX idx_sessions_player_last_seen ON sessions (player_public_id, last_seen_ms DESC)'
);

-- Expired-session cleanup:
-- WHERE revoked = 0 AND expires_ms < ?
CALL bc_add_hotpath_index(
  'sessions',
  'idx_sessions_revoked_expires',
  'CREATE INDEX idx_sessions_revoked_expires ON sessions (revoked, expires_ms)'
);

DROP PROCEDURE IF EXISTS bc_add_hotpath_index;
-- -----------------------------------------------------------------------------
-- END 006_hotpath_indexes.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 007_cleanup_job.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

-- Manuell oder per Cron aufrufen. Keine XP/Highscore-relevanten Daten werden gelöscht.
DELETE FROM api_logs
WHERE created_at < DATE_SUB(NOW(), INTERVAL 14 DAY);

DELETE FROM run_pings
WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY);

DELETE FROM game_events
WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)
  AND event_type NOT IN ('badge','badge_unlocked','event_joined','shop_clicked','score','highscore');

UPDATE players
SET account_status = 'deleted', deleted_at = NOW()
WHERE is_guest = 1
  AND is_persistent = 0
  AND xp = 0
  AND total_xp = 0
  AND total_runs = 0
  AND best_score = 0
  AND account_status <> 'deleted'
  AND created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR);

DELETE FROM player_create_attempts
WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY);
-- -----------------------------------------------------------------------------
-- END 007_cleanup_job.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 007_retention_cleanup.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

-- Retention / cleanup migration for high-volume runtime tables.
--
-- Goals:
-- - Keep hot operational tables small enough for fast index scans and backups.
-- - Avoid large blocking deletes by deleting in small batches.
-- - Work on shared hosting where MySQL EVENT privilege may not be available.
-- - Preserve local retention policy changes when this file is re-run.
--
-- Default retention windows:
-- - run_pings:   30 days   high-frequency telemetry, rarely useful long-term
-- - api_logs:    90 days   operational debugging / abuse investigation
-- - page_views: 180 days   lightweight traffic analytics
-- - game_events:365 days   gameplay/product analytics
--
-- Manual execution:
--   CALL bc_cleanup_retention(1000);
--   CALL bc_cleanup_retention_until_done(1000, 20);
--
-- Optional scheduler, only if the DB user has EVENT privilege and event_scheduler is enabled:
--   SET GLOBAL event_scheduler = ON;
--   CREATE EVENT bc_retention_cleanup_daily
--     ON SCHEDULE EVERY 1 DAY STARTS CURRENT_TIMESTAMP + INTERVAL 1 HOUR
--     DO CALL bc_cleanup_retention_until_done(1000, 20);

CREATE TABLE IF NOT EXISTS retention_policies (
  table_name VARCHAR(64) NOT NULL PRIMARY KEY,
  retention_days INT UNSIGNED NOT NULL,
  batch_size INT UNSIGNED NOT NULL DEFAULT 1000,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Seed defaults only. Re-running this migration must not overwrite tuned retention windows.
INSERT INTO retention_policies (table_name, retention_days, batch_size, enabled)
VALUES
  ('run_pings', 30, 1000, 1),
  ('api_logs', 90, 1000, 1),
  ('page_views', 180, 1000, 1),
  ('game_events', 365, 1000, 1)
ON DUPLICATE KEY UPDATE
  table_name = VALUES(table_name);

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_add_retention_index $$
CREATE PROCEDURE bc_add_retention_index(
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
    SET @bc_retention_index_sql = p_index_sql;
    PREPARE bc_retention_index_stmt FROM @bc_retention_index_sql;
    EXECUTE bc_retention_index_stmt;
    DEALLOCATE PREPARE bc_retention_index_stmt;
  END IF;
END $$

DELIMITER ;

-- Cleanup indexes. Existing schemas already contain most *_created indexes; this keeps
-- older/manual installations safe and adds the missing run_pings(created_at, id) path.
CALL bc_add_retention_index(
  'run_pings',
  'idx_run_pings_created_at_id',
  'CREATE INDEX idx_run_pings_created_at_id ON run_pings (created_at, id)'
);

CALL bc_add_retention_index(
  'api_logs',
  'idx_api_logs_created',
  'CREATE INDEX idx_api_logs_created ON api_logs (created_at)'
);

CALL bc_add_retention_index(
  'page_views',
  'idx_page_views_created',
  'CREATE INDEX idx_page_views_created ON page_views (created_at)'
);

CALL bc_add_retention_index(
  'game_events',
  'idx_game_events_created',
  'CREATE INDEX idx_game_events_created ON game_events (created_at)'
);

DROP PROCEDURE IF EXISTS bc_add_retention_index;

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_cleanup_retention_once $$
CREATE PROCEDURE bc_cleanup_retention_once(
  IN p_default_batch_size INT UNSIGNED,
  OUT p_deleted_rows INT UNSIGNED
)
BEGIN
  DECLARE v_default_batch INT UNSIGNED DEFAULT 1000;
  DECLARE v_batch INT UNSIGNED DEFAULT 1000;
  DECLARE v_days INT UNSIGNED DEFAULT 0;
  DECLARE v_deleted INT UNSIGNED DEFAULT 0;

  SET p_deleted_rows = 0;
  SET v_default_batch = IFNULL(NULLIF(p_default_batch_size, 0), 1000);

  -- run_pings
  SET v_days = IFNULL((
    SELECT retention_days
    FROM retention_policies
    WHERE table_name = 'run_pings' AND enabled = 1
    LIMIT 1
  ), 0);
  SET v_batch = IFNULL((
    SELECT NULLIF(batch_size, 0)
    FROM retention_policies
    WHERE table_name = 'run_pings' AND enabled = 1
    LIMIT 1
  ), v_default_batch);
  IF v_days > 0 THEN
    DELETE FROM run_pings
    WHERE created_at < DATE_SUB(NOW(), INTERVAL v_days DAY)
    ORDER BY created_at, id
    LIMIT v_batch;
    SET v_deleted = ROW_COUNT();
    SET p_deleted_rows = p_deleted_rows + v_deleted;
  END IF;

  -- api_logs
  SET v_days = IFNULL((
    SELECT retention_days
    FROM retention_policies
    WHERE table_name = 'api_logs' AND enabled = 1
    LIMIT 1
  ), 0);
  SET v_batch = IFNULL((
    SELECT NULLIF(batch_size, 0)
    FROM retention_policies
    WHERE table_name = 'api_logs' AND enabled = 1
    LIMIT 1
  ), v_default_batch);
  IF v_days > 0 THEN
    DELETE FROM api_logs
    WHERE created_at < DATE_SUB(NOW(), INTERVAL v_days DAY)
    ORDER BY created_at, id
    LIMIT v_batch;
    SET v_deleted = ROW_COUNT();
    SET p_deleted_rows = p_deleted_rows + v_deleted;
  END IF;

  -- page_views
  SET v_days = IFNULL((
    SELECT retention_days
    FROM retention_policies
    WHERE table_name = 'page_views' AND enabled = 1
    LIMIT 1
  ), 0);
  SET v_batch = IFNULL((
    SELECT NULLIF(batch_size, 0)
    FROM retention_policies
    WHERE table_name = 'page_views' AND enabled = 1
    LIMIT 1
  ), v_default_batch);
  IF v_days > 0 THEN
    DELETE FROM page_views
    WHERE created_at < DATE_SUB(NOW(), INTERVAL v_days DAY)
    ORDER BY created_at, id
    LIMIT v_batch;
    SET v_deleted = ROW_COUNT();
    SET p_deleted_rows = p_deleted_rows + v_deleted;
  END IF;

  -- game_events
  SET v_days = IFNULL((
    SELECT retention_days
    FROM retention_policies
    WHERE table_name = 'game_events' AND enabled = 1
    LIMIT 1
  ), 0);
  SET v_batch = IFNULL((
    SELECT NULLIF(batch_size, 0)
    FROM retention_policies
    WHERE table_name = 'game_events' AND enabled = 1
    LIMIT 1
  ), v_default_batch);
  IF v_days > 0 THEN
    DELETE FROM game_events
    WHERE created_at < DATE_SUB(NOW(), INTERVAL v_days DAY)
    ORDER BY created_at, id
    LIMIT v_batch;
    SET v_deleted = ROW_COUNT();
    SET p_deleted_rows = p_deleted_rows + v_deleted;
  END IF;
END $$

DROP PROCEDURE IF EXISTS bc_cleanup_retention $$
CREATE PROCEDURE bc_cleanup_retention(IN p_default_batch_size INT UNSIGNED)
BEGIN
  DECLARE v_deleted_rows INT UNSIGNED DEFAULT 0;
  CALL bc_cleanup_retention_once(p_default_batch_size, v_deleted_rows);
  SELECT v_deleted_rows AS deleted_rows;
END $$

DROP PROCEDURE IF EXISTS bc_cleanup_retention_until_done $$
CREATE PROCEDURE bc_cleanup_retention_until_done(IN p_batch_size INT UNSIGNED, IN p_max_loops INT UNSIGNED)
BEGIN
  DECLARE v_loop INT UNSIGNED DEFAULT 0;
  DECLARE v_deleted INT UNSIGNED DEFAULT 1;
  DECLARE v_total_deleted INT UNSIGNED DEFAULT 0;

  SET p_batch_size = IFNULL(NULLIF(p_batch_size, 0), 1000);
  SET p_max_loops = IFNULL(NULLIF(p_max_loops, 0), 20);

  WHILE v_loop < p_max_loops AND v_deleted > 0 DO
    CALL bc_cleanup_retention_once(p_batch_size, v_deleted);
    SET v_total_deleted = v_total_deleted + v_deleted;
    SET v_loop = v_loop + 1;
  END WHILE;

  SELECT v_total_deleted AS deleted_rows, v_loop AS loops_run;
END $$

DELIMITER ;

-- Helpful verification queries:
-- SELECT * FROM retention_policies ORDER BY table_name;
-- CALL bc_cleanup_retention(1000);
-- CALL bc_cleanup_retention_until_done(1000, 20);
--
-- Tune retention without editing procedures:
-- UPDATE retention_policies SET retention_days = 14 WHERE table_name = 'run_pings';
-- UPDATE retention_policies SET enabled = 0 WHERE table_name = 'page_views';
--
-- Optional event scheduler install, intentionally commented out because many shared hosts
-- deny EVENT privilege or GLOBAL event_scheduler changes:
--
-- SET GLOBAL event_scheduler = ON;
-- DROP EVENT IF EXISTS bc_retention_cleanup_daily;
-- CREATE EVENT bc_retention_cleanup_daily
--   ON SCHEDULE EVERY 1 DAY STARTS CURRENT_TIMESTAMP + INTERVAL 1 HOUR
--   DO CALL bc_cleanup_retention_until_done(1000, 20);
-- -----------------------------------------------------------------------------
-- END 007_retention_cleanup.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 008_accounts.sql
-- -----------------------------------------------------------------------------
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
-- -----------------------------------------------------------------------------
-- END 008_accounts.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 008_internal_ids_foreign_keys.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

-- Internal numeric relationship migration.
--
-- Purpose:
-- - Keep public_id columns for API contracts and external references.
-- - Add internal BIGINT ids for cheaper joins, stronger integrity, and cleaner indexes.
-- - Backfill ids from existing public_id columns.
-- - Add conservative nullable foreign keys with ON DELETE SET NULL for runtime/log tables.
--
-- Existing numeric relations kept:
-- - run_pings.run_id already references game_runs(id)
-- - highscores.run_id already references game_runs(id)
-- - player_badges.run_id already references game_runs(id)
--
-- Safe behavior:
-- - Additive only; no public_id columns are removed.
-- - Nullable FKs avoid breaking historical rows whose public_id target is missing.
-- - Re-runnable through information_schema checks.

DELIMITER $$

DROP PROCEDURE IF EXISTS bc_add_column_if_missing $$
CREATE PROCEDURE bc_add_column_if_missing(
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
    SET @bc_sql = p_column_sql;
    PREPARE bc_stmt FROM @bc_sql;
    EXECUTE bc_stmt;
    DEALLOCATE PREPARE bc_stmt;
  END IF;
END $$

DROP PROCEDURE IF EXISTS bc_add_index_if_missing $$
CREATE PROCEDURE bc_add_index_if_missing(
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
    SET @bc_sql = p_index_sql;
    PREPARE bc_stmt FROM @bc_sql;
    EXECUTE bc_stmt;
    DEALLOCATE PREPARE bc_stmt;
  END IF;
END $$

DROP PROCEDURE IF EXISTS bc_add_fk_if_missing $$
CREATE PROCEDURE bc_add_fk_if_missing(
  IN p_table_name VARCHAR(64),
  IN p_constraint_name VARCHAR(64),
  IN p_fk_sql TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = p_table_name
      AND constraint_name = p_constraint_name
      AND constraint_type = 'FOREIGN KEY'
  ) THEN
    SET @bc_sql = p_fk_sql;
    PREPARE bc_stmt FROM @bc_sql;
    EXECUTE bc_stmt;
    DEALLOCATE PREPARE bc_stmt;
  END IF;
END $$

DELIMITER ;

-- -----------------------------------------------------------------------------
-- 1) Add internal id columns
-- -----------------------------------------------------------------------------

CALL bc_add_column_if_missing('sessions', 'player_id',
  'ALTER TABLE sessions ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');

CALL bc_add_column_if_missing('game_runs', 'player_id',
  'ALTER TABLE game_runs ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');
CALL bc_add_column_if_missing('game_runs', 'session_id',
  'ALTER TABLE game_runs ADD COLUMN session_id BIGINT UNSIGNED NULL AFTER session_public_id');

CALL bc_add_column_if_missing('highscores', 'player_id',
  'ALTER TABLE highscores ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');

CALL bc_add_column_if_missing('player_badges', 'player_id',
  'ALTER TABLE player_badges ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');

CALL bc_add_column_if_missing('game_events', 'player_id',
  'ALTER TABLE game_events ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');
CALL bc_add_column_if_missing('game_events', 'session_id',
  'ALTER TABLE game_events ADD COLUMN session_id BIGINT UNSIGNED NULL AFTER session_public_id');
CALL bc_add_column_if_missing('game_events', 'run_id',
  'ALTER TABLE game_events ADD COLUMN run_id BIGINT UNSIGNED NULL AFTER run_public_id');

CALL bc_add_column_if_missing('page_views', 'player_id',
  'ALTER TABLE page_views ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');
CALL bc_add_column_if_missing('page_views', 'session_id',
  'ALTER TABLE page_views ADD COLUMN session_id BIGINT UNSIGNED NULL AFTER session_public_id');

CALL bc_add_column_if_missing('accounts', 'player_id',
  'ALTER TABLE accounts ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');

CALL bc_add_column_if_missing('account_status_events', 'player_id',
  'ALTER TABLE account_status_events ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');
CALL bc_add_column_if_missing('account_status_events', 'session_id',
  'ALTER TABLE account_status_events ADD COLUMN session_id BIGINT UNSIGNED NULL AFTER session_public_id');

CALL bc_add_column_if_missing('api_logs', 'player_id',
  'ALTER TABLE api_logs ADD COLUMN player_id BIGINT UNSIGNED NULL AFTER player_public_id');
CALL bc_add_column_if_missing('api_logs', 'session_id',
  'ALTER TABLE api_logs ADD COLUMN session_id BIGINT UNSIGNED NULL AFTER session_public_id');

-- -----------------------------------------------------------------------------
-- 2) Backfill ids from public ids
-- -----------------------------------------------------------------------------

UPDATE sessions s
JOIN players p ON p.public_id = s.player_public_id
SET s.player_id = p.id
WHERE s.player_id IS NULL AND s.player_public_id IS NOT NULL;

UPDATE game_runs gr
LEFT JOIN players p ON p.public_id = gr.player_public_id
LEFT JOIN sessions s ON s.public_id = gr.session_public_id
SET gr.player_id = COALESCE(gr.player_id, p.id),
    gr.session_id = COALESCE(gr.session_id, s.id)
WHERE (gr.player_id IS NULL AND gr.player_public_id IS NOT NULL)
   OR (gr.session_id IS NULL AND gr.session_public_id IS NOT NULL);

UPDATE highscores h
JOIN players p ON p.public_id = h.player_public_id
SET h.player_id = p.id
WHERE h.player_id IS NULL AND h.player_public_id IS NOT NULL;

UPDATE player_badges pb
JOIN players p ON p.public_id = pb.player_public_id
SET pb.player_id = p.id
WHERE pb.player_id IS NULL AND pb.player_public_id IS NOT NULL;

UPDATE game_events ge
LEFT JOIN players p ON p.public_id = ge.player_public_id
LEFT JOIN sessions s ON s.public_id = ge.session_public_id
LEFT JOIN game_runs gr ON gr.run_public_id = ge.run_public_id
SET ge.player_id = COALESCE(ge.player_id, p.id),
    ge.session_id = COALESCE(ge.session_id, s.id),
    ge.run_id = COALESCE(ge.run_id, gr.id)
WHERE (ge.player_id IS NULL AND ge.player_public_id IS NOT NULL)
   OR (ge.session_id IS NULL AND ge.session_public_id IS NOT NULL)
   OR (ge.run_id IS NULL AND ge.run_public_id IS NOT NULL);

UPDATE page_views pv
LEFT JOIN players p ON p.public_id = pv.player_public_id
LEFT JOIN sessions s ON s.public_id = pv.session_public_id
SET pv.player_id = COALESCE(pv.player_id, p.id),
    pv.session_id = COALESCE(pv.session_id, s.id)
WHERE (pv.player_id IS NULL AND pv.player_public_id IS NOT NULL)
   OR (pv.session_id IS NULL AND pv.session_public_id IS NOT NULL);

UPDATE accounts a
JOIN players p ON p.public_id = a.player_public_id
SET a.player_id = p.id
WHERE a.player_id IS NULL AND a.player_public_id IS NOT NULL;

UPDATE account_status_events ase
LEFT JOIN players p ON p.public_id = ase.player_public_id
LEFT JOIN sessions s ON s.public_id = ase.session_public_id
SET ase.player_id = COALESCE(ase.player_id, p.id),
    ase.session_id = COALESCE(ase.session_id, s.id)
WHERE (ase.player_id IS NULL AND ase.player_public_id IS NOT NULL)
   OR (ase.session_id IS NULL AND ase.session_public_id IS NOT NULL);

UPDATE api_logs al
LEFT JOIN players p ON p.public_id = al.player_public_id
LEFT JOIN sessions s ON s.public_id = al.session_public_id
SET al.player_id = COALESCE(al.player_id, p.id),
    al.session_id = COALESCE(al.session_id, s.id)
WHERE (al.player_id IS NULL AND al.player_public_id IS NOT NULL)
   OR (al.session_id IS NULL AND al.session_public_id IS NOT NULL);

-- -----------------------------------------------------------------------------
-- 3) Add indexes for internal joins
-- -----------------------------------------------------------------------------

CALL bc_add_index_if_missing('sessions', 'idx_sessions_player_id',
  'CREATE INDEX idx_sessions_player_id ON sessions (player_id)');
CALL bc_add_index_if_missing('sessions', 'idx_sessions_player_id_last_seen',
  'CREATE INDEX idx_sessions_player_id_last_seen ON sessions (player_id, last_seen_ms DESC)');

CALL bc_add_index_if_missing('game_runs', 'idx_runs_player_id_started',
  'CREATE INDEX idx_runs_player_id_started ON game_runs (player_id, started_ms)');
CALL bc_add_index_if_missing('game_runs', 'idx_runs_session_id',
  'CREATE INDEX idx_runs_session_id ON game_runs (session_id)');

CALL bc_add_index_if_missing('highscores', 'idx_highscores_player_id',
  'CREATE INDEX idx_highscores_player_id ON highscores (player_id)');
CALL bc_add_index_if_missing('highscores', 'idx_highscores_player_id_created',
  'CREATE INDEX idx_highscores_player_id_created ON highscores (player_id, created_at DESC)');

CALL bc_add_index_if_missing('player_badges', 'idx_player_badges_player_id',
  'CREATE INDEX idx_player_badges_player_id ON player_badges (player_id)');
CALL bc_add_index_if_missing('player_badges', 'uq_player_id_badge',
  'CREATE UNIQUE INDEX uq_player_id_badge ON player_badges (player_id, badge_id)');

CALL bc_add_index_if_missing('game_events', 'idx_game_events_player_id_created',
  'CREATE INDEX idx_game_events_player_id_created ON game_events (player_id, created_at)');
CALL bc_add_index_if_missing('game_events', 'idx_game_events_session_id',
  'CREATE INDEX idx_game_events_session_id ON game_events (session_id)');
CALL bc_add_index_if_missing('game_events', 'idx_game_events_run_id',
  'CREATE INDEX idx_game_events_run_id ON game_events (run_id)');

CALL bc_add_index_if_missing('page_views', 'idx_page_views_player_id',
  'CREATE INDEX idx_page_views_player_id ON page_views (player_id)');
CALL bc_add_index_if_missing('page_views', 'idx_page_views_session_id',
  'CREATE INDEX idx_page_views_session_id ON page_views (session_id)');

CALL bc_add_index_if_missing('accounts', 'uq_accounts_player_id',
  'CREATE UNIQUE INDEX uq_accounts_player_id ON accounts (player_id)');

CALL bc_add_index_if_missing('account_status_events', 'idx_account_status_player_id_created',
  'CREATE INDEX idx_account_status_player_id_created ON account_status_events (player_id, created_at)');
CALL bc_add_index_if_missing('account_status_events', 'idx_account_status_session_id_created',
  'CREATE INDEX idx_account_status_session_id_created ON account_status_events (session_id, created_at)');

CALL bc_add_index_if_missing('api_logs', 'idx_api_logs_player_id',
  'CREATE INDEX idx_api_logs_player_id ON api_logs (player_id)');
CALL bc_add_index_if_missing('api_logs', 'idx_api_logs_session_id',
  'CREATE INDEX idx_api_logs_session_id ON api_logs (session_id)');

-- -----------------------------------------------------------------------------
-- 4) Add conservative foreign keys
-- -----------------------------------------------------------------------------

CALL bc_add_fk_if_missing('sessions', 'fk_sessions_player_id',
  'ALTER TABLE sessions ADD CONSTRAINT fk_sessions_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('game_runs', 'fk_runs_player_id',
  'ALTER TABLE game_runs ADD CONSTRAINT fk_runs_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');
CALL bc_add_fk_if_missing('game_runs', 'fk_runs_session_id',
  'ALTER TABLE game_runs ADD CONSTRAINT fk_runs_session_id FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('highscores', 'fk_highscores_player_id',
  'ALTER TABLE highscores ADD CONSTRAINT fk_highscores_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('player_badges', 'fk_player_badges_player_id',
  'ALTER TABLE player_badges ADD CONSTRAINT fk_player_badges_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('game_events', 'fk_game_events_player_id',
  'ALTER TABLE game_events ADD CONSTRAINT fk_game_events_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');
CALL bc_add_fk_if_missing('game_events', 'fk_game_events_session_id',
  'ALTER TABLE game_events ADD CONSTRAINT fk_game_events_session_id FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL');
CALL bc_add_fk_if_missing('game_events', 'fk_game_events_run_id',
  'ALTER TABLE game_events ADD CONSTRAINT fk_game_events_run_id FOREIGN KEY (run_id) REFERENCES game_runs(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('page_views', 'fk_page_views_player_id',
  'ALTER TABLE page_views ADD CONSTRAINT fk_page_views_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');
CALL bc_add_fk_if_missing('page_views', 'fk_page_views_session_id',
  'ALTER TABLE page_views ADD CONSTRAINT fk_page_views_session_id FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('accounts', 'fk_accounts_player_id',
  'ALTER TABLE accounts ADD CONSTRAINT fk_accounts_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('account_status_events', 'fk_account_status_player_id',
  'ALTER TABLE account_status_events ADD CONSTRAINT fk_account_status_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');
CALL bc_add_fk_if_missing('account_status_events', 'fk_account_status_session_id',
  'ALTER TABLE account_status_events ADD CONSTRAINT fk_account_status_session_id FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL');

CALL bc_add_fk_if_missing('api_logs', 'fk_api_logs_player_id',
  'ALTER TABLE api_logs ADD CONSTRAINT fk_api_logs_player_id FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL');
CALL bc_add_fk_if_missing('api_logs', 'fk_api_logs_session_id',
  'ALTER TABLE api_logs ADD CONSTRAINT fk_api_logs_session_id FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL');

-- -----------------------------------------------------------------------------
-- 5) Verification helpers
-- -----------------------------------------------------------------------------

-- Rows that still could not be linked because the referenced public_id is missing:
-- SELECT 'sessions.player_public_id' AS source, COUNT(*) AS unresolved FROM sessions WHERE player_public_id IS NOT NULL AND player_id IS NULL
-- UNION ALL SELECT 'game_runs.player_public_id', COUNT(*) FROM game_runs WHERE player_public_id IS NOT NULL AND player_id IS NULL
-- UNION ALL SELECT 'game_runs.session_public_id', COUNT(*) FROM game_runs WHERE session_public_id IS NOT NULL AND session_id IS NULL
-- UNION ALL SELECT 'highscores.player_public_id', COUNT(*) FROM highscores WHERE player_public_id IS NOT NULL AND player_id IS NULL
-- UNION ALL SELECT 'game_events.player_public_id', COUNT(*) FROM game_events WHERE player_public_id IS NOT NULL AND player_id IS NULL
-- UNION ALL SELECT 'game_events.session_public_id', COUNT(*) FROM game_events WHERE session_public_id IS NOT NULL AND session_id IS NULL
-- UNION ALL SELECT 'game_events.run_public_id', COUNT(*) FROM game_events WHERE run_public_id IS NOT NULL AND run_id IS NULL;

DROP PROCEDURE IF EXISTS bc_add_column_if_missing;
DROP PROCEDURE IF EXISTS bc_add_index_if_missing;
DROP PROCEDURE IF EXISTS bc_add_fk_if_missing;
-- -----------------------------------------------------------------------------
-- END 008_internal_ids_foreign_keys.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 009_internal_id_sync_triggers.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

-- Internal id sync triggers.
--
-- 008_internal_ids_foreign_keys.sql adds nullable numeric relationship columns,
-- backfills historical rows, and adds conservative foreign keys.
-- This migration keeps future inserts/updates in sync even while application code
-- still writes the existing public_id columns for API compatibility.
--
-- These triggers are intentionally small lookup triggers. They only resolve public_id
-- values to internal BIGINT ids and never mutate the public ids themselves.

DELIMITER $$

DROP TRIGGER IF EXISTS trg_sessions_internal_ids_bi $$
CREATE TRIGGER trg_sessions_internal_ids_bi
BEFORE INSERT ON sessions
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_sessions_internal_ids_bu $$
CREATE TRIGGER trg_sessions_internal_ids_bu
BEFORE UPDATE ON sessions
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_game_runs_internal_ids_bi $$
CREATE TRIGGER trg_game_runs_internal_ids_bi
BEFORE INSERT ON game_runs
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_game_runs_internal_ids_bu $$
CREATE TRIGGER trg_game_runs_internal_ids_bu
BEFORE UPDATE ON game_runs
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL OR NOT (NEW.session_public_id <=> OLD.session_public_id) THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_highscores_internal_ids_bi $$
CREATE TRIGGER trg_highscores_internal_ids_bi
BEFORE INSERT ON highscores
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_highscores_internal_ids_bu $$
CREATE TRIGGER trg_highscores_internal_ids_bu
BEFORE UPDATE ON highscores
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_player_badges_internal_ids_bi $$
CREATE TRIGGER trg_player_badges_internal_ids_bi
BEFORE INSERT ON player_badges
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_player_badges_internal_ids_bu $$
CREATE TRIGGER trg_player_badges_internal_ids_bu
BEFORE UPDATE ON player_badges
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_game_events_internal_ids_bi $$
CREATE TRIGGER trg_game_events_internal_ids_bi
BEFORE INSERT ON game_events
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;

  IF NEW.run_public_id IS NULL OR NEW.run_public_id = '' THEN
    SET NEW.run_id = NULL;
  ELSEIF NEW.run_id IS NULL THEN
    SET NEW.run_id = (
      SELECT gr.id FROM game_runs gr WHERE gr.run_public_id = NEW.run_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_game_events_internal_ids_bu $$
CREATE TRIGGER trg_game_events_internal_ids_bu
BEFORE UPDATE ON game_events
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL OR NOT (NEW.session_public_id <=> OLD.session_public_id) THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;

  IF NEW.run_public_id IS NULL OR NEW.run_public_id = '' THEN
    SET NEW.run_id = NULL;
  ELSEIF NEW.run_id IS NULL OR NOT (NEW.run_public_id <=> OLD.run_public_id) THEN
    SET NEW.run_id = (
      SELECT gr.id FROM game_runs gr WHERE gr.run_public_id = NEW.run_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_page_views_internal_ids_bi $$
CREATE TRIGGER trg_page_views_internal_ids_bi
BEFORE INSERT ON page_views
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_page_views_internal_ids_bu $$
CREATE TRIGGER trg_page_views_internal_ids_bu
BEFORE UPDATE ON page_views
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL OR NOT (NEW.session_public_id <=> OLD.session_public_id) THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_accounts_internal_ids_bi $$
CREATE TRIGGER trg_accounts_internal_ids_bi
BEFORE INSERT ON accounts
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_accounts_internal_ids_bu $$
CREATE TRIGGER trg_accounts_internal_ids_bu
BEFORE UPDATE ON accounts
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_account_status_internal_ids_bi $$
CREATE TRIGGER trg_account_status_internal_ids_bi
BEFORE INSERT ON account_status_events
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_account_status_internal_ids_bu $$
CREATE TRIGGER trg_account_status_internal_ids_bu
BEFORE UPDATE ON account_status_events
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL OR NOT (NEW.session_public_id <=> OLD.session_public_id) THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_api_logs_internal_ids_bi $$
CREATE TRIGGER trg_api_logs_internal_ids_bi
BEFORE INSERT ON api_logs
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_api_logs_internal_ids_bu $$
CREATE TRIGGER trg_api_logs_internal_ids_bu
BEFORE UPDATE ON api_logs
FOR EACH ROW
BEGIN
  IF NEW.player_public_id IS NULL OR NEW.player_public_id = '' THEN
    SET NEW.player_id = NULL;
  ELSEIF NEW.player_id IS NULL OR NOT (NEW.player_public_id <=> OLD.player_public_id) THEN
    SET NEW.player_id = (
      SELECT p.id FROM players p WHERE p.public_id = NEW.player_public_id LIMIT 1
    );
  END IF;

  IF NEW.session_public_id IS NULL OR NEW.session_public_id = '' THEN
    SET NEW.session_id = NULL;
  ELSEIF NEW.session_id IS NULL OR NOT (NEW.session_public_id <=> OLD.session_public_id) THEN
    SET NEW.session_id = (
      SELECT s.id FROM sessions s WHERE s.public_id = NEW.session_public_id LIMIT 1
    );
  END IF;
END $$

DELIMITER ;

-- Verification:
-- SHOW TRIGGERS WHERE `Table` IN ('sessions','game_runs','highscores','player_badges','game_events','page_views','accounts','account_status_events','api_logs');
-- -----------------------------------------------------------------------------
-- END 009_internal_id_sync_triggers.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 011_security_runtime_hardening.sql
-- -----------------------------------------------------------------------------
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
-- -----------------------------------------------------------------------------
-- END 011_security_runtime_hardening.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 012_social_messaging.sql
-- -----------------------------------------------------------------------------
-- BudCatcher BudStorm Drop Control 1.3.23 social messaging
CREATE TABLE IF NOT EXISTS player_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sender_public_id VARCHAR(64) NOT NULL,
  receiver_public_id VARCHAR(64) NOT NULL,
  body_bbcode TEXT NOT NULL,
  read_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
  read_at TIMESTAMP NULL DEFAULT NULL,
  deleted_by_sender TINYINT(1) NOT NULL DEFAULT 0,
  deleted_by_receiver TINYINT(1) NOT NULL DEFAULT 0,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_messages_inbox (receiver_public_id, read_ms, created_ms),
  INDEX idx_messages_outbox (sender_public_id, created_ms),
  INDEX idx_messages_thread (sender_public_id, receiver_public_id, created_ms)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS player_friends (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  player_a_public_id VARCHAR(64) NOT NULL,
  player_b_public_id VARCHAR(64) NOT NULL,
  requested_by_public_id VARCHAR(64) NOT NULL,
  status ENUM('pending','accepted','declined','blocked') NOT NULL DEFAULT 'pending',
  created_ms BIGINT UNSIGNED NOT NULL,
  updated_ms BIGINT UNSIGNED NOT NULL,
  responded_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_friend_pair (player_a_public_id, player_b_public_id),
  INDEX idx_friends_a (player_a_public_id, status),
  INDEX idx_friends_b (player_b_public_id, status),
  INDEX idx_friends_requested (requested_by_public_id, status)
) ENGINE=InnoDB;
-- -----------------------------------------------------------------------------
-- END 012_social_messaging.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 013_admin_panel.sql
-- -----------------------------------------------------------------------------
-- BudCatcher BudStorm - Admin Panel, Item Builder, Config Builder, 30d Backups
-- Run after 012_social_messaging.sql when updating an existing installation.

CREATE TABLE IF NOT EXISTS admin_config (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  config_key VARCHAR(96) NOT NULL UNIQUE,
  config_json JSON NOT NULL,
  updated_ms BIGINT UNSIGNED NOT NULL,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_config_updated (updated_ms)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_key VARCHAR(96) NOT NULL UNIQUE,
  item_name VARCHAR(120) NOT NULL,
  item_type VARCHAR(48) NOT NULL DEFAULT 'cosmetic',
  rarity VARCHAR(32) NOT NULL DEFAULT 'Common',
  price_seeds INT UNSIGNED NOT NULL DEFAULT 0,
  price_terps INT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  item_json JSON NULL,
  updated_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_admin_items_type_active (item_type, is_active),
  INDEX idx_admin_items_rarity (rarity)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_backups (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  backup_public_id VARCHAR(64) NOT NULL UNIQUE,
  backup_kind VARCHAR(48) NOT NULL DEFAULT 'manual',
  label VARCHAR(160) NULL,
  payload_json JSON NOT NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_backups_kind_created (backup_kind, created_at),
  INDEX idx_admin_backups_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  action_key VARCHAR(80) NOT NULL,
  target_key VARCHAR(160) NULL,
  ip_hash CHAR(64) NULL,
  user_agent_hash CHAR(64) NULL,
  payload_json JSON NULL,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_audit_action_created (action_key, created_at),
  INDEX idx_admin_audit_created (created_at)
) ENGINE=InnoDB;

DELETE FROM admin_backups WHERE created_at < (NOW() - INTERVAL 30 DAY);
-- -----------------------------------------------------------------------------
-- END 013_admin_panel.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 014_admin_game_editor_seed.sql
-- -----------------------------------------------------------------------------
-- BudCatcher BudStorm Drop Control 1.9.4 admin game editor seed
USE bcdropcontrol;

INSERT INTO admin_config (config_key, config_json, updated_ms) VALUES
('featureFlags', '{"mainMenu":true,"arcade":true,"classic":true,"timeAttack":true,"survival":true,"budStorm":true,"dailyChallenge":true,"dailySpin":true,"dailyQuests":true,"dailyDropControl":true,"dailyBudSorter":true,"dailyTerpMatch":true,"dailyPestTrapper":true,"profile":true,"leaderboard":true,"shop":true,"settings":true,"campaign":false,"socialMessaging":true,"friends":true,"adminEditor":true,"debugMenu":false}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000),
('dailyUi', '{"disableBudSorterButton":false,"disableTerpMatchButton":false,"disablePestTrapperButton":false,"disableDailyDropControlButton":false}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000),
('spawnBalance', '{"enabled":true,"baseIntervalMs":760,"minIntervalMs":185,"levelIntervalDropMs":26,"waveSizeBase":1,"waveSizeMax":8,"burstChance":0.12,"restEverySeconds":42,"restDurationMs":2600,"maxActiveDrops":36,"maxActiveEnemies":18,"mobileSpawnScale":0.82,"desktopSpawnScale":1.0,"arcadeRhythmBeats":8,"arcadeEventMinGapMs":14000,"arcadeEventMaxGapMs":28000}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000),
('arcadeEvents', '{"windShift":{"enabled":true,"weight":18,"durationMs":11000,"intensity":0.72},"blackout":{"enabled":true,"weight":11,"durationMs":7200,"intensity":0.82},"heavyRain":{"enabled":true,"weight":16,"durationMs":9500,"intensity":1.35},"goldenRush":{"enabled":true,"weight":10,"durationMs":8200,"intensity":1.1},"budTornado":{"enabled":true,"weight":9,"durationMs":10500,"intensity":0.95}}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000),
('levelProgression', '{"maxLevel":100,"xpBase":100,"xpGrowth":1.145,"scoreLevelBonus":0.035,"dropSpeedGrowth":0.018,"enemyHpGrowth":0.045,"enemyScoreGrowth":0.03,"unlockEveryLevels":5,"campaignStartLevel":1,"campaignMaxLevel":100,"campaignChapterSize":20}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000),
('dropBalance', '{"bud":{"key":"bud","label":"Green Bud","spriteKey":"itemBud","icon":"🌿","size":56,"vy":135,"value":10,"xp":1,"weight":54,"dangerous":false,"color":"#39FF14","note":"Standard-Score-Drop"},"goldenBud":{"key":"goldenBud","label":"Golden Bud","spriteKey":"itemGoldenBud","icon":"🟡","size":64,"vy":118,"value":75,"xp":6,"weight":3.2,"dangerous":false,"color":"#FFD700","note":"Bonus-Drop"},"moldBud":{"key":"moldBud","label":"Mold Bud","spriteKey":"itemMoldBud","icon":"🦠","size":64,"vy":145,"value":-25,"xp":0,"weight":8,"dangerous":true,"color":"#85E9FF","note":"Negativer Drop"},"shield":{"key":"shield","label":"Shield Cell","spriteKey":"itemShield","icon":"🛡","size":60,"vy":115,"value":0,"xp":0,"weight":5,"dangerous":false,"color":"#7AA0FF","note":"Schutzschild"}}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000),
('enemyBalance', '{"spiderMite":{"key":"spiderMite","label":"Spinnenmilbe","spriteKey":"enemySpider","icon":"🕷","minLevel":1,"hpMul":0.72,"sizeMul":0.36,"scoreMul":1,"baseWeight":32,"groupMin":3,"groupMax":7,"speedY":36,"speedX":10,"behavior":"silkDescend","color":"#ff6a6a"},"thrips":{"key":"thrips","label":"Thripse","spriteKey":"enemyThrips","icon":"〰","minLevel":2,"hpMul":0.62,"sizeMul":0.34,"scoreMul":0.95,"baseWeight":22,"groupMin":3,"groupMax":6,"speedY":122,"speedX":26,"behavior":"flutterFall","color":"#9ad0ff"},"caterpillar":{"key":"caterpillar","label":"Raupe","spriteKey":"enemyWorm","icon":"🐛","minLevel":5,"hpMul":1.25,"sizeMul":1.05,"scoreMul":1.28,"baseWeight":8,"groupMin":1,"groupMax":1,"speedY":235,"speedX":8,"behavior":"heavyFall","color":"#ff884d"}}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000),
('sprites', '{"animations":{"itemBud":{"assetPath":"assets/img/items/item-bud.png","action":"idle","frames":1,"fps":8,"frameW":64,"frameH":64,"scale":1,"loop":true},"enemySpider":{"assetPath":"assets/img/enemy/enemy-spider.png","action":"crawl","frames":4,"fps":10,"frameW":64,"frameH":64,"scale":1,"loop":true}},"assetOverrides":{}}', UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000)
ON DUPLICATE KEY UPDATE config_json = IF(JSON_LENGTH(admin_config.config_json) = 0, VALUES(config_json), admin_config.config_json), updated_ms = admin_config.updated_ms;
-- -----------------------------------------------------------------------------
-- END 014_admin_game_editor_seed.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 015_admin_messaging_moderator.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

-- BudCatcher BudStorm Drop Control 1.3.28 admin/mod/support ingame messages
CREATE TABLE IF NOT EXISTS admin_system_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  message_type ENUM('admin','mod','support','system') NOT NULL DEFAULT 'admin',
  target_type ENUM('all','active','player') NOT NULL DEFAULT 'all',
  target_player_id VARCHAR(64) NOT NULL DEFAULT '',
  priority ENUM('normal','high','critical') NOT NULL DEFAULT 'normal',
  title VARCHAR(160) NOT NULL,
  body_bbcode TEXT NOT NULL,
  created_by VARCHAR(64) NOT NULL DEFAULT 'admin',
  delivered_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_ms BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_messages_created (created_ms),
  INDEX idx_admin_messages_target (target_type, target_player_id),
  INDEX idx_admin_messages_type (message_type, priority)
) ENGINE=InnoDB;
-- -----------------------------------------------------------------------------
-- END 015_admin_messaging_moderator.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 016_backend_sql_integrity_1395.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

-- 1.3.98 backend/SQL integrity upgrade
-- Safe to run repeatedly on existing installations.
-- Canonicalizes 1.3.93 Bud Hunter buckets to 1.3.98+ Bud Bunker buckets and
-- records an explicit schema migration marker for install-check/schema-doctor.

CREATE TABLE IF NOT EXISTS schema_migrations (
  migration_key VARCHAR(96) NOT NULL PRIMARY KEY,
  app_version VARCHAR(32) NOT NULL,
  description VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

UPDATE highscores SET mode = 'bud_bunker_desktop' WHERE mode = 'bud_hunter_desktop';
UPDATE highscores SET mode = 'bud_bunker_mobile' WHERE mode = 'bud_hunter_mobile';
UPDATE game_runs SET mode = 'bud_bunker_desktop' WHERE mode = 'bud_hunter_desktop';
UPDATE game_runs SET mode = 'bud_bunker_mobile' WHERE mode = 'bud_hunter_mobile';
UPDATE active_events SET mode = 'bud_bunker_desktop' WHERE mode = 'bud_hunter_desktop';
UPDATE active_events SET mode = 'bud_bunker_mobile' WHERE mode = 'bud_hunter_mobile';

CREATE OR REPLACE VIEW v_top_highscores_arcade_buckets AS
SELECT
  mode,
  player_name,
  player_tag,
  score,
  level_reached,
  duration_ms,
  buds_collected,
  pests_killed,
  combo_max,
  anticheat_status,
  client_version,
  created_ms,
  created_at
FROM highscores
WHERE mode IN ('classic_desktop','classic_mobile','bud_bunker_desktop','bud_bunker_mobile','bug_hunter_desktop','bug_hunter_mobile')
ORDER BY mode ASC, score DESC, created_at ASC;

CREATE OR REPLACE VIEW v_backend_route_mode_health AS
SELECT
  mode,
  COUNT(*) AS score_rows,
  MAX(score) AS best_score,
  MAX(created_at) AS last_score_at
FROM highscores
GROUP BY mode
ORDER BY mode ASC;

INSERT INTO schema_migrations (migration_key, app_version, description)
VALUES ('016_backend_sql_integrity_1395', '1.3.98', 'Backend/SQL integrity: canonical score buckets, arcade bucket views, schema marker')
ON DUPLICATE KEY UPDATE
  app_version = VALUES(app_version),
  description = VALUES(description),
  applied_at = CURRENT_TIMESTAMP;
-- -----------------------------------------------------------------------------
-- END 016_backend_sql_integrity_1395.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- BEGIN 005_views.sql
-- -----------------------------------------------------------------------------
USE bcdropcontrol;

CREATE OR REPLACE VIEW v_game_overview AS
SELECT
  (SELECT COUNT(*) FROM players WHERE account_status <> 'deleted') AS total_players,
  (SELECT COUNT(*) FROM players WHERE is_guest = 1 AND account_status <> 'deleted') AS guest_players,
  (SELECT COUNT(*) FROM players WHERE is_persistent = 1 AND account_status <> 'deleted') AS persistent_players,
  (SELECT COUNT(*) FROM players WHERE account_status = 'deleted') AS deleted_players,
  (SELECT COUNT(*) FROM sessions) AS total_sessions,
  (SELECT COUNT(*) FROM game_runs) AS total_runs,
  (SELECT COUNT(*) FROM game_runs WHERE abandoned = 1) AS abandoned_runs,
  (SELECT COUNT(*) FROM highscores) AS total_highscores,
  (SELECT COUNT(*) FROM page_views) AS total_page_views,
  (SELECT COUNT(*) FROM player_badges) AS total_unlocked_badges,
  (SELECT COUNT(*) FROM player_create_attempts WHERE result IN ('limited','blocked')) AS blocked_player_create_attempts;

CREATE OR REPLACE VIEW v_daily_runs AS
SELECT
  DATE(created_at) AS day,
  mode,
  COUNT(*) AS runs,
  SUM(server_duration_ms) AS total_play_ms,
  AVG(server_duration_ms) AS avg_play_ms,
  MAX(score) AS best_score,
  SUM(CASE WHEN abandoned = 1 THEN 1 ELSE 0 END) AS abandoned_runs
FROM game_runs
GROUP BY DATE(created_at), mode
ORDER BY day DESC, mode ASC;

CREATE OR REPLACE VIEW v_top_highscores_arcade AS
SELECT
  player_name,
  player_tag,
  mode,
  score,
  level_reached,
  duration_ms,
  created_at
FROM highscores
WHERE mode IN ('arcade','classic_desktop','classic_mobile','bud_bunker_desktop','bud_bunker_mobile','bug_hunter_desktop','bug_hunter_mobile')
ORDER BY score DESC, created_at ASC
LIMIT 100;

CREATE OR REPLACE VIEW v_top_highscores_arcade_buckets AS
SELECT
  mode,
  player_name,
  player_tag,
  score,
  level_reached,
  duration_ms,
  buds_collected,
  pests_killed,
  combo_max,
  anticheat_status,
  client_version,
  created_ms,
  created_at
FROM highscores
WHERE mode IN ('classic_desktop','classic_mobile','bud_bunker_desktop','bud_bunker_mobile','bug_hunter_desktop','bug_hunter_mobile')
ORDER BY mode ASC, score DESC, created_at ASC;
-- -----------------------------------------------------------------------------
-- END 005_views.sql
-- -----------------------------------------------------------------------------

SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
