const { chromium } = require('playwright'); const fs=require('fs');
const MOCK=fs.readFileSync(__dirname+'/ytmock.js','utf8');
(async()=>{ const game=process.argv[2]; const G=game==='bv'?'__bv':'__wv';
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:800}}); const errs=[];
 pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));
 await pg.addInitScript(()=>{const st=setTimeout,si=setInterval;window.setTimeout=(f,d,...a)=>st(f,(d||0)/4,...a);window.setInterval=(f,d,...a)=>si(f,(d||0)/4,...a);const pn=performance.now.bind(performance);performance.now=()=>pn()*4;});
 await pg.route('https://www.youtube.com/iframe_api',r=>r.fulfill({body:MOCK,contentType:'text/javascript'}));
 await pg.route(u=>!u.href.startsWith('http://localhost')&&!u.href.includes('iframe_api'),r=>r.abort());
 await pg.goto('http://localhost:8650/'+(game==='bv'?'biisivisa':'wikivisa')+'.html?testi'); await pg.waitForTimeout(800);
 await pg.click('#testBtn'); await pg.waitForTimeout(500);
 if(game==='bv'){ await pg.click('[data-g="Pop"]'); await pg.evaluate("document.getElementById('bots').value=4; document.getElementById('count').value='5'"); }
 else { await pg.click('.gcard[data-g="Sekalainen"]'); await pg.evaluate("__wv.$('count').value='10'; __wv.PREFS.spFreq=1;"); }
 await pg.click('#startBtn'); await pg.waitForTimeout(300);
 if(game==='wv') await pg.evaluate("__wv.S.specials=['vuosiluku','järjestä','arvaa','lahimmas','valhe']");
 const seen=new Set(); let last='';
 for(let step=0;step<1400;step++){ const ph=await pg.evaluate(G+'.S.phase');
  if(ph!==last){ last=ph; if(process.env.DBG) console.log("ph",ph);
   if(ph==='vote'){ const qi=await pg.evaluate(G+'.S.qi'); if(!seen.has(qi)){ seen.add(qi);
     const kind=game==='bv'?'abc':await pg.evaluate('__wv.S.q.kind');
     const msg=await pg.evaluate(`(S=>{ const q=S.q; const k=${JSON.stringify(kind)}; if(k==='abc') return 'c'; if(k==='year') return String(q.num? Math.round(q.y*1.1) : q.y+3); if(k==='order') return q.order; if(k==='free') return q.alts[0]; return 'a'; })(${G}.S)`);
     await pg.evaluate(`${G}.S.channel='kanava'; ${G}.onChat('kanava','Kanava',${JSON.stringify(msg)}); ${G}.S.channel='';`);
     await pg.waitForTimeout(300);
     console.log('Q',qi+1,kind,JSON.stringify(msg),'-> host',JSON.stringify(await pg.evaluate(G+'.S.host')),'|',await pg.evaluate("document.getElementById('vcount').textContent"),'|',await pg.evaluate("document.getElementById('lock').textContent"));
   }}
  }
  if(ph==='end'||ph==='loop'||seen.size>=6&&ph==='intro') break;
  if(ph==='judge') await pg.keyboard.press('1');
  if(!['vote','grace','drinkwarn','drinking','judge'].includes(ph)) await pg.keyboard.press('Space');
  await pg.waitForTimeout(150); }
 console.log('errors', errs.slice(0,5)); await b.close(); })();
