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
