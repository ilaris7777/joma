// Hinta oikein: savutesti (Playwright). node tyokalut/hinta/testi.cjs [moodi]  — palvelin: python3 -m http.server 8650 repon juuressa
const { chromium } = require('playwright');
(async () => {
  const mode = process.argv[2] || 'mix', b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://localhost:${process.env.PORT || 8650}/hinta.html?testi&nopea=4&aika=8&viive=0&kanava=testikanava`);
  await p.evaluate(() => HV.connect());
  await p.evaluate(m => { HV.S.mode = m; }, mode);
  await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/h_lobby.png' });
  await p.evaluate(() => HV.advance());
  const users = ['matti', 'liisa', 'pekka', 'testikanava', 'anna'];
  let shots = 0;
  for (let t = 0; t < 400; t++) {
    const ph = await p.evaluate(() => HV.S.phase);
    if (ph === 'catvote') { const V = ['1', 'alko', 'ikea', '7', 'sekoitus', 'pelit', '2', 'tori']; for (const u of users) await p.evaluate(([u, a]) => HV.chat(u, a), [u, V[Math.floor(Math.random() * V.length)]]); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/h_vote.png' }); await p.evaluate(() => HV.advance()); await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/h_vote2.png' }); await p.waitForTimeout(4000); continue; }
    if (ph === 'play') {
      for (const u of users) await p.evaluate(([u, a]) => HV.chat(u, a), [u, 'abcd'[Math.floor(Math.random() * 4)]]);
      if (shots === 0) { await p.waitForTimeout(1200); await p.screenshot({ path: '/tmp/h_play.png' }); shots++; }
      await p.waitForTimeout(500); continue;
    }
    if (ph === 'result' && shots === 1) { await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/h_result.png' }); shots++; }
    if (ph === 'bar') { await p.waitForTimeout(3000); for (const u of users) await p.evaluate(u => HV.chat(u, '!juotu'), u); if (shots === 2) { await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/h_bar.png' }); shots++; } await p.evaluate(() => HV.advance()); }
    if (ph === 'end') break;
    await p.waitForTimeout(250);
  }
  await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/h_end.png' });
  const r = await p.evaluate(() => ({ phase: HV.S.phase, round: HV.S.round, hist: HV.S.hist.map(h => h.cat + ':' + h.price), players: [...HV.S.players.values()].map(x => x.name + ' ' + x.pts + ' d' + x.drinks) }));
  // hintavaihtoehtojen tarkistus: oikea sija tasainen, kaikki eri hintoja, nousevassa järjestyksessä
  const o = await p.evaluate(() => { const cnt = [0, 0, 0, 0]; let bad = 0; for (const c of Object.keys(HV.DATA)) for (const it of HV.DATA[c].slice(0, 300)) { const m = HV.makeOptions(it[1], c); cnt[m.correct]++; if (m.opts[m.correct] !== it[1] || m.opts.some((v, i) => i && v <= m.opts[i - 1])) bad++; } return { cnt, bad }; });
  console.log(JSON.stringify(r), JSON.stringify(o), 'errors:', errs.slice(0, 5));
  await b.close();
})();
