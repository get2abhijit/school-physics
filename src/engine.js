/*
 * engine.js — core of the adaptive physics practice app (Klasse 7, BW G9).
 * No DOM access. Works in Node (module.exports) and in the browser (globalThis.PhysikEngine).
 *
 * Contents:
 *   - seeded PRNG (mulberry32) and seed derivation
 *   - Frac: exact BigInt rational arithmetic
 *   - parseNumberDE: German-friendly number parser (comma/point, fractions, optional unit)
 *   - units: exact conversion tables per quantity
 *   - expression parser (no eval) + exact evaluator + equivalence check + monomial normal form
 *   - evaluate(question, response): per answer type grading
 *   - generate(): template -> validated question instance, signature, sessions
 *   - SVG plotting helpers for s-t diagrams (pure strings)
 *   - progress helpers (pure functions)
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- PRNG
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // FNV-1a 32 bit hash of a string
  function hash32(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }
  function deriveSeed(seed, k) { return hash32(String(seed >>> 0) + ':' + k); }
  function makeRng(seed) {
    const r = mulberry32(seed);
    const rng = {
      next: r,
      int(lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); },
      pick(arr) { return arr[Math.floor(r() * arr.length)]; },
      shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
      },
      sample(arr, n) { return rng.shuffle(arr).slice(0, n); },
      bool(p = 0.5) { return r() < p; },
    };
    return rng;
  }

  // ---------------------------------------------------------------- Frac
  function bgcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; }
  class Frac {
    constructor(n, d = 1n) {
      n = BigInt(n); d = BigInt(d);
      if (d === 0n) throw new Error('Division durch null');
      if (d < 0n) { n = -n; d = -d; }
      const g = bgcd(n, d) || 1n;
      this.n = n / g; this.d = d / g;
      Object.freeze(this);
    }
    static of(x) {
      if (x instanceof Frac) return x;
      if (typeof x === 'bigint') return new Frac(x);
      if (typeof x === 'number') {
        if (Number.isInteger(x)) return new Frac(BigInt(x));
        return Frac.parseDecimal(String(x));
      }
      if (typeof x === 'string') {
        if (x.includes('/')) { const [a, b] = x.split('/'); return Frac.of(a.trim()).div(Frac.of(b.trim())); }
        return Frac.parseDecimal(x);
      }
      throw new Error('Frac.of: unsupported ' + typeof x);
    }
    static parseDecimal(s) {
      s = s.trim().replace(',', '.');
      const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(s);
      if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) throw new Error('Keine Zahl: ' + s);
      const sign = m[1] === '-' ? -1n : 1n;
      const frac = m[3] || '';
      let n = BigInt((m[2] || '0') + frac) * sign;
      let d = 10n ** BigInt(frac.length);
      if (m[4]) { const e = parseInt(m[4], 10); if (e >= 0) n *= 10n ** BigInt(e); else d *= 10n ** BigInt(-e); }
      return new Frac(n, d);
    }
    add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
    div(o) { o = Frac.of(o); if (o.n === 0n) throw new Error('Division durch null'); return new Frac(this.n * o.d, this.d * o.n); }
    neg() { return new Frac(-this.n, this.d); }
    abs() { return this.n < 0n ? this.neg() : this; }
    pow(k) {
      if (!Number.isInteger(k)) throw new Error('Nur ganzzahlige Exponenten');
      if (k < 0) return Frac.of(1).div(this.pow(-k));
      return new Frac(this.n ** BigInt(k), this.d ** BigInt(k));
    }
    cmp(o) { o = Frac.of(o); const l = this.n * o.d, r = o.n * this.d; return l < r ? -1 : l > r ? 1 : 0; }
    eq(o) { return this.cmp(o) === 0; }
    isZero() { return this.n === 0n; }
    isInt() { return this.d === 1n; }
    toNumber() { return Number(this.n) / Number(this.d); }
    toString() { return this.d === 1n ? String(this.n) : this.n + '/' + this.d; }
    /** true if the decimal expansion terminates within maxDigits */
    isTerminating(maxDigits = 12) {
      let d = this.d; let twos = 0, fives = 0;
      while (d % 2n === 0n) { d /= 2n; twos++; }
      while (d % 5n === 0n) { d /= 5n; fives++; }
      return d === 1n && Math.max(twos, fives) <= maxDigits;
    }
    /** round half away from zero to `dec` decimals, returns Frac */
    round(dec) {
      const scale = 10n ** BigInt(dec);
      const neg = this.n < 0n;
      const a = neg ? -this.n : this.n;
      const scaled = a * scale * 2n + this.d;          // (a*scale/d + 1/2) * 2d
      const q = scaled / (2n * this.d);
      return new Frac(neg ? -q : q, scale);
    }
    /** decimal string with German comma. If not exact within maxDec, rounds. */
    toDE(maxDec = 6, group = true) {
      let f = this;
      if (!f.isTerminating(maxDec)) f = f.round(maxDec);
      const neg = f.n < 0n;
      let a = neg ? -f.n : f.n;
      let decs = 0; let d = f.d;
      while (d !== 1n && decs <= maxDec) { // find needed decimals
        decs++; if ((10n ** BigInt(decs)) % d === 0n) break;
      }
      const scale = 10n ** BigInt(decs);
      const scaled = a * scale / f.d;
      let s = scaled.toString().padStart(decs + 1, '0');
      let ip = decs ? s.slice(0, -decs) : s; const fp = decs ? s.slice(-decs) : '';
      if (group && ip.length > 4) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      return (neg ? '−' : '') + ip + (fp ? ',' + fp : '');
    }
  }
  const F = (x, y) => (y === undefined ? Frac.of(x) : Frac.of(x).div(Frac.of(y)));

  // ---------------------------------------------------------------- Units
  // Exact factors to the base unit of each quantity.
  const UNITS = {
    time: { base: 's', f: { 'ms': F(1, 1000), 's': F(1), 'min': F(60), 'h': F(3600), 'd': F(86400) } },
    frequency: { base: 'Hz', f: { 'Hz': F(1), 'kHz': F(1000), 'MHz': F(1000000) } },
    length: { base: 'm', f: { 'mm': F(1, 1000), 'cm': F(1, 100), 'dm': F(1, 10), 'm': F(1), 'km': F(1000) } },
    mass: { base: 'kg', f: { 'mg': F(1, 1000000), 'g': F(1, 1000), 'kg': F(1), 't': F(1000) } },
    speed: { base: 'km/s', f: { 'km/s': F(1), 'm/s': F(1, 1000) } },
    count: { base: '', f: { '': F(1) } },
  };
  const UNIT_ALIASES = { 'sek': 's', 'sekunden': 's', 'sekunde': 's', 'hertz': 'Hz', 'hz': 'Hz', 'khz': 'kHz', 'mhz': 'MHz',
    'millisekunden': 'ms', 'minuten': 'min', 'minute': 'min', 'stunden': 'h', 'tage': 'd', 'tag': 'd', 'meter': 'm', 'kilometer': 'km',
    'zentimeter': 'cm', 'millimeter': 'mm', 'gramm': 'g', 'kilogramm': 'kg', 'tonnen': 't', 'schwingungen': '', 'perioden': '' };
  function normUnit(u) {
    if (u == null) return null;
    const t = u.trim().replace(/\.$/, '');
    if (t === '') return '';
    for (const q of Object.values(UNITS)) if (Object.prototype.hasOwnProperty.call(q.f, t)) return t;
    const low = t.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(UNIT_ALIASES, low)) return UNIT_ALIASES[low];
    for (const q of Object.values(UNITS)) for (const k of Object.keys(q.f)) if (k.toLowerCase() === low && k !== '') return k;
    return undefined; // unknown
  }
  function quantityOf(unit) { for (const [q, def] of Object.entries(UNITS)) if (Object.prototype.hasOwnProperty.call(def.f, unit)) return q; return null; }
  function convert(value, from, to) {
    const q1 = quantityOf(from), q2 = quantityOf(to);
    if (!q1 || q1 !== q2) throw new Error('Einheiten passen nicht: ' + from + ' → ' + to);
    return Frac.of(value).mul(UNITS[q1].f[from]).div(UNITS[q1].f[to]);
  }

  // ---------------------------------------------------------------- Number parsing (German)
  /**
   * Accepts: "12", "-3", "0,125", "0.125", "1/8", "2,5/10", "149 600 000", "5 Hz", "0,2s".
   * Returns {ok:true, value:Frac, unit:string|null} or {ok:false, reason}.
   * Decision: both ',' and '.' are decimal separators; a number with several '.'/',' of one kind is read as thousands grouping.
   */
  function parseNumberDE(input) {
    if (input == null) return { ok: false, reason: 'Bitte gib eine Zahl ein.' };
    let s = String(input).trim().replace(/[−–]/g, '-').replace(/[  ]/g, ' ');
    if (s === '') return { ok: false, reason: 'Bitte gib eine Zahl ein.' };
    const m = /^([+-]?[\d\s.,]*\d(?:\s*\/\s*[\d\s.,]*\d)?|[+-]?[.,]\d+)\s*([A-Za-zäöüÄÖÜ/]*)$/.exec(s);
    if (!m) return { ok: false, reason: 'Das ist keine gültige Zahl. Beispiele: 12   0,5   1/8' };
    let unit = null;
    if (m[2]) { const u = normUnit(m[2]); if (u === undefined) return { ok: false, reason: 'Unbekannte Einheit „' + m[2] + '“.' }; unit = u; }
    const parts = m[1].split('/');
    try {
      const nums = parts.map(cleanNumber);
      let v = nums[0];
      if (nums.length === 2) { if (nums[1].isZero()) return { ok: false, reason: 'Division durch null ist nicht erlaubt.' }; v = v.div(nums[1]); }
      return { ok: true, value: v, unit };
    } catch (e) { return { ok: false, reason: 'Das ist keine gültige Zahl. Beispiele: 12   0,5   1/8' }; }
  }
  function cleanNumber(raw) {
    let t = raw.replace(/\s+/g, '');
    const dots = (t.match(/\./g) || []).length, commas = (t.match(/,/g) || []).length;
    if (dots && commas) { t = t.replace(/\./g, '').replace(',', '.'); }
    else if (dots > 1) t = t.replace(/\./g, '');
    else if (commas > 1) t = t.replace(/,/g, '');
    else t = t.replace(',', '.');
    return Frac.parseDecimal(t);
  }

  // ---------------------------------------------------------------- Expression parser (safe, no eval)
  function tokenize(src) {
    const toks = []; let i = 0;
    const s = src.replace(/[·⋅×]/g, '*').replace(/[:÷]/g, '/').replace(/[−]/g, '-');
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.,]/.test(c)) {
        let j = i; while (j < s.length && /[0-9.,]/.test(s[j])) j++;
        toks.push({ t: 'num', v: Frac.parseDecimal(s.slice(i, j).replace(',', '.')) }); i = j; continue;
      }
      if (/[A-Za-zäöüÄÖÜ_]/.test(c)) { toks.push({ t: 'id', v: c }); i++; continue; } // single-letter variables (physics symbols)
      if ('+-*/^()'.includes(c)) { toks.push({ t: c }); i++; continue; }
      throw new Error('Unerlaubtes Zeichen „' + c + '“');
    }
    // implicit multiplication: num|id|) followed by num|id|(
    const out = [];
    for (let k = 0; k < toks.length; k++) {
      const a = out[out.length - 1], b = toks[k];
      if (a && (a.t === 'num' || a.t === 'id' || a.t === ')') && (b.t === 'num' || b.t === 'id' || b.t === '(')) out.push({ t: '*' });
      out.push(b);
    }
    return out;
  }
  function parseExpr(src) {
    const toks = tokenize(src); let p = 0;
    const peek = () => toks[p], eat = (t) => { if (!toks[p] || toks[p].t !== t) throw new Error('Erwartet „' + t + '“'); return toks[p++]; };
    function expr() { let n = term(); while (peek() && (peek().t === '+' || peek().t === '-')) { const op = toks[p++].t; n = { op, a: n, b: term() }; } return n; }
    function term() { let n = unary(); while (peek() && (peek().t === '*' || peek().t === '/')) { const op = toks[p++].t; n = { op, a: n, b: unary() }; } return n; }
    function unary() { if (peek() && (peek().t === '-' || peek().t === '+')) { const op = toks[p++].t; const a = unary(); return op === '-' ? { op: 'neg', a } : a; } return power(); }
    function power() { const base = atom(); if (peek() && peek().t === '^') { p++; const e = unary(); return { op: '^', a: base, b: e }; } return base; }
    function atom() {
      const t = peek(); if (!t) throw new Error('Ausdruck unvollständig');
      if (t.t === 'num') { p++; return { op: 'num', v: t.v }; }
      if (t.t === 'id') { p++; return { op: 'var', v: t.v }; }
      if (t.t === '(') { p++; const n = expr(); eat(')'); return n; }
      throw new Error('Unerwartetes Zeichen');
    }
    if (!toks.length) throw new Error('Leerer Ausdruck');
    const ast = expr(); if (p !== toks.length) throw new Error('Unerwartetes Zeichen am Ende');
    return ast;
  }
  function evalAst(n, env) {
    switch (n.op) {
      case 'num': return n.v;
      case 'var': if (!env[n.v]) throw new Error('Unbekannte Größe ' + n.v); return env[n.v];
      case 'neg': return evalAst(n.a, env).neg();
      case '+': return evalAst(n.a, env).add(evalAst(n.b, env));
      case '-': return evalAst(n.a, env).sub(evalAst(n.b, env));
      case '*': return evalAst(n.a, env).mul(evalAst(n.b, env));
      case '/': return evalAst(n.a, env).div(evalAst(n.b, env));
      case '^': { const e = evalAst(n.b, env); if (!e.isInt() || e.abs().cmp(12) > 0) throw new Error('Exponent'); return evalAst(n.a, env).pow(Number(e.n)); }
    }
    throw new Error('AST');
  }
  function varsOf(n, set = new Set()) { if (n.op === 'var') set.add(n.v); for (const k of ['a', 'b']) if (n[k]) varsOf(n[k], set); return set; }
  /** Monomial normal form: coeff * prod(var^exp). Returns string or null if not a monomial. */
  function monomial(n) {
    switch (n.op) {
      case 'num': return { c: n.v, e: {} };
      case 'var': return { c: F(1), e: { [n.v]: 1 } };
      case 'neg': { const m = monomial(n.a); return m && { c: m.c.neg(), e: m.e }; }
      case '*': case '/': {
        const a = monomial(n.a), b = monomial(n.b); if (!a || !b) return null;
        const s = n.op === '*' ? 1 : -1; if (s === -1 && b.c.isZero()) return null;
        const e = Object.assign({}, a.e); for (const [k, v] of Object.entries(b.e)) e[k] = (e[k] || 0) + s * v;
        return { c: s === 1 ? a.c.mul(b.c) : a.c.div(b.c), e };
      }
      case '^': {
        const a = monomial(n.a); if (!a || varsOf(n.b).size) return null;
        let ev; try { ev = evalAst(n.b, {}); } catch (e) { return null; } if (!ev.isInt()) return null; const k = Number(ev.n); const e = {}; for (const [x, v] of Object.entries(a.e)) e[x] = v * k; return { c: a.c.pow(k), e }; }
      default: return null;
    }
  }
  function monomialKey(n) { const m = monomial(n); if (!m) return null; return m.c.toString() + '|' + Object.keys(m.e).filter(k => m.e[k]).sort().map(k => k + '^' + m.e[k]).join('*'); }
  /** Exact equivalence by evaluation at many rational points (seeded), plus monomial normal-form check where applicable. */
  function equivalent(exprA, exprB, vars, seed = 12345) {
    const A = typeof exprA === 'string' ? parseExpr(exprA) : exprA;
    const B = typeof exprB === 'string' ? parseExpr(exprB) : exprB;
    const rng = makeRng(seed); let compared = 0;
    for (let i = 0; i < 40 && compared < 12; i++) {
      const env = {}; for (const v of vars) { let num = rng.int(-29, 29); if (num === 0) num = 7; env[v] = F(num, rng.int(1, 13)); }
      let a, b; try { a = evalAst(A, env); } catch (e) { a = null; } try { b = evalAst(B, env); } catch (e) { b = null; }
      if (a === null && b === null) continue; if (a === null || b === null) return false;
      if (!a.eq(b)) return false; compared++;
    }
    if (compared < 6) return false;
    const ka = monomialKey(A), kb = monomialKey(B);
    if (ka && kb && ka !== kb) return false;
    return true;
  }

  // ---------------------------------------------------------------- Evaluation
  const ERROR_CATEGORIES = ['sign_error', 'order_of_operations', 'unit_confusion', 'rounding', 'concept_confusion', 'other'];
  /**
   * evaluate(question, response) -> { status: 'correct'|'wrong'|'invalid'|'partial', message, errorCategory, detail }
   * invalid = input could not be interpreted (not counted as an attempt by the UI).
   */
  function evaluate(q, response) {
    const a = q.answer;
    switch (a.type) {
      case 'number': return evalNumber(a, response);
      case 'choice': {
        if (response == null || response === '') return { status: 'invalid', message: 'Bitte wähle eine Antwort aus.' };
        if (!a.options.some(o => o.id === response)) return { status: 'invalid', message: 'Ungültige Auswahl.' };
        if (response === a.correct) return { status: 'correct', message: 'Richtig!' };
        const fb = (a.feedback && a.feedback[response]) || {};
        return { status: 'wrong', message: fb.msg || 'Leider falsch.', errorCategory: fb.cat || 'concept_confusion' };
      }
      case 'multi': {
        if (!Array.isArray(response) || response.length === 0) return { status: 'invalid', message: 'Kreuze mindestens eine Antwort an.' };
        const want = new Set(a.correct), got = new Set(response);
        const missing = a.correct.filter(x => !got.has(x)), extra = response.filter(x => !want.has(x));
        if (!missing.length && !extra.length) return { status: 'correct', message: 'Richtig! Alle passenden Aussagen gefunden.' };
        return { status: 'wrong', errorCategory: 'concept_confusion', detail: { missing, extra },
          message: (extra.length ? extra.length + ' angekreuzte Aussage(n) stimmen nicht. ' : '') + (missing.length ? missing.length + ' richtige Aussage(n) fehlen.' : '') };
      }
      case 'match': {
        if (!response || typeof response !== 'object') return { status: 'invalid', message: 'Bitte fülle jede Zeile aus.' };
        const empty = a.rows.filter(r => !response[r.id]);
        if (empty.length) return { status: 'invalid', message: 'Bitte fülle jede Zeile aus.' };
        const wrongRows = a.rows.filter(r => response[r.id] !== a.correct[r.id]).map(r => r.id);
        if (!wrongRows.length) return { status: 'correct', message: 'Alles richtig zugeordnet!' };
        return { status: 'wrong', errorCategory: 'concept_confusion', detail: { wrongRows }, message: wrongRows.length + ' von ' + a.rows.length + ' Zeilen sind falsch.' };
      }
      case 'order': {
        if (!Array.isArray(response) || response.length !== a.correct.length) return { status: 'invalid', message: 'Bitte ordne alle Teile an.' };
        const ok = response.every((x, i) => x === a.correct[i]);
        return ok ? { status: 'correct', message: 'Richtige Reihenfolge!' } : { status: 'wrong', errorCategory: 'concept_confusion', message: 'Die Reihenfolge stimmt noch nicht.' };
      }
      case 'expression': {
        let s = String(response || '').trim();
        if (!s) return { status: 'invalid', message: 'Bitte gib eine Formel ein.' };
        const lhs = new RegExp('^\\s*' + a.target + '\\s*=');
        if (lhs.test(s)) s = s.replace(lhs, '');
        else if (s.includes('=')) return { status: 'invalid', message: 'Schreibe die Formel in der Form ' + a.target + ' = …' };
        let ast; try { ast = parseExpr(s); } catch (e) { return { status: 'invalid', message: 'Die Formel kann nicht gelesen werden: ' + e.message }; }
        const used = [...varsOf(ast)].filter(v => !a.vars.includes(v));
        if (used.length) return { status: 'invalid', message: 'Diese Größe kommt in der Aufgabe nicht vor: ' + used.join(', ') };
        if (equivalent(ast, a.expected, a.vars)) return { status: 'correct', message: 'Richtig umgestellt!' };
        for (const m of a.misconceptions || []) if (equivalent(ast, m.expr, a.vars)) return { status: 'wrong', message: m.msg, errorCategory: m.cat || 'concept_confusion' };
        return { status: 'wrong', message: 'Die Formel stimmt noch nicht. Prüfe mit einem Zahlenbeispiel.', errorCategory: 'concept_confusion' };
      }
    }
    return { status: 'invalid', message: 'Unbekannter Antworttyp' };
  }
  function evalNumber(a, response) {
    const p = parseNumberDE(response);
    if (!p.ok) return { status: 'invalid', message: p.reason };
    let v = p.value; let unitNote = '';
    const expectedUnit = a.unit || '';
    if (p.unit !== null && p.unit !== expectedUnit) {
      if (quantityOf(p.unit) && quantityOf(p.unit) === quantityOf(expectedUnit)) {
        v = convert(v, p.unit, expectedUnit); unitNote = ' (Ich habe deine Angabe in ' + expectedUnit + ' umgerechnet.)';
      } else return { status: 'invalid', message: 'Die Einheit „' + p.unit + '“ passt hier nicht. Gesucht ist ' + (expectedUnit || 'eine Anzahl') + '.' };
    }
    const exact = Frac.of(a.value);
    const tol = a.tolerance ? Frac.of(a.tolerance) : F(0);
    if (v.sub(exact).abs().cmp(tol) <= 0) {
      const msg = tol.isZero() || v.eq(exact) ? 'Richtig!' : 'Richtig! (Genauer Wert: ' + exact.toDE(6) + ' ' + expectedUnit + ')';
      return { status: 'correct', message: msg + unitNote };
    }
    for (const m of a.misconceptions || []) {
      const mv = Frac.of(m.value), mt = m.tolerance ? Frac.of(m.tolerance) : tol;
      if (v.sub(mv).abs().cmp(mt) <= 0) return { status: 'wrong', message: m.msg + unitNote, errorCategory: m.cat || 'other' };
    }
    if (!exact.isZero() && v.eq(exact.neg())) return { status: 'wrong', message: 'Achte auf das Vorzeichen.' + unitNote, errorCategory: 'sign_error' };
    // off by a power of ten -> probably unit confusion
    for (const k of [10, 100, 1000, 60, 3600]) {
      if (!exact.isZero() && (v.eq(exact.mul(k)) || v.eq(exact.div(k)))) return { status: 'wrong', message: 'Fast – dein Ergebnis ist um den Faktor ' + k + ' daneben. Prüfe die Einheiten.' + unitNote, errorCategory: 'unit_confusion' };
    }
    if (a.roundTo != null && v.sub(exact).abs().cmp(F(1, 10 ** a.roundTo)) <= 0) return { status: 'wrong', message: 'Knapp daneben – runde auf ' + a.roundTo + ' Nachkommastelle(n).' + unitNote, errorCategory: 'rounding' };
    return { status: 'wrong', message: 'Leider falsch.' + unitNote, errorCategory: 'other' };
  }
  /** The canonical correct answer as display text (for answer keys and "show solution"). */
  function answerText(q) {
    const a = q.answer;
    switch (a.type) {
      case 'number': return Frac.of(a.value).toDE(a.displayDec != null ? a.displayDec : 6) + (a.unit ? ' ' + a.unit : '');
      case 'choice': return a.options.find(o => o.id === a.correct).text;
      case 'multi': return a.options.filter(o => a.correct.includes(o.id)).map(o => o.text).join('; ');
      case 'match': return a.rows.map(r => r.label + ': ' + a.columns.find(c => c.id === a.correct[r.id]).label).join('; ');
      case 'order': return a.correct.map(id => a.items.find(i => i.id === id).text).join(' → ');
      case 'expression': return a.target + ' = ' + (a.display || a.expected);
    }
    return '';
  }

  // ---------------------------------------------------------------- Templates, generation, validation
  const TEMPLATES = new Map();
  function registerTemplate(t) {
    for (const k of ['id', 'version', 'skillId', 'levels', 'params', 'build', 'verify', 'canonical', 'doc']) if (t[k] == null) throw new Error('Template ' + t.id + ' fehlt ' + k);
    TEMPLATES.set(t.id, t);
  }
  /** Structural validation every published question must pass. */
  function checkQuestion(q) {
    const errs = [];
    if (!q.prompt) errs.push('prompt');
    if (!Array.isArray(q.hints) || q.hints.length !== 3 || q.hints.some(h => !h)) errs.push('hints');
    if (!q.solution) errs.push('solution'); if (!q.alt) errs.push('alt');
    const a = q.answer;
    if (!a) errs.push('answer');
    else if (a.type === 'number') { try { Frac.of(a.value); } catch (e) { errs.push('value'); } }
    else if (a.type === 'choice') { if (!a.options.some(o => o.id === a.correct)) errs.push('correct'); if (new Set(a.options.map(o => o.text)).size !== a.options.length) errs.push('duplicate options'); }
    else if (a.type === 'multi') { if (!a.correct.length || !a.correct.every(c => a.options.some(o => o.id === c))) errs.push('correct'); if (new Set(a.options.map(o => o.text)).size !== a.options.length) errs.push('duplicate options'); }
    else if (a.type === 'match') { if (!a.rows.every(r => a.columns.some(c => c.id === a.correct[r.id]))) errs.push('correct'); }
    else if (a.type === 'order') { if (a.correct.length !== a.items.length) errs.push('order'); }
    else if (a.type === 'expression') { try { parseExpr(a.expected); } catch (e) { errs.push('expected'); } }
    else errs.push('type');
    return errs;
  }
  /**
   * generate(templateId, seed, level) -> question.
   * Deterministic: tries derived seeds k=0.. until params are valid, build succeeds,
   * the independent verify() agrees and structural checks pass.
   */
  function generate(templateId, seed, level) {
    const t = TEMPLATES.get(templateId); if (!t) throw new Error('Unbekannte Vorlage ' + templateId);
    if (!t.levels.includes(level)) level = t.levels.reduce((best, l) => Math.abs(l - level) < Math.abs(best - level) ? l : best, t.levels[0]);
    for (let k = 0; k < 60; k++) {
      const rng = makeRng(deriveSeed(seed, k));
      const params = t.params(rng, level); if (!params) continue;
      let q; try { q = t.build(params, level, rng); } catch (e) { continue; }
      if (!q) continue;
      q.templateId = t.id; q.templateVersion = t.version; q.skillId = t.skillId; q.seed = seed >>> 0; q.level = level; q.attemptIndex = k;
      q.signature = (hash32(t.id + '|' + t.version + '|' + t.canonical(params)) >>> 0).toString(16);
      q.id = t.id + '@' + t.version + '#' + (seed >>> 0) + ':L' + level;
      q.params = params;
      if (q.answer && q.answer.type === 'number' && q.answer.misconceptions) { // a "misconception" equal to the answer would mislabel a correct answer
        const seen = new Set();
        q.answer.misconceptions = q.answer.misconceptions.filter(m => { const v = Frac.of(m.value); const key = v.toString(); if (v.eq(Frac.of(q.answer.value)) || seen.has(key)) return false; seen.add(key); return true; });
      }
      if (checkQuestion(q).length) continue;
      if (!t.verify(params, q)) continue;
      q.validated = true;
      return q;
    }
    throw new Error('Keine gültige Aufgabe erzeugt für ' + templateId + ' seed ' + seed);
  }
  function templatesForSkill(skillId) { return [...TEMPLATES.values()].filter(t => t.skillId === skillId); }
  /**
   * makeSession(skillIds, level, n, sessionSeed) -> list of {templateId, seed, level} specs (store these only).
   * No two questions with equal signature; families rotate.
   */
  function makeSession(skillIds, level, n, sessionSeed, levelMix) {
    const rng = makeRng(sessionSeed >>> 0);
    const pool = skillIds.flatMap(s => templatesForSkill(s));
    if (!pool.length) throw new Error('Keine Aufgaben für diese Auswahl');
    const out = [], sigs = new Set(); let tries = 0;
    let order = rng.shuffle(pool);
    while (out.length < n && tries < n * 40) {
      const t = order[(out.length + tries) % order.length];
      const lv = levelMix ? levelMix[out.length % levelMix.length] : level;
      const lvl = t.levels.includes(lv) ? lv : t.levels.reduce((b, l) => Math.abs(l - lv) < Math.abs(b - lv) ? l : b, t.levels[0]);
      const seed = deriveSeed(sessionSeed, 1000 + tries + out.length * 7919);
      tries++;
      let q; try { q = generate(t.id, seed, lvl); } catch (e) { continue; }
      if (sigs.has(q.signature)) continue;
      sigs.add(q.signature); out.push({ templateId: t.id, templateVersion: t.version, seed, level: lvl, signature: q.signature });
      if (out.length % order.length === 0) order = rng.shuffle(pool);
    }
    return out;
  }
  function fromSpec(spec) { return generate(spec.templateId, spec.seed, spec.level); }

  // ---------------------------------------------------------------- Progress (pure)
  function emptySkillProgress() { return { attempts: 0, correct: 0, firstTries: 0, firstCorrect: 0, hintsUsed: 0, lastPractised: null, nextReview: null, errors: {} }; }
  /** attempt = {skillId, correct, firstTry, hintsUsed, errorCategory, at(ISO)} */
  function recordAttempt(progress, attempt) {
    const p = Object.assign({}, progress);
    const s = Object.assign(emptySkillProgress(), p[attempt.skillId] || {}); s.errors = Object.assign({}, s.errors);
    s.attempts++; if (attempt.correct) s.correct++;
    if (attempt.firstTry) { s.firstTries++; if (attempt.correct) s.firstCorrect++; }
    s.hintsUsed += attempt.hintsUsed || 0;
    if (!attempt.correct && attempt.errorCategory) s.errors[attempt.errorCategory] = (s.errors[attempt.errorCategory] || 0) + 1;
    s.lastPractised = attempt.at;
    const acc = s.firstTries ? s.firstCorrect / s.firstTries : 0;
    const days = s.firstTries < 5 ? 1 : acc >= 0.9 ? 7 : acc >= 0.7 ? 3 : 1; // provisional, see docs/adaptive-rules.md
    s.nextReview = new Date(new Date(attempt.at).getTime() + days * 86400000).toISOString();
    p[attempt.skillId] = s; return p;
  }
  function masteryLabel(s) {
    if (!s || !s.firstTries) return 'neu';
    const acc = s.firstCorrect / s.firstTries;
    if (s.firstTries >= 8 && acc >= 0.85) return 'sicher';
    if (s.firstTries >= 4 && acc >= 0.6) return 'auf gutem Weg';
    return 'in Arbeit';
  }
  /** Level suggestion for "Automatisch" (provisional rule; never from a single answer). */
  function recommendLevel(s) {
    if (!s || s.firstTries < 4) return 1;
    const acc = s.firstCorrect / s.firstTries;
    if (s.firstTries >= 12 && acc >= 0.9) return 4;
    if (acc >= 0.8) return 3;
    if (acc >= 0.6) return 2;
    return 1;
  }

  // ---------------------------------------------------------------- SVG helpers (pure strings)
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  /**
   * s-t diagram. opts: {tMax, tStep, tLabel, yMax, yStep, yLabel, curves:[{fn(t)->y, color?}], width, height, grid, tickLabelsEvery, title}
   * fn is a numeric function only for drawing; the exact answer never depends on pixels.
   */
  function plotSVG(o) {
    const W = o.width || 520, H = o.height || 230, L = 46, R = 34, T = 18, B = 30;
    const pw = W - L - R, ph = H - T - B;
    const X = t => L + (t / o.tMax) * pw;
    const Y = y => T + ph / 2 - (y / o.yMax) * (ph / 2);
    let g = '';
    if (o.grid !== false) {
      for (let t = 0; t <= o.tMax + 1e-9; t += o.tStep) g += `<line x1="${X(t).toFixed(1)}" y1="${T}" x2="${X(t).toFixed(1)}" y2="${T + ph}" class="grid"/>`;
      for (let y = -o.yMax; y <= o.yMax + 1e-9; y += o.yStep) g += `<line x1="${L}" y1="${Y(y).toFixed(1)}" x2="${L + pw}" y2="${Y(y).toFixed(1)}" class="grid"/>`;
    }
    let ax = `<line x1="${L}" y1="${Y(0)}" x2="${L + pw + 14}" y2="${Y(0)}" class="axis" marker-end="url(#arr)"/>` +
      `<line x1="${L}" y1="${T + ph + 4}" x2="${L}" y2="${T - 10}" class="axis" marker-end="url(#arr)"/>`;
    if (o.tickLabels !== false) {
      const every = o.tickLabelsEvery || 1; let i = 0;
      for (let t = o.tStep; t <= o.tMax + 1e-9; t += o.tStep) { i++; if (i % every) continue; ax += `<text x="${X(t).toFixed(1)}" y="${Y(0) + 13}" class="tick" text-anchor="middle">${esc(o.fmtT ? o.fmtT(t) : String(Math.round(t * 1000) / 1000).replace('.', ','))}</text>`; }
      for (let y = o.yStep; y <= o.yMax + 1e-9; y += o.yStep) { ax += `<text x="${L - 5}" y="${Y(y) + 4}" class="tick" text-anchor="end">${String(y).replace('.', ',')}</text><text x="${L - 5}" y="${Y(-y) + 4}" class="tick" text-anchor="end">−${String(y).replace('.', ',')}</text>`; }
    }
    ax += `<text x="${L + pw + 16}" y="${Y(0) - 6}" class="lbl" text-anchor="end">${esc(o.tLabel || 't')}</text><text x="${L + 6}" y="${T - 4}" class="lbl">${esc(o.yLabel || 's')}</text>`;
    let cv = '';
    for (const c of o.curves || []) {
      const N = c.samples || 600; let d = '';
      for (let i = 0; i <= N; i++) { const t = (i / N) * (c.tEnd || o.tMax); const y = Math.max(-o.yMax * 1.05, Math.min(o.yMax * 1.05, c.fn(t))); d += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(y).toFixed(1); }
      cv += `<path d="${d}" class="curve${c.cls ? ' ' + c.cls : ''}"/>`;
    }
    if (o.caption) ax += `<text x="${L + pw}" y="${T + 2}" class="cap" text-anchor="end">${esc(o.caption)}</text>`;
    const title = o.title ? `<title>${esc(o.title)}</title>` : '';
    return `<svg viewBox="0 0 ${W} ${H}" class="plot" role="img" aria-label="${esc(o.title || 'Diagramm')}" xmlns="http://www.w3.org/2000/svg">${title}<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>${g}${ax}${cv}</svg>`;
  }

  // ---------------------------------------------------------------- template helpers
  /**
   * Build a single-choice answer. correct: text; distractors: [text | {text, msg, cat, figure}].
   * Options are shuffled deterministically with rng; ids are a,b,c,...
   */
  function choice(rng, correct, distractors, nOpts) {
    const ds = distractors.map(d => (typeof d === 'string' ? { text: d } : d)).filter(d => d.text !== (correct.text || correct));
    const uniq = []; const seen = new Set([correct.text || correct]);
    for (const d of ds) if (!seen.has(d.text)) { seen.add(d.text); uniq.push(d); }
    const chosen = rng.sample(uniq, Math.min((nOpts || 4) - 1, uniq.length));
    const c = typeof correct === 'string' ? { text: correct } : correct;
    const all = rng.shuffle([Object.assign({ _ok: true }, c), ...chosen]);
    const options = [], feedback = {}; let cid = null;
    all.forEach((o, i) => {
      const id = 'abcdefgh'[i];
      const opt = { id, text: o.text }; if (o.figure) opt.figure = o.figure;
      options.push(opt);
      if (o._ok) cid = id; else if (o.msg) feedback[id] = { msg: o.msg, cat: o.cat || 'concept_confusion' };
    });
    return { type: 'choice', options, correct: cid, feedback };
  }
  /** multi-select: items [{text, ok:boolean}] */
  function multi(rng, items) {
    const all = rng.shuffle(items);
    const options = all.map((o, i) => ({ id: 'abcdefgh'[i], text: o.text }));
    return { type: 'multi', options, correct: options.filter((o, i) => all[i].ok).map(o => o.id) };
  }
  function frac(a, b) { return '[[frac:' + a + '|' + b + ']]'; }

  // ---------------------------------------------------------------- exports
  const api = {
    mulberry32, hash32, deriveSeed, makeRng, Frac, F, UNITS, normUnit, quantityOf, convert, parseNumberDE,
    parseExpr, evalAst, equivalent, monomialKey, evaluate, answerText, ERROR_CATEGORIES,
    TEMPLATES, registerTemplate, templatesForSkill, generate, checkQuestion, makeSession, fromSpec,
    emptySkillProgress, recordAttempt, masteryLabel, recommendLevel, plotSVG, esc, choice, multi, frac,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PhysikEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
