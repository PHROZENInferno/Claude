# DS220 Daily Maintenance über DSM-Aufgabenplaner

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Die DS220 nutzt den DSM-Aufgabenplaner statt klassischer Linux-crontab. Der Wartungsjob schaltet das Spiel für ca. 30 Minuten auf `maintenance.html`, führt Backup und Cleanup aus und stellt danach `index.html` wieder her.

## DSM-Aufgabe

DSM → Systemsteuerung → Aufgabenplaner → Geplante Aufgabe → Benutzerdefiniertes Skript.

Empfohlene Zeit:

```txt
Täglich 02:00 Uhr
```

Befehl:

```sh
cd /volume1/web/arcade/bcbsdc && /bin/sh server/maintenance/ds220_daily_maintenance.sh
```

## Ablauf

1. Lock-Datei setzen.
2. `index.html` nach `index1.html` verschieben.
3. `maintenance.html` als temporäre `index.html` bereitstellen.
4. Datei-Backup nach `server/backups/daily/...` schreiben.
5. Bei SQL-Storage `mysqldump` ausführen, wenn verfügbar.
6. SQL-Retention-Cleanup ausführen, wenn `mysql` verfügbar ist.
7. Ca. 30 Minuten warten.
8. `index.html` zurück zu `maintenance.html` und `index1.html` zurück zu `index.html`.
9. Lock-Datei entfernen.

## Offline Game Mode

Die Maintenance-Seite enthält einen Button zum Offline-Modus:

```txt
index1.html?offline=1&maintenance=1
```

So kann lokal gespielt werden, ohne globale Highscores zu posten.

## Voraussetzungen

- Schreibrechte im Projektverzeichnis.
- `server/backups/daily` darf nicht öffentlich verlinkt werden.
- `mysql` und `mysqldump` müssen im DSM-Pfad verfügbar sein, wenn SQL-Backup/Cleanup laufen soll.
- Release-ZIPs dürfen keine Backup-Verzeichnisse enthalten.

## Kontrolle

Nach dem Lauf prüfen:

```sh
ls -la server/backups/daily
ls -la index.html maintenance.html index1.html
```

Im Fehlerfall kann man manuell zurücktauschen:

```sh
mv -f index.html maintenance.html
mv -f index1.html index.html
```
