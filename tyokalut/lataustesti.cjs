// Lataustesti kaikille peleille (Ilari 2026-12-19, pelit moduuleissa): avaa jokaisen sivun, kertoo JS-virheet ja puuttuvat
// tiedostot sekä liian isot koodimoduulit (js/ ja css/ yli 50 kt). Aja repojuuresta: node tyokalut/lataustesti.cjs
// Testaa myös GitHub Pages -julkaisun niputetun version (tyokalut/julkaisu.py), jossa moduulit ovat yhdessä tiedostossa.
// Ei tarvitse erillistä palvelinta. Ulkoiset osoitteet (YouTube, Twitch, Kick, Wikipedia) estetään.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const RAJA = 50 * 1024;
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
const SIVUT = ['index.html', 'biisivisa.html?testi', 'wikivisa.html?testi', 'ristinolla.html?testi', 'megaruksi.html?testi', 'labyrintti.html?testi', 'zoomikuva.html?testi', 'hinta.html?testi', 'nirmopelit.html?testi', 'liiga.html'];

function koot(dir, out = []) {
  for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, f.name);
    if (f.isDirectory()) koot(rel, out); else out.push([rel, fs.statSync(path.join(ROOT, rel)).size]);
  }
  return out;
}

(async () => {
  const SITE = path.join(os.tmpdir(), 'joma-julkaisu');
  execFileSync('python3', [path.join(ROOT, 'tyokalut', 'julkaisu.py'), SITE], { stdio: 'ignore' });
  let JUURI = ROOT;
  const srv = http.createServer((req, res) => {
    const p = path.join(JUURI, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!p.startsWith(JUURI) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  }).listen(0);
  const port = srv.address().port;
  const b = await chromium.launch();
  let virheita = 0;
  for (const [juuri, s] of [ROOT, SITE].flatMap(j => SIVUT.map(s => [j, s]))) {
    JUURI = juuri; const nimi = (juuri === SITE ? 'julkaisu: ' : '') + s;
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
    await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort());
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('JS-virhe: ' + e.message));
    pg.on('response', r => { if (r.status() >= 400) errs.push(`puuttuu (${r.status()}): ${r.url().replace(/^.*?\d\//, '')}`); });
    await pg.goto(`http://localhost:${port}/${s}`, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    console.log(errs.length ? '✗' : '✓', nimi, errs.length ? '' : '– ei virheitä');
    errs.forEach(e => console.log('   ', e));
    virheita += errs.length;
    await ctx.close();
  }
  await b.close(); srv.close();
  const isot = [...koot('js'), ...koot('css')].filter(([, n]) => n > RAJA);
  console.log(isot.length ? `Yli ${RAJA / 1024} kt:n koodimoduulit:` : `Kaikki js/- ja css/-moduulit alle ${RAJA / 1024} kt.`);
  isot.forEach(([f, n]) => console.log('   ', f, Math.round(n / 1024), 'kt'));
  process.exit(virheita || isot.length ? 1 : 0);
})();
