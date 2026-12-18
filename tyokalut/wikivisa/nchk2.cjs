const { chromium } = require('playwright');
(async () => { const b = await chromium.launch();
  for (const f of ['biisivisa', 'wikivisa']) for (const ch of ['ilaris', 'omaquu', 'nirmo', '__test']) {
    const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await pg.route(u => !u.href.startsWith('http://localhost'), r => r.abort());
    await pg.addInitScript(() => localStorage.setItem('biisivisa_asetukset', JSON.stringify({ nirmoOff: false })));
    await pg.goto(`http://localhost:8650/${f}.html?testi`); await pg.waitForTimeout(400);
    if (ch === '__test') await pg.click('#testBtn'); else { await pg.evaluate(c => { __bv.S.channel = c; __bv.S.joined = c; }, ch); await pg.click('#testBtn'); await pg.evaluate(c => { __bv.S.channel = c; __bv.S.joined = c; __bv.Nirmo.sync(); }, ch); }
    await pg.waitForTimeout(1300);
    const r = await pg.evaluate(() => [...document.querySelectorAll('#nirmoCard,.pnirmo')].map(e => e.id || e.className.split(' ')[0]) .map((n, i, a) => n + ':' + (getComputedStyle(document.querySelectorAll('#nirmoCard,.pnirmo')[i]).display !== 'none')));
    console.log(f, ch, r.join(' ')); await pg.close(); }
  await b.close(); })();
