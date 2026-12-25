// Äänitasojen testi (2026-12-24): musiikki ei hypi, häivytykset valmistuvat ajallaan ja musiikki väistyy Nirmon puheen alta.
// YouTube on korvattu tynkällä, joka kirjaa jokaisen voimakkuuden. node tyokalut/yhteiset/aani_testi.cjs   (alle 90 s)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), K = 3;
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png' };
const MOCK = `window.YT={Player:function(el,cfg){const s=this;let t=0,st=-1,v=50,m=false,vid=cfg.videoId;const L=window.__aani??=[];
const tila=x=>{if(st===x)return;st=x;cfg.events.onStateChange?.({data:x,target:s})};window.__soitin=s;window.__latausviive??=300;
s.getCurrentTime=()=>t;s.getDuration=()=>200;s.getPlayerState=()=>st;s.getVolume=()=>v;s.isMuted=()=>m;s.mute=()=>{m=true};s.unMute=()=>{m=false};
s.setVolume=x=>{v=x;L.push([performance.now(),window.__bv?.S.phase,x,st===1&&!m])};s.playVideo=()=>{setTimeout(()=>tila(1),window.__latausviive)};s.pauseVideo=()=>tila(2);s.stopVideo=()=>tila(5);s.seekTo=x=>{t=x};
s.loadVideoById=i=>{vid=i.videoId||i;t=0;tila(-1);setTimeout(()=>tila(1),window.__latausviive)};s.getVideoData=()=>({video_id:vid});
setInterval(()=>{if(st===1)t+=.25},250);setTimeout(()=>cfg.events.onReady({target:s}),100);}};setTimeout(()=>window.onYouTubeIframeAPIReady(),50);`;
let ok = 0, fail = 0;
const check = (n, c, x = '') => { c ? ok++ : fail++; console.log(c ? '✓' : '✗', n, x); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(k => { window.__nirmoTest = true; const st = setTimeout.bind(window), si = setInterval.bind(window), pn = performance.now.bind(performance), dn = Date.now.bind(Date), d0 = dn();
    window.setTimeout = (f, d, ...a) => st(f, (d || 0) / k, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / k, ...a); performance.now = () => pn() * k; Date.now = () => d0 + (dn() - d0) * k; }, K);
  await pg.route(u => !u.href.startsWith(base), r => r.request().url().includes('iframe_api') ? r.fulfill({ body: MOCK, contentType: 'text/javascript' }) : r.abort());
  await pg.goto(base + 'biisivisa.html?testi'); await pg.waitForTimeout(700);
  await pg.click('#testBtn'); await pg.waitForTimeout(200); await pg.click('[data-g="Pop"]');
  await pg.evaluate(() => { JomaVol.set(100, false); document.getElementById('bots').value = 0; });
  await pg.click('#startBtn');
  const vaihe = (v, ms = 40000) => pg.waitForFunction(v => v.includes(window.__bv.S.phase), v, { timeout: ms, polling: 30 });
  await vaihe(['countdown']); await pg.evaluate(() => { window.__latausviive = 6000; }); // biisi alkaa vasta 6 s laskennan jälkeen
  await pg.evaluate(() => { const S = window.__soitin; S.pauseVideo(); });
  await vaihe(['listen']);
  await pg.waitForFunction(() => window.__soitin.getPlayerState() === 1, null, { polling: 30 });
  const alku = await pg.evaluate(() => __aani.at(-1)[2]); await pg.waitForTimeout(3000 / K);
  check('hidas lataus: biisi alkaa hiljaa ja nousee', alku < 30 && await pg.evaluate(() => __aani.at(-1)[2]) === 100, 'alussa ' + alku);
  // puhe: musiikki väistyy ja palaa
  await pg.evaluate(() => { window.__latausviive = 300; JomaVol.vaimenna(true); }); await pg.waitForTimeout(700 / K);
  const v1 = await pg.evaluate(() => __aani.at(-1)[2]);
  await pg.evaluate(() => JomaVol.vaimenna(false)); await pg.waitForTimeout(1500 / K);
  const v2 = await pg.evaluate(() => __aani.at(-1)[2]);
  check('puheen aikana musiikki 40 %, sitten takaisin', v1 === 40 && v2 === 100, v1 + ' → ' + v2);
  await pg.evaluate(() => { const S = window.__bv.S; S.listened = 60; });
  await vaihe(['fade']); const f0 = await pg.evaluate(() => performance.now()); await vaihe(['vote', 'grace', 'counting']); const f1 = await pg.evaluate(() => performance.now());
  check('STOP-häivytys noin 5 s', f1 - f0 > 4000 && f1 - f0 < 7000, Math.round(f1 - f0) + ' ms');
  await pg.evaluate(() => { const S = window.__bv.S; S.total = S.qi + 1; }); // viimeinen biisi: juomatauko tulee heti
  await vaihe(['drinking'], 60000); await vaihe(['drinkdone'], 30000);
  await pg.waitForTimeout(1500 / K); const j = await pg.evaluate(() => [__soitin.getVolume(), __soitin.getPlayerState()]);
  check('juomisen jälkeen musiikki jatkuu hiljaa', j[0] === 35 && j[1] === 1, j.join(' / '));
  const L = await pg.evaluate(() => __aani);
  let max = 0, missa = ''; for (let i = 1; i < L.length; i++) { const [t0, , a, soi0] = L[i - 1], [t1, ph, v, soi] = L[i]; if (!soi || !soi0 || t1 - t0 > 90) continue; const d = Math.abs(v - a); if (d > max) { max = d; missa = `${ph} ${a} → ${v}`; } }
  check('voimakkuus ei hyppää kuuluvasti yhdellä askeleella', max <= 30, `suurin ${max} (${missa})`);
  // pieni pääsäädin: taustamusiikki kuuluu yhä
  await pg.evaluate(() => { JomaVol.set(20, false); __soitin.setVolume(14); }); const p = await pg.evaluate(() => __aani.at(-1)[2]);
  await pg.evaluate(() => JomaVol.set(20, true)); const m = await pg.evaluate(() => __aani.at(-1)[2]);
  check('säädin 20 %: tausta ei katoa, mykistys hiljentää', p >= 1 && m === 0, p + ' / ' + m);
  check('ei JS-virheitä', !errs.length, errs.join(' | '));
  await b.close(); srv.close(); console.log(`${ok} ok, ${fail} virhettä`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
