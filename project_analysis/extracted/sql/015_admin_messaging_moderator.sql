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
