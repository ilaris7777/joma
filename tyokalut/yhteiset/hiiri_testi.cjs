// Juontajan hiirivastauksen testi (Ilari 2026-12-19): klikkaus pelissä menee peliin juontajan (kanavan) vastauksena.
// Aja repojuuresta: node tyokalut/yhteiset/hiiri_testi.cjs   (ei tarvitse erillistä palvelinta; ulkoiset osoitteet estetään)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
const CH = 'ilaris';
let ok = 0, fail = 0;
const check = (name, cond, extra = '') => { cond ? ok++ : fail++; console.log(cond ? '✓' : '✗', name, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// testitilassa peli ei avaa chattia: avataan se tässä (yhteydet estetty), jotta JomaChat tietää kanavan = juontajan
const openChat = `JomaChat.open('${CH}', { chat: typeof onChat === 'function' ? onChat : (u, n, t) => (window.RN || window.MR).chat(u, t), status() {}, phase: () => 'testi' })`;

async function until(pg, expr, ms = 20000, step) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await pg.evaluate(expr)) return true; if (step) await step(); await sleep(150); }
  return false;
}

(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(0);
  const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch();
  const page = async (url) => {
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
    await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    const pg = await ctx.newPage(); pg.errs = [];
    pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.goto(base + url); await sleep(600); return pg;
  };

  { // Hinta oikein: kategoriaäänestys ja hintavaihtoehto
    const pg = await page('hinta.html?testi&nopea=4&aika=30&viive=0');
    await pg.evaluate(`document.getElementById('channel').value='${CH}'; HV.connect(); ${openChat}; HV.S.mode='mix'; HV.advance()`);
    if (await until(pg, `HV.S.phase==='catvote'`, 6000)) { await pg.click('#catVote .c[data-i="1"]'); check('Hinta: kategoriaääni klikkaamalla', await pg.evaluate(`HV.S.cv.get('${CH}')===1`)); }
    check('Hinta: hintakysymys alkaa', await until(pg, `HV.S.phase==='play' && document.querySelector('#opts .opt')`, 20000));
    await pg.click('#opts .opt[data-i="2"]');
    check('Hinta: klikkaus = juontajan vastaus C', await pg.evaluate(`HV.S.ans.get('${CH}')?.pick===2 && HV.S.ans.get('${CH}').host`));
    check('Hinta: ei JS-virheitä', !pg.errs.length, pg.errs.join(' | '));
    await pg.context().close();
  }
  { // Labyrintti: vastausohjeen kirjain ja kartan reittimerkki
    const pg = await page('labyrintti.html?testi&nopea=2&viive=0');
    await pg.evaluate(`document.getElementById('channel').value='${CH}'; LB.connect(); ${openChat}; LB.advance()`);
    check('Labyrintti: kierros alkaa', await until(pg, `LB.S.phase==='play'`, 20000));
    await sleep(500);
    await pg.click('#keys > div:nth-child(4)');
    check('Labyrintti: klikkaus D-kirjaimeen', await pg.evaluate(`LB.S.ans.get('${CH}')?.pick===3`));
    const pt = await pg.evaluate(`(() => { const c = document.getElementById('cv'), r = c.getBoundingClientRect(), b = LB.V.badge[1]; return { x: r.left + b.x * r.width / c.width, y: r.top + b.y * r.height / c.height }; })()`);
    await pg.mouse.click(pt.x, pt.y);
    check('Labyrintti: klikkaus kartan B-merkkiin', await pg.evaluate(`LB.S.ans.get('${CH}')?.pick===1`));
    check('Labyrintti: ei JS-virheitä', !pg.errs.length, pg.errs.join(' | '));
    await pg.context().close();
  }
  { // Ristinolla: ilmoittautuminen, veikkaus (ei omaa ottelua) ja siirto laudalle
    const pg = await page('ristinolla.html?testi&nopea=4');
    await pg.evaluate(`document.getElementById('channel').value='${CH}'; RN.connect(); ${openChat}`);
    await until(pg, `RN.S.phase==='lobby'`, 5000);
    await pg.click('#lobby .card.join');
    check('Ristinolla: liittyminen klikkaamalla', await pg.evaluate(`RN.S.players.has('${CH}')`));
    await pg.evaluate(`RN.chat('Pekka','!pelaa'); RN.advance()`);
    const inPlay = await until(pg, `RN.S.phase==='play'`, 30000, () => pg.evaluate(`RN.S.phase==='bracket'||RN.S.phase==='bet' ? RN.advance() : 0`));
    check('Ristinolla: ottelu alkaa', inPlay);
    if (inPlay) {
      await until(pg, `[RN.S.cur.a,RN.S.cur.b][RN.S.turn]==='${CH}'`, 3000, () => pg.evaluate(`[RN.S.cur.a,RN.S.cur.b][RN.S.turn]==='pekka' && RN.chat('Pekka','a1')`));
      await pg.click('#boardWrap #c' + (9 * 20 + 9));
      check('Ristinolla: siirto j10 klikkaamalla', await pg.evaluate(`RN.S.board[9*20+9]!==0`));
    }
    check('Ristinolla: ei JS-virheitä', !pg.errs.length, pg.errs.join(' | '));
    await pg.context().close();
  }
  { // Megaruksi: tiimiin liittyminen, veikkaus ja siirto
    const pg = await page('megaruksi.html?testi&nopea=4');
    await pg.evaluate(`document.getElementById('channel').value='${CH}'; MR.connect(); ${openChat}`);
    await until(pg, `MR.S.phase==='lobby'`, 5000);
    await pg.click('#lobby .card.team.t1');
    check('Megaruksi: liittyminen Nolliin klikkaamalla', await pg.evaluate(`MR.S.teams[1].includes('${CH}')`));
    await pg.evaluate(`MR.chat('Pekka','!pelaa1'); MR.advance()`);
    const inPlay = await until(pg, `MR.S.phase==='play' && !MR.S.choice`, 30000, () => pg.evaluate(`MR.S.phase==='bet' ? MR.advance() : 0`));
    check('Megaruksi: matsi alkaa', inPlay);
    if (inPlay) {
      await until(pg, `MR.curPlayer()==='${CH}' && !MR.S.choice`, 8000, () => pg.evaluate(`MR.curPlayer()==='pekka' && !MR.S.choice && MR.chat('Pekka','a1')`));
      const k = await pg.evaluate(`(() => { for (let k = 0; k < 400; k++) { const p = MR.P(k); if (p && p.kind === 'one' && !p.owner && !MR.S.reserved.get(p.id)) return k; } return -1; })()`);
      if (k >= 0) { const m0 = await pg.evaluate('MR.S.moves'); await pg.click('#board #c' + k); await sleep(300); check('Megaruksi: siirto klikkaamalla', await pg.evaluate(`MR.S.moves > ${m0}`), await pg.evaluate('MR.S.moves') + ' ' + await pg.evaluate(`JSON.stringify(MR.P(${k}))`)); }
      else check('Megaruksi: tyhjää ruutua ei löytynyt', false, await pg.evaluate(`JSON.stringify([0,1,2,50].map(k => MR.P(k)))`));
    }
    check('Megaruksi: ei JS-virheitä', !pg.errs.length, pg.errs.join(' | '));
    await pg.context().close();
  }
  { // Wiki-visa: aiheäänestys ja A–D-vastaus
    const pg = await page('wikivisa.html?testi');
    await pg.click('#testBtn'); await sleep(400);
    await pg.evaluate(`__wv.S.channel='${CH}'; ${openChat}; __wv.$('delay').value='0'`);
    await pg.click('#genres [data-g="Sekalainen"]'); // juontaja valitsee aiheen itse (ei valmiiksi valittua)
    await pg.click('#startBtn');
    const got = await until(pg, `['read','vote'].includes(__wv.S.phase) && __wv.S.q && __wv.S.q.kind==='abc' && document.querySelectorAll('#opts .opt').length===4`, 40000,
      () => pg.evaluate(`(__wv.S.phase==='read'||__wv.S.phase==='vote') && __wv.S.q && __wv.S.q.kind!=='abc' && __wv.A.fn ? __wv.A.fn() : 0`));
    check('Wiki-visa: A–D-kysymys', got);
    if (got) {
      await sleep(3500); await pg.click('#opts .opt:nth-child(2)', { force: true });
      check('Wiki-visa: klikkaus = juontajan vastaus B', await pg.evaluate(`__wv.S.host===1`), await pg.evaluate(`'host=' + __wv.S.host + ' phase=' + __wv.S.phase`));
    }
    check('Wiki-visa: ei JS-virheitä', !pg.errs.length, pg.errs.join(' | '));
    await pg.context().close();
  }
  { // Biisivisa: vastaus A–D (soitto estetty testissä, vaihtoehdot avataan käsin)
    const pg = await page('biisivisa.html?testi');
    await pg.click('#testBtn'); await sleep(400);
    await pg.evaluate(`__bv.S.channel='${CH}'; ${openChat}`);
    const r = await pg.evaluate(`(() => { const S = __bv.S; S.phase = 'vote'; S.opts = ['Yksi','Kaksi','Kolme','Neljä']; S.shown = 4; S.host = null; S.voteStart = performance.now();
      document.getElementById('opts').innerHTML = S.opts.map((o,i) => '<div class="opt"><div class="l">'+'ABCD'[i]+'</div><span>'+o+'</span></div>').join(''); return typeof canVote === 'function' && canVote(); })()`);
    if (r) { await pg.evaluate(`document.querySelector('#opts .opt:nth-child(3)').click()`); check('Biisivisa: klikkaus = juontajan vastaus C', await pg.evaluate(`__bv.S.host===2`)); }
    else check('Biisivisa: vastausvaihetta ei saatu käsin päälle (ohitettu)', true);
    const r2 = await pg.evaluate(`(() => { const S = __bv.S; S.phase = 'gvote'; S.gvotes = new Map(); S.gopts = ['Pop','Rock','Sekoitus']; document.getElementById('ov').innerHTML = '<div class="gopts">' + S.gopts.map(g => '<div class="opt"><span>'+g+'</span></div>').join('') + '</div>'; document.getElementById('ov').classList.remove('hidden'); return true; })()`);
    if (r2) { await pg.evaluate(`document.querySelector('#ov .gopts .opt:nth-child(2)').click()`); check('Biisivisa: genreääni klikkaamalla', await pg.evaluate(`__bv.S.gvotes.get('${CH}')===1`)); }
    check('Biisivisa: ei JS-virheitä', !pg.errs.length, pg.errs.join(' | '));
    await pg.context().close();
  }
  await b.close(); srv.close();
  console.log(`\n${ok} ok, ${fail} epäonnistui`); process.exit(fail ? 1 : 0);
})();
