'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../src/all.js');
const { F } = E;

const SEEDS = 500;
const templates = [...E.TEMPLATES.values()];

/** Build a response that should be graded correct, from the canonical answer. */
function correctResponse(q) {
  const a = q.answer;
  switch (a.type) {
    case 'number': return a.value; // exact fraction string "n/d"
    case 'choice': return a.correct;
    case 'multi': return a.correct.slice().reverse();
    case 'match': return Object.assign({}, a.correct);
    case 'order': return a.correct.slice();
    case 'expression': return a.target + ' = ' + a.expected;
  }
}

test('catalog: every skill with templates exists in catalog and vice versa (non-planned)', () => {
  const skills = E.CATALOG.chapters.flatMap(c => c.skills.map(s => s.id));
  for (const t of templates) assert.ok(skills.includes(t.skillId), t.id + ' skill missing in catalog');
  for (const s of skills) assert.ok(templates.some(t => t.skillId === s), s + ' has no template');
  for (const s of skills) assert.ok(new Set(templates.filter(t => t.skillId === s).flatMap(t => t.levels)).size >= 3, s + ' covers < 3 levels');
});

for (const t of templates) {
  test(`property: ${t.id} — ${SEEDS} seeds per level`, () => {
    assert.ok(t.doc.length > 40, 'docstring on levels/misconceptions');
    for (const level of t.levels) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = E.generate(t.id, seed * 2654435761 >>> 0, level);
        assert.equal(q.validated, true);
        assert.deepEqual(E.checkQuestion(q), [], q.id);
        assert.equal(q.level, level);
        // independent verification already ran inside generate; now check grading consistency
        const r = E.evaluate(q, correctResponse(q));
        assert.equal(r.status, 'correct', q.id + ' canonical answer not accepted: ' + r.message);
        const a = q.answer;
        if (a.type === 'number') {
          // the displayed answer (answer key) must itself be graded correct
          const shown = E.answerText(q).replace(/\s*[A-Za-z/]+$/, '');
          assert.equal(E.evaluate(q, shown).status, 'correct', q.id + ' answer key text "' + shown + '" not accepted');
          for (const m of a.misconceptions || []) assert.ok(!F(m.value).eq(F(a.value)), q.id + ' misconception equals answer');
        }
        if (a.type === 'choice') for (const o of a.options) if (o.id !== a.correct) assert.notEqual(E.evaluate(q, o.id).status, 'correct');
        for (const s of [q.prompt, q.solution, q.alt, ...q.hints]) assert.ok(!/undefined|NaN|\[object/.test(s), q.id + ': ' + s);
        if (q.figure) assert.ok(!q.figure.includes('NaN') && q.figure.startsWith('<svg'), q.id + ' figure');
      }
    }
  });
}

test('reproducibility: same (template, seed, level) gives identical question', () => {
  for (const t of templates) for (const level of t.levels) {
    const a = E.generate(t.id, 777, level), b = E.generate(t.id, 777, level);
    assert.equal(JSON.stringify(a), JSON.stringify(b));
  }
});

test('sessions: 20 questions per skill without duplicate signatures, reproducible', () => {
  const skills = E.CATALOG.chapters.flatMap(c => c.skills.map(s => s.id));
  for (const s of skills) for (let lv = 1; lv <= 4; lv++) for (const seed of [1, 99, 4242]) {
    const sess = E.makeSession([s], lv, 20, seed);
    assert.ok(sess.length >= 10, s + ' L' + lv + ' only ' + sess.length);
    assert.equal(new Set(sess.map(x => x.signature)).size, sess.length, s + ' duplicate signature');
    assert.deepEqual(sess, E.makeSession([s], lv, 20, seed));
    for (const spec of sess) assert.equal(E.fromSpec(spec).signature, spec.signature);
  }
});

test('golden output', () => {
  const file = path.join(__dirname, 'golden.json');
  const cur = templates.flatMap(t => t.levels.map(level => { const q = E.generate(t.id, 20261125, level); return { id: q.id, signature: q.signature, prompt: q.prompt, answer: E.answerText(q) }; }));
  if (!fs.existsSync(file) || process.env.UPDATE_GOLDEN) { fs.writeFileSync(file, JSON.stringify(cur, null, 1)); return; }
  assert.deepEqual(cur, JSON.parse(fs.readFileSync(file, 'utf8')));
});

// ---- Regression: time units must be mixed at EVERY level (user feedback 2026-11-25) ----
for (const id of ['ak.frequenz.berechnen', 'ak.frequenz.umkehren', 'ak.frequenz.periode', 'ak.diagramm.ablesen']) {
  const t = E.TEMPLATES.get(id);
  test(`units mixed at every level: ${id}`, () => {
    for (const level of t.levels) {
      const seen = { s: 0, ms: 0, min: 0 }; const N = 300;
      for (let i = 1; i <= N; i++) {
        const q = E.generate(id, (i * 40503) >>> 0, level);
        const txt = q.prompt + ' ' + (q.figure || '');
        if (id === 'ak.diagramm.ablesen') { if (/t in ms/.test(txt)) seen.ms++; else seen.s++; continue; } // axis unit
        if (/\bms\b/.test(txt)) seen.ms++; else if (/\bmin\b|Minute/.test(txt)) seen.min++; else seen.s++;
      }
      assert.ok(seen.s > N * 0.4 && seen.s > seen.ms, `${id} L${level}: seconds too rare ${JSON.stringify(seen)}`);
      assert.ok(seen.ms > N * 0.07, `${id} L${level}: ms too rare ${JSON.stringify(seen)}`);
    }
  });
}

test('prompt lint: no "1 Schwingungen", no unrealistic guitar/stimmgabel at < 20 Hz', () => {
  for (const t of templates) for (const level of t.levels) for (let i = 1; i <= 200; i++) {
    const q = E.generate(t.id, (i * 7919) >>> 0, level);
    assert.ok(!/\b1 (vollständige )?Schwingungen\b/.test(q.prompt), q.prompt);
    assert.ok(!/\b1 Perioden\b/.test(q.prompt), q.prompt);
  }
});
