// Ristinolla, Megaruksi, Labyrintti: juontajan ja katsojien viestit oikean JomaChat-polun kautta + !juotu ennen KIPPIS!-merkkiä.
// Aja: python3 -m http.server 8650 (repojuuressa) ja node tyokalut/yhteiset/chatloki_testi2.cjs
const { chromium } = require('playwright'); const fs = require('fs');
const FAKE = fs.readFileSync(__dirname + '/chatloki_testi.cjs', 'utf8').match(/const FAKE = `([\s\S]*?)`;/)[1];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); let fails = 0;
  const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) fails++; };
  for (const g of ['ristinolla', 'megaruksi', 'labyrintti']) {
    const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(FAKE); await pg.route(u => !u.href.startsWith('http://localhost'), r => r.abort());
    await pg.goto('http://localhost:8650/' + g + '.html?debug'); await sleep(500); await pg.evaluate('window.S = __peli.S; window.connect = __peli.connect; JomaChat.debug(false)');
    await pg.fill('#channel', 'ilaris'); await pg.evaluate('connect()'); await sleep(800);
    console.log(g, '|', await pg.evaluate("document.getElementById('status')?.textContent || ''"));
    const say = (u, t) => pg.evaluate(`__say(${JSON.stringify(u)}, ${JSON.stringify(t)})`);
    const last = () => pg.evaluate('JomaChat.log().filter(e=>!e.s).at(-1)');
    if (g === 'ristinolla') {
      console.log('  vaihe', await pg.evaluate('S.phase')); await say('ilaris', '!pelaa'); await say('kalle', '!pelaa 🍺'); await sleep(100); console.log('  ', JSON.stringify(await pg.evaluate('JomaChat.log().filter(e=>!e.s).map(e=>e.x+" -> "+e.r.join())')));
      ok(await pg.evaluate("S.players.has('ilaris') && S.players.has('kalle')"), 'juontaja ja katsoja ilmoittautuivat (!pelaa)');
      await pg.evaluate("S.phase='play'; S.cur={a:'ilaris',b:'kalle',r:0,i:0}; S.turn=0; S.board=S.board||new Array(400).fill(0);");
      await say('ilaris', 'C3'); await sleep(50); const e = await last(); ok(e.h && /siirto c3/.test(e.r.join()), 'juontajan siirto C3: ' + e.r.join(' | '));
      await pg.evaluate("S.phase='result'; S.drinkStart=0; S.drinkers=[{id:'ilaris',name:'ilaris',why:'hävisi',done:false},{id:'kalle',name:'kalle',why:'veikkasi väärin',done:false}];");
    }
    if (g === 'megaruksi') {
      await say('ilaris', '!pelaa 1'); await say('kalle', '!pelaa 2'); await sleep(100);
      ok(await pg.evaluate("S.teams[0].includes('ilaris') && S.teams[1].includes('kalle')"), 'juontaja ja katsoja tiimeihin (!pelaa 1/2)');
      await pg.evaluate("S.phase='result'; S.drinkStart=0; S.drinkers=[{id:'ilaris',name:'ilaris',why:'hävisi',done:false,t0:Infinity},{id:'kalle',name:'kalle',why:'hävisi',done:false,t0:Infinity}]; S.resultDrinkers=S.drinkers;");
    }
    if (g === 'labyrintti') {
      await pg.evaluate("S.phase='play'; S.ans=new Map();");
      for (const t of ['B', '🍺 b', 'b\u{E0000}', '@kalle b']) { await pg.evaluate('S.ans.delete("ilaris")'); await say('ilaris', t); await sleep(30); ok(await pg.evaluate("S.ans.get('ilaris')?.pick === 1"), 'juontajan reitti ' + JSON.stringify(t) + ' → B'); }
      await say('kalle', 'c'); ok(await pg.evaluate("S.ans.get('kalle')?.pick === 2"), 'katsojan reitti c');
      await pg.evaluate("S.phase='bar'; S.drinkStart=0; S.drinkers=[{user:'ilaris',name:'ilaris',why:'väärä reitti',done:false,host:true},{user:'kalle',name:'kalle',why:'väärä reitti',done:false}];");
    }
    // !juotu ennen KIPPIS!-merkkiä: kirjataan, merkitään juoduksi kun juominen alkaa
    await say('ilaris', '!juotu!'); await say('kalle', 'juotu 🍻'); await sleep(100);
    ok(await pg.evaluate("S.drinkers.every(d => d.pend && !d.done)"), 'aikaiset kuittaukset odottavat (⏳)');
    await say('kalle', '!juotu'); const e2 = await last(); ok(/jo kirjattu/.test(e2.r.join()), 'toinen kuittaus: ' + e2.r.join(' | '));
    await pg.evaluate(g === 'megaruksi' ? "S.drinkStart=performance.now()-2500; S.drinkers.forEach(d=>d.t0=S.drinkStart)" : "S.drinkStart=performance.now()-2500"); await sleep(700);
    ok(await pg.evaluate("S.drinkers.every(d => d.done)"), 'KIPPIS!-merkin jälkeen kaikki merkitty juoduiksi');
    // normaali kuittaus juomisen aikana
    await pg.evaluate(g === 'megaruksi' ? "S.drinkers.push({id:'ville',name:'ville',why:'x',done:false,t0:performance.now()-3000})" : g === 'labyrintti' ? "S.drinkers.push({user:'ville',name:'ville',why:'x',done:false})" : "S.drinkers.push({id:'ville',name:'ville',why:'x',done:false})");
    await say('ville', 'Kippis!'); await sleep(50); ok(await pg.evaluate("S.drinkers.at(-1).done && S.drinkers.at(-1).f > 0"), 'kuittaus juomisen aikana saa ajan');
    const L = await pg.evaluate('JomaChat.log().filter(e=>!e.s)'); console.log('  lokissa', L.length, 'viestiä');
    ok(!errs.length, 'ei virheitä ' + errs.slice(0, 3).join(' / ')); await pg.close();
  }
  console.log(fails ? fails + ' VIRHETTÄ' : 'kaikki ok'); await b.close(); process.exit(fails ? 1 : 0);
})();
