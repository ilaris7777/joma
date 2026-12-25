const { chromium } = require('playwright');
(async () => { const W = +(process.argv[2] || 1440), H = +(process.argv[3] || 860), f = process.argv[4] || 'wikivisa';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: W, height: H } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route(u => !u.href.startsWith('http://localhost'), r => r.abort());
  await pg.goto(`http://localhost:8650/${f}.html?testi`); await pg.click('#testBtn'); await pg.waitForTimeout(500);
  await pg.evaluate(`__bv.$ ? (__bv.$('count').value='5', __bv.$('delay').value='0', __bv.$('bots').value='17') : 0; window.__okP = .05; window.__drinkP = .85; __bv.PREFS.tSecs = 3; __bv.PREFS.special = false;`);
  if (f === 'wikivisa') await pg.click('.gcard[data-g="Sekalainen"]'); // peli ei ala ilman aihetta
  await pg.click('#startBtn'); await pg.evaluate("__bv.S.channel='omaquu'");
  const seen = new Set(); let n = 0;
  for (let i = 0; i < 600; i++) {
    const ph = await pg.evaluate('__bv.S.phase');
    if (!seen.has(ph) && ['drinkers', 'drinkwarn', 'drinking', 'drinkdone'].includes(ph)) { seen.add(ph); await pg.waitForTimeout(ph === 'drinkers' ? 2600 : ph === 'drinking' ? 9000 : ph === 'drinkdone' ? 1500 : 1200); await pg.screenshot({ path: `/tmp/wv/oma_${W}_${++n}_${ph}.png` }); if (ph === 'drinkers') { await pg.waitForTimeout(4200); await pg.screenshot({ path: `/tmp/wv/bar_${W}_${++n}_${ph}2.png` }); } }
    if (ph === 'drinkdone') { await pg.waitForTimeout(800); break; }
    if (ph === 'read' && await pg.evaluate('__bv.S.host===null')) await pg.keyboard.press(String(((await pg.evaluate('__bv.S.correct')) + 1) % 3 + 1));
    if (ph !== 'drinkwarn' && ph !== 'drinking' && ph !== 'drinkers' && await pg.evaluate('!!__bv.A?.fn')) await pg.keyboard.press('Space');
    if (ph === 'drinkers' && await pg.evaluate('__bv.Bar.tables().length') && await pg.evaluate('!!__bv.A?.fn') && seen.has('drinkers') && i % 1 === 0) { const sp = await pg.evaluate('__bv.S._tw = (__bv.S._tw||0)+1'); if (sp > 30) await pg.keyboard.press('Space'); }
    await pg.waitForTimeout(300);
  }
  console.log(f, W, [...seen], await pg.evaluate('[__bv.Bar.tables().length, __bv.Bar.people().length, __bv.Bar.isGroup(), !!document.getElementById("rankBox")]'), errs);
  await b.close(); })();
