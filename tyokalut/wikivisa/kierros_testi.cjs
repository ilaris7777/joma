// Wiki-visan kierrosten testi: viestien tulkinta, Arvaa artikkeli, sabotaasit, kilpajuoksu ja !valitus-odotus.
// Aja repojuuresta: node tyokalut/wikivisa/kierros_testi.cjs   (oma palvelin, tynkä-Wikipedia, noin minuutti)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), SP = 6; // aika kulkee SP-kertaisena
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp' };
let ok = 0, fail = 0;
const check = (n, c, x = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, c ? '' : JSON.stringify(x)); };
(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(+process.env.PORT || 0);
  await new Promise(r => srv.once('listening', r)); const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(), errs = [];
  let linkit = t => ({ title: t, links: ['Ruotsi', 'Maapallo', 'Kissa', 'Norja'] }), viive = 0;
  const peli = async (sp, n = 10) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(k => { const st = setTimeout, si = setInterval, pn = performance.now.bind(performance); window.setTimeout = (f, d, ...a) => st(f, (d || 0) / k, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / k, ...a); performance.now = () => pn() * k; }, SP);
    await pg.route(u => !u.href.startsWith(base), async r => {
      const u = new URL(r.request().url()), vastaa = json => r.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } }).catch(() => {});
      if (viive) await new Promise(k => setTimeout(k, viive));
      if (u.host === 'www.wikidata.org') return vastaa({ entities: {} });
      if (u.pathname.includes('summary')) return vastaa({ title: 'X', type: 'standard', extract: 'Kohde on testi, joka kertoo asiasta perusteellisesti. Se tunnetaan pitkästä historiastaan Euroopassa. Vuonna 1950 siitä tuli kuuluisa.' });
      if (!u.pathname.endsWith('api.php')) return r.abort();
      if (u.searchParams.get('list') === 'backlinks') return vastaa({ query: { backlinks: [] } });
      const t = u.searchParams.get('titles'), L = u.searchParams.get('prop') ? linkit(t) : { title: t, links: [] };
      return vastaa({ query: { pages: [{ title: L.title, links: L.links.map(title => ({ title })) }] } });
    });
    await pg.goto(base + 'wikivisa.html?testi'); await pg.click('#testBtn');
    await pg.evaluate(([sp, n]) => { S.channel = 'juontsu'; $('bots').value = 0; S.genre = MIX; drawGenres(); $('count').value = n; $('delay').value = 0; $('voteS').value = 15; PREFS.spFreq = 1; PREFS.special = !!sp; if (sp) SPECIALS_ALL.splice(0, 99, ...sp); start(); }, [sp, n]);
    pg.vaihe = (p, ms = 40000) => pg.waitForFunction(p => [].concat(p).includes(S.phase), p, { timeout: ms, polling: 40 });
    pg.odota = (f, ms = 40000) => pg.waitForFunction(f, null, { timeout: ms, polling: 40 });
    return pg;
  };
  // --- viestien tulkinta
  let pg = await peli(['arvaa']);
  const T = await pg.evaluate(() => ({
    luku: [['150.000', 'asukasta'], ['150,000', 'asukasta'], ['1.500.000', 'asukasta'], ['150k', 'asukasta'], ['veikkaan 150 tuhatta', 'asukasta'], ['1,5 milj', 'asukasta'], ['5,5', 'milj.'], ['1.234', 'milj.'], ['5500000', 'milj.'], ['5 500 000', 'milj.'], ['8848,86', 'm'], ['8,8 km', 'm'], ['200 km/h', 'km/h'], ['300 m', 'm'], ['-5', 'm'], ['9'.repeat(400), 'm'], ['moi', 'm']].map(a => parseNum(...a)),
    vuosi: ['1987', '1.5.1987', '5 veikkaan 1987', '-500', '500 eaa', '9999', '12', '19877', '1914-1918'].map(parseYear),
    jarj: ['BDAC!', 'B D A C?', 'bdac 😀', 'vastaus bdac', '2-4-1-3', 'bbac', 'abc', 'moi kaikki'].map(ordP),
    ykk: ['!1', '2', '3!', '!2 historia', '3 min', '1,50', '4'].map(aani123),
    iran: ['Iran', 'iran', 'onko Iran?', 'veikkaan Iran', '!Iran', 'Irak', 'Iraq', 'onko Irak?', 'lol'].map(t => arvausOsuu(t, ['Iran'])),
    muut: [arvausOsuu('Slovakia', ['Slovenia']), arvausOsuu('Iron Man 2', ['Iron Man 3']), arvausOsuu('Iron Man 2', ['Iron Man']), arvausOsuu('slovena', ['Slovenia']), arvausOsuu('beatles', ['The Beatles']), arvausOsuu('Yhdysvalat', ['Yhdysvallat'])],
    puhe: ['lol', 'moi kaikki', 'Moi Masa', '😀😀', 'Mikä', 'en tiedä', 'En tiiä', 'Helppo', 'KEKW', 'hahahaha', '!juotu', '!ruotsi', '@masa ruotsi', 'olin viime kesänä lomalla siellä Ruotsissa', 'tää on vaikee', 'mitä ihmettä', 'kahvia lisää', 'onko?', 'No niin', '2 pistettä mulle'].filter(onVeikkaus),
    arvaus: ['Ruotsi', 'ruotsi', 'onko Ruotsi?', 'irak', 'Helsinki', 'Casablanca', 'Taylor Swift', 'Tuntematon Henkilö'].filter(t => !onVeikkaus(t)),
    lauseet: lauseet('Hän syntyi 15. elokuuta 1769 Ajacciossa. Hän kuoli vuonna 1821. Sota käytiin 21. helmikuuta 1808 – 17. syyskuuta 1809 mm. Suomessa. Loppu.'),
    peitto: [peita('U2 on irlantilainen rockyhtye. U2:n laulaja on Bono.', 'U2'), peita('8½ on elokuva.', '8½'), peita('Suomen tasavalta eli Suomi on valtio, suomalaiset asuvat.', 'Suomi'), peita('Kuu on Maan kuuluisa kiertolainen, Kuun pinta.', 'Kuu')],
    vuoto: introClues('Amerikan yhdysvallat eli Yhdysvallat (USA) on liittovaltio Pohjois-Amerikassa. Yhdysvaltain pääkaupunki on Washington. USA on myös suurvalta maailmassa.', 'Yhdysvallat', ['Yhdysvallat', 'USA']).join(' '),
  }));
  const on = (n, a, e) => check(n, JSON.stringify(a) === JSON.stringify(e), a);
  on('luvut', T.luku, [150000, 150000, 1500000, 150000, 150000, 1500000, 5.5, 1.234, 5.5, 5.5, 8848.86, 8800, 200, 300, null, null, null]);
  on('vuodet', T.vuosi, [1987, 1987, 1987, -500, -500, null, null, null, 1914]);
  on('järjestys', T.jarj, ['bdac', 'bdac', 'bdac', 'bdac', 'bdac', null, null, null]);
  on('ääni 1–3', T.ykk, [0, 1, 2, 1, -1, -1, -1]);
  on('Iran ei ole Irak', T.iran, [true, true, true, true, true, false, false, false, false]);
  on('nimien kirjoitusvirheet', T.muut, [false, false, false, true, true, true]);
  on('juttelu ei ole arvaus', T.puhe, []); on('nimi on arvaus (hylätyt)', T.arvaus, []);
  check('lausejako', T.lauseet.length === 4, T.lauseet);
  on('nimi peitetään', T.peitto, ['▇▇▇ on irlantilainen rockyhtye. ▇▇▇ laulaja on Bono.', '▇▇▇ on elokuva.', '▇▇▇ tasavalta eli ▇▇▇ on valtio, ▇▇▇ asuvat.', '▇▇▇ on Maan kuuluisa kiertolainen, ▇▇▇ pinta.']);
  // --- Arvaa artikkeli: aiemmin oikein vastannut katsoja voittaa juontajan, juttelija ei juo
  await pg.vaihe('read'); check('kaksintaistelu odottaa kysymyksen ajan', await pg.evaluate(() => JomaDuel.esta()));
  await pg.evaluate(() => { onChat('masa', 'Masa', S.q.ans); onChat('jutta', 'Jutta', 'moi kaikki lol'); onChat('vaara', 'Vaara', S.q.ans === 'Ruotsi' ? 'Norja' : 'Ruotsi'); }); await pg.vaihe('vote');
  check('oikea nimi ei vuoda vihjeisiin', !/yhdysval|USA/i.test(T.vuoto), T.vuoto);
  await pg.keyboard.press('Enter'); await pg.evaluate(() => onChat('juontsu', 'juontsu', S.q.ans)); await pg.odota(() => S.phase === 'reveal' && A.fn);
  const F = await pg.evaluate(() => ({ t: $('tsub').innerText, w: S.drinkers.wrong.map(x => x.name), h: S.drinkers.host }));
  check('chat ehti ennen juontajaa', F.h && /chat ehti ennen/.test(F.t), F); check('vain väärin arvannut juo', String(F.w) === 'Vaara', F.w);
  // kaksintaistelu auki: ajastin ei etene
  await pg.evaluate(() => { cancelWait(); clearLater(); tvOff(); next2(); }); await pg.vaihe('intro'); check('kaksintaistelu saa alkaa vaiheiden välissä', !await pg.evaluate(() => JomaDuel.esta()));
  await pg.evaluate(() => { JomaDuel.chat('juontsu', 'a', 'a', '!valitus'); JomaDuel.chat('juontsu', 'b', 'b', '!valitus'); }); await pg.odota(() => JomaDuel.auki() && A.fn);
  const l0 = await pg.evaluate(() => A.left); await pg.waitForTimeout(700); check('peli odottaa kaksintaistelun ajan', await pg.evaluate(l => A.left >= l - .2, l0));
  await pg.context().close();
  // --- sabotaasit
  pg = await peli(null, 5); await pg.vaihe('intro');
  const SB = await pg.evaluate(() => { const r = [], osta = k => { S.bank = 20; ['x1', 'x2', 'x3'].forEach(u => onChat(u, u, '!' + k)); return S.bank; };
    S.saboNext = { piilota: 1, kiire: 1, tuplaa: 1 }; saboJako({ kind: 'free' }, true); r.push(S.sabo, S.saboNext); saboJako({ kind: 'abc' }, true); r.push(S.sabo, S.saboNext);
    S.sabo = S.saboNext = null; const qi = S.qi; S.qi = S.total - 2; r.push(osta('tuplaa')); S.qi = S.total - 1; r.push(osta('kiire')); S.qi = qi; r.push(osta('kiire')); return r; });
  on('sabotaasi odottaa sopivaa kysymystä eikä mene hukkaan', SB, [{ tuplaa: 1 }, { piilota: 1, kiire: 1 }, { piilota: 1, kiire: 1 }, null, 20, 20, 17]);
  await pg.context().close();
  // --- lähimmäs: juontajan näppäimet (5,5 miljoonaa), KIIRE-teksti ja paljastuksen värit
  pg = await peli(['lahimmas']); await pg.vaihe('intro'); await pg.evaluate(async () => { await S.nyk.valmis; Object.assign(S.nyk.q, { y: 5.6, tol: .84, unit: 'milj.', ans: '5,6 milj.' }); S.sabo = { kiire: 1 }; }); await pg.vaihe('read');
  const K0 = await pg.evaluate(() => { vote(); return $('lock').textContent; }); check('KIIRE-ohje pysyy äänestyksessä', /KIIRE/.test(K0), K0);
  await pg.evaluate(() => { S.sabo = null; }); for (const k of ['2', '0', ',', '5', 'Enter']) await pg.keyboard.press(k);
  await pg.evaluate(() => { onChat('aa', 'Aapo', '9'); onChat('bb', 'Bea', '5600000'); }); check('näppäillyt miljoonat', await pg.evaluate(() => S.host) === 20.5);
  await pg.vaihe('reveal'); await pg.odota(() => A.fn); const V = await pg.evaluate(() => ({ h: S.drinkers.host, pin: [...document.querySelectorAll('#ypins i[data-u]')].map(e => e.dataset.u + (e.classList.contains('ok') ? '+' : '-')).sort(), w: S.drinkers.wrong.map(x => x.name) }));
  on('nastan väri = kuka juo', V, { h: true, pin: ['__host-', 'aa-', 'bb+'], w: ['Aapo'] }); await pg.context().close();
  // --- kilpajuoksu: ohjauslinkki maaliin, juontaja kerran taulukossa, lopetus kesken haun
  linkit = t => ({ title: t, links: ['Ohjaus 1a', 'Ohjaus 2a', 'Ohjaus 3a'] }); pg = await peli(['kilpa']); await pg.vaihe('rvote'); const maali = await pg.evaluate(() => S.q.target); linkit = () => ({ title: maali, links: ['Jokin'] });
  await pg.evaluate(() => { onChat('juontsu', 'juontsu', '!1'); onChat('masa', 'Masa', '1'); onChat('mm', 'Minna', '3 min'); }); await pg.vaihe('reveal');
  const K = await pg.evaluate(() => ({ t: $('ov').innerText, g: Object.keys(S.game) })); check('ohjauslinkki vie maaliin', /maalissa/i.test(K.t), K.t); on('juontaja kerran, 3 min ei ole ääni', K.g.sort(), ['Masa', 'juontsu (juontaja)']);
  linkit = t => ({ title: t, links: ['Aa b', 'Bb c', 'Cc d'] }); await pg.evaluate(() => { cancelWait(); clearLater(); next2(); }); await pg.vaihe('rvote'); viive = 900; await pg.odota(() => S.race.step === 1); check('myöhästynyt ääni ei muuta askeleen tulosta', await pg.evaluate(() => { const n = S.rv.size; onChat('zz', 'Zz', '!1'); return S.rv.size === n; }));
  await pg.click('#quitBtn'); await pg.click('#quitBtn'); await pg.waitForTimeout(1600); check('lopetettu kilpajuoksu ei palaa valikkoon', await pg.evaluate(() => S.phase === 'setup' && !document.querySelector('#ov .rgo') && !A.fn));
  check('ei JS-virheitä', !errs.length, errs);
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
