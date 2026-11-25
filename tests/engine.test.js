'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.js');
const { Frac, F } = E;

test('mulberry32 is deterministic', () => {
  const a = E.mulberry32(42), b = E.mulberry32(42);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
  assert.notEqual(E.mulberry32(1)(), E.mulberry32(2)());
});

test('Frac arithmetic is exact', () => {
  assert.ok(F(1, 3).add(F(1, 6)).eq(F(1, 2)));
  assert.ok(F('0,1').add(F('0,2')).eq(F('0,3')));
  assert.equal(F(6, -4).toString(), '-3/2');
  assert.ok(F(2, 3).pow(-2).eq(F(9, 4)));
  assert.throws(() => F(1).div(F(0)));
  assert.equal(F('149600000').div(300000).toDE(1), '498,7');
  assert.equal(F(1, 8).toDE(), '0,125');
  assert.equal(F(149600000).toDE(), '149 600 000');
  assert.equal(F(-5, 2).toDE(), '−2,5');
  assert.ok(F(25, 10).round(0).eq(3));
  assert.ok(F(-25, 10).round(0).eq(-3));
  assert.ok(F(2, 3).round(2).eq(F('0.67')));
});

test('parseNumberDE accepts German formats and units', () => {
  const ok = (s, v, u = null) => { const r = E.parseNumberDE(s); assert.ok(r.ok, s + ' ' + r.reason); assert.ok(r.value.eq(F(v)), s); assert.equal(r.unit, u); };
  ok('12', 12); ok('0,125', '0.125'); ok('0.125', '0.125'); ok('1/8', '0.125'); ok(' -3 ', -3); ok('−3', -3);
  ok('149 600 000', 149600000); ok('1.000.000', 1000000); ok('5 Hz', 5, 'Hz'); ok('0,2s', '0.2', 's'); ok('3 kHz', 3, 'kHz'); ok(',5', '0.5');
  for (const bad of ['', 'abc', '1/0', '5 Äpfel', '1//2', '3 + 4']) assert.equal(E.parseNumberDE(bad).ok, false, bad);
});

test('unit conversion is exact', () => {
  assert.ok(E.convert(250, 'ms', 's').eq(F(1, 4)));
  assert.ok(E.convert(3, 'kHz', 'Hz').eq(3000));
  assert.throws(() => E.convert(1, 's', 'Hz'));
});

test('expression parser never uses eval and evaluates exactly', () => {
  const env = { n: F(3), t: F(1, 2) };
  assert.ok(E.evalAst(E.parseExpr('n/t'), env).eq(6));
  assert.ok(E.evalAst(E.parseExpr('2n:t'), env).eq(12));
  assert.ok(E.evalAst(E.parseExpr('-(n+1)^2'), env).eq(-16));
  assert.ok(E.evalAst(E.parseExpr('n·t'), env).eq(F(3, 2)));
  assert.throws(() => E.parseExpr('alert(1)'.replace('(', '[')));
  assert.throws(() => E.parseExpr('n +'));
  assert.throws(() => E.parseExpr(''));
});

test('equivalence check', () => {
  const v = ['n', 'f'];
  assert.ok(E.equivalent('n/f', 'n*f^-1', v));
  assert.ok(E.equivalent('n/f', '1/f*n', v));
  assert.ok(E.equivalent('n/f', '(2n)/(2f)', v));
  assert.ok(!E.equivalent('n/f', 'f/n', v));
  assert.ok(!E.equivalent('n/f', 'n*f', v));
  assert.ok(E.equivalent('(n+f)^2', 'n^2+2n f+f^2', v));
  assert.equal(E.monomialKey(E.parseExpr('n/f')), E.monomialKey(E.parseExpr('n*f^-1')));
});

