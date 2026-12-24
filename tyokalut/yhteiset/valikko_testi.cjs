// Alkuvalikon, liigan ja yläpalkin regressiotesti. Aja repojuuresta: node tyokalut/yhteiset/valikko_testi.cjs [kuvakansio]
// Vain pelin äänestys: AANI=1 node tyokalut/yhteiset/valikko_testi.cjs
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

  if (!process.env.AANI) {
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
    check('äänivalo ei himmene muiden korttien mukana', await pg.evaluate(() => [...document.querySelectorAll('.votes')].every(v => !v.closest('.tilt'))));
    check('äänestäjien nimet mahtuvat korttiin, enintään 3, eivät päällekkäin eivätkä luvun päällä', await pg.evaluate(() => { document.getAnimations().forEach(a => a.effect?.target?.matches?.('.votes li') && (a.currentTime = 1000)); // sisääntulo ohi
      return document.querySelectorAll('.votes li').length > 5 && Areena.cards.every(c => { const r = c.querySelector('.votes').getBoundingClientRect(), L = [...c.querySelectorAll('.votes li')].map(l => l.getBoundingClientRect()), b = c.querySelector('.votes>b').getBoundingClientRect(), h = c.querySelector('h2').getBoundingClientRect(); return L.length <= 3 && L.every((l, i) => l.left >= r.left && l.right <= r.right && l.top >= (i ? L[i - 1].bottom - 1 : b.bottom - 2) && l.bottom <= h.top + 4); }); }));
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

  /* ---------- chat päättää pelin (js/valikko/4-aanestys.js), kello nopeutettuna ---------- */
  }
  const aani = async (nimi, ls, f, sp = 5) => { const pg = await sivu('index.html', { ...kan('ilaris'), joma_viive: '8', ...ls }, undefined, `window.JOMA_AANI_NOPEUS=${sp}`);
    const T = { pg, sano: (...m) => pg.evaluate(m => m.forEach(([u, t]) => __sano(u, t)), m), vaihe: () => pg.evaluate(() => Votes.vaihe), odota: (v, ms = 9000) => pg.waitForFunction(v => Votes.vaihe === v, v, { timeout: ms }).then(() => true, () => false), v: async () => { await sleep(450); await pg.keyboard.press('v'); },
      n: () => pg.evaluate(() => Votes.aanet.laske().join('')), pick: () => pg.evaluate(() => document.querySelector('.pick').textContent.replace(/\s+/g, ' ').trim()), peli: (ms = 9000) => pg.waitForURL(u => !/index\.html/.test(u.href), { timeout: ms, waitUntil: 'commit' }).then(() => path.basename(new URL(pg.url()).pathname), () => '') };
    try { await f(T); } catch (e) { check(nimi, false, e.message.slice(0, 200)); } check(nimi + ': ei JS-virheitä', !pg.errs.length, pg.errs.join()); await pg.context().close(); };
  const testit = [
    ['tulkinta', {}, async T => { await T.sano(['a', '!1'], ['b', 'megaruksi'], ['c', 'Humalazoom'], ['d', 'wiki-visa!'], ['e', '5'], ['f', '!peli 6'], ['x', '3 min'], ['y', 'kaikki juo'], ['z', '8'], ['w', '!sija']);
      check('numero, !1, nimi ja lempinimi ovat ääniä, puhe ei', await T.n() === '1110111', await T.n()); await T.sano(['a', '4']); check('ääntä voi vaihtaa', await T.n() === '0111111', await T.n());
      await T.pg.evaluate(() => Votes.start()); await T.sano(['e', '4']); check('laskurin alussa aiemmat äänet säilyvät ja vaihtuvat', await T.vaihe() === 'kello' && await T.n() === '0112011', await T.n()); }],
    ['voittaja', {}, async T => { await T.sano(['a', '5'], ['b', '5'], ['c', '2']); await sleep(400);
      check('johtaja kultaisena, luvut ilman nollia, nappi kertoo', await T.pg.evaluate(() => document.querySelectorAll('.card.lead').length === 1 && Areena.cards[4].classList.contains('lead') && [...document.querySelectorAll('.votes>b')].map(b => b.querySelector('.jnum')?.getAttribute('aria-label') || '-').join('') === '-1--2--' && /Zoomikuva.*Chat päättää/.test(document.getElementById('voteGo').textContent)));
      await T.pg.keyboard.press('v'); await sleep(700);
      check('laskuri ja teksti otsikon paikalla, ei minkään päällä', await T.pg.evaluate(() => { const p = document.querySelector('.pt').getBoundingClientRect(), osuu = e => { const r = e.getBoundingClientRect(); return p.left < r.right && p.right > r.left && p.top < r.bottom && p.bottom > r.top; }; return !!document.querySelector('.pt .luku .jnum') && ![...document.querySelectorAll('.card .tilt,.hud,.logo')].some(osuu); }));
      check('laskurin jälkeen viimeiset äänet', await T.odota('viive') && /Viimeiset äänet/.test(await T.pick()), await T.pick()); await sleep(400);
      check('viiveessä luvut, valo ja johtaja piilossa', await T.pg.evaluate(() => [...document.querySelectorAll('.votes>:is(i,b,em)')].every(e => +getComputedStyle(e).opacity < .05))); await T.sano(['d', '5']); check('viiveessä vielä otetaan ääni', await T.n() === '0100300', await T.n());
      check('voittaja', await T.odota('voitto') && await T.pick() === 'Chat valitsi: Zoomikuva' && await T.pg.evaluate(() => Areena.cards[4].matches('.voitti.sel')), await T.pick());
      await T.pg.hover('.card[data-k="4"]', { force: true, timeout: 300 }).catch(() => {}); await T.pg.evaluate(() => Areena.cards[3].dispatchEvent(new MouseEvent('mouseenter'))); await sleep(120); check('hiiri ei vaihda voittajakorttia', await T.pg.evaluate(() => Areena.sel() === 4)); check('peli avautuu itsestään', await T.peli() === 'zoomikuva.html', T.pg.url()); }, 3],
    ['V-painallukset', {}, async T => { await T.sano(['a', '2']); await sleep(200); await T.pg.keyboard.press('v'); await T.pg.keyboard.press('v'); check('tuplapainallus ei sulje laskuria', await T.vaihe() === 'kello'); await T.v(); check('V sulkee laskurin', await T.vaihe() === 'viive', await T.vaihe());
      await sleep(450); await T.pg.keyboard.down('v'); check('V näyttää tuloksen', await T.vaihe() === 'voitto', await T.vaihe()); await sleep(450); await T.pg.keyboard.down('v'); await T.pg.keyboard.up('v'); check('pohjassa pidetty V ei avaa', await T.vaihe() === 'voitto' && !await T.pg.evaluate(() => document.body.classList.contains('leaving'))); await T.pg.keyboard.press('Enter'); check('Enter avaa voittajan heti', await T.peli(1500) === 'wikivisa.html', T.pg.url()); }, 1],
    ['tasan', { joma_viimeisin_peli: 'biisivisa.html', joma_viive: '0' }, async T => { await T.sano(['a', '1'], ['b', '3'], ['c', '6']); await T.v(); await T.v(); check('viive 0: suoraan arvontaan', await T.vaihe() === 'arvonta', await T.vaihe());
      check('juuri pelattu peli ei ole arvonnassa', await T.pg.evaluate(() => Votes.aanet.t.tasan.join() === '2,5' && Areena.cards[0].classList.contains('ulkona') && document.querySelectorAll('.card.arpa').length === 1)); check('arvonnan tulos', await T.odota('voitto') && /^Tasan, arpa ratkaisi: (Ristinolla|Hinta oikein)$/.test(await T.pick()), await T.pick());
      check('valo pysähtyi voittajaan', await T.pg.evaluate(() => Areena.cards[Votes.aanet.t.voittaja].matches('.voitti') && document.querySelectorAll('.voitti').length === 1)); }, 1],
    ['tasan kaksi', { joma_viimeisin_peli: 'megaruksi.html', joma_viive: '0' }, async T => { await T.sano(['a', '3'], ['b', '7']); await T.v(); await T.v(); check('jäljelle jäi yksi: ei näennäistä arvontaa', await T.vaihe() === 'voitto' && await T.pick() === 'Tasan, vaihteeksi: Nirmopelit', await T.pick()); }, 1],
    ['viimeksi pelattu voittaa', { joma_viimeisin_peli: 'hinta.html', joma_viive: '0' }, async T => { await T.sano(['a', '6']); await T.v(); await T.v(); check('sama peli saa voittaa äänillä', await T.pick() === 'Chat valitsi: Hinta oikein', await T.pick()); }, 1],
    ['ei ääniä', { joma_viive: '0' }, async T => { check('nappi näkyy ilman ääniä', await T.pg.evaluate(() => !document.getElementById('voteGo').hidden && document.getElementById('voteGo').textContent === 'Chat päättääV')); await T.v(); check('laskuri käynnistyy nollalla äänellä', await T.vaihe() === 'kello');
      check('Ei ääniä', await T.odota('tyhja') && await T.pick() === 'Ei ääniä', await T.pick()); check('takaisin avoimeen, mitään ei käynnistetty', await T.odota('avoin') && /äänestä peli 1–7/.test(await T.pick()) && /index/.test(T.pg.url())); await T.sano(['a', '2']); check('ääni kelpaa taas', await T.n() === '0100000'); }],
    ['Esc', {}, async T => { await T.sano(['a', '2']); for (const [v, m] of [['kello', 1], ['viive', 2], ['voitto', 3]]) { for (let i = 0; i < m; i++) await T.v(); const oli = await T.vaihe(); await T.pg.keyboard.press('Escape'); check('Esc keskeyttää: ' + v, oli === v && await T.vaihe() === 'avoin' && await T.n() === '0100000' && !await T.pg.evaluate(() => document.querySelector('.voitti,.paattaa,.ratkesi,.peite')), oli + ' ' + await T.vaihe()); }
      await T.v(); await T.pg.keyboard.press('s'); await T.pg.keyboard.press('Escape'); check('Esc sulkee ensin Studion', await T.vaihe() === 'kello' && await T.pg.evaluate(() => document.getElementById('studio').hidden)); await T.pg.keyboard.press('4'); check('juontajan numero käynnistää oman valinnan', await T.peli(1500) === 'labyrintti.html', T.pg.url()); }, 1],
    ['keskeytykset', {}, async T => { await T.sano(['a', '2']); await T.v(); await T.pg.evaluate(() => __poikki()); await sleep(100); check('lyhyt katko ei peru laskuria', await T.vaihe() === 'kello'); await sleep(5200); check('pitkä katko keskeyttää laskurin, äänet jäävät', await T.vaihe() === 'avoin' && await T.n() === '0100000' && await T.pg.evaluate(() => document.getElementById('voteGo').hidden)); await T.v(); check('ilman yhteyttä laskuri ei käynnisty', await T.vaihe() === 'avoin'); }, 1],
    ['kanava ja Studio', {}, async T => { await T.sano(['a', '2']); await T.v(); await T.pg.evaluate(() => Chat.connect('omaquu')); await sleep(200); check('kanavan vaihto keskeyttää ja tyhjentää', await T.vaihe() === 'avoin' && await T.n() === '0000000');
      await T.sano(['b', '2']); await T.v(); check('uusi kanava äänestää', await T.vaihe() === 'kello'); await T.pg.evaluate(() => { const c = document.getElementById('stVote'); c.checked = false; c.onchange(); }); await T.sano(['b', '3']); check('äänestys pois Studiosta', await T.vaihe() === 'avoin' && await T.n() === '0000000' && await T.pick() === 'Valitse pelimuoto' && await T.pg.evaluate(() => document.getElementById('voteGo').hidden)); }, 1],
    ['paluu', {}, async T => { await T.sano(['a', '2']); await T.v(); await T.v(); await T.v(); check('ennen paluuta voittaja', await T.vaihe() === 'voitto'); await T.pg.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); check('paluu pelistä nollaa', await T.vaihe() === 'avoin' && await T.n() === '0000000' && !await T.pg.evaluate(() => document.querySelector('.voitti,.launch,.leaving,.paattaa'))); }, 1],
    ['vanheneminen', {}, async T => { await T.sano(['a', '2'], ['b', '3']); await T.pg.evaluate(() => { const D = Date.now; Date.now = () => D() + 14 * 60e3; }); await T.sano(['b', 'moi']); await T.pg.evaluate(() => { const D = Date.now; Date.now = () => D() + 2 * 60e3; }); await T.v(); check('ääni vanhenee 15 min hiljaisuudessa, viesti pitää sen voimassa', await T.n() === '0010000', await T.n()); }, 1]
  ];
  for (let i = 0; i < testit.length; i += 3) await Promise.all(testit.slice(i, i + 3).map(t => aani(...t)));

  if (!process.env.AANI) {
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
  }
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})();
