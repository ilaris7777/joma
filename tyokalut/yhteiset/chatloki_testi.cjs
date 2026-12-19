// Chat-lokin ja juontajan chattivastausten testi: oikea JomaChat-polku, Twitch-WebSocket korvataan valekanavalla.
// Aja: python3 -m http.server 8650 (repojuuressa) ja node tyokalut/yhteiset/chatloki_testi.cjs [wv|bv]
const { chromium } = require('playwright'); const fs = require('fs');
const MOCK = fs.readFileSync(__dirname + '/ytmock.js', 'utf8');
const FAKE = `(()=>{ const RW = window.WebSocket; window.__irc = [];
  class F { constructor(u){ this.url=u; this.readyState=0; this.ls={}; window.__irc.push(this); setTimeout(()=>{ this.readyState=1; this.onopen&&this.onopen(); },20); }
    send(x){ if(/^JOIN/.test(x)) setTimeout(()=>this.emit(':tmi 366 j #c :End'),20); if(/^PING/.test(x)) setTimeout(()=>this.emit(':tmi PONG tmi :joma'),5); }
    emit(d){ const e={data:d}; this.onmessage&&this.onmessage(e); (this.ls.message||[]).forEach(f=>f(e)); }
    addEventListener(k,f){ (this.ls[k]??=[]).push(f); } close(){ this.readyState=3; (this.ls.close||[]).forEach(f=>f()); this.onclose&&this.onclose(); } }
  window.WebSocket = F;
  window.__say = (user, text, tags='') => { const w = window.__irc.filter(x=>x.readyState===1 && /twitch/.test(x.url)).pop(); w.emit('@display-name='+user+';user-id=1'+user.length+(tags?';'+tags:'')+' :'+user+'!'+user+'@'+user+'.tmi.twitch.tv PRIVMSG #ilaris :'+text); };
})();`;
const which = process.argv[2] || 'wv';
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(FAKE);
  await pg.addInitScript(() => { const st = setTimeout, si = setInterval; window.setTimeout = (f, d, ...a) => st(f, (d || 0) / 4, ...a); window.setInterval = (f, d, ...a) => si(f, (d || 0) / 4, ...a); const pn = performance.now.bind(performance); performance.now = () => pn() * 4; });
  await pg.route('https://www.youtube.com/iframe_api', r => r.fulfill({ body: MOCK, contentType: 'text/javascript' }));
  await pg.route(u => !u.href.startsWith('http://localhost') && !u.href.includes('iframe_api'), r => r.abort());
  const G = which === 'bv' ? '__bv' : '__wv';
  await pg.goto('http://localhost:8650/' + (which === 'bv' ? 'biisivisa' : 'wikivisa') + '.html'); await pg.waitForTimeout(600);
  await pg.fill('#channel', 'ilaris'); await pg.click('#connectBtn'); await pg.waitForTimeout(1200);
  if (which === 'bv') { await pg.click('[data-g="Pop"]'); await pg.evaluate("document.getElementById('count').value='5'"); }
  else { await pg.click('.gcard[data-g="Sekalainen"]'); await pg.evaluate("__wv.$('count').value='10'; __wv.PREFS.spFreq=1;"); }
  console.log('status', await pg.evaluate("document.getElementById('status').textContent+' | '+JSON.stringify(JomaChat.log().slice(-3))")); await pg.click('#startBtn'); await pg.waitForTimeout(300); console.log('after start', await pg.evaluate(G+'.S.phase+" "+'+G+'.S.total'));
  if (which === 'wv') await pg.evaluate("__wv.S.specials=['vuosiluku','järjestä','arvaa','lahimmas','valhe','kuka olen']");
  // juontajan viestit eri muodoissa, vuorotellen
  const forms = k => k === 'abc' ? ['C', ' c ', '🍺 c', 'c\u{E0000}', '@kalle c', '\u0001ACTION c\u0001', 'Ｃ', '3️⃣', 'c!'] : null;
  const seen = new Set(), S_kip = new Set(); let last = '', fi = 0, lastKip = '';
  for (let step = 0; step < 2500; step++) {
    const ph = await pg.evaluate(G + '.S.phase');
    if (ph !== last) { last = ph; if (process.env.DBG) console.log('ph', ph);
      if ((ph === 'vote' || ph === 'read') && !seen.has(await pg.evaluate(G + '.S.qi') + ph)) {
        const qi = await pg.evaluate(G + '.S.qi'); seen.add(qi + ph);
        const kind = which === 'bv' ? 'abc' : await pg.evaluate('__wv.S.q.kind');
        if (ph === 'read' && which === 'wv') { await pg.evaluate("__say('aikainen', 'a')"); }
        if (ph === 'vote') {
          let msg = await pg.evaluate(`(S=>{ const q=S.q; const k=${JSON.stringify(kind)}; if(k==='year') return String(q.num? Math.round(q.y*1.1) : q.y+3); if(k==='order') return [...q.order].map(c=>'abcd'.indexOf(c)+1).join(' '); if(k==='free') return 'väärä arvaus'; return 'c'; })(${G}.S)`);
          if (kind === 'abc') { const f = forms(kind); msg = f[fi++ % f.length]; }
          await pg.evaluate(`__say('kalle','b'); __say('ilaris', ${JSON.stringify(msg)}); __say('ville','b')`);
          if (kind === 'free') await pg.evaluate(`__say('ilaris', ${G}.S.q.alts[0])`);
          await pg.waitForTimeout(200);
          const r = await pg.evaluate(`(()=>{ const L=JomaChat.log().filter(e=>!e.s).slice(-4); return { host: ${G}.S.host, lock: document.getElementById('lock').textContent, log: L.map(e=>e.nm+': '+e.x+' -> '+e.r.join(' | ')) }; })()`);
          console.log('Q' + (qi + 1), kind, JSON.stringify(msg), '-> host', JSON.stringify(r.host), '|', r.lock); r.log.forEach(l => console.log('    ', l));
          if (r.host === null || r.host === undefined) console.log('  !!! JUONTAJAN VASTAUS PUUTTUU');
        }
      }
    }
    if (ph === 'end' || ph === 'loop' || seen.size >= 12 && ph === 'intro') break;
    if (ph === 'judge') await pg.keyboard.press('1');
    if (ph === 'drinkers' && !S_kip.has(await pg.evaluate(G + '.S.qi'))) { S_kip.add(await pg.evaluate(G + '.S.qi'));
      const ks = await pg.evaluate(`[...${G}.S.dk.keys()]`); for (const k of ks) await pg.evaluate(`__say(${JSON.stringify(k === '__host' ? 'ilaris' : k)}, '!juotu!')`);
      console.log('  juomapöytä', ks.join(','), '-> kaikki kuittasivat etuajassa (!juotu!)'); }
    if (ph === 'drinking' || ph === 'drinkdone') { await pg.waitForTimeout(800); const r = await pg.evaluate(`[...${G}.S.dk].map(([u,c])=>u+':'+(c.done?'✓':c.pend?'⏳':'✗')).join(' ')`); if (r !== lastKip) { lastKip = r; console.log('  juomatilanne', ph, r); } }
    if (!['vote', 'grace', 'drinkwarn', 'drinking', 'judge', 'listen'].includes(ph)) await pg.keyboard.press('Space');
    if (ph === 'listen') { await pg.waitForTimeout(400); await pg.evaluate("document.getElementById('stopBtn').click()"); }
    await pg.waitForTimeout(120);
  }
  const L = await pg.evaluate('JomaChat.log()');
  const msgs = L.filter(e => !e.s), host = msgs.filter(e => e.h);
  console.log('lokissa', msgs.length, 'viestiä, juontajan', host.length, ', ei laskettu', msgs.filter(e => e.r.some(r => r[0] === '✗')).length);
  host.filter(e => e.r.some(r => r[0] === '✗')).forEach(e => console.log('  juontaja ✗', e.ph, JSON.stringify(e.x), e.r.join(' | ')));
  await pg.keyboard.press('Control+Shift+L'); await pg.waitForTimeout(300);
  await pg.screenshot({ path: '/tmp/t/loki_' + which + '.png' });
  console.log('errors', errs.slice(0, 5)); await b.close();
})();
