// Baarin juoma-ajan testi (katselmus 2026-12-24): myöhässä on vasta striimiviiveen jälkeen, nopeusjärjestys elää kuittausten mukana,
// etuajassa kuitannut ei saa sijaa, kieltolause ei kuittaa, lasi ei vaihdu kuittauksesta, Nirmon puhuttelema korostuu.
// node tyokalut/yhteiset/juoma_aika_testi.cjs   (Biisivisa ja Wiki-visa, noin 40 s)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let fail = 0; const check = (n, ok, x = '') => { if (!ok) fail++; console.log(ok ? '✓' : '✗', n, x); };
(async () => {
  const srv = http.createServer((q, r) => {
    const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
  for (const G of ['biisivisa', 'wikivisa']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
    await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    await pg.goto(base + G + '.html?testi'); await pg.click('#testBtn');
    const o = await pg.evaluate(async () => {
      window.__drinkP = 0; const uni = ms => new Promise(r => setTimeout(r, ms)), o = {}, late = () => [...S.dk.values()].filter(c => c.late).length;
      S.channel = 'nirmo'; $('setup').classList.add('hidden'); $('game').classList.remove('hidden'); $('delay').value = '3'; S.q ??= { kind: 'abc' };
      Object.assign(S, { total: 5, qi: 0, correct: 0, host: 1, votes: new Map(), game: {}, kip: new Map(), said: new Set(), drinkers: { wrong: [], host: true, final: false } });
      ['Aatu', 'Bertta', 'Celia', 'Daavid', 'Eetu'].forEach((n, i) => { S.votes.set('u' + i, { name: n, i: 1, t: i, id: 'u' + i }); S.drinkers.wrong.push({ u: 'u' + i, name: n }); });
      // juomat tulevat pöytään tauolla kerätyistä huikoista (viimeinen kierros = tauko)
      if (typeof nollaaTauot === 'function') nollaaTauot(); else huikatTyhjaksi(); S.qi = S.total - 1;
      S.owe.set('__host', { u: '__host', id: '__host', name: 'nirmo (juontaja)', n: 1, host: true }); S.votes.forEach((v, u) => S.owe.set(u, { u, id: u, name: v.name, n: 1, host: false }));
      const iv = setInterval(() => { const e = document.querySelector('.jp-seat.nirmo-hl'); if (e) o.hl = e.dataset.id; }, 50);
      toTable(); Nirmo.table(); await uni(6000); clearInterval(iv); clearLater(); cancelWait();
      onChat('u0', 'Aatu', '!juotu'); // etuajassa
      let valmis = false; drinkTimer(1, () => { valmis = true; }); S.dkAt.forEach((_, k) => S.dkAt.set(k, performance.now() - 5000)); $('bots').value = 0;
      onChat('u1', 'Bertta', '!juotu'); o.vaihto = document.querySelectorAll('.jp-swap').length;
      onChat('u2', 'Celia', 'lasi ei ole vielä tyhjä'); o.kielto = S.dk.get('u2').done;
      await uni(1700); o.valmis = valmis; o.heti = late();
      onChat('u3', 'Daavid', 'kippis'); o.viiveella = S.dk.get('u3').late; o.lista = $('rankBox').innerText.replace(/\n/g, ' ');
      await uni(3200); o.lopuksi = late(); o.jatkui = valmis; onChat('u4', 'Eetu', '!juotu'); o.lista2 = $('rankBox').innerText.replace(/\n/g, ' ');
      return o;
    });
    check(G + ': Nirmon puhuttelema korostuu', /^u\d/.test(o.hl || ''), o.hl);
    check(G + ': kuittaus ei vaihda lasia', o.vaihto === 0);
    check(G + ': "ei ole vielä tyhjä" ei kuittaa', o.kielto === false);
    check(G + ': ajan loputtua kukaan ei ole heti myöhässä', !o.valmis && o.heti === 0, [o.valmis, o.heti]);
    check(G + ': viiveen aikana kuitannut ei ole myöhässä', o.viiveella === false);
    check(G + ': etuajassa kuitannut viimeisenä ilman sijaa', /1 Bertta .*2 Daavid .*– Aatu/.test(o.lista), o.lista);
    check(G + ': viiveen jälkeen muut myöhässä', o.jatkui && o.lopuksi === 3, o.lopuksi);
    check(G + ': myöhäinen kuittaus siirtyy listalle', /3 Eetu/.test(o.lista2) && !/Kuittaamatta:.*Eetu/.test(o.lista2), o.lista2);
    check(G + ': ei JS-virheitä', !errs.length, errs[0]); await ctx.close();
  }
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
