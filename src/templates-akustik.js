/*
 * Kapitel 2 — Akustik: Schallerzeugung, Schwingungen, Frequenz, Schwingungsbilder, Ton/Klang/Geräusch/Knall, Schallwellen.
 * Content mapped from the student's class notes (Akustik, Schwingung, Frequenz f = n/t, f = 1/T, Oszilloskopbilder,
 * Ton/Klang/Geräusch/Knall, Schallwellen als Längswellen). All exercises are original.
 */
(function (root) {
  'use strict';
  const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.PhysikEngine;
  const { F, Frac, choice, multi, frac, plotSVG } = E;
  const TAU = 2 * Math.PI;
  const sine = (A, T) => t => A * Math.sin(TAU * t / T);

  // ------------------------------------------------------------ Schallerzeugung
  const SOURCES = [
    { q: 'einer Gitarre', a: 'die Saite' }, { q: 'einer Geige', a: 'die Saite' }, { q: 'einem Klavier', a: 'die Saite' },
    { q: 'einer Blockflöte', a: 'die Luftsäule im Rohr' }, { q: 'einer Orgelpfeife', a: 'die Luftsäule im Rohr' },
    { q: 'einer Stimmgabel', a: 'die beiden Metallzinken' }, { q: 'einer Trommel', a: 'das gespannte Fell' },
    { q: 'einem Lautsprecher', a: 'die Membran' }, { q: 'deiner Stimme', a: 'die Stimmbänder im Kehlkopf' },
    { q: 'einem Lineal, das über die Tischkante ragt', a: 'der überstehende Teil des Lineals' },
  ];
  const SRC_WRONG = [{ text: 'der Resonanzkörper aus Holz', msg: 'Der Körper verstärkt den Schall nur – er ist nicht die eigentliche Schallquelle.' },
    { text: 'die Hand, die das Instrument hält', msg: 'Die Hand schwingt nicht. Schall entsteht, wenn etwas schwingt.' },
    { text: 'nichts – Schall entsteht ohne Bewegung', msg: 'Damit Schall entsteht, muss immer etwas schwingen.' }];

  E.registerTemplate({
    id: 'ak.erzeugung.quelle', version: 1, skillId: 'ak.schallerzeugung', levels: [1, 2],
    doc: 'Which part vibrates in a sound source? L1: 3 options. L2: 4 options incl. misconception distractors (resonance body, "nothing moves").',
    params(rng) { return { i: rng.int(0, SOURCES.length - 1), k: rng.int(0, 9) }; },
    canonical: p => p.i + ':' + p.k,
    build(p, level, rng) {
      const s = SOURCES[p.i];
      const others = [...new Set(SOURCES.filter(x => x.a !== s.a).map(x => x.a))].map(t => ({ text: t, msg: 'Das schwingt bei einer anderen Schallquelle.' }));
      const ds = level === 1 ? others : rng.shuffle(SRC_WRONG).slice(0, 2).concat(others);
      return {
        prompt: 'Was **schwingt**, wenn bei ' + s.q + ' ein Ton entsteht?',
        answer: choice(rng, s.a, level === 1 ? ds : [ds[0], ds[1], ...rng.shuffle(ds.slice(2))], level === 1 ? 3 : 4),
        hints: ['Grundregel aus dem Unterricht: Damit Schall entsteht, muss etwas **schwingen**.', 'Überlege, welcher Teil sich beim Spielen schnell hin- und herbewegt.', 'Bei Saiteninstrumenten schwingt die Saite, bei Blasinstrumenten die Luft im Rohr.'],
        solution: 'Bei ' + s.q + ' schwingt **' + s.a + '**. Diese Schwingung erzeugt den Schall.',
        alt: 'Du kannst es fühlen: Berühre vorsichtig eine klingende Stimmgabel oder deinen Hals beim Summen – du spürst die Schwingung.',
      };
    },
    verify(p, q) { return q.answer.options.find(o => o.id === q.answer.correct).text === SOURCES[p.i].a && q.answer.options.filter(o => SOURCES.some(s => s.q === SOURCES[p.i].q && s.a === o.text)).length === 1; },
  });

  // Lineal experiment: length / strength -> pitch / loudness (rule from the notes)
  const LINEAL = [
    { c: 'Der schwingende Teil des Lineals wird **länger** gemacht.', a: 'Der Ton wird tiefer.', why: 'Ein längerer schwingender Teil schwingt langsamer, also wird der Ton tiefer.' },
    { c: 'Der schwingende Teil des Lineals wird **kürzer** gemacht.', a: 'Der Ton wird höher.', why: 'Ein kürzerer schwingender Teil schwingt schneller, also wird der Ton höher.' },
    { c: 'Das Lineal wird **stärker** angeschlagen (gleiche Länge).', a: 'Der Ton wird lauter.', why: 'Stärkeres Anschlagen ergibt eine größere Amplitude, also wird der Ton lauter.' },
    { c: 'Das Lineal wird **schwächer** angeschlagen (gleiche Länge).', a: 'Der Ton wird leiser.', why: 'Schwächeres Anschlagen ergibt eine kleinere Amplitude, also wird der Ton leiser.' },
  ];
  const LINEAL_ANS = ['Der Ton wird tiefer.', 'Der Ton wird höher.', 'Der Ton wird lauter.', 'Der Ton wird leiser.'];
  E.registerTemplate({
    id: 'ak.erzeugung.lineal', version: 1, skillId: 'ak.schallerzeugung', levels: [2, 3],
    doc: 'Ruler-on-table experiment. L2: one change, predict pitch/loudness (4 opts). L3: same with "schwingt schneller/langsamer" reasoning asked: multi-select of true statements. Misconception: louder = higher.',
    params(rng) { return { i: rng.int(0, 3), k: rng.int(0, 9) }; },
    canonical: p => p.i + ':' + p.k,
    build(p, level, rng) {
      const L = LINEAL[p.i];
      const base = {
        hints: ['Erinnere dich an den Versuch mit dem Lineal an der Tischkante.', 'Die **Länge** des schwingenden Teils ändert die Tonhöhe, die **Stärke** des Anschlags die Lautstärke.', 'Kurz → schnelle Schwingung → hoher Ton. Starker Anschlag → große Amplitude → lauter Ton.'],
        solution: L.why,
        alt: 'Vergleich mit der Gitarre: Drückst du eine Saite am Griffbrett herunter, wird der schwingende Teil kürzer – der Ton wird höher.',
      };
      if (level === 2) return Object.assign({ prompt: 'Lineal-Versuch: ' + L.c + '\nWas hörst du?', answer: choice(rng, L.a, LINEAL_ANS.filter(x => x !== L.a).map(t => ({ text: t, msg: 'Überlege: Ändert sich hier die Tonhöhe oder die Lautstärke?' })), 4) }, base);
      const pitch = p.i < 2; const longer = p.i === 0, stronger = p.i === 2;
      const items = [
        { text: 'Die Schwingung wird ' + (pitch ? (longer ? 'langsamer' : 'schneller') : 'weder schneller noch langsamer') + '.', ok: true },
        { text: 'Die Schwingung wird ' + (pitch ? (longer ? 'schneller' : 'langsamer') : 'deutlich schneller') + '.', ok: false },
        { text: L.a, ok: true },
        { text: pitch ? 'Die Lautstärke ändert sich dadurch hauptsächlich.' : 'Der Ton wird dadurch ' + (stronger ? 'höher' : 'tiefer') + '.', ok: false },
        { text: pitch ? 'Die Frequenz ändert sich.' : 'Die Amplitude ändert sich.', ok: true },
      ];
      return Object.assign({ prompt: 'Lineal-Versuch: ' + L.c + '\nKreuze **alle** richtigen Aussagen an.', answer: multi(rng, items) }, base);
    },
    verify(p, q) { if (q.level === 2) return q.answer.options.find(o => o.id === q.answer.correct).text === LINEAL[p.i].a; return q.answer.correct.length === 3; },
  });

  const CHAINS = [
    ['Die Gitarrensaite schwingt.', 'Die Luftteilchen geben die Schwingung weiter.', 'Das Trommelfell im Ohr schwingt mit.', 'Wir nehmen einen Ton wahr.'],
    ['Die Membran des Lautsprechers schwingt.', 'Die Luft überträgt den Schall.', 'Das Trommelfell im Ohr schwingt mit.', 'Wir hören die Musik.'],
    ['Die Zinken der Stimmgabel schwingen.', 'Sie stoßen benachbarte Luftteilchen an.', 'Die Schwingung wird von Teilchen zu Teilchen weitergereicht.', 'Das Mikrofon empfängt den Schall.'],
  ];
  E.registerTemplate({
    id: 'ak.erzeugung.kette', version: 1, skillId: 'ak.schallerzeugung', levels: [3, 4],
    doc: 'Order the chain Schallerzeugung -> Schallübertragung -> Schallempfang. L3: 3 steps. L4: 4 steps.',
    params(rng) { return { i: rng.int(0, CHAINS.length - 1), k: rng.int(0, 9) }; },
    canonical: p => p.i + ':' + p.k,
    build(p, level, rng) {
      const steps = CHAINS[p.i].slice(0, level === 3 ? 3 : 4);
      const items = steps.map((t, k) => ({ id: 's' + k, text: t }));
      let shuffled = rng.shuffle(items); if (shuffled.every((x, k) => x.id === 's' + k)) shuffled = shuffled.slice(1).concat(shuffled[0]);
      return {
        prompt: 'Bringe die Schritte in die richtige Reihenfolge (Schallerzeugung → Schallübertragung → Schallempfang).',
        answer: { type: 'order', items: shuffled, correct: items.map(x => x.id) },
        hints: ['Jeder Schall braucht einen **Sender**, einen **Überträger** und einen **Empfänger**.', 'Am Anfang steht immer etwas, das schwingt (Schallerzeugung).', 'Dazwischen transportiert die Luft die Schwingung; am Ende steht der Empfänger.'],
        solution: steps.join(' → '),
        alt: 'Denke an eine Kette von Dominosteinen: Der erste Stein (die Schallquelle) stößt den nächsten an, bis der letzte (das Ohr) erreicht ist.',
      };
    },
    verify(p, q) { return q.answer.correct.map(id => q.answer.items.find(i => i.id === id).text).join('|') === CHAINS[p.i].slice(0, q.level === 3 ? 3 : 4).join('|'); },
  });

  // ------------------------------------------------------------ Begriffe
  const TERMS = [
    { t: 'Auslenkung', d: 'Abstand des schwingenden Körpers von der Mittellage' },
    { t: 'Amplitude', d: 'größte (maximale) Auslenkung' },
    { t: 'Schwingungsdauer (Periodendauer) T', d: 'Zeit für eine vollständige Schwingung' },
    { t: 'Frequenz f', d: 'Anzahl der Schwingungen pro Zeit' },
    { t: 'Mittellage (Ruhelage)', d: 'Lage, in der der Körper ohne Schwingung zur Ruhe kommt' },
    { t: 'Oszilloskop', d: 'Gerät zur Messung und Darstellung von Schwingungen' },
  ];
  E.registerTemplate({
    id: 'ak.begriffe.definition', version: 1, skillId: 'ak.begriffe', levels: [1, 2, 3],
    doc: 'Vocabulary of oscillations. L1: definition -> term (3 opts). L2: term -> definition (4 opts). L3: match 3 terms to definitions + one spare definition. Misconception: Auslenkung vs Amplitude; Periode vs Schwingungsdauer.',
    params(rng) { return { i: rng.int(0, TERMS.length - 1), k: rng.int(0, 99) }; },
    canonical: p => p.i + ':' + p.k,
    build(p, level, rng) {
      const x = TERMS[p.i];
      const base = { hints: ['Denke an das Massestück an der Schraubenfeder aus dem Unterricht.', 'Unterscheide: eine **Strecke** (Auslenkung, Amplitude), eine **Zeit** (Schwingungsdauer), eine **Anzahl pro Zeit** (Frequenz).', 'Amplitude = die *größte* Auslenkung. Periode = *eine volle* Schwingung.'],
        alt: 'Merksätze aus dem Heft: Die Amplitude bestimmt die Lautstärke, die Frequenz bestimmt die Tonhöhe.' };
      if (level === 1) return Object.assign({ prompt: 'Welcher Fachbegriff passt?\n**„' + x.d + '“**', answer: choice(rng, x.t, TERMS.filter(y => y !== x).map(y => ({ text: y.t, msg: y.t + ' bedeutet: ' + y.d + '.' })), 3), solution: x.t + ': ' + x.d + '.' }, base);
      if (level === 2) return Object.assign({ prompt: 'Was bedeutet der Begriff **' + x.t + '**?', answer: choice(rng, x.d, TERMS.filter(y => y !== x).map(y => ({ text: y.d, msg: 'Das ist die Bedeutung von „' + y.t + '“.' })), 4), solution: x.t + ': ' + x.d + '.' }, base);
      const rows = rng.sample(TERMS, 3); const cols = rng.shuffle(rows.concat(rng.sample(TERMS.filter(y => !rows.includes(y)), 1)));
      return Object.assign({ prompt: 'Ordne jedem Begriff die richtige Bedeutung zu.',
        answer: { type: 'match', rows: rows.map((r, k) => ({ id: 'r' + k, label: r.t })), columns: cols.map((c, k) => ({ id: 'c' + k, label: c.d })), correct: Object.fromEntries(rows.map((r, k) => ['r' + k, 'c' + cols.indexOf(r)])) },
        solution: rows.map(r => r.t + ': ' + r.d).join('; ') }, base);
    },
    verify(p, q) {
      const a = q.answer;
      if (a.type === 'match') return a.rows.every(r => TERMS.find(x => x.t === r.label).d === a.columns.find(c => c.id === a.correct[r.id]).label);
      const c = a.options.find(o => o.id === a.correct).text; return q.level === 1 ? c === TERMS[p.i].t : c === TERMS[p.i].d;
    },
  });

  E.registerTemplate({
    id: 'ak.begriffe.diagramm', version: 1, skillId: 'ak.begriffe', levels: [2, 3, 4],
    doc: 'Read amplitude / displacement from a generated s-t diagram (cm). L2: amplitude from graph. L3: displacement s at t = k·T/4 (values A, 0, -A). L4: amplitude from "Abstand höchster–tiefster Punkt" (misconception: forgetting to halve).',
    params(rng, level) { return { A: rng.int(1, 5), Tq: rng.pick([1, 2]), k: rng.int(1, 7) }; },
    canonical: p => JSON.stringify(p),
    build(p, level) {
      const T = 4 * p.Tq; // seconds, divisible by 4 so quarter points lie on grid lines
      const fig = plotSVG({ tMax: 2 * T, tStep: 1, tLabel: 't in s', yMax: 6, yStep: 1, yLabel: 's in cm', curves: [{ fn: sine(p.A, T) }], title: 'Schwingungsbild: Auslenkung s über der Zeit t' });
      if (level === 4) {
        const D = 2 * p.A;
        return { prompt: 'Bei einer Schwingung beträgt der Abstand zwischen dem **höchsten** und dem **tiefsten** Punkt ' + D + ' cm. Wie groß ist die Amplitude?',
          answer: { type: 'number', value: String(p.A), unit: 'cm', misconceptions: [{ value: String(D), msg: 'Die Amplitude wird von der **Mittellage** aus gemessen, nicht vom tiefsten Punkt.', cat: 'concept_confusion' }] },
          hints: ['Die Amplitude ist die größte Auslenkung – gemessen von der **Mittellage**.', 'Die Mittellage liegt genau in der Mitte zwischen höchstem und tiefstem Punkt.', 'Rechne: ' + D + ' cm : 2'],
          solution: 'Die Mittellage liegt in der Mitte. Amplitude = ' + D + ' cm : 2 = **' + p.A + ' cm**.',
          alt: 'Zeichne eine Skizze: Mittellage als waagerechte Linie, darüber und darunter je gleich weit der höchste und tiefste Punkt.' };
      }
      if (level === 2) return { prompt: 'Lies die **Amplitude** der Schwingung im Diagramm ab.', figure: fig,
        answer: { type: 'number', value: String(p.A), unit: 'cm', misconceptions: [{ value: String(2 * p.A), msg: 'Du hast vom tiefsten bis zum höchsten Punkt gemessen. Die Amplitude misst man ab der Mittellage (t-Achse).', cat: 'concept_confusion' }] },
        hints: ['Die Amplitude ist die **größte Auslenkung**.', 'Suche den höchsten Punkt der Kurve.', 'Lies an der s-Achse ab, wie weit er von der Mittellage (s = 0) entfernt ist.'],
        solution: 'Der höchste Punkt liegt bei s = ' + p.A + ' cm. Die Amplitude beträgt **' + p.A + ' cm**.',
        alt: 'Der tiefste Punkt liegt bei −' + p.A + ' cm. Auch sein Abstand zur Mittellage ist ' + p.A + ' cm.' };
      const tq = p.k * p.Tq; // time in s, multiple of T/4
      const phase = p.k % 4; const s = phase === 1 ? p.A : phase === 3 ? -p.A : 0;
      return { prompt: 'Lies die **Auslenkung** s zum Zeitpunkt t = ' + tq + ' s ab. (Unterhalb der Mittellage ist s negativ.)', figure: fig,
        answer: { type: 'number', value: String(s), unit: 'cm', misconceptions: s < 0 ? [{ value: String(-s), msg: 'Der Punkt liegt **unterhalb** der Mittellage – die Auslenkung ist negativ.', cat: 'sign_error' }] : [] },
        hints: ['Suche t = ' + tq + ' s auf der Zeitachse.', 'Gehe senkrecht nach oben oder unten bis zur Kurve.', 'Lies dort den Wert auf der s-Achse ab. Liegt der Punkt unter der Achse, ist s negativ.'],
        solution: 'Bei t = ' + tq + ' s liegt die Kurve bei s = **' + String(s).replace('-', '−') + ' cm**.',
        alt: 'Die Kurve braucht für eine Schwingung ' + T + ' s. Nach einem Viertel davon ist sie oben, nach der Hälfte in der Mitte, nach drei Vierteln unten.' };
    },
    verify(p, q) {
      const T = 4 * p.Tq; if (q.level !== 3) return F(q.answer.value).eq(p.A);
      const y = Math.round(p.A * Math.sin(TAU * (p.k * p.Tq) / T)); // independent numeric check
      return F(q.answer.value).eq(y === 0 ? 0 : y);
    },
  });

  // ------------------------------------------------------------ Frequenz rechnen
  // Time units are NOT tied to the level: every level mixes s, ms and min (feedback 2026-11-25).
  // Contexts are chosen from the resulting frequency, so a guitar string never swings at 10 Hz.
  const TU = { s: F(1), ms: F(1, 1000), min: F(60) };
  const UTV = { s: F(1), ms: F('0.001'), min: F(60) }; // second table for verify() (independent of TU)
  const plural = (n, one, many) => (Number(n) === 1 ? '1 ' + one : n + ' ' + many);
  const secs = (t, unit) => F(t).mul(TU[unit]);
  function objectFor(rng, f) {
    const x = f.toNumber(); let pool;
    if (x < 0.2) pool = ['Ein sehr langes Pendel (z. B. in einem Museum)'];
    else if (x < 1) pool = ['Eine Schaukel', 'Ein Fadenpendel', 'Ein Körper an einer Schraubenfeder'];
    else if (x < 2) pool = ['Ein Fadenpendel', 'Ein Körper an einer Schraubenfeder'];
    else if (x < 5) pool = ['Ein Körper an einer Schraubenfeder', 'Ein Lineal an der Tischkante'];
    else if (x < 20) pool = ['Ein Lineal an der Tischkante'];
    else if (x < 60) pool = ['Ein Lineal an der Tischkante', 'Eine Lautsprechermembran', 'Die Luft in einer Orgelpfeife'];
    else if (x < 100) pool = ['Eine Lautsprechermembran', 'Eine Gitarrensaite', 'Die Luft in einer Orgelpfeife'];
    else if (x <= 1500) pool = ['Eine Gitarrensaite', 'Eine Stimmgabel', 'Eine Lautsprechermembran', 'Die Luft in einer Orgelpfeife'];
    else pool = ['Eine Lautsprechermembran', 'Die Luft in einer Orgelpfeife'];
    return rng.pick(pool);
  }
  const MUSIC = [110, 220, 262, 330, 392, 440, 523, 880]; // everyday tone frequencies in Hz (a' = 440 Hz)
  /** Shared generator: n oscillations in t <unit>. The level controls difficulty, never the unit. */
  function freqCase(rng, level) {
    const w = level === 1 ? [0.65, 0.15] : level === 2 ? [0.6, 0.2] : [0.55, 0.25]; // P(s), P(ms); the rest is min (seconds dominate)
    const r = rng.next(); const unit = r < w[0] ? 's' : r < w[0] + w[1] ? 'ms' : 'min';
    for (let k = 0; k < 40; k++) {
      let n, t;
      if (unit === 's') {
        if (level === 1) { const f = rng.pick([1, 2, 3, 4, 5, 6, 8, 10]); t = rng.pick([1, 2, 3, 4, 5, 10]); n = f * t; }
        else if (level === 2) { if (rng.bool()) { t = rng.pick([2, 4, 5, 8, 10, 20]); n = rng.int(1, t - 1); } else { t = rng.pick(['0.5', '0.25', '0.2', '0.1']); n = rng.int(2, 12); } }
        else if (level === 3) { t = rng.pick(['1.5', '2.5', '0.4', '0.8', '12', '15', '20', '30', '0.25', '6']); n = rng.int(3, 60); }
        else { t = rng.pick(['0.5', '1.5', '2', '2.5', '3', '4', '5', '10']); const x = F(rng.pick(MUSIC)).mul(F(t)); if (!x.isInt()) continue; n = Number(x.n); }
      } else if (unit === 'ms') {
        if (level === 1) { const f = rng.pick([50, 100, 125, 200, 250, 400, 500, 1000]); t = rng.pick([10, 20, 25, 40, 50, 100, 200, 250, 500]); n = f * t / 1000; }
        else if (level === 2) { const f = rng.pick([60, 80, 100, 150, 200, 300, 440, 500, 800, 1200]); t = rng.pick([10, 20, 25, 40, 50, 100, 200, 250, 500]); n = f * t / 1000; }
        else if (level === 3) { t = rng.pick(['12', '15', '16', '24', '30', '36', '45', '60', '75', '120', '2.5', '1.5']); n = rng.int(2, 100); }
        else { const f = rng.pick(MUSIC.concat([659, 1047, 1760])); t = rng.pick(['5', '10', '15', '20', '25', '30', '40', '50']); const x = F(f).mul(F(t)).div(1000); if (!x.isInt()) continue; n = Number(x.n); }
      } else {
        if (level === 1) { const f = rng.pick([1, 2]); t = rng.pick([1, 2, 3]); n = f * 60 * t; }
        else if (level === 2) { const f = rng.pick([F(1, 2), F(1, 4), F(1, 5), F(1), F(2), F(3), F(4), F(5)]); t = rng.pick([1, 2, 3, 5]); const x = f.mul(60 * t); if (!x.isInt()) continue; n = Number(x.n); }
        else { t = rng.int(1, 10); n = rng.int(10, level === 3 ? 400 : 1200); }
      }
      if (!Number.isInteger(n) || n < 1 || n > 5000) continue;
      const f = F(n).div(secs(t, unit));
      if (!f.isTerminating(3) || f.cmp('0.01') < 0 || f.cmp(20000) > 0) continue;
      return { n, t: String(t), unit };
    }
    return null;
  }

  E.registerTemplate({
    id: 'ak.frequenz.berechnen', version: 2, skillId: 'ak.frequenz', levels: [1, 2, 3, 4],
    doc: 'Forward: f = n/t. The time unit (s, ms, min) is drawn independently of the level at every level. L1: integer results, simple numbers. L2: fractions of a hertz (1 oscillation in 8 s = 0,125 Hz), t = 0,5 s etc., ms with round values. L3: decimal times (1,5 s; 2,5 ms), non-round n. L4: realistic tones (440 Hz) from n and t in any unit. Context object is chosen from the resulting frequency. Misconceptions: t/n (reciprocal), n·t, forgetting to convert ms or min to s.',
    params(rng, level) { const c = freqCase(rng, level); if (!c) return null; return Object.assign(c, { obj: objectFor(rng, F(c.n).div(secs(c.t, c.unit))) }); },
    canonical: p => p.n + '/' + p.t + p.unit,
    build(p) {
      const tS = secs(p.t, p.unit), f = F(p.n).div(tS), recip = tS.div(p.n);
      const tTxt = F(p.t).toDE() + ' ' + p.unit;
      const conv = p.unit === 's' ? '' : ' Zuerst umrechnen: ' + tTxt + ' = ' + tS.toDE() + ' s.';
      const mis = [
        { value: recip.toString(), msg: 'Du hast t : n gerechnet – das ist die Schwingungsdauer T, nicht die Frequenz. Frequenz = Anzahl **geteilt durch** Zeit.', cat: 'concept_confusion' },
        { value: F(p.n).mul(tS).toString(), msg: '„pro“ heißt **geteilt durch**, nicht mal.', cat: 'order_of_operations' }];
      if (p.unit === 'ms') mis.push({ value: F(p.n).div(F(p.t)).toString(), msg: 'Die Zeit war in ms angegeben. Rechne sie zuerst in Sekunden um.', cat: 'unit_confusion' });
      if (p.unit === 'min') mis.push({ value: F(p.n).div(F(p.t)).toString(), msg: 'Das ist die Anzahl pro **Minute**. Die Frequenz zählt Schwingungen pro **Sekunde** – rechne die Minuten in Sekunden um.', cat: 'unit_confusion' });
      return {
        prompt: p.obj + ' macht **' + plural(p.n, 'vollständige Schwingung', 'vollständige Schwingungen') + '** in **' + tTxt + '**.\nBerechne die Frequenz f in Hz.',
        answer: { type: 'number', value: f.toString(), unit: 'Hz', misconceptions: mis },
        hints: ['Frequenz = Anzahl der Schwingungen **pro** Zeit. „pro“ bedeutet „geteilt durch“.', 'Formel: f = ' + frac('n', 't') + ' mit n = ' + p.n + ' und t = ' + tS.toDE() + ' s.' + conv, 'Rechne ' + p.n + ' : ' + tS.toDE() + ' = ?'],
        solution: (p.unit === 's' ? '' : tTxt + ' = ' + tS.toDE() + ' s. ') + 'f = ' + frac('n', 't') + ' = ' + frac(p.n, tS.toDE() + ' s') + ' = **' + f.toDE() + ' Hz**.',
        alt: 'Probe: Mit f = ' + f.toDE() + ' Hz sind es in ' + tS.toDE() + ' s genau ' + f.toDE() + ' · ' + tS.toDE() + ' = ' + p.n + ' Schwingungen.',
      };
    },
    verify(p, q) { // independent path: via the period T = t/n, then f = 1/T
      const T = F(p.t).mul(UTV[p.unit]).div(F(p.n)); return F(1).div(T).eq(F(q.answer.value));
    },
  });

  E.registerTemplate({
    id: 'ak.frequenz.umkehren', version: 2, skillId: 'ak.frequenz', levels: [2, 3, 4],
    doc: 'Reverse use of f = n/t with the time given or asked in s, ms or min at every level. L2: n = f·t. L3/L4: n = f·t or t = n/f, the answer unit of t may differ from the natural one (e.g. 10 ms or 0,01 s). Misconceptions: f/t or t/f instead of f·t, n·f instead of n/f, forgetting the unit conversion.',
    params(rng, level) {
      const c = freqCase(rng, level); if (!c) return null;
      const tS = secs(c.t, c.unit); const f = F(c.n).div(tS);
      const ask = level === 2 ? 'n' : rng.pick(['n', 't']);
      const p = { ask, f: f.toString(), n: c.n, t: c.t, unit: c.unit };
      if (ask === 't') {
        const ok = ['s', 'ms', 'min'].filter(u => { const v = tS.div(TU[u]); return v.isTerminating(3) && v.cmp('0.001') >= 0 && v.cmp(100000) <= 0; });
        if (!ok.length) return null; p.au = rng.pick(ok);
      }
      return p;
    },
    canonical: p => JSON.stringify(p),
    build(p) {
      const f = F(p.f), tS = secs(p.t, p.unit), n = F(p.n);
      if (p.ask === 'n') {
        const tTxt = F(p.t).toDE() + ' ' + p.unit;
        const mis = [{ value: f.div(tS).toString(), msg: 'Du hast f : t gerechnet. Stelle f = n/t nach n um: n = f · t.', cat: 'concept_confusion' }];
        if (p.unit !== 's') mis.push({ value: f.mul(F(p.t)).toString(), msg: 'Rechne die Zeit zuerst in Sekunden um (' + tTxt + ' = ' + tS.toDE() + ' s).', cat: 'unit_confusion' });
        return { prompt: 'Ein Körper schwingt mit **' + f.toDE() + ' Hz**. Wie viele Schwingungen macht er in **' + tTxt + '**?',
          answer: { type: 'number', value: n.toString(), unit: '', misconceptions: mis },
          hints: ['' + f.toDE() + ' Hz bedeutet: ' + f.toDE() + ' Schwingungen pro Sekunde.', (p.unit === 's' ? '' : 'Rechne ' + tTxt + ' in Sekunden um: ' + tS.toDE() + ' s. ') + 'Formel: n = f · t', 'n = ' + f.toDE() + ' · ' + tS.toDE() + ' = ?'],
          solution: (p.unit === 's' ? '' : tTxt + ' = ' + tS.toDE() + ' s. ') + 'n = f · t = ' + f.toDE() + ' Hz · ' + tS.toDE() + ' s = **' + n.toDE() + '**.',
          alt: 'Probe: f = ' + frac('n', 't') + ' = ' + n.toDE() + ' : ' + tS.toDE() + ' s = ' + f.toDE() + ' Hz ✓' };
      }
      const au = p.au, ans = tS.div(TU[au]);
      const mis = [{ value: n.mul(f).toString(), msg: 'n · f ergibt keine Zeit. Stelle f = n/t nach t um: t = n : f.', cat: 'concept_confusion' },
        { value: f.div(n).toString(), msg: 'Du hast f : n gerechnet. Richtig ist t = n : f.', cat: 'concept_confusion' }];
      if (au !== 's') mis.push({ value: tS.toString(), msg: 'Das ist die Zeit in **Sekunden**. Gefragt ist die Zeit in ' + au + '.', cat: 'unit_confusion' });
      return { prompt: 'Ein Körper schwingt mit der Frequenz **' + f.toDE() + ' Hz**. Wie lange braucht er für **' + plural(p.n, 'Schwingung', 'Schwingungen') + '**? Gib t in ' + au + ' an.',
        answer: { type: 'number', value: ans.toString(), unit: au, misconceptions: mis },
        hints: [f.toDE() + ' Hz bedeutet: ' + f.toDE() + ' Schwingungen in jeder Sekunde.', 'Wie viele Sekunden brauchst du für ' + p.n + ' Schwingungen? Formel: t = ' + frac('n', 'f') + ' (Ergebnis in Sekunden)', 't = ' + p.n + ' : ' + f.toDE() + ' = ?' + (au !== 's' ? ' Danach in ' + au + ' umrechnen.' : '')],
        solution: 't = ' + frac('n', 'f') + ' = ' + frac(p.n, f.toDE() + ' Hz') + ' = ' + (au === 's' ? '**' + tS.toDE() + ' s**.' : tS.toDE() + ' s = **' + ans.toDE() + ' ' + au + '**.'),
        alt: 'Probe: f = ' + frac('n', 't') + ' = ' + p.n + ' : ' + tS.toDE() + ' s = ' + f.toDE() + ' Hz ✓' };
    },
    verify(p, q) {
      const v = F(q.answer.value);
      if (p.ask === 't') return v.mul(UTV[p.au]).mul(F(p.f)).eq(F(p.n)); // n = f · t
      return v.isInt() && v.div(F(p.t).mul(UTV[p.unit])).eq(F(p.f));      // f = n / t
    },
  });

  // candidates per direction, unit and level: T in the given unit ('Tf') or f in Hz ('fT')
  const PER = {
    Tf: { s: { 2: ['0.5', '0.25', '0.2', '0.1', '2', '4', '5', '0.125', '0.05'], 3: ['0.4', '0.8', '1.25', '2.5', '0.04', '0.02', '8', '0.01'], 4: ['0.16', '0.32', '1.6', '0.008', '0.025', '0.064'] },
      ms: { 2: ['1', '2', '4', '5', '8', '10', '20', '25'], 3: ['0.5', '0.4', '0.8', '1.25', '2.5', '12.5', '16', '40'], 4: ['0.25', '0.16', '0.32', '0.64', '1.6', '3.2', '6.25', '0.125'] } },
    fT: { s: { 2: [2, 4, 5, 8, 10, 20, 25, 50], 3: ['0.5', '0.25', '0.2', '1.25', '2.5', '40', '0.8', '0.1'], 4: ['0.125', '0.16', '0.32', '0.4', '1.6', '0.64'] },
      ms: { 2: [50, 100, 125, 200, 250, 500, 1000], 3: [40, 80, 160, 400, 625, 800, 1250, 2000], 4: [2500, 3125, 4000, 5000, 6250, 8000, 3200, 10000] } },
  };
  E.registerTemplate({
    id: 'ak.frequenz.periode', version: 2, skillId: 'ak.frequenz', levels: [2, 3, 4],
    doc: 'f = 1/T and T = 1/f. Direction (T->f or f->T) and unit (s or ms) are drawn independently at every level. L2: round values (T = 0,25 s; T = 4 ms). L3: decimals (T = 2,5 ms; f = 1,25 Hz). L4: finer values (T = 0,32 ms = 3125 Hz). Misconceptions: f = T, forgetting ms -> s, answer given in the wrong unit.',
    params(rng, level) {
      const dir = rng.pick(['Tf', 'fT']), unit = rng.next() < 0.7 ? 's' : 'ms';
      const v = String(rng.pick(PER[dir][unit][level]));
      const ans = dir === 'Tf' ? F(1).div(F(v).mul(TU[unit])) : F(1).div(F(v)).div(TU[unit]);
      if (!ans.isTerminating(3)) return null;
      return { dir, unit, v };
    },
    canonical: p => JSON.stringify(p),
    build(p) {
      const alt = 'Eine Schwingung dauert T. Wie viele solche Zeitabschnitte passen in 1 Sekunde? Genau so viele Schwingungen pro Sekunde sind es – das ist f.';
      const ms = p.unit === 'ms';
      if (p.dir === 'Tf') {
        const T = F(p.v), Ts = secs(p.v, p.unit), f = F(1).div(Ts);
        const mis = [{ value: Ts.toString(), msg: 'f und T sind nicht gleich: f = 1 : T.', cat: 'concept_confusion' }];
        if (ms) mis.push({ value: F(1).div(T).toString(), msg: 'Rechne T zuerst in Sekunden um.', cat: 'unit_confusion' });
        return { prompt: 'Die Schwingungsdauer beträgt **T = ' + T.toDE() + ' ' + p.unit + '**. Berechne die Frequenz f in Hz.',
          answer: { type: 'number', value: f.toString(), unit: 'Hz', misconceptions: mis },
          hints: ['Zwischen Frequenz und Schwingungsdauer gilt: f = ' + frac(1, 'T') + '.', (ms ? T.toDE() + ' ms = ' + Ts.toDE() + ' s. ' : '') + 'Setze T = ' + Ts.toDE() + ' s ein.', 'Rechne 1 : ' + Ts.toDE() + ' = ?'],
          solution: (ms ? T.toDE() + ' ms = ' + Ts.toDE() + ' s. ' : '') + 'f = ' + frac(1, 'T') + ' = ' + frac(1, Ts.toDE() + ' s') + ' = **' + f.toDE() + ' Hz**.', alt };
      }
      const f = F(p.v), Ts = F(1).div(f), ans = Ts.div(TU[p.unit]);
      const mis = [{ value: f.toString(), msg: 'T ist nicht gleich f. Es gilt T = 1 : f.', cat: 'concept_confusion' }];
      if (ms) mis.push({ value: Ts.toString(), msg: 'Das ist T in **Sekunden**. Gefragt ist die Schwingungsdauer in ms.', cat: 'unit_confusion' });
      return { prompt: 'Eine Schwingung hat die Frequenz **f = ' + f.toDE() + ' Hz**. Berechne die Schwingungsdauer T in ' + p.unit + '.',
        answer: { type: 'number', value: ans.toString(), unit: p.unit, misconceptions: mis },
        hints: ['Es gilt f = ' + frac(1, 'T') + ', also auch T = ' + frac(1, 'f') + '.', 'T = 1 : ' + f.toDE() + ' (Ergebnis in Sekunden).', ms ? 'Rechne das Ergebnis in ms um: mal 1000.' : 'Schreibe das Ergebnis als Dezimalzahl.'],
        solution: 'T = ' + frac(1, 'f') + ' = ' + frac(1, f.toDE() + ' Hz') + ' = ' + (ms ? Ts.toDE() + ' s = **' + ans.toDE() + ' ms**.' : '**' + Ts.toDE() + ' s**.'), alt };
    },
    verify(p, q) {
      const v = F(q.answer.value);
      return p.dir === 'Tf' ? v.mul(F(p.v).mul(UTV[p.unit])).eq(1) : v.mul(UTV[p.unit]).mul(F(p.v)).eq(1);
    },
  });

  E.registerTemplate({
    id: 'ak.frequenz.formel', version: 1, skillId: 'ak.frequenz', levels: [3, 4],
    doc: 'Rearrange formulas (expression answer, checked by exact evaluation at many rational points). L3: f = n/t -> t or n. L4: f = 1/T -> T, or n from f and T (n = t/T). Misconceptions: inverted fraction, product instead of quotient.',
    params(rng, level) { return { k: level === 3 ? rng.int(0, 1) : rng.int(2, 3) }; },
    canonical: p => String(p.k),
    build(p) {
      const V = [
        { given: 'f = ' + frac('n', 't'), target: 't', vars: ['n', 'f'], expected: 'n/f', disp: 'n : f', mis: [{ expr: 'f/n', msg: 'Bruch verkehrt herum. Probe: n = 10, t = 2 s ergibt f = 5 Hz. Dann muss t = 10 : 5 = 2 sein.' }, { expr: 'n*f', msg: 'n · f ist zu groß. Probe mit Zahlen!' }] },
        { given: 'f = ' + frac('n', 't'), target: 'n', vars: ['f', 't'], expected: 'f*t', disp: 'f · t', mis: [{ expr: 'f/t', msg: 'Multipliziere beide Seiten mit t.' }, { expr: 't/f', msg: 'Multipliziere beide Seiten mit t.' }] },
        { given: 'f = ' + frac(1, 'T'), target: 'T', vars: ['f'], expected: '1/f', disp: '1 : f', mis: [{ expr: 'f', msg: 'T und f sind Kehrwerte voneinander, nicht gleich.' }] },
        { given: 'f = ' + frac('n', 't') + ' und f = ' + frac(1, 'T'), target: 'n', vars: ['t', 'T'], expected: 't/T', disp: 't : T', mis: [{ expr: 'T/t', msg: 'Verkehrt herum: In 10 s mit T = 2 s passen 5 Schwingungen, also 10 : 2.' }, { expr: 't*T', msg: 'Wie oft passt T in t? Das ist eine Division.' }] },
      ][p.k];
      return {
        prompt: 'Stelle die Formel **' + V.given + '** nach **' + V.target + '** um.\nSchreibweise: a/b für „a geteilt durch b“, a*b für „a mal b“.',
        answer: { type: 'expression', target: V.target, vars: V.vars, expected: V.expected, display: V.disp, misconceptions: V.mis.map(m => Object.assign({ cat: 'concept_confusion' }, m)) },
        hints: ['Ziel: ' + V.target + ' soll allein auf einer Seite stehen.', 'Du darfst auf beiden Seiten das Gleiche tun: mit derselben Größe malnehmen oder durch dieselbe Größe teilen.', 'Probiere es mit Zahlen: Setze für die Größen einfache Werte ein und prüfe dein Ergebnis.'],
        solution: V.target + ' = **' + V.disp + '**',
        alt: 'Zahlen-Trick: Mit n = 10 Schwingungen und t = 2 s ist f = 5 Hz. Prüfe, ob deine Formel aus den anderen beiden Werten wieder den dritten ergibt.',
      };
    },
    verify(p, q) {
      const env = { n: F(12), t: F(3), f: F(4), T: F(1, 4) }; // consistent values: f = n/t = 4, T = 1/f
      const v = E.evalAst(E.parseExpr(q.answer.expected), env); return v.eq(env[q.answer.target === 'n' && p.k === 3 ? 'n' : q.answer.target]);
    },
  });

  // ------------------------------------------------------------ Diagramme lesen
  // [T, grid step of the time axis] per unit and level. The axis unit (s or ms) is drawn independently of the level.
  const GR = {
    s: { 1: [['2', '1'], ['3', '1'], ['4', '1'], ['5', '1'], ['6', '1']], 2: [['2', '1'], ['4', '1'], ['5', '1'], ['0.2', '0.05'], ['0.5', '0.1'], ['0.4', '0.1']],
      3: [['0.25', '0.05'], ['0.8', '0.1'], ['8', '1'], ['2.5', '0.5'], ['1.25', '0.25']], 4: [['2', '1'], ['3', '1'], ['4', '1'], ['5', '1'], ['6', '1'], ['10', '1']] },
    ms: { 1: [['2', '1'], ['3', '1'], ['4', '1'], ['5', '1'], ['6', '1']], 2: [['4', '1'], ['5', '1'], ['8', '1'], ['10', '1'], ['2', '0.5']],
      3: [['2.5', '0.5'], ['20', '5'], ['25', '5'], ['0.5', '0.1'], ['12.5', '2.5']], 4: [['2', '1'], ['4', '1'], ['5', '1'], ['10', '1'], ['20', '5'], ['25', '5']] },
  };
  const GR_MODE = { 1: 'T', 2: 'f', 3: 'f', 4: 'n' };
  E.registerTemplate({
    id: 'ak.diagramm.ablesen', version: 2, skillId: 'ak.diagramm', levels: [1, 2, 3, 4],
    doc: 'Read period / frequency from generated s-t diagrams whose time axis is in s or ms (drawn independently of the level). L1: read T in the axis unit. L2: f from T with round values. L3: f from T with decimal values and finer grid (T = 2,5 ms, 1,25 s). L4: number of oscillations in 1 min (axis in s) or in 100 ms (axis in ms). Misconceptions: half period read as T; f = T; forgetting to convert ms; 60 · T instead of 60 : T.',
    params(rng, level) {
      const unit = rng.next() < 0.7 ? 's' : 'ms'; const [T, tick] = rng.pick(GR[unit][level]);
      return { mode: GR_MODE[level], unit, T, tick, A: rng.int(2, 4) };
    },
    canonical: p => JSON.stringify(p),
    build(p, level) {
      const T = F(p.T), tick = F(p.tick), ms = p.unit === 'ms';
      const ticksPerT = T.div(tick).toNumber();
      const periods = ticksPerT <= 3 ? 4 : ticksPerT <= 5 ? 3 : 2;
      const total = ticksPerT * periods;
      const fig = plotSVG({ tMax: T.mul(periods).toNumber(), tStep: tick.toNumber(), tLabel: 't in ' + p.unit, yMax: 5, yStep: 1, yLabel: 's in cm', curves: [{ fn: sine(p.A, T.toNumber()) }],
        tickLabelsEvery: Math.max(1, Math.ceil(total / 12)), fmtT: t => F(Math.round(t / tick.toNumber())).mul(tick).toDE(), title: 'Schwingungsbild' });
      const Ts = secs(p.T, p.unit);
      const readT = ['Suche einen Punkt, an dem die Kurve die t-Achse **aufwärts** schneidet (z. B. bei t = 0).', 'Folge der Kurve: hoch, runter, und wieder bis zur Mittellage **aufwärts**. Das ist eine vollständige Schwingung.', 'Lies die Zeit an dieser Stelle ab. Achtung: Nach einer halben Schwingung kreuzt die Kurve die Achse schon abwärts – das ist noch nicht T.'];
      const half = [{ value: T.div(2).toString(), msg: 'Das ist nur eine halbe Schwingung. Eine volle Schwingung endet erst, wenn die Kurve wieder aufwärts durch die Mittellage geht.', cat: 'concept_confusion' }];
      const alt = 'Du kannst auch von Berg zu Berg messen: Der Abstand zwischen zwei Hochpunkten ist ebenfalls T.';
      if (p.mode === 'T') return { prompt: 'Lies die **Schwingungsdauer T** aus dem Diagramm ab. Die Zeitachse ist in ' + p.unit + ' beschriftet.', figure: fig,
        answer: { type: 'number', value: T.toString(), unit: p.unit, misconceptions: half }, hints: readT,
        solution: 'Die erste vollständige Schwingung endet bei t = ' + T.toDE() + ' ' + p.unit + '. Also T = **' + T.toDE() + ' ' + p.unit + '**.', alt };
      if (p.mode === 'f') {
        const f = F(1).div(Ts);
        const mis = [{ value: Ts.toString(), msg: 'Das ist T in s. Die Frequenz ist f = 1 : T.', cat: 'concept_confusion' }, { value: F(1).div(Ts.div(2)).toString(), msg: 'Du hast eine halbe Schwingung als T genommen.', cat: 'concept_confusion' }];
        if (ms) mis.push({ value: F(1).div(T).toString(), msg: 'Die Zeitachse ist in ms. Rechne T zuerst in Sekunden um.', cat: 'unit_confusion' });
        return { prompt: 'Bestimme aus dem Diagramm die **Frequenz f** in Hz. Die Zeitachse ist in ' + p.unit + ' beschriftet.', figure: fig,
          answer: { type: 'number', value: f.toString(), unit: 'Hz', misconceptions: mis },
          hints: [readT[0] + ' Bestimme damit T.', 'T = ' + T.toDE() + ' ' + p.unit + (ms ? ' = ' + Ts.toDE() + ' s' : '') + '. Jetzt gilt f = ' + frac(1, 'T') + '.', 'Rechne 1 : ' + Ts.toDE() + ' = ?'],
          solution: 'T = ' + T.toDE() + ' ' + p.unit + (ms ? ' = ' + Ts.toDE() + ' s' : '') + '. f = ' + frac(1, 'T') + ' = ' + frac(1, Ts.toDE() + ' s') + ' = **' + f.toDE() + ' Hz**.',
          alt: 'Oder mit f = ' + frac('n', 't') + ': Im Diagramm sind ' + periods + ' Schwingungen in ' + T.mul(periods).toDE() + ' ' + p.unit + ' zu sehen.' };
      }
      const win = ms ? F(100) : F(60); const winTxt = ms ? '100 ms' : '1 Minute'; const n = win.div(T);
      const mis = [{ value: win.mul(T).toString(), msg: 'Wie oft passt T in ' + winTxt + '? Das ist ' + win.toDE() + ' : T, nicht ' + win.toDE() + ' · T.', cat: 'concept_confusion' },
        ms ? { value: F(1000).div(T).toString(), msg: 'Das ist die Anzahl in 1 Sekunde (= f). Gefragt sind 100 ms.', cat: 'unit_confusion' } : { value: F(1).div(T).toString(), msg: 'Das ist die Anzahl pro Sekunde. Gefragt ist 1 Minute = 60 s.', cat: 'unit_confusion' }];
      return { prompt: 'Lies T aus dem Diagramm ab (Zeitachse in ' + p.unit + '). Wie viele Schwingungen macht der Körper in **' + winTxt + '**?', figure: fig,
        answer: { type: 'number', value: n.toString(), unit: '', misconceptions: mis },
        hints: [readT[0] + ' Bestimme T.', 'T = ' + T.toDE() + ' ' + p.unit + '. Gefragt ist die Zeit ' + winTxt + (ms ? '' : ' = 60 s') + '.', 'n = ' + win.toDE() + ' ' + p.unit + ' : ' + T.toDE() + ' ' + p.unit + ' = ?'],
        solution: 'T = ' + T.toDE() + ' ' + p.unit + '. n = ' + win.toDE() + ' ' + p.unit + ' : ' + T.toDE() + ' ' + p.unit + ' = **' + n.toDE() + '** Schwingungen.',
        alt: 'Über die Frequenz: f = 1 : T = ' + F(1).div(Ts).toDE() + ' Hz, also n = f · t = ' + F(1).div(Ts).toDE() + ' · ' + secs(win.toString(), p.unit).toDE() + ' = ' + n.toDE() + '.' };
    },
    verify(p, q) {
      const v = F(q.answer.value); const Ts = F(p.T).mul(UTV[p.unit]);
      if (!Number.isInteger(F(p.T).div(F(p.tick)).toNumber() * 2)) return false; // T must lie on the grid (at least half steps)
      if (p.mode === 'T') return v.eq(F(p.T));
      if (p.mode === 'f') return v.mul(Ts).eq(1);
      return v.mul(F(p.T)).eq(p.unit === 'ms' ? 100 : 60);
    },
  });

  // ------------------------------------------------------------ Oszilloskopbilder vergleichen
  const AMP = { small: 0.6, same: 1.2, big: 2.2 };
  const FRQ = { low: 0.5, same: 1, high: 2, vhigh: 3 };
  function osc(Af, ff, title) { return plotSVG({ width: 300, height: 140, tMax: 8, tStep: 1, yMax: 2.5, yStep: 0.5, tickLabels: false, tLabel: 't', yLabel: 's', curves: [{ fn: sine(Af, 2 / ff) }], title, caption: title }); }
  const LOUD = { small: 'leiser', same: 'gleich laut', big: 'lauter' };
  const PITCH = { low: 'tiefer', same: 'gleich hoch', high: 'höher', vhigh: 'höher' };
  E.registerTemplate({
    id: 'ak.oszillogramm.vergleich', version: 1, skillId: 'ak.oszillogramm', levels: [1, 2, 3, 4],
    doc: 'Compare oscilloscope images with reference A (same scale). L1: only one property differs. L2: both differ. L3: any combination incl. "gleich". L4: reverse - description given, pick the matching image among 3. Misconception: louder = higher (mixing amplitude and frequency).',
    params(rng, level) {
      let a, f;
      if (level === 1) { if (rng.bool()) { a = rng.pick(['small', 'big']); f = 'same'; } else { a = 'same'; f = rng.pick(['low', 'high', 'vhigh']); } }
      else if (level === 2) { a = rng.pick(['small', 'big']); f = rng.pick(['low', 'high', 'vhigh']); }
      else { a = rng.pick(['small', 'same', 'big']); f = rng.pick(['low', 'same', 'high']); if (a === 'same' && f === 'same') return null; }
      return { a, f, k: rng.int(0, 99) };
    },
    canonical: p => p.a + p.f + p.k,
    build(p, level, rng) {
      const ref = osc(AMP.same, FRQ.same, 'Bild A (Ausgangston)');
      const base = {
        hints: ['Vergleiche zwei Dinge getrennt: die **Höhe der Ausschläge** (Amplitude) und **wie dicht** die Schwingungen liegen (Frequenz).', 'Größere Amplitude → lauter. Mehr Schwingungen im gleichen Zeitabschnitt → höhere Frequenz → höherer Ton.', 'Zähle die Berge in beiden Bildern im gleichen Zeitabschnitt und vergleiche die Höhe der Berge.'],
        alt: 'Merke: **Amplitude ↔ Lautstärke**, **Frequenz ↔ Tonhöhe**. Beides ist unabhängig voneinander: Ein Ton kann z. B. lauter und trotzdem tiefer sein.',
      };
      if (level === 4) {
        const want = { a: p.a, f: p.f === 'vhigh' ? 'high' : p.f };
        const variants = [['small', 'low'], ['small', 'same'], ['small', 'high'], ['same', 'low'], ['same', 'high'], ['big', 'low'], ['big', 'same'], ['big', 'high']]
          .filter(([a, f]) => !(a === want.a && f === want.f));
        const ds = rng.sample(variants, 2).map(([a, f]) => ({ text: 'Bild mit ' + LOUD[a] + ', ' + PITCH[f], figure: osc(AMP[a], FRQ[f]), msg: 'Dieses Bild zeigt einen Ton, der ' + LOUD[a] + ' und ' + PITCH[f] + ' ist als A.' }));
        const ans = choice(rng, { text: 'Bild mit ' + LOUD[want.a] + ', ' + PITCH[want.f], figure: osc(AMP[want.a], FRQ[want.f]) }, ds, 3);
        ans.options.forEach((o, i) => { o.label = 'Bild ' + (i + 1); });
        ans.hideText = true;
        return Object.assign({ prompt: 'Gesucht ist ein Ton, der **' + LOUD[want.a] + '** und **' + PITCH[want.f] + '** ist als der Ausgangston in Bild A. Welches Bild passt?', figure: ref, answer: ans,
          solution: 'Passend ist das Bild mit ' + (want.a === 'big' ? 'höheren' : want.a === 'small' ? 'niedrigeren' : 'gleich hohen') + ' Ausschlägen und ' + (want.f === 'high' ? 'mehr' : want.f === 'low' ? 'weniger' : 'gleich vielen') + ' Schwingungen als in Bild A.' }, base);
      }
      const fig = ref + osc(AMP[p.a], FRQ[p.f], 'Bild B');
      return Object.assign({
        prompt: 'Vergleiche Bild B mit Bild A (gleicher Maßstab). Ist der Ton in Bild B lauter oder leiser, höher oder tiefer?', figure: fig,
        answer: { type: 'match', rows: [{ id: 'laut', label: 'Lautstärke' }, { id: 'hoch', label: 'Tonhöhe' }],
          columns: [{ id: 'lauter', label: 'lauter' }, { id: 'leiser', label: 'leiser' }, { id: 'gleichlaut', label: 'gleich laut' }, { id: 'hoeher', label: 'höher' }, { id: 'tiefer', label: 'tiefer' }, { id: 'gleichhoch', label: 'gleich hoch' }],
          rowColumns: { laut: ['lauter', 'leiser', 'gleichlaut'], hoch: ['hoeher', 'tiefer', 'gleichhoch'] },
          correct: { laut: { small: 'leiser', same: 'gleichlaut', big: 'lauter' }[p.a], hoch: { low: 'tiefer', same: 'gleichhoch', high: 'hoeher', vhigh: 'hoeher' }[p.f] } },
        solution: 'Bild B: Die Ausschläge sind ' + ({ small: 'kleiner', same: 'gleich groß', big: 'größer' }[p.a]) + ' → **' + LOUD[p.a] + '**. Die Schwingungen liegen ' + ({ low: 'weiter auseinander', same: 'gleich dicht', high: 'dichter', vhigh: 'viel dichter' }[p.f]) + ' → **' + PITCH[p.f] + '**.',
      }, base);
    },
    verify(p, q) {
      if (q.level === 4) { const c = q.answer.options.find(o => o.id === q.answer.correct).text; const f = p.f === 'vhigh' ? 'high' : p.f; return c === 'Bild mit ' + LOUD[p.a] + ', ' + PITCH[f]; }
      const loud = AMP[p.a] > AMP.same ? 'lauter' : AMP[p.a] < AMP.same ? 'leiser' : 'gleichlaut';
      const high = FRQ[p.f] > 1 ? 'hoeher' : FRQ[p.f] < 1 ? 'tiefer' : 'gleichhoch';
      return q.answer.correct.laut === loud && q.answer.correct.hoch === high;
    },
  });

  // ------------------------------------------------------------ Ton, Klang, Geräusch, Knall
  function signalFn(kind, seed) {
    if (kind === 'Ton') return sine(1.6, 2);
    if (kind === 'Klang') return t => 1.0 * Math.sin(TAU * t / 2) + 0.55 * Math.sin(TAU * t + 0.6) + 0.35 * Math.sin(TAU * 1.5 * t + 1.1);
    if (kind === 'Geräusch') { const r = E.makeRng(seed); const pts = Array.from({ length: 140 }, () => (r.next() * 2 - 1) * 1.9); return t => { const x = t / 8 * 139; const i = Math.floor(x); const fr = x - i; return pts[Math.min(i, 139)] * (1 - fr) + pts[Math.min(i + 1, 139)] * fr; }; }
    return t => (t < 0.4 ? 0 : 2.3 * Math.exp(-(t - 0.4) / 0.9) * Math.sin(TAU * (t - 0.4) * 3)); // Knall
  }
  const SIG = ['Ton', 'Klang', 'Geräusch', 'Knall'];
  const SIG_DEF = { Ton: 'reine, gleichmäßige Schwingung (Sinusform)', Klang: 'Überlagerung mehrerer Töne – das Schwingungsbild wiederholt sich regelmäßig', Geräusch: 'keine Regelmäßigkeit im Schwingungsbild, ein Durcheinander', Knall: 'sehr kurz, anfangs große Amplitude, klingt schnell ab' };
  const SIG_EX = { Ton: ['eine angeschlagene Stimmgabel', 'ein Sinuston aus dem Tongenerator'], Klang: ['eine Geige, die einen Ton spielt', 'eine Flöte, die einen Ton spielt', 'eine gesungene Note'], Geräusch: ['ein Presslufthammer', 'Blätterrauschen im Wind', 'Straßenlärm'], Knall: ['ein platzender Luftballon', 'ein zufallendes Buch auf dem Boden', 'ein Startschuss'] };
  const sigOf = ex => SIG.find(s => SIG_EX[s].includes(ex));
  E.registerTemplate({
    id: 'ak.tonklang.erkennen', version: 1, skillId: 'ak.tonklang', levels: [1, 2, 3, 4],
    doc: 'Ton / Klang / Geräusch / Knall. L1: classify a generated waveform. L2: classify from description. L3: classify an everyday sound source. L4: multi-select true statements. Misconception: Klang = Geräusch (both "irregular looking").',
    params(rng) { return { s: rng.int(0, 3), seed: rng.int(1, 1e6), k: rng.int(0, 2) }; },
    canonical: p => p.s + ':' + (p.s === 2 ? p.seed % 50 : 0) + ':' + p.k,
    build(p, level, rng) {
      const s = SIG[p.s];
      const base = { hints: ['Achte auf **Regelmäßigkeit**: Wiederholt sich das Bild immer gleich?', 'Ton: reine Sinusform. Klang: wiederholt sich, ist aber zusammengesetzt. Geräusch: kein Muster. Knall: kurz und stark, dann vorbei.', 'Frage dich: Ist das Bild gleichmäßig, regelmäßig-zusammengesetzt, unregelmäßig oder nur kurz?'],
        alt: 'Merke: Ton = Sinus. Klang = Überlagerung mehrerer Töne (noch regelmäßig). Geräusch = Durcheinander. Knall = kurzer, heftiger Schall.' };
      const opts = SIG.filter(x => x !== s).map(x => ({ text: x, msg: x + ': ' + SIG_DEF[x] + '.' }));
      if (level === 1) return Object.assign({ prompt: 'Welche Schallart zeigt dieses Schwingungsbild?', figure: plotSVG({ tMax: 8, tStep: 1, yMax: 2.5, yStep: 0.5, tickLabels: false, curves: [{ fn: signalFn(s, p.seed), samples: 900 }], title: 'Schwingungsbild' }), answer: choice(rng, s, opts, 4), solution: 'Das ist ein **' + s + '**: ' + SIG_DEF[s] + '.' }, base);
      if (level === 2) return Object.assign({ prompt: 'Welche Schallart wird beschrieben?\n**„' + SIG_DEF[s] + '“**', answer: choice(rng, s, opts, 4), solution: SIG_DEF[s] + ' → **' + s + '**.' }, base);
      if (level === 3) { const ex = SIG_EX[s][p.k % SIG_EX[s].length]; return Object.assign({ prompt: 'Welche Schallart erzeugt ' + ex + '?', answer: choice(rng, s, opts, 4), solution: ex.charAt(0).toUpperCase() + ex.slice(1) + ' erzeugt einen **' + s + '**: ' + SIG_DEF[s] + '.' }, base); }
      const items = rng.sample([
        { text: 'Ein Klang ist eine Überlagerung mehrerer Töne.', ok: true },
        { text: 'Das Schwingungsbild eines Klangs wiederholt sich regelmäßig.', ok: true },
        { text: 'Ein Geräusch hat ein regelmäßiges Schwingungsbild.', ok: false },
        { text: 'Ein reiner Ton hat die Form einer Sinuskurve.', ok: true },
        { text: 'Ein Knall dauert lange und hat eine gleichbleibende Amplitude.', ok: false },
        { text: 'Klang und Geräusch sind dasselbe.', ok: false },
        { text: 'Bei einem Knall ist die Amplitude am Anfang groß und nimmt schnell ab.', ok: true },
      ], 5);
      if (!items.some(i => i.ok)) return null;
      return Object.assign({ prompt: 'Kreuze **alle** richtigen Aussagen an.', answer: multi(rng, items), solution: 'Richtig sind: ' + items.filter(i => i.ok).map(i => '„' + i.text + '“').join(', ') + '.' }, base);
    },
    verify(p, q) {
      const a = q.answer; if (a.type === 'multi') return a.correct.length > 0 && a.correct.length < a.options.length + 1;
      const c = a.options.find(o => o.id === a.correct).text;
      if (q.level === 3) { const ex = SIG_EX[SIG[p.s]][p.k % SIG_EX[SIG[p.s]].length]; return sigOf(ex) === c; }
      return c === SIG[p.s];
    },
  });

  // ------------------------------------------------------------ Schallwellen
  const WAVES = [
    { d: 'Die Teilchen schwingen **in** Ausbreitungsrichtung (längs) hin und her.', a: 'Längswelle (Longitudinalwelle)' },
    { d: 'Die Teilchen schwingen **quer** zur Ausbreitungsrichtung auf und ab.', a: 'Querwelle (Transversalwelle)' },
    { d: 'Schall breitet sich in Luft aus.', a: 'Längswelle (Longitudinalwelle)' },
    { d: 'Ein langes Seil wird an einem Ende schnell auf und ab bewegt.', a: 'Querwelle (Transversalwelle)' },
    { d: 'Eine lange Spiralfeder wird an einem Ende kurz in Längsrichtung angestoßen.', a: 'Längswelle (Longitudinalwelle)' },
    { d: 'Zuschauer im Stadion stehen nacheinander kurz auf und setzen sich wieder („La-Ola-Welle“).', a: 'Querwelle (Transversalwelle)' },
  ];
  const WAVE_OPTS = ['Längswelle (Longitudinalwelle)', 'Querwelle (Transversalwelle)', 'keine Welle – nur eine einzelne Schwingung'];
  const CH_W = ['Die Stimmgabel schwingt.', 'Sie stößt benachbarte Luftteilchen an.', 'Jedes Teilchen reicht die Schwingung an das nächste weiter (gekoppelte Oszillatoren).', 'Es entstehen Dichteschwankungen in der Luft, die sich ausbreiten.', 'Die Schwingung erreicht das Ohr.'];
  E.registerTemplate({
    id: 'ak.wellen.art', version: 1, skillId: 'ak.wellen', levels: [1, 2, 3, 4],
    doc: 'Sound waves. L1: definition -> Längs/Querwelle. L2: example -> wave type. L3: multi-select statements on coupled oscillators. L4: order the propagation chain (5 steps). Misconception: sound waves are transverse because diagrams look like sine curves.',
    params(rng, level) { return { i: level === 1 ? rng.int(0, 1) : rng.int(2, WAVES.length - 1), k: rng.int(0, 99) }; },
    canonical: p => p.i + ':' + p.k,
    build(p, level, rng) {
      const base = { hints: ['Bei einer Welle wird eine Schwingung von Teilchen zu Teilchen **weitergereicht** (gekoppelte Oszillatoren).', 'Vergleiche zwei Richtungen: In welche Richtung läuft die Welle? In welche Richtung schwingen die einzelnen Teilchen?', 'Gleiche Richtung → Längswelle. Senkrecht dazu → Querwelle.'],
        alt: 'Modell aus dem Unterricht: Magnetrollen oder eine Spiralfeder. Schall in Luft verhält sich wie die angestoßene Spiralfeder – also eine Längswelle. Das Sinus-Schwingungsbild zeigt nur die Auslenkung über der Zeit, nicht die Form der Welle.' };
      if (level <= 2) { const w = WAVES[p.i]; return Object.assign({ prompt: 'Welche Art von Welle liegt vor?\n**' + w.d + '**', answer: choice(rng, w.a, WAVE_OPTS.map(t => ({ text: t, msg: t.startsWith('Quer') ? 'Bei einer Querwelle schwingen die Teilchen senkrecht zur Ausbreitungsrichtung.' : t.startsWith('Längs') ? 'Bei einer Längswelle schwingen die Teilchen in Ausbreitungsrichtung.' : 'Hier wird eine Schwingung weitergegeben – das ist eine Welle.' })), 3), solution: w.d.replace(/\*\*/g, '') + ' → **' + w.a + '**.' }, base); }
      if (level === 3) {
        const items = rng.sample([
          { text: 'Schallwellen in Luft sind Längswellen.', ok: true },
          { text: 'Bei einer Welle wird die Schwingung von Teilchen zu Teilchen weitergereicht.', ok: true },
          { text: 'Die Luftteilchen wandern mit dem Schall von der Quelle bis zum Ohr.', ok: false },
          { text: 'In der Luft entstehen durch Schall Dichteschwankungen.', ok: true },
          { text: 'Schallwellen in Luft sind Querwellen, weil das Schwingungsbild wie eine Sinuskurve aussieht.', ok: false },
          { text: 'Benachbarte Teilchen beginnen zeitversetzt zu schwingen.', ok: true },
        ], 5);
        return Object.assign({ prompt: 'Kreuze **alle** richtigen Aussagen über Schallwellen an.', answer: multi(rng, items), solution: 'Richtig sind: ' + items.filter(i => i.ok).map(i => '„' + i.text + '“').join(', ') + '. (Die Teilchen schwingen nur um ihre Ruhelage – sie wandern nicht mit.)' }, base);
      }
      const items = CH_W.map((t, k) => ({ id: 'w' + k, text: t }));
      let sh = rng.shuffle(items); if (sh.every((x, k) => x.id === 'w' + k)) sh = sh.slice(1).concat(sh[0]);
      return Object.assign({ prompt: 'Bringe die Schritte der Schallausbreitung in die richtige Reihenfolge.', answer: { type: 'order', items: sh, correct: items.map(i => i.id) }, solution: CH_W.join(' → ') }, base);
    },
    verify(p, q) {
      const a = q.answer;
      if (a.type === 'choice') return a.options.find(o => o.id === a.correct).text === WAVES[p.i].a;
      if (a.type === 'multi') return a.correct.length >= 1;
      return a.correct.map(id => a.items.find(i => i.id === id).text).join('|') === CH_W.join('|');
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
