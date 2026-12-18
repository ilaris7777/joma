const { chromium } = require('playwright');
const SHOT = '/tmp/wv/shots/'; require('fs').mkdirSync(SHOT, { recursive: true });
(async () => {
  const W = +(process.argv[2] || 1440), topic = process.argv[3] || 'Maantiede', count = process.argv[4] || '8';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: W, height: 860 } });
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => m.type() === 'error' && errs.push('CONSOLE ' + m.text().slice(0, 160)));
  await pg.route(u => !u.href.startsWith('http://localhost'), r => r.abort());
  await pg.goto('http://localhost:8650/wikivisa.html?testi'); await pg.waitForTimeout(800); await pg.screenshot({ path: SHOT + `${W}_00_connect.png` });
  await pg.click('#testBtn'); await pg.waitForTimeout(600);
  await pg.click(`.gcard[data-g="${topic}"]`); await pg.waitForTimeout(400); await pg.screenshot({ path: SHOT + `${W}_01_setup.png` });
  await pg.evaluate(`__wv.$('count').value = '${count}'; __wv.$('delay').value = '0'; window.__okP = .5;`);
  await pg.click('#startBtn'); await pg.waitForTimeout(300); await pg.evaluate("__wv.S.specials=" + (process.argv[5]||'["vuosiluku","lause","suosio"]') + "");
  const phases = []; let n = 1; const shots = new Set(['read', 'vote', 'counting', 'reveal', 'drinkers', 'drinking', 'board', 'mentions', 'end', 'gvote']);
  for (let step = 0; step < 4000; step++) {
    const ph = await pg.evaluate('__wv.S.phase');
    if (phases[phases.length - 1] !== ph) {
      phases.push(ph); const qi = await pg.evaluate('__wv.S.qi');
      if (ph === 'read') console.log('Q', qi + 1, await pg.evaluate('(S=>S.q.type + " | " + S.q.text + " | " + (S.q.opts||[]).join(" / ") + " => " + S.q.ans)(__wv.S)'));
      if (shots.has(ph) && n < 80) { await pg.waitForTimeout(ph === 'reveal' ? 4300 : ph === 'drinking' ? 3000 : 1600); n++; await pg.screenshot({ path: SHOT + `${W}_${String(n).padStart(2, '0')}_q${qi + 1}_${ph}.png` }); }
    }
    if (ph === 'end' || ph === 'loop') break;
    if (ph === 'read') {
      if (await pg.evaluate("__wv.S.host===null && __wv.S.q.kind!=='year'")) await pg.keyboard.press('2');
      else if (await pg.evaluate("__wv.S.host===null && __wv.S.q.kind==='year'")) { const y = await pg.evaluate('__wv.S.q.y + 4'); for (const c of String(y)) await pg.keyboard.press(c); await pg.keyboard.press('Enter'); }
    }
    if (await pg.evaluate('!!__wv.A.fn') && !['drinkwarn', 'drinking'].includes(ph)) await pg.keyboard.press('Space');
    await pg.waitForTimeout(400);
  }
  console.log('phases', phases.join(' > '));
  console.log('stats', JSON.stringify(await pg.evaluate('Object.entries(__wv.S.game).slice(0,5)')));
  console.log(errs.slice(0, 20).join('\n'));
  await b.close();
})();
