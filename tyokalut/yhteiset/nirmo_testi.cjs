// Nirmo AI -juontajan testi (Ilari 2026-12-23): Nirmo reagoi joka kierroksen tulokseen, jokaiseen juomatauon pöytään sekä pelin alkuun ja loppuun.
// Pelaa oikean pelin alusta loppuun nelinkertaisella nopeudella (YouTube ja puhepalvelu korvattu) ja vaihtelee, ketkä vastaavat oikein.
// node tyokalut/yhteiset/nirmo_testi.cjs [bv|wv|aani] [repon kansio]     (ilman valintaa kaikki rinnakkain)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const MITA = ['bv', 'wv', 'aani'].includes(process.argv[2]) ? [process.argv[2]] : ['bv', 'wv', 'aani'];
const ROOT = path.resolve(process.argv[3] || path.join(__dirname, '..', '..'));
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
const MOCK = fs.readFileSync(path.join(__dirname, 'ytmock.js'), 'utf8');
const NOPEUS = 4;
let ok = 0, fail = 0;
const check = (peli, nimi, cond, extra = '') => { cond ? ok++ : fail++; console.log(cond ? '✓' : '✗', peli + ':', nimi, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wav = s => { const n = Math.round(8000 * s), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; };

// tilanne per kysymys: katsojien osumat ja juontajan vastaus → odotettu reaktio
const TILANTEET = [
  { n: 'osa oikein (enemmistö)', oikein: 4, vaarin: 2, juontaja: true, kat: ['most', 'streak', 'close'] },
  { n: 'osa oikein (vähemmistö)', oikein: 1, vaarin: 5, juontaja: true, kat: ['few', 'close'] },
  { n: 'kaikki oikein', oikein: 5, vaarin: 0, juontaja: true, kat: ['all'] },
  { n: 'vain juontaja väärin', oikein: 5, vaarin: 0, juontaja: false, kat: ['hostOnly'] },
  { n: 'kukaan ei oikein', oikein: 0, vaarin: 5, juontaja: false, kat: ['none'] },
  { n: 'kukaan ei vastannut', oikein: 0, vaarin: 0, juontaja: null, kat: ['noVotes'] },
  { n: 'uusi katsoja juuri ennen tulosta', oikein: 4, vaarin: 1, juontaja: true, kat: ['most', 'streak', 'close'], uusi: true },
  { n: 'yksi väärin', oikein: 3, vaarin: 1, juontaja: true, kat: ['most', 'streak', 'close'] },
];

// huikat kerätään ja juodaan tauoilla (kysymyksen numero nollasta): Biisivisa puolivälissä ja lopussa, Wiki-visa alle 10 kysymyksen pelissä vain lopussa
const TAUOT = { bv: [3, 7], wv: [7] };

async function peli(b, base, G) {
  const bv = G === 'bv', ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(k => { // ajastimet ja kellot samaan nopeutukseen
    window.__nirmoTest = true;
    const st = setTimeout.bind(window), si = setInterval.bind(window), pn = performance.now.bind(performance), dn = Date.now.bind(Date), d0 = dn();
    window.setTimeout = (f, d, ...a) => st(f, (d || 0) / k, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / k, ...a);
    performance.now = () => pn() * k; Date.now = () => d0 + (dn() - d0) * k;
  }, NOPEUS);
  await ctx.route(u => !u.href.startsWith(base), r => r.request().url().includes('iframe_api') ? r.fulfill({ body: MOCK, contentType: 'text/javascript' }) : r.abort());
  await pg.goto(base + (bv ? 'biisivisa' : 'wikivisa') + '.html?testi'); await sleep(700);
  await pg.click('#testBtn'); await sleep(300);
  await pg.click(bv ? '[data-g="Pop"]' : '.gcard[data-g="Sekalainen"]');
  await pg.evaluate(([T, bv]) => {
    const B = window.__bv, S = B.S, $ = id => document.getElementById(id);
    const loki = window.__loki = { rivit: [], vaiheet: [], poydat: {}, katko: [] };
    $('bots').value = 0; const c = $('count'), o = document.createElement('option'); o.value = o.textContent = String(T.length); c.append(o); c.value = o.value;
    let ed = null, edV = '', tehty = -1, puheT = 0;
    setInterval(() => {
      const q = B.Nirmo._q().cur, ph = S.phase;
      if (q && q.text !== ed?.text) { loki.rivit.push({ qi: S.qi, ph, cat: q.cat, text: q.text }); puheT = performance.now(); }
      if (ed && !q && ph === 'countdown' && performance.now() - puheT < 1200 + ed.text.length * 60) loki.katko.push(ed.cat); // loppuun puhuttu repliikki (1,6 s + 60 ms merkiltä) ei ole katko, vaikka laskenta alkaa heti sen jälkeen
      if (ph === 'drinkers' && B.Bar.visible()) loki.poydat[S.qi + ':' + B.Bar.page()] ??= B.Bar.current().filter(p => !p.host).length; // katsojia tällä pöytäsivulla
      ed = q; if (ph !== edV) { loki.vaiheet.push([S.qi, ph]); edV = ph; }
      if (ph === 'vote' && tehty !== S.qi) { tehty = S.qi; // vastaukset katsojilta ja juontajalta
        const t = T[S.qi], k = bv ? 'abc' : S.q.kind; if (!t || k === 'race') return;
        const Q = S.q, vas = hyva => k === 'abc' ? 'abcd'[hyva ? S.correct : (S.correct + 1) % S.opts.length] : k === 'year' ? String(hyva ? Q.y : Q.y + 300) : k === 'order' ? (hyva ? Q.order : [...Q.order].slice(1).join('') + Q.order[0]) : hyva ? Q.alts[0] : 'xyzzy';
        const nimet = ['Aatu', 'Bertta', 'Celia', 'Daavid', 'Eetu', 'Fanni'];
        for (let i = 0; i < t.oikein + t.vaarin; i++) B.onChat('k' + i, nimet[i], vas(i < t.oikein));
        if (t.juontaja != null) { S.channel = 'kanava'; B.onChat('kanava', 'Kanava', vas(t.juontaja)); S.channel = ''; }
      }
      const t = T[S.qi]; if (t?.uusi && ph === 'counting' && !t.lisatty) { t.lisatty = 1; setTimeout(() => B.Nirmo.newPlayers(['Uuno']), 3500); }
      if (ph === 'judge') dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
    }, 60);
  }, [TILANTEET, bv]);
  await pg.click('#startBtn');
  if (!bv) await pg.evaluate(`__wv.S.specials = ['vuosiluku', 'järjestä', 'arvaa', 'lahimmas', 'valhe']`);
  const t0 = Date.now(); let valmis = false;
  while (Date.now() - t0 < 420000 && !valmis) {
    valmis = await pg.evaluate(`['mentions', 'end', 'loop'].includes(__bv.S.phase) && __loki.vaiheet.length > 5`);
    if (!valmis && bv) await pg.evaluate(`if (__bv.S.phase === 'listen' && __bv.S.shown) document.getElementById('stopBtn').click()`);
    await sleep(200);
  }
  await sleep(3500);
  const L = await pg.evaluate('__loki'), poytia = [...new Set(L.vaiheet.filter(v => v[1] === 'drinkers').map(v => v[0]))], TAUKO = TAUOT[G];
  if (process.env.DBG) console.log(JSON.stringify(L, null, 0));
  check(G, 'peli loppuun asti', valmis);
  check(G, 'tervetuliaiset alussa', L.rivit.some(r => r.cat === 'welcome'));
  check(G, 'puhe ei katkea lähtölaskentaan', !L.katko.length, L.katko.join(','));
  TILANTEET.forEach((t, i) => {
    const r = L.rivit.filter(x => x.qi === i), tul = r.find(x => t.kat.includes(x.cat));
    check(G, `${i + 1}. ${t.n}: tulos`, tul, tul ? `[${tul.cat}] ${tul.text}` : 'EI REAKTIOTA, sanoi: ' + (r.map(x => x.cat).join(',') || '–'));
  });
  check(G, 'juomatauot oikeilla paikoilla', String(poytia) === String(TAUKO), `${poytia.map(i => i + 1)} (odotus ${TAUKO.map(i => i + 1)})`);
  TAUKO.forEach(i => { // joka pöytäsivulla repliikki, joka sopii istujien määrään
    const sivut = Object.entries(L.poydat).filter(([k]) => k.startsWith(i + ':')), rep = L.rivit.filter(x => x.qi === i && ['named', 'solo', 'general', 'group'].includes(x.cat));
    const n = sivut.map(([, k]) => k), sopii = x => x.cat === 'named' ? n.some(k => k > 0) : n.some(k => x.cat === (k <= 1 ? 'solo' : k >= 4 ? 'group' : 'general'));
    check(G, `tauko ${i + 1}: baaripöytä`, sivut.length && rep.length >= sivut.length && rep.every(sopii), `katsojia ${n} · ` + (rep.map(x => `[${x.cat}] ${x.text}`).join(' | ') || 'EI REAKTIOTA'));
  });
  const hiljaa = L.rivit.filter(r => ['countdown', 'listen', 'fade', 'vote', 'grace', 'gvote'].includes(r.ph));
  check(G, 'hiljaa biisin ja äänestyksen aikana', !hiljaa.length, hiljaa.map(r => r.ph + ':' + r.cat).join(','));
  check(G, 'loppusanat', L.rivit.some(r => r.cat === 'finish'));
  check(G, 'ei JS-virheitä', !errs.length, errs.slice(0, 3).join(' | '));
  await ctx.close();
}

async function aani(b, base) { // puhepalvelun häiriöt ja nukkuva ääniulostulo, oikealla nopeudella
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(); let ylos = true, puhe = 0;
  await ctx.route(u => !u.href.startsWith(base), r => {
    const u = r.request().url(); if (!u.includes(':8643')) return r.abort(); if (!ylos) return r.abort();
    const h = { 'Access-Control-Allow-Origin': '*' }; if (u.endsWith('/tila')) return r.fulfill({ body: '{"ok":true}', headers: h }); puhe++; return r.fulfill({ body: wav(.4), contentType: 'audio/wav', headers: h });
  });
  await pg.goto(base + 'biisivisa.html?testi'); await pg.evaluate('window.__nirmoTest = true'); await pg.click('#testBtn');
  const q = () => pg.evaluate('__bv.Nirmo._q()');
  const sano = async () => { await pg.evaluate(`__bv.S.phase = 'drinkdone'; __bv.Nirmo.finishGame()`); };
  const vapaa = async ms => { const t = Date.now(); while (Date.now() - t < ms) { const s = await q(); if (!s.cur && !s.queue.length) return true; await sleep(100); } return false; };
  await pg.evaluate(`document.getElementById('setup').classList.add('hidden'); document.getElementById('game').classList.remove('hidden')`); await pg.mouse.click(5, 5);
  await sano(); check('aani', 'repliikki soi puhepalvelusta', await vapaa(6000) && puhe === 1, 'hakuja ' + puhe);
  ylos = false; await sano(); check('aani', 'palvelu poikki: repliikki tekstinä, jono jatkuu', await vapaa(15000));
  ylos = true; await pg.evaluate(`(() => { const d = Date.now.bind(Date); Date.now = () => d() + 20000; })()`);
  await sano(); await vapaa(15000); const ennen = puhe; await sano(); await vapaa(15000);
  check('aani', 'palvelu takaisin: ääni palaa kesken pelin', puhe > ennen, 'hakuja ' + puhe);
  await pg.evaluate(`AudioContext.prototype.resume = () => new Promise(() => {}); Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' }); AudioBufferSourceNode.prototype.start = () => {}`);
  await sano(); check('aani', 'selain ei anna ääntä: juontaja ei jää jumiin', await vapaa(15000));
  await ctx.close();
}

(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  await Promise.all(MITA.map(m => m === 'aani' ? aani(b, base) : peli(b, base, m)));
  console.log(`\n${ok} ok, ${fail} epäonnistui`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
