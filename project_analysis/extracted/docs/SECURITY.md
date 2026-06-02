# Security und Anti-Cheat

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Der Browser-Client ist manipulierbar. Sicherheit entsteht ausschließlich durch serverseitige Prüfung, Accountbindung, Run-Proofs, Rate-Limits, SQL-Constraints und nachvollziehbare Trust-/Auditdaten.

## Sicherheitsmodell

| Bereich | Stand |
|---|---|
| Accountbindung | globale Highscores nur für gebundene Accounts |
| Run-Proof | `runs/start` + Submit-Token/Nonce/Seed |
| Anti-Cheat | `server/anticheat.php`, Cheat-Flags getrennt von Debug-Audits |
| Rate-Limits | `server/security.php`, File- oder SQL-basiert |
| Captcha | create-only/verify-Flows für Auth/Trust |
| Admin | eigene Auth-/Permission-Schicht |
| Public Config | Whitelist-only, keine Admin-Geheimnisse |
| SQL | Constraints, Indizes, Retention, internal IDs |

## Public Config Schutz

`/api/config/public` gibt nur sichere Runtime-Schalter aus:

- `featureFlags`
- `dailyUi`
- Version/Quelle

Nicht öffentlich:

- Admin-Sessions,
- Rollen/Permissions,
- Spieler-PII,
- Nachrichteninhalte,
- Backuplisten,
- Logs,
- vollständige Admin-Config.

## Captcha-Regel

Der normale Player-Login bleibt captcha-frei. Captcha ist für Account-Bind/Create-/Trust-Pfade vorgesehen, nicht für jeden normalen Login. Dadurch bleibt der mobile Login nutzbar und Softkeyboard-/Captcha-Überläufe werden reduziert.

## Highscore-Schutz

Beim Submit werden geprüft:

1. HTTP-Methode und Rate-Limit,
2. Session/Accountbindung,
3. Run-Proof,
4. Mode-Normalisierung,
5. Daily-Kontext nur bei echtem Daily-Mode,
6. Trust-/Auditflags,
7. Client-Version.

`server_score_mismatch` ist Audit/Debug und kein alleiniger Cheat-Verwurf, solange kein serverseitiges Event-Replay existiert.

## Admin-Sicherheit

Admin-Routen müssen durch `bc_is_admin_route()` und Admin-Auth laufen. SQL-Runtime-Admin-Module werden explizit geladen, damit ältere Cache-/Upload-Zustände keine undefined function paths erzeugen.

## Maintenance und Backups

Daily Maintenance erzeugt Backups unter `server/backups/daily`. Diese Ordner gehören nicht in Release-ZIPs. Runtime-JSONs, Logs, Locks und `.git` werden ebenfalls aus Release-Paketen ausgeschlossen.

## Offene 2.0-Härtungen

- serverseitiges Event-Replay für Scores,
- Admin-CSRF-Token pro Schreibroute,
- visuelle Bot-/Automation-Detection nicht nur Captcha,
- signed Asset-Pack-Manifest,
- automatischer Schema-Doctor im Admin-Dashboard,
- getrennte Public-/Private-Config-DTOs als eigene PHP-Dateien.

## Asset-Verschlüsselung

Asset-Verschlüsselung ist im Browser nicht realistisch als primärer Schutz. Der Client muss Bilder, Audio und Video entschlüsselt rendern können; Schutz entsteht daher nicht primär durch versteckte Assets, sondern durch Servervalidierung, Hash-/Manifest-Prüfung, Versionierung und Account-/Highscore-Regeln.

## Security-/Cheat-Schutz ab 1.3.7

Security-/Cheat-Schutz ab 1.3.7 basiert auf Run-Chain, Einmalverbrauch von Run-Nonces, Plausibilitätsmetriken für Score/Kills/Buds/Combo/Shots/Daily-Actions und SQL-Monitoring. Die Run-Chain verknüpft Start-Seed, Client-Proof und Submit-Proof. Einmalverbrauch verhindert Replay-/Duplicate-Submit. Plausibilitätsmetriken markieren auffällige Runs, ohne jede Debug-Abweichung automatisch als Cheat zu werten. SQL-Monitoring prüft Index-/Cleanup-Zustände wie `bc_monitor_security_indexes`.
