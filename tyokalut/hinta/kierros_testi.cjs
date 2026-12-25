// Hinta oikein: kierroksen säännöt (vastausten tulkinta, nopeuspisteet, juontajan salattu vastaus, tasapeli, !valitus). Oma palvelin.
// node tyokalut/hinta/kierros_testi.cjs [kuvakansio]  (kansio: kaappaukset 1280x720, 1920x1080 ja 2300x1100)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVAT = process.argv[2], T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': (T[path.extname(p)] || 'application/octet-stream') + ';charset=utf-8' }); fs.createReadStream(p).pipe(r); });
let vikoja = 0; const ok = (e, t, x = '') => { if (!e) vikoja++; console.log(e ? '✓' : '✗', t, e ? '' : JSON.stringify(x)); };
const odota = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => srv.listen(+process.env.PORT || 0, r)); const U = `http://localhost:${srv.address().port}`, b = await chromium.launch(), kuva = fs.readFileSync(path.join(ROOT, 'kuvat/hinta/ikea.webp'));
  const koot = KUVAT ? [[1280, 720], [1920, 1080], [2300, 1100]] : [[1600, 900]];
  for (const [w, h] of koot) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await c.route(u => !u.href.startsWith(U), r => r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/webp', body: kuva }) : r.abort());
    const ota = n => KUVAT && p.screenshot({ path: path.join(KUVAT, `${w}-${n}.png`) }), vaihe = (x, ms = 20000) => p.waitForFunction(x => HV.S.phase === x, x, { timeout: ms });
    await p.goto(`${U}/hinta.html?testi&nopea=2&viive=8&aika=20&kanava=pelaaja`); await p.evaluate(() => HV.connect());
    await odota(500); await ota('0aula');
    // kategoriaäänestys
    await p.click('.cat[data-k=chat]'); await p.evaluate(() => HV.advance()); await vaihe('catvote');
    await p.evaluate(() => { ['1', 'alko', 'ikea', '5'].forEach((a, i) => HV.chat('v' + i, a)); }); await odota(600);
    ok(await p.evaluate(() => document.querySelectorAll('#catVote .jav-nimet li').length === 4 && [...document.querySelectorAll('#catVote .jav-nauha')].every(x => x.hidden && !x.textContent)), 'äänestyksessä äänestäneet näkyvät, ei tuotemääriä kesken');
    let k = await p.evaluate(() => { const v = $('catVote').getBoundingClientRect(), s = $('play').getBoundingClientRect(); return [v.width === s.width, getComputedStyle(document.querySelector('aside')).visibility, [...document.querySelectorAll('.jav-k')].every(x => x.getBoundingClientRect().right <= innerWidth && x.getBoundingClientRect().bottom <= innerHeight)]; });
    ok(k[0] && k[1] === 'hidden' && k[2], 'äänestys on koko ruudun levyinen, sivupaneeli piilossa', k);
    k = await p.evaluate(() => ['kaikki', 'kaikki juo', 'peli', 'peli seis', '3 min', '!7', 'Tori.fi', 's-kaupat', '8'].map(parseCat)); ok(k.join() === '6,-1,4,-1,-1,6,5,1,-1', 'kategorian tulkinta: yleinen sana vain koko viestinä', k);
    await p.evaluate(() => HV.chat('v0', 'tori')); ok(await p.evaluate(() => HV.S.cv.get('v0') === 5 && HV.S.cv.size === 4), 'viimeisin ääni on voimassa'); await ota('1aanestys');
    await p.evaluate(() => HV.advance()); ok(await p.evaluate(() => HV.S.phase === 'catgrace'), 'painallus sulkee kellon, viimeiset äänet ehtivät'); await odota(450);
    await p.evaluate(() => HV.advance()); k = await p.evaluate(() => { const n = [...document.querySelectorAll('#catVote .jav-nauha')].map(x => x.hidden ? 0 : parseInt(x.textContent)); return [HV.S.phase, n, HV.S.plan.length, HV.S.paikat.filter(Boolean).length, document.querySelectorAll('#catVote .havisi').length]; });
    ok(k[0] === 'loading' && k[1].reduce((a, b) => a + b, 0) === 10 && k[1].every((v, i) => (v > 0) === [0, 3, 4, 5].includes(i)) && k[2] === 10 && k[3] > 0 && k[4] === 3, 'tulos jakaa 10 tuotetta ja lataa ne heti', k);
    await odota(600); await ota('2aanestys_tulos'); await p.evaluate(() => { HV.S.plan = Array(10).fill('alko'); tyhjennaTuotteet(); }); await p.keyboard.press(' ');
    await vaihe('play', 3000); ok(await p.evaluate(() => HV.S.round === 0 && $('catVote').classList.contains('hidden')), 'tulos väistyy, ensimmäinen tuote alkaa'); await odota(300);
    // vastaukset
    let r = await p.evaluate(() => { ['3,99', '3,99 €', '2 euroo', '4real', 'D:', '1 000', 'aika kallis'].forEach((t, i) => HV.chat('x' + i, t)); const n = HV.S.ans.size; HV.chat('eka', 'b'); const t = HV.S.ans.get('eka').t; return { n, t }; });
    ok(r.n === 0, 'kirjoitettu hinta ei ole vastaus', r); await odota(500);
    ok(await p.evaluate(t => { HV.chat('eka', '2'); return HV.S.ans.get('eka').t === t; }, r.t), 'saman vastauksen toisto pitää ajan');
    await p.keyboard.press('d'); await odota(100); r = await p.evaluate(() => [$('hostPick').textContent, HV.S.ans.get('pelaaja').pick]);
    ok(r[1] === 3 && r[0] === '✓ Juontaja on vastannut', 'juontajan näppäinvastaus ei näytä kirjainta', r);
    ok(await p.evaluate(() => /\d\s*(l|litraa|cl|g)\b/.test($('pname').textContent) || !HV.S.item.specs.some(s => s[0] === 'Alkoholia')), 'pullokoko nimessä'); await odota(4500); await ota('3vastaus');
    // !valitus odottaa kierroksen loppuun; 45 vastaajaa
    await p.evaluate(() => { for (let i = 0; i < 45; i++) HV.chat('katsoja_nro_' + i, 'abcd'[i % 4]); for (let i = 0; i < 45; i++) JomaDuel.chat('pelaaja', 'katsoja_nro_' + i, 'katsoja_nro_' + i, '!valitus'); });
    ok(await p.evaluate(() => JomaDuel.state().phase === 'later' && !JomaDuel.auki()), 'kaksintaistelu odottaa vastausajan');
    await p.evaluate(() => { const S = HV.S, k = S.item.correct; HV.chat('oikea', 'abcd'[k]); HV.chat('pelaaja', 'abcd'[k]); S.ans.get('oikea').t = 6; S.ans.get('pelaaja').t = 6; S.t0 -= 60000; });
    await vaihe('result', 40000); r = await p.evaluate(() => [HV.S.ans.get('oikea').pts, HV.S.ans.get('pelaaja').pts]);
    ok(r[0] === 300 && r[1] === 282, 'viive hyvitetään katsojalle, ei juontajalle', r); await odota(700);
    r = await p.evaluate(() => { const v = $('votes').getBoundingClientRect(), f = $('fast').getBoundingClientRect(); return { yli: f.bottom - v.bottom, nop: $('fast').querySelectorAll('div').length, nimia: document.querySelectorAll('#groups .names span').length, teksti: [...document.querySelectorAll('#groups .more')].map(x => x.textContent) }; });
    ok(r.yli < 1 && (r.nop >= 1 || await p.evaluate(() => /nopein/.test($('verdict').textContent))), /* ahtaassa nopeimpien lista jää pois, tulosrivi kertoo nopeimman */ 'vastaajat ja nopeimmat mahtuvat', r); await ota('4tulos');
    await p.waitForFunction(() => JomaDuel.auki(), null, { timeout: 5000 }); const kr = await p.evaluate(() => HV.S.round); await odota(5500);
    ok(await p.evaluate(k => HV.S.phase === 'result' && HV.S.round === k && JomaDuel.auki(), kr), 'peli odottaa avointa kaksintaistelua');
    await p.click('#jdOv [data-a=later]'); await odota(1800); await ota('5seuraava'); ok(/ \d$/.test(await p.evaluate(() => $('next').firstElementChild.textContent)), 'sekunnit napissa');
    await p.waitForFunction(k => HV.S.round === k + 1 && HV.S.phase === 'play', kr, { timeout: 15000 }); ok(true, 'peli jatkuu itsestään');
    // yhtä kaukana olevat juovat kaikki; juomatauko; tasapeli
    await p.evaluate(() => { const S = HV.S; S.owe = new Map(); S.players = new Map(); for (const k of ['er', 'dist', 'teksti', 'farT', 'farTag']) delete S.item[k]; /* tavallinen tuote, vaikka vuorossa olisi erikoiskierros */ S.item.opts = [10, 20, 40, 60]; S.item.price = 20; S.item.correct = 1; S.item.opts = [5, 20, 80, 60]; [['anna', 0], ['bertta', 2], ['cecilia', 1], ['daavid', 1]].forEach(([u, k]) => { S.ans.delete(u); HV.chat(u, 'abcd'[k]); S.ans.get(u).t = 3; }); S.round = 4; S.t0 -= 60000; }); // viimeisessä tuotteessa (9) huikat ratkaisee ottelu, joten tasatilanne tarkistetaan viidennessä
    await vaihe('result', 40000); ok(await p.evaluate(() => HV.S.owe.has('anna') && HV.S.owe.has('bertta') && HV.S.owe.size === 2), 'yhtä kaukana olleet juovat kaikki');
    await p.evaluate(() => { HV.S.round = 9; HV.advance(); }); await vaihe('bar'); ok(await p.evaluate(() => JomaDuel.esta()), 'kaksintaistelu odottaa juomisen'); await odota(300);
    await p.evaluate(() => HV.chat('anna', '!juotu')); await odota(500); await ota('6juomat'); await p.waitForFunction(() => HV.S.drinkStart, null, { timeout: 15000 }); await odota(1500);
    await p.evaluate(() => { HV.chat('bertta', 'ei juotu vielä'); }); ok(await p.evaluate(() => !HV.S.drinkers.find(d => d.user === 'bertta').done), '"ei juotu vielä" ei kuittaa');
    await p.evaluate(() => HV.chat('bertta', '!juotu')); await vaihe('end', 15000); await odota(900); await ota('7loppu');
    r = await p.evaluate(() => $('winner').innerText); ok(/cecilia ja daavid/i.test(r), 'tasapelissä kaikki voittajat', r);
    ok(!errs.length, 'ei JS-virheitä', errs); await c.close();
  }
  await b.close(); srv.close(); process.exit(vikoja ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
