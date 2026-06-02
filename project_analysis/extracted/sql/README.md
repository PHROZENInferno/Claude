# SQL Installation

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Die SQL-Struktur ist MySQL/MariaDB-orientiert. Produktiv sollte SQL gegenüber File-Storage bevorzugt werden. Die Migrationen bleiben additiv und nachvollziehbar.

## Müssen die vielen separaten SQL-Dateien sein?

Nein, technisch nicht. Sie bleiben trotzdem sinnvoll:

- jede Datei dokumentiert einen Projekt-/Schema-Schritt,
- bestehende Installationen können gezielt aktualisiert werden,
- Fehler lassen sich leichter zurückverfolgen,
- Reviews sind einfacher als bei einem riesigen Dump.

Für frische Installationen gibt es zusätzlich den Snapshot:

```txt
sql/CURRENT_SCHEMA.sql
```

## Frische Installation

Standard-Datenbankname ist `bcdropcontrol`.


Variante A: Install-Order mit `SOURCE`:

```bash
cd sql
mysql -u USER -p < 000_install_all.sql
```

Variante B: Ein-Datei-Snapshot:

```bash
mysql -u USER -p < sql/CURRENT_SCHEMA.sql
```

## Manuelle Reihenfolge

Falls dein SQL-Client `SOURCE` nicht unterstützt:

1. `001_create_schema.sql`
2. `002_seed_badges.sql`
3. `003_seed_events.sql`
4. `004_indexes.sql`
5. `006_bot_protection_and_cleanup.sql`
6. `006_hotpath_indexes.sql`
7. `007_cleanup_job.sql`
8. `007_retention_cleanup.sql`
9. `008_accounts.sql`
10. `008_internal_ids_foreign_keys.sql`
11. `009_internal_id_sync_triggers.sql`
12. `011_security_runtime_hardening.sql`
13. `012_social_messaging.sql`
14. `013_admin_panel.sql`
15. `014_admin_game_editor_seed.sql`
16. `015_admin_messaging_moderator.sql`
17. `016_backend_sql_integrity_1395.sql`
18. `005_views.sql`

`005_views.sql` läuft bewusst am Ende, weil Views spätere Spalten/Tabellen referenzieren.

## 1.9.8 Admin/Daily Config

1.9.8 benötigt keine neue Pflicht-Schemaänderung. Für bestehende Datenbanken kann aber der Config-Key `dailyUi` fehlen, wenn `014_admin_game_editor_seed.sql` schon früher lief. Entweder im Admin Editor speichern oder optional:

```sql
INSERT INTO admin_config (config_key, config_json, updated_ms)
VALUES (
  'dailyUi',
  '{"disableBudSorterButton":false,"disableTerpMatchButton":false,"disablePestTrapperButton":false,"disableDailyDropControlButton":false}',
  UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000
)
ON DUPLICATE KEY UPDATE
  config_json = VALUES(config_json),
  updated_ms = VALUES(updated_ms);
```

Zusätzlich sollten in `featureFlags` die Daily-Schalter auf `true` stehen, wenn alle Daily Games freigegeben sein sollen.

## Diagnose

```bash
BCBSDC_STORAGE_DRIVER=sql php ../server/install-check.php
BCBSDC_STORAGE_DRIVER=sql php ../tools/sql-schema-doctor.php
```

## Optional

`010_explain_analyze_monitoring.sql` ist Diagnose/Monitoring und kein Pflichtimport.
