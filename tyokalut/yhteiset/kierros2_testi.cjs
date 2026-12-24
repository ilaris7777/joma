// Studion yhteystilat, peliäänestys, valikko → peli → valikko, chatin siivous, rikkinäiset tilastot, juomapöydän juomat ja !valitus.
// node tyokalut/yhteiset/kierros2_testi.cjs   (noin minuutti; oma palvelin, Twitch ja Kick tekaistu)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
let ok = 0, vikoja = 0; const check = (n, e, x = '') => { e ? ok++ : vikoja++; console.log(e ? '✓' : '✗', n, e ? '' : JSON.stringify(x)); };
const WS = () => { // __ws = avatut yhteydet; w.jumi = kuollut yhteys, jonka sulkeminen ei vahvistu; __est = uusia yhteyksiä ei synny
  window.__ws = [];
  window.WebSocket = class extends EventTarget {
    constructor(u) { super(); this.kick = /pusher/.test(u); this.readyState = 0; __ws.push(this); setTimeout(() => { if (this.readyState) return; if (window.__est) return this.close(); this.readyState = 1; this.onopen?.({}); if (this.kick) this.tule('{"event":"pusher:connection_established"}'); }, 10); }
    send(t) { if (this.kick) { if (/subscribe/.test(t)) { this.kan = 'kick'; this.tule('{"event":"pusher_internal:subscription_succeeded"}'); } return; } const m = /^JOIN #(\S+)/.exec(t); if (m) { this.kan = m[1]; this.tule(`:x 366 a #${m[1]} :End`); } }
    tule(l) { const e = new MessageEvent('message', { data: l }); this.dispatchEvent(e); this.onmessage?.(e); }
    close() { if (this.jumi) { this.readyState = 2; return; } if (this.readyState === 3) return; this.readyState = 3; const e = new Event('close'); this.dispatchEvent(e); this.onclose?.(e); } };
  window.__auki = () => __ws.filter(w => w.kan && !w.kick && w.readyState === 1).pop();
  window.__sano = (u, t, tags = '') => __auki().tule(`@display-name=${u}${tags} :${u.toLowerCase()}!a@b PRIVMSG #${__auki().kan} :${t}`);
};
const kan = c => ({ joma_kanava: { c, t: Date.now() } });
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
  const sivu = async (url, ls = {}, kello) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 } }); if (kello) await c.clock.install();
    await c.route(u => !u.href.startsWith(base), r => /kick\.com\/api/.test(r.request().url()) ? r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"chatroom":{"id":5},"user_id":9}' }) : r.abort());
    await c.addInitScript(WS); await c.addInitScript(o => { if (sessionStorage.t) return; sessionStorage.t = 1; for (const [k, v] of Object.entries(o)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, { joma_valikko_intro: '0', ...ls });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(base + url); if (!kello) await p.waitForTimeout(400); return p; };
  const loppu = async (p, n) => { check('ei JS-virheitä (' + n + ')', !p.errs.length, p.errs); await p.context().close(); };

  { const p = await sivu('index.html', kan('ilaris')), t = id => p.evaluate(i => { const e = document.getElementById(i); return e.hidden ? '' : e.textContent; }, id), aanet = () => p.evaluate(() => [...document.querySelectorAll('.votes b')].map(b => b.textContent).join(''));
    await p.evaluate(() => { __sano('A', '3!'); __sano('B', 'wiki visa'); __sano('C', '3'); __sano('D', '2'); });
    check('äänet: huutomerkki ja välilyönti kelpaavat, tasatilanne arvotaan', /Tasan/.test(await t('voteGo')) && /Wiki-visa \/ Ristinolla/.test(await t('voteGo')) && await aanet() === '0220000', await aanet());
    await p.evaluate(() => { Studio.toggle(true); JomaChat.setAccount('ilaris', 'kick', ''); Chat.connect('ilaris'); }); await p.waitForTimeout(150);
    check('chat-tilin vaihto säilyttää äänet', await aanet() === '0220000' && /Tasan/.test(await t('voteGo')) && /Twitch-chattiin/.test(await t('stStatus')), await t('stStatus'));
    await p.fill('#channel', '!'); await p.keyboard.press('Enter'); check('virheellinen nimi neuvotaan', /Kirjoita kanavan nimi/.test(await t('stStatus')));
    await p.fill('#channel', 'ilaris'); await p.keyboard.press('Enter'); check('neuvo poistuu, kun nimi on kunnossa', /^Yhdistetty/.test(await t('stStatus')), await t('stStatus'));
    let n = await p.evaluate(() => { __est = true; __auki().close(); __est = false; const n = __ws.length; Chat.connect(); return __ws.length - n; }); await p.waitForTimeout(150);
    check('Yhdistä avaa katkenneen yhteyden heti', n === 1 && /^Live/.test(await t('lvState')), n);
    check('Ristinollan asetuksissa on viive', await p.evaluate(() => { Areena.select(2); return /Viive 8 s/.test(document.getElementById('pnCfg').textContent); }));
    await loppu(p, 'valikko'); }

  { const p = await sivu('index.html', kan('ilaris'), true); await p.clock.runFor(1000); // kuollut yhteys: vahtikoira avaa uuden odottamatta sulkemisen vahvistusta
    await p.evaluate(() => { __auki().jumi = true; }); await p.clock.runFor(95e3);
    check('hiljaa kuollut Twitch-yhteys korvataan uudella', await p.evaluate(() => !!__auki() && document.getElementById('lvState').textContent === 'Live')); await loppu(p, 'kuollut yhteys'); }

  { const p = await sivu('index.html', kan('ilaris')); await p.evaluate(() => __sano('Matti', '!juoma lonkero')); // valikko → peli → valikko → toinen peli
    for (const g of ['hinta', 'biisivisa', 'ristinolla', 'labyrintti', 'wikivisa', 'zoomikuva', 'nirmopelit']) {
      await p.evaluate(g => Areena.go(Areena.cards.findIndex(c => c.dataset.g === g)), g); await p.waitForURL('**/' + g + '.html'); await p.waitForTimeout(300);
      const r = await p.evaluate(() => ({ ch: document.getElementById('channel')?.value, pick: JomaKausi.lue().ilaris.picks.matti?.d })); check(g + ': kanava ja juoma seuraavat mukana', r.ch === 'ilaris' && r.pick === 'Lonkero', r);
      await p.click('#jbar .jb-menu'); await p.waitForURL('**/index.html'); await p.waitForTimeout(300);
      check(g + ' → valikko: chat palaa, viimeksi pelattu valittuna', await p.evaluate(g => document.getElementById('lvState').textContent === 'Live' && Areena.cards[Areena.sel()].dataset.g === g, g)); }
    await loppu(p, 'kierros peleissä'); }

  const nyt = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 7), hyva = { lp: 10, a: 1, c: 1, g: { hinta: 10 }, n: { [nyt + '-01']: 10 } };
  for (const [n, c] of Object.entries({ 'null-rivi': { all: { A: null }, kausi: { [nyt]: { A: null, B: hyva } } }, 'puuttuva g': { kausi: { [nyt]: { A: { lp: 5 }, B: hyva } } }, 'luku tekstinä': { all: { A: { d: '3' } }, kausi: { [nyt]: { A: { lp: '5' }, B: hyva } } }, 'väärät tyypit': { all: 'x', nights: 7, played: {}, games: { hinta: null }, kausi: [], picks: { x: null } }, 'kanava tekstinä': 'x' })) {
    const p = await sivu('hinta.html?testi&kanava=ilaris', { juomapelit_v1: { ilaris: c } });
    const r = await p.evaluate(() => { try { S.channel = 'ilaris'; record([{ name: 'A', p: 5, d: 1, a: 1, c: 1 }]); recordKip('A', 3); const c = JomaKausi.lue().ilaris; return [c.all.A.d, JomaKausi.taulukko('ilaris').find(r => r.name === 'A')?.lp, c.games.hinta.all.A.p]; } catch (e) { return e.message; } });
    check('rikkinäinen tilasto (' + n + '): kierros tallentuu', r[0] >= 1 && r[1] >= 11 && r[2] === 5, r); await loppu(p, n); }

  { const p = await sivu('hinta.html?testi&viive=6&kanava=ilaris');
    const r = await p.evaluate(async () => { const saatu = []; JomaChat.open('ilaris', { chat: (u, n, t) => saatu.push(t) }); await new Promise(r => setTimeout(r, 200)); JomaDuel.esta = () => true;
      for (const t of ['@Liisa-K, b', '@Äijä b', '@リサ b', 'b\u2028', '@matti.m @x b']) __sano('Matti', t); return saatu; });
    check('mainittu nimi ja erikoismerkit eivät hukkaa vastausta', r.length === 5 && r.every(t => t === 'b'), r);
    for (const n of [1, 7, 30, 60]) { const r = await p.evaluate(n => { const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:52px 0 0;z-index:99999;display:grid'; document.body.append(h); const t = JomaBaari.create(h); t.el.style.height = '100%';
        const L = [...Array(n)].map((_, i) => ({ id: 'u' + i, name: 'K' + i, drink: i % 3 ? '' : 'lonkero' })), J = () => t.poyta.tieto().people.map(p => p.drinkId); t.set(L, { round: 4 }); const a = J(), i = n > 1 ? 1 : 0;
        L[i] = { ...L[i], drink: 'mojito' }; t.update(L); const m = J().filter((x, k) => x !== a[k]).length; L[0] = { ...L[0], done: true }; t.update(L); t.update([...L, { id: 'uusi', name: 'Uusi' }]); const b = J(), siirtyi = b.filter((x, k) => k < n && k !== i && x !== a[k]).length, d = t.poyta.tieto().people.filter(p => p.done).length; t.destroy(); h.remove(); return [m, siirtyi, d, b.length]; }, n);
      check(`juomapöytä ${n}: yhden !juoma ei vaihda muiden laseja`, r[0] === 1 && r[1] === 0 && r[2] === 1 && r[3] === n + 1, r); }
    const d = await p.evaluate(async () => { const D = JomaDuel, S = D.state(); let est = true; D.esta = () => est; for (const u of ['a', 'b', 'c']) D.chat('duelli', u, u, 'moi'); D.chat('duelli', 'a', 'a', '!valitus'); D.chat('duelli', 'b', 'b', '!valitus');
      const o = [S.phase]; est = false; await new Promise(r => setTimeout(r, 400)); o.push(S.phase); document.querySelector('#jdOv [data-a=later]').click(); est = true; document.getElementById('jdChip').click(); o.push(S.d.odota); est = false; await new Promise(r => setTimeout(r, 400)); o.push(S.phase);
      document.querySelector('#jdOv [data-a=start]').click(); const u = S.d.u; D.chat('duelli', u, u, '7'); o.push(S.d.chal); S.d.t0 -= 31e3; S.d.end = Date.now() - 1; await new Promise(r => setTimeout(r, 250)); o.push(document.getElementById('jdSec').textContent, S.phase);
      D.chat('duelli', 'duelli', 'duelli', '5'); D.chat('duelli', u, u, '−12'); o.push(S.d.host, S.d.chal); await new Promise(r => setTimeout(r, 250)); o.push(S.phase); return o; });
    check('!valitus: odottaa kierroksen, viivevara haastajalle, ei juontajalle', JSON.stringify(d) === JSON.stringify(['later', 'ready', true, 'ready', null, 'Odotetaan haastajaa…', 'q', null, -12, 'res']), d);
    await loppu(p, 'peli'); }
  await b.close(); srv.close(); console.log(`${ok} ok, ${vikoja} virhettä`); process.exit(vikoja ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
