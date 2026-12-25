// Hinta oikein: erikoiskierrokset, chatin kassa ja sabotaasit, kaikki vastanneet, ottelu ja loppuruutu.
// node tyokalut/hinta/sisalto_testi.cjs [katsojia=20] [kuvakansio] [leveys] [korkeus] [moodi=mix] [nopeus=5]   käynnistää palvelimen itse, oletuksilla alle 90 s
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), [N = 20, KUVAT = '', W = 1280, H = 720, MOODI = 'mix', SP = 5] = process.argv.slice(2).map((v, i) => i === 1 || i === 4 ? v : +v);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const KUVA = ['hintalappu', 'ikea', 'alko', 'pokaali', 'ruoka', 'tori'].map(f => fs.readFileSync(path.join(ROOT, 'kuvat/hinta', f + '.webp')));
let virheita = 0; const ok = (e, t, l = '') => { if (!e) virheita++; console.log((e ? '✓ ' : '✗ ') + t + (l !== '' ? ' · ' + l : '')); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  await new Promise(r => srv.once('listening', r)); const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); let kn = 0, poikki = 0;
  await p.route(u => !u.href.startsWith(base), r => { if (r.request().resourceType() !== 'image') return r.abort(); if (++kn % 7 === 0) { poikki++; return r.abort(); } r.fulfill({ body: KUVA[kn % KUVA.length], contentType: 'image/webp' }); }); // joka seitsemäs kuva puuttuu
  await p.goto(`${base}hinta.html?testi&nopea=${SP}&viive=8&kanava=ilaris`); await p.waitForTimeout(400);

  /* 1) arvonta: paikat, tyypit, ratkaisun sija ja hinnat */
  const a = await p.evaluate(() => {
    const R = { paikat: 0, sama: 0, kpl: 0, sija: {}, vika: [], tyhja: 0, kategoriat: {}, loppu: [0, 0] }; const V = 'ABCD';
    for (let k = 0; k < 300; k++) { const e = HV.arvoErikoiset(), i = e.map((x, j) => x ? j : -1).filter(j => j >= 0); if (e[0] || i.some((x, j) => j && x - i[j - 1] < 2)) R.paikat++; if (new Set(i.map(x => e[x])).size !== 3) R.sama++; R.kpl += i.length; }
    R.kpl /= 300;
    for (const er of ['kallein', 'outo', 'ketju', 'kori']) for (const cat of [...Object.keys(HV.DATA), 'seka']) for (let k = 0; k < 40; k++) {
      const p = { er, cat: cat === 'seka' ? 'alko' : cat, seka: cat === 'seka' }, g = HV.erRyhma(p, new Set()); if (!g) { R.tyhja++; continue; }
      const h = g.map(x => x.it[1]), c = p.correct; if (er !== 'kori') (R.sija[er] ??= [0, 0, 0, 0])[c]++;
      if (new Set(g.map(x => x.it[0])).size !== g.length) R.vika.push(er + ' sama tuote');
      if (er === 'kallein' && h.some((v, i) => i !== c && v > h[c] * .85)) R.vika.push('kallein epäselvä ' + h);
      if (er === 'outo') { const m = h.filter((_, i) => i !== c), lo = Math.min(...m), hi = Math.max(...m); if (!(h[c] > hi * 1.5 || h[c] < lo / 1.5)) R.vika.push('outo epäselvä ' + h); }
      if (er === 'ketju' && (h[1] > h[0] ? 1 : 0) * 2 + (h[2] > h[1] ? 1 : 0) !== 3 - c) R.vika.push('ketju väärin ' + h);
      if (er === 'kori') { const s = +h.reduce((x, y) => x + y).toFixed(2), o = HV.koriHinnat(s, p.cat); if (o.opts[o.correct] !== s || o.opts.some((v, i) => i && v <= o.opts[i - 1])) R.vika.push('kori ' + o.opts); (R.sija.kori ??= [0, 0, 0, 0])[o.correct]++; const ysi = o.opts.filter(v => Math.round(v * 100) % 100 === Math.round(s * 100) % 100).length; if (!Number.isInteger(s)) { R.loppu[1]++; if (ysi > 1) R.loppu[0]++; } }
    } return R; });
  ok(!a.paikat && !a.sama && a.kpl === 3, 'Erikoiskierrokset: 3 pelissä, ei ensimmäisenä, ei peräkkäin, ei samaa kahdesti');
  ok(!a.vika.length && a.tyhja < 30, 'Ryhmät yksiselitteisiä', `${a.vika.length} vikaa, ${a.tyhja} tyhjää / 1120 ${a.vika.slice(0, 3)}`);
  ok(Object.values(a.sija).every(s => Math.min(...s) > .15 * s.reduce((x, y) => x + y)), 'Ratkaisun sija tasainen', JSON.stringify(a.sija));

  /* 2) koko peli */
  await p.evaluate(() => HV.connect()); await p.waitForTimeout(200); await p.click('.cat[data-k="' + MOODI + '"]'); await p.waitForTimeout(600);
  await p.evaluate(() => HV.advance());
  const nimet = Array.from({ length: N }, (_, i) => 'Katsoja' + (i + 1)), sab = [], nahty = new Set(), vuodot = [], ajat = [], yli = []; let vastattu = -1, juotu = -1, auki = 0, kuvattu = new Set();
  const kuva = async n => { if (KUVAT && !kuvattu.has(n)) { kuvattu.add(n); await p.screenshot({ path: path.join(KUVAT, `${W}-${N}-${n}.png`) }); } };
  const tila = () => p.evaluate(() => { const S = HV.S, I = S.item, R = e => e && e.getBoundingClientRect(), v = e => e && e.offsetParent !== null;
    const bar = R(document.getElementById('jbar'))?.bottom || 0, liian = [...document.querySelectorAll('#play aside>*,#prodWrap>*,.ek,.ekn,#opts .opt,#kassa,#end>*,#yllatys,#winner,.board')].filter(e => { if (!v(e) || e.closest('#flash,#nextIn') || e.id === 'flash' || e.id === 'nextIn') return false; const r = R(e); return r.height && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.top < bar - 1 || (e.matches('.ekn,#kassa') && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1))); }).map(e => (e.id || e.className) + ':' + e.textContent.slice(0, 50));
    return { ph: S.phase, r: S.round, er: I?.er || '', c: I?.correct, sabo: S.sabo, ens: S.saboEns, kassa: S.kassa, juo: !!S.drinkStart, liian, vuoto: S.phase === 'play' && I?.er && (document.querySelectorAll('.ekp.on').length !== (I.er === 'ketju' ? 1 : 0) || !!document.querySelector('.ek.oikea')), owe: S.owe.get('ilaris')?.n || 0 }; });
  const t0 = Date.now(); let s, vika = '';
  while (Date.now() - t0 < (N && N < 50 ? 85000 : 120000)) {
    s = await tila(); const k = s.ph + (s.er ? '-' + s.er : '');
    if (s.vuoto) vuodot.push(s.r); s.liian.forEach(x => yli.push(k + ' ' + x));
    if (s.ph === 'play' && vastattu !== s.r) {
      vastattu = s.r; auki = Date.now(); nahty.add(s.er || 'tavallinen'); if (s.sabo) sab.push(s.sabo);
      await p.evaluate(([n, c, r]) => { n.forEach((x, i) => { if (r === 3 && i === 0 && n.length > 1) return; HV.chat(x, 'abcd'[Math.random() < .5 ? c : Math.floor(Math.random() * 4)]); if (i < 4) HV.chat(x, r % 4 < 2 ? '!kiire' : '!lasku'); }); }, [nimet, s.c, s.r]);
      await p.waitForTimeout(500); await kuva(k); if (s.sabo) await kuva('sabo-' + s.sabo);
      if (s.sabo !== 'kiire') await p.keyboard.press(String(1 + Math.floor(Math.random() * 4)));
      else { await p.waitForTimeout(10500 / SP); const m = await p.evaluate(() => { const S = HV.S; if (S.phase !== 'play') return 'kesken'; HV.chat('ilaris', 'a'); return S.ans.has('ilaris') ? 'hyväksyi' : 'hylkäsi'; }); ok(m !== 'hyväksyi', '!kiire: juontajan myöhäinen vastaus', m); }
      continue;
    }
    if (s.ph === 'tally' && auki) { ajat.push([s.r, +((Date.now() - auki) / 1000 * SP).toFixed(1)]); auki = 0; }
    if (s.ph === 'reveal') await kuva('rev-' + k); if (s.ph === 'result') { await p.waitForTimeout(120); await kuva(k); if (s.r === 9) await kuva('vika'); await p.evaluate(() => HV.S.phase === 'result' && HV.advance()); }
    if (s.ph === 'bar' && s.juo && juotu !== s.r) { juotu = s.r; await p.waitForTimeout(2300 / SP + 100); await kuva('bar' + s.r); await p.evaluate(n => ['ilaris', ...n].forEach(x => HV.chat(x, '!juotu')), nimet); await p.waitForTimeout(300); await kuva('juotu'); await p.evaluate(() => HV.S.phase === 'bar' && HV.advance()); }
    if (s.ph === 'end') { await p.waitForTimeout(900); await kuva('end'); s = await tila(); s.liian.forEach(x => yli.push('end ' + x)); break; }
    await p.waitForTimeout(60);
  }
  const l = await p.evaluate(() => ({ ph: HV.S.phase, hist: HV.S.hist.map(h => (h.er || h.cat)), yll: document.getElementById('yllatys')?.innerText.replace(/\n+/g, ' | ') || '', kick: document.getElementById('endKick').textContent, juomat: [...HV.S.players.values()].filter(p => !p.host).map(p => p.drinks) }));
  ok(l.ph === 'end' && l.hist.length === 10, 'Peli loppuun', `${((Date.now() - t0) / 1000).toFixed(0)} s, ${l.hist}`);
  ok(nahty.size >= 4, 'Uudet kierrokset nähty', [...nahty]); ok(!vuodot.length, 'Hinnat eivät näy ennen paljastusta'); ok(!yli.length, 'Mikään ei mene yli', [...new Set(yli)].slice(0, 6).join(' ; '));
  if (N) { ok(sab.length > 0 || N < 2, 'Sabotaaseja', sab.join()); ok(!!l.yll, 'Yllättävin hinta', l.yll); }
  if (N > 1) { const x = ajat.filter(([r]) => r > 0 && r !== 3).map(z => z[1]); ok(x.length && x.sort((q, w) => q - w)[Math.floor(x.length / 2)] < 28, 'Kierros loppuu, kun kaikki ovat vastanneet (täysi aika 30 s)', JSON.stringify(ajat)); }
  console.log('Loppu:', l.kick, '· huikkia/katsoja', l.juomat.length ? (l.juomat.reduce((x, y) => x + y, 0) / l.juomat.length).toFixed(2) : 0, '· kuvia', kn, 'joista puuttui', poikki);
  ok(!errs.length, 'Ei JS-virheitä', errs.slice(0, 3).join(' ; ')); await b.close(); srv.close(); process.exit(virheita ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
