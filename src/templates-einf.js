/*
 * Kapitel 1 — Einführung in die Physik (Teilgebiete, physikalische Größen, Einheiten umrechnen).
 * All exercises are original. Data is general physics knowledge, not copied from a textbook.
 */
(function (root) {
  'use strict';
  const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.PhysikEngine;
  const { F, Frac, choice, frac } = E;

  // ------------------------------------------------------------ Teilgebiete
  const AREAS = {
    'Mechanik': ['Ein Fahrrad bremst vor der Ampel ab.', 'Ein Ball fällt vom Tisch auf den Boden.', 'Ein Kran hebt eine schwere Last an.', 'Ein Schlitten rutscht einen Hang hinunter.'],
    'Elektrizitätslehre': ['Eine Lampe leuchtet, wenn man den Schalter schließt.', 'Ein Handy-Akku wird aufgeladen.', 'Eine Sicherung unterbricht den Stromkreis.'],
    'Magnetismus': ['Eine Kompassnadel zeigt nach Norden.', 'Ein Magnet hält einen Zettel am Kühlschrank.', 'Ein Magnet zieht Büroklammern aus Eisen an.'],
    'Optik': ['Du siehst dich in einem Spiegel.', 'Nach einem Regenschauer entsteht ein Regenbogen.', 'Eine Lupe lässt eine Briefmarke größer erscheinen.', 'Hinter einem Baum entsteht ein Schatten.'],
    'Akustik': ['Eine Gitarrensaite erzeugt einen Ton.', 'In den Bergen hörst du ein Echo.', 'Eine Stimmgabel klingt nach dem Anschlagen.'],
    'Wärmelehre': ['Ein Eiswürfel schmilzt in der Sonne.', 'Ein Thermometer zeigt Fieber an.', 'Eine Pfütze trocknet in der Sonne aus.'],
    'Astronomie': ['Der Mond zeigt im Lauf eines Monats verschiedene Phasen.', 'Die Erde umrundet in einem Jahr die Sonne.', 'Am Nachthimmel sieht man den Polarstern.'],
  };
  const AREA_NAMES = Object.keys(AREAS);
  const AREA_HINT = {
    'Mechanik': 'Bewegungen und Kräfte', 'Elektrizitätslehre': 'elektrischer Strom und Stromkreise', 'Magnetismus': 'Magnete und ihre Wirkung',
    'Optik': 'Licht, Spiegel, Linsen, Schatten', 'Akustik': 'Schall: Erzeugung, Übertragung, Empfang', 'Wärmelehre': 'Temperatur und Wärme',
    'Astronomie': 'Himmelskörper wie Sonne, Mond und Sterne',
  };
  function areaOf(text) { for (const a of AREA_NAMES) if (AREAS[a].includes(text)) return a; return null; }

  E.registerTemplate({
    id: 'einf.teilgebiete.zuordnen', version: 1, skillId: 'einf.teilgebiete', levels: [1, 2, 3],
    doc: 'Phenomenon -> sub-field. L1: 3 options, clearly different fields. L2: 4 options. L3: 5 options incl. neighbouring fields (Elektrizität/Magnetismus, Optik/Astronomie). Misconception: field chosen by object, not by phenomenon.',
    params(rng, level) { const area = rng.pick(AREA_NAMES); return { area, i: rng.int(0, AREAS[area].length - 1) }; },
    canonical: p => p.area + p.i,
    build(p, level, rng) {
      const text = AREAS[p.area][p.i];
      const near = { 'Elektrizitätslehre': 'Magnetismus', 'Magnetismus': 'Elektrizitätslehre', 'Optik': 'Astronomie', 'Astronomie': 'Optik', 'Akustik': 'Mechanik', 'Mechanik': 'Akustik', 'Wärmelehre': 'Astronomie' };
      let ds = AREA_NAMES.filter(a => a !== p.area);
      if (level === 3) ds = [near[p.area], ...rng.shuffle(ds.filter(a => a !== near[p.area]))];
      const n = level === 1 ? 3 : level === 2 ? 4 : 5;
      const dsel = level === 3 ? ds.slice(0, n - 1) : ds;
      const answer = choice(rng, p.area, dsel.map(a => ({ text: a, msg: a + ' beschäftigt sich mit: ' + AREA_HINT[a] + '. Passt das zu dem Vorgang?' })), n);
      return {
        prompt: 'Zu welchem Teilgebiet der Physik gehört dieser Vorgang?\n**„' + text + '“**',
        answer,
        hints: ['Überlege: Worum geht es bei dem Vorgang hauptsächlich – um Bewegung, Strom, Magnete, Licht, Schall, Wärme oder Himmelskörper?',
          'Lies jedes Teilgebiet und frage dich, womit es sich beschäftigt. Streiche, was gar nicht passt.',
          'Der Vorgang hat mit „' + AREA_HINT[p.area] + '“ zu tun.'],
        solution: 'Der Vorgang „' + text + '“ gehört zur **' + p.area + '**, denn die ' + p.area + ' beschäftigt sich mit ' + AREA_HINT[p.area] + '.',
        alt: 'Merkhilfe: Frage nicht „Welcher Gegenstand?“, sondern „Was passiert physikalisch?“. Hier passiert etwas mit ' + AREA_HINT[p.area] + '.',
      };
    },
    verify(p, q) { const c = q.answer.options.find(o => o.id === q.answer.correct).text; return areaOf(AREAS[p.area][p.i]) === c && q.answer.options.filter(o => o.text === c).length === 1; },
  });

  E.registerTemplate({
    id: 'einf.teilgebiete.beispiel', version: 1, skillId: 'einf.teilgebiete', levels: [1, 2, 3, 4],
    doc: 'Reverse direction: sub-field -> matching example. L1-L3: pick the example that fits (3/4/5 options). L4: pick the example that does NOT fit (negation).',
    params(rng, level) { return { area: rng.pick(AREA_NAMES), k: rng.int(0, 99) }; },
    canonical: p => p.area + p.k,
    build(p, level, rng) {
      const others = AREA_NAMES.filter(a => a !== p.area).flatMap(a => AREAS[a]);
      if (level === 4) {
        const own = rng.sample(AREAS[p.area], Math.min(3, AREAS[p.area].length));
        const odd = rng.pick(others);
        const answer = choice(rng, odd, own.map(t => ({ text: t, msg: 'Dieser Vorgang gehört doch zur ' + p.area + '.' })), own.length + 1);
        return {
          prompt: 'Welcher Vorgang gehört **nicht** zur ' + p.area + '?', answer,
          hints: ['Die ' + p.area + ' beschäftigt sich mit ' + AREA_HINT[p.area] + '.', 'Prüfe jeden Vorgang einzeln: Hat er damit zu tun?', 'Genau ein Vorgang passt nicht. Zu welchem anderen Teilgebiet gehört er?'],
          solution: '„' + odd + '“ gehört zur ' + areaOf(odd) + ', nicht zur ' + p.area + '.',
          alt: 'Bei „nicht“-Fragen hilft es, alle passenden Vorgänge abzuhaken. Übrig bleibt die Antwort.',
        };
      }
      const correct = rng.pick(AREAS[p.area]);
      const n = level + 2;
      const answer = choice(rng, correct, others.map(t => ({ text: t, msg: 'Dieser Vorgang gehört zur ' + areaOf(t) + '.' })), n);
      return {
        prompt: 'Welcher Vorgang ist ein Beispiel für die **' + p.area + '**?', answer,
        hints: ['Womit beschäftigt sich die ' + p.area + '?', 'Die ' + p.area + ' beschäftigt sich mit ' + AREA_HINT[p.area] + '. Suche den passenden Vorgang.', 'Streiche alle Vorgänge, bei denen es um etwas anderes geht.'],
        solution: '„' + correct + '“ ist ein Beispiel für die ' + p.area + ' (' + AREA_HINT[p.area] + ').',
        alt: 'Stell dir vor, du müsstest den Vorgang untersuchen: Was würdest du messen? Das verrät das Teilgebiet.',
      };
    },
    verify(p, q) {
      const c = q.answer.options.find(o => o.id === q.answer.correct).text;
      const wrong = q.answer.options.filter(o => o.id !== q.answer.correct).map(o => areaOf(o.text));
      if (q.level === 4) return areaOf(c) !== p.area && wrong.every(a => a === p.area);
      return areaOf(c) === p.area && wrong.every(a => a !== p.area);
    },
  });

  // ------------------------------------------------------------ Größen, Einheiten, Messgeräte
  const QTY = [
    { g: 'Länge', sym: 'l', unit: 'Meter (m)', tool: 'Maßband oder Lineal', ex: 'Die Tafel ist 3 m breit.' },
    { g: 'Zeit', sym: 't', unit: 'Sekunde (s)', tool: 'Stoppuhr', ex: 'Der Lauf dauert 12 s.' },
    { g: 'Masse', sym: 'm', unit: 'Kilogramm (kg)', tool: 'Waage', ex: 'Der Apfel hat eine Masse von 150 g.' },
    { g: 'Temperatur', sym: 'ϑ', unit: 'Grad Celsius (°C)', tool: 'Thermometer', ex: 'Im Zimmer sind es 21 °C.' },
    { g: 'Volumen', sym: 'V', unit: 'Liter (l)', tool: 'Messzylinder', ex: 'In der Flasche sind 0,5 l Wasser.' },
    { g: 'Frequenz', sym: 'f', unit: 'Hertz (Hz)', tool: 'Oszilloskop (Schwingungsbild auswerten)', ex: 'Die Stimmgabel schwingt mit 440 Hz.' },
  ];
  const WRONG_EX = [ // statements with a unit that does not fit the quantity (original sentences)
    'Der Schulweg ist 2 kg lang.', 'Die Pause dauert 15 m.', 'Die Schultasche hat eine Masse von 6 s.', 'Das Wasser ist 30 Hz warm.', 'In den Topf passen 3 °C Suppe.', 'Die Saite schwingt mit 200 l.',
  ];

  E.registerTemplate({
    id: 'einf.groessen.zuordnen', version: 1, skillId: 'einf.groessen', levels: [1, 2, 3, 4],
    doc: 'Quantity <-> unit <-> measuring device. L1: unit of a quantity (3 opts). L2: measuring device (4 opts). L3: match table quantity->unit (3 rows). L4: spot the statement with a wrong unit (misconception: number without fitting unit).',
    params(rng, level) { return { i: rng.int(0, QTY.length - 1), j: rng.int(0, 999) }; },
    canonical: p => p.i + ':' + p.j,
    build(p, level, rng) {
      const q = QTY[p.i];
      const common = {
        alt: 'Eine physikalische Größe besteht immer aus **Zahlenwert und Einheit**, z. B. 3 m. Zum Messen brauchst du ein Messgerät.',
      };
      if (level === 1) return Object.assign({
        prompt: 'In welcher Einheit misst man die **' + q.g + '**?',
        answer: choice(rng, q.unit, QTY.filter(x => x !== q).map(x => ({ text: x.unit, msg: x.unit + ' ist die Einheit der ' + x.g + '.' })), 3),
        hints: ['Denke an ein Beispiel aus dem Alltag, z. B.: „' + q.ex + '“', 'Welche Einheit steht in dem Beispiel hinter der Zahl?', 'Die Grundeinheit der ' + q.g + ' ist ' + q.unit.split(' ')[0] + '.'],
        solution: 'Die ' + q.g + ' wird in **' + q.unit + '** angegeben. Beispiel: ' + q.ex,
      }, common);
      if (level === 2) return Object.assign({
        prompt: 'Mit welchem Messgerät bestimmt man die **' + q.g + '**?',
        answer: choice(rng, q.tool, QTY.filter(x => x !== q).map(x => ({ text: x.tool, msg: 'Damit misst man die ' + x.g + '.' })), 4),
        hints: ['Stell dir vor, du sollst die ' + q.g + ' im Experiment messen.', 'Welches Gerät zeigt eine Zahl in der Einheit ' + q.unit + ' an?', 'Beispiel: „' + q.ex + '“ – womit hat man das gemessen?'],
        solution: 'Die ' + q.g + ' misst man mit: **' + q.tool + '**.',
      }, common);
      if (level === 3) {
        const rows = rng.sample(QTY, 3);
        const cols = rng.shuffle(rows.concat(rng.sample(QTY.filter(x => !rows.includes(x)), 1)));
        return Object.assign({
          prompt: 'Ordne jeder Größe ihre Einheit zu.',
          answer: { type: 'match', rows: rows.map((r, k) => ({ id: 'r' + k, label: r.g })), columns: cols.map((c, k) => ({ id: 'c' + k, label: c.unit })),
            correct: Object.fromEntries(rows.map((r, k) => ['r' + k, 'c' + cols.indexOf(r)])) },
          hints: ['Eine Einheit bleibt übrig – lass dich davon nicht verwirren.', 'Beginne mit der Größe, bei der du dir am sichersten bist.', 'Denke an Beispiele: „' + rows[0].ex + '“'],
          solution: rows.map(r => r.g + ' → ' + r.unit).join('; '),
        }, common, { _rows: rows.map(r => r.g) });
      }
      // level 4: spot the error
      const okStatements = rng.sample(QTY.filter(x => x !== q), 3).map(x => x.ex);
      const wrong = WRONG_EX[p.i];
      return Object.assign({
        prompt: 'In welchem Satz passt die **Einheit nicht** zur Größe?',
        answer: choice(rng, wrong, okStatements.map(t => ({ text: t, msg: 'Hier passt die Einheit zur Größe.' })), 4),
        hints: ['Lies jeden Satz: Welche Größe ist gemeint (Länge, Zeit, Masse, …)?', 'Prüfe dann: Gehört die Einheit zu dieser Größe?', 'Eine Länge misst man z. B. nicht in kg und eine Zeit nicht in m.'],
        solution: 'Falsch ist: „' + wrong + '“ – die Einheit passt nicht zur gemeinten Größe.',
      }, common);
    },
    verify(p, q) {
      const a = q.answer; const t = (id) => a.options.find(o => o.id === id).text;
      if (q.level === 1) return t(a.correct) === QTY[p.i].unit;
      if (q.level === 2) return t(a.correct) === QTY[p.i].tool;
      if (q.level === 3) return a.rows.every(r => { const qq = QTY.find(x => x.g === r.label); return a.columns.find(c => c.id === a.correct[r.id]).label === qq.unit; });
      return t(a.correct) === WRONG_EX[p.i] && a.options.every(o => o.id === a.correct || QTY.some(x => x.ex === o.text));
    },
  });

  // ------------------------------------------------------------ Einheiten umrechnen
  // Independent verification table: exponent of ten (or factor) to base unit, written separately from engine.UNITS.
  const FACT = { mm: [1, 1000], cm: [1, 100], dm: [1, 10], m: [1, 1], km: [1000, 1], mg: [1, 1000000], g: [1, 1000], kg: [1, 1], t: [1000, 1], ms: [1, 1000], s: [1, 1], min: [60, 1], h: [3600, 1] };
  const PAIRS = {
    1: [['m', 'cm'], ['km', 'm'], ['kg', 'g'], ['min', 's'], ['s', 'ms'], ['cm', 'mm'], ['h', 'min']],
    2: [['cm', 'm'], ['g', 'kg'], ['ms', 's'], ['m', 'km'], ['mm', 'cm'], ['s', 'min']],
    3: [['km', 'cm'], ['h', 's'], ['mm', 'm'], ['t', 'g'], ['mg', 'g'], ['ms', 'min']],
  };
  function nice(rng, from, to, level) {
    // value so that the result is "schoolfriendly": integer or at most 3 decimals
    const cands = level === 1 ? [rng.int(2, 12), rng.int(2, 9) * 5] : level === 2 ? [rng.int(1, 9) * 50, rng.int(11, 99) * 10, rng.int(2, 40) * 25, rng.int(1, 9) * 30] : [F(rng.int(11, 95), 10), F(rng.int(2, 19), 4), rng.int(2, 9) * 250];
    return Frac.of(rng.pick(cands));
  }
  E.registerTemplate({
    id: 'einf.umrechnen.einheit', version: 1, skillId: 'einf.umrechnen', levels: [1, 2, 3, 4],
    doc: 'Unit conversion with exact fractions. L1: neighbouring units, into the smaller unit (result gets bigger). L2: into the bigger unit (result gets smaller, decimals). L3: two prefix steps or time units (h->s), decimal inputs. L4: mixed quantities like "2 min 15 s = ? s" or "1,2 km + 350 m = ? m". Misconceptions: wrong direction (multiply vs divide), factor 10 vs 100, time is not decimal (1 min = 60 s, not 100 s).',
    params(rng, level) {
      if (level === 4) {
        const kind = rng.pick(['time', 'len', 'mass']);
        if (kind === 'time') return { kind, a: rng.int(1, 9), b: rng.int(5, 55) };
        if (kind === 'len') return { kind, a: F(rng.int(11, 49), 10).toString(), b: rng.int(1, 9) * 50 };
        return { kind, a: rng.int(1, 4), b: rng.int(1, 19) * 50 };
      }
      const [from, to] = rng.pick(PAIRS[level]);
      const v = nice(rng, from, to, level);
      const res = E.convert(v, from, to);
      if (!res.isTerminating(3) || res.cmp(1000000) > 0) return null;
      return { from, to, v: v.toString() };
    },
    canonical: p => JSON.stringify(p),
    build(p, level) {
      if (level === 4) {
        let prompt, value, unit, sol, wrongV;
        if (p.kind === 'time') { prompt = p.a + ' min ' + p.b + ' s = ? s'; value = F(p.a * 60 + p.b); unit = 's'; sol = p.a + ' min = ' + p.a * 60 + ' s, dazu ' + p.b + ' s ergibt ' + (p.a * 60 + p.b) + ' s.'; wrongV = F(p.a * 100 + p.b); }
        else if (p.kind === 'len') { const a = F(p.a); prompt = a.toDE() + ' km + ' + p.b + ' m = ? m'; value = a.mul(1000).add(p.b); unit = 'm'; sol = a.toDE() + ' km = ' + a.mul(1000).toDE() + ' m, plus ' + p.b + ' m ergibt ' + value.toDE() + ' m.'; wrongV = a.add(p.b); }
        else { prompt = p.a + ' kg + ' + p.b + ' g = ? g'; value = F(p.a * 1000 + p.b); unit = 'g'; sol = p.a + ' kg = ' + p.a * 1000 + ' g, plus ' + p.b + ' g ergibt ' + value.toDE() + ' g.'; wrongV = F(p.a + p.b); }
        return {
          prompt: 'Rechne um und fasse zusammen:\n**' + prompt + '**',
          answer: { type: 'number', value: value.toString(), unit, misconceptions: [{ value: wrongV.toString(), msg: p.kind === 'time' ? 'Achtung: 1 min hat 60 s, nicht 100 s.' : 'Du hast verschiedene Einheiten addiert. Rechne zuerst alles in dieselbe Einheit um.', cat: 'unit_confusion' }] },
          hints: ['Du kannst nur Werte mit **gleicher Einheit** addieren.', 'Rechne zuerst den ersten Wert in ' + unit + ' um.', 'Addiere danach den zweiten Wert.'],
          solution: sol,
          alt: 'Stell dir eine Stoppuhr, ein Maßband oder eine Waage vor, die nur in ' + unit + ' anzeigt. Was würde sie anzeigen?',
        };
      }
      const v = F(p.v), res = E.convert(v, p.from, p.to);
      const factorUp = E.convert(1, p.from, p.to); // how many "to" in one "from"
      const bigger = factorUp.cmp(1) > 0;
      const fTxt = bigger ? factorUp.toDE() : F(1).div(factorUp).toDE();
      const wrongDir = v.div(factorUp); // multiplied/divided in the wrong direction
      return {
        prompt: 'Rechne um: **' + v.toDE() + ' ' + p.from + ' = ? ' + p.to + '**',
        answer: { type: 'number', value: res.toString(), unit: p.to, misconceptions: [{ value: wrongDir.toString(), msg: 'Falsche Richtung: Beim Umrechnen in die ' + (bigger ? 'kleinere Einheit wird die Zahl größer.' : 'größere Einheit wird die Zahl kleiner.'), cat: 'unit_confusion' }] },
        hints: ['Wie viele ' + p.to + ' passen in 1 ' + p.from + '? Oder umgekehrt?',
          bigger ? 'Du rechnest in eine **kleinere** Einheit um, also wird die Zahl größer: mal ' + fTxt + '.' : 'Du rechnest in eine **größere** Einheit um, also wird die Zahl kleiner: geteilt durch ' + fTxt + '.',
          bigger ? v.toDE() + ' · ' + fTxt + ' = ?' : v.toDE() + ' : ' + fTxt + ' = ?'],
        solution: (bigger ? '1 ' + p.from + ' = ' + fTxt + ' ' + p.to + ', also ' + v.toDE() + ' ' + p.from + ' = ' + v.toDE() + ' · ' + fTxt : '1 ' + p.to + ' = ' + fTxt + ' ' + p.from + ', also ' + v.toDE() + ' ' + p.from + ' = ' + v.toDE() + ' : ' + fTxt) + ' ' + p.to + ' = **' + res.toDE() + ' ' + p.to + '**.',
        alt: 'Kontrolle mit dem Gefühl: Eine kleinere Einheit braucht man öfter, also muss die Zahl größer werden – und umgekehrt.',
      };
    },
    verify(p, q) {
      if (p.kind) {
        const exp = p.kind === 'time' ? F(p.a * 60 + p.b) : p.kind === 'len' ? F(p.a).mul(1000).add(p.b) : F(p.a * 1000 + p.b);
        return F(q.answer.value).eq(exp);
      }
      const [an, ad] = FACT[p.from], [bn, bd] = FACT[p.to];
      return F(q.answer.value).eq(F(p.v).mul(F(an, ad)).div(F(bn, bd)));
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
