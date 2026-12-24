// Biisivisan rytmi: piilossa oleva välilehti (ajastimet kerran sekunnissa) ei hidasta peliä, lopetus joka vaiheessa jättää puhtaan alun,
// vastanneiden lista on oikein ja syke ei muuta juurielementtiä.   node tyokalut/biisivisa/rytmi_testi.cjs   (oma palvelin, YouTube ja chat korvattu)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '..');
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const YT = fs.readFileSync(path.join(__dirname, 'yt-tynka.js'), 'utf8');
let ok = 0, fail = 0;
const check = (n, c, x = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, typeof x === 'string' ? x : JSON.stringify(x)); };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYYPIT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(), errs = [];
  const avaa = async () => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message));
    await pg.route(u => !u.href.startsWith(base), r => r.request().url().includes('iframe_api') ? r.fulfill({ contentType: 'text/javascript', body: YT }) : r.abort());
    await pg.routeWebSocket(/.*/, ws => { ws.onMessage(m => { if (String(m).startsWith('JOIN')) ws.send(':x 366 a b :End\r\n'); }); });
    await pg.clock.install(); await pg.goto(base + 'biisivisa.html'); await pg.clock.pauseAt(Date.now() + 5000);
    await pg.evaluate(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 500); });
    pg.kunnes = async (e, ms = 90000) => { for (let k = 0; k < ms; k += 250) { if (await pg.evaluate('!!(' + e + ')')) return k / 1000; await pg.clock.runFor(250); } return -1; };
    await pg.fill('#channel', 'ilaris'); await pg.click('#connectBtn'); await pg.clock.runFor(2000);
    return pg;
  };
  // piilossa: fastForward(1000) ajaa jokaisen ajastimen kerran sekunnissa, kuten selain piilossa olevassa välilehdessä
  let p = await avaa(); await p.evaluate(() => { S.genre = 'Pop'; drawGenres(); start(); });
  const hyppy = async (e, ms = 90000) => { for (let k = 0; k < ms; k += 1000) { if (await p.evaluate('!!(' + e + ')')) return k / 1000; await p.clock.fastForward(1000); } return -1; };
  const t1 = await hyppy("S.phase === 'countdown'"); check('intro kestää piilossakin noin 6 s', t1 >= 5 && t1 <= 9, t1 + ' s');
  await hyppy("S.phase === 'listen'"); await p.evaluate(() => { S.listened = 61; }); await hyppy("S.phase === 'fade'"); const t2 = await hyppy("S.phase === 'vote'");
  check('häivytys kestää piilossakin noin 5 s', t2 >= 4 && t2 <= 7, t2 + ' s'); check('ääni jää taustalle', await p.evaluate(() => __yt.players.at(-1).v > 0 && __yt.players.at(-1).v < 20), await p.evaluate(() => __yt.players.map(q => q.v)));
  await p.context().close();

  // lopetus joka vaiheessa + uusi peli heti perään
  p = await avaa(); await p.evaluate(() => { document.querySelector('#delay').value = '3'; });
  for (const v of ['intro', 'countdown', 'listen', 'fade', 'vote', 'grace', 'counting', 'reveal', 'drinkers', 'drinkwarn', 'drinking', 'drinkdone']) {
    await p.evaluate(() => { S.genre = 'Pop'; drawGenres(); start(); }); 
    for (let i = 0; i < 1200 && !await p.evaluate(v => S.phase === v, v); i++) { await p.clock.runFor(500);
      await p.evaluate(() => { if (S.phase === 'listen' && S.shown && !S.votes.size) { for (let i = 0; i < 6; i++) onChat('k' + i, 'K' + i, 'abcd'[(S.correct + i) % 4], ''); S.listened = Math.max(S.listened, 58); } if (A.fn && A.left > 1 && S.phase !== 'setup') A.left = 1; }); }
    const oli = await p.evaluate(() => S.phase); await p.evaluate(() => { document.querySelector('#quitBtn').click(); document.querySelector('#quitBtn').click(); }); await p.clock.runFor(1500);
    const t = await p.evaluate(() => ({ ph: S.phase, fn: !!A.fn, ajastimia: S.timers.length, bar: document.querySelector('#bar').className, ov: document.querySelector('#ov').className, soi: __yt.players.filter(q => q.el === 'yt' && q.st === 1).length }));
    check('lopetus vaiheessa ' + v, oli === v && t.ph === 'setup' && !t.fn && !t.ajastimia && !/on|preview/.test(t.bar) && t.ov === 'hidden' && !t.soi, t);
  }
  await p.evaluate(() => { S.genre = 'Rock'; drawGenres(); start(); }); check('uusi peli käynnistyy', await p.kunnes("S.phase === 'listen' && S.listened > 2") >= 0);
  check('vain yksi soitin soi', await p.evaluate(() => __yt.players.filter(q => q.st === 1).length === 1));

  // vastanneiden lista: uusin ensin, juontaja kärjessä, ei puolikkaita rivejä, vanhoja ei piirretä uudelleen
  await p.kunnes('S.shown'); await p.evaluate(() => { for (let i = 0; i < 4; i++) onChat('v' + i, 'Vastaaja' + i, 'a', ''); hostLock(0); });
  const lista = async () => { await p.clock.runFor(150); /* lista piirretään enintään 16 kertaa sekunnissa */ return p.evaluate(() => [...document.querySelector('#voters').children].map(e => e.textContent)); };
  check('uusin ensin, juontaja kärjessä', (await lista()).join() === 'ilaris (juontaja),Vastaaja3,Vastaaja2,Vastaaja1,Vastaaja0', await lista());
  await p.evaluate(() => { window.__e = document.querySelector('#voters').lastElementChild; onChat('v4', 'Vastaaja4', 'b', ''); });
  check('uusi nimi lisätään, muut pysyvät', (await lista())[1] === 'Vastaaja4' && await p.evaluate(() => __e.isConnected));
  await p.evaluate(() => { for (let i = 5; i < 60; i++) onChat('v' + i, 'Vastaaja_pitkä_' + i, 'b', ''); });
  await p.clock.runFor(150); check('täysi lista: vain kokonaiset rivit', await p.evaluate(() => { const v = document.querySelector('#voters'); return v.scrollHeight <= v.clientHeight + 1 && v.children[1].textContent === 'Vastaaja_pitkä_59' && v.children.length >= 4 && document.querySelector('#vcount').textContent === '61 vastannut'; }), await lista());
  check('syke ei koske juurielementtiä', await p.evaluate(() => { const r = document.documentElement.style; return !r.getPropertyValue('--beat') && !r.getPropertyValue('--pulse') && document.querySelector('#discIn').style.getPropertyValue('--beat') !== ''; }));
  check('ei JS-virheitä', !errs.length, errs.join(' | '));
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
