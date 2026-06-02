#!/bin/sh
# BudCatcher BudStorm - Drop Control
# Synology DS220 DSM Aufgabenplaner: täglich 02:00 als benutzerdefiniertes Script starten.
# Empfohlener DSM-Befehl:
#   cd /volume1/web/arcade/bcbsdc && /bin/sh server/maintenance/ds220_daily_maintenance.sh

set -u

# Optional überschreibbar, falls der Pfad anders ist:
BASE_DIR="${BCBSDC_BASE_DIR:-$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)}"
MAINTENANCE_SECONDS="${BCBSDC_MAINTENANCE_SECONDS:-1800}"
BACKUP_ROOT="${BCBSDC_BACKUP_ROOT:-$BASE_DIR/server/backups/daily}"
LOG_DIR="${BCBSDC_LOG_DIR:-$BASE_DIR/server/logs/maintenance}"
LOCK_FILE="${BCBSDC_LOCK_FILE:-$BASE_DIR/server/data/daily_maintenance.lock}"
MYSQL_BIN="${BCBSDC_MYSQL_BIN:-}"
MYSQLDUMP_BIN="${BCBSDC_MYSQLDUMP_BIN:-}"
PHP_BIN="${BCBSDC_PHP_BIN:-}"

mkdir -p "$BACKUP_ROOT" "$LOG_DIR" "$(dirname "$LOCK_FILE")"
LOG_FILE="$LOG_DIR/maintenance-$(date +%Y%m%d).log"

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" | tee -a "$LOG_FILE"; }
fail() { log "ERROR: $*"; exit 1; }
find_bin() {
  _var="$1"; shift
  _current="$(eval "printf '%s' \"\${$_var:-}\"")"
  if [ -n "$_current" ] && [ -x "$_current" ]; then printf '%s' "$_current"; return 0; fi
  for _candidate in "$@"; do
    if [ -x "$_candidate" ]; then printf '%s' "$_candidate"; return 0; fi
  done
  _name="$1"
  _found="$(command -v "$_name" 2>/dev/null || true)"
  if [ -n "$_found" ]; then printf '%s' "$_found"; return 0; fi
  return 1
}

PHP_BIN="$(find_bin PHP_BIN php /usr/local/bin/php /usr/bin/php /bin/php)" || fail "php nicht gefunden. BCBSDC_PHP_BIN im DSM Script setzen."
MYSQL_BIN="$(find_bin MYSQL_BIN mysql /usr/local/mariadb10/bin/mysql /usr/local/mariadb/bin/mysql /usr/bin/mysql)" || MYSQL_BIN=""
MYSQLDUMP_BIN="$(find_bin MYSQLDUMP_BIN mysqldump /usr/local/mariadb10/bin/mysqldump /usr/local/mariadb/bin/mysqldump /usr/bin/mysqldump)" || MYSQLDUMP_BIN=""

cd "$BASE_DIR" || fail "BASE_DIR nicht gefunden: $BASE_DIR"

if [ -f "$LOCK_FILE" ]; then
  old_pid="$(sed -n '1p' "$LOCK_FILE" 2>/dev/null || true)"
  if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
    fail "Maintenance läuft bereits mit PID $old_pid"
  fi
  log "Stale lock entfernt: $LOCK_FILE"
  rm -f "$LOCK_FILE"
fi
printf '%s\n%s\n' "$$" "$(date '+%Y-%m-%d %H:%M:%S')" > "$LOCK_FILE" || fail "Lock kann nicht geschrieben werden"

RESTORE_NEEDED=0
cleanup_and_restore() {
  code=$?
  if [ "$RESTORE_NEEDED" = "1" ]; then
    if [ -f "$BASE_DIR/index1.html" ]; then
      rm -f "$BASE_DIR/index.html"
      mv "$BASE_DIR/index1.html" "$BASE_DIR/index.html"
      log "Frontend wiederhergestellt: index1.html -> index.html"
    else
      log "WARN: index1.html fehlt, index.html konnte nicht wiederhergestellt werden"
    fi
  fi
  rm -f "$LOCK_FILE"
  if [ "$code" -ne 0 ]; then log "Maintenance mit Fehlercode $code beendet"; fi
  exit "$code"
}
trap cleanup_and_restore EXIT INT TERM HUP

START_TS="$(date +%s)"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="$BACKUP_ROOT/$STAMP"
mkdir -p "$BACKUP_DIR" || fail "Backup-Verzeichnis nicht beschreibbar: $BACKUP_DIR"

log "Daily Maintenance startet: base=$BASE_DIR, duration=${MAINTENANCE_SECONDS}s"

# 1) Wartungsseite aktivieren.
if [ -f "$BASE_DIR/index1.html" ]; then
  fail "index1.html existiert bereits. Vorherigen Wartungslauf prüfen und manuell aufräumen."
fi
[ -f "$BASE_DIR/index.html" ] || fail "index.html fehlt"
[ -f "$BASE_DIR/maintenance.html" ] || fail "maintenance.html fehlt"
mv "$BASE_DIR/index.html" "$BASE_DIR/index1.html" || fail "index.html konnte nicht nach index1.html verschoben werden"
cp "$BASE_DIR/maintenance.html" "$BASE_DIR/index.html" || fail "maintenance.html konnte nicht als index.html aktiviert werden"
RESTORE_NEEDED=1
log "Maintenance aktiv: index.html -> index1.html, maintenance.html -> index.html"

