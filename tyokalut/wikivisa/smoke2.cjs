const { chromium } = require('playwright');
const SHOT = '/tmp/wv/shots2/'; require('fs').mkdirSync(SHOT, { recursive: true });
(async () => {
  const W = +(process.argv[2] || 1440), topic = process.argv[3] || 'Sekalainen', specials = process.argv[4] || process.env.SP || '["järjestä","valhe","kartta","zoom","lahimmas","nimittaja","arvaa","kilpa"]';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: W, height: 860 } });
  const errs = [];
  if (process.env.FAST) await pg.addInitScript(() => { const f = +localStorage.fast || 4, st = setTimeout, si = setInterval; window.setTimeout = (fn, d, ...a) => st(fn, (d || 0) / 4, ...a); window.setInterval = (fn, d, ...a) => si(fn, (d || 0) / 4, ...a); const pn = performance.now.bind(performance); performance.now = () => pn() * 4; });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n')[1])); pg.on('console', m => m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text()) && errs.push('CONSOLE ' + m.text().slice(0, 160)));
  let tgt = 'Eurooppa';
  await pg.route(u => !u.href.startsWith('http://localhost'), async r => {
    const u = new URL(r.request().url());
    if (u.host === 'www.wikidata.org') return r.fulfill({ json: { entities: {} } });
    if (u.host === 'fi.wikipedia.org' && u.pathname.includes('summary')) { const t = decodeURIComponent(u.pathname.split('/').pop()).replace(/_/g, ' ');
      return r.fulfill({ json: { title: t, type: 'standard', extract: `${t} on testiartikkeli, joka kertoo asiasta perusteellisesti. Se tunnetaan erityisesti pitkästä historiastaan Euroopassa. Vuonna 1950 siitä tuli kuuluisa koko maailmassa. Nykyään sitä pidetään klassikkona. Viides lause kertoo ${t} vielä lisää.` } }); }
    if (u.host === 'fi.wikipedia.org' && u.pathname.endsWith('api.php')) {
      const p = u.searchParams;
      if (p.get('list') === 'backlinks') { tgt = p.get('bltitle'); return r.fulfill({ json: { query: { backlinks: [{ title: 'Maapallo' }, { title: 'Ruotsi' }] } } }); }
      const t = p.get('titles'); const links = t === 'Ruotsi' ? ['Tukholma', tgt, 'Norja'] : ['Ruotsi', 'Maapallo', 'Kissa', 'Helsinki', '1990-luku'];
      return r.fulfill({ json: { query: { pages: [{ title: t, links: links.map(title => ({ title })) }] } } });
    }
    return r.abort();
  });
  await pg.goto('http://localhost:8650/wikivisa.html?testi'); await pg.waitForTimeout(800);
  await pg.click('#testBtn'); await pg.waitForTimeout(600);
  await pg.click(`.gcard[data-g="${topic}"]`); await pg.waitForTimeout(400);
  await pg.evaluate(`__wv.$('count').value = '10'; __wv.$('delay').value = '0'; window.__okP = .5; __wv.PREFS.spFreq = 1; __wv.S.bank = 20;`);
  await pg.click('#startBtn'); await pg.waitForTimeout(300); await pg.evaluate("__wv.S.specials=" + specials + "; __wv.S.bank = 20; __wv.onChat('b_x','Sabotoija','!tuplaa'); __wv.onChat('b_y','Toinen','!tuplaa');");
  const phases = []; let n = 1; const shots = new Set(['read', 'vote', 'counting', 'judge', 'reveal', 'drinkers', 'rvote', 'board', 'end']);
  for (let step = 0; step < (+process.env.STEPS || 5000); step++) {
    const ph = await pg.evaluate('__wv.S.phase');
    if (phases[phases.length - 1] !== ph) {
      phases.push(ph); const qi = await pg.evaluate('__wv.S.qi');
      if (ph === 'read') console.log('Q', qi + 1, await pg.evaluate('(S=>S.q.kind + " " + S.q.type + " | " + S.q.text + " | " + (S.q.opts||S.q.items||[]).join(" / ") + " => " + S.q.ans)(__wv.S)'));
      if (shots.has(ph) && n < 120) { await pg.waitForTimeout(process.env.FAST ? 700 : ph === 'reveal' ? 5500 : 1800); n++; await pg.screenshot({ path: SHOT + `${W}_${String(n).padStart(3, '0')}_q${qi + 1}_${ph}.png` }); }
    }
    if (ph === 'end' || ph === 'loop') break;
    if (ph === 'read' || ph === 'vote') {
      const k = await pg.evaluate("__wv.S.host===null ? __wv.S.q.kind : ''");
      if (k === 'abc') await pg.keyboard.press('2');
      else if (k === 'order') for (const c of '2143') await pg.keyboard.press(c);
      else if (k === 'free') await pg.keyboard.press('Enter');
      else if (k === 'year') { const y = await pg.evaluate('Math.round(__wv.S.q.y * 1.05 + 1)'); for (const c of String(y)) await pg.keyboard.press(c); await pg.keyboard.press('Enter'); }
    }
    if (ph === 'judge') await pg.keyboard.press('1');
    if (await pg.evaluate('!!__wv.A.fn') && !['drinkwarn', 'drinking', 'judge'].includes(ph)) await pg.keyboard.press('Space');
    await pg.waitForTimeout(process.env.FAST ? 150 : 400);
  }
  console.log('phases', phases.join(' > '));
  console.log('bank', await pg.evaluate('__wv.S.bank'));
  console.log(errs.slice(0, 20).join('\n'));
  await b.close();
})();
