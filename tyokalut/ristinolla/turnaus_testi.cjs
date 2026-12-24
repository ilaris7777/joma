// Ristinollan Turnaus: kokonaisia turnauksia virtuaalikellolla eri pelaajamäärillä ja neljällä poissaoloprofiililla,
// sekä pelin kulun säännöt (tilavalinta, liigapisteet, !valitus, siirtomuodot, piilossa oleva ikkuna). Noin 15 s.
// Aja: node tyokalut/ristinolla/turnaus_testi.cjs [pelaajamäärä, johon asti; oletus 12; 2-40 kestää useita minuutteja]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), MAX = +process.argv[2] || 12;
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(+process.env.PORTTI || 0);
const KELLO = () => { // __step(ms) kuluttaa ajan; __piilossa pysäyttää ruudunpäivityksen kuten piilossa olevassa ikkunassa
  let now = 1000, id = 1; const base = Date.now(), T = new Map(), RD = Date; Performance.prototype.now = () => now;
  window.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(base + now); } static now() { return base + now; } };
  const add = (f, ms, rep, a) => { T.set(++id, { f, t: now + Math.max(1, +ms || 0), rep, a }); return id; };
  window.setTimeout = (f, ms, ...a) => add(f, ms, 0, a); window.setInterval = (f, ms, ...a) => add(f, ms, Math.max(1, ms), a);
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = i => T.delete(i);
  window.requestAnimationFrame = f => window.__piilossa ? 0 : add(() => f(now), 1000, 0, []);
  window.__step = ms => { const end = now + ms; for (;;) { let k = null, b = null; for (const [i, x] of T) if (x.t <= end && (!b || x.t < b.t)) { k = i; b = x; } if (!b) break; now = Math.max(now, b.t); if (b.rep) b.t = now + b.rep; else T.delete(k); b.f(...b.a); } now = end; };
};
const APU = () => {
  window.S = RN.S; window.go = ph => { let g = 0; while (S.phase !== ph && g++ < 4000) __step(100); return S.phase; };
  window.vuoro = () => [S.cur.a, S.cur.b][S.turn]; window.ruutu = k => 'abcdefghijklmnopqrst'[k % 20] + (Math.floor(k / 20) + 1);
  window.voita = id => { let g = 0; while (S.phase === 'play' && g++ < 400) { const G = RN.O.pelit[0]; if (G.tauko) { __step(500); continue; } // finaali: paras kolmesta
    const w = vuoro(); let k = w === id ? 20 : 340; while (S.board[k]) k += w === id ? 1 : 2; RN.chat(w, ruutu(k)); } };
  window.alusta = ns => { RN.connect(); ns.forEach(n => RN.chat(n, '!pelaa1')); RN.advance(); };
  window.lp = () => Object.fromEntries(Object.entries(Object.values(JSON.parse(localStorage.juomapelit_v1).ilaris.kausi)[0]).map(([n, v]) => [n, v.lp]));
};
let viat = 0; const ok = (n, v, x = '') => { if (!v) viat++; console.log((v ? 'OK   ' : 'VIKA ') + n + (v ? '' : '  ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch(), PORT = srv.address().port;
  const sivu = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 720 } }); await c.route(u => !u.href.startsWith(`http://localhost:${PORT}/`), r => r.abort()); await c.addInitScript(KELLO);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(`http://localhost:${PORT}/ristinolla.html?testi`); await p.evaluate(APU); await p.fill('#channel', 'ilaris'); return p; };
  { // tilavalinta: mitään ei ole valittu valmiiksi
    const p = await sivu(); await p.evaluate(() => __step(1000));
    ok('kumpikaan pelimuoto ei ole valittuna', !await p.$('.mode.sel')); await p.press('#channel', 'Enter');
    ok('yhdistäminen kysyy ensin pelimuodon', await p.evaluate(() => S.phase === 'connect' && document.getElementById('modeAsk').textContent === 'Valitse ensin pelimuoto'));
    await p.click('.mode[data-m=turnaus]'); ok('valinta jatkaa yhdistämiseen', await p.evaluate(() => S.phase) === 'lobby');
    ok('tyhjästä aulasta pääsee pois ilman varmistusta, täydestä ei', await p.evaluate(() => { const a = JomaNav.busy(); RN.chat('Aku', '!pelaa1'); return !a && JomaNav.busy(); }));
    await p.context().close();
    const q = await sivu(); await q.focus('.mode[data-m=megaruksi]'); await q.keyboard.press('Enter'); await q.waitForURL(/megaruksi\.html\?kanava=ilaris/, { timeout: 5000 }).catch(() => {}); ok('Enter Megaruksi-napilla avaa Megaruksin', /megaruksi/.test(q.url()), q.url()); await q.context().close();
  }
  { // liigapisteet: jokainen ottelun voitto = 10
    const p = await sivu(), r = await p.evaluate(() => { alusta(['Aku', 'Beni', 'Cilla', 'Dani']); const v = {}; let napit = [];
      for (let i = 0; i < 3; i++) { go('bet'); const m = S.cur; S.order.forEach(u => RN.chat(S.players.get(u).name, String(S.betPair[0]))); go('play'); voita(m.a); v[m.w] = (v[m.w] || 0) + 1; go('result'); napit.push(document.getElementById('next').firstChild.textContent.trim()); __step(700); RN.painallus(); }
      const o = { v, napit, lp: lp(), ph: S.phase, luvut: JomaKooste.data?.luvut }; __step(500); RN.painallus(); o.heti = S.phase; __step(3000); RN.painallus(); o.sitten = S.phase; return o; });
    const lp = Object.fromEntries(Object.entries(r.lp).map(([n, x]) => [n.toLowerCase(), x])), bet = n => (lp[n] || 0) - 10 * (r.v[n] || 0);
    ok('voitto 10, häviö 2, mestari +10, veikkaukset 1–4 LP', Object.keys(lp).every(n => bet(n) >= 0) && Object.values(lp).reduce((a, x) => a + x, 0) === 3 * 12 + 10 + 4 * 6, r);
    ok('finaalin jälkeen nappi vie lopputuloksiin', r.napit.join() === 'Kaavioon,Kaavioon,Lopputulokset' && r.ph === 'end', r); ok('tuplapainallus ei pyyhi lopputuloksia', r.heti === 'end' && r.sitten === 'lobby', r);
    ok('ei virheitä', !p.errs.length, p.errs); await p.context().close(); }
  { // siirtomuodot, juoma, kuittaus
    const p = await sivu(), r = await p.evaluate(() => { alusta(['Aku', 'Beni', 'Cilla']); go('play'); S.board.fill(0); /* arvottu Valmis alku voi varata ruudun j10 */ const o = {}, siirto = t => { const n = S.moves; RN.chat(vuoro(), t); const k = S.moves > n; if (k) S.board.fill(0); return k; };
      o.ei = ['j10', 'J10', '10j', 'j 10', 'j-10', '10:d', 'j10!', '!j10', 'j,10', 'j.10', '(j10)', 'j10 :D', 'j10 xD', 'siirto j10'].filter(t => !siirto(t)); o.turha = ['j10 k11', 'j100', 'k21', 'z5', 'moi', 'j10 vai ei', '5'].filter(siirto);
      siirto('k21'); o.feed = document.querySelector('#feed > span:last-child').textContent; const t = () => document.getElementById('toast').lastChild?.textContent || ''; const w = vuoro();
      RN.chat(w, '!juoma lonkero'); o.j1 = t(); __step(2000); RN.chat(w, '!juoma ' + 'x'.repeat(80)); o.j2 = t(); o.pit = S.juomat.get(w).length; o.kortti = document.querySelector('.pcard.turn .wr').textContent;
      const h = S.turn ? S.cur.a : S.cur.b; voita(w); go('result'); let g = 0; while (!S.drinkStart && g++ < 300) __step(100); __step(3000); const d = S.drinkers.find(x => x.id === h); RN.chat(h, 'en oo vielä juotu'); o.kielto = d.done; RN.chat(h, '!juotu'); o.kuittaus = d.done; return o; });
    ok('siirtomuodot', !r.ei.length && !r.turha.length, r); ok('laudan ulkopuolinen ruutu kerrotaan', r.feed === 'k21 ei ole laudalla. Sarakkeet a–t, rivit 1–20.', r.feed);
    ok('!juoma vahvistetaan, enintään 40 merkkiä', /lonkero/i.test(r.j1) && /tuntematon juoma/.test(r.j2) && r.pit === 40, r); ok('"en oo vielä juotu" ei kuittaa, !juotu kuittaa', !r.kielto && r.kuittaus, r); ok('ei virheitä', !p.errs.length, p.errs); await p.context().close(); }
  { // !valitus: odottaa ottelun ja juomisen, sitten peli odottaa kaksintaistelua
    const p = await sivu(), r = await p.evaluate(() => { const o = {}; alusta(['Aku', 'Beni', 'Cilla', 'Dani']); go('bet'); ['aku', 'beni', 'cilla', 'dani'].forEach(u => JomaDuel.chat('ilaris', u, u, '!valitus'));
      o.valitettu = JomaDuel.state().phase; const nakyi = []; let g = 0; while (g++ < 3000 && !JomaDuel.auki()) { __step(200); if (S.phase === 'play') voita(S.cur.a); if (JomaDuel.auki()) nakyi.push(S.phase); if (S.phase === 'result' && S.drinkStart && performance.now() - S.drinkStart > 3000 && !S.kuitattu) { S.kuitattu = 1; o.juodessa = JomaDuel.auki(); S.drinkers.forEach(d => RN.chat(d.id, '!juotu')); } }
      o.nakyi = nakyi; o.ph = S.phase; __step(20000); o.odottaa = S.phase; o.auki = JomaDuel.auki(); __step(12000); o.siruna = JomaDuel.state().phase; __step(1500); o.jatkui = S.phase; return o; });
    ok('kaksintaistelu avautuu vasta juomisen jälkeen ja peli odottaa sitä', r.valitettu === 'later' && r.juodessa === false && r.nakyi.join() === 'result' && r.odottaa === 'result' && r.auki && r.jatkui !== 'result', r); await p.context().close(); }
  { // kaksintaistelu ottelun päällä (esto ohitettu): kellot seisovat ja jatkuvat samasta
    const p = await sivu(), r = await p.evaluate(() => { const o = {}; alusta(['Aku', 'Beni', 'Cilla']); S.aanestys = null; go('play'); const G = RN.O.pelit[0]; __step(5000); JomaDuel.esta = null; const ennen = G.turnEnd - performance.now(), id = G.turnId, pankki = G.kello.jaljella(vuoro()); ['aku', 'beni', 'cilla'].forEach(u => JomaDuel.chat('ilaris', u, u, '!valitus'));
      o.auki = JomaDuel.auki(); __step(28000); o.auki2 = JomaDuel.auki(); o.sama = G.turnId === id && Math.abs(G.turnEnd - performance.now() - ennen) < 300; o.kello = Math.abs(G.kello.jaljella(S.cur.a === vuoro() ? S.cur.a : S.cur.b) - pankki) < .3 && pankki < 176; __step(5000); o.kiinni = !JomaDuel.auki(); __step(ennen); o.jatkui = G.turnId === id + 1; return o; });
    ok('kaksintaistelu pysäyttää ottelun kellot', r.auki && r.auki2 && r.sama && r.kello && r.kiinni && r.jatkui, r); await p.context().close(); }
  { // piilossa oleva ikkuna: ruudunpäivitys seisoo, kello käy
    const p = await sivu(), r = await p.evaluate(() => { alusta(['Aku', 'Beni', 'Cilla']); S.aanestys = null; go('bet'); window.__piilossa = true; const o = {}, w0 = () => [...S.players.values()].reduce((a, x) => a + x.warn, 0); __step(26000); o.ph = S.phase; const t = S.turn, n = w0(); __step(26000); o.vaihtui = S.turn !== t && w0() === n + 1; window.__piilossa = false; __step(10000); /* väliin jääneen vuoron jälkeen siirtoaika on 10 s */ o.kaksi = w0() === n + 2; return o; });
    ok('kello käy piilossa olevassa ikkunassa', r.ph === 'play' && r.vaihtui && r.kaksi, r); await p.context().close(); }
  { // kokonaiset turnaukset
    for (const PROF of [['aktiivi', 0, 0], ['normaali', .1, .05], ['usein poissa', .3, .3], ['kaikki poissa', 1, 1]]) {
    const p = await sivu(), r = await p.evaluate(([MAX, PROF]) => {
      const out = { turnauksia: 0, otteluita: 0, rikkeet: {} }, bad = (k, x) => { (out.rikkeet[k] ??= []).push(x); }, R = Math.random; RN.connect();
      for (const [nimi, ohi, uni] of [PROF]) for (let n = 2; n <= MAX; n++) {
        if (S.phase !== 'lobby') { bad('ei aulassa', S.phase); return out; }
        const us = Array.from({ length: n }, (_, i) => 'P' + i); us.forEach(u => RN.chat(u, '!pelaa1')); RN.advance();
        const eka = S.rounds[0].flatMap(m => [m.a, m.b]).filter(Boolean); if (eka.length !== n || new Set(eka).size !== n) bad('kaavio', n);
        const lp0 = Object.values(localStorage.juomapelit_v1 && JSON.parse(localStorage.juomapelit_v1).ilaris?.kausi ? lp() : {}).reduce((a, x) => a + x, 0); let odota = 0, step = 0, prev = '', viime = null;
        while (S.phase !== 'end' && step++ < 60000) {
          const ph = S.phase, m = S.cur, parit = [{ m, nro: S.betPair, bets: S.bets }, ...(S.toka ? [{ m: S.toka, nro: S.betPair2, bets: S.bets2 }] : [])]; if (S.toka) out.pareja = 1;
          if (ph === 'bracket' && parit.some(x => [x.m.a, x.m.b].some(u => !u || S.players.get(u).out || S.players.get(u).lost))) bad('väärä pari', n);
          if (ph === 'bet' && m !== viime) { viime = m; S.order.concat('k0', 'k1', 'k2').forEach(u => { if (R() >= ohi) RN.chat(u.toUpperCase(), parit.map(x => x.nro[+(R() < .5)]).join(' ')); }); if (parit.some(x => x.bets.has(x.m.a) || x.bets.has(x.m.b))) bad('ottelija veikkasi', n); }
          if (ph === 'play') { let siirtyi = false; for (const G of RN.O.kaynnissa()) { if (S.phase !== 'play') break; if (G.done || G.tauko) { siirtyi = true; continue; } if (R() < uni) continue; siirtyi = true;
              let k = -1; const y = G.turn * 2 + 1, l = G.moves; if (R() < .6) for (let x = 0; x < 20; x++) if (!G.board[y * 20 + x]) { k = y * 20 + x; break; } while (k < 0 || G.board[k]) k = Math.floor(R() * 400); RN.chat(RN.O.pelaajat(G)[G.turn].toUpperCase(), ruutu(k)); if (!G.board[k] || G.moves !== l + 1) bad('siirto ei mennyt', k); }
            if (!siirtyi) __step(26000); }
          if (ph === 'result') { if (prev !== 'result') { const juo = new Map(), lisaa = u => juo.set(u, (juo.get(u) || 0) + 1);
              for (const { m, bets } of parit) { out.otteluita++; const w = m.w, l = m.a === w ? m.b : m.a; lisaa(l); odota += 10 + (['pudotus', 'luovutus', 'molemmat poissa'].includes(m.how) ? 0 : 2) + [...bets.values()].reduce((a, x) => a + ([m.a, m.b][x.pick] === w ? 4 : 1), 0); bets.forEach((x, u) => { if ([m.a, m.b][x.pick] !== w) lisaa(u); }); }
              if (S.drinkers.length !== juo.size || S.drinkers.some(d => juo.get(d.id) !== d.n)) bad('juojat', n); }
            if (S.drinkStart && R() < .7) S.drinkers.forEach(d => RN.chat(d.id.toUpperCase(), '!juotu')); }
          prev = ph; __step(1000);
        }
        if (S.phase !== 'end') { bad('jumi', [n, nimi, S.phase]); return out; }
        const f = S.rounds.at(-1)[0], c = f.w && S.players.get(f.w); if (!c || c.out || c.lost) bad('mestari', [n, nimi]); if (f.w) odota += 10;
        if ([...S.players.values()].filter(q => !q.out && !q.lost).length !== 1) bad('jäljellä', [n, nimi]); if ([...S.players.values()].some(q => q.out !== q.warn >= 3)) bad('varoitukset', n);
        const saatu = Object.values(lp()).reduce((a, x) => a + x, 0) - lp0; if (saatu !== odota) bad('liigapisteet', [n, nimi, saatu, odota]);
        out.turnauksia++; __step(3100); RN.painallus();
      } return out; }, [MAX, PROF]);
    ok(`${PROF[0]}: ${r.turnauksia} turnausta, ${r.otteluita} ottelua ilman rikettä`, !Object.keys(r.rikkeet).length && r.turnauksia === MAX - 1, r.rikkeet); ok('ei virheitä', !p.errs.length, p.errs); await p.context().close(); } }
  await b.close(); srv.close(); console.log(viat ? viat + ' vikaa' : 'Kaikki kunnossa'); process.exit(viat ? 1 : 0);
})();
