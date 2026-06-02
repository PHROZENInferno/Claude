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
