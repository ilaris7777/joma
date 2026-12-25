/* Biisivisan uuden sisällön testi: erikoiskierrokset, kerätyt huikat ja juomatauot, putket, Chat vastaan juontaja, aikaistettu eteneminen.
   Ajo: NODE_PATH=$(npm root -g) node tyokalut/biisivisa/sisalto_testi.cjs   (oma palvelin, kello ×5, alle 90 s) */
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), K = 5;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const YT = `window.YT={Player:function(el,cfg){const self=this;let t=0,st=-1,vid=cfg.videoId,vol=50,rate=1;window.__yt=()=>({t,st,vol,rate});this.setPlaybackRate=r=>{rate=r};this.getPlaybackRate=()=>rate;this.getCurrentTime=()=>t;this.getDuration=()=>200;this.getPlayerState=()=>st;this.getVolume=()=>vol;this.isMuted=()=>false;this.mute=this.unMute=()=>{};this.stopVideo=()=>{st=5};this.setVolume=v=>{vol=v};this.playVideo=()=>{st=1};this.pauseVideo=()=>{st=2};this.seekTo=x=>{t=x};this.loadVideoById=id=>{vid=id.videoId||id;t=0;st=1};this.getVideoData=()=>({video_id:vid});setInterval(()=>{if(st===1)t+=.25*rate},250);setTimeout(()=>cfg.events.onReady({target:self}),100);}};setTimeout(()=>window.onYouTubeIframeAPIReady(),50);`;
let hyva = 0, huono = 0; const ok = (e, t) => { e ? hyva++ : huono++; console.log((e ? 'ok   ' : 'VIKA ') + t); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--disable-gpu'] }), pg = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(k => {
    const st = setTimeout.bind(window), si = setInterval.bind(window), pn = performance.now.bind(performance), dn = Date.now.bind(Date), d0 = dn(), ra = requestAnimationFrame.bind(window);
    window.setTimeout = (f, d, ...a) => st(f, (d || 0) / k, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / k, ...a);
    performance.now = () => pn() * k; Date.now = () => d0 + (dn() - d0) * k; window.requestAnimationFrame = f => ra(() => f(pn() * k));
  }, K);
  await pg.route(u => !u.href.startsWith(base), r => r.request().url().includes('iframe_api') ? r.fulfill({ body: YT, contentType: 'text/javascript' }) : r.abort());
  await pg.goto(base + 'biisivisa.html?testi'); await pg.waitForTimeout(500); await pg.click('#testBtn'); await pg.waitForTimeout(200);

  // 1. säännöt ilman peliä
  const y = await pg.evaluate(() => {
    const S = __bv.S, o = { suun: 0, pari: 0, pussi: 0, vaihto: [], n: {}, tauko: {} };
    for (const t of [5, 10, 15, 20]) for (let i = 0; i < 300; i++) { const l = [...eriSuunnitelma(t)]; if (!l.length || l.includes(0) || l.includes(t - 1) || l.some(x => l.includes(x + 1))) o.suun++; }
    S.total = 20; S.channel = '';
    for (let g = 0; g < 150; g++) { eriAlku(); let ed = ''; for (S.qi = 0; S.qi < 20; S.qi++) { eriValitse(rnd(SONGS)); if (S.eri) { if (S.eri.k === ed) o.pari++; ed = S.eri.k; eriKuluu(); } } }
    for (const s of SONGS) for (const k of ['vuosi', 'toinen']) if (ERI[k].ok(s)) {
      if (k === 'toinen' && Math.random() > .25) continue; // kaikkien läpikäynti kestäisi liian kauan
      S.song = s; S.eri = { k, ...ERI[k].tee(s) }; const v = eriVaihtoehdot(s); if (!v) { o.n.tavallinen = (o.n.tavallinen || 0) + 1; continue; }
      const [c, l] = v; o.n[k] = (o.n[k] || 0) + 1;
      if (l.length !== 4 || new Set(l.map(nz)).size !== 4 || l.filter(x => x === c).length !== 1 || k === 'vuosi' && l.some((x, i) => +x > new Date().getFullYear() || i && +x <= +l[i - 1])) o.vaihto.push([k, s.a, s.t, l]);
    }
    S.eri = null;
    for (const t of [3, 5, 10, 15, 20]) { S.total = t; S.owe = new Map([['a', { u: 'a', n: 1 }]]); const l = []; for (S.qi = 0; S.qi < t; S.qi++) if (onTauko()) l.push(S.qi + 1); o.tauko[t] = l.join(); }
    S.owe = new Map(); S.qi = 0; return o;
  });
  ok(!y.suun, 'erikoiset: ei ensimmäisenä, ei finaalissa, ei kahta peräkkäistä kierrosta'); ok(!y.pari, 'erikoiset: sama laji ei tule kahdesti peräkkäin');
  ok(!y.vaihto.length, `vaihtoehdot: neljä eri, yksi oikea, vuodet järjestyksessä (${JSON.stringify(y.n)}) ${JSON.stringify(y.vaihto.slice(0, 3))}`);
  ok(y.tauko[10] === '5,10' && y.tauko[5] === '3,5' && y.tauko[20] === '10,20' && y.tauko[3] === '3', 'juomatauot puolivälissä ja lopussa ' + JSON.stringify(y.tauko));

  // 2. kirjanpito: putki, erikoinen, finaalin kaksi, ottelun tappio
  const h = await pg.evaluate(() => {
    const S = __bv.S; S.total = 10; S.qi = 0; huikatAlku(); const v = (u, x) => ({ u, id: u, name: u, ok: x }), n = u => S.owe.get(u)?.n || 0, o = {};
    kirjaaHuikat([v('a', false), v('b', false)], 1); kirjaaHuikat([v('a', true), v('b', false)], 1); kirjaaHuikat([v('a', true), v('b', true)], 1); o.ennen = [n('a'), n('b')];
    o.pois = kirjaaHuikat([v('a', true), v('b', true)], 1).putki; o.putki = [n('a'), n('b')];
    S.eri = { k: 'lyhyt' }; o.eri = kirjaaHuikat([v('a', true), v('b', true)], 1).eri; S.eri = null; o.eriN = n('b');
    kirjaaHuikat([v('b', true)], 1); o.nollaus = S.putki.get('a').n; kirjaaHuikat([v('a', false), v('b', true)], 2); o.kaksi = n('a');
    S.qi = 9; JomaVastakkain.kierros({ chat: false, juontaja: true }); otteluHuikat(); o.tappio = [n('a'), n('b')]; o.teksti = S.ottelu;
    JomaVastakkain.piilota?.(); S.qi = 0; return o;
  });
  ok(h.ennen + '' === '1,2' && h.pois + '' === 'a' && h.putki + '' === '0,2', 'kolme oikein putkeen vie yhden huikan ' + JSON.stringify(h));
  ok(h.eri + '' === 'b' && h.eriN === 0 && h.nollaus === 0 && h.kaksi === 2, 'erikoiskierroksen oikea vie huikan, väliin jättö nollaa putken, finaalista kaksi');
  ok(h.tappio + '' === '2,1', 'chatin tappio: vain finaalin osanneille yksi lisää');

  // 3. kokonainen 5 biisin peli, 6 katsojaa
  await pg.evaluate(() => {
    const S = __bv.S, N = ['Aa1', 'Bb2', 'Cc3', 'Dd4', 'Ee5', 'Ff6'], L = window.__L = { vaihe: [], eri: [], nopeus: [], valmiit: 0, varhain: 0, vuoto: 0, lyhytT: 0, juomat: 0, kirjattu: {} };
    const lajit = ['tahti', 'lyhyt']; let i = 0; eriValitse = s => { S.eri = null; if (S.eriPaikat.has(S.qi)) { const k = lajit[[...S.eriPaikat].indexOf(S.qi) % 2]; S.eri = { k, ...ERI[k].tee(s) }; } };
    document.getElementById('bots').value = 0; document.getElementById('count').value = '5'; let ed = '', er = -1, tehty = -1, juotu = -1, alku = 0, nop = false;
    const juontaja = t => { const c = S.channel; S.channel = 'ilaris'; __bv.onChat('ilaris', 'ilaris', t); S.channel = c; };
    setInterval(() => {
      const p = S.phase, q = S.qi; if (p === 'end' || q < 0) { if (p !== ed) L.vaihe.push([q, p]); ed = p; return; }
      if (p !== ed || q !== er) { L.vaihe.push([q, p, performance.now()]); if (p === 'listen' && S.eri) L.eri.push(S.eri.k); ed = p; er = q; alku = performance.now(); nop = false; }
      if (p === 'reveal' && document.querySelector('.tcol.right') && performance.now() - alku > 6000 && !nop) { nop = true; L.nopeus.push(__yt().rate); }
      if (A.fn && ['intro', 'reveal', 'drinkers', 'drinkdone', 'board'].includes(p) && performance.now() - alku > (p === 'reveal' ? 7000 : 2500) && (p !== 'reveal' || nop)) go(); // juontaja vie eteenpäin välilyönnillä
      if (p === 'listen' && S.eri?.k === 'tahti' && S.listened > 3 && __yt().rate !== S.eri.nopeus) L.vuoto = 'nopeus';
      if (S.eri?.k === 'lyhyt' && p === 'vote') L.lyhytT = Math.max(L.lyhytT, S.listened);
      if (S.valmiit && p === 'grace') { L.valmiit++; if ((performance.now() - S.voteStart) / 1000 < streamDelay() + 7) L.varhain++; }
      if (['listen', 'vote'].includes(p) && S.shown && tehty !== q) {
        tehty = q; const ohi = 'abcd'[(S.correct + 1) % 4], oik = 'abcd'[S.correct];
        N.forEach((n, j) => setTimeout(() => __bv.onChat(n.toLowerCase(), n, j < 3 ? ohi : oik), (11 + j) * 1000)); setTimeout(() => juontaja(oik), 9000);
      }
      if (p === 'listen' && !S.eri && tehty === q && S.listened < 30) S.listened = 30; // tavallisten biisien kuuntelu lyhyeksi, jotta testi pysyy alle 90 sekunnin
      if (p === 'listen' && S.listened >= 32) document.getElementById('stopBtn').click();
      if (['listen', 'vote', 'grace'].includes(p) && document.querySelector('.tcol.right')) L.vuoto = 'oikea näkyi ' + p;
      if (p === 'drinking' && juotu !== q) { juotu = q; L.juomat++; N.forEach(n => setTimeout(() => __bv.onChat(n.toLowerCase(), n, '!juotu'), 5000)); }
    }, 100);
  });
  await pg.evaluate(() => [...document.querySelectorAll('#genres button')].find(x => x.dataset.g === 'Pop').click());
  await pg.addStyleTag({ content: '#test{display:none!important}' }); await pg.click('#startBtn');
  const t0 = Date.now(); while (Date.now() - t0 < 75000) { const p = await pg.evaluate(() => __bv.S.phase); if (p === 'end') break; if (p === 'mentions') await pg.keyboard.press('Space'); await pg.waitForTimeout(200); }
  const r = await pg.evaluate(() => ({ L: __L, d: Object.fromEntries(Object.entries(__bv.S.game).map(([k, x]) => [k.toLowerCase(), x.d])), p: __bv.S.phase, vs: JomaVastakkain.tilanne() }));
  const v = r.L.vaihe, tauot = [...new Set(v.filter(x => x[1] === 'drinking').map(x => x[0] + 1))];
  ok(r.p === 'end', 'peli meni loppuun, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s'); ok(tauot + '' === '3,5' && r.L.juomat === 2, 'kaksi juomataukoa: ' + tauot);
  ok(r.L.eri + '' === 'tahti,lyhyt', 'erikoiskierrokset pelattiin: ' + r.L.eri); ok(!r.L.vuoto, 'nopeus oikein kuuntelussa, oikea vastaus ei näy ennen paljastusta ' + (r.L.vuoto || ''));
  ok(r.L.nopeus.every(x => x === 1), 'paljastuksessa normaali nopeus ' + r.L.nopeus); ok(r.L.lyhytT > 4 && r.L.lyhytT < 7, 'Vain 5 sekuntia soi ' + r.L.lyhytT.toFixed(1) + ' s');
  ok(r.L.valmiit > 0 && !r.L.varhain, 'kaikkien vastattua edetään, aikaisintaan viive + 7 s'); ok(r.d.aa1 === 6 && r.d.bb2 === 6 || r.d.aa1 + r.d.bb2 + r.d.cc3 === 19, 'väärin joka kerta: 6 huikkaa (4 + finaalin 2) ' + JSON.stringify(r.d));
  ok(!r.d.dd4 || r.d.dd4 <= 1, 'aina oikein: enintään ottelun yksi'); ok(!errs.length, 'ei JS-virheitä ' + errs.slice(0, 3));
  console.log(`${hyva} ok, ${huono} vikaa`); await b.close(); srv.close(); process.exit(huono ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
