// Labyrintti: kaksi kokonaista peliä peräkkäin nopeutettuna, 20 katsojaa (osa hiljaa, osa väärässä, osa kuittaa) ja juontaja.
// Tarkistaa: juomatauot 5., 10. ja 15. kierroksen jälkeen, kerätyt huikat, viivevara, aikainen lopetus, tuplapainallus, koosteen luvut.
// Aja: node tyokalut/labyrintti/kulku_testi.cjs (oma palvelin, noin minuutti)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let viat = 0; const ok = (n, v, x = '') => { if (!v) viat++; console.log((v ? 'OK   ' : 'VIKA ') + n + (v ? '' : '  ' + JSON.stringify(x))); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(+process.env.PORTTI || 0);
  const osoite = 'http://localhost:' + srv.address().port, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await c.route(u => !u.href.startsWith(osoite), r => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(osoite + '/labyrintti.html?testi&nopea=25');
  await p.evaluate(() => {
    $('channel').value = 'ilaris'; connect(); window.N = Array.from({ length: 20 }, (_, i) => 'Kat' + i);
    window.loki = { vaiheet: [], tauot: [], odotus: [], owe: [], samanaika: [] }; let ed = '', t0 = 0;
    window.pelaaja = setInterval(() => { // chat elää pelin vaiheiden mukaan
      const ph = S.phase; if (ph === ed) return; if (ph === 'play' && !kysymysAuki()) return; /* muistikierros: vastataan vasta, kun kysymys näkyy */ const el = performance.now() - t0; if (ed === 'grace') loki.odotus.push(el * SP / 1000); if (ed === 'play') loki.samanaika.push(el * SP / 1000); t0 = performance.now(); ed = ph; loki.vaiheet.push(ph + S.round);
      if (ph === 'play') { // 0–2 hiljaa, 3–12 oikein, loput väärin; juontaja joka toinen kierros
        N.slice(3).forEach((n, i) => LB.chat(n, 'abcd'[i < 10 ? S.R.correct : (S.R.correct + 1) % 4])); if (S.round % 2) LB.chat('ilaris', 'abcd'[S.R.correct]);
      }
      if (ph === 'grace') { const n0 = S.ans.size; LB.chat('ilaris', 'a'); loki.juontajaMyohassa = (loki.juontajaMyohassa || 0) + (S.ans.size - n0); LB.chat('Kat3', 'abcd'[S.R.correct]); }
      if (ph === 'bar') { loki.tauot.push([S.round + 1, S.drinkers.length, S.drinkers.reduce((a, d) => a + d.n, 0), S.owe.size]); const k = setInterval(() => { if (S.phase !== 'bar') return clearInterval(k); if (S.drinkStart && performance.now() - S.drinkStart > 2100 / SP) S.drinkers.filter((d, i) => i % 5).forEach(d => LB.chat(d.name, '!juotu')); }, 30); }
      if (ph === 'end') { loki.luvut = JomaKooste.data?.luvut || null; }
    }, 5);
  });
  for (const peli of [1, 2]) {
    await p.evaluate(() => { loki.vaiheet = []; loki.tauot = []; loki.odotus = []; loki.samanaika = []; if (S.phase === 'end') advance(); advance(); });
    await p.waitForFunction(() => S.phase === 'end', null, { timeout: 90000 }).catch(() => {});
    const r = await p.evaluate(() => ({ ...loki, ph: S.phase, pisteet: Math.max(0, ...[...S.players.values()].map(x => x.pts)), juomat: [...S.players.values()].reduce((a, x) => a + x.drinks, 0), kortti: JomaKooste.data?.luvut }));
    ok(`peli ${peli}: juomatauot 5, 10 ja 15`, r.tauot.map(t => t[0]).join() === '5,10,15' && r.ph === 'end', r);
    ok(`peli ${peli}: velka tyhjenee ja huikat täsmäävät`, r.tauot.every(t => t[3] === 0) && r.tauot.reduce((a, t) => a + t[2], 0) === r.juomat, r.tauot);
    ok(`peli ${peli}: juontaja ei saa viivevaraa`, !r.juontajaMyohassa, r.juontajaMyohassa);
    ok(`peli ${peli}: enintään 15 × 150 + 150 pistettä`, r.pisteet > 1000 && r.pisteet <= 2400, r.pisteet);
    ok(`peli ${peli}: kooste laskee 15 labyrinttia`, r.kortti?.[0]?.[0] === 15, r.kortti);
    ok(`peli ${peli}: viivevaraa ei istuta, kun vain juontaja puuttuu`, r.odotus.slice(1).every(x => x < 7) && r.odotus[0] > 7, r.odotus);
    console.log('     vastausaika s', r.samanaika.map(x => x.toFixed(0)).join(' '), '| viivevara s', r.odotus.map(x => x.toFixed(0)).join(' '));
  }
  ok('tuplapainallus ei pyyhi lopputuloksia eikä ohita juomataukoa', await p.evaluate(() => { S.phase = 'end'; show('end'); $('next').click(); const a = S.phase; clearInterval(pelaaja); S.phase = 'verdict'; S.round = 4; S.vaiheT = 0; S.owe = new Map([['kat5', { user: 'kat5', name: 'Kat5', n: 2 }]]); $('next').click(); $('next').click(); return a === 'end' && S.phase === 'bar'; }));
  ok('kaksintaistelu odottaa juomista mutta ei juoma-ajan yli', await p.evaluate(() => { S.drinkStart = performance.now(); const a = JomaDuel.esta(); S.drinkStart -= 11000 / SP; return a && !JomaDuel.esta(); }));
  ok('ei virheitä', !errs.length, errs);
  await b.close(); srv.close(); console.log(viat ? viat + ' vikaa' : 'Kaikki kunnossa'); process.exit(viat ? 1 : 0);
})();
