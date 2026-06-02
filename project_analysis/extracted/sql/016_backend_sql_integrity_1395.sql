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
