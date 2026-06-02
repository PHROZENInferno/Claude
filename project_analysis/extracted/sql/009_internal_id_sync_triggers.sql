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
