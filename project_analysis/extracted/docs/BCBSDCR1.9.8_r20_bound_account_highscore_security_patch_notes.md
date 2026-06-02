# BCBSDCR 1.9.8 r20 - Bound-Account Highscore Security Hotfix

## Summary
This patch hardens global leaderboard publication after the Pixi regression series.

## Policy
- Guests and unbound profiles may play locally.
- Only bound, logged-in accounts receive publishable server run tokens.
- Only clean anti-cheat submissions are shown in public highscore lists.

## Security changes
- `/api/runs/start` returns a local-only run for unbound/guest sessions instead of issuing a global run token.
- `/api/highscores/submit` rejects unbound/global submissions before consuming the one-shot run token.
- SQL and JSON fallback paths both enforce the same bound-account rule.
- SQL public highscore queries now filter `anticheat_status = 'valid'`.
- JSON fallback highscore queries filter out flagged/risk entries.
- Soft anti-cheat flags are no longer publicly ranked.

## Existing protections retained
- one-shot run id + nonce
- server proof
- server/client seed hash validation
- IP and user-agent hash checks
- duration/rate/activity/accuracy plausibility checks
- submit/start rate limits and max open runs per IP
- captcha remains on account binding / auth flow, not on every gameplay submit
