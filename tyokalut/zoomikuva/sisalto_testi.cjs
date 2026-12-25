// Zoomikuvan sisältötesti: paljastustavat, hudit ja "on lähellä", kerätyt huikat ja juomatauot, chat vastaan juontaja.
// Aja repojuuresta: node tyokalut/zoomikuva/sisalto_testi.cjs [katsojia=20] [leveys=1280] [korkeus=720]   (kuvakaappaukset /tmp/zs_*.png)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), [N = 20, W = 1280, H = 720] = process.argv.slice(2).map(Number), ok = (...a) => console.log('ok', ...a);

/* ---------- 1: säännöt ilman selainta ---------- */
const Z = global.ZMatch = require('../../js/zoomikuva/1-tunnistus.js'); require('../../data/zoomikuva/kohteet.js'); require('../../data/zoomikuva/lisat.js'); require('../../data/zoomikuva/harhat.js');
const A = require('../../js/zoomikuva/4-arvaukset.js'), I = globalThis.ZK_KOHTEET.map(([cat, alts, file, w, h], i) => ({ i, cat, alts, name: alts[0], file, w, h })), kohde = n => I.find(it => it.name === n);
Z.setAll(I, globalThis.ZK_HARHAT); A.alusta(I);
{
  const era = Math.floor(Math.random() * 4), sanat = [...new Set([...I.flatMap(it => it.alts), ...globalThis.ZK_SANAT])]; let n = 0;
  for (const it of I.filter((_, i) => i % 4 === era)) for (const s of sanat) { const x = A.naytettava(s, it); if (!x) continue; n++; const a = it.alts.map(Z.norm).filter(b => b.length > 2), k = Z.norm(x); assert(!Z.check(x, it, it.i).ok && !a.some(b => b.includes(k) || k.includes(b)), `vuoto: ${it.name} ← ${x}`); }
  ok(`${n} näytettävää paria, yksikään ei sisällä oikeaa nimeä tai sen osaa`);
  const nayta = (g, k) => A.naytettava(g, kohde(k)), e = (g, k) => A.etaisyys(g, kohde(k));
  for (const [g, k] of [['vitun ruma', 'kissa'], ['kissa', 'kissa'], ['kisssa', 'kissa'], ['onko kissa vai koira', 'kissa'], ['Barack Obama', 'gorilla'], ['sika', 'Donald Trump'], ['venäjä', 'sika'], ['torni', 'Eiffel-torni'], ['kotka', 'merikotka'], ['haukkaperse', 'merikotka'], ['<b>koira</b>', 'kissa']]) assert.equal(nayta(g, k), null, `${k} ← ${g}`);
  for (const [g, k, x] of [['onko se koira', 'kissa', 'koira'], ['HEVONEN!!', 'kissa', 'hevonen'], ['obama', 'Donald Trump', 'obama'], ['ruotsin lippu', 'Suomi', 'Ruotsi'], ['ruotsin', 'Suomi', 'Ruotsi'], ['suomen lippu', 'Suomi', null], ['ruotsi', 'Suomi', 'Ruotsi']]) assert.equal(nayta(g, k), x, `${k} ← ${g}`);
  for (const [g, k, x] of [['kotka', 'merikotka', 'yla'], ['lintu', 'merikotka', 'yla'], ['joku lintu', 'tikka', 'yla'], ['juna', 'höyryveturi', 'yla'], ['auto', 'poliisiauto', 'yla'], ['torni', 'Eiffel-torni', 'yla'], ['presidentti', 'Barack Obama', 'yla'], ['eifl tori', 'Eiffel-torni', 'lahella'], ['golden', 'Golden Gate', 'lahella'], ['koira', 'kissa', null], ['lintu', 'kissa', null], ['pussi', 'kissa', null]]) assert.equal(e(g, k), x, `${k} ← ${g}: ${e(g, k)}`);
  for (const [k, v] of Object.entries(globalThis.ZK_YLA)) for (const x of v.split(',')) assert(kohde(x), `yläkäsitteen ${k} kohdetta ei ole: ${x}`);
  for (const f of globalThis.ZK_KARSITUT) assert(I.some(it => it.file === f), 'karsittua kuvaa ei ole: ' + f);
  ok('näyttösäännöt, yläkäsitteet ja karsitut logot');
}

