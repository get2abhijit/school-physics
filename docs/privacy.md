# Privacy (DSGVO) — the user is a minor

- No accounts, no telemetry, no analytics, no trackers, no fonts or scripts from third parties. The bundle makes **zero network requests** (checked in tests/e2e.browser.js).
- Stored only in the browser's localStorage under `physik7.v1`: per-skill counters (attempts, correct, first-try, hints, error categories, dates), the running session (seeds and template ids, not question text), problem reports the student writes.
- No name is stored. The optional "Name/Datum" line on worksheets is an empty line to fill in by hand.
- Export = copy JSON to clipboard (only on button press); import = paste or local file. "Alle Daten löschen" removes the key after an in-page confirmation.
- Storage access is wrapped in try/catch; the app works (without persistence) if storage is blocked.
- No LLM or remote service at runtime.
