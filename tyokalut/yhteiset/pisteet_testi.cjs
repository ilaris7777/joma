// Reilu pisteytys (Ilari 2026-12-24): sama reaktioaika = samat pisteet juontajalle ja katsojalle, kaikissa peleissä.
// Aja repojuuresta: node tyokalut/yhteiset/pisteet_testi.cjs   (ei tarvitse palvelinta; ulkoiset osoitteet estetään)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVA = fs.readFileSync(path.join(ROOT, 'kuvat/labyrintti/aloitus.webp'));
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const b = await chromium.launch(); let n = 0;
  const ok = (ehto, mika, lisa = '') => { assert(ehto, mika + ' ' + JSON.stringify(lisa)); n++; console.log('✓', mika, JSON.stringify(lisa)); };
  const sivu = async url => { const c = await b.newContext({ viewport: { width: 1600, height: 900 } }), pg = await c.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.route(u => !u.href.startsWith('http://localhost'), r => r.request().url().includes('wikimedia.org') ? r.fulfill({ body: KUVA, contentType: 'image/webp', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort());
    await pg.goto(`http://localhost:${srv.address().port}/${url}`); await pg.waitForTimeout(500); return pg; };
  const loppu = async (pg, peli) => { ok(!pg.errs.length, peli + ': ei JS-virheitä', pg.errs); await pg.context().close(); };

  await Promise.all([
  /* Biisivisa ja Wiki-visa: äänet oikean chat-käsittelyn läpi, sitten results() */
  ...[['Biisivisa', 'biisivisa.html?testi'], ['Wiki-visa', 'wikivisa.html?testi']].map(async ([peli, url]) => {
    const pg = await sivu(url);
    const r = await pg.evaluate(peli => {
      document.getElementById('delay').value = '8'; S.channel = 'ilaris'; S.opts = ['a', 'b', 'c', 'd']; S.shown = 4; S.correct = 0; S.total = 10; S.qi = 0; S.voteS = 20;
      S.q = { kind: 'abc', opts: S.opts }; S.song = { s: 'Artisti - Biisi', id: 'x', t: 'Biisi', a: 'Artisti' }; S.phase = 'vote'; S.votes = new Map(); S.host = null; S.game = {}; peli === 'Wiki-visa' ? nollaaTauot() : huikatTyhjaksi(); // huikat kerätään taukoihin
      const sano = (t, u, m) => { S.voteStart = performance.now() - t * 1000; onChat(u.toLowerCase(), u, m, ''); };
      sano(7, 'ilaris', 'a'); sano(15, 'Sama', 'a'); sano(11, 'Lyhyt', 'a'); sano(22, 'Pitka', 'a'); sano(12, 'Vaara', 'b');
      results(); const g = Object.fromEntries(Object.entries(S.game).map(([k, v]) => [k, v.p]));
      S.host = null; S.phase = 'grace'; sano(21, 'ilaris', 'a'); const myoha = S.host; S.game = {}; results();
      return { g, myoha, a: S.game['ilaris (juontaja)'].a };
    }, peli);
    const [h, s, l, p] = ['ilaris (juontaja)', 'Sama', 'Lyhyt', 'Pitka'].map(k => r.g[k]);
    ok(h === s && h > 0, peli + ': juontaja 7 s = katsoja 7 s omasta kellostaan', r.g); ok(l >= s && p <= s && p >= .75 * s && r.g.Vaara === 0, peli + ': viive-ero 4–15 s maksaa enintään neljänneksen');
    ok(r.myoha === null, peli + ': juontajan aika loppuu ajastimeen'); ok(r.a === 0, peli + ': vastaamatta jättäneelle juontajalle ei liigapistettä');
    if (peli === 'Wiki-visa') {
      const w = await pg.evaluate(() => {
        const vuosi = (host, v) => { S.q = { kind: 'year', y: 1969, tol: 3 }; S.host = host; S.yAvg = null; S.votes = new Map(v.map(y => ['u' + y, { name: 'u' + y, y, t: 1 }])); S.game = {}; resultsYear(); return Object.fromEntries(Object.entries(S.game).map(([k, x]) => [k, x.p])); };
        const jarj = o => { S.q = { kind: 'order', order: 'abcd' }; S.host = o; S.votes = new Map([['x', { name: 'x', o, t: 1 }]]); S.game = {}; resultsOrder(); return [S.game.x.p, S.game['ilaris (juontaja)'].p]; };
        const kisa = () => { S.q = { kind: 'race', target: 'Maali', ans: 'Maali' }; S.race = { at: 'x', path: ['x', 'Maali'], step: 4, max: 6, names: new Map([['ahkera', 'Ahkera'], ['kerran', 'Kerran'], ['ilaris', 'Ilaris']]), voters: new Map([['ahkera', 4], ['kerran', 1], ['ilaris', 2]]) }; S.game = {}; raceEnd(true); return Object.fromEntries(Object.entries(S.game).map(([k, x]) => [k, x.p])); };
        const vapaa = () => { S.q = { kind: 'free', ans: 'Suomi', alts: ['Suomi'] }; S.voteS = 40; S.host = 1; S.hostOk = true; S.hostT = 10; S.votes = new Map([['n', { name: 'Nopea', ok: true, t: 16, g: '' }], ['h', { name: 'Hidas', ok: true, t: 23, g: '' }]]); S.game = {}; showTallyFree(); (S.timers || []).forEach(t => { clearTimeout(t); clearInterval(t); }); revealFree(); return { p: Object.fromEntries(Object.entries(S.game).map(([k, x]) => [k, x.p])), juo: S.drinkers.host }; };
        return { k: kisa(), f: vapaa(), v: vuosi(1969, [1969, 1971, 1972, 1973, 1976, 2005]), j: ['abcd', 'abdc', 'bcad', 'dbca', 'dcba'].map(jarj) };
      });
      ok(w.v['ilaris (juontaja)'] === 150 && w.v.u1969 === 150, 'Wiki-visa vuosi: täsmälleen oikea 150 molemmille', w.v);
      ok(w.v.u1972 > w.v.u1973 && w.v.u1973 > 60 && w.v.u1973 > w.v.u1976 && w.v.u1976 > 0 && w.v.u2005 === 0, 'Wiki-visa vuosi: ei jyrkkää pudotusta');
      assert.deepEqual(w.k, { Ahkera: 100, Kerran: 25, 'ilaris (juontaja)': 50 }); ok(true, 'Wiki-visa kilpajuoksu: pisteet äänestettyjen askelten mukaan, juontaja kerran', w.k);
      ok(w.f.p.Nopea > w.f.p['ilaris (juontaja)'] && w.f.p['ilaris (juontaja)'] > w.f.p.Hidas && w.f.juo, 'Wiki-visa vapaa arvaus: 8 s omalla kellolla voittaa juontajan 10 s', w.f);
      assert.deepEqual(w.j, [[150, 150], [100, 100], [50, 50], [0, 0], [0, 0]]); ok(true, 'Wiki-visa järjestys: pisteet parien mukaan', w.j);
    }
    await loppu(pg, peli);
  }),

  /* Hinta oikein ja Labyrintti */
  ...[['Hinta oikein', 'hinta.html?testi&viive=8&aika=20&kanava=ilaris', 'HV'], ['Labyrintti', 'labyrintti.html?testi&aika=25&kanava=ilaris', 'LB']].map(async ([peli, url, olio]) => {
    const pg = await sivu(url);
    await pg.evaluate(o => { document.getElementById('setDelay').value = '8'; const g = window[o]; g.connect(); if (o === 'HV') g.S.mode = 'mix'; }, olio); await pg.waitForTimeout(300);
    await pg.evaluate(o => window[o].advance(), olio);
    await pg.waitForFunction(o => window[o].S.phase === 'play', olio, { timeout: 40000 });
    const r = await pg.evaluate(o => {
      const c = o === 'HV' ? S.item.correct : S.R.correct, K = o === 'HV' ? S : V, sano = (t, u, i) => { K.t0 = performance.now() - t * 1000; onChat(u.toLowerCase(), u, 'abcd'[i], ''); };
      if (o === 'LB') S.R.gates = 0;
      sano(7, 'ilaris', c); sano(15, 'Sama', c); sano(17, 'Sama', c); sano(11, 'Lyhyt', c); sano(19, 'Pitka', c); sano(9, 'Vaara', (c + 1) % 4);
      S.phase = 'grace'; sano(21, 'ilaris', (c + 1) % 4); const h = S.ans.get('ilaris').pick === c; clearTimers?.(); verdict();
      return { g: Object.fromEntries([...S.players.values()].map(p => [p.name, p.pts])), h, nop: document.getElementById(o === 'HV' ? 'fast' : 'verdict').innerText };
    }, olio);
    ok(r.g.ilaris === r.g.Sama && r.g.Sama > 0, peli + ': juontaja 7 s = katsoja 7 s, saman vastauksen toisto ei vie aikaa', r.g);
    ok(r.g.Lyhyt >= r.g.Sama && r.g.Pitka <= r.g.Sama && r.g.Pitka >= .75 * r.g.Sama && r.g.Vaara === 0, peli + ': viive-ero 4–12 s maksaa enintään neljänneksen'); ok(r.h, peli + ': juontaja ei voi vaihtaa vastausta ajan loputtua');
    await loppu(pg, peli);
  }),

  /* Humalazoom */
  (async () => { const pg = await sivu('nirmopelit.html?testi&aika=25&kanava=ilaris&kohde=Eiffel-torni,kissa');
    await pg.evaluate(() => { document.getElementById('setDelay').value = '8'; HZ.connect(); }); await pg.waitForTimeout(400);
    for (let i = 0; i < 3 && await pg.evaluate(() => ['pick', 'lobby'].includes(HZ.S.phase)); i++) { await pg.evaluate(() => HZ.advance()); await pg.waitForTimeout(400); if (await pg.evaluate(() => HZ.S.phase === 'pick')) await pg.keyboard.press('1'); }
    await pg.waitForFunction(() => HZ.S.phase === 'play', null, { timeout: 40000 });
    const r = await pg.evaluate(() => {
      const { S, chat, advance } = HZ, nimi = S.item.name, sano = (t, u, m) => { S.t0 = performance.now() - t * 1000; chat(u, m); };
      sano(7, 'ilaris', nimi); sano(9, 'Kopio', nimi); sano(15, 'Sama', nimi); S.shown = 4; sano(11, 'Arvaus', 'abcd'[S.correct]); sano(18, 'Kirjain', 'abcd'[S.correct]);
      const g = Object.fromEntries([...S.ans.values()].map(a => [a.name, a.pts])); advance(); return { g, phase: S.phase };
    });
    ok(r.g.ilaris === r.g.Sama && r.g.Kopio <= r.g.ilaris, 'Humalazoom: juontaja = katsoja, juontajan kopioija ei voita', r.g); ok(r.g.Arvaus === r.g.Kirjain && r.g.Kirjain < r.g.Sama, 'Humalazoom: sokkokirjain ei ole nopea');
    ok(r.phase === 'grace', 'Humalazoom: juontajan ohitus ei katkaise katsojilta vastausaikaa'); await loppu(pg, 'Humalazoom'); })(),

  /* Ristinolla ja Megaruksi: liigapisteet ja vuoron viivevara */
  ...[['Ristinolla', 'ristinolla.html?testi&viive=8&kanava=ilaris', 'RN'], ['Megaruksi', 'megaruksi.html?testi&viive=8&kanava=ilaris', 'MR']].map(async ([peli, url, o]) => {
    const pg = await sivu(url);
    await pg.evaluate(o => { document.getElementById('channel').value = 'ilaris'; window[o].connect(); }, o); await pg.waitForTimeout(300);
    await pg.evaluate(o => { const g = window[o]; for (const u of o === 'RN' ? ['Aa', 'Bb'] : ['Aa', 'Bb', 'Cc', 'Dd']) g.chat(u, '!pelaa'); }, o);
    for (let i = 0; i < 40 && await pg.evaluate(o => window[o].S.phase !== 'bet', o); i++) { await pg.evaluate(o => { if (['lobby', 'bracket'].includes(window[o].S.phase)) window[o].advance(); }, o); await pg.waitForTimeout(400); }
    const v = await pg.evaluate(async o => { const g = window[o], S = g.S, num = () => (S.betPair || S.betNums); const odota = ms => new Promise(r => setTimeout(r, ms));
      g.chat('Vkoikein', String(num()[0])); g.chat('Vkvaarin', String(num()[1])); S.betEnd = performance.now() - 3000; await odota(200); const auki = S.phase; g.chat('ilaris', String(num()[0])); const est = !S.bets.has('ilaris'); g.chat('Myoha', String(num()[0])); const my = S.bets.has('myoha');
      S.betEnd = performance.now() - 11000; for (let i = 0; i < 100 && S.phase !== 'play'; i++) await odota(50); const peli = S.phase; const id = S.turnId; S.turnEnd = performance.now() - 6000; await odota(300); const vara = S.turnId === id; S.turnEnd = performance.now() - 11000; for (let i = 0; i < 100 && S.turnId === id; i++) await odota(50); return { auki, est, my, peli, vara, ohi: S.turnId !== id }; }, o);
    assert.deepEqual(v, { auki: 'bet', est: true, my: true, peli: 'play', vara: true, ohi: true }); ok(true, peli + ': katsoja saa viiveen verran lisää, juontaja ei', v);
    const lp = await pg.evaluate(o => { const g = window[o], S = g.S; if (o === 'RN') g.toResult(S.cur.a, S.cur.b, 'viisi suoraan'); else g.toResult(0, 'testi'); const d = JSON.parse(localStorage.juomapelit_v1).ilaris.kausi; return Object.fromEntries(Object.entries(Object.values(d)[0]).map(([k, x]) => [k, x.lp])); }, o);
    ok(lp.Vkoikein === 4 && lp.Vkvaarin === 1 && Object.values(lp).filter(x => x === 10).length === (o === 'RN' ? 1 : 2) && Object.values(lp).includes(2), peli + ': voitto 10, häviö 2, veikkaus 4/1 LP', lp);
    await loppu(pg, peli);
  }),

  /* Liiga: saman ihmisen eri kirjoitusasut ovat yksi rivi */
  (async () => { const pg = await sivu('liiga.html');
    const r = await pg.evaluate(() => { const k = JomaKausi.nyt(), x = lp => ({ lp, a: 1, c: 1, g: { p: lp }, n: { i: lp } }); const c = { kausi: { [k]: { 'ilaris (juontaja)': x(5), Ilaris: x(7), Muu: x(3) } } }; JomaKausi.lisaa(c, 'p', [{ name: 'ilaris', lp: 1 }]); localStorage.juomapelit_v1 = JSON.stringify({ ilaris: c }); return JomaKausi.taulukko('ilaris').map(r => [r.name, r.lp, r.g.p]); });
    assert.deepEqual(r, [['ilaris', 13, 13], ['Muu', 3, 3]]); ok(true, 'Liiga: nimet yhdistyvät', r); await loppu(pg, 'Liiga'); })(),

  /* Kaksintaistelu ja laskentasääntö */
  (async () => { const pg = await sivu('zoomikuva.html');
    const r = await pg.evaluate(() => { const P = JomaPisteet, l = (t, host, viive) => P.laske({ t, host, viive, ikkuna: 20, perus: 100, lisa: 50 }); return { a: l(2, true, 8), b: l(10, false, 8), c: l(99, true, 8), v: [P.vara(0), P.vara(8)], k: [P.kopio(30, false, 8, { at: 5 }), P.kopio(9, false, 8, { at: 5 })] }; });
    assert.deepEqual(r, { a: 150, b: 150, c: 100, v: [0, 10], k: [.5, 1] }); ok(true, 'Yhteinen sääntö', r); await loppu(pg, 'Sääntö'); })(),
  ]);
  console.log(`\n${n} tarkistusta kunnossa`); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
