/*
 * Kapitel 3 (provisional) — Sonne, Mond und Licht.
 * Based on the class quiz sheet "Fakten über Sonne und Mond" (facts only; questions are re-phrased, original distractors).
 * Light travel time is done by proportional reasoning ("in jeder Sekunde 300 000 km"), no kinematics formula needed.
 */
(function (root) {
  'use strict';
  const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.PhysikEngine;
  const { F, choice } = E;

  const FACTS = [
    { L: 1, q: 'Wie lange braucht die Erde für einen Umlauf um die Sonne?', a: 'etwa 1 Jahr (rund 365 Tage)', d: ['etwa 1 Tag', 'etwa 1 Monat', 'etwa 10 Jahre'], why: 'Ein Umlauf der Erde um die Sonne dauert ein Jahr.' },
    { L: 1, q: 'Wie lange dauert eine Drehung der Erde um sich selbst?', a: 'etwa 1 Tag (24 Stunden)', d: ['etwa 1 Stunde', 'etwa 1 Monat', 'etwa 1 Jahr'], why: 'Durch die Drehung um sich selbst entstehen Tag und Nacht – sie dauert einen Tag.' },
    { L: 1, q: 'Wie lange braucht der Mond ungefähr für einen Umlauf um die Erde?', a: 'etwa einen Monat (rund 27 Tage)', d: ['etwa einen Tag', 'etwa eine Woche', 'etwa ein Jahr'], why: 'Der Mond umrundet die Erde in rund 27 Tagen, also etwa einem Monat.' },
    { L: 1, q: 'Wie schnell ist Licht ungefähr?', a: 'etwa 300 000 km pro Sekunde', d: ['etwa 300 000 km pro Stunde', 'etwa 300 km pro Sekunde', 'unendlich schnell'], why: 'Licht legt in jeder Sekunde etwa 300 000 km zurück – nichts ist schneller, aber es ist nicht unendlich schnell.' },
    { L: 2, q: 'Wie weit ist die Sonne im Mittel von der Erde entfernt?', a: 'etwa 149 600 000 km', d: ['etwa 40 000 km', 'etwa 384 400 km', 'etwa 1 496 000 000 km'], why: 'Der mittlere Abstand Erde–Sonne beträgt rund 150 Millionen Kilometer.' },
    { L: 2, q: 'Wie weit ist der Mond im Mittel von der Erde entfernt?', a: 'etwa 384 400 km', d: ['etwa 38 440 km', 'etwa 3 844 000 km', 'etwa 149 600 000 km'], why: 'Der Mond ist im Mittel rund 384 400 km von der Erde entfernt.' },
    { L: 2, q: 'Wie lange braucht das Licht ungefähr von der Sonne bis zur Erde?', a: 'etwa 8 Minuten', d: ['etwa 8 Sekunden', 'etwa 8 Stunden', 'es kommt sofort an'], why: '150 000 000 km : 300 000 km pro s = 500 s, das sind etwa 8 Minuten.' },
    { L: 2, q: 'Wie lange braucht das Licht ungefähr vom Mond bis zur Erde?', a: 'etwa 1,3 Sekunden', d: ['etwa 13 Sekunden', 'etwa 8 Minuten', 'etwa 0,01 Sekunden'], why: '384 400 km : 300 000 km pro s ≈ 1,3 s.' },
    { L: 2, q: 'Der Mond hat einen Radius von etwa 1 738 km, die Erde von etwa 6 371 km. Wie groß ist der Mond im Vergleich zur Erde?', a: 'etwa ein Viertel so groß', d: ['etwa halb so groß', 'etwa ein Zehntel so groß', 'etwa gleich groß'], why: '1 738 : 6 371 ≈ 0,27 – das ist ungefähr ein Viertel.' },
    { L: 3, q: 'Wie heiß ist die Oberfläche der Sonne ungefähr?', a: 'etwa 5 500 bis 6 000 °C', d: ['etwa 550 °C', 'etwa 60 000 °C', 'unendlich heiß'], why: 'Die Sonnenoberfläche ist etwa 5 500 bis 6 000 °C heiß.' },
    { L: 3, q: 'Welchen Umfang hat die Sonne ungefähr?', a: 'etwa 4 400 000 km', d: ['etwa 40 000 km', 'etwa 440 000 km', 'etwa 44 000 000 km'], why: 'Die Sonne hat einen Umfang von rund 4,4 Millionen km. (40 000 km ist der Umfang der Erde!)' },
    { L: 3, q: 'Stimmt das? „Im Sommer (bei uns auf der Nordhalbkugel) ist die Erde etwas weiter von der Sonne entfernt als im Winter.“', a: 'Ja, das stimmt.', d: ['Nein, es ist genau umgekehrt.', 'Nein, der Abstand ist immer genau gleich.'], why: 'Die Erde ist Anfang Januar am sonnennächsten. Die Jahreszeiten entstehen also nicht durch den Abstand zur Sonne.' },
  ];

  E.registerTemplate({
    id: 'sm.fakten.quiz', version: 1, skillId: 'sm.fakten', levels: [1, 2, 3],
    doc: 'Fact quiz Sonne/Mond/Licht with order-of-magnitude distractors (factor 10, wrong unit km/h vs km/s, Erdumfang vs Sonnenumfang). L1: everyday facts. L2: distances, light times, size ratio. L3: surprising facts (seasons vs distance, temperature).',
    params(rng, level) { const pool = FACTS.map((f, i) => i).filter(i => FACTS[i].L === level); return { i: rng.pick(pool), k: rng.int(0, 99) }; },
    canonical: p => p.i + ':' + p.k,
    build(p, level, rng) {
      const f = FACTS[p.i];
      return {
        prompt: f.q,
        answer: choice(rng, f.a, f.d.map(t => ({ text: t, msg: 'Nicht ganz. Achte auf die Größenordnung.' })), Math.min(4, f.d.length + 1)),
        hints: ['Schätze zuerst die **Größenordnung**: eher Tausende, Hunderttausende oder Millionen?', 'Streiche Antworten, die eine Zehnerpotenz zu groß oder zu klein sind, oder die falsche Einheit haben.', 'Vergleiche mit Bekanntem: Die Erde hat einen Umfang von etwa 40 000 km.'],
        solution: '**' + f.a + '**. ' + f.why,
        alt: 'Merkhilfe: Licht braucht vom Mond gut 1 Sekunde, von der Sonne gut 8 Minuten. Die Sonne ist also etwa 400-mal so weit weg wie der Mond.',
      };
    },
    verify(p, q) { const c = q.answer.options.find(o => o.id === q.answer.correct).text; return c === FACTS[p.i].a && FACTS[p.i].L === q.level; },
  });

  E.registerTemplate({
    id: 'sm.licht.laufzeit', version: 1, skillId: 'sm.lichtlaufzeit', levels: [2, 3, 4],
    doc: 'Light travel time by proportional reasoning with c = 300 000 km/s. L2: distance multiple of 300 000 km -> t in s (integer) or Mond 384 000 km -> 1,28 s. L3: Erde–Sonne 149 600 000 km -> t in s rounded to whole seconds, or in min rounded to 1 decimal. L4: reverse, signal time -> distance in km. Misconceptions: multiplying instead of dividing; forgetting 60 s = 1 min.',
    params(rng, level) {
      if (level === 2) return rng.bool(0.7) ? { m: 'ts', s: String(300000 * rng.int(2, 30)) } : { m: 'ts', s: '384000' };
      // mean distances of planets from the sun in km (Merkur, Venus, Erde, Mars, Jupiter)
      if (level === 3) return { m: rng.pick(['ts_round', 'tmin']), s: String(rng.pick([57900000, 108200000, 149600000, 227900000, 778500000, 150000000])) };
      return { m: 'dist', tmin: rng.int(2, 20) };
    },
    canonical: p => JSON.stringify(p),
    build(p) {
      const c = F(300000);
      const base = { alt: 'Dreisatz: 1 s → 300 000 km. Wie viele Sekunden braucht man für die ganze Strecke? So oft, wie 300 000 km in die Strecke passen.' };
      if (p.m === 'dist') {
        const t = F(p.tmin * 60); const s = c.mul(t);
        return Object.assign({ prompt: 'Ein Funksignal (es ist so schnell wie Licht, 300 000 km pro s) braucht von einer Raumsonde bis zur Erde **' + p.tmin + ' Minuten**. Wie weit ist die Sonde entfernt? Gib die Strecke in km an.',
          answer: { type: 'number', value: s.toString(), unit: 'km', misconceptions: [{ value: c.mul(p.tmin).toString(), msg: 'Rechne die Minuten zuerst in Sekunden um.', cat: 'unit_confusion' }, { value: t.div(c).toString(), msg: 'Hier musst du multiplizieren: Pro Sekunde kommen 300 000 km dazu.', cat: 'concept_confusion' }] },
          hints: ['In **jeder Sekunde** legt das Signal 300 000 km zurück.', p.tmin + ' min = ' + p.tmin * 60 + ' s.', 'Strecke = 300 000 km · ' + p.tmin * 60 + ' = ?'],
          solution: p.tmin + ' min = ' + t.toDE() + ' s. Strecke = 300 000 km · ' + t.toDE() + ' = **' + s.toDE() + ' km**.' }, base);
      }
      const s = F(p.s); const t = s.div(c);
      if (p.m === 'tmin') {
        const tm = t.div(60);
        return Object.assign({ prompt: 'Ein Planet ist **' + s.toDE() + ' km** von der Sonne entfernt. Wie viele **Minuten** braucht das Sonnenlicht bis zu ihm? Runde auf eine Nachkommastelle.',
          answer: { type: 'number', value: tm.toString(), unit: 'min', tolerance: '1/20', roundTo: 1, displayDec: 1, misconceptions: [{ value: t.toString(), tolerance: '1/2', msg: 'Das sind Sekunden. Teile noch durch 60.', cat: 'unit_confusion' }] },
          hints: ['Licht schafft 300 000 km pro Sekunde.', 'Zeit in s = ' + s.toDE() + ' : 300 000 = ' + t.toDE(2) + ' s.', 'Rechne in Minuten um: ' + t.toDE(2) + ' : 60 = ? Runde auf eine Stelle.'],
          solution: 't = ' + s.toDE() + ' km : 300 000 km/s = ' + t.toDE(2) + ' s = ' + t.toDE(2) + ' : 60 min ≈ **' + tm.round(1).toDE(1) + ' min**.' }, base);
      }
      const round = p.m === 'ts_round';
      return Object.assign({ prompt: 'Wie lange braucht Licht für eine Strecke von **' + s.toDE() + ' km**? Gib die Zeit in Sekunden an' + (round ? ', gerundet auf ganze Sekunden.' : '.'),
        answer: Object.assign({ type: 'number', value: t.toString(), unit: 's', misconceptions: [{ value: s.mul(c).toString(), msg: 'Hier musst du teilen: Wie oft passen 300 000 km in die Strecke?', cat: 'concept_confusion' }] }, round ? { tolerance: '1/2', roundTo: 0, displayDec: 0 } : {}),
        hints: ['Licht legt in jeder Sekunde 300 000 km zurück.', 'Wie oft passen 300 000 km in ' + s.toDE() + ' km? Das ist eine Division.', s.toDE() + ' : 300 000 = ?' + (round ? ' Dann runden.' : '')],
        solution: 't = ' + s.toDE() + ' km : 300 000 km/s = ' + (round ? t.toDE(2) + ' s ≈ **' + t.round(0).toDE() + ' s**' : '**' + t.toDE() + ' s**') + '.' }, base);
    },
    verify(p, q) {
      const v = F(q.answer.value);
      if (p.m === 'dist') return v.eq(F(p.tmin).mul(60).mul(300000));
      if (p.m === 'tmin') return v.mul(60).mul(300000).eq(F(p.s));
      return v.mul(300000).eq(F(p.s));
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
