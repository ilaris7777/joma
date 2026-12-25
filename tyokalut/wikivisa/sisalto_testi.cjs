// Wiki-visan kulku: juomatauot, chat vastaan juontaja, sabotaasit, kilpajuoksun palkinto, uudet kierrokset ja koko peli. Aja: node tyokalut/wikivisa/sisalto_testi.cjs
// Käynnistää palvelimen itse. Sivun kello on virtuaalinen, joten koko peli ajetaan sekunneissa eikä koneen kuorma vaikuta tulokseen.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png' };
let virheita = 0; const ok = (nimi, ehto, lisa = '') => { if (!ehto) virheita++; console.log((ehto ? 'ok    ' : 'VIRHE ') + nimi + (ehto || lisa === '' ? '' : ': ' + JSON.stringify(lisa))); };
const KELLO = () => {
  let now = 1e6, id = 1; const Q = new Map(), t0 = Date.now(), oikea = setTimeout.bind(window), lisaa = (f, d, a, rep) => { const i = id++; Q.set(i, { at: now + Math.max(1, +d || 0), f, a, rep: rep ? Math.max(1, +d || 0) : 0 }); return i; };
  window.__nirmoTest = true; window.__virheet = [];
  window.setTimeout = (f, d, ...a) => lisaa(f, d, a); window.setInterval = (f, d, ...a) => lisaa(f, d, a, 1); window.clearTimeout = window.clearInterval = i => { Q.delete(i); };
  window.requestAnimationFrame = f => lisaa(() => f(now), 1000, []); window.cancelAnimationFrame = i => Q.delete(i); performance.now = () => now; Date.now = () => t0 + now;
  const aja = ms => { const e = now + ms; for (;;) { let b = null, bi = 0; for (const [i, q] of Q) if (q.at <= e && (!b || q.at < b.at)) { b = q; bi = i; } if (!b) break; now = Math.max(now, b.at); if (b.rep) b.at = now + b.rep; else Q.delete(bi); try { b.f(...b.a); } catch (x) { __virheet.push(x.stack); } } now = e; };
  window.__aja = async (ms, ehto) => { for (let i = 0; i < ms / 250; i++) { if (ehto?.()) return true; aja(250); await null; if (window.__bv?.S.phase === 'intro') await new Promise(r => oikea(r, 20)); } return ehto ? !!ehto() : true; };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(0);
  await new Promise(r => srv.once('listening', r)); const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--disable-gpu'] }), pg = await b.newPage({ viewport: { width: 1280, height: 720 } }), virheet = []; pg.on('pageerror', e => virheet.push(e.stack));
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  await pg.addInitScript(KELLO); await pg.route(u => !u.href.startsWith(base), r => /\.(webp|png|jpe?g|svg)/i.test(r.request().url()) ? r.fulfill({ body: PX, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort());
  await pg.goto(base + 'wikivisa.html?testi'); await pg.evaluate(() => __aja(1000));
  await pg.addStyleTag({ content: '*{animation:none!important;transition:none!important;backdrop-filter:none!important;filter:none!important}' });

  // --- säännöt ilman peliä
  const u = await pg.evaluate(() => {
    const o = {}, t = S.total; o.tauot = [5, 10, 15, 20].map(n => { S.total = n; return tauot().map(i => i + 1); }); S.total = t;
    o.pika = [pikaP('tvt'), pikaP('Totta valhe totta'), pikaP('t v v'), pikaP('tv'), pikaP('moi')];
    const H = WIKI.kaupungit.find(k => k[0] === 'Helsinki'), muu = WIKI.kaupungit.find(k => k[1] === 'Suomi' && k[0] !== 'Helsinki') || H, q = { ans: 'Helsinki', q: H[5] };
    o.lampo = [muu === H ? 2 : lampo(muu[0], q), lampo('Suomi', q), lampo('Ruotsi', q), lampo('Madonna', q)];
    o.pikaVirheet = 0; o.janaVirheet = 0; o.n = [0, 0];
    for (let i = 0; i < 60; i++) { WQ.reset(); const p = OMAT.pika(); if (p) { o.n[0]++; if (!/^[tv]{3}$/.test(p.order) || !/t/.test(p.order) || !/v/.test(p.order) || p.vaitteet.some((x, j) => x.ok !== (p.order[j] === 't')) || new Set(p.items).size < 3) o.pikaVirheet++; }
      const a = OMAT.aikajana(MIX); if (a) { o.n[1]++; const v = +String(a.ans).match(/(-?\d+)$/)?.[1], y = a.jana.map(f => +f[1]), oik = y.filter(x => x < v).length; if (oik !== a.correct || y.includes(v)) o.janaVirheet++; } }
    return o; });
  ok('tauot 5, 10, 15 ja 20 kysymyksessä', JSON.stringify(u.tauot) === '[[5],[5,10],[5,10,15],[7,13,20]]', u.tauot);
  ok('väitteiden vastausmuodot', JSON.stringify(u.pika) === '["tvt","tvt","tvv",null,null]', u.pika);
  ok('Lämpenee: sama maa polttaa, kaukainen ei mitään', u.lampo[0] === 2 && u.lampo[1] === 2 && u.lampo[2] >= 1 && u.lampo[3] === 0, u.lampo);
  ok(`Totta vai valhe: ${u.n[0]}/60 kysymystä kunnossa`, u.n[0] > 50 && !u.pikaVirheet, u); ok(`Aikajana: ${u.n[1]}/60 kysymystä kunnossa`, u.n[1] > 50 && !u.janaVirheet, u);

  // --- huikkien keräys ja putki
  const k = await pg.evaluate(() => {
    S.total = 15; S.qi = 0; nollaaTauot(); S.race = null; S.sabo = null; const V = (...a) => new Map(a.map(n => [n, { name: n, id: n }])), o = {}, m = () => S.owe.get('a')?.n || 0;
    S.votes = V('a', 'b'); S.host = 0; kerays({ wrong: [{ u: 'a', name: 'a' }], host: true, final: false }); o.vaarin = [m(), S.owe.has('b'), S.owe.get('__host').n];
    kerays({ wrong: [], host: false, final: false }); o.yksi = m(); const D = kerays({ wrong: [], host: false, final: false }); o.kaksi = m(); o.pois = D.pyyhitty.includes('a');
    S.sabo = { tuplaa: 1 }; kerays({ wrong: [{ u: 'a', name: 'a' }], host: true, final: false }); o.tupla = [m(), S.owe.get('__host').n]; S.sabo = null;
    S.qi = 14; S.owe = new Map(); S.pelaajat = new Map([['a', { u: 'a', id: 'a', name: 'a' }]]); JomaVastakkain.alku('ilaris'); ottelu(false, true); o.havio = taukoJuojat().map(x => [x.u, x.n]); o.lisa = S.lisa;
    JomaVastakkain.piiloon();
    nollaaTauot(); S.qi = 4; huikka('b', 'b', 1, 'b'); S.bonukset = [{ win: 'a', names: ['a', 'b'] }]; taukoJuojat(); o.bonus = S.bonukset.map(x => x.win).join();
    S.bank = 10; S.saboNext = null; S.saboVotes = {}; S.dk = new Map(); S.phase = 'drinking'; ['x', 'y'].forEach(n => __bv.onChat(n, n, '!kiire')); o.tauolla = !!S.saboNext?.kiire; S.phase = 'setup'; S.saboNext = null; S.bank = 0;
    nollaaTauot(); S.total = 0; S.votes = new Map(); return o; });
  ok('väärästä huikka, oikeasta ei', k.vaarin[0] === 1 && !k.vaarin[1] && k.vaarin[2] === 1, k); ok('kaksi oikein putkeen vie yhden pois', k.yksi === 1 && k.kaksi === 0 && k.pois, k);
  ok('!tuplaa osuu vain juontajaan', k.tupla[0] === 1 && k.tupla[1] === 2, k); ok('ottelun häviäjäpuoli ottaa viimeisellä tauolla yhden', JSON.stringify(k.havio) === '[["a",1]]', k);
  ok('bonus menee vain pöydässä istuvalle', k.bonus === 'b', k); ok('sabotaasin voi ostaa myös juomatauolla', k.tauolla, k);

  // --- pelin apurit: katsojat vastaavat, juontaja kirjoittaa chattiin
  await pg.evaluate(() => {
    window.__alku = (n, kpl, nk, kaikki) => { document.querySelector('.gcard[data-g="Sekalainen"]').click(); $('bots').value = 0; $('count').value = n; const O = __bv; let tehty = -1, juotu = -1; clearInterval(window.__iv); O.S.channel = 'ilaris'; $('startBtn').click(); O.S.total = n;
      window.__L = []; let ed = ''; const N = Array.from({ length: nk }, (_, i) => 'Katsoja' + i), vast = oik => { const q = S.q; return q.kind === 'year' ? String(oik ? q.y : q.y + 400) : q.kind === 'order' ? (oik ? q.order : [...q.order].reverse().join('')) : q.kind === 'pika' ? (oik ? q.order : [...q.order].map(c => c === 't' ? 'v' : 't').join('')) : q.kind === 'free' ? q.alts[0] : 'abcd'[oik ? S.correct : (S.correct + 1) % 4]; };
      window.__iv = setInterval(() => { if (S.phase + S.qi !== ed) { ed = S.phase + S.qi; __L.push([S.qi, S.phase, Math.round(performance.now() / 1000)]); }
        if (S.phase === 'vote' && tehty !== S.qi) { tehty = S.qi; if (kaikki) O.onChat('ilaris', 'ilaris', vast(S.qi % 3 > 0)); N.forEach((x, i) => setTimeout(() => O.onChat(x.toLowerCase(), x, vast((i + S.qi) % 2 > 0)), 300 + i * 90)); }
        if (S.phase === 'drinking' && juotu !== S.qi) { juotu = S.qi; N.forEach((x, i) => setTimeout(() => O.onChat(x.toLowerCase(), x, '!juotu'), 3000 + i * 100)); } }, 100); };
    window.__pois = () => { clearInterval(window.__iv); $('quitBtn').click(); $('quitBtn').click(); if (S.phase !== 'setup') newGame(); };
  });
  // --- sabotaasit oikeassa kysymyksessä
  const s = await pg.evaluate(async () => {
    const o = {}; __alku(15, 0, 0, false); S.saboNext = { laske: 1, sekoita: 1 }; S.qi = 0; loadQuestion(); await __aja(60000, () => S.phase === 'vote');
    o.nakyy = !$('sabobox').classList.contains('hidden'); o.avain = S.avain.every((x, i) => x !== i); __bv.onChat('ilaris', 'ilaris', 'a'); o.lukossa = S.host === null; __bv.onChat('ilaris', 'ilaris', String(S.lasku.v + 1)); o.vaara = !S.lasku.ok; __bv.onChat('ilaris', 'ilaris', String(S.lasku.v)); o.laskettu = S.lasku.ok;
    __bv.onChat('ilaris', 'ilaris', 'a'); o.kaannetty = S.host === S.avain[0]; __bv.onChat('pekka', 'Pekka', 'a'); o.katsoja = S.votes.get('pekka')?.i ?? S.votes.get('pekka')?.c ?? S.votes.get('pekka')?.a; o.v = S.votes.get('pekka');
    S.bank = 10; S.saboNext = null; S.saboVotes = {}; saboCmd('x', 'x', '!tuplaa'); o.yksin = !S.saboNext; saboCmd('y', 'y', '!tuplaa'); o.osto = !!S.saboNext?.tuplaa && S.bank === 4; __pois(); return o; });
  ok('!laske ja !sekoita näkyvät ruudulla', s.nakyy && s.avain, s); ok('!laske: juontaja vastaa vasta laskun jälkeen', s.lukossa && s.vaara && s.laskettu, s); ok('!sekoita: vain juontajan kirjain kääntyy', s.kaannetty && Object.values(s.v).includes(0), s); ok('sabotaasin osto vaatii kaksi katsojaa ja maksaa', s.yksin && s.osto, s);
  // --- kilpajuoksun palkinto
  const r = await pg.evaluate(() => { const koe = maali => { S.total = 15; S.qi = 3; S.channel = 'ilaris'; nollaaTauot(); S.q = { kind: 'race', special: 'kilpa', target: 'B', text: '' }; const R = S.race = { at: maali ? 'B' : 'X', path: ['A', 'X'], step: 5, max: 5, voters: new Map([['a', 5], ['b', 3]]), names: new Map([['a', 'a'], ['b', 'b']]), havinneet: [{ u: 'b', name: 'b' }] }; raceEnd(maali); const o = [...S.owe.values()].map(x => x.u); clearLater(); cancelWait(); hideOv(); S.race = null; return o; };
    try { const o = [koe(true), koe(false)]; newGame(); return o; } catch (e) { return String(e.stack); } });
  ok('kilpajuoksu: maaliin → juontaja, eksyminen → viimeisen askeleen hävinneet', JSON.stringify(r) === '[["__host"],["b"]]', r);
  // --- kokonaiset pelit
  for (const [n, nk] of [[5, 20], [10, 50], [5, 1], [5, 0]]) {
    const g = await pg.evaluate(async ([n, nk]) => { __alku(n, 0, nk, true); const loppu = await __aja(2400000, () => ['mentions', 'end', 'loop'].includes(S.phase)); const L = __L, o = { loppu, phase: S.phase, qi: S.qi, baarit: [...new Set(L.filter(x => x[1] === 'drinking').map(x => x[0] + 1))], min: ((L[L.length - 1][2] - L[0][2]) / 60).toFixed(1), leveys: document.documentElement.scrollWidth, v: JomaVastakkain.tilanne() }; __pois(); await __aja(3000); o.setup = S.phase; o.virheet = __virheet.slice(0, 2); return o; }, [n, nk]);
    ok(`peli ${n} kysymystä, ${nk} katsojaa: ${g.min} min, juomatauot ${g.baarit.join(', ') || 'ei juojia'}`, g.loppu && g.qi === n - 1 && g.setup === 'setup' && g.leveys <= 1280 && g.baarit.every(x => (n === 5 ? [5] : [5, 10]).includes(x)) && (nk < 2 || g.baarit.length === n / 5) && !g.virheet.length, g);
  }
  virheet.push(...await pg.evaluate(() => __virheet)); ok('ei JS-virheitä', !virheet.length, virheet.slice(0, 3));
  await b.close(); srv.close(); console.log(virheita ? `${virheita} VIRHETTÄ` : 'KAIKKI OK'); process.exit(virheita ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
