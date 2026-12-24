// Biisivisan YouTube-mainokset (Ilari 2026-12-24): mainos näkyy ja on klikattavissa, lähtölaskenta ja kuunteluaika odottavat, biisi ei vaihdu.
// node tyokalut/yhteiset/mainos_testi.cjs [kuvakansio]     (YouTube korvattu; mainos = tila -1 ja aika etenee, kuten mitattu 2026-12-24)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVAT = process.argv[2], NOPEUS = 4;
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
// __ad = seuraavan latauksen mainoksen pituus (s), __jumi = lataus ei etene lainkaan
const MOCK = `window.__loads=[];window.YT={Player:function(el,cfg){let t=0,state=-1,vid,ad=0,at=0;const self=this,set=s=>{state=s;cfg.events.onStateChange?.({data:s,target:self})};
const box=document.getElementById(el),f=document.createElement('iframe');f.id=el;box.replaceWith(f);
const load=id=>{vid=id;t=0;at=0;ad=window.__ad||0;__loads.push(el+':'+id);state=-1;if(!ad&&!window.__jumi)set(1)};
this.getCurrentTime=()=>ad?at:t;this.getDuration=()=>200;this.getPlayerState=()=>state;this.setVolume=()=>{};this.getVolume=()=>50;this.mute=()=>{};this.unMute=()=>{};this.stopVideo=()=>{};this.pauseVideo=()=>{state=2};
this.playVideo=()=>{if(!ad&&!window.__jumi)state=1};this.seekTo=x=>{if(!ad)t=x};this.loadVideoById=x=>load(x.videoId||x);this.getVideoData=()=>({video_id:vid});
window['__p_'+el]={katko:s=>{ad=s;at=0;state=-1}};
setInterval(()=>{if(ad){at+=.1;if(at>=ad){ad=0;set(1)}}else if(state===1)t+=.1},100);load(cfg.videoId);setTimeout(()=>cfg.events.onReady({target:self}),100)}};setTimeout(()=>onYouTubeIframeAPIReady(),50);`;
let ok = 0, fail = 0;
const check = (n, c, x = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, x); };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYYPIT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(k => { const st = setTimeout.bind(window), si = setInterval.bind(window), pn = performance.now.bind(performance);
    window.setTimeout = (f, d, ...a) => st(f, (d || 0) / k, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / k, ...a); performance.now = () => pn() * k; }, NOPEUS);
  await ctx.route(u => !u.href.startsWith(base), r => r.request().url().includes('iframe_api') ? r.fulfill({ body: MOCK, contentType: 'text/javascript' }) : r.abort());
  const odota = (f, a) => pg.waitForFunction(f, a, { timeout: 40000, polling: 20 });
  const lepo = s => pg.waitForTimeout(s * 1000 / NOPEUS);
  const tila = () => pg.evaluate(() => { const b = document.getElementById('ytBox'), c = getComputedStyle(b), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.right - 40, r.bottom - 30);
    return { vaihe: __bv.S.phase, l: __bv.S.listened, id: __bv.S.song?.id, op: +c.opacity, w: r.width, h: r.height, sis: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, klik: e?.tagName === 'IFRAME' }; });
  const kuva = async n => { if (KUVAT) await pg.screenshot({ path: path.join(KUVAT, n + '.png') }); };
  const uusi = ad => pg.evaluate(ad => { window.__ad = ad; __bv.S.timers.forEach(clearInterval); loadSong(); window.__ad = 0; }, ad);

  await pg.goto(base + 'biisivisa.html?testi'); await pg.click('#testBtn');
  for (const g of ['Rock', 'Metal', 'EDM', 'Pop']) await pg.click(`[data-g="${g}"]`);
  await lepo(3); check('genrejen selailu lataa vain yhden esikuuntelun', await pg.evaluate(() => __loads.length) === 1);
  await pg.evaluate(() => { document.getElementById('bots').value = 0; window.__ad = 45; }); await pg.click('#startBtn'); await odota(() => __bv.S.phase === 'intro'); await lepo(1.5);
  let t = await tila(); const id = t.id; await pg.evaluate(() => { window.__ad = 0; });
  await pg.addStyleTag({ content: '#test{display:none!important}' }); t = await tila(); // testirivi ei näy pelaajille
  check('mainos näkyy jo kysymyksen alkuruudussa', t.op === 1 && t.sis && t.h >= 200, JSON.stringify(t)); check('Ohita-nappia voi klikata', t.klik); await kuva('1-intro');
  for (const [w, h] of [[1920, 1080], [800, 700], [390, 844]]) { await pg.setViewportSize({ width: w, height: h }); await lepo(.5); t = await tila();
    check(`mainos mahtuu ${w}x${h}`, t.sis && t.klik && t.h >= 200, JSON.stringify(t)); await kuva('koko-' + w); }
  await pg.setViewportSize({ width: 1280, height: 720 }); await lepo(33); t = await tila();
  check('45 s mainos: peli odottaa, kello seisoo, sama biisi', t.vaihe === 'countdown' && t.l === 0 && t.id === id && t.op === 1, JSON.stringify(t)); await kuva('2-odotus');
  await odota(() => !document.getElementById('ytBox').classList.contains('ad')); t = await tila();
  check('mainoksen loputtua soitin piiloon heti', t.op === 0, 'opacity ' + t.op);
  await odota(() => document.querySelector('#ov.count .num')?.textContent === '3'); check('sitten lähtölaskenta 3-2-1', true); await kuva('3-laskenta');
  await odota(() => __bv.S.listened > 10); t = await tila(); check('biisi soi, video piilossa, sama biisi', t.op === 0 && t.id === id);

  await pg.evaluate(() => __p_yt.katko(30)); await lepo(2); const l0 = (await tila()).l; await lepo(24); t = await tila();
  check('mainos kesken biisin: näkyy, kello seisoo, biisi ei vaihdu', t.op === 1 && t.klik && t.l === l0 && t.id === id && t.vaihe === 'listen', JSON.stringify(t)); await kuva('4-kesken');
  await odota(l => __bv.S.listened > l + 2, l0); t = await tila(); check('kuuntelu jatkuu mainoksen jälkeen', t.op === 0 && t.vaihe === 'listen');

  await uusi(0); await odota(() => __bv.S.phase === 'listen' && __bv.S.listened > 1); check('ilman mainosta kaikki kuten ennen', (await tila()).op === 0);
  await pg.evaluate(() => { window.__jumi = 1; }); await uusi(0); const j = (await tila()).id; await odota(() => __bv.S.phase === 'listen'); await pg.evaluate(() => { window.__jumi = 1; });
  await odota(x => __bv.S.song.id !== x, j); check('oikea jumi vaihtaa biisin edelleen', true);
  check('ei JS-virheitä', !errs.length, errs.join(' | '));
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
