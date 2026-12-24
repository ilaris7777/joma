// Labyrintin uuden sisällön testi oikeassa selaimessa: uudet kierrostyypit, sabotaasit, kaari, putki ja Chat vastaan juontaja.
// Aja: node tyokalut/labyrintti/sisalto_testi.cjs [kuvakansio]   (käynnistää palvelimen itse, alle 90 s)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVAT = process.argv[2];
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
let ok = 0, vikoja = 0; const tark = (e, nimi, lisa = '') => { if (e) ok++; else { vikoja++; console.log('VIKA', nimi, lisa); } };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const b = await chromium.launch(), kuva = (pg, n) => KUVAT ? pg.screenshot({ path: path.join(KUVAT, n + '.png') }) : null;
  const avaa = async (par, viive = 0) => {
    const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => tark(false, 'JS-virhe ' + par, e.message)); await pg.route(u => !u.href.startsWith('http://localhost'), r => r.abort());
    await pg.goto(`http://localhost:${srv.address().port}/labyrintti.html?testi&kanava=ilaris&${par}`); await pg.evaluate(v => { document.getElementById('setDelay').value = String(v); LB.connect(); LB.advance(); }, viive); return pg;
  };
  const vaihe = (pg, v) => pg.waitForFunction(v => LB.S.phase === v, v, { timeout: 40000 });

  // 1. uudet tyypit, 0 / 1 / 20 / 50 katsojaa: vastaus kirjautuu, paljastus etenee tulokseen, kaikki mahtuu
  for (const [tyyppi, n] of [['laser', 1], ['ice', 20], ['memory', 50], ['guard', 0], ['final', 20]]) {
    const pg = await avaa(`nopea=9&tyyppi=${tyyppi}&taso=1`); await vaihe(pg, 'play');
    if (tyyppi === 'memory') {
      const ennen = await pg.evaluate(() => { LB.chat('Hatainen', 'a'); return { n: LB.S.ans.size, q: document.getElementById('question').textContent }; });
      tark(ennen.n === 0 && !/kautta/.test(ennen.q), 'muisti: vastaus tai kysymys liian aikaisin', JSON.stringify(ennen));
      await pg.waitForFunction(() => /kautta/.test(document.getElementById('question').textContent)); tark(await pg.evaluate(() => (performance.now() - LB.V.t0) / 1000 * 9 >= 7), 'muisti: kysymys ennen aikojaan');
    }
    await pg.evaluate(n => { const c = LB.S.R.correct; for (let i = 0; i < n; i++) LB.chat('Katsoja' + i, 'abcd'[i % 2 ? c : (c + 1 + i % 3) % 4]); if (n) LB.chat('ilaris', 'abcd'[c]); }, n);
    await kuva(pg, tyyppi + '-peli'); await vaihe(pg, 'verdict'); await pg.waitForTimeout(300);
    const t = await pg.evaluate(() => { const v = document.getElementById('verdict').getBoundingClientRect(), nx = document.getElementById('next').getBoundingClientRect(); return { v: LB.S.ans.size, teksti: document.getElementById('verdict').textContent, ok: LB.V.mark[LB.S.R.correct], ali: v.bottom <= nx.top + 1, jvs: document.getElementById('jvs')?.textContent }; });
    tark(t.v === (n ? n + 1 : 0) && t.ok === 'ok' && t.ali && /Oikea vastaus/.test(t.teksti), tyyppi + ' tulos', JSON.stringify(t)); tark(/Chat/.test(t.jvs || ''), tyyppi + ' ottelutilanne', t.jvs);
    await kuva(pg, tyyppi + '-tulos'); await pg.close();
  }
  console.log('tyypit', Math.round(performance.now() / 1000), 's');
  // 2. sabotaasit chatista: tarjolla yksi, vaikuttaa seuraavaan sopivaan kierrokseen, oikea vastaus ei muutu
  for (const s of ['sumu', 'peili', 'pimeys']) {
    const pg = await avaa('nopea=10&tyyppi=reach&taso=0'); await vaihe(pg, 'play');
    await pg.evaluate(s => { LB.S.sabJarj = [s]; LB.S.plan.forEach((p, i) => p.kind = i === 1 ? 'memory' : 'reach'); ['Yksi', 'Yksi', 'Kaksi'].forEach(n => LB.chat(n, '!' + s)); }, s);
    tark(await pg.evaluate(s => LB.S.sabNext === s, s), s + ' ei mennyt läpi kahdella äänellä');
    await pg.waitForFunction(() => LB.S.round === 1 && LB.S.phase === 'intro'); tark(await pg.evaluate(() => !LB.S.R.sab && !!LB.S.sabNext), s + ' käytettiin sopimattomaan kierrokseen');
    await pg.waitForFunction(() => LB.S.round === 2 && LB.S.phase === 'intro', null, { timeout: 40000 }); tark(await pg.evaluate(s => LB.S.R.sab === s && !LB.S.sabNext, s), s + ' puuttuu kierrokselta'); await kuva(pg, s + '-alku'); await vaihe(pg, 'play');
    const a = await pg.evaluate(() => ({ c: LB.S.R.correct, x: LB.V.badge.map(b => b.x), W: LB.V.stat.width })); await pg.waitForFunction(() => (performance.now() - LB.V.t0) / 1000 * 10 > 12); await kuva(pg, s + '-peli');
    const c = await pg.evaluate(() => ({ c: LB.S.R.correct, x: LB.V.badge.map(b => b.x), k: LB.V.kaanto })); tark(c.c === a.c && (s !== 'peili' || c.k === 1 && c.x.every((x, i) => Math.abs(x + a.x[i] - a.W) < 2)), s + ' vaikutus', JSON.stringify([a, c]));
    await pg.close();
  }
  console.log('sabotaasit', Math.round(performance.now() / 1000), 's');
  // 3. kaari: 300 suunnitelmaa
  const pg = await avaa('nopea=40'); const k = await pg.evaluate(() => {
    const v = [], uudet = ['laser', 'ice', 'memory', 'guard']; for (let i = 0; i < 300; i++) { const p = makePlan(), t = p.map(x => x.kind); if (t.length !== 15 || t[14] !== 'final' || !p[14].final || new Set(t).size !== 15) v.push(t.join()); if (!uudet.every(u => t.includes(u)) || t.some((x, j) => j && RYHMA[x] === RYHMA[t[j - 1]])) v.push('järjestys ' + t.join()); if (p.some((x, j) => j && x.tier < p[j - 1].tier) || new Set(p.map(x => x.theme)).size !== 8) v.push('taso/teema'); } return v; });
  tark(!k.length, 'kaari', k.length + ' ' + k[0]);
  // 4. koko peli 20 katsojalla nopeutettuna; juontaja aina oikein, katsojat väärin → chat häviää ja saa huikan
  await pg.evaluate(() => { let r = -1; window.__jono = []; window.__v = []; setInterval(() => { const S = LB.S; if (__v.at(-1)?.[1] !== S.phase) __v.push([Math.round(performance.now()), S.phase]); if (S.phase === 'play' && S.round !== r && kysymysAuki()) { r = S.round; __jono.push(S.R.kind); const c = S.R.correct; for (let i = 0; i < 20; i++) LB.chat('Katsoja' + i, 'abcd'[i < 4 ? c : (c + 1 + (i + r) % 3) % 4]); LB.chat('ilaris', 'abcd'[c]); } if (S.phase === 'bar' && S.drinkStart) S.drinkers.forEach(d => { if (!d.done) LB.chat(d.user, '!juotu'); }); if (S.phase === 'bar' && S.drinkStart && S.round < 14) LB.advance(); }, 30); });
  await pg.waitForFunction(() => LB.S.round === 14 && LB.S.phase === 'verdict', null, { timeout: 120000 }); const f = await pg.evaluate(() => ({ t: document.getElementById('verdict').innerText, p: LB.S.players.get('katsoja0'), v: LB.S.owe.get('katsoja10')?.n, o: LB.S.owe.get('katsoja0')?.n, h: LB.S.owe.has('ilaris') })); await kuva(pg, 'finaali');
  tark(/chatille huikka/.test(f.t) && f.o === 1 && !f.h, 'viimeinen huikka', JSON.stringify(f)); await vaihe(pg, 'end'); await pg.waitForTimeout(500); await kuva(pg, 'loppu');
  const e = await pg.evaluate(() => ({ vs: document.getElementById('vsEnd').innerText, piilo: document.getElementById('jvs').hidden, j: __jono })); tark(/Juontaja voitti/.test(e.vs) && e.piilo && e.j.length === 15, 'loppuruutu', JSON.stringify(e)); if (process.env.AJAT) console.log(await pg.evaluate(() => { const o = {}; __v.forEach((x, i) => { if (__v[i + 1]) o[x[1]] = (o[x[1]] || 0) + __v[i + 1][0] - x[0]; }); return o; })); console.log('peli:', e.j.join(' '), '|', e.vs.replace(/\s+/g, ' '));
  await b.close(); srv.close(); console.log(`${ok} tarkistusta kunnossa, ${vikoja} vikaa`); process.exit(vikoja ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