const qNum = { answer: { type: 'number', value: '5', unit: 'Hz', misconceptions: [{ value: '0.2', msg: 'Kehrwert!', cat: 'concept_confusion' }] } };
test('evaluate number: correct, unit conversion, misconception, invalid', () => {
  assert.equal(E.evaluate(qNum, '5').status, 'correct');
  assert.equal(E.evaluate(qNum, '5 Hz').status, 'correct');
  assert.equal(E.evaluate(qNum, '0,005 kHz').status, 'correct');
  const m = E.evaluate(qNum, '0,2'); assert.equal(m.status, 'wrong'); assert.equal(m.errorCategory, 'concept_confusion');
  assert.equal(E.evaluate(qNum, '50').errorCategory, 'unit_confusion');
  assert.equal(E.evaluate(qNum, '-5').errorCategory, 'sign_error');
  assert.equal(E.evaluate(qNum, 'fünf').status, 'invalid');
  assert.equal(E.evaluate(qNum, '5 s').status, 'invalid');
  const tolQ = { answer: { type: 'number', value: '1496/3', unit: 's', tolerance: '1/2', roundTo: 0 } };
  assert.equal(E.evaluate(tolQ, '499').status, 'correct');
  assert.equal(E.evaluate(tolQ, '498').status, 'wrong');
});

test('evaluate choice/multi/match/order/expression', () => {
  const ch = { answer: { type: 'choice', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], correct: 'b', feedback: { a: { msg: 'nein', cat: 'concept_confusion' } } } };
  assert.equal(E.evaluate(ch, 'b').status, 'correct'); assert.equal(E.evaluate(ch, 'a').message, 'nein'); assert.equal(E.evaluate(ch, '').status, 'invalid'); assert.equal(E.evaluate(ch, 'z').status, 'invalid');
  const mu = { answer: { type: 'multi', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }], correct: ['a', 'c'] } };
  assert.equal(E.evaluate(mu, ['c', 'a']).status, 'correct'); assert.equal(E.evaluate(mu, ['a']).status, 'wrong'); assert.equal(E.evaluate(mu, []).status, 'invalid');
  const ma = { answer: { type: 'match', rows: [{ id: 'r1', label: 'x' }, { id: 'r2', label: 'y' }], columns: [{ id: 'c1', label: '1' }, { id: 'c2', label: '2' }], correct: { r1: 'c1', r2: 'c2' } } };
  assert.equal(E.evaluate(ma, { r1: 'c1', r2: 'c2' }).status, 'correct'); assert.deepEqual(E.evaluate(ma, { r1: 'c2', r2: 'c2' }).detail.wrongRows, ['r1']); assert.equal(E.evaluate(ma, { r1: 'c1' }).status, 'invalid');
  const or = { answer: { type: 'order', items: [{ id: 'x', text: 'X' }, { id: 'y', text: 'Y' }], correct: ['x', 'y'] } };
  assert.equal(E.evaluate(or, ['x', 'y']).status, 'correct'); assert.equal(E.evaluate(or, ['y', 'x']).status, 'wrong');
  const ex = { answer: { type: 'expression', target: 't', vars: ['n', 'f'], expected: 'n/f', misconceptions: [{ expr: 'n*f', msg: 'mal statt geteilt' }] } };
  assert.equal(E.evaluate(ex, 't = n/f').status, 'correct'); assert.equal(E.evaluate(ex, 'n : f').status, 'correct');
  assert.equal(E.evaluate(ex, 'n·f').message, 'mal statt geteilt'); assert.equal(E.evaluate(ex, 'n/x').status, 'invalid'); assert.equal(E.evaluate(ex, 'n/(').status, 'invalid');
});

test('progress helpers are pure and sane', () => {
  const p0 = {};
  const p1 = E.recordAttempt(p0, { skillId: 's', correct: false, firstTry: true, hintsUsed: 2, errorCategory: 'rounding', at: '2026-11-25T10:00:00Z' });
  assert.deepEqual(p0, {});
  assert.equal(p1.s.attempts, 1); assert.equal(p1.s.errors.rounding, 1); assert.equal(p1.s.hintsUsed, 2);
  assert.equal(E.masteryLabel(p1.s), 'in Arbeit');
  assert.equal(E.recommendLevel(p1.s), 1); // never from a single answer
});

test('plotSVG returns a self-contained svg string', () => {
  const s = E.plotSVG({ tMax: 4, tStep: 1, yMax: 2, yStep: 1, curves: [{ fn: t => Math.sin(t) }] });
  assert.match(s, /^<svg[\s\S]*<\/svg>$/); assert.ok(!s.includes('NaN'));
});
