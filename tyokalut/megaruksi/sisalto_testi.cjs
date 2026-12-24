/* Megaruksin sisältötesti selaimessa: uudet ruudut, chatin tapahtumat, tsemppi, teemat ja kokonaiset matsit 0, 1, 20 ja 50 katsojalla.
   node tyokalut/megaruksi/sisalto_testi.cjs [kuvakansio]   (kello kulkee 5-kertaisena) */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), KUVAT = process.argv[2] || '';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let hyv = 0, huono = 0; const ok = (e, n, x = '') => { e ? hyv++ : huono++; console.log(e ? 'ok ' : 'VIRHE', n, e ? '' : JSON.stringify(x)); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const b = await chromium.launch({ args: ['--disable-gpu'] }), pg = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(u => u.hostname !== 'localhost', r => r.abort());
  await pg.addInitScript(k => { const st = setTimeout.bind(window), si = setInterval.bind(window), pn = performance.now.bind(performance), ra = requestAnimationFrame.bind(window); window.setTimeout = (f, d, ...a) => st(f, (d || 0) / k, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / k, ...a); performance.now = () => pn() * k; window.requestAnimationFrame = f => ra(() => f(pn() * k)); }, 5);
  await pg.goto(`http://localhost:${srv.address().port}/megaruksi.html?testi&viive=8`);
  await pg.evaluate(() => { document.getElementById('channel').value = 'ilaris'; MR.connect(); for (const [u, t] of [['ilaris', 1], ['Bb', 2], ['Cc', 1], ['Dd', 2]]) MR.chat(u, '!pelaa' + t); MR.advance(); for (let i = 0; i < 20; i++) MR.chat('K' + i, String(i % 2 + 1)); startMatch();
    // apurit: tyhjä lauta (kaikki yksittäisiä Kolikoita) ja valitut merkit
    window.tyhja = (m = {}, e = {}) => { const P = []; for (let k = 0; k < 400; k++) { P.push({ id: k, kind: 'one', cells: [k], owner: 0, q: [0, 0, 0, 0], e: 'Ko', d: 0 }); S.cellP[k] = k; } S.pieces = P; const c = n => parseCell(n).k; for (const n in m) P[c(n)].owner = m[n]; for (const n in e) P[c(n)].e = e[n]; S.reserved = new Map(); S.lastMove = null; S.choiceQ = []; S.choice = null; S.valissa = 0; S.odottaa = null; S.tap = null; S.tapSeur = 999; S.ended = false; S.fog = 0; S.T = [newTeam(0), newTeam(1)]; S.ti = 0; S.turnNo = 0; S.siirrot = [[], []]; S.T.forEach(T => { T.chatValmis = 0; T.chatMerkit = 0; T.xp = 0; T.cls = 'varas'; }); $('choice').classList.add('hidden'); S.turnId++; beginTurn(); };
    window.om = n => P(parseCell(n).k).owner; });
  const r = f => pg.evaluate(f), txt = () => r(() => document.getElementById('feed').textContent);
  // ruudut
  let v = await r(() => { tyhja({ c3: 1 }, { h8: 'Mg' }); MR.chat('ilaris', 'h8'); return [om('c3'), om('g7'), S.T[0].xp]; }); ok(v[0] === 0 && v[1] === 1, 'Magneetti vetää oman merkin viereen', [v, await txt()]);
  v = await r(() => { tyhja({ g7: 2, h7: 1 }, { h8: 'Py' }); MR.chat('ilaris', 'h8'); return [om('g7'), om('h7'), om('i7')]; }); ok(v + '' === '0,2,1', 'Pyörre kiertää merkit myötäpäivään', v);
  v = await r(() => { tyhja({ l8: 2 }, { h8: 'Is' }); MR.chat('ilaris', 'h8'); return om('l8'); }); ok(v === 0, 'Isku osuu nuolen suunnassa 4 ruudun päähän', v);
  for (const e of ['Is', 'To', 'Rä', 'Kä', 'Mg', 'Py']) { v = await pg.evaluate(e => { tyhja({}, { h8: e }); MR.chat('ilaris', 'h8'); return [S.T[0].xp, document.getElementById('feed').textContent]; }, e); ok(v[0] >= 2 && /\+\d XP/.test(v[1]), e + ' ilman kohdetta antaa XP:tä', v); }
  for (const e of ['Ha', 'Va', 'Kv', 'Si']) { v = await pg.evaluate(e => { tyhja({ i8: 1 }, { h8: e }); MR.chat('ilaris', 'h8'); return S.vaik.cells.length; }, e); ok(v === 1, e + ' kääntyy vapaaseen suuntaan, kun nuolen ruutu on varattu', v); }
  const vuorot = async n => { const t0 = Date.now(); for (;;) { const s = await r(() => { if (!S.valissa && !S.choice && !S.ended) { const vapaa = S.pieces.find(p => p.id > 340 && isEmpty(p) && !p.siemen && !varattu(p, curTeam()) && (p.id + Math.floor(p.id / 20) * 2) % 5 === 0); MR.chat(MR.curPlayer(), MR.cname(vapaa.id)); } return S.turnNo; }); if (s >= n && !await r(() => S.valissa) || Date.now() - t0 > 9000) return; await pg.waitForTimeout(80); } };
  await r(() => { tyhja({}, { h8: 'Si' }); MR.chat('ilaris', 'h8'); }); v = await r(() => om('i8')); await vuorot(4); ok(v === 0 && await r(() => om('i8')) === 1, 'Siemen kasvaa omaksi merkiksi 3 vuorossa');
  await r(() => { tyhja({}, { h8: 'Si' }); MR.chat('ilaris', 'h8'); MR.chat('Bb', 'i8'); }); await vuorot(4); ok(await r(() => om('i8')) === 2, 'Siemenen voi tukkia valtaamalla ruudun');
  await r(() => { tyhja({ g7: 2, i9: 2, l12: 2 }, { h8: 'Ap' }); MR.chat('ilaris', 'h8'); }); await vuorot(4); v = await r(() => [om('g7'), om('i9'), om('l12'), om('h8')]); ok(v + '' === '0,0,2,1', 'Aikapommi vie viereiset vastustajat, ei kaukaisia eikä itseään', v);
  await r(() => { tyhja({}, { h8: 'Ki' }); MR.chat('ilaris', 'h8'); const o = MR.curPlayer(); S.valissa = 1; MR.chat(o, 'a1'); window.__o = [o, om('a1')]; vuoronJalkeen(() => beginTurn()); }); ok(await r(() => __o[1] === 0 && om('a1') === 2), 'Kesken tapahtuman kirjoitettu siirto ei huku');
  // tapahtumat
  for (const l of await r(() => TAPAHTUMAT.map(t => t.l))) {
    v = await pg.evaluate(l => { tyhja({ h8: 1, i8: 1, j9: 2, k9: 2 }); S.siirrot = [[{ id: 147, q: -1 }], [{ id: 170, q: -1 }]]; S.turnNo = 5; const t = TAPAHTUMAT.find(t => t.l === l), en = JSON.stringify(S.pieces.map(p => [p.owner, p.e, p.kind, p.aarre])); const [x, c] = t.f(0); vaikutus('chat', null, x, c); drawAll(); return [en !== JSON.stringify(S.pieces.map(p => [p.owner, p.e, p.kind, p.aarre])) || S.fog > 5 || S.effects.gold > 5, x, $('feed').scrollWidth <= innerWidth - 560]; }, l);
    ok(v[0] && v[2], 'Tapahtuma ' + l + ': ' + v[1], v); if (KUVAT) await pg.screenshot({ path: path.join(KUVAT, 'tap_' + l + '.png') });
  }
  v = await r(() => { tyhja({}, {}); const p = P(parseCell('h8').k); p.aarre = 1; S.T[0].cls = 'ritari'; MR.chat('ilaris', 'h8'); return [S.T[0].lvl, p.aarre]; }); ok(v[0] === 2 && !v[1], 'Aarre nostaa tason', v);
  // chatin äänestys: vain katsojat, numerot vuorottelevat, juontajan aika loppuu ajastimeen, peli ei pysähdy
  v = await r(() => { tyhja({ h8: 1 }); S.tapFlip = 0; S.tapSeur = 0; tapahtumaAuki(); const n1 = S.tap.opts.map(o => o.n); MR.chat('Bb', '5'); const p = S.tap.votes.size; MR.chat('K1', '6!'); MR.chat('K2', '6'); MR.chat('K1', '7'); const m = [...S.tap.votes.values()]; S.tap.end = performance.now() - 3000; MR.chat('K3', '5'); const my = S.tap.votes.size; const rat = !!tapahtumaRatkeaa(); S.tap.end -= 9000; const rat2 = !!tapahtumaRatkeaa(); return [n1, p, m, my, rat, rat2, !S.choice]; });
  ok(v + '' === '5,6,7,0,2,1,3,false,true,true', 'Äänestys: 5–7, pelaaja ei äänestä, 6! kelpaa, viivevara', v);
  // tsemppi
  v = await r(() => { tyhja({ h8: 1, i8: 1 }); S.tsemppiRaja = 4; for (const u of ['K1', 'K1', 'K2', 'Bb', 'K3']) MR.chat(u, '!tsemppaa 1'); const a = S.T[0].cheer; MR.chat('K4', '!tsemppaa 1'); return [a, S.T[0].chatValmis]; }); ok(v + '' === '3,1', 'Tsemppi: kerran per katsoja, pelaaja ei, 4 täyttää', v);
  await r(() => MR.chat('ilaris', 'a1')); await vuorot(1); await pg.waitForTimeout(700); v = await r(() => [om('g8') + om('j8'), S.T[0].chatMerkit]); ok(v + '' === '1,1', 'Chatin merkki jatkaa kahden suoran kolmeksi', v);
  // teemat
  v = await r(() => { const o = []; for (const t of TEEMAT) { S.teema = t; genBoard(); const n = e => S.pieces.filter(p => p.e === e).length; o.push([t.k, S.pieces.filter(p => p.kind === 'rock').length, n('Ar'), n('Po'), n('Si'), n('Mg') + n('Py'), n('Ap') + n('Rä'), n('Ba') + n('Ku')]); } return o; }); const kl = v[0];
  ok(v[1][1] > 2 * kl[1] && v[2][2] >= 1.6 * kl[2] && v[3][6] >= 1.3 * kl[6] && v[4][3] >= 2 * kl[3] && v[5][4] >= 2 * kl[4] && v[6][5] >= 1.6 * kl[5] && v[7][1] > 100 && v.every(x => x[7] <= 12), 'Teemojen kartat vastaavat lausetta, juomaruutuja ei lisää', v);
  v = await r(() => { const l = []; S.teemat = []; for (let i = 1; i < 10; i++) { S.matchNo = i; arvoTeema(); l.push(S.teema.k); } return l; }); ok(v[0] === 'klassikko' && new Set(v).size === 9, 'Teema vaihtuu joka matsissa', v);
  // kokonaiset matsit
  for (const n of [0, 1, 20, 50]) {
    await r(() => { S.ended = true; S.turnId++; clearTimers(); S.queue = [[], []]; S.phase = 'lobby'; S.teams = [['ilaris', 'cc'], ['bb', 'dd']]; toBet(); });
    const t0 = Date.now(); v = await pg.evaluate(async n => { for (let i = 0; i < n; i++) MR.chat('V' + i, String(S.betNums[i % 2])); startMatch(); const m = S.matchNo; let ik = 0, ta = 0, ed = null, et = null, v0 = 0;
      const nap = ms => new Promise(r => setTimeout(r, ms)); const t0 = performance.now();
      while (!S.ended && S.matchNo === m && performance.now() - t0 < 70000) {
        if (S.tap && S.tap !== et) { et = S.tap; ta++; for (let i = 0; i < n; i++) MR.chat('V' + i, String(S.tap.opts[i % 3].n)); } if (v0 !== S.turnNo) { v0 = S.turnNo; for (let i = 0; i < n; i++) MR.chat('V' + i, '!tsemppaa ' + (i % 2 + 1)); }
        if (S.choice) { if (S.choice !== ed) { ed = S.choice; ik++; } for (const u of S.choice.voters || []) if (S.choice) MR.chat(u, String(S.choice.nums[0])); }
        else if (!S.valissa) { const me = curTeam() + 1; let b = -1, bk = 0; for (const p of S.pieces) if (p.kind === 'one' && isEmpty(p) && !p.siemen && !varattu(p, me - 1)) { const a = Math.max(lineLenAt(p.cells[0], me) * 1.1, S.moves < 24 ? lineLenAt(p.cells[0], 3 - me) : 0) + Math.random() * .4; if (a > b) { b = a; bk = p.cells[0]; } } MR.chat(MR.curPlayer(), MR.cname(bk)); }
        await nap(1200); }
      const lop = S.ended; S.ended || finish(0, 'testi'); while (S.phase !== 'result' && performance.now() - t0 < 90000) await nap(300); return [lop, S.turnNo, ik, ta, S.phase, S.teema.k]; }, n);
    ok(v[4] === 'result' && v[1] > 5, `${n} katsojaa: matsi loppuun (${v[1]} vuoroa, ${v[2]} ikkunaa, ${v[3]} äänestystä, ${((Date.now() - t0) / 1000).toFixed(0)} s)`, v);
  }
  // asettelu: mikään ei mene ikkunan yli eikä yläpalkin alle
  for (const [w, h] of [[1280, 720], [1920, 1080], [2300, 1100]]) { await pg.setViewportSize({ width: w, height: h }); v = await r(() => { S.phase = 'play'; show('play'); S.matchNo = 3; tyhja({ h8: 1 }); S.tapSeur = 0; tapahtumaAuki(); vaikutus('Va', P(100), 'T20 kielletty vastustajalta', [P(101)]); const q = s => document.querySelector(s).getBoundingClientRect(); return [q('#banner').top, q('#chatti').bottom, innerHeight, q('#board').right, q('#tc1').left, [...document.querySelectorAll('.tap span')].some(e => e.scrollHeight > document.querySelector('.tap').clientHeight + 1)]; }); ok(v[0] >= 52 && v[1] <= v[2] && v[3] < v[4] && !v[5], `Asettelu ${w}×${h}`, v); }
  ok(!errs.length, 'ei JS-virheitä', errs.slice(0, 4));
  console.log(`\n${hyv} ok, ${huono} epäonnistui`); await b.close(); srv.close(); process.exit(huono ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
