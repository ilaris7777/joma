// Zoomikuvan savutesti: 3 kuvan sarja nopeutettuna, Commonsin kuvat korvataan paikallisella kuvalla.
// Aja repojuuresta: node tyokalut/zoomikuva/smoke.cjs   (kuvakaappaukset /tmp/zk_*.png)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), KUVA = fs.readFileSync(path.join(ROOT, 'kuvat/labyrintti/aloitus.webp'));
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const port = srv.address().port, b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = [];
  await pg.route(u => !u.href.startsWith('http://localhost'), r => r.request().url().includes('commons.wikimedia.org') ? r.fulfill({ body: KUVA, contentType: 'image/webp', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort());
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://localhost:${port}/zoomikuva.html?testi&nopea=4&kanava=ilaris&aika=20&kohde=Eiffel-torni,kissa,Suomi`);
  await pg.evaluate(() => { document.getElementById('setDelay').value = '0'; ZK.connect(); ['ilaris', 'Matti', 'Liisa', 'Pekka'].forEach(u => ZK.chat(u, 'moi')); });
  const ph = () => pg.evaluate(() => ZK.S.phase), wait = async (f, ms = 20000) => { const t = Date.now(); while (!(await f())) { if (Date.now() - t > ms) throw new Error('aikakatkaisu, vaihe ' + await ph()); await pg.waitForTimeout(100); } };
  await pg.screenshot({ path: '/tmp/zk_lobby.png' });
  await pg.evaluate(() => ZK.advance());
  await wait(async () => await ph() === 'play');
  await pg.waitForTimeout(400); await pg.screenshot({ path: '/tmp/zk_play.png' });
  await pg.evaluate(() => { ZK.chat('Pekka', 'torni'); ZK.chat('Matti', 'eifeltorni'); ZK.chat('Liisa', 'Eiffel torni'); ZK.chat('Pekka', 'big ben'); });
  await pg.waitForTimeout(300); await pg.screenshot({ path: '/tmp/zk_right.png' });
  await wait(async () => await ph() === 'reveal');
  await pg.waitForTimeout(500); await pg.screenshot({ path: '/tmp/zk_reveal.png' });
  console.log('kuva 1:', await pg.evaluate(() => JSON.stringify({ right: ZK.S.right.map(r => [r.name, r.pts]), drink: ZK.S.drinkers.map(d => d.name) })));
  await wait(async () => await ph() === 'bar');
  await pg.waitForTimeout(1500); await pg.evaluate(() => ZK.chat('Pekka', '!juotu'));
  await pg.waitForTimeout(800); await pg.screenshot({ path: '/tmp/zk_bar.png' });
  await wait(async () => await pg.evaluate(() => ZK.S.round === 1 && ZK.S.phase === 'play'));
  console.log('kuva 2 alkoi itsestään');
  await pg.evaluate(() => { ZK.chat('ilaris', 'kissa'); ZK.chat('Liisa', 'kisa'); });
  await wait(async () => await ph() === 'reveal');
  await pg.waitForTimeout(600); await pg.screenshot({ path: '/tmp/zk_reveal2.png' });
  console.log('kuva 2:', await pg.evaluate(() => JSON.stringify({ right: ZK.S.right.map(r => [r.name, r.pts]), drink: ZK.S.drinkers.length })));
  await wait(async () => await pg.evaluate(() => ZK.S.round === 2 && ZK.S.phase === 'play'));
  await pg.evaluate(() => { ZK.chat('Matti', 'suomen lippu'); ZK.chat('Liisa', 'ruotsi'); });
  await wait(async () => await ph() === 'end', 40000);
  await pg.waitForTimeout(800); await pg.screenshot({ path: '/tmp/zk_end.png' });
  console.log('loppu:', await pg.evaluate(() => document.querySelector('#boards table')?.innerText.replace(/\s+/g, ' ')));
  console.log(errs.length ? 'JS-virheet: ' + errs.join(' | ') : 'ei JS-virheitä');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
