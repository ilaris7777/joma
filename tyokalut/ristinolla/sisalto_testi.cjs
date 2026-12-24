/* Ristinollaturnaus: kesto, luovutus, poissaolijat, jono, erikoisottelut, yleisö, finaali ja F5 virtuaalikellolla.
   node tyokalut/ristinolla/sisalto_testi.cjs [turnauksia, oletus 3] [kuvakansio]. Käynnistää palvelimen itse.
   ALKU=n: ajaa vain turnaukset numerosta n alkaen (isompi simulointi erissä). */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KPL = +process.argv[2] || 3, ALKU = +(process.env.ALKU ?? -1), KUVAT = process.argv[3] || '';
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let vikoja = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) vikoja++; };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  await new Promise(r => srv.once('listening', r)); const base = `http://localhost:${srv.address().port}/ristinolla.html?testi&viive=8`, b = await chromium.launch();
  const sivu = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await c.newPage(); pg.virheet = []; pg.on('pageerror', e => pg.virheet.push(e.message)); await pg.route(u => !u.href.startsWith('http://localhost'), r => r.abort()); await pg.addInitScript({ path: path.join(__dirname, 'virtuaali.js') }); await pg.goto(base); return pg; };
  const aloita = (pg, n, o = {}) => pg.evaluate(([n, o]) => { document.getElementById('channel').value = 'ilaris'; RN.connect(); const P = Array.from({ length: n }, (_, i) => i ? 'Pelaaja' + i : 'ilaris'); P.forEach(u => RN.chat(u, '!pelaa1')); if (o.poissa) P.slice(-o.poissa).forEach(u => { __bot.poissa.add(u); __bot.poissa.add(u.toLowerCase()); }); if (!o.kasin) __bot.kaynnista({ pelaajat: P, katsojat: o.katsojat || 0, P: o.P, U: o.U, juonto: 'ilaris' }); RN.advance(); }, [n, o]);
  const kunnes = (pg, ehto, max = 600) => pg.evaluate(([e, m]) => { const f = new Function('S', 'O', 'return ' + e); return __v.aja(m * 1000, () => f(RN.S, RN.O)); }, [ehto, max]);
  const kuva = async (pg, n) => { if (KUVAT) { fs.mkdirSync(KUVAT, { recursive: true }); await pg.waitForTimeout(900); await pg.screenshot({ path: path.join(KUVAT, n + '.png') }); } };
  const virheet = async (pg, t) => { const v = [...pg.virheet, ...await pg.evaluate(() => __v.virheet)]; ok(!v.length, t + ': ei JS-virheitä', v.length ? v.slice(0, 2) : undefined); await pg.context().close(); };

  if (ALKU < 0) { // yksittäiset säännöt käsin
    const pg = await sivu(); await aloita(pg, 4, { kasin: true });
    ok(await pg.evaluate(() => RN.S.aanestys?.nro.join() === '5,6,7'), 'välierässä chat valitsee säännön'); await pg.evaluate(() => { for (const u of ['K1', 'K2']) RN.chat(u, '7'); RN.chat('K3', '5'); }); await kuva(pg, 'saanto');
    await kunnes(pg, "S.phase==='bet'"); ok(await pg.evaluate(() => RN.S.saanto === 'tupla'), 'eniten ääniä saanut sääntö tulee voimaan');
    await pg.evaluate(() => { const S = RN.S; for (const u of S.order) RN.chat(S.players.get(u).name, String(S.betPair[0])); RN.chat('K1', String(S.betPair[0])); RN.chat('K2', String(S.betPair[1])); });
    await kunnes(pg, "S.phase==='play'"); const s = await pg.evaluate(() => { const { S, O } = RN, G = O.pelit[0], n = i => S.players.get(O.pelaajat(G)[i]).name, o = {}; RN.chat('K1', 'c3'); RN.chat('K2', 'j10'); RN.chat('K3', 'c3'); o.ennen = document.getElementById('siirtoveikkaus').innerText; o.haamuEnnen = document.querySelectorAll('.haamu').length;
      RN.chat(n(0), 'j10'); o.osuma = S.osumat.get('k2')?.n; __v.aja(9500); o.haamu = document.querySelector('.haamu')?.id; o.jalkeen = document.getElementById('siirtoveikkaus').innerText; RN.chat(n(1), 'k10'); o.lisa = G.turn; RN.chat(n(1), 'k11'); o.sitten = G.turn; RN.chat('K2', '3'); RN.chat('K2', String(S.betPair[0])); o.mittari = document.getElementById('mittari').innerText; return o; });
    ok(!/C3/i.test(s.ennen) && !s.haamuEnnen && /3 veikkausta/.test(s.ennen), 'ennen siirtoa näkyy vain veikkausten määrä'); ok(s.osuma === 1 && s.haamu === 'c42' && /C3/.test(s.jalkeen), 'haamu ja suosikki näkyvät siirron jälkeen', s.haamu); ok(s.lisa === 1 && s.sitten === 0, 'tuplavastaus: ◯ siirtää kahdesti'); ok(/100 %/.test(s.mittari), 'voittajamittari elää', s.mittari.replace(/\s+/g, ' '));
    // luovutus, jono
    const l = await pg.evaluate(() => { const { S, O } = RN, u = O.pelaajat(O.pelit[0])[0], n = S.players.get(u).name; RN.chat('Uusi', '!pelaa1'); RN.chat(n, '!pelaa1'); RN.chat('Turha', '!pelaa1'); RN.chat('Turha', '!pois'); RN.chat(n, '!luovuta'); __v.aja(3000); return { vaihe: S.phase, juo: S.drinkers.find(d => d.id === u)?.why, jono: [...S.jono.keys()].length }; });
    ok(l.vaihe === 'result' && l.juo === 'luovutti' && l.jono === 2, '!luovuta päättää ottelun, luovuttaja juo, jono täyttyy', l);
    // molemmat poissa
    await kunnes(pg, "S.phase==='play'"); const t0 = await pg.evaluate(() => __v.nyt()); await kunnes(pg, "S.phase!=='play'", 200); const kesto = (await pg.evaluate(() => __v.nyt()) - t0) / 1000; ok(kesto < 80, 'molemmat poissa: ottelu ratkeaa', kesto.toFixed(0) + ' s');
    await kunnes(pg, "S.phase==='play'"); ok(await pg.evaluate(() => { const { S, O } = RN, G = O.pelit[0]; RN.advance(); const e = G.turn; __v.aja(18500); const nak = !document.getElementById('ohita').classList.contains('hidden'); RN.advance(); return e === 0 && nak && G.turn === 1 && S.players.get(O.pelaajat(G)[0]).warn > 0; }), 'juontaja ohittaa poissaolijan, ei liian aikaisin');
    await kunnes(pg, "S.phase==='end'", 900); await kuva(pg, 'loppu'); ok(await pg.evaluate(() => { __v.aja(4000); RN.advance(); return RN.S.phase === 'lobby' && RN.S.order.length === 2; }), 'jono täyttää seuraavan aulan'); await virheet(pg, 'säännöt');
  }
  if (ALKU < 0) { // F5 kesken rinnakkaisten otteluiden
    const pg = await sivu(); await aloita(pg, 20, { katsojat: 10 }); await kunnes(pg, "S.phase==='bet'"); await pg.evaluate(() => __v.aja(16000)); await kuva(pg, 'veikkaus2'); await kunnes(pg, "S.phase==='play'"); await pg.evaluate(() => __v.aja(130000)); await kuva(pg, 'duo');
    const ota = () => pg.evaluate(() => JSON.stringify({ l: RN.O.pelit.map(G => [...G.board].join('')), t: RN.O.pelit.map(G => G.turn), r: RN.S.rounds, p: [...RN.S.players], b: [...RN.S.bets, ...RN.S.bets2] })); const e = await ota(); await pg.reload(); ok(await pg.evaluate(() => RN.S.phase) === 'play' && await ota() === e, 'F5 jatkaa samasta asemasta'); await kuva(pg, 'f5');
    await pg.evaluate(() => { const P = RN.S.order.map(u => RN.S.players.get(u).name); __bot.kaynnista({ pelaajat: P, katsojat: 10 }); }); ok(await kunnes(pg, "S.phase==='end'", 7200), 'turnaus pelataan loppuun F5:n jälkeen'); await virheet(pg, 'F5');
  }
  if (KUVAT) { // yksi lauta ja finaali
    const pg = await sivu(); await aloita(pg, 2, { katsojat: 20 }); await kunnes(pg, "S.phase==='play'&&S.moves===9"); await kunnes(pg, "document.querySelector('.haamu')", 200); await kuva(pg, 'finaali'); await kunnes(pg, "S.phase==='play'&&!O.pelit[0].tauko&&S.moves>5"); await pg.evaluate(() => { RN.O.pelit[0].t0 -= 170000; }); await kunnes(pg, "O.pelit[0].viim!=null&&O.pelit[0].viim<5"); await kuva(pg, 'viimeiset'); await kunnes(pg, 'O.pelit[0].tauko'); await kuva(pg, 'era'); await kunnes(pg, "S.phase==='end'", 1800); await virheet(pg, 'kuvat');
  }
  // kokonaisia turnauksia
  const koot = [2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 16, 17, 20, 25, 32, 40], tulos = {}; let ottelut = [], rikki = [];
  for (let i = Math.max(0, ALKU); i < Math.max(0, ALKU) + KPL; i++) {
    const n = i % 4 === 3 ? 20 : koot[(i * 3 + (i / 16 | 0)) % koot.length], o = [{}, { katsojat: 20 }, { P: .85, U: .08, katsojat: 5 }, { poissa: Math.ceil(n / 3), katsojat: 50 }][(i * 5 + (i / 4 | 0)) % 4], pg = await sivu();
    await pg.evaluate(() => { const O = RN.S; window.__o = []; let ed = '', a = 0; setInterval(() => { const p = O.phase; if (p !== ed) { if (p === 'play') a = __v.nyt(); if (ed === 'play') __o.push([(__v.nyt() - a) / 60000, RN.O.pelit[0].how, O.toka ? 'pari' : O.cur.r === O.rounds.length - 1 ? 'finaali' : O.saanto === 'pika' ? 'pika' : 'yksi']); ed = p; } }, 100); });
    await aloita(pg, n, o); const loppu = await kunnes(pg, "S.phase==='end'", 5 * 3600);
    const r = await pg.evaluate(() => { const S = RN.S, v = []; for (const u of S.order) { const p = S.players.get(u); if (p.warn >= 3 && !p.out) v.push(u + ' varoitukset'); } if (S.rounds.flat().some(m => m.w === undefined)) v.push('ratkeamaton pari'); const h = S.rounds.flat().filter(m => m.how).length, hav = S.order.filter(u => S.players.get(u).lost).length; if (h !== hav) v.push('häviäjiä ' + hav + '/' + h); return { min: __v.nyt() / 60000, v, o: __o, h, e: __v.virheet, juomat: Object.values(S.drinks).reduce((a, b) => a + b, 0) / Math.max(1, S.betStats.size) }; });
    if (!loppu || r.v.length || r.e.length || pg.virheet.length) rikki.push([n, o, loppu, r.v, r.e.slice(0, 1), pg.virheet.slice(0, 1)]); if (!o.poissa) (tulos[n] ??= []).push(r.min); ottelut.push(...r.o); await pg.context().close();
  }
  const q = (a, p) => { a = [...a].sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1); };
  ok(!rikki.length, `${KPL} turnausta loppuun ilman jumeja ja sääntövirheitä`, rikki.length ? rikki.slice(0, 3) : undefined);
  for (const l of ['yksi', 'pari', 'pika', 'finaali']) { const a = ottelut.filter(x => x[2] === l && !/pudotus|poissa/.test(x[1])).map(x => x[0]); if (a.length) console.log('  ', l, a.length, 'kpl, min: mediaani', q(a, .5), '90 %', q(a, .9), 'pisin', q(a, 1)); }
  console.log('   turnaus min:', Object.entries(tulos).map(([n, a]) => n + ' pel. ' + q(a, .5)).join(', '));
  const yks = ottelut.filter(x => x[2] !== 'finaali').map(x => x[0]); if (yks.length) ok(Math.max(...yks) < 7.2, 'ottelu enintään noin 7 min', q(yks, 1));
  await b.close(); srv.close(); console.log(vikoja ? vikoja + ' VIRHETTÄ' : 'kaikki kunnossa'); process.exit(vikoja ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
