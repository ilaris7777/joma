// Shakkikello (js/yhteiset/kello.js) Ristinollassa ja Megaruksissa: ajan luku, asetukset, viivehyvitys, häviö ajalla, tauko, vaihto.
// Aja: node tyokalut/yhteiset/kello_testi.cjs (oma palvelin, virtuaalikello, noin 10 s)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(+process.env.PORTTI || 0);
const KELLO = () => { // __step(ms) kuluttaa ajan
  let now = 1000, id = 1; const T = new Map(); Performance.prototype.now = () => now;
  const add = (f, ms, rep) => { T.set(++id, { f, t: now + Math.max(1, +ms || 0), rep }); return id; };
  window.setTimeout = (f, ms) => add(f, ms, 0); window.setInterval = (f, ms) => add(f, ms, Math.max(1, ms));
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = i => T.delete(i);
  window.requestAnimationFrame = f => window.__piilossa ? 0 : add(() => f(now), 100, 0);
  window.__step = ms => { const end = now + ms; for (;;) { let k = null, b = null; for (const [i, x] of T) if (x.t <= end && (!b || x.t < b.t)) { k = i; b = x; } if (!b) break; now = Math.max(now, b.t); if (b.rep) b.t = now + b.rep; else T.delete(k); b.f(); } now = end; };
};
let viat = 0; const ok = (n, v, x = '') => { if (!v) viat++; console.log((v ? 'OK   ' : 'VIKA ') + n + (v ? '' : '  ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch(), O = 'http://localhost:' + srv.address().port;
  const sivu = async (peli, viive = 8, tallessa) => { const c = await b.newContext({ viewport: { width: 1280, height: 720 } }); await c.route(u => !u.href.startsWith(O), r => r.abort()); await c.addInitScript(KELLO);
    if (tallessa) await c.addInitScript(([k, v]) => localStorage.getItem(k) || localStorage.setItem(k, v), [peli + '_asetukset', JSON.stringify(tallessa)]);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(`${O}/${peli}.html?testi&viive=${viive}`);
    await p.evaluate(() => { window.G = window.RN || window.MR; window.S = G.S; window.kellot = () => Object.fromEntries([...document.querySelectorAll('[data-kello]')].map(e => [e.dataset.kello, e.textContent]));
      window.sek = u => { const [m, s] = kellot()[u].split(':'); return m * 60 + +s; };
      window.alku = (ns, koko, vuoro) => { for (const [k, v] of [['koko', koko], ['vuoro', vuoro]]) { const e = document.querySelector(`.aikaRivi[data-k=${k}] input`); e.value = v; e.dispatchEvent(new Event('change')); }
        document.getElementById('channel').value = 'ilaris'; G.connect(); ns.forEach((n, i) => G.chat(n, window.MR ? '!pelaa' + (i % 2 + 1) : '!pelaa1')); G.advance(); if (window.RN) { S.aanestys = null; G.advance(); } /* ei arvottua erikoissääntöä */ S.betEnd = -1e9; __step(200); return S.phase; };
      window.vuorossa = () => window.RN ? [S.cur.a, S.cur.b][S.turn] : G.curPlayer(); });
    return p; };
  const sulje = async p => { ok('  ei JS-virheitä', !p.errs.length, p.errs); await p.context().close(); };

  { const p = await sivu('ristinolla'), r = await p.evaluate(() => [['25', 'vuoro'], ['25 s', 'vuoro'], ['1:30', 'vuoro'], ['1', 'vuoro'], ['4', 'koko'], ['2,5', 'koko'], ['1:30', 'koko'], ['90 s', 'koko'], ['1 min 30 s', 'koko'], ['2h', 'koko'], ['1m30s', 'koko'], ['0', 'koko'], ['ei rajaa', 'koko'], ['5 s', 'koko'], ['moi', 'koko'], ['', 'koko'], ['0', 'vuoro'], ['-5', 'vuoro']].map(a => JomaKello.lue(...a)));
    ok('oma aika kirjoittamalla', JSON.stringify(r) === JSON.stringify([25, 25, 90, 3, 240, 150, 90, 90, 90, 7200, 90, 0, 0, 10, null, null, null, null]), r);
    await p.click('.aikaRivi[data-k=vuoro] button[data-s="15"]'); await p.fill('.aikaRivi[data-k=koko] input', '4:30'); await p.press('.aikaRivi[data-k=koko] input', 'Enter');
    ok('Enter kentässä ei yhdistä', await p.evaluate(() => S.phase) === 'connect'); await p.reload();
    ok('valinnat muistetaan', await p.evaluate(() => document.querySelector('[data-k=vuoro] .sel').dataset.s + ' ' + document.querySelector('[data-k=koko] input').value) === '15 4:30');
    await p.fill('.aikaRivi[data-k=koko] input', 'höpö'); await p.press('.aikaRivi[data-k=koko] input', 'Enter'); ok('kelvoton teksti palautuu', await p.inputValue('.aikaRivi[data-k=koko] input') === '4:30'); await sulje(p); }
  for (const [t, odotus] of [[{ v: 2, turn: '25', bet: '30' }, '20'], [{ v: 2, turn: '30', bet: '30' }, '30']]) { const p = await sivu('ristinolla', 8, t);
    ok(`vanha asetus ${t.turn} s → ${odotus} s`, await p.evaluate(() => document.querySelector('[data-k=vuoro] .sel').dataset.s + document.getElementById('setBet').value) === odotus + '30'); await sulje(p); }

  { const p = await sivu('ristinolla'), r = await p.evaluate(() => { const o = {}; o.ph = alku(['Aku', 'Beni'], '1', '20'); const a = vuorossa(); __step(9000); o.armo = sek(a); __step(6000); o.sitten = sek(a);
      const b = S.cur.a === a ? S.cur.b : S.cur.a; o.toinen = sek(b); G.chat(a, 'j10'); __step(12000); o.saastyy = sek(a); o.vaihtui = sek(b); __step(20000); o.ohi = [vuorossa() === a, S.players.get(b).warn, sek(b)]; return o; });
    ok('kello lähtee viiveen jälkeen ja käy vain omalla vuorolla', r.ph === 'play' && r.armo === 60 && r.sitten === 55 && r.toinen === 60 && r.saastyy === 55 && r.vaihtui === 58, r);
    ok('vuoroajan loppu: vuoro ohi, varoitus ja 20 s kellosta', r.ohi[0] && r.ohi[1] === 1 && r.ohi[2] === 40, r); await sulje(p); }
  { const p = await sivu('ristinolla'), r = await p.evaluate(() => { const o = {}; alku(['Aku', 'Beni', 'Cilla'], '10 s', '20'); /* kolme pelaajaa: välierä, ei paras kolmesta -finaali */ const a = vuorossa(), b = S.cur.a === a ? S.cur.b : S.cur.a; o.rengas = G.O.pelit[0].secs; __step(19000); o.viela = S.phase; __step(1500); o.ph = S.phase; o.nolla = kellot()[a]; o.teksti = document.getElementById('banner').textContent; __step(4000); o.w = S.cur.w === b; o.juo = S.drinkers.map(d => d.id).join() === a; o.warn = S.players.get(a).warn; return o; });
    ok('kokonaisaika loppui: vastustaja voittaa, hävinnyt juo', r.rengas === 10 && r.viela === 'play' && r.ph === 'won' && r.nolla === '0:00' && r.w && r.juo && r.warn === 0 && /vastustajan aika loppui/.test(r.teksti), r); await sulje(p); }
  { const p = await sivu('ristinolla'), r = await p.evaluate(() => { const o = {}; alku(['Ilaris', 'Beni'], '1', '30'); if (vuorossa() !== 'ilaris') G.chat('Beni', 'a1'); __step(5000); o.j = sek('ilaris'); window.__piilossa = true; __step(10000); o.piilo = sek('ilaris'); return o; });
    ok('juontajan kello lähtee heti, piilossa oleva ikkuna laskee oikein', r.j === 55 && r.piilo <= 46 && r.piilo >= 45, r); await sulje(p); }
  { const p = await sivu('ristinolla'), r = await p.evaluate(() => { alku(['Aku', 'Beni'], 'ei', '20'); return [S.phase, Object.keys(kellot()).length]; }); ok('ei rajaa: kelloja ei näytetä', r.join() === 'play,0', r); await sulje(p); }

  const nelja = ['Aa', 'Bb', 'Cc', 'Dd'];
  { const p = await sivu('megaruksi'), r = await p.evaluate(n => { const o = {}; alku(n, '10 s', '20'); G.chat(vuorossa(), 'a1'); while (S.choice) MR.closeChoice(); const u = vuorossa(), t = MR.curTeam(); o.n = Object.keys(kellot()).length; __step(20500); o.loppu = S.ended; o.teksti = document.getElementById('banner').textContent; __step(4000); o.ph = S.phase; o.juo = S.resultDrinkers.map(d => d.id).sort().join(); o.havio = [0, 2].map(i => S.order[i + t]).filter(Boolean).sort().join(); o.u = u; return o; }, nelja);
    ok('Megaruksi: pelaajan aika loppui, tiimi häviää', r.n === 4 && r.loppu && r.ph === 'result' && r.teksti.includes('aika loppui: ' + r.u[0].toUpperCase()), r); await sulje(p); }
  { const p = await sivu('megaruksi'), r = await p.evaluate(n => { const o = {}; alku(n, '1', '20'); const u = vuorossa(); __step(12000); o.ennen = sek(u); classVote(MR.curTeam(), u); __step(15000); o.valinta = !!S.choice; o.aikana = sek(u); MR.closeChoice(); __step(3000); o.jalkeen = sek(u);
      const T = S.T[MR.curTeam()]; T.bag = ['aika']; G.chat(u, 'aika'); o.pullo = sek(u); return o; }, nelja);
    ok('valinta pysäyttää kellon, Aikapullo antaa 10 s', r.ennen === 58 && r.valinta && r.aikana === 58 && r.jalkeen === 55 && r.pullo === 65, r); await sulje(p); }
  { const p = await sivu('megaruksi'), r = await p.evaluate(() => { const o = {}; alku(['Aa', 'Bb', 'Cc'], '1', '20'); o.k = kellot(); return o; }); ok('yksin tiimissä: kaksinkertainen aika', r.k.bb === '2:00' && r.k.aa === '1:00', r); await sulje(p); }
  { const p = await sivu('megaruksi'), r = await p.evaluate(n => { alku(n, '5', '20'); S.queue = [['q1'], []]; const u = S.order[0]; S.warn.set(u, 2); while (vuorossa() !== u) G.chat(vuorossa(), 'a' + (S.turnNo + 1)); __step(31000); __step(500); return [S.order.includes('q1'), kellot().q1]; }, nelja); ok('vaihtopelaaja saa täyden ajan', r[0] && r[1] === '5:00', r); await sulje(p); }
  { const p = await sivu('megaruksi'), r = await p.evaluate(n => { alku(n, '1', '60'); const u = vuorossa(); __step(71000); return [S.phase, S.drinkers.length, S.teams.flat().includes(u)]; }, nelja); ok('hylätty matsi keskeytyy ilman juomia', r.join() === 'lobby,0,false', r); await sulje(p); }
  { const p = await sivu('ristinolla'), r = await p.evaluate(() => { alku(['Aku', 'Beni', 'Cilla'], '10 s', '20'); const a = vuorossa(), M = S.moves; __step(19950); const n = performance.now(); Performance.prototype.now = () => n + 700; G.chat(a, 'j10'); return [S.phase, S.moves - M]; }); ok('siirto ajan loputtua ei kelpaa', r.join() === 'won,0', r); await sulje(p); }
  for (const peli of ['ristinolla', 'megaruksi']) { const p = await sivu(peli); await p.evaluate(() => { document.getElementById('channel').value = 'ilaris'; G.connect(); ['Aa', 'Bb'].forEach((x, i) => G.chat(x, '!pelaa' + (window.MR ? i + 1 : 1))); __step(1000); });
    await p.focus('.aikaRivi[data-k=vuoro] button[data-s="30"]'); await p.keyboard.press('Space'); ok(peli + ': välilyönti aikanapilla valitsee ajan, ei aloita', await p.evaluate(() => S.phase + document.querySelector('[data-k=vuoro] .sel').dataset.s) === 'lobby30'); await sulje(p); }
  { const p = await sivu('megaruksi'); await p.evaluate(() => { document.getElementById('channel').value = 'ilaris'; G.connect(); S.matchNo = 1; G.chat('Aa', '!pelaa1'); G.chat('Bb', '!pelaa2'); __step(5000); }); await p.focus('.aikaRivi[data-k=vuoro] input'); const a = await p.evaluate(() => { __step(30000); return S.phase; });
    const c = await p.evaluate(() => { document.activeElement.blur(); __step(17000); return S.phase; }); ok('matsi ei ala kesken ajan kirjoittamisen', a === 'lobby' && c === 'bet', [a, c]); await sulje(p); }
  await b.close(); srv.close(); console.log(viat ? viat + ' vikaa' : 'Kaikki kunnossa'); process.exit(viat ? 1 : 0);
})();
