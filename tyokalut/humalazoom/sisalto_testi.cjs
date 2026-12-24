// Humalazoomin sisältötesti: erikoiskuvat, huikkamittari, kerätyt huikat ja tauot, chat vastaan juontaja.
// Aja: node tyokalut/humalazoom/sisalto_testi.cjs [kansio kuvakaappauksille]   (alle 90 s, käynnistää palvelimen itse)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), OUT = process.argv[2] || '', KUVAT = ['kuvat/labyrintti/aloitus.webp', 'baari/14-Shottirivi.webp'].map(f => fs.readFileSync(path.join(ROOT, f)));
const TY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
let virheet = 0; const ok = (n, v, x = '') => { if (!v) virheet++; console.log(v ? 'OK  ' : 'FAIL', n, x); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TY[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const b = await chromium.launch(), errs = [];
  const avaa = async (q, viive = '0') => {
    const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(e.message));
    await pg.route(u => !u.href.startsWith('http://localhost'), r => { const u = r.request().url(); return /wikimedia|s-cloud/.test(u) ? r.fulfill({ body: KUVAT[/Portrait|Meles|Norway|Finland|Bengal|Cat/.test(decodeURIComponent(u)) ? 0 : 1], contentType: 'image/webp', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort(); });
    await pg.goto(`http://localhost:${srv.address().port}/nirmopelit.html?testi&kanava=ilaris&${q}`);
    await pg.evaluate(v => { document.getElementById('setDelay').value = v; HZ.connect(); HZ.chat('ilaris', 'moi'); for (let i = 1; i <= 20; i++) HZ.chat('Katsoja' + i, 'moi'); HZ.advance(); }, viive); await pg.waitForTimeout(700); return pg;
  };
  const vaihe = (pg, p, ms = 30000) => pg.waitForFunction(p => HZ.S.phase === p, p, { timeout: ms, polling: 40 }), kuva = (pg, n) => OUT && pg.screenshot({ path: path.join(OUT, n + '.png') });

  // 1. jokainen erikoiskuva: nimi, ohje, vaihtoehdot, paljastus
  for (const [t, kohde] of [['kaksois', 'Kettu'], ['silmat', 'Suomi'], ['nurin', 'Kissa'], ['peili', 'Tiikeri'], ['tuoppi', 'Norja']]) {
    if (process.env.VAIN && !process.env.VAIN.includes(t)) continue; const pg = await avaa(`aika=${OUT ? 12 : 8}&erikois=${t}&kohde=${kohde},Karhu,Susi`); await pg.waitForFunction(() => [...HZ.S.parit.values()].every(p => p.rec.ok)); await pg.evaluate(() => HZ.advance()); await vaihe(pg, 'play');
    const a = await pg.evaluate(() => ({ era: HZ.S.era, ohje: document.getElementById('rule').textContent, q: document.getElementById('question').textContent, kick: document.getElementById('kick').textContent, vuoto: document.body.innerText.includes(HZ.S.item.name) }));
    ok('erikoiskuva ' + t, a.era === t && a.ohje.length > 10 && !a.vuoto, JSON.stringify([a.kick, a.q, a.ohje]));
    if (OUT) for (const ms of [900, 2200, 1500]) { await pg.waitForTimeout(ms); await kuva(pg, `${t}_${ms}`); }
    if (t === 'kaksois') {
      const r = await pg.evaluate(() => { const S = HZ.S, x = S.pari.name; HZ.chat('Aino', x); HZ.chat('Aino', S.item.name); HZ.chat('Bertta', 'onko se ' + x); HZ.chat('Cecilia', `${S.item.name} ja ${x}`); HZ.chat('Daavid', `${x} ${S.item.name}`); HZ.chat('Eero', 'susi'); return [[...S.ans.values()].map(a => a.name + ':' + a.ok), x, S.item.cat]; });
      ok('kaksoiskuvan vastaukset', r[0].join() === 'Aino:true,Cecilia:true,Daavid:true,Eero:false', JSON.stringify(r));
    }
    await pg.waitForFunction(() => HZ.S.shown); ok('  4 vaihtoehtoa, oikea mukana', await pg.evaluate(() => new Set(HZ.S.opts).size === 4 && HZ.S.opts[HZ.S.correct] === HZ.S.item.name)); await pg.waitForTimeout(300); await kuva(pg, t + '_vaihtoehdot');
    await pg.evaluate(() => HZ.chat('Eetu', 'ABCD'[HZ.S.correct])); if (OUT) for (const ms of [0, 2500]) { await pg.waitForTimeout(ms); await kuva(pg, `${t}_loppu${ms}`); }
    await pg.evaluate(() => HZ.advance()); await vaihe(pg, 'reveal'); await pg.waitForTimeout(OUT ? 1500 : 100); await kuva(pg, t + '_paljastus'); await pg.close();
  }

  // 1b. Vastanneet-lista ei kerro oikeasta: tuntematon nimi näkyy samoin kuin oikea, ja uusi yritys ei muuta riviä
  { const p1 = await avaa('aika=25&erikois=0&kohde=Kettu,Karhu,Susi'); await p1.evaluate(() => HZ.advance()); await vaihe(p1, 'play');
    const l = await p1.evaluate(() => { const L = () => [...document.querySelectorAll('#vlist li')].map(e => e.textContent.trim()).reverse().join(); HZ.chat('Aino', 'kettu'); HZ.chat('Bertta', 'mikroaaltouuni'); HZ.chat('Cecilia', 'moi kaikki'); const a = L(); HZ.chat('Bertta', 'kettu'); return [a, L(), [...HZ.S.ans.values()].filter(x => x.ok).length]; });
    ok('lista ei paljasta oikeaa', l[0] === 'Ainonimi,Berttanimi' && l[1] === l[0] && l[2] === 2, JSON.stringify(l)); await p1.close(); }

  // 2. huikkamittari
  let pg = await avaa('aika=25&erikois=0&kohde=Kettu,Karhu,Susi'); await pg.evaluate(() => HZ.advance()); await vaihe(pg, 'play');
  let m = await pg.evaluate(() => { HZ.chat('ilaris', '!huikka'); HZ.chat('Katsoja1', '!huikka'); HZ.chat('Katsoja1', '!huikka 2'); for (let i = 2; i < 6; i++) HZ.chat('Katsoja' + i, '!huikka'); return HumalaMittari.tila(); });
  ok('mittari: kerran katsojaa kohden, ei juontajaa', m.n === 5 && m.raja === 6, JSON.stringify(m)); await kuva(pg, 'mittari');
  await pg.evaluate(() => HZ.chat('Katsoja6', '!huikka')); await pg.waitForFunction(() => HumalaMittari.tila().paalla > 0, null, { timeout: 6000 }); await pg.waitForTimeout(1500); await kuva(pg, 'mittari_paalla');
  await pg.waitForFunction(() => !HumalaMittari.tila().paalla, null, { timeout: 7000 }); ok('kuva humaltui ja selvisi', true); ok('!huikka ei ole vastaus', await pg.evaluate(() => HZ.S.ans.size === 0));
  await pg.evaluate(() => { for (let i = 7; i < 10; i++) HZ.chat('Katsoja' + i, '!huikka'); HZ.advance(); }); await vaihe(pg, 'reveal'); await pg.evaluate(() => HZ.advance()); await vaihe(pg, 'play');
  ok('myöhäiset huikat siirtyvät seuraavaan kuvaan', await pg.evaluate(() => HumalaMittari.tila().n === 3)); await pg.close();

  // 3. kerätyt huikat, tauko, ottelu: 5 kuvaa ja tauko neljän jälkeen, juontaja aina oikein ja chat väärin, joten chat häviää
  pg = await avaa('aika=12&nopea=8&erikois=0&tauko=4&kohde=Kettu,Karhu,Susi,Ilves,Kissa'); await pg.evaluate(() => { window.__v = []; let e = ''; setInterval(() => { const k = HZ.S.phase + HZ.S.round; if (k !== e) __v.push(e = k); }, 10); HZ.advance(); });
  for (let r = 0; r < 5; r++) {
    await pg.waitForFunction(r => HZ.S.round === r && HZ.S.phase === 'play' && HZ.S.shown, r, { timeout: 30000, polling: 20 });
    await pg.evaluate(r => { const S = HZ.S, vaara = 'abcd'[(S.correct + 1) % 4]; HZ.chat('ilaris', 'abcd'[S.correct]); for (let i = 1; i <= 8; i++) HZ.chat('Katsoja' + i, i === 8 ? 'abcd'[S.correct] : i <= r + 3 ? vaara : 'abcd'[(S.correct + 2) % 4]); }, r);
    await vaihe(pg, 'reveal'); if (r === 0) { await pg.waitForTimeout(250); await kuva(pg, 'huikat_paljastus'); ok('huikan keräävät', await pg.evaluate(() => /Huikan keräävät 7/.test(document.getElementById('verdict').textContent))); }
    if (r === 3 || r === 4) {
      await pg.evaluate(() => HZ.S.phase === 'reveal' && HZ.advance()); await vaihe(pg, 'bar'); const d = await pg.evaluate(() => HZ.S.drinkers.map(d => d.name + d.n).join()); await pg.waitForFunction(() => HZ.S.drinkStart, null, { timeout: 30000 }); await kuva(pg, 'tauko' + r);
      if (r === 3) ok('ensimmäinen tauko: enintään 3 huikkaa', d.split(',').length === 7 && d.includes('Katsoja13'), d);
      else ok('viimeinen tauko: hävinnyt chat juo yhden lisää', d.includes('Katsoja81') && d.includes('Katsoja12') && !d.includes('ilaris'), d + ' | ' + await pg.evaluate(() => document.getElementById('barKick').textContent));
      await pg.evaluate(() => { for (let i = 1; i <= 8; i++) HZ.chat('Katsoja' + i, '!juotu'); HZ.advance(); });
    } else await pg.evaluate(() => HZ.S.phase === 'reveal' && HZ.advance()); // ei ohiteta itsestään alkanutta kuvaa
  }
  await vaihe(pg, 'end'); await pg.waitForTimeout(900); await kuva(pg, 'loppu');
  ok('tauot vain 4. ja viimeisen jälkeen', await pg.evaluate(() => __v.filter(x => /^bar/.test(x)).join() === 'bar3,bar4'));
  ok('ottelun tulos loppuruudulla', await pg.evaluate(() => document.getElementById('endKick').textContent.includes('juontaja voitti chatin 5–0')), await pg.evaluate(() => document.getElementById('endKick').textContent)); await pg.close();

  // 4. sarjan arvonta: erikoiskuvien paikat ja määrä
  pg = await avaa('aika=12'); const s = await pg.evaluate(() => { let n = 0, vika = 0; for (let i = 0; i < 2000; i++) { const P = [...HumalaErikois.paikat(10)]; n += P.length; if (P.includes(0) || P.includes(9) || P.some(x => P.includes(x + 1))) vika++; } let tyhja = 0; for (const it of HZ.ITEMS) if (!HumalaErikois.valitse(it, [])) tyhja++; return [n / 2000, vika, tyhja]; });
  ok('erikoiskuvia 10 kuvassa keskimäärin', s[0] > 2.4 && !s[1] && !s[2], JSON.stringify(s)); await pg.close();
  ok('ei JS-virheitä', !errs.length, errs.join(' | ')); await b.close(); srv.close(); process.exit(virheet ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
