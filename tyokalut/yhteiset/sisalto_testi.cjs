// Yhteisen sisällön testi (2026-12-24): kaksintaistelun kysymyspankki ja ruudut, baaripöydän koon muutos ilman hyppyä, näkymän vaihdon häivytys.
// node tyokalut/yhteiset/sisalto_testi.cjs [kuvakansio]   (alle 60 s)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVAT = process.argv[2];
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let ok = 0, fail = 0; const check = (n, c, x = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, x); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [];
  for (const h of fs.readdirSync(ROOT).filter(f => f.endsWith('.html'))) { const t = fs.readFileSync(path.join(ROOT, h), 'utf8'); if (t.includes('yhteiset/valitus.js') !== t.includes('data/kaksintaistelu.js')) check(h + ': kysymyspankki mukana', false); }
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(e.message));
  await pg.route(u => !u.href.startsWith(base), r => r.abort());
  await pg.goto(base + 'hinta.html?testi'); await pg.waitForTimeout(800);
  const kuva = async n => { if (KUVAT) await pg.screenshot({ path: path.join(KUVAT, n + '.png') }); };
  // pankki
  const P = await pg.evaluate(() => { const K = KAKSINTAISTELU; return { n: K.length, eri: new Set(K.map(k => k[0])).size, huono: K.filter(k => !Number.isInteger(k[1]) || k[1] < 0 || !k[0].endsWith('?') || !k[3]).map(k => k[0]) }; });
  check('kysymykset: kokonaisluku, lähde, ei kahdesti', P.eri === P.n && !P.huono.length, P.n + ' kpl ' + P.huono.join());
  // kaksintaistelut peräkkäin: ei toistoa
  const R = await pg.evaluate(async () => { const nahty = [], nyt = Date.now; let lisa = 0; Date.now = () => nyt() + lisa; Math.random = (o => () => o())(Math.random);
    for (let i = 0; i < 60; i++) { lisa += 200000; for (const u of ['a', 'b', 'c']) JomaDuel.chat('ilaris', u, u.toUpperCase(), '!valitus'); const d = JomaDuel.state().d; if (!d) return { virhe: i }; nahty.push(d.q);
      document.querySelector('#jdOv [data-a=start]').click(); lisa += 9000; JomaDuel.chat('ilaris', 'ilaris', 'ilaris', '100'); JomaDuel.chat('ilaris', d.u, d.name, '90'); if (JomaDuel.state().d.host !== 100 || JomaDuel.state().d.chal !== 90) return { virhe: 'vastaus ' + i };
      await new Promise(r => setTimeout(r, 920)); if (JomaDuel.state().phase !== 'res') return { virhe: 'tulos ' + i }; document.querySelector('#jdOv [data-a=close]').click(); if (i === 11) break; }
    const t = nahty.filter(q => q.tieto).map(q => q.q); return { n: nahty.length, tieto: t.length, eri: new Set(t).size }; });
  check('12 kaksintaistelua läpi, tietokysymys ei toistu', R.n === 12 && R.tieto === R.eri && R.tieto > 3, JSON.stringify(R));
  // ruudut: pisin kysymys, vuosiluku
  for (const [w, h] of [[1280, 720], [1920, 1080], [2300, 1100]]) { await pg.setViewportSize({ width: w, height: h });
    for (const [nimi, ehto] of [['pisin', K => K.slice().sort((a, b) => b[0].length - a[0].length)[0]], ['vuosi', K => K.find(k => k[2] === 'vuosi')]]) {
      const k = ehto(await pg.evaluate(() => KAKSINTAISTELU));
      const m = await pg.evaluate(([k]) => new Promise(r => { const S = JomaDuel.state(); S.cool = 0; for (const u of ['a', 'b', 'c']) JomaDuel.chat('ilaris', u, 'PitkänimiKatsoja_' + u, '!valitus'); S.cool = 0;
        Object.assign(S.d, { q: { q: k[0], a: k[1], y: k[2] === 'vuosi' ? '' : k[2], vuosi: k[2] === 'vuosi', tieto: true } }); document.querySelector('#jdOv [data-a=start]').click(); setTimeout(() => { const o = document.getElementById('jdOv'), e = o.firstElementChild.getBoundingClientRect(); r({ yli: e.top < 52 || e.bottom > innerHeight || o.scrollWidth > o.clientWidth, t: Math.round(e.top), b: Math.round(e.bottom) }); }, 250); }), [k]);
      check(`kysymys mahtuu ${w}x${h} (${nimi})`, !m.yli, JSON.stringify(m)); if (w === 1280) await kuva('kaksintaistelu-' + nimi);
      await pg.evaluate(() => { const S = JomaDuel.state(); S.d.t0 -= 60000; JomaDuel.chat('ilaris', 'ilaris', 'ilaris', '1950'); JomaDuel.chat('ilaris', S.d.u, S.d.name, '2000'); }); await pg.waitForTimeout(1100);
      const t = await pg.evaluate(() => document.querySelector('#jdOv .q').textContent); check(`oikea vastaus näkyy (${nimi})`, t.replace(/\s/g, '').startsWith(String(k[1])) && (nimi !== 'vuosi' || t === String(k[1])), t); if (w === 1280) await kuva('kaksintaistelu-tulos-' + nimi);
      await pg.evaluate(() => { document.querySelector('#jdOv [data-a=close]').click(); JomaDuel.state().cool = 0; });
    } }
  // baaripöytä: tila muuttuu, sama lasi jatkaa ja pöytä liukuu
  await pg.setViewportSize({ width: 1280, height: 720 });
  const B = await pg.evaluate(async () => { const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:52px 0 0;z-index:99;background:#000'; document.body.append(h);
    const p = JomaPoyta.luo(h, { title: 'Testi' }), uni = ms => new Promise(r => setTimeout(r, ms)); p.aseta(Array.from({ length: 9 }, (_, i) => ({ id: 'k' + i, name: 'Katsoja' + i })), {}); await uni(3200);
    const g = [...h.querySelectorAll('.jp-glass')], r0 = h.querySelector('.jp-row').getBoundingClientRect().top; h.style.top = '180px'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const g2 = [...h.querySelectorAll('.jp-glass')], liuku = h.querySelector('.jp-row').getAnimations().length; await uni(500); return { n: g.length, samat: g.every((x, i) => x === g2[i]), liuku }; });
  check('baaripöytä: koon muutos liukuu, lasit eivät välähdä', B.samat && B.liuku === 1, JSON.stringify(B)); await kuva('poyta');
  const A = await pg.evaluate(() => { document.querySelectorAll('body>div[style*="z-index:99"],body>div[style*="z-index: 99"]').forEach(e => e.remove()); const c = document.getElementById('connect'); c.classList.add('hidden'); void c.offsetWidth; c.classList.remove('hidden'); return c.getAnimations().map(a => a.animationName).join(); });
  check('näkymä häivytetään esiin', A === 'jvaihe', A);
  check('ei JS-virheitä', !errs.length, errs.join(' | '));
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
