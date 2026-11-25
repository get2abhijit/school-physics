# PROGRESS — Physik 7 Üben (BW G9, THG Aalen)

> 2026-11-25: unit mix fix (s/ms/min at all levels), Pages deployment at https://get2abhijit.github.io/school-physics/. Unit tests 38/38, E2E 117/117.

Last session: **P1 (2026-11-25)** — foundation + first playable practice app (Einführung, Akustik, Sonne & Mond).
Artifact: https://claude.ai/artifact/DWMVoKoA6wyoTqfPPQgySn (version label "v0.1 Akustik + Einführung")

## Done
- `src/engine.js` — seeded PRNG (mulberry32 + FNV seed derivation), BigInt `Frac`, German number parser with units,
  exact unit conversion, safe expression parser (no eval) + exact equivalence check + monomial normal form,
  `evaluate()` for number / choice / multi / match / order / expression, misconception feedback, invalid-vs-wrong,
  template registry, `generate()` with retry + independent `verify()` + structural `checkQuestion()`,
  signatures, sessions without duplicate signatures, pure progress helpers, SVG s-t plot generator.
- `src/templates-einf.js`, `src/templates-akustik.js`, `src/templates-sonne.js` — 17 templates, 12 skills, each with
  docstring (level differences, misconceptions), 3 hints + worked solution + alternative explanation.
- `src/catalog.json` — chapters/skills with status (`notes` / `provisional` / `planned`).
- `src/ui.html` + `build.js` → `index.html` (repo root) (single file, 150 KB, zero network requests).
  Views: Start, Kapitel, Üben, Wiederholen, Arbeitsblätter (student sheet + answer key, A4 print CSS), Fortschritt
  (table, export/import, delete all, problem reports).
- Tests: `tests/engine.test.js`, `tests/generators.test.js` (500 seeds × every level × every template; canonical answer
  and printed answer-key text are both graded correct; misconceptions ≠ answer; 20-question sessions without duplicate
  signatures; reproducibility; golden file), `tests/e2e.browser.js` (Playwright + Chrome on the bundle).

## Test results (run in this session)
- `node --test tests/*.test.js` → `# tests 38  # pass 38  # fail 0`
- `NODE_PATH=/opt/npm-tools/node_modules node tests/e2e.browser.js` → `E2E: 117/117 checks passed`
  (practice flow, invalid/wrong/correct feedback, hints, reload persistence, every skill × L1–L4 answered through the real
  controls, all 6 answer types, worksheet 10 questions + 10 key entries, PDF print render, delete-all, 375 px dark mode
  without horizontal overflow, no JS errors, no network requests)

## Coverage matrix
| Skill | Title | Source status | Templates | Levels | Answer types | modelled | implemented | validated | interactive | in print |
|---|---|---|---|---|---|---|---|---|---|---|
| einf.teilgebiete | Teilgebiete der Physik | notes | 2 | L1–L4 | choice | ✓ | ✓ | ✓ | ✓ | ✓ |
| einf.groessen | Größen, Einheiten, Messgeräte | notes | 1 | L1–L4 | choice, match | ✓ | ✓ | ✓ | ✓ | ✓ |
| einf.umrechnen | Einheiten umrechnen | provisional | 1 | L1–L4 | number | ✓ | ✓ | ✓ | ✓ | ✓ |
| ak.schallerzeugung | Schallerzeugung | notes | 3 | L1–L4 | choice, multi, order | ✓ | ✓ | ✓ | ✓ | ✓ |
| ak.begriffe | Schwingungen beschreiben | notes | 2 | L1–L4 | choice, match, number | ✓ | ✓ | ✓ | ✓ | ✓ |
| ak.frequenz | Frequenz berechnen | notes | 4 | L1–L4 | number, expression | ✓ | ✓ | ✓ | ✓ | ✓ |
| ak.diagramm | Schwingungsbilder auswerten | notes | 1 | L1–L4 | number | ✓ | ✓ | ✓ | ✓ | ✓ |
| ak.oszillogramm | Oszilloskopbilder vergleichen | notes | 1 | L1–L4 | match, choice (figures) | ✓ | ✓ | ✓ | ✓ | ✓ |
| ak.tonklang | Ton, Klang, Geräusch, Knall | notes | 1 | L1–L4 | choice, multi | ✓ | ✓ | ✓ | ✓ | ✓ |
| ak.wellen | Schallwellen | notes | 1 | L1–L4 | choice, multi, order | ✓ | ✓ | ✓ | ✓ | ✓ |
| sm.fakten | Fakten über Sonne und Mond | notes | 1 | L1–L3 | choice | ✓ | ✓ | ✓ | ✓ | ✓ |
| sm.lichtlaufzeit | Lichtlaufzeit berechnen | provisional | 1 | L2–L4 | number | ✓ | ✓ | ✓ | ✓ | ✓ |
| Optik | – | planned | 0 | – | – | – | – | – | – | – |
| Energie | – | planned | 0 | – | – | – | – | – | – | – |

## Known issues / limitations
- Printing: claude.ai's artifact frame blocks `window.print`. Worksheets print from the downloaded `index.html` (repo root)
  opened in a normal browser (Drucken → Als PDF speichern). Browser print, not a server PDF.
- Content is mapped from the student's notes (physics.zip), not yet from the class textbook; no textbook TOC for physics
  was provided. Optik/Energie are placeholders.
- "Automatisch" level and review intervals are simple provisional rules (docs/adaptive-rules.md); no prerequisite
  fallback yet.
- Some skills have small parameter spaces (fact/choice pools), so long sessions repeat items with shuffled options.
- Worksheet page breaks keep each task whole; with many diagrams some pages end with white space.
- No KaTeX: fractions are rendered with HTML/CSS (decision D3).

## Next (proposed P2)
Add the next chapter the class reaches (likely **Optik**: Lichtausbreitung, Schatten, Sehvorgang, Reflexion) once the
user sends notes/TOC; deepen Akustik (Schallgeschwindigkeit, Hörbereich, Echo, Lärmschutz) only if confirmed by notes;
prerequisite fallback + adaptive rules; worksheet presets ("Test-Simulation 45 min").

## Start prompt for the next session
`Physik P2: lies PROGRESS.md und die angehängten Dateien, ergänze das nächste Kapitel aus den neuen Heftfotos (Generatoren, Tests, UI, Druck) und veröffentliche die App neu.`
