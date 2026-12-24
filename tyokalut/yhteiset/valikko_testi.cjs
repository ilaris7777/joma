// Alkuvalikon, liigan ja yläpalkin regressiotesti. Aja repojuuresta: node tyokalut/yhteiset/valikko_testi.cjs [kuvakansio]
// Oma palvelin, ulkoiset osoitteet estetty, Twitch-yhteys tekaistu (WebSocket korvattu).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVAT = process.argv[2] || '';
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
let ok = 0, fail = 0;
const check = (n, c, extra = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, c ? '' : extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WS = () => { // tekaistu Twitch: window.__ws = avatut yhteydet, __sano(käyttäjä, teksti), __poikki()
  window.__ws = [];
  window.WebSocket = class extends EventTarget { constructor(u) { super(); this.url = u; this.readyState = 0; __ws.push(this); setTimeout(() => { this.readyState = 1; this.onopen?.({}); }, 10); }
    send(t) { const m = /^JOIN #(\S+)/.exec(t); if (m) { this.kan = m[1]; this.tule(`:x 366 a #${m[1]} :End`); } }
    tule(l) { const e = new MessageEvent('message', { data: l }); this.dispatchEvent(e); this.onmessage?.(e); }
    close() { if (this.readyState === 3) return; this.readyState = 3; const e = new Event('close'); this.dispatchEvent(e); this.onclose?.(e); } };
  const auki = () => __ws.filter(w => w.kan && w.readyState === 1).pop();
  window.__sano = (u, t) => auki().tule(`@display-name=${u} :${u.toLowerCase()}!a@b PRIVMSG #${auki().kan} :${t}`);
  window.__poikki = () => { const w = auki(); window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 0; } send() {} close() {} }; w.close(); };
};
const ILTA = d => new Date(Date.now() - 6 * 3600e3 - d * 864e5).toISOString().slice(0, 10);
const ed = (() => { const d = new Date(Date.now() - 6 * 3600e3); d.setDate(0); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
const p = (lp, c, i) => ({ lp, a: c, c, g: { hinta: lp }, n: { [i]: lp } });
const nyt = ILTA(0).slice(0, 7);
const DB = { vanha: { all: {}, nights: {}, kausi: { [nyt]: { Vanhus: p(5, 1, nyt + '-00') } } },
  ilaris: { all: { ilaris: { d: 3, p: 10, f: 4 }, 'ilaris (juontaja)': { d: 4, p: 5, f: 2.5 }, Matti: { d: 5 } }, nights: { [ILTA(0)]: { Matti: { d: 2 } } },
    kausi: { [ed]: { Aatu: p(50, 5, ed + '-10'), Zorro: p(50, 5, ed + '-10'), Kalle: p(20, 2, ed + '-10') },
      [nyt]: { Aatu: p(60, 6, ILTA(0)), Zorro: p(60, 6, ILTA(0)), PitkaNimimerkkiJokaOn25Mrk: p(44, 4, ILTA(0)), Matti: p(10, 1, ILTA(0)) } } } };
const TILIT = { ilaris: { kick: '' } };

(async () => {
  const srv = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYYPIT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
  const sivu = async (url, ls = {}, vp = { width: 1280, height: 720 }, init) => {
    const ctx = await b.newContext({ viewport: vp }); await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    await ctx.addInitScript(WS); if (init) await ctx.addInitScript(init);
    await ctx.addInitScript(o => { try { if (sessionStorage.t) return; sessionStorage.t = 1; for (const [k, v] of Object.entries(o)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} }, { joma_valikko_intro: '0', juomapelit_v1: DB, joma_tilit: TILIT, ...ls });
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message)); await pg.goto(base + url); await sleep(500); return pg;
  };
  const kuva = (pg, n) => KUVAT && pg.screenshot({ path: path.join(KUVAT, n + '.png') });
  const kan = c => ({ joma_kanava: { c, t: Date.now() } });

  { const pg = await sivu('index.html', { joma_viimeisin_peli: 'megaruksi.html', joma_aika_biisivisa2: '30' });
    check('ilman kanavaa ei voi nollata iltaa', await pg.evaluate(() => document.getElementById('stReset').disabled));
    check('Megaruksin jälkeen valittuna Ristinolla', await pg.evaluate(() => Areena.cards[Areena.sel()].dataset.g === 'ristinolla'));
    check('Biisivisan vastausaika kuten pelissä (30 → 20)', await pg.evaluate(() => { Areena.select(0); return /Vastausaika 20 s/.test(document.getElementById('pnCfg').textContent); }));
    await pg.focus('#stVote'); await pg.keyboard.press('s'); check('S sulkee Studion valintaruudusta', await pg.evaluate(() => document.getElementById('studio').hidden));
    check('ei JS-virheitä (tyhjä valikko)', !pg.errs.length, pg.errs.join()); await pg.context().close(); }

  for (const [w, h] of KUVAT ? [[1280, 720], [1920, 1080], [2300, 1100]] : [[1280, 720]]) {
    const pg = await sivu('index.html', kan('ilaris'), { width: w, height: h });
    const live = () => pg.evaluate(() => document.getElementById('lvState').textContent + '|' + document.getElementById('live').className);
    check('yhdistetty: Live', /^Live\|.*\bon\b/.test(await live()), await live());
    await pg.evaluate(() => { for (let i = 0; i < 12; i++) __sano('Kats' + i, String([5, 5, 5, 2, 7, 5, 1, 6, 2, 5, 3, 4][i])); __sano('PitkaNimimerkkiJokaOn25Mr', '5'); });
    await sleep(500); await pg.evaluate(() => Areena.select(6)); await sleep(700); // valittu kortti on eri kuin johtava
    check('äänipalkki ei himmene muiden korttien mukana', await pg.evaluate(() => [...document.querySelectorAll('.votes')].every(v => !v.closest('.tilt'))));
    check('äänestäjän nimi mahtuu korttiin eikä peitä äänipalkkia', await pg.evaluate(() => [...document.querySelectorAll('.vpop')].every(v => { const a = v.getBoundingClientRect(), c = v.parentNode.getBoundingClientRect(), l = v.parentNode.querySelector('.votes').getBoundingClientRect(); return a.left >= c.left && a.right <= c.right && a.top >= l.bottom - 2; })));
    await kuva(pg, 'aanet-' + w); await sleep(1500); await kuva(pg, 'valikko-' + w);
    const kpl = await pg.evaluate(() => { Chat.connect('ilaris'); const a = __ws.length; JomaChat.setAccount('ilaris', 'twitch', 'ilaris2'); return a; });
    check('Studio kertoo muuttuneista tileistä', /paina/i.test(await pg.evaluate(() => document.getElementById('stStatus').textContent)));
    await pg.evaluate(() => Chat.connect('ilaris')); await sleep(200);
    check('vaihdettu tili otetaan käyttöön', await pg.evaluate(n => __ws.length === n + 1 && __ws.at(-1).kan === 'ilaris2', kpl));
    await pg.evaluate(() => __poikki()); await sleep(100); check('yhteys poikki: LIVE sammuu', /^Yhdistetään\|.*wait/.test(await live()) && !/\bon\b/.test(await live()), await live());
    const hof = await pg.evaluate(() => { const o = []; for (let i = 0; i < 1; i++) o.push(JomaKausi.hallitsevat('ilaris').join()); return o[0]; }); check('jaettu mestaruus: kaksi nimeä', hof === 'Aatu,Zorro', hof);
    check('ei JS-virheitä (valikko ' + w + ')', !pg.errs.length, pg.errs.join()); await pg.context().close(); }

  { // liiga: uusin kanava, jaettu sija, mitalit, ilmoitus ei peitä taulukkoa
    const pg = await sivu('liiga.html', {}, { width: 1920, height: 1080 });
    check('liiga avaa viimeksi pelatun kanavan', /#ilaris/.test(await pg.textContent('#sub')), await pg.textContent('#sub'));
    check('jaettu ykkönen: kaksi kruunua ja kaksi kultaa', await pg.evaluate(() => document.querySelectorAll('.crown').length === 2 && document.querySelectorAll('tr.m1').length === 2 && document.querySelectorAll('#champList li.m1').length === 2 && document.querySelectorAll('#champList li.m3').length === 1));
    await pg.evaluate(() => JomaKausi.chat('ilaris', 'aatu', 'Aatu', '!liiga')); await sleep(500); await kuva(pg, 'liiga-1920'); await pg.context().close(); }

  const pelit = ['biisivisa', 'wikivisa', 'ristinolla', 'megaruksi', 'labyrintti', 'zoomikuva', 'hinta', 'nirmopelit', 'liiga'];
  for (const g of pelit) { // ilmoitus yläpalkissa tai heti sen alla, ei !valitus-sirun päällä
    const pg = await sivu(g + '.html?testi', kan('ilaris'));
    for (const [w, siru] of [[1280, 0], [1920, 0], [1920, 1], [1280, 1]]) {
      await pg.setViewportSize({ width: w, height: w === 1280 ? 720 : 1080 });
      const r = await pg.evaluate(async s => {
        let c = document.getElementById('jdChip'); if (s && window.JomaDuel && !document.querySelector('#jdChip.on')) for (let i = 0; i < 6; i++) JomaDuel.chat('ilaris', 'k' + i, 'K' + i, i ? 'moi' : '!valitus');
        const nimi = '!liiga'; JomaKausi.chat('ilaris', 'u' + innerWidth + s, 'U', nimi); await new Promise(r => setTimeout(r, 600));
        c = document.querySelector('#jdChip.on'); const k = document.querySelector('#jomaKausi'), a = k.getBoundingClientRect(), b = document.getElementById('jbar').getBoundingClientRect(), q = c?.getBoundingClientRect();
        return { on: k.classList.contains('on'), siru: !!c, x: [a.left, a.right, a.top, a.bottom].map(Math.round), palkki: b.bottom, palkissa: a.bottom <= b.bottom + 1, paalla: !!q && a.left < q.right && a.right > q.left && a.top < q.bottom && a.bottom > q.top };
      }, siru);
      check(`${g} ${w}${siru ? ' + !valitus' : ''}: liigailmoitus ${r.palkissa ? 'palkissa' : 'palkin alla'}`, r.on && !r.paalla && r.x[0] >= 0 && r.x[1] <= w && r.x[3] <= r.palkki + 60 && (!siru || r.siru || g === 'liiga'), JSON.stringify(r));
      if (w === 1920 && !siru) check(g + ' 1920: ilmoitus mahtuu yläpalkkiin', r.palkissa, JSON.stringify(r));
      if (/zoomi|wiki/.test(g)) await kuva(pg, `ilmoitus-${g}-${w}-${siru}`);
      await sleep(5300);
    }
    await pg.context().close(); }

  { const pg = await sivu('biisivisa.html?testi'); await pg.click('#jbar .jvol input', { position: { x: 20, y: 3 } }); await sleep(50);
    check('äänisäädin päästää kohdistuksen irti', await pg.evaluate(() => document.activeElement === document.body)); await pg.context().close(); }
  for (const [n, f] of [['estetty', () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('estetty'); } })], ['täynnä', () => { Storage.prototype.setItem = () => { throw new Error('täynnä'); }; }]]) {
    const pg = await sivu('liiga.html', {}, undefined, f);
    check('selainmuisti ' + n + ': yläpalkki ja ääni toimivat', await pg.evaluate(() => { JomaVol.set(30); return !!document.getElementById('jbar') && document.querySelector('.jvol b').textContent === '30 %'; }), pg.errs.join()); await pg.context().close(); }
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})();
