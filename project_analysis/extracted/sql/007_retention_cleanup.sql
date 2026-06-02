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
