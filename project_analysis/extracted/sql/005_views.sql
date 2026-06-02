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
