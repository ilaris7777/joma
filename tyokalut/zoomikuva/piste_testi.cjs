// Zoomikuvan pisteet: simuloitu chat ohjatulla kellolla, ja ruudun sisältö kesken kuvan ei saa paljastaa oikeaa arvausta.
// Aja repojuuresta: node tyokalut/zoomikuva/piste_testi.cjs   (kuvakaappaukset /tmp/zp_*.png)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVA = fs.readFileSync(path.join(ROOT, 'kuvat/labyrintti/aloitus.webp'));
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1920, height: 1080 } }), errs = [];
  await pg.route(u => !u.href.startsWith('http://localhost'), r => r.request().url().includes('wikimedia.org') ? r.fulfill({ body: KUVA, contentType: 'image/webp', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort());
  pg.on('pageerror', e => errs.push(e.message));
  const K = ['Eiffel-torni', 'kissa', 'Suomi', 'koira', 'leijona', 'tiikeri'];
  await pg.goto(`http://localhost:${srv.address().port}/zoomikuva.html?testi&kanava=ilaris&aika=40&kohde=${K}`);
  await pg.evaluate(() => { document.getElementById('setDelay').value = '8'; ZK.connect(); ZK.advance(); });
  const kuva = n => pg.waitForFunction(n => ZK.S.phase === 'play' && ZK.S.round === n, n, { timeout: 20000 });
  // siirrä kello kohtaan t ja kirjoita chattiin samassa hetkessä (2 s jäähy nollataan, koska oikeaa aikaa ei kulu)
  const sano = (t, u, m) => pg.evaluate(([t, u, m]) => { const g = ZK.S.guess.get(u.toLowerCase()); if (g) g.last = -1e9; ZK.S.t0 = performance.now() - t * 1000; ZK.chat(u, m); }, [t, u, m]);
  const ruutu = () => pg.evaluate(() => { const o = document.getElementById('play').cloneNode(true); o.querySelectorAll('#hudit,#ring,#zoomTag,.hidden').forEach(e => e.remove()); return o.innerText + '|' + document.getElementById('ring').className + '|' + document.getElementById('vlist').innerHTML.replace(' uusi', '') /* ensimmäinen viesti ponnahtaa, osui tai ei */ + document.getElementById('flash').className + document.getElementById('toast').innerHTML; });
  const paljasta = () => pg.evaluate(() => { ZK.advance(); if (ZK.S.phase === 'grace') ZK.advance(); return { r: Object.fromEntries(ZK.S.right.map(r => [r.name, r])), nopein: ZK.S.right[0]?.name, p: Object.fromEntries([...ZK.S.players.values()].map(p => [p.name, p])) }; });
  const seuraava = async () => pg.evaluate(() => { let n = 0; const r = ZK.S.round; while (ZK.S.round === r && ZK.S.phase !== 'end' && n++ < 5) ZK.advance(); });
  const nop = te => 4000 * (te <= 3 ? 1 : 1 - (te - 3) / 37), lahella = (a, odotus, mika) => { assert(Math.abs(a - odotus) <= 6, `${mika}: ${a}, piti olla ${Math.round(odotus)}`); console.log('ok', mika, a); };

  // 1: juontaja ensin (5 s); katsojien viive 8 s vähennetään, kopioija ei voita juontajaa
  await kuva(0); await sano(5, 'ilaris', 'eiffeltorni'); await sano(9, 'Kopio', 'eiffeltorni'); await sano(15, 'Reilu', 'eiffeltorni'); await sano(23, 'Myoha', 'eiffeltorni');
  let x = await paljasta();
  lahella(x.r.ilaris.pts, 6000 + nop(5), 'juontaja 5 s, ei viivevähennystä'); lahella(x.r.Kopio.pts, 6000 + nop(5), 'kopioija saa enintään juontajan ajan');
  lahella(x.r.Reilu.pts, 6000 + nop(7), 'katsoja 15 s = 7 s'); lahella(x.r.Myoha.pts, 6000 + nop(15) * .5, 'katsoja 10 s juontajan jälkeen');
  assert.equal(x.nopein, 'ilaris');
  // 2: katsoja ensin; samaan aikaan kirjoittanut säilyttää nopeuden, myöhemmän lisä pienenee enintään puoleen; väärät −500; putki
  await seuraava(); await kuva(1);
  await sano(9, 'Hutilyonti', 'koira'); await sano(11.5, 'Hutilyonti', 'hevonen'); await sano(12, 'Reilu', 'kissa'); await sano(13.5, 'Samaan', 'kissa'); await sano(18, 'Kopio', 'kissa'); await sano(20, 'Hutilyonti', 'kissa'); await sano(21, 'Juttu', 'no mutta kyllä nyt illalla mennään saunaan kaikki yhdessä');
  x = await paljasta();
  lahella(x.r.Reilu.pts, 6000 + nop(4) + 250, 'ensimmäinen + putki 2'); lahella(x.r.Samaan.pts, 6000 + nop(5.5), 'samaan aikaan (1,5 s)');
  lahella(x.r.Kopio.pts, 6000 + nop(10) * .5 ** .2 + 250, 'kopioija 6 s myöhemmin'); lahella(x.r.Hutilyonti.pts, 6000 + nop(12) * .5 ** .6 - 1000, 'kaksi väärää −1000');
  assert.equal(x.p.Juttu, undefined); assert.equal(x.p.Hutilyonti.wrong, 2); console.log('ok juttelu ei ole arvaus, väärät lasketaan');
  await pg.waitForTimeout(900); await pg.screenshot({ path: '/tmp/zp_paljastus.png' });
  // 3: ruutu on täsmälleen sama, arvasipa oikein vai väärin; kello ei lyhene; myöhemmin saapunut katsoja voi olla nopein
  await seuraava(); await kuva(2);
  await sano(6, 'Matti', 'ruotsi'); const vaarin = (await ruutu()); await pg.evaluate(() => { const g = ZK.S.guess.get('matti'); g.n = 0; g.w = 0; g.last = -1e9; ZK.S.tries = 0; });
  await sano(6, 'Matti', 'suomi'); const oikein = await ruutu(); assert.equal(oikein, vaarin); console.log('ok oikea ja väärä arvaus näyttävät samalta');
  assert(!/oikein|\+\d/i.test(oikein), 'ruudulla vihje oikeasta: ' + oikein);
  await sano(12, 'Liisa', 'norja'); await pg.waitForTimeout(400); await pg.screenshot({ path: '/tmp/zp_kesken.png' });
  await sano(25, 'Pekka', 'tanska'); await pg.waitForTimeout(200); assert.equal(await pg.evaluate(() => ZK.S.phase), 'play'); assert.equal(await pg.textContent('#ring span'), '15'); console.log('ok aika ei lyhene oikeasta arvauksesta');
  x = await paljasta(); assert.equal(x.r.Matti.t, 0);
  // 4: juontaja 9 s, katsoja 1 s myöhemmin on todellisuudessa nopeampi; putki katkeaa väliin jääneestä kuvasta
  await seuraava(); await kuva(3); await sano(9, 'ilaris', 'koira'); await sano(10, 'Reilu', 'koira');
  x = await paljasta(); assert.equal(x.nopein, 'Reilu'); lahella(x.r.Reilu.pts, 6000 + nop(2), 'katsoja oikeasti nopeampi, putki katkesi'); lahella(x.r.ilaris.pts, 6000 + nop(9), 'juontaja, putki katkesi');
  // 5: 20 väärää ei vie miinukselle
  await seuraava(); await kuva(4); for (let i = 0; i < 20; i++) await sano(12 + i, 'Arpoja', 'karhu'); await sano(38, 'Arpoja', 'leijona');
  x = await paljasta(); assert.equal(x.r.Arpoja.pts, 0); console.log('ok ei miinukselle');
  await seuraava(); await kuva(5); await sano(9, 'Reilu', 'tiikeri'); await paljasta(); await seuraava();
  await pg.waitForFunction(() => ZK.S.phase === 'end'); await pg.waitForTimeout(900); await pg.screenshot({ path: '/tmp/zp_loppu.png' });
  assert.deepEqual(errs, []); console.log('kaikki kunnossa, ei JS-virheitä');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
