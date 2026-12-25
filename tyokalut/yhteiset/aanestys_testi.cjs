// Yhteisen äänestyksen (js/yhteiset/aanestys.js) regressiotesti. Aja repojuuresta: node tyokalut/yhteiset/aanestys_testi.cjs
// Oma palvelin, ulkoiset osoitteet estetty, Twitch tekaistu, kello tekaistu (page.clock): aika hyppää vain käskystä.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
let ok = 0, fail = 0;
const check = (n, c, extra = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, c ? '' : typeof extra === 'string' ? extra : JSON.stringify(extra)); };
const SIVU = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/css/teema.css"><link rel="stylesheet" href="/css/aanestys.css"><style>body{margin:0;background:#05080f}#el,#el2{width:1280px;height:660px}#el2{display:none}</style><input id="kentta"><div id="el"></div><div id="el2"></div>
${['pistenumerot', 'chat', 'pisteet', 'hiiri', 'aanestys'].map(f => `<script src="/js/yhteiset/${f}.js"></script>`).join('')}`;

(async () => {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]); if (u === '/_testi') { res.writeHead(200, { 'Content-Type': TYYPIT['.html'] }); return res.end(SIVU); }
    const f = path.join(ROOT, u.replace(/^\/+/, ''));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYYPIT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
  const sivu = async (url, kello) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    await ctx.addInitScript(() => { window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 0; } send() {} close() {} }; });
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    if (kello) await pg.clock.install({ time: 1e12 });
    await pg.goto(base + url);
    if (kello) { await pg.evaluate(() => document.fonts.ready); await pg.clock.pauseAt(1e12 + 60000); await pg.evaluate(() => { // laskurit: elossa olevat ajastimet, loki kutsuista
      window.AJ = new Set(); for (const [a, c] of [['setInterval', 'clearInterval'], ['setTimeout', 'clearTimeout']]) { const A = window[a], C = window[c]; window[a] = (f, ms) => { let id; id = A(() => { if (a === 'setTimeout') AJ.delete(id); f(); }, ms); AJ.add(id); return id; }; window[c] = id => { AJ.delete(id); C(id); }; }
      window.V3 = ['Pop', 'Rock', 'Metal'].map(nimi => ({ nimi })); window.EL = document.getElementById('el');
      window.teko = (fn, o = {}) => { JomaAani.nyt?.peru(); window.A?.peru(); window.L = []; window.T = null; const opt = { otsikko: 'Testi', vaihdot: V3, kesto: 10, viive: 8, tulos: t => { T = t; L.push('TULOS'); }, onTila: s => L.push(s), ...o }; return window.A = fn === 'luo' ? JomaAani.luo(opt) : JomaAani.avaa(EL, opt); };
      window.tila = () => A.tila + '|' + L.join() + '|' + AJ.size; }); }
    return pg;
  };

  /* ---------- tulkinta oikeilla nimillä ---------- */
  await Promise.all([['biisivisa.html?testi', () => GENRES, { rnb: 'R&B', 'R and B': 'R&B', 'hiphop': 'Hip hop', 'HIP-HOP': 'Hip hop', 'hip': 'Hip hop', '80s disco': "80's disco", '80´s disco': "80's disco", '90s': "90's dance", '2000-luvun': '2000-luvun hitit', 'suomalainen iskelma': 'Suomalainen iskelmä', 'suomirock': 'Suomirock 80–90', 'Suomirock 80-90': 'Suomirock 80–90', 'elokuvat & sarjat': 'Elokuvat ja Sarjat', '!303': '303', 'ääni synthwave': 'Synthwave', 'hard': null, 'suom': null }],
    ['wikivisa.html?testi', () => WQ.TOPICS, { elaimet: 'Eläimet', KEKSINNÖT: 'Keksinnöt', 'liput': 'Liput ja vaakunat', kuninkaalliset: 'Kuninkaalliset ja presidentit', 'suomen kunnat': 'Suomen kunnat', 'ruoka': 'Ruoka ja juoma', kun: null, tie: null, 'suom': null }]].map(async ([url, f, lisat]) => {
    const pg = await sivu(url), nimi = url.split('.')[0];
    const r = await pg.evaluate(([src, lisat]) => {
      const N = (0, eval)('(' + src + ')')(), V = N.map(nimi => ({ nimi })), t = (s, v = V) => JomaAani.tulkitse(JomaChat.clean(s), v), viat = [], vieraat = new Set();
      N.forEach((n, i) => { for (const s of [n, n.toUpperCase(), n.toLowerCase(), '!' + n, 'ääni ' + n, 'äänestän: ' + n, n + '!', n.normalize('NFD'), n.replace(/ä/g, 'a').replace(/ö/g, 'o'), n.replace(/[’']/g, ''), n.replace(/ /g, '')]) if (t(s) !== i) viat.push(s + ' → ' + t(s)); });
      let kolmikot = 0; for (let i = 0; i < N.length; i++) for (let j = 0; j < N.length; j++) for (let k = 0; k < N.length; k++) if (i !== j && j !== k && i !== k && (i * 7 + j * 3 + k) % 5 === 0) { // joka viides kolmikko: oma nimi osuu, vieras ei
        kolmikot++; const v = [V[i], V[j], V[k]]; [i, j, k].forEach((x, o) => { if (t(N[x], v) !== o || t(`${o + 1} ${N[x]}`, v) !== o || t(`${(o + 1) % 3 + 1} ${N[x]}`, v) !== -1) viat.push(N[x] + ' kolmikossa ' + v.map(y => y.nimi)); });
        const m = N[(i + j + k) % N.length]; if (!v.some(y => y.nimi === m)) { const q = t(m, v); if (q >= 0) vieraat.add(m + ' → ' + v[q].nimi); } }
      for (const [s, n] of Object.entries(lisat)) if (t(s) !== (n ? N.indexOf(n) : -1)) viat.push(s + ' → ' + t(s));
      const SA = typeof AANISANAT === 'object' ? AANISANAT : typeof AIHESANAT === 'object' ? AIHESANAT : {}, W = N.map(nimi => ({ nimi, sanat: SA[nimi] })); // pelin omat lisäsanat: oma kortti, ei koskaan väärä
      N.forEach((n, i) => { if (t(n, W) !== i) viat.push(n + ' lisäsanojen kanssa → ' + t(n, W)); for (const s of SA[n] || []) if (t(s, W) !== i) viat.push(`lisäsana ${s} (${n}) → ${t(s, W)}`); });
      return { kpl: N.length, kolmikot, viat: viat.slice(0, 12), vieraat: [...vieraat] };
    }, [f.toString(), lisat]);
    check(`${nimi}: ${r.kpl} oikeaa nimeä kelpaa ääneksi kaikissa muodoissa (${r.kolmikot} kolmikkoa)`, r.kpl >= 20 && !r.viat.length, r.viat);
    check(`${nimi}: ruudulta puuttuva nimi ei osu toiseen vaihtoehtoon`, r.vieraat.every(x => ['Suomi → Suomirock 80–90', 'Pelit → Pelit ja striimit'].includes(x)), r.vieraat); // "suomi" on Suomirockin yksiselitteinen alku, kun Suomi ei ole tarjolla, samoin "pelit" ja Pelit ja striimit
    await pg.context().close();
  }));

  const pg = await sivu('_testi', true), ev = (f, x) => pg.evaluate(f, x), aja = ms => pg.clock.runFor(ms), hyppy = ms => pg.clock.fastForward(ms); // hyppy = nukkunut välilehti: ajastin laukeaa vain kerran
  {
    const r = await ev(() => {
      const V7 = ['Biisivisa', 'Wiki-visa', 'Ristinolla', 'Labyrinttipeli', 'Zoomikuva', 'Hinta oikein', 'Nirmopelit'].map(nimi => ({ nimi })), viat = [], c = (s, i, v = V3, o) => { const x = JomaAani.tulkitse(JomaChat.clean(s), v, o); if (x !== i) viat.push(`"${s}" → ${x}, piti ${i}`); };
      for (const s of ['1', '!1', '! 1', '1!', '1!!!', '1.', '1)', '(1)', '#1', '11', '11111', ' 1 ', '1️⃣', '1️⃣1️⃣', '１', '①', '@ilaris 1', '🍺 1', '1 🍺', '1 😂😂', '1 :D', '1 <3', '1 pop', '1. Pop', '1: pop', '1 - pop', 'eka', 'Ensimmäinen', 'ykkönen', '!eka', '!peli 1', '!ääni 1', '!vote pop', 'ääni: 1', 'aani 1', 'äänestän ykköstä', 'numero 1', 'pop', 'POP!', '!pop', '\u200b1\u{E0000}']) c(s, 0);
      for (const s of ['3', '3️⃣', '333', 'kolmonen', 'metal', 'meta', '3 metal', '3 meta']) c(s, 2);
      for (const s of ['', ' ', '0', '4', '9', '44', '12', '1,2', '1 2', '1 tai 2', '1 vai 2', '3 min', '3 €', '2,50 €', '3€', '3 kpl', '2 x', '1.5', '1:30', '1-0', '+1', '-1', '1?', 'pop?', 'pop vai rock?', '10', '100', '1 metal', '3 m', '3 met', 'kaikki juo', 'moi', 'lol', '!juoma 2', '!juoma pop', '!juotu', '!sija', '!liiga', '!peli', '!me', 'me', 'po', 'rockia soimaan', 'mikä tämä on', 'yksi lisää', 'neljäs', 'constructor', '__proto__', 'toString', 'undefined', 'null', '🍺', '?', '!', '...']) c(s, -1);
      c('7', 6, V7); c('8', -1, V7); c('seiska', 6, V7); c('hinta', 5, V7); c('wikivisa', 1, V7); c('wiki', 1, V7); c('ristinolla', 2, V7); c('!peli zoomikuva', 4, V7); c('5️⃣', 4, V7); c('oikein', -1, V7); c('peli', -1, V7);
      c('pop', -1, V3, { nimella: false }); c('1 pop', -1, V3, { nimella: false }); c('2', 1, V3, { nimella: false }); c('toka', 1, V3, { nimella: false });
      const K = [{ nimi: 'constructor' }, { nimi: '__proto__' }, { nimi: 'Kuka pelkää?' }]; c('constructor', 0, K); c('__proto__', 1, K); c('kuka pelkää?', 2, K); c('toString', -1, K); c('valueOf', -1, K);
      const D = [{ nimi: '2' }, { nimi: '1917' }, { nimi: '3 Idiots' }]; c('2', 1, D); c('1', 0, D); c('1917', 1, D); c('3 idiots', 2, D); // numero tarkoittaa aina kortin numeroa
      const S = [{ nimi: 'Rock', sanat: ['kitara'] }, { nimi: 'Metal', sanat: ['kitara', 'rock'] }]; c('kitara', -1, S); c('rock', 0, S); // yhteinen sana ei ole ääni, oma nimi voittaa
      c('1', -1, []); return viat; });
    check('tulkinta: hyväksytyt ja hylätyt syötteet', !r.length, r);
  }
  {
    const r = await ev(() => { teko('avaa'); const a = [A.chat('constructor', 'constructor', '1'), A.chat('__proto__', '__proto__', '2'), A.chat('u', 'U', '1'), A.chat('u', 'U', '1'), A.chat('u', 'U', '3'), A.chat('x', 'X', 'moi')]; return { a, n: A.laske(), yht: A.aanet.size }; });
    check('olion kenttien nimiset katsojat, äänen vaihto ja sama ääni uudelleen', r.n.join() === '1,1,1' && r.yht === 3 && !r.a[2].syy && r.a[3].i === 0 && /sama/.test(r.a[3].syy) && !r.a[4].syy && r.a[5].i < 0 && !!r.a[5].syy, r);
    await aja(100); const d = await ev(() => [...document.querySelectorAll('.jav-k')].map(k => [...k.querySelectorAll('.jav-nimet li')].map(l => l.textContent).join()));
    check('nimilappu siirtyy uuteen korttiin, ei jää vanhaan', d.join('|') === 'constructor|__proto__|U', d);
  }

  /* ---------- kello, viive ja nukkunut välilehti ---------- */
  { await ev(() => { teko('avaa'); A.chat('a', 'A', '2'); }); await aja(9500); const t0 = await ev(() => [A.tila, document.querySelector('.jav-aika b').textContent]);
    await aja(1000); const t1 = await ev(() => { A.chat('b', 'B', '2'); return [A.tila, document.querySelector('.jav-aika b').textContent, document.querySelector('.jav').classList.contains('peite'), document.querySelectorAll('.johtaa').length]; });
    await aja(9200); const t2 = await ev(() => A.chat('c', 'C', '2').syy); await aja(600); const t3 = await ev(() => [tila(), T?.voittaja, T?.yht, T?.tapa, A.chat('d', 'D', '1').syy, A.laske().join()]);
    check('kello 10 s, sitten viive 8 + 2 s ilman lukuja ja kärjen korostusta', t0.join() === 'auki,1' && t1.join() === 'viive,,true,0', [t0, t1]);
    check('ääni viiveen lopussa kelpaa, sen jälkeen ei', !t2 && t3[0].startsWith('tulos|viive,tulos,TULOS|') && t3[1] === 1 && t3[2] === 3 && t3[3] === 'aanet' && !!t3[4] && t3[5] === '0,3,0', [t2, t3]); }
  { await ev(() => { teko('avaa'); A.chat('a', 'A', '2'); }); await hyppy(30000 + 10000); const r = await ev(() => tila());
    check('keston ylitys 30 s kerralla: tulos heti, ei uutta viivettä', /^tulos\|viive,tulos,TULOS/.test(r), r);
    await ev(() => { teko('avaa'); A.chat('a', 'A', '2'); }); await hyppy(15000); const v = await ev(() => tila()); await aja(4700); const v1 = await ev(() => A.tila); await aja(500); const v2 = await ev(() => A.tila);
    check('5 s myöhästynyt tikki: viive päättyy silti 20 s kohdalla', v.startsWith('viive|viive|') && v1 === 'viive' && v2 === 'tulos', [v, v1, v2]);
    // ääni ehtii ennen ensimmäistäkään tikkiä: ajastimet pois, vain kello hyppää
    const my = await ev(() => { const N0 = performance.now, S = N0.bind(performance); let lisa = 0; performance.now = () => S() + lisa; const o = []; for (const [ms, nimi] of [[9900, 'auki'], [19900, 'viive'], [20100, 'myöhä']]) { teko('luo'); A.chat('a', 'A', '1'); lisa += ms; const r = A.chat('b', 'B', '2'); o.push([nimi, A.tila, r.i, A.aanet.size, T?.yht]); A.peru(); } teko('luo'); A.chat('a', 'A', '1'); lisa += 60000; const s = A.aseta('b', 'B', 1); o.push(['aseta', A.tila, s, T?.yht]); performance.now = N0; return o; });
    check('myöhäinen viesti ei livahda, vaikka tikki on jäänyt väliin', JSON.stringify(my) === '[["auki","auki",1,2,null],["viive","viive",1,2,null],["myöhä","tulos",-1,1,1],["aseta","tulos",false,1]]', my); }
  { const r = []; for (const [viive, odota] of [[0, 0], [1, 3000], [8, 10000], [20, 22000], ['', 0], [undefined, 0], [-5, 0]]) { await ev(v => { teko('luo', { viive: v }); A.chat('a', 'A', '1'); A.sulje(); }, viive); if (odota) { await aja(odota - 100); r.push(await ev(() => A.tila) === 'viive'); await aja(300); } r.push(await ev(() => A.tila) === 'tulos'); }
    check('viiveen raja: 0 → heti, muuten viive + 2 s', r.every(Boolean), r); }

  /* ---------- arvonta ---------- */
  { const r = await ev(() => { const kpl = {}; for (let i = 0; i < 9000; i++) { const x = JomaAani.ratkaisu([2, 0, 2, 2, 1]); kpl[x.voittaja] = (kpl[x.voittaja] || 0) + 1; } const f = (n, g, a = () => 0) => { const x = JomaAani.ratkaisu(n, a, g); return [x.voittaja, x.tasan.join(''), x.tapa].join(); };
      return { kpl, muut: [f([0, 0, 0]), f([0, 1, 0]), f([3, 3, 1], null, () => .999999), f([0, 0, 0], t => t.filter(i => i !== 0)), f([2, 2, 1], () => [1]), f([2, 2, 1], () => [2]), f([2, 2, 1], () => []), f([2, 2, 1], () => {}), f([0, 0, 0], () => [2]), f([3, 2], () => [1])] }; });
    check('tasatilanteen arvonta on reilu', Object.keys(r.kpl).join() === '0,2,3' && Object.values(r.kpl).every(x => x > 2700 && x < 3300), r.kpl);
    check('ratkaisu ja arvottavat-rajaus', r.muut.join(' ') === '0,012,arpa 1,1,aanet 1,01,tasan 1,12,arpa 1,1,aanet 0,01,tasan 0,01,tasan 0,01,tasan 2,2,arpa 0,0,aanet', r.muut); }
  { const viat = []; for (let i = 0; i < 12; i++) { await ev(i => { teko('avaa', { viive: 0, kesto: 1 }); if (i % 3) { A.chat('a', 'A', '1'); A.chat('b', 'B', '3'); } if (i % 3 === 2) A.chat('c', 'C', '2'); }, i); await aja(1200); const k = await ev(() => [A.tila, document.querySelectorAll('.ulkona').length]); await aja(1520);
      const e = await ev(() => [A.tila, [...document.querySelectorAll('.jav-k')].findIndex(x => x.classList.contains('arpa')), A.t.voittaja]); await aja(400); const l = await ev(() => [T?.voittaja, [...document.querySelectorAll('.jav-k')].findIndex(x => x.classList.contains('voitti')), document.querySelectorAll('.arpa,.ulkona,.johtaa').length, document.querySelector('.jav-ots h2').textContent === V3[T?.voittaja]?.nimi, document.querySelector('.jav-ots p').textContent, AJ.size]);
      if (k[0] !== 'arvonta' || k[1] !== (i % 3 === 1 ? 1 : 0) || e[0] === 'arvonta' && e[1] !== e[2] || l[0] !== e[2] || l[1] !== l[0] || l[2] || !l[3] || l[4] !== (i % 3 ? 'Tasan, arpa ratkaisi' : 'Ei ääniä, arpa valitsi') || l[5]) viat.push([i, k, e, l]); }
    check('näytetty arpa pysähtyy samaan kuin tulos (12 arvontaa, 0 ääntä ja tasatilanteet)', !viat.length, viat); }
  { await ev(() => { teko('avaa', { viive: 0, kesto: 1 }); A.chat('a', 'Mikkis', '2'); }); await aja(1300); const r = await ev(() => [T?.tapa, T?.yht, document.querySelector('.jav-ots p').textContent, L.join()]); check('yksi ääni ratkaisee ilman arvontaa', r.join() === 'aanet,1,Mikkis valitsi,tulos,TULOS', r);
    const dx = await ev(() => { const J = document.querySelector('.jav'), k = document.querySelector('.voitti'), a = k.offsetLeft + k.offsetWidth / 2 + parseFloat(k.style.getPropertyValue('--dx')), P = k.offsetParent; return Math.abs(P.getBoundingClientRect().left + a - J.getBoundingClientRect().left - J.offsetWidth / 2); }); check('voittaja liukuu näytön keskelle', dx < 2, String(dx)); }

  /* ---------- juontajan painallukset ---------- */
  { const o = [], p = () => ev(() => JomaAani.paina() + ':' + A.tila); await ev(() => teko('avaa'));
    o.push(await p()); await aja(500); o.push(await p()); o.push(await p()); await aja(300); o.push(await p()); await aja(200); o.push(await p()); o.push(await p()); await aja(450); o.push(await p()); o.push(await p()); await aja(500); o.push(await p(), await ev(() => L.join()));
    check('paina(): kiinni → arvonta → tulos, 400 ms suoja joka vaiheessa', o.join(' ') === 'true:auki true:viive true:viive true:viive true:arvonta true:arvonta true:tulos true:tulos false:tulos viive,arvonta,tulos,TULOS', o); }
  { const r = await ev(() => { const lahti = []; const vanha = JomaChat.host; JomaChat.host = t => { lahti.push(t); return true; }; teko('avaa'); const klik = () => document.querySelectorAll('.jav-k')[1].querySelector('h3').click(), key = (key, o = {}, el = document.body) => { const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }); el.dispatchEvent(e); return e.defaultPrevented; };
      klik(); const a = [key('3'), key('4'), key('3', { repeat: true }), key('2', { ctrlKey: true }), key('1', {}, document.getElementById('kentta')), key('End', { code: 'Numpad1' }), key('a')]; const auki = lahti.join(); lahti.length = 0;
      A.ratkaise(); klik(); key('1'); const arvonnassa = lahti.join(); window.elaa = true; teko('avaa', { elossa: () => elaa }); elaa = false; klik(); key('1'); const kuollut = lahti.join() + JomaAani.paina(); JomaChat.host = vanha; return { a, auki, arvonnassa, kuollut }; });
    check('klikkaus ja numeronäppäin lähtevät JomaChat.hostin kautta vain äänestyksen ollessa auki', r.auki === '2,3,1' && r.a.join() === 'true,false,false,false,false,true,false' && !r.arvonnassa && r.kuollut === 'false', r); }

  /* ---------- keskeytys ---------- */
  { const o = []; for (const [nimi, ms, kuole] of [['elossa auki', 1000, 'e'], ['elossa viiveessä', 11000, 'e'], ['elossa arvonnassa', 20500, 'e'], ['DOM auki', 1000, 'd'], ['DOM viiveessä', 11000, 'd'], ['DOM arvonnassa', 20500, 'd']]) {
      await ev(() => { window.elaa = true; teko('avaa', { elossa: () => elaa }); }); await aja(ms); await ev(k => { if (k === 'e') elaa = false; else EL.innerHTML = ''; }, kuole); await aja(60000);
      const r = await ev(() => [A.tila, L.includes('TULOS'), L.at(-1), AJ.size, JomaAani.nyt === null, JomaAani.paina()]); if (r.join() !== 'peruttu,false,peruttu,0,true,false') o.push([nimi, r]); }
    for (const t of ['paina', 'ratkaise', 'sulje', 'chat', 'aseta']) { const r = await ev(t => { window.elaa = true; teko('avaa', { elossa: () => elaa, viive: 0 }); A.chat('a', 'A', '1'); const N0 = performance.now, S = N0.bind(performance); performance.now = () => S() + 1000; elaa = false; t === 'paina' ? JomaAani.paina() : t === 'chat' ? A.chat('b', 'B', '1') : t === 'aseta' ? A.aseta('b', 'B', 1) : A[t](); performance.now = N0; return [A.tila, L.join(), A.aanet.size, AJ.size]; }, t); if (r.join() !== 'peruttu,peruttu,1,' + r[3] || r[3] > 1) o.push([t, r]); }
    await aja(200); if (await ev(() => AJ.size)) o.push('ajastin vuotaa');
    check('keskeytys joka vaiheessa: ei tulosta, ei ajastimia', !o.length, o);
    const v = await ev(() => { teko('avaa', { onTila: s => { L.push(s); if (s === 'viive') A.peru(); } }); A.sulje(); return tila(); }); check('peruutus onTila-kutsusta ei jätä ajastinta', /^peruttu\|viive,peruttu\|[01]$/.test(v), v); await aja(200); check('…eikä mitään jää käyntiin', await ev(() => AJ.size) === 0); }
  { const r = await ev(() => { const v = teko('avaa'); const l1 = L; JomaAani.avaa(document.getElementById('el2'), { vaihdot: V3, kesto: 10, viive: 0, tulos: () => l1.push('UUSI') }); return [v.tila, l1.join(), v.chat('a', 'A', '1').i, JomaAani.nyt !== v]; }); await aja(15000); check('uusi avaa peruu vanhan, ja vain uusi antaa tuloksen', r.join() === 'peruttu,peruttu,-1,true' && await ev(() => L.join()) === 'peruttu,UUSI', r);
    const t = await ev(() => { teko('avaa', { viive: 0 }); A.chat('a', 'A', '1'); A.sulje(); const e = A.tila; teko('avaa'); return e; }); check('valmis tulos ei muutu perutuksi, kun seuraava avautuu', t === 'tulos' && await ev(() => L.join()) === '', t); }

  /* ---------- ryöppy ja nimilaput ---------- */
  { await aja(100); const r = await ev(() => { document.getElementById('el2').innerHTML = ''; teko('avaa'); window.kortit = [...document.querySelectorAll('.jav-k')]; for (let i = 0; i < 200; i++) A.chat('k' + i, 'Katsoja_' + i, String(i % 4 % 3 + 1)); return AJ.size; }); const t0 = Date.now(); await aja(100); const ms = Date.now() - t0;
    const d = await ev(r => { const nyt = [...document.querySelectorAll('.jav-k')]; return { r, samat: nyt.every((k, i) => k === kortit[i]), n: A.laske(), kpl: nyt.map(k => k.querySelector('small').textContent), laput: nyt.map(k => { const u = k.querySelector('.jav-nimet'), R = u.getBoundingClientRect(), L = [...u.children], nak = L.filter(l => !l.hidden && !l.classList.contains('lisaa')); return { nak: nak.length, lisaa: +u.querySelector('.lisaa')?.textContent.slice(1) || 0, uusin: L[0].textContent, mahtuu: L.filter(l => !l.hidden).every(l => l.offsetTop + l.offsetHeight <= u.clientHeight + 1 + (l.offsetParent === u ? 0 : u.offsetTop)) }; }) }; }, r);
    check(`200 äänen ryöppy: samat kortit, piirto kerralla (${ms} ms)`, r === 2 && d.samat && d.n.join() === '100,50,50' && d.kpl.join() === '100 ääntä,50 ääntä,50 ääntä' && ms < 1500, d);
    check('nimilaput: näkyvät + "+N" = äänet, uusin ensin, mikään ei leikkaudu', d.laput.every((x, i) => x.nak > 0 && x.nak + x.lisaa === d.n[i] && x.mahtuu) && d.laput[0].uusin === 'Katsoja_199', d.laput);
    await ev(() => { for (let i = 3; i < 200; i++) A.poista('k' + i); }); await aja(100); const e = await ev(() => [document.querySelectorAll('.lisaa').length, document.querySelectorAll('.jav-nimet li:not([hidden])').length]); check('"+N" häviää, kun kaikki mahtuvat', e.join() === '0,3', e); }

  /* ---------- alkuvalikon kierto: avoin → laskuri → viive → arvonta → tulos → avoin ---------- */
  { await ev(() => { teko('luo', { kesto: Infinity, arvottavat: t => t.filter(i => i !== 1) }); A.chat('a', 'A', '1'); A.chat('b', 'B', '2'); A.chat('c', 'C', '3'); }); await aja(100000);
    const o = [await ev(() => [tila(), A.avoin(), A.jaljella(), A.paina()].join())]; await ev(() => A.kello(5, 1)); await aja(2000); o.push(await ev(() => [A.tila, A.avoin(), Math.round(A.jaljella()), A.laske().join('')].join())); await aja(3200); o.push(await ev(() => [A.tila, A.chat('d', 'D', '2').i, A.chat('d', 'D', '1').i, A.chat('e', 'E', '3').i].join())); await aja(3000); o.push(await ev(() => [A.tila, A.t.tasan.join(''), A.chat('f', 'F', '1').i].join())); await aja(1800);
    o.push(await ev(() => [A.tila, T.yht, T.tasan.includes(T.voittaja), AJ.size].join())); o.push(await ev(() => { const t = T; const r = A.avoimeksi(); A.chat('g', 'G', '1'); return [r, A.tila, A.avoin(), A.laske().join(''), t.aanet.size, A.t, AJ.size].join(); }));
    check('valikon kierto säilyttää äänet, ja arvottavat rajaa arvonnan', JSON.stringify(o) === JSON.stringify(['auki||0,true,Infinity,false', 'auki,false,3,111', 'viive,1,0,2', 'arvonta,02,-1', 'tulos,5,true,0', 'true,auki,true,312,5,,0']), o);
    const k = []; for (const ms of [2000, 6000, 8200]) { await ev(() => { teko('luo', { kesto: 5, viive: 1 }); A.chat('a', 'A', '1'); A.chat('b', 'B', '2'); }); await aja(ms); k.push(await ev(() => { const e = A.tila; A.avoimeksi(); return e; })); await aja(60000); k.push(await ev(() => [A.avoin(), L.includes('TULOS'), A.aanet.size, AJ.size].join())); }
    check('avoimeksi() keskeyttää kellon, viiveen ja arvonnan ilman tulosta', k.join(' ') === 'auki true,false,2,0 viive true,false,2,0 arvonta true,false,2,0', k);
    const m = await ev(() => { A.peru(); return [A.kello(5), A.avoimeksi(), A.tila].join(); }); check('peruttua ei voi avata uudelleen', m === 'false,false,peruttu', m);
    await ev(() => { teko('avaa', { viive: 0, kesto: 2 }); A.chat('a', 'A', '1'); }); await aja(2300); const u = await ev(() => { const e = A.tila; A.kello(7); return [e, A.tila, document.querySelector('.jav-ots h2').textContent, document.querySelector('.jav-ots p').textContent, document.querySelector('.jav-aika b').textContent, document.querySelectorAll('.voitti,.havisi').length].join(); }); check('kello() uudelleen avaa myös piirretyn äänestyksen puhtaana', u === 'tulos,auki,Testi,Kirjoita chattiin 1, 2 tai 3,7,0', u); }
  { await ev(() => { teko('avaa', { viive: 0, kesto: 1, jako: n => n.map(x => x * 2), nauha: (i, t) => t.jako[i] + ' tuotetta' }); A.chat('a', 'A', '1'); A.chat('b', 'B', '3'); }); await aja(1300); const r = await ev(() => [A.tila, T.jako.join(''), document.querySelectorAll('.mukana').length, [...document.querySelectorAll('.jav-nauha:not([hidden])')].map(x => x.textContent).join('/')].join()); check('jako: ei arvontaa eikä voittajaa, nauhat näkyvissä', r === 'tulos,202,2,2 tuotetta/2 tuotetta', r); }
  check('ei JS-virheitä', !pg.errs.length, pg.errs);
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
