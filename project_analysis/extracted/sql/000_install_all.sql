-- BudCatcher BudStorm - canonical SQL install order
-- Snapshot alternative for fresh installs: CURRENT_SCHEMA.sql
-- Usage from sql/ directory:
--   mysql -u USER -p < 000_install_all.sql
--
-- The SOURCE command is understood by the mysql CLI. Run individual files in the
-- listed order if your DB tool does not support SOURCE.

SOURCE 001_create_schema.sql;
SOURCE 002_seed_badges.sql;
SOURCE 003_seed_events.sql;
SOURCE 004_indexes.sql;
SOURCE 006_bot_protection_and_cleanup.sql;
SOURCE 006_hotpath_indexes.sql;
SOURCE 007_cleanup_job.sql;
SOURCE 007_retention_cleanup.sql;
SOURCE 008_accounts.sql;
SOURCE 008_internal_ids_foreign_keys.sql;
SOURCE 009_internal_id_sync_triggers.sql;
SOURCE 011_security_runtime_hardening.sql;
SOURCE 012_social_messaging.sql;
SOURCE 013_admin_panel.sql;
SOURCE 014_admin_game_editor_seed.sql;
SOURCE 015_admin_messaging_moderator.sql;
SOURCE 016_backend_sql_integrity_1395.sql;
SOURCE 005_views.sql;
-- 010_explain_analyze_monitoring.sql is a diagnostic playbook, not a required install step.
