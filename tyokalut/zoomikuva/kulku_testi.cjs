// Zoomikuvan kulku: aiheen valinta, juttelu ei ole arvaus, tauon aikana tullut oikea, ei vuotoa kesken kuvan, tuplapainallus, !valitus, vihjeen taitto.
// Aja: node tyokalut/zoomikuva/kulku_testi.cjs [leveys korkeus]   (kuvakaappaukset /tmp/zoomikuva/kulku_*.png)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVA = fs.readFileSync(path.join(ROOT, 'kuvat/labyrintti/aloitus.webp')), W = +process.argv[2] || 1280, H = +process.argv[3] || 720;
const LIPPU = '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#fff"/><circle cx="450" cy="300" r="180" fill="#bc002d"/></svg>';
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: W, height: H } }), errs = [], url = `http://localhost:${srv.address().port}/zoomikuva.html`;
  fs.mkdirSync('/tmp/zoomikuva', { recursive: true });
  await pg.route(u => !u.href.startsWith('http://localhost'), r => { const u = r.request().url(), h = { 'Access-Control-Allow-Origin': '*' }; return !u.includes('wikimedia.org') ? r.abort() : /Japan/.test(u) ? r.fulfill({ body: LIPPU, contentType: 'image/svg+xml', headers: h }) : r.fulfill({ body: KUVA, contentType: 'image/webp', headers: h }); });
  pg.on('pageerror', e => errs.push(e.message));
  const kuva = n => pg.screenshot({ path: `/tmp/zoomikuva/kulku_${W}_${n}.png` }), S = (f, a) => pg.evaluate(f, a), ph = () => S(() => ZK.S.phase), uni = ms => pg.waitForTimeout(ms), ok = m => console.log('ok', m);
  await pg.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('zoomikuva_nahdyt', '{"a":1}'); localStorage.setItem('zoomikuva_aihe', 'liput'); } });
  await pg.goto(url + '?testi&aika=40&tauko=1&kohde=Kolmen valtakunnan rajapyykki,Japani,kissa'); await uni(500); await kuva('yhdista');

  // aihe: pikanappi vie aulaan, mutta sarja ei ala ennen juontajan valintaa
  await pg.click('#streamers .stream'); assert.equal(await ph(), 'lobby');
  await S(() => { for (let i = 0; i < 44; i++) ZK.chat(i % 5 ? 'katsoja_' + i : 'PitkaNimimerkkiOnTassa' + i, 'moi'); });
  assert.equal(await pg.locator('#aiheet .cat').count(), 11); assert.equal(await pg.locator('#aiheet .on').count(), 0); assert(await pg.locator('#next').isHidden());
  await uni(500); await pg.keyboard.press(' '); await uni(100); assert.equal(await ph(), 'lobby'); await uni(500); await kuva('aula');
  assert(await S(() => document.querySelector('#lobby').scrollHeight <= innerHeight - document.querySelector('#lobby').offsetTop + 1), 'aula ei mahdu ruutuun');
  await pg.click('#aiheet .cat[data-k=suomi]'); await pg.mouse.move(5, H - 5); await uni(300); await kuva('aihe'); assert.equal(await pg.locator('#aiheet .on').count(), 1);
  ok('aihe valitaan aulassa'); await pg.keyboard.press(' '); await pg.waitForFunction(() => ZK.S.phase === 'play'); await pg.keyboard.press(' '); assert.equal(await ph(), 'play'); ok('tuplapainallus ei ohita kuvaa');

  // juttelu ei vie juomaan, tauon aikana tullut oikea lasketaan, eikä ruutu kerro kumpi osui
  await S(() => { ZK.chat('Moikkaaja', 'moi kaikki'); ZK.chat('Nauraja', '😂😂'); ZK.chat('Linkki', 'katso https://a.fi'); ZK.chat('Jaaritus', 'no mutta kyllä nyt illalla mennään saunaan kaikki yhdessä'); });
  assert.equal(await S(() => ZK.S.guess.size), 0); ok('juttelu ei ole arvaus');
  const ruutu = () => S(() => document.querySelector('#votes').innerHTML);
  const arvaa = async t => { await S(t => { ZK.S.guess = new Map(); ZK.S.right = []; ZK.S.tries = 0; for (const m of t) ZK.chat('Nopea', m); }, t); return ruutu(); };
  assert.equal(await arvaa(['rajapyykki', 'rajapyykki', 'joku muu']), await arvaa(['zzz', 'yyy', 'joku muu'])); assert.equal(await arvaa(['rajapyykki']), await arvaa(['zzz'])); ok('oikea ja väärä näyttävät samalta myös jatkoviestien jälkeen');
  // jo oikein arvanneen hudit näkyvät täsmälleen kuten muiden, eikä melkein oikeaa nimeä ilmoiteta läheiseksi
  const sivu = () => S(() => document.querySelector('#play aside').innerText);
  const jatko = async eka => { await S(eka => { ZArvaukset.uusiKuva(); ZArvaukset.suola = 'x'; ZK.S.guess = new Map(); ZK.S.right = []; ZK.S.tries = 0; ZK.chat('Nopea', eka); for (const s of ['koira', 'hamsteri', 'traktori', 'omena', 'kitara']) { ZK.S.guess.get('nopea').last = -1e9; ZK.chat('Nopea', s); } }, eka); return sivu(); };
  const a1 = await jatko('rajapyykki'), a2 = await jatko('zzz'); assert(/VIIMEISIMMÄT HUDIT/i.test(a1), a1); assert.equal(a1, a2);
  const viive = async eka => S(eka => { ZArvaukset.uusiKuva(); ZArvaukset.suola = 'x'; ZK.S.guess = new Map(); ZK.S.right = []; ZK.chat('Nopea', eka); for (const s of ['koira', 'hamsteri', 'traktori', 'omena', 'kitara']) ZK.chat('Nopea', s); return ZArvaukset.lista.length; }, eka); assert.equal(await viive('rajapyykki'), 0); assert.equal(await viive('zzz'), 0);
  await S(() => { ZArvaukset.uusiKuva(); ZK.S.guess = new Map(); ZK.chat('Lahes', 'rajapykk'); ZK.chat('Osa', 'valtakunnan'); }); assert(await pg.locator('#lahella').isHidden()); ok('hudit ja lähellä eivät kerro osumasta'); await S(() => ZArvaukset.uusiKuva());
  await S(() => { ZK.S.guess = new Map(); ZK.S.right = []; ZK.S.tries = 0; ZK.chat('Nopea', 'zzz'); ZK.chat('Nopea', 'rajapyykki'); ZK.chat('Vaara', 'zzz'); });
  assert.equal(await S(() => ZK.S.right.length), 0); await uni(2200); assert.deepEqual(await S(() => ZK.S.right.map(r => [r.name, r.miinus])), [['Nopea', 500]]); ok('oikea heti väärän jälkeen lasketaan');
  await S(() => { ZK.S.t0 = performance.now() - 29000; }); await uni(500); await kuva('vihje');
  assert(await S(() => [...document.querySelectorAll('#hintBox code span')].every(e => e.getClientRects().length === 1 && e.getBoundingClientRect().right <= document.querySelector('#hintBox').getBoundingClientRect().right)), 'vihje katkeaa'); ok('vihjeen sanat kokonaisina');

  // kaksintaistelu odottaa juomisen yli, alkaa laskurin aikana ja peli odottaa sitä
  await S(() => { ['a1', 'a2'].forEach(u => JomaDuel.chat('ilaris', u, u, '!valitus')); }); const duelli = () => S(() => [JomaDuel.state().phase, JomaDuel.auki()]);
  if (await S(() => JomaDuel.state().phase !== 'later')) await S(() => { for (let i = 3; i < 40; i++) JomaDuel.chat('ilaris', 'a' + i, 'a' + i, '!valitus'); });
  await S(() => { for (let i = 0; i < 24; i++) ZK.chat(i % 4 ? 'katsoja_' + i : 'PitkaNimimerkkiOnTassa' + i, i % 3 ? 'rajapyykki' : 'torni'); ZK.chat('Viimehetki', 'zzz'); ZK.chat('Viimehetki', 'rajapyykki'); });
  await uni(400); assert.deepEqual(await duelli(), ['later', false]); await pg.keyboard.press(' '); if (await ph() === 'grace') { await uni(450); await pg.keyboard.press(' '); } assert.equal(await ph(), 'reveal');
  assert(await S(() => ZK.S.right.some(r => r.name === 'Viimehetki'))); ok('tauolla odottava arvaus ehtii ennen paljastusta');
  await uni(1500); await kuva('paljastus'); assert.deepEqual(await duelli(), ['later', false]); await pg.keyboard.press(' '); assert.equal(await ph(), 'bar'); await uni(1000); assert.deepEqual(await duelli(), ['later', false]);
  await pg.keyboard.press(' '); await uni(600); assert.equal((await duelli())[1], true); await uni(6000); assert.equal(await ph(), 'reveal'); ok('kaksintaistelu juomisen jälkeen, peli odottaa');
  await S(() => document.querySelector('#jdOv button[data-a=later]').click()); await uni(1300); await kuva('laskuri'); assert.equal(await ph(), 'reveal'); await pg.waitForFunction(() => ZK.S.phase === 'play', null, { timeout: 9000 }); ok('uusi laskuri kaksintaistelun jälkeen');

  // lippu: valkoinen reuna erottuu; toisessa sarjassa aihe valitaan uudelleen
  await S(() => { ZK.advance(); }); await uni(900); await kuva('lippu');
  await S(() => { ZK.S.drinkers = []; ZK.S.players.forEach(p => p.drinks = Math.min(1, p.drinks)); ZK.toEnd(); }); await uni(900); await kuva('loppu'); assert(/1 huikka(?!a)/.test(await pg.textContent('#awards')));
  await pg.keyboard.press(' '); assert.equal(await ph(), 'lobby'); assert.equal(await pg.locator('#aiheet .on').count(), 0); assert(await pg.locator('#next').isHidden()); await pg.click('#aiheet .cat[data-k=""]'); assert(await pg.locator('#next').isVisible()); ok('uudessa sarjassa aihe valitaan uudelleen');
  assert.deepEqual(errs, []); console.log('kaikki kunnossa, ei JS-virheitä');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
