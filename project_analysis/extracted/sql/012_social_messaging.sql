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
