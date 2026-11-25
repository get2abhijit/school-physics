# Decisions

| # | Decision | Alternatives | Why |
|---|---|---|---|
| D1 | Subject is **Physik** (user request), reusing the math project's architecture rules (templates, seeds, exact arithmetic, validation, hints). | Keep math-only plan | The user explicitly asked for physics in this chat; the architecture is subject-neutral. |
| D2 | Chapter content is taken from the student's own notes and worksheets (physics.zip) and checked against the BW Beispielcurriculum Kl. 7. | Wait for a textbook TOC | No physics textbook TOC was provided; the notes show exactly what was taught. Unconfirmed items are `provisional`. |
| D3 | **No KaTeX, no Google Fonts, no external requests.** Fractions are HTML/CSS (`[[frac:a|b]]` markup from the engine). | KaTeX from cdnjs | Class-7 formulas are simple (f = n/t, f = 1/T). Zero third-party requests is better for a minor (DSGVO) and works fully offline. |
| D4 | Number input accepts `,` and `.` as decimal separator, fractions `a/b`, thin-space grouping, and an optional unit that is converted exactly. Several equal separators = thousands grouping. | Strict format | Fewer "invalid" frustrations for a 12-year-old; ambiguous "1.500" is read as 1,5 (documented). |
| D5 | Wrong vs invalid: unparseable input or wrong-dimension unit is `invalid` and not counted as an attempt. | Count everything | Spec requires distinguishing input errors from wrong answers. |
| D6 | Misconception feedback is template data (`misconceptions` with value + message + error category); engine adds generic checks (sign, ×10/×100/×1000/×60, rounding). Misconceptions equal to the answer are dropped automatically. | Free-text only | Targeted feedback is the main learning value; the automatic drop was found by the property tests. |
| D7 | Expression answers use the safe parser and exact rational evaluation at 12+ seeded points, plus monomial normal-form comparison. | Symbolic CAS | Enough for rearranging f = n/t and f = 1/T; no eval, no library. |
| D8 | Diagrams are generated SVG strings in the engine (pure functions); exact answers never depend on pixels (parameters chosen on grid lines). | Canvas in UI | Keeps the engine the single source of truth; same SVG in practice and print. |
| D9 | Oscilloscope comparisons use answer type `match` with per-row column subsets (`rowColumns`). | Two separate choice questions | Mirrors the class worksheet table (lauter/leiser, höher/tiefer) while keeping one question object. |
| D10 | Light travel time uses c = 300 000 km/s (value from the class quiz) and proportional reasoning; marked provisional. | v = s/t formula | Kinematics comes later in BW; Dreisatz is known from math. |
| D11 | Worksheets: browser print with A4 `@media print`, `break-inside: avoid`. Printing works from the downloaded HTML file; the claude.ai frame blocks `window.print`. | Server PDF | No server; stated honestly in the UI. |
| D12 | Progress stored in localStorage (`physik7.v1`), export via copy, import via paste or file, delete-all with in-page confirmation. | Download file export | Artifact frame blocks downloads; copy works. |

## D-2026-11-25 Time units are independent of the level
Feedback: all Üben frequency questions used ms. Cause: unit was tied to the level. Now s, ms and min are drawn independently at every level (tests: "units mixed at every level"); contexts are chosen from the resulting frequency (no 10 Hz guitar string); singular/plural fixed; templates frequenz.* and diagramm.ablesen bumped to v2.
## D-2026-11-25 Deployment
Root `index.html` built by `node build.js`, served by GitHub Pages (branch main, folder /), `.nojekyll`. Printing works only outside the Claude artifact sandbox.
