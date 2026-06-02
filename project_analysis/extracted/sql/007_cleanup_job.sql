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
