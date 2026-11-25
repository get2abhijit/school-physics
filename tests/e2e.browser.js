// Browser end-to-end test of index.html with Playwright + local Chrome.
// Run: NODE_PATH=/opt/npm-tools/node_modules node tests/e2e.browser.js
'use strict';
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
const SHOTS = path.join(__dirname, '..', 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let failures = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { failures++; console.log('FAIL:', msg); } }

// Answer the current question correctly through the real UI controls.
async function answerCurrent(page, mode = 'correct') {
  const info = await page.evaluate(() => {
    const S = JSON.parse(localStorage.getItem('physik7.v1'));
    const q = PhysikEngine.fromSpec(S.session.specs[S.session.i]);
    return { a: q.answer, cur: S.session.cur, id: q.id };
  });
  const a = info.a;
  if (a.type === 'number') await page.fill('#ans', mode === 'correct' ? a.value : '999999');
  else if (a.type === 'expression') await page.fill('#ans', mode === 'correct' ? a.expected : 'x');
  else if (a.type === 'choice') { const id = mode === 'correct' ? a.correct : a.options.find(o => o.id !== a.correct).id; await page.check(`input[name=ch][value="${id}"]`); }
  else if (a.type === 'multi') { for (const o of a.options) { const want = mode === 'correct' ? a.correct.includes(o.id) : !a.correct.includes(o.id); const el = page.locator(`input[name=mu][value="${o.id}"]`); if (want) await el.check(); else await el.uncheck(); } }
  else if (a.type === 'match') { for (const r of a.rows) { const col = a.correct[r.id]; const sel = page.locator(`select[data-r="${r.id}"]`); if (await sel.count()) await sel.selectOption(col); else await page.check(`input[name="m_${r.id}"][value="${col}"]`); } }
  else if (a.type === 'order') { // bubble items into place with the ▲ buttons
    for (let target = 0; target < a.correct.length; target++) {
      for (;;) { const order = await page.evaluate(() => JSON.parse(localStorage.getItem('physik7.v1')).session.cur.order); const pos = order.indexOf(a.correct[target]); if (pos === target) break; await page.click(`[data-up="${pos}"]`); }
    }
  }
  await page.click('#check');
  return info;
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const requests = []; page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) requests.push(r.url()); });

  await page.goto(URL);
  ok(await page.locator('h1').innerText() === 'Hallo! Was möchtest du heute üben?', 'start view');
  await page.screenshot({ path: path.join(SHOTS, '01-start.png') });

  // --- practice flow: Frequenz, L1, 5 questions
  await page.goto(URL + '#ueben');
  await page.selectOption('#sk', 'ak.frequenz');
  await page.check('input[name=lv][value="1"]'); await page.check('input[name=n][value="5"]');
  await page.click('#setup button[type=submit]');
  ok(await page.locator('.prompt').count() === 1, 'question shown');
  // invalid input
  await page.fill('#ans', 'abc'); await page.click('#check');
  ok((await page.locator('.fb').innerText()).includes('Eingabe prüfen'), 'invalid input feedback');
  // wrong input
  await page.fill('#ans', '999999'); await page.click('#check');
  ok((await page.locator('.fb').innerText()).includes('Noch nicht richtig'), 'wrong feedback');
  // hints: open Tipp 2 and Lösungsweg directly
  await page.click('[data-h="1"]'); await page.click('[data-h="3"]');
  ok(await page.locator('.hintbox').count() === 2, 'two hint boxes');
  ok((await page.locator('.hintbox').last().innerText()).includes('Antwort:'), 'solution shows answer');
  await page.screenshot({ path: path.join(SHOTS, '02-question-hints.png'), fullPage: true });
  // reload keeps session + hints
  await page.reload();
  ok(await page.locator('.hintbox').count() === 2, 'session survives reload');
  await answerCurrent(page);
  ok((await page.locator('.fb').innerText()).includes('Richtig'), 'correct after reload');
  await page.click('#next');
  for (let k = 1; k < 5; k++) { await answerCurrent(page); ok((await page.locator('.fb').innerText()).includes('Richtig'), 'q' + k + ' correct'); await page.click('#next'); }
  ok((await page.locator('h1').innerText()) === 'Geschafft!', 'summary');
  await page.screenshot({ path: path.join(SHOTS, '03-summary.png') });

  // --- every skill at every level: answer 2 questions correctly via the UI controls
  const skills = await page.evaluate(() => PhysikEngine.CATALOG.chapters.flatMap(c => c.skills.map(s => s.id)));
  const typesSeen = new Set();
  for (const sk of skills) for (const lv of [1, 2, 3, 4]) {
    await page.goto(URL + '#ueben'); await page.evaluate(() => { const S = JSON.parse(localStorage.getItem('physik7.v1')); S.session = null; localStorage.setItem('physik7.v1', JSON.stringify(S)); }); await page.reload();
    await page.selectOption('#sk', sk); await page.check(`input[name=lv][value="${lv}"]`); await page.check('input[name=n][value="5"]');
    await page.click('#setup button[type=submit]');
    for (let k = 0; k < 2; k++) {
      const info = await answerCurrent(page); typesSeen.add(info.a.type);
      const fb = await page.locator('.fb').innerText();
      ok(fb.includes('Richtig'), `${sk} L${lv} ${info.id} (${info.a.type}) -> ${fb.replace(/\n/g, ' ')}`);
      await page.click('#next');
    }
    if (sk === 'ak.oszillogramm' && lv === 2) await page.screenshot({ path: path.join(SHOTS, '04-oszillogramm.png'), fullPage: true });
  }
  ok(['number', 'choice', 'multi', 'match', 'order', 'expression'].every(t => typesSeen.has(t)), 'all answer types exercised: ' + [...typesSeen]);

  // --- progress view
  await page.goto(URL + '#fortschritt');
  const rows = await page.locator('table.stack tbody tr').count();
  ok(rows === skills.length, 'progress rows');
  await page.screenshot({ path: path.join(SHOTS, '05-progress.png'), fullPage: true });

  // --- worksheet
  await page.goto(URL + '#arbeitsblatt');
  await page.check('input[name=wsk][value="ak.frequenz"]'); await page.check('input[name=wsk][value="ak.diagramm"]'); await page.check('input[name=wsk][value="ak.oszillogramm"]');
  await page.check('input[name=wn][value="10"]');
  await page.click('#wsf button[type=submit]');
  ok(await page.locator('.sheet.student .wsq').count() === 10, 'worksheet has 10 questions');
  ok(await page.locator('.sheet.key li').count() === 10, 'answer key has 10 entries');
  await page.evaluate(() => document.body.classList.add('print-student'));
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: path.join(SHOTS, 'arbeitsblatt-schueler.pdf'), format: 'A4' });
  await page.evaluate(() => { document.body.classList.remove('print-student'); document.body.classList.add('print-key'); });
  await page.pdf({ path: path.join(SHOTS, 'arbeitsblatt-loesung.pdf'), format: 'A4' });
  await page.emulateMedia({ media: 'screen' });

  // --- export / delete
  await page.goto(URL + '#fortschritt');
  await page.click('#del'); await page.click('#dy');
  ok(await page.evaluate(() => localStorage.getItem('physik7.v1')) === null, 'delete all data');

  // --- mobile + dark
  const m = await browser.newContext({ viewport: { width: 375, height: 800 }, colorScheme: 'dark' });
  const mp = await m.newPage(); mp.on('pageerror', e => errors.push('mobile: ' + e.message));
  await mp.goto(URL + '#ueben'); await mp.selectOption('#sk', 'ak.diagramm'); await mp.check('input[name=lv][value="2"]'); await mp.click('#setup button[type=submit]');
  const sw = await mp.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 375, 'no horizontal overflow on phone: ' + sw);
  await mp.screenshot({ path: path.join(SHOTS, '06-mobile-dark.png'), fullPage: true });

  ok(errors.length === 0, 'no JS errors: ' + errors.join(' | '));
  ok(requests.length === 0, 'no network requests: ' + requests.join(', '));
  await browser.close();
  console.log(`E2E: ${checks - failures}/${checks} checks passed`);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
