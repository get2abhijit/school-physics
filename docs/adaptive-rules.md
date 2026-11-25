# Adaptive rules (provisional, v0.1)

All functions are pure and live in `engine.js`. Not a formal assessment.

## Level for "Automatisch" — `recommendLevel(progress)`
| Condition (first-try accuracy over first tries) | Level |
|---|---|
| fewer than 4 first tries | L1 |
| accuracy < 60 % | L1 |
| 60–79 % | L2 |
| ≥ 80 % | L3 |
| ≥ 90 % and ≥ 12 first tries | L4 |
Never decided from a single answer (minimum 4 data points).

## Mastery label — `masteryLabel(progress)`
neu (no data) → in Arbeit → auf gutem Weg (≥ 4 tries, ≥ 60 %) → sicher (≥ 8 tries, ≥ 85 %).

## Next review — `recordAttempt`
After each graded attempt: < 5 first tries → +1 day; accuracy ≥ 90 % → +7 days; ≥ 70 % → +3 days; otherwise +1 day.
Due skills appear under "Wiederholen".

## Counting
- Each "Prüfen" with a valid input is one attempt; only the first per question counts as a first try.
- Opening "Lösungsweg" before solving marks the question as not solved (the attempt is recorded as incorrect).
- Invalid inputs are not counted.

## To do (later session)
Prerequisite fallback (catalog `prerequisites`), decay of old attempts, tunable parameters in one config object.
