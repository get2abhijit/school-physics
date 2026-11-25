# Physik 7 – Übungs-App (Klasse 7, G9 Baden-Württemberg)

Offline practice app with generated exercises, progressive hints, instant feedback and printable worksheets with answer key.
No accounts, no tracking, no network calls; progress stays in the browser (localStorage).

**Live:** https://get2abhijit.github.io/school-physics/

## Use
Open the link above (or `index.html` locally). Printing worksheets: *Arbeitsblätter → drucken → Als PDF speichern* (browser print, not a server PDF).

## Develop
- `src/` engine, templates, catalog, UI source; `node build.js` inlines everything into the root `index.html` (commit it – Pages serves it).
- `node --test tests/*.test.js` unit/property tests. Browser E2E: `NODE_PATH=<playwright> node tests/e2e.browser.js`.
- Docs: `PROGRESS.md`, `docs/`.