/* ---------- 2: peli selaimessa ---------- */
const TAVAT = ['kehat', 'laatat', 'pikselit', 'valokeila', 'zoomi'], KANSIO = process.env.KUVAT, kuvat = (KANSIO ? fs.readdirSync(KANSIO).map(f => path.join(KANSIO, f)) : ['kuvat/labyrintti/aloitus.webp', 'kuvat/zoomikuva/aloitus.webp', 'kuvat/wiki/ruoka.webp'].map(f => path.join(ROOT, f))).map(f => fs.readFileSync(f));
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: W, height: H } }), errs = []; let n = 0;
  await pg.route(u => !u.href.startsWith('http://localhost'), r => r.request().url().includes('wikimedia.org') ? r.fulfill({ body: kuvat[n++ % kuvat.length], contentType: 'image/webp', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort());
  pg.on('pageerror', e => errs.push(e.message)); const kuva = f => pg.screenshot({ path: `/tmp/zs_${N}_${W}_${f}.png` });
  const K = ['merikotka', 'kissa', 'Eiffel-torni', 'omena', 'höyryveturi', 'kitara', 'tiikeri', 'pizza', 'Big Ben', 'koira'];
  const url = `http://localhost:${srv.address().port}/zoomikuva.html?testi&kanava=ilaris&aika=40`;
  // arvonta oikealla sarjalla: joka kolmas toisin, ei liput, ei karsittuja logoja
  await pg.goto(url); const arv = await pg.evaluate(() => { let muu = 0, kaikki = 0, liput = 0, vier = 0; for (let i = 0; i < 300; i++) { const P = ZK.makePlan(10), T = ZTavat.arvo(P); if (P.some(it => it.pois)) return 'karsittu logo arvottiin'; T.forEach((t, k) => { kaikki++; if (t !== 'zoomi') { muu++; if (P[k].cat === 'liput') liput++; if (T[k - 1] && T[k - 1] !== 'zoomi') vier++; } }); } return { osuus: muu / kaikki, liput, vier }; });
  assert(arv.osuus > .25 && arv.osuus < .4 && !arv.liput && !arv.vier, JSON.stringify(arv)); ok('muita tapoja', Math.round(arv.osuus * 100) + ' % kuvista');
  await pg.goto(`${url}&kohde=${encodeURIComponent(K)}&tapa=${TAVAT}`); await pg.evaluate(() => { document.getElementById('setDelay').value = '8'; ZK.connect(); }); await pg.evaluate(() => ZK.advance());
  const NIM = Array.from({ length: N }, (_, i) => i === 1 ? 'PitkaNimimerkkiKatsoja2026' : 'Katsoja' + (i + 1)), HUTI = ['koira', 'lammas', 'hevonen', 'banaani', 'traktori', 'peruna', 'hai', 'saha', 'mökki', 'karhu', 'kaktus', 'norsu', 'kana', 'puuro'];
  const kello = t => pg.evaluate(t => { ZK.S.t0 = performance.now() - t * 1000; for (const g of ZK.S.guess.values()) g.last = -1e9; }, t);
  const ilmoitus = () => pg.evaluate(() => { const q = s => document.querySelector(s), r = q('#ph').getBoundingClientRect(), y = [...document.querySelectorAll('#play .fmt,#lahella:not(.hidden),#hudit:not(.hidden),#votes,#verdict:not(.hidden)')].map(e => e.getBoundingClientRect()); return { ph: r.bottom, ali: Math.max(...y.map(e => e.bottom)), vh: innerHeight, paallekkain: y.some((e, i) => i && e.top < y[i - 1].bottom - 1), votes: q('#votes').clientHeight }; });
  let odotettu = { c: 0, j: 0 }, tauot = [], juotu = new Map();
  for (let k = 0; k < K.length; k++) {
    await pg.waitForFunction(k => ZK.S.phase === 'play' && ZK.S.round === k, k, { timeout: 15000 });
    const tapa = await pg.evaluate(() => ZK.S.tapa); if (TAVAT[k % 5] !== 'kehat') assert.equal(tapa, TAVAT[k % 5]);
    for (const [t, f] of [[2, 'a'], [14, 'b'], [22, 'c']]) { await kello(t); if (k < 4) { await pg.waitForTimeout(450); await kuva(`${tapa}_${f}`); } }
    if (tapa !== 'zoomi') assert.equal(await pg.evaluate(() => getComputedStyle(document.getElementById('zimg')).visibility), 'hidden');
    // puolet oikein parillisissa kuvissa, neljännes parittomissa; juontaja oikein joka kolmannessa
    const oik = NIM.filter((_, i) => k % 2 ? i % 4 === 3 : i % 2 === 0), host = k % 3 === 0;
    await pg.evaluate(([NIM, oik, HUTI, host, k]) => { NIM.forEach((u, i) => ZK.chat(u, oik.includes(u) ? ZK.S.item.name : k === 0 && i === 1 ? 'kotka' : k === 0 && i === 3 ? 'joku lintu' : HUTI[(i + k) % HUTI.length])); ZK.chat('ilaris', host ? ZK.S.item.name : 'lohikäärme'); }, [NIM, oik, HUTI, host, k]);
    await pg.waitForTimeout(450); if (k < 3) await kuva('kesken' + k);
    const s = await pg.evaluate(() => ({ h: [...document.querySelectorAll('#hudit b')].map(e => e.textContent), l: document.getElementById('lahella').className, vs: document.getElementById('jvs')?.textContent, piilo: document.getElementById('jvs')?.hidden, nimi: ZK.S.item.name, teksti: document.getElementById('play').innerText }));
    assert(s.h.length <= 5 && !s.h.some(x => Z.norm(x) === Z.norm(s.nimi))); assert(!s.teksti.toLowerCase().includes(s.nimi.toLowerCase()), 'oikea nimi ruudulla ennen paljastusta'); if (N > 3 && k === 0) assert(!s.l.includes('hidden'), 'lähellä puuttuu');
    const mitat = await ilmoitus(); assert(mitat.ali <= mitat.vh && !mitat.paallekkain, 'asettelu ' + JSON.stringify(mitat));
    if (N) odotettu.c += oik.length * 2 >= N; odotettu.j += host;
    const ennen = await pg.evaluate(() => ZK.S.phase); assert.equal(ennen, 'play'); await pg.evaluate(() => { ZK.advance(); if (ZK.S.phase === 'grace') ZK.advance(); });
    await pg.waitForTimeout(k < 3 ? 900 : 200); if (k < 3) await kuva('paljastus' + k); const m2 = await ilmoitus(); assert(m2.ali <= m2.vh, 'paljastus yli ' + JSON.stringify(m2));
    const v = await pg.evaluate(() => ({ t: JomaVastakkain.tilanne(), tauko: ZK.onTauko(), owe: [...ZK.S.owe.values()].map(o => [o.name, o.n]), vis: getComputedStyle(document.getElementById('zimg')).visibility })); assert.equal(v.vis, 'visible');
    assert.deepEqual([v.t.chat, v.t.juontaja], [odotettu.c, odotettu.j]); if (k === 0 && N > 3) assert(!v.owe.some(o => o[0] === NIM[1] || o[0] === NIM[3]), 'yläkäsitteestä huikka');
    await pg.evaluate(() => ZK.advance());
    if (v.tauko) { tauot.push(k + 1); assert.equal(await pg.evaluate(() => ZK.S.phase), 'bar'); const D = await pg.evaluate(() => ZK.S.drinkers.map(d => [d.name, d.n, d.host])); for (const [x, y, h] of D) { assert(y <= 2 + (h ? 1 : 0), 'liikaa huikkia'); juotu.set(x, (juotu.get(x) || 0) + y); }
      await pg.waitForTimeout(2500); await kuva('tauko' + tauot.length); await pg.evaluate(() => ZK.advance());
      if (k < 9) { await pg.waitForTimeout(500); await kuva('karki'); await pg.evaluate(() => ZK.advance()); } }
  }
  await pg.waitForFunction(() => ZK.S.phase === 'end'); await pg.waitForTimeout(800); await kuva('loppu');
  assert.deepEqual(tauot, [5, 10]); ok('tauot kuvien', tauot.join(' ja '), 'jälkeen; huikkia katsojaa kohden', N ? (NIM.reduce((s, x) => s + (juotu.get(x) || 0), 0) / N).toFixed(1) : '–'); ok('ottelu', await pg.textContent('#endVs'), '· yläpalkista piilossa', await pg.evaluate(() => document.getElementById('jvs').hidden));
  // uusi sarja: laskurit nollautuvat, ja kesken jätetty sarja ei jätä huikkia
  await pg.evaluate(() => { ZK.advance(); ZK.advance(); }); await pg.waitForFunction(() => ZK.S.phase === 'play'); assert.equal(await pg.evaluate(() => ZK.S.owe.size + JomaVastakkain.tilanne().chat), 0);
  // vain juontaja pelaa: ottelun hävinneellä puolella ei ole ketään, joten tyhjää juomataukoa ei tule
  await pg.goto(`${url}&kohde=kissa`); await pg.evaluate(() => { document.getElementById('setDelay').value = '0'; ZK.connect(); ZK.advance(); }); await pg.waitForFunction(() => ZK.S.phase === 'play');
  assert.deepEqual(await pg.evaluate(() => { ZK.chat('ilaris', 'kissa'); ZK.advance(); const t = ZK.onTauko(); ZK.advance(); return [t, ZK.S.phase]; }), [false, 'end']); ok('ei tyhjää juomataukoa');
  assert.deepEqual(errs, []); ok('ei JS-virheitä'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
