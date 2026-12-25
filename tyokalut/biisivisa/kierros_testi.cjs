// Biisivisan kierros: vastausten tulkinta, YouTube-häiriö, esikuuntelun pysäytys, nopeuspisteiden viive, !valitus kesken pelin, muistetut asetukset.
// node tyokalut/biisivisa/kierros_testi.cjs [kuvakansio]   (oma palvelin, YouTube ja chat korvattu, kello nopeutettu)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVAT = process.argv[2];
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const YT = fs.readFileSync(path.join(__dirname, 'yt-tynka.js'), 'utf8');
let ok = 0, fail = 0;
const check = (n, c, x = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, typeof x === 'string' ? x : JSON.stringify(x)); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYYPIT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(), errs = [];
  const avaa = async (init, muisti = {}) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message));
    await pg.route(u => !u.href.startsWith(base), r => r.request().url().includes('iframe_api') ? r.fulfill({ contentType: 'text/javascript', body: YT }) : r.abort());
    await pg.routeWebSocket(/.*/, ws => { ws.onMessage(m => { if (String(m).startsWith('JOIN')) ws.send(':x 366 a b :End\r\n'); }); });
    await pg.addInitScript(([i, m]) => { window.__ytInit = i; if (!sessionStorage.t) { sessionStorage.t = 1; for (const k in m) localStorage.setItem(k, m[k]); } }, [init || {}, muisti]);
    await pg.clock.install(); await pg.goto(base + 'biisivisa.html'); await pg.clock.pauseAt(Date.now() + 5000);
    await pg.evaluate(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 500); });
    pg.run = async ms => { for (let k = 0; k < ms; k += 1000) await pg.clock.runFor(Math.min(1000, ms - k)); };
    pg.kunnes = async (e, ms = 90000) => { for (let k = 0; k < ms; k += 250) { if (await pg.evaluate('!!(' + e + ')')) return k; await pg.clock.runFor(250); } return -1; };
    pg.genre = async g => { await pg.evaluate(g => { S.genre = g; drawGenres(); }, g); await pg.run(1500); };
    pg.chat = (u, t) => pg.evaluate(([u, t]) => { const l = u.toLowerCase(); if (!JomaDuel.chat('ilaris', l, u, t)) onChat(l, u, t, ''); }, [u, t]);
    pg.kuva = async n => { if (KUVAT) { await new Promise(r => setTimeout(r, 600)); await pg.screenshot({ path: path.join(KUVAT, n + '.png') }); } };
    await pg.fill('#channel', 'ilaris'); await pg.click('#connectBtn'); await pg.run(2000);
    return pg;
  };
  let p = await avaa();

  // vastausten tulkinta, viive pisteissä, !valitus
  await p.genre('Pop'); check('asetuskortin teksti', /^10.biisiä · 5.s · viive.8.s$/.test(await p.textContent('#setSum')), await p.textContent('#setSum'));
  await p.evaluate(() => start()); check('vaihtoehdot tulevat', await p.kunnes('S.shown') >= 0);
  for (const t of ['bändi on tuttu', 'a-ha!', '3 doors down', "c'mon"]) await p.chat('Puhuja', t);
  await p.chat('ilaris', 'bändi on tuttu');
  check('kommentit eivät ole vastauksia', await p.evaluate(() => S.votes.size === 0 && S.host === null));
  const oik = await p.evaluate(() => 'abcd'[S.correct]), vaara = await p.evaluate(() => 'abcd'[(S.correct + 1) % 4]);
  await p.run(4000); await p.chat('ilaris', '!' + oik.toUpperCase()); await p.run(3000); await p.chat('Katsoja', oik + ' varma'); await p.chat('Vaarassa', vaara);
  const ht = await p.evaluate(() => S.hostT);
  await p.chat('Vaarassa', '!valitus'); await p.chat('Katsoja', '!valitus'); await p.run(1500);
  check('!valitus ei keskeytä biisiä', await p.evaluate(() => JomaDuel.state().phase === 'later' && !JomaDuel.auki() && S.phase === 'listen'));
  await p.kuva('kuuntelu'); await p.kunnes("S.phase === 'reveal'", 120000); await p.run(1000);
  check('ei keskeytä paljastusta', !await p.evaluate(() => JomaDuel.auki()));
  check('kaksintaistelu avautuu paljastuksen jälkeen', await p.kunnes('JomaDuel.auki()', 12000) >= 0);
  const f = await p.evaluate(() => S.fast.map(x => [x.name, x.t, x.p]));
  check('katsoja viive vähennettynä ensin, juontaja ilman vähennystä', f.length === 2 && f[0][0] === 'Katsoja' && f[0][1] === 0 && f[0][2] === 300 && Math.abs(f[1][1] - ht) < .01 && f[1][2] === 200 + Math.round(100 * Math.min(1, 1 - (ht - 3) / 42)), f);
  await p.run(20000); check('peli odottaa kaksintaistelun ajan', await p.evaluate(() => S.phase === 'reveal' && JomaDuel.auki()));
  await p.evaluate(() => document.querySelector('#jdOv [data-a=later]').click()); await p.run(11000); check('ja jatkuu sen jälkeen suoraan seuraavaan biisiin', await p.evaluate(() => S.phase === 'intro' && S.qi === 1), await p.evaluate(() => [S.phase, S.qi]));
  check('huikka on kerätty taukoa varten', await p.evaluate(() => S.owe.get('vaarassa')?.n === 1 && !S.owe.has('katsoja')));

  // esikuuntelu ei jää soimaan pelin päälle
  p = await avaa({ readyMs: 3000 }); await p.genre('Pop'); await p.evaluate(() => start()); await p.kunnes("S.phase === 'listen'");
  check('esikuuntelu ei soi pelin päällä', await p.evaluate(() => __yt.players.filter(q => q.st === 1).length === 1), await p.evaluate(() => __yt.players.map(q => [q.el, q.st])));

  // häiriö: kaikki videot virhe 153, vanha myrkyttynyt lista mukana
  p = await avaa({ errAll: 153 }); await p.genre('Synthwave'); await p.run(60000);
  check('esikuuntelu luovuttaa kolmen jälkeen', await p.evaluate(() => __yt.log.length <= 8 && BAD.size === 0), await p.evaluate(() => [__yt.log.length, BAD.size]));
  await p.evaluate(() => start()); check('häiriö tunnistetaan', await p.kunnes("S.phase === 'hairio'", 60000) >= 0); await p.kuva('hairio');
  await p.run(60000); check('genre ei kulu häiriössä', await p.evaluate(() => S.qi === 0 && BAD.size === 0 && S.queue.length > 90), await p.evaluate(() => [S.phase, S.queue.length]));
  await p.evaluate(() => { __yt.errAll = 0; }); check('peli jatkuu, kun YouTube toimii', await p.kunnes("S.phase === 'listen' && S.listened > 2", 60000) >= 0);
  p = await avaa({ errAll: 150 }); await p.genre('Synthwave'); await p.evaluate(() => start()); await p.kunnes("S.phase === 'hairio'", 60000);
  await p.click('#hairioLopeta'); await p.run(20000); check('häiriöstä pääsee pois', await p.evaluate(() => S.phase === 'setup' && !A.fn && BAD.size === 0));
  await p.genre('Pop'); await p.evaluate(() => start()); check('luovuttaa lopulta itse', await p.kunnes("S.phase === 'setup'", 400000) >= 0);

  // jo merkityt biisit
  const kaikki = await p.evaluate(() => JSON.stringify(SONGS.map(s => s.id)));
  for (const k of ['biisivisa_rikki', 'biisivisa_rikki2']) for (const g of ['Synthwave', 'Sekoitus', 'Elokuvat ja Sarjat']) { p = await avaa({}, { [k]: kaikki }); await p.genre(g); await p.evaluate(() => start());
    check(`${k} täynnä: ${g} toimii`, await p.kunnes("S.phase === 'listen'", 20000) >= 0 && await p.evaluate(() => S.total === 10)); await p.context().close(); }
  // yksittäinen poistettu biisi jää muistiin, hetkellinen virhe ei
  p = await avaa(); await p.genre('Pop'); await p.evaluate(() => { start(); __yt.err[S.song.id] = 101; window.__eka = S.song.id; }); await p.kunnes('S.song.id !== __eka'); 
  await p.evaluate(() => { __yt.err[S.song.id] = 5; window.__toka = S.song.id; }); await p.kunnes('S.song.id !== __toka');
  check('vain pysyvä virhe muistetaan', await p.evaluate(() => JSON.parse(localStorage.biisivisa_rikki2).join() === __eka && BAD.has(__toka)));

  // liian lyhyt biisi vaihtuu jo introssa, jumittunut pidentää introa
  p = await avaa({ dur: 60 }); await p.genre('Pop'); await p.evaluate(() => { start(); window.__eka = S.song.id; });
  await p.kunnes('S.song.id !== __eka', 20000); check('lyhyt biisi vaihtuu introssa', await p.evaluate(() => S.phase === 'intro')); await p.evaluate(() => { __yt.dur = 240; });
  p = await avaa({ stuck: true }); await p.genre('Pop'); await p.evaluate(() => { start(); window.__eka = S.song.id; }); await p.run(9000); check('intro odottaa biisiä', await p.evaluate(() => S.phase === 'intro'));
  await p.run(4000); check('enintään 5 s', await p.evaluate(() => S.phase === 'countdown')); await p.kunnes('S.song.id !== __eka', 40000); check('jumi vaihtaa biisin', await p.evaluate(() => S.phase === 'intro'));

  // nolla ääntä genreäänestyksessä, biisien määrä muistissa
  p = await avaa();
  await p.genre('Chat äänestää'); await p.evaluate(() => start()); await p.kunnes("S.phase === 'gdone'"); await p.run(300);
  const tulos = () => p.evaluate(() => document.querySelector('.jav-ots').textContent.replace(/\s+/g, ' '));
  check('nolla ääntä: arpa', /Ei ääniä, arpa valitsi/.test(await tulos()), await tulos());
  await p.run(4500); check('peli alkaa valitulla genrellä, !juoma-ohje alkuruudussa', await p.evaluate(() => S.phase === 'intro' && S.playGenre === GENRES.concat(MIX).find(g => g === S.playGenre) && !!document.querySelector('#ov.intro .tip')));

  // genreäänestys: vaihtoehdot, viimeisin ääni, juontaja mukana, vinkit pois päältä, kaksintaistelu odottaa, välilyönti, lopetus kesken
  check('kaksi eri tyylistä genreä + Sekoitus, ei edellistä', await p.evaluate(() => { const v = S.playGenre; let ok = true; for (const g of [...GENRES, MIX]) { S.playGenre = g; for (let i = 0; i < 40; i++) { const [a, b, c] = voteGenres();
    ok &&= !!a && !!b && a !== b && c === MIX && a !== g && b !== g && a !== MIX && b !== MIX && !TYYLIT.some(t => t.includes(a) && t.includes(b)); } } S.playGenre = v; return ok && TYYLIT.flat().every(g => GENRES.includes(g)); }));
  p = await avaa({}, { joma_viive: '8' }); await p.genre('Chat äänestää'); await p.evaluate(() => start()); await p.run(1000); check('ei juomavinkkiä äänestyksen päällä', await p.evaluate(() => !document.querySelector('#picks .tip')));
  await p.chat('Eka', '1'); await p.chat('Toka', '!2'); await p.chat('Eka', 'kolme'); await p.chat('Toka', '3 biisiä vielä'); await p.chat('Eka', 'sekoitus'); await p.chat('ilaris', '2');
  check('viimeisin ääni voimassa, juontaja äänestää kuten muut', await p.evaluate(() => S.gvotes === S.aani.aanet && S.gvotes.get('eka') === 2 && S.gvotes.get('toka') === 1 && S.gvotes.get('ilaris') === 1 && S.gvotes.size === 3 && S.host === null));
  await p.chat('Eka', '!valitus'); await p.chat('Toka', '!valitus'); await p.run(1000);
  await p.kunnes("S.aani.tila === 'viive'", 20000); await p.chat('Myoha', '2'); check('viiveellä katsova ehtii äänestää', await p.evaluate(() => S.phase === 'gvote' && S.gvotes.get('myoha') === 1));
  await p.kunnes("S.phase === 'gdone'", 20000); await p.run(500); check('chat valitsi', /Chat valitsi/.test(await tulos()) && await p.evaluate(() => S.aani.t.voittaja === 1 && !JomaDuel.auki() && !document.querySelector('#picks .tip')), await tulos());
  await p.keyboard.press('Space'); check('välilyönti ohittaa tuloksen', await p.evaluate(() => S.phase === 'intro'));
  p = await avaa({}, { joma_viive: '8' }); await p.genre('Chat äänestää'); await p.evaluate(() => start()); await p.run(1000); await p.chat('Eka', '1');
  await p.keyboard.press('Space'); check('välilyönti sulkee kellon', await p.evaluate(() => S.phase === 'gvote' && S.aani.tila === 'viive')); await p.run(500); await p.keyboard.press('Enter');
  check('toinen painallus näyttää tuloksen', await p.evaluate(() => S.phase === 'gdone' && S.aani.tila === 'tulos'));
  await p.evaluate(() => newGame()); await p.run(6000); check('lopetus tulosruudussa', await p.evaluate(() => S.phase === 'setup' && !A.fn && document.getElementById('ov').className === 'hidden'));
  await p.genre('Chat äänestää'); await p.evaluate(() => start()); await p.run(1000); await p.chat('Eka', '1');
  await p.evaluate(() => { const q = document.getElementById('quitBtn'); q.click(); q.click(); }); await p.run(40000);
  check('lopetus kesken äänestyksen', await p.evaluate(() => S.phase === 'setup' && S.aani.tila === 'peruttu' && !A.fn && document.getElementById('ov').className === 'hidden'));
  await p.evaluate(() => { document.getElementById('count').value = '5'; document.getElementById('count').dispatchEvent(new Event('change')); });
  await p.reload(); await p.run(500); check('biisien määrä muistetaan', await p.evaluate(() => document.getElementById('count').value === '5'));

  // pitkät vaihtoehdot: nimet eivät mene juontajan palkin alle
  p = await avaa(); await p.genre('Trance'); await p.evaluate(() => start()); await p.kunnes("S.phase === 'countdown'");
  await p.evaluate(() => { S.opts = ['Alan Fitzpatrick', 'VAENT', 'Skone', 'Amelie Lens'].map(a => a + ' – Fin de ce qui est relatif à la nature, au temps, à la conscience et aux perspectives'); });
  await p.kunnes('S.shown'); for (let i = 0; i < 24; i++) await p.chat('Katsoja_' + i, 'a'); await p.run(4000);
  for (const [w, h] of [[1280, 720], [1920, 1080], [2300, 1100]]) { await p.setViewportSize({ width: w, height: h }); await p.run(300);
    const m = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return { opt: r('#opts .opt:last-child').bottom, mid: r('#side .pmid').bottom, laskuri: r('#vcount').bottom, host: r('#hinfo').top, tip: document.querySelector('#picks') ? r('#picks').top : null, logo: r('#cover .logo').bottom }; });
    check(`pitkät vaihtoehdot ${w}x${h}`, m.opt <= m.mid && Math.min(m.mid, 1e4) <= m.host + 2 && (m.tip == null || m.tip >= m.logo), m); await p.kuva('pitka-' + h); }
  check('ei JS-virheitä', !errs.length, errs.join(' | '));
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})();
