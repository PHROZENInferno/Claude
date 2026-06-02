# API und Backend

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

`server/api.php` ist der zentrale Router für Spiel, Profile, Social, Admin und Diagnose. Der Client ist nicht vertrauenswürdig; alle globalen Daten wie Sessions, Highscores, Accountbindung, Nachrichten, Admin-Config und Retention werden serverseitig plausibilisiert.

## Routing-Grundform

```txt
server/api.php/<route>
```

Beispiele:

```txt
server/api.php/api/health
server/api.php/api/runs/start
server/api.php/api/highscores/top?mode=arcade&limit=20
server/api.php/api/highscores/submit
server/api.php/api/config/public
```

## Storage-Modi

| Modus | Zweck |
|---|---|
| File-Storage | lokaler/dev-freundlicher Betrieb über JSON-Dateien in `server/data` |
| SQL-Storage | produktiver Betrieb über MariaDB/MySQL und `server/sql_runtime/*` |

Der SQL-Pfad ist führend. File-Storage bleibt als Fallback und lokale Testumgebung erhalten.

## Public Config

Neu in 1.9.8:

- `/api/admin/dashboard` liefert `onlineAccounts`, `activatedAccounts` und `boundAccounts` für die Admin-Gesamtübersicht.
- `/api/admin/accounts` liefert pro Account `accountStatus`, `activated` und `onlineStatus`.

```txt
GET /api/config/public
GET /api/public/config
GET /config/public
```

Antwortschema:

```json
{
  "ok": true,
  "config": {
    "featureFlags": {
      "dailyDropControl": true,
      "dailyBudSorter": true,
      "dailyTerpMatch": true,
      "dailyPestTrapper": true
    },
    "dailyUi": {
      "disableBudSorterButton": false,
      "disableTerpMatchButton": false,
      "disablePestTrapperButton": false,
      "disableDailyDropControlButton": false
    },
    "version": "1.9.8"
  },
  "source": "admin_config_public_whitelist"
}
```

Nur whitelisted Feature-Gates werden ausgeliefert. Admin-Benutzer, Rollen, Tokens, Nachrichten, Backups, Logs und private Spielerfelder bleiben geschützt.

## Highscore-/Run-API

| Route | Methode | Zweck |
|---|---:|---|
| `/api/runs/start` | POST | Startet einen serverseitigen Run-Proof mit Nonce/Seed |
| `/api/highscores/submit` | POST | Nimmt Scores entgegen, prüft Accountbindung, Run-Proof, Plausibilität und Trust |
| `/api/highscores/top` | GET | Liefert Leaderboard/Hall-of-Flame-Listen mit Score, Name, Level, Kills, Buds und Version |

Highscores speichern die Client-Version:

| Storage | Feld |
|---|---|
| SQL `highscores` | `client_version` |
| SQL `game_runs` | `client_version` |
| File-Storage | `clientVersion` |

Score-Mismatch ist weiterhin Audit-Information; echte Cheat-Flags bleiben getrennt.

## Account-Login und Captcha

Der normale Account-/Player-Login sendet keine Captcha-Daten. Captcha wird für Account-Bind/Create-/Trust-Pfade genutzt, während Login-Payloads auf Identifier und Passwort beschränkt bleiben.

## Profile und Social

| Route | Methode | Zweck |
|---|---:|---|
| `/api/profiles/me` | GET | eigenes Profil |
| `/api/profiles/public` | GET | öffentliches Profil per ID |
| `/api/profiles/search` | GET | Spielersuche per Name/Tag |
| `/api/friends/request` | POST | Freundschaftsanfrage |
| `/api/friends/cancel` | POST | Anfrage abbrechen / Freund entfernen |
| `/api/friends/accept` | POST | Freundschaft annehmen |
| `/api/messages/inbox` | GET | Inbox |
| `/api/messages/outbox` | GET | Outbox |
| `/api/messages/send` | POST | Nachricht senden |
| `/api/messages/thread` | GET | Thread mit Spieler |

Spielerprofile sind klickbar aus Highscore/Hall-of-Flame/Messenger-Suche. UI-Buttons zeigen je nach Zustand `ADD FRIEND`, `CANCEL REQUEST`, `ACCEPT FRIEND`, `CANCEL FRIEND` und `WRITE MSG`.

## Admin-API

Admin-Routen laufen über `bc_is_admin_route()` und benötigen Admin-Auth. Relevante Endpunkte:

| Route | Zweck |
|---|---|
| `/api/admin/session` | aktive Rolle/Permissions |
| `/api/admin/dashboard` | Dashboard-Zahlen |
| `/api/admin/config` | Game-Editor-Config lesen/speichern |
| `/api/admin/assets` | Assetlisten für Editor/Thumbs |
| `/api/admin/backups` | Backup-Übersicht |
| `/api/admin/messages` | Moderator-/Admin-Messaging |

Der Admin-Editor speichert Feature-Gates und Daily-Schalter in `admin_config`; die Runtime liest davon nur den Public-Whitelist-Ausschnitt.

## Health und Diagnose

| Route | Zweck |
|---|---|
| `/api/health` | API-/Storage-/Schema-Status |
| `/api/events/active` | aktive Events |
| `/api/captcha/new` | Captcha erzeugen |
| `/api/captcha/render` | Captcha-Grafik |
| `/api/captcha/verify` | Captcha prüfen |

## Sicherheitsregeln

- Schreibende Routen nutzen Methode, Rate-Limit und Payload-Normalisierung.
- Bound Accounts sind Voraussetzung für globale Highscore-Posts.
- Admin-Routen geben keine Daten an Public Config weiter.
- SQL- und File-Pfade sollen dieselben JSON-Antwortformen liefern.

### 1.9.8:4 — Projekt-/Asset-Live-Statistik

Neue Live-Statistik-Endpunkte:

```txt
GET /api/project/stats
GET /api/info/project-stats
GET /api/admin/project-stats
```

`/api/project/stats` ist für den InfernoHub Build-/Fairplay-Bereich vorgesehen und liefert nur aggregierte Werte. `/api/admin/project-stats` ist identisch, läuft aber über den Admin-Auth-Pfad. Beide Antworten setzen `Cache-Control: no-store`, damit Service Worker und Browser keine veralteten Projektmetriken anzeigen.

Die Werte werden aus dem tatsächlich auf dem Server vorhandenen Dateisystem berechnet:

```json
{
  "assets": {
    "categories": {
      "image": { "label": "Bilddaten", "count": 0, "bytes": 0, "humanBytes": "0 B" },
      "video": { "label": "Videodaten", "count": 0, "bytes": 0, "humanBytes": "0 B" },
      "text":  { "label": "Textdaten",  "count": 0, "bytes": 0, "humanBytes": "0 B" },
      "audio": { "label": "Audiodaten", "count": 0, "bytes": 0, "humanBytes": "0 B" }
    }
  },
  "project": {
    "filesTotal": 0,
    "codeLinesTotal": 0,
    "developmentDuration": "0:00:00",
    "developmentDurationLabel": "Tage:Stunden:Minuten"
  }
}
```
