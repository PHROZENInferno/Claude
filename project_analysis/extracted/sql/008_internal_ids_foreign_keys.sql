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
