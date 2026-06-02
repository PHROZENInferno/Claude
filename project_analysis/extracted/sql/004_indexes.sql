USE bcdropcontrol;
-- Zusatzindex-Datei für r00150.
-- Die kritischen Indexes sind bereits in 001_create_schema.sql enthalten, damit diese Datei
-- auf MySQL/MariaDB ohne CREATE INDEX IF NOT EXISTS kompatibel bleibt.
-- Falls du bestehende Tabellen manuell migrierst, prüfe mit SHOW INDEX FROM <table> und lege
-- fehlende Indexes gezielt nach:
-- highscores: (mode, score, created_at)
-- game_runs: (player_public_id, started_ms), (ip_hash, used, expires_ms)
-- game_events: (player_public_id, created_at), (event_type, event_key)
-- sessions: (player_public_id, last_seen_ms), (public_id, jti)
