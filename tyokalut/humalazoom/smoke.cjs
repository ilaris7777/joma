// Humalazoomin savutesti: 3 kuvan sarja, Commonsin kuvat korvataan paikallisella kuvalla.
// Aja repojuuresta: node tyokalut/humalazoom/smoke.cjs [taso]   (kuvakaappaukset /tmp/hz_*.png)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVA = fs.readFileSync(path.join(ROOT, 'kuvat/labyrintti/aloitus.webp')), TASO = process.argv[2] || '3';
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const port = srv.address().port, b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = [];
  await pg.route(u => !u.href.startsWith('http://localhost'), r => /wikimedia\.org|s-cloud\.fi/.test(r.request().url()) ? r.fulfill({ body: KUVA, contentType: 'image/webp', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort());
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://localhost:${port}/nirmopelit.html?testi&nopea=2&kanava=ilaris&aika=20&taso=${TASO}&erikois=0&tauko=1&kohde=Kettu,Halavattulaisen punainen,Suola`);
  await pg.screenshot({ path: '/tmp/hz_connect.png' });
  await pg.evaluate(() => { document.getElementById('setDelay').value = '0'; HZ.connect(); }); await pg.screenshot({ path: '/tmp/hz_pick.png' }); await pg.evaluate(() => { HZ.advance(); ['ilaris', 'Matti', 'Liisa', 'Pekka', 'Sanna'].forEach(u => HZ.chat(u, 'moi')); });
  const ph = () => pg.evaluate(() => HZ.S.phase), wait = async (f, ms = 30000) => { const t = Date.now(); while (!(await f())) { if (Date.now() - t > ms) throw new Error('aikakatkaisu, vaihe ' + await ph()); await pg.waitForTimeout(100); } };
  await pg.screenshot({ path: '/tmp/hz_lobby.png' }); await pg.evaluate(() => HZ.S.phase === 'lobby' || HZ.advance());
  await pg.evaluate(() => HZ.advance());
  await wait(async () => await ph() === 'play');
  const kello = ms => pg.evaluate(ms => { if (HZ.S.phase === 'play') HZ.S.t0 = performance.now() - ms; }, ms); // hidas kuvakaappaus kuormitetulla koneella ei saa kuluttaa kuvan aikaa loppuun
  for (const ms of [300, 1500, 2500]) { await pg.waitForTimeout(ms); await pg.screenshot({ path: `/tmp/hz_play_${ms}.png` }); await kello(ms); }
  await pg.evaluate(() => { HZ.chat('Pekka', 'kettu'); HZ.chat('Matti', '!kippis'); HZ.chat('Matti', 'susi'); HZ.chat('Sanna', 'mitä ihmettä'); HZ.chat('Pekka', 'ilves'); });
  await wait(async () => await pg.evaluate(() => HZ.S.shown >= 2));
  await pg.evaluate(() => { const S = HZ.S; HZ.chat('Liisa', 'ABCD'[S.correct]); HZ.chat('Sanna', 'ABCD'[(S.correct + 1) % 2]); HZ.chat('Sanna', 'c'); });
  await pg.screenshot({ path: '/tmp/hz_opts.png' });
  await wait(async () => await ph() === 'reveal');
  await pg.waitForTimeout(1400); await pg.screenshot({ path: '/tmp/hz_reveal.png' });
  console.log('kuva 1:', await pg.evaluate(() => JSON.stringify({ opts: HZ.S.opts, ans: [...HZ.S.ans.values()].map(a => [a.name, a.kind, a.ok, a.pts]), drink: [...HZ.S.owe.values()].map(d => d.name) })));
  await wait(async () => await ph() === 'bar');
  await pg.waitForTimeout(2500); await pg.evaluate(() => { HZ.chat('Matti', '!juotu'); HZ.chat('Sanna', 'juotu'); });
  await pg.waitForTimeout(800); await pg.screenshot({ path: '/tmp/hz_bar.png' });
  await wait(async () => await pg.evaluate(() => HZ.S.round === 1 && HZ.S.phase === 'play'));
  console.log('kuva 2 alkoi itsestään');
  await pg.evaluate(() => { HZ.chat('ilaris', 'halavattulaisen punainen'); HZ.chat('Liisa', 'oltermanni'); });
  await pg.waitForTimeout(3000); await pg.screenshot({ path: '/tmp/hz_play2.png' });
  await wait(async () => await ph() === 'reveal');
  console.log('kuva 2:', await pg.evaluate(() => JSON.stringify({ opts: HZ.S.opts, ans: [...HZ.S.ans.values()].map(a => [a.name, a.kind, a.ok, a.pts]) })));
  await wait(async () => await pg.evaluate(() => HZ.S.round === 2 && HZ.S.phase === 'play'), 40000);
  await pg.evaluate(() => { HZ.chat('Matti', 'suola'); });
  await wait(async () => await pg.evaluate(() => HZ.S.shown >= 1));
  await pg.screenshot({ path: '/tmp/hz_play3.png' });
  console.log('kuva 3 vaihtoehdot:', await pg.evaluate(() => HZ.S.opts.join(' / ')));
  await pg.evaluate(() => HZ.advance());
  await wait(async () => await ph() === 'end', 40000);
  await pg.waitForTimeout(800); await pg.screenshot({ path: '/tmp/hz_end.png' });
  console.log('loppu:', await pg.evaluate(() => document.querySelector('#boards table')?.innerText.replace(/\s+/g, ' ')));
  console.log(errs.length ? 'JS-virheet: ' + errs.join(' | ') : 'ei JS-virheitä');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
