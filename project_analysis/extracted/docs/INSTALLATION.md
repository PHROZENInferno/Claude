# Installation und Deployment

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Diese Anleitung deckt lokalen Start, PHP-/SQL-Deployment, PWA-Cache, DS220-Maintenance und Admin-Config ab.

## Paketstruktur

```txt
index.html                 statischer Client
index.php                  PHP-Einstieg mit Server-Kontext
index.debug.html           Debug-Einstieg
admin.html                 Admin Game Editor
service-worker.js          PWA Cache / Update
manifest.json              PWA Manifest
js/                        Runtime
server/                    PHP API / Storage / Maintenance
sql/                       SQL Install / Migrationen
assets/                    externer Live-Asset-Pack muss vollständig vorhanden sein
```

## Lokaler Start

```bash
php -S localhost:8080
```

Aufrufen:

```txt
http://localhost:8080/index.php
http://localhost:8080/admin.html
```

## Produktiver Upload

1. Code-ZIP entpacken.
2. Externen Asset-Pack sicherstellen: `assets/img`, `assets/audio`, `assets/video`.
3. `.env` oder Server-Env setzen.
4. Schreibrechte für `server/data` oder SQL-Zugang prüfen.
5. Browser/PWA-Cache nach Update leeren oder App neu starten.

## SQL frische Installation

Standard-Datenbankname: `bcdropcontrol`.


Mit Install-Order:

```bash
cd sql
mysql -u USER -p < 000_install_all.sql
```

Als Ein-Datei-Snapshot:

```bash
mysql -u USER -p < sql/CURRENT_SCHEMA.sql
```

Die nummerierten Dateien bleiben die bevorzugte Historie für produktive Migrationen.

## SQL bestehende Installation

Für 1.9.8 ist keine Pflicht-Schemaänderung nötig. Falls `dailyUi` in `admin_config` fehlt, kann der Admin Editor die Defaults beim Speichern anlegen. Optionales Upsert:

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

## DSM / DS220 Maintenance

DSM-Aufgabenplaner-Befehl:

```sh
cd /volume1/web/arcade/bcbsdc && /bin/sh server/maintenance/ds220_daily_maintenance.sh
```

Ablauf:

1. 02:00 Uhr Maintenance-Start durch DSM-Aufgabenplaner.
2. `index.html` wird temporär zu `index1.html`.
3. `maintenance.html` wird temporär als `index.html` ausgeliefert.
4. Backup und SQL-Retention laufen.
5. Nach 30 Minuten Rücktausch.

## Public Config / Daily Games

Im Admin Editor unter Menüs/Gates:

- Alle Daily Games freischalten.
- Alle Daily Games sperren.
- Einzelne Daily-Flags steuern.

Runtime-Ladepfad:

```txt
server/api.php/api/config/public
```

## PWA / Mobile

- iPhone/iPad: Safari öffnen → Teilen → Zum Home-Bildschirm → App-Symbol starten.
- Android: Browser-Menü → App installieren oder Zum Startbildschirm hinzufügen.

- iOS kann Add-to-Home-Screen nicht automatisch erzwingen; die App zeigt Anleitung im Intro.
- Android/Chromium kann nur dann einen Install-Button zeigen, wenn `beforeinstallprompt` verfügbar ist.
- Nach Deploy ggf. PWA komplett schließen und neu öffnen.

## Prüfungen

```bash
node tools/release-smoke.js
node tools/manifest-installability-smoke.js
node tools/runtime-js-error-smoke.js index.html
node tools/runtime-js-error-smoke.js index.debug.html
php -l server/api.php
```

## Installationsprüfung

Nach SQL-Setup und Upload ausführen:

```bash
php server/install-check.php
cd sql && mysql -u USER -p < 000_install_all.sql
```

`server/install-check.php` prüft Backend-/Storage-Basis, `000_install_all.sql` ist die kanonische SQL-Installationsreihenfolge.