# 2) App-/Dateibackup. Original index.html liegt währenddessen als index1.html im Backup.
APP_PARENT="$(dirname "$BASE_DIR")"
APP_NAME="$(basename "$BASE_DIR")"
TAR_FILE="$BACKUP_DIR/app-files.tar.gz"
if command -v tar >/dev/null 2>&1; then
  tar \
    --exclude="$APP_NAME/.git" \
    --exclude="$APP_NAME/server/backups" \
    --exclude="$APP_NAME/server/data/*.lock" \
    -czf "$TAR_FILE" -C "$APP_PARENT" "$APP_NAME" >>"$LOG_FILE" 2>&1 \
    && log "Datei-Backup ok: $TAR_FILE" \
    || log "WARN: Datei-Backup fehlgeschlagen"
else
  log "WARN: tar nicht gefunden; Datei-Backup übersprungen"
fi

# 3) SQL-Daten aus server/config.php lesen, Dump ziehen, Retention-Prozeduren installieren/ausführen.
DB_ENV_FILE="$BASE_DIR/server/maintenance/ds220_db_env.php"
if [ -f "$DB_ENV_FILE" ]; then
  # shellcheck disable=SC1090
  eval "$($PHP_BIN "$DB_ENV_FILE")"
else
  log "WARN: ds220_db_env.php fehlt; SQL-Backup/Cleanup übersprungen"
  BCBSDC_STORAGE_DRIVER="file"
fi

if [ "${BCBSDC_STORAGE_DRIVER:-file}" = "sql" ]; then
  DEFAULTS_FILE="$BACKUP_DIR/mysql-client.cnf"
  {
    printf '[client]\n'
    printf 'user=%s\n' "${BCBSDC_DB_USER:-}"
    printf 'password=%s\n' "${BCBSDC_DB_PASS:-}"
    if [ -n "${BCBSDC_DB_SOCKET:-}" ]; then
      printf 'socket=%s\n' "$BCBSDC_DB_SOCKET"
    else
      printf 'host=%s\n' "${BCBSDC_DB_HOST:-127.0.0.1}"
      printf 'port=%s\n' "${BCBSDC_DB_PORT:-3306}"
    fi
    printf 'default-character-set=%s\n' "${BCBSDC_DB_CHARSET:-utf8mb4}"
  } > "$DEFAULTS_FILE"
  chmod 600 "$DEFAULTS_FILE"

  if [ -n "$MYSQLDUMP_BIN" ]; then
    SQL_DUMP="$BACKUP_DIR/sql-${BCBSDC_DB_NAME:-database}.sql.gz"
    "$MYSQLDUMP_BIN" --defaults-extra-file="$DEFAULTS_FILE" --single-transaction --quick --routines --events --triggers "${BCBSDC_DB_NAME:-}" 2>>"$LOG_FILE" | gzip -9 > "$SQL_DUMP" \
      && log "SQL-Backup ok: $SQL_DUMP" \
      || log "WARN: SQL-Backup fehlgeschlagen"
  else
    log "WARN: mysqldump nicht gefunden; SQL-Dump übersprungen"
  fi

  if [ -n "$MYSQL_BIN" ] && [ -f "$BASE_DIR/sql/007_retention_cleanup.sql" ]; then
    TMP_SQL="$BACKUP_DIR/007_retention_cleanup.runtime.sql"
    awk -v db="${BCBSDC_DB_NAME:-bcdropcontrol}" 'NR==1 && /^USE / { print "USE `" db "`;"; next } { print }' "$BASE_DIR/sql/007_retention_cleanup.sql" > "$TMP_SQL"
    "$MYSQL_BIN" --defaults-extra-file="$DEFAULTS_FILE" < "$TMP_SQL" >>"$LOG_FILE" 2>&1 \
      && log "Retention-SQL geprüft/installiert" \
      || log "WARN: Retention-SQL konnte nicht installiert/geprüft werden"
  fi

  "$PHP_BIN" "$BASE_DIR/server/maintenance/sql_cleanup.php" >>"$LOG_FILE" 2>&1 \
    && log "SQL-Reinigung abgeschlossen" \
    || log "WARN: SQL-Reinigung fehlgeschlagen; siehe Log"

  rm -f "$DEFAULTS_FILE"
else
  log "storage_driver=${BCBSDC_STORAGE_DRIVER:-file}; SQL-Backup/Cleanup übersprungen"
fi

# 4) Backup-Retention: lokale Daily-Backups nach 14 Tagen löschen.
find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -rf {} \; 2>>"$LOG_FILE" || true

# 5) Wartungsfenster auf exakt ca. 30 Minuten auffüllen.
NOW_TS="$(date +%s)"
ELAPSED=$((NOW_TS - START_TS))
if [ "$ELAPSED" -lt "$MAINTENANCE_SECONDS" ]; then
  SLEEP_LEFT=$((MAINTENANCE_SECONDS - ELAPSED))
  log "Wartungsfenster bleibt aktiv für ${SLEEP_LEFT}s"
  sleep "$SLEEP_LEFT"
fi

# Restore passiert über trap/cleanup_and_restore.
log "Daily Maintenance beendet"
exit 0
