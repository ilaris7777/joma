// Lataustesti "peli ei pysähdy" (Ilari 2026-12-22): kuvapelit pelataan läpi, kun netin kuvat ovat hitaita, rajoitettuja tai poikki.
// node tyokalut/yhteiset/lataus_testi.cjs <zoomikuva|nirmopelit|hinta> <ok|hidas|raja|esto|poikki> [pelejä yhtä aikaa] [repon kansio]
//   hidas = 3 s/kuva · raja = enintään 5 kuvaa / 10 s, muuten 429 · esto = aina 429 · poikki = ei yhteyttä
// Tulostaa, kauanko kierrokset odottivat kuvaa. Virhekoodi 1, jos peli ei päässyt loppuun.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [peli = 'zoomikuva', tila = 'raja', N = '1', JUURI = path.join(__dirname, '..', '..')] = process.argv.slice(2);
const KUVA = fs.readFileSync(path.join(JUURI, 'kuvat/labyrintti/aloitus.webp')), CORS = { 'Access-Control-Allow-Origin': '*' };
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(JUURI, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const osoite = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 960, height: 540 } }), virheet = [];
  let pyynnot = 0, estetty = 0, ajat = [];
  await ctx.route(u => !u.href.startsWith(osoite), async r => {
    if (r.request().resourceType() !== 'image' && !/wikimedia|cdn/.test(r.request().url())) return r.abort();
    pyynnot++; const now = Date.now(); const ei = () => { estetty++; return r.fulfill({ status: 429, body: 'esto', headers: CORS }); };
    if (tila === 'poikki') return r.abort(); if (tila === 'esto') return ei();
    if (/\/1600px-/.test(r.request().url())) return r.fulfill({ status: 400, body: 'koko', headers: CORS }); // Wikimedia hylkää muut kuin sallitut leveydet
    if (tila === 'raja') { ajat = ajat.filter(t => now - t < 10000); if (ajat.length >= 5) return ei(); ajat.push(now); }
    await new Promise(k => setTimeout(k, tila === 'hidas' ? 3000 : 250)); r.fulfill({ body: KUVA, contentType: 'image/webp', headers: CORS }).catch(() => {});
  });
  const pelaa = async n => {
    const pg = await ctx.newPage(); pg.on('pageerror', e => virheet.push(e.message));
    await pg.goto(`${osoite}${peli}.html?testi&nopea=4&aika=16&viive=0&kanava=ilaris`);
    return pg.evaluate(async n => {
      const G = window.ZK || window.HZ || window.HV, S = G.S, uni = ms => new Promise(r => setTimeout(r, ms)), odotukset = []; let alku = 0, ed = '';
      document.getElementById('setDelay').value = '0'; G.connect(); await uni(200); if (S.phase === 'pick') G.advance();
      if (window.HV) { document.querySelector('.cat[data-k="mix"]').click(); } await uni(2500); // aula
      G.advance(); const t0 = performance.now(); let vara = 0, r0 = -1;
      while (S.phase !== 'end' && performance.now() - t0 < 150000) {
        const lataa = S.phase === 'load' || S.phase === 'loading';
        if (lataa && !alku) alku = performance.now(); if (!lataa && alku) { odotukset.push(Math.round(performance.now() - alku)); alku = 0; }
        if (S.phase === 'play' && S.round !== r0) { r0 = S.round; if (S.item?.oma) vara++; }
        if (S.phase === 'bar') G.advance();
        await uni(20);
      }
      if (alku) odotukset.push(Math.round(performance.now() - alku));
      return { loppu: S.phase, kierros: S.round + 1, pisinOdotus: Math.max(0, ...odotukset), odotusYht: odotukset.reduce((a, b) => a + b, 0), varakuvia: vara };
    }, n);
  };
  const t = await Promise.all(Array.from({ length: +N }, (_, n) => pelaa(n)));
  console.log(peli, tila, 'x' + N, JSON.stringify(t), 'pyyntöjä', pyynnot, 'estetty', estetty, virheet.length ? 'VIRHEET ' + [...new Set(virheet)].join(' | ') : 'ei JS-virheitä');
  await b.close(); srv.close(); process.exit(t.every(x => x.loppu === 'end') && !virheet.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
