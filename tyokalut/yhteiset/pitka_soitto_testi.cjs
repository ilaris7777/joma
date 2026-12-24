// Biisivisan "Soita pidempään" -nappi (Ilari 2026-12-24): oletus-STOP 60 s, 1. painallus 2 min, 2. painallus biisin loppuun, STOP toimii aina.
// node tyokalut/yhteiset/pitka_soitto_testi.cjs [kuvakansio]     (YouTube korvattu, 200 s biisi, nopeutettu)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVAT = process.argv[2], NOPEUS = 4;
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const MOCK = fs.readFileSync(path.join(__dirname, 'ytmock.js'), 'utf8');
let ok = 0, fail = 0;
const check = (n, c, x = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, x); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYYPIT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(k => { const st = setTimeout.bind(window), si = setInterval.bind(window), pn = performance.now.bind(performance);
    window.setTimeout = (f, d, ...a) => st(f, (d || 0) / k, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / k, ...a); performance.now = () => pn() * k; }, NOPEUS);
  await ctx.route(u => !u.href.startsWith(base), r => r.request().url().includes('iframe_api') ? r.fulfill({ body: MOCK, contentType: 'text/javascript' }) : r.abort());
  await pg.goto(base + 'biisivisa.html?testi'); await pg.click('#testBtn'); await pg.click('[data-g="Pop"]'); await pg.evaluate(() => { document.getElementById('bots').value = 0; }); await pg.click('#startBtn');
  const kuuntelu = async s => { await pg.waitForFunction(s => __bv.S.phase === 'listen' && __bv.S.listened >= s, s, { timeout: 60000, polling: 20 }); };
  const loppui = async () => { await pg.waitForFunction(() => __bv.S.phase !== 'listen', null, { timeout: 60000, polling: 20 }); return pg.evaluate(() => __bv.S.listened); };
  const uusi = () => pg.evaluate(() => { __bv.S.timers.forEach(clearInterval); loadSong(); }), nakyy = () => pg.isVisible('#longBtn'), teksti = async () => (await pg.textContent('#longLbl')).trim();
  const kuva = async n => { if (KUVAT) await pg.screenshot({ path: path.join(KUVAT, n + '.png') }); };

  check('nappi piilossa ennen biisiä', !await nakyy());
  await kuuntelu(33); check('nappi näkyy: Soita 2 min', await nakyy() && await teksti() === 'Soita 2 min'); await kuva('1-oletus');
  for (const [w, h] of [[1280, 720], [800, 700], [390, 844]]) { await pg.setViewportSize({ width: w, height: h });
    const m = await pg.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(), a = r('longBtn'), s = r('stopBtn'), h = r('host'); return { ok: a.right <= s.left && s.right <= innerWidth && a.left >= h.left && document.getElementById('stopBtn').scrollWidth <= s.width + 1, a: a.width, s: s.width }; });
    check(`napit mahtuvat vierekkäin ${w}x${h}`, m.ok, JSON.stringify(m)); await kuva('koko-' + w); }
  await pg.setViewportSize({ width: 1600, height: 900 });
  let t = await loppui(); check('ilman nappia STOP 60 s', t >= 60 && t < 64, t); check('nappi piiloon STOPissa', !await nakyy());

  await uusi(); await kuuntelu(10); await pg.click('#longBtn'); check('1. painallus: Soita loppuun tarjolla', await teksti() === 'Soita loppuun');
  await kuuntelu(70); await kuva('2-pidempi'); t = await loppui(); check('1. painallus: STOP 2 min', t >= 120 && t < 124, t);

  await uusi(); await kuuntelu(10); check('uusi biisi alkaa taas oletuksesta', await teksti() === 'Soita 2 min');
  await pg.keyboard.press('l'); await pg.keyboard.press('l'); check('2. painallus (L): nappi poistuu', !await nakyy());
  await kuuntelu(130); await kuva('3-loppuun'); check('soi yli 2 min', true);
  await pg.keyboard.press('Space'); t = await loppui(); check('STOP vie eteenpäin kesken pitkän soiton', t < 150, t);
  await pg.waitForFunction(() => __bv.S.phase === 'vote', null, { timeout: 20000 }); check('äänestys alkaa', true);

  await uusi(); await kuuntelu(32); await pg.click('#longBtn'); await pg.keyboard.press('Space'); t = await loppui(); check('klikkauksen jälkeen välilyönti = STOP', t < 45, t);
  check('ei JS-virheitä', !errs.length, errs.join(' | '));
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})();
