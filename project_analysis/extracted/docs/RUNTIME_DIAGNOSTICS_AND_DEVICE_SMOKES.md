# Runtime-Diagnose und Device-Smokes

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

## Diagnose-Seiten

```txt
runtime-diagnostics.html

device-smokes.html
```

Die Seiten prüfen Buildmarker, Manifest, Service Worker, zentrale Runtime-Objekte und Geräte-/Fullscreen-/PWA-Verhalten ohne vollständige manuelle QA zu ersetzen.

## Relevante Smoke-Tests

```bash
node tools/release-smoke.js
node tools/admin-terpmatch-mobile-198-smoke.js
node tools/version-consistency-smoke.js
node tools/manifest-installability-smoke.js
node tools/runtime-js-error-smoke.js index.html
node tools/runtime-js-error-smoke.js index.debug.html
```

Neu in 1.9.8:

```txt
tools/admin-daily-runtime-stats-docs-194-smoke.js
```

Dieser Smoke prüft:

- Public Config Route,
- Runtime Config Service im Loader,
- Daily Unlock im Admin Editor,
- 7-Punkt-Stat-Balken,
- Tutorial-Statdarstellung,
- Flammenwerfer Burn-to-Ash,
- aktuelle Dokumentation und SQL-Snapshot.

## Mobile-/Dialog-QA

Automatische Static-Smokes prüfen nur Signaturen. Echte Mobile-QA bleibt erforderlich für:

- iOS Safari PWA / Standalone,
- Android Chrome Install-Prompt,
- Profil-Login mit Softkeyboard,
- Messenger Suche/Inbox/Outbox,
- Game-Over Highscore Submit,
- HUD-Timer und Safe-Areas,
- VAC-MAG-Sichtbarkeit,
- Fullscreen-Hinweise im Intro.

## Bekannte Grenzen

Es gibt noch keine pixelbasierte Visual Regression. Deshalb können sehr lange Namen, exotische Browserfonts oder extreme Displayseitenverhältnisse trotz Dialog-Guards neue Kollisionen erzeugen.
