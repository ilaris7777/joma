// Humalazoomin korjausten testi (2026-12-24): vastausten tunnistus koko kuvapankilla, painallukset, viive, !valitus, juomapöytä, hidas palvelin.
// Aja: node tyokalut/humalazoom/korjaus_testi.cjs   (kuvakaappaukset /tmp/hz_*.png)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..','..'),KUVA=fs.readFileSync(ROOT+'/kuvat/labyrintti/aloitus.webp');
(async()=>{const srv=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp'}[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r)}).listen(0);
const url=`http://localhost:${srv.address().port}/nirmopelit.html`,b=await chromium.launch();
const open=async(q,vp={width:1600,height:900},hang)=>{const pg=await b.newPage({viewport:vp});pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
 await pg.route(u=>!u.href.startsWith('http://localhost'),r=>hang?0:/wikimedia|s-cloud/.test(r.request().url())?r.fulfill({body:KUVA,contentType:'image/webp',headers:{'Access-Control-Allow-Origin':'*'}}):r.abort());await pg.goto(url+q);return pg};
const ph=pg=>pg.evaluate(()=>HZ.S.phase),W=async(pg,p,ms=60000)=>{const t=Date.now();while(await ph(pg)!==p){if(Date.now()-t>ms)throw Error('odotus '+p+' nyt '+await ph(pg));await pg.waitForTimeout(50)}};
const ok=(n,v,x='')=>console.log(v?'OK  ':'FAIL',n,x);
const go=async(pg,d='0')=>{await pg.evaluate(d=>{document.getElementById('setDelay').value=d;HZ.connect();HZ.advance();HZ.advance()},d);await W(pg,'play')};
let pg=await open('?testi&kanava=ilaris&aika=10&erikois=0&tauko=1');
// tunnistus
const r=await pg.evaluate(()=>{const S=HZ.S,out={};const I=n=>HZ.ITEMS.find(i=>i.name===n);const set=n=>{S.item=I(n);Object.assign(S,HZ.makeOpts(S.item))};
 set('Kettu');out.kirj=['a','a?','A)','!a','aaa','a a','a 😂','a varmaan','vastaus b','onko se c','1','(a)','a vai b','ahma','en tiedä','b susi','a mikä toi on oikein','D:','C-kasetti','6','olisko c'].map(x=>x+'='+HZ.kirjain(x)).join(' | ');
 const chk=(it,g)=>{set(it);return `${it}<${g}: ${HZ.oikeaNimi(g)?'oikein':HZ.vaaraNimi(g)===null?'ohi':'väärin'}`};
 out.n=[['Kobra','koira'],['Kissa','missä toi on'],['Kuusi','kello on kuusi'],['Kuusi','kuusi'],['Koala','kala'],['Kiivi','kivi'],['Haiti','äiti'],['Iran','irakin lippu'],['Iran','iranin lippu'],['Ruotsi','ruotsin lippu'],['Norja','ruotsin lippu'],['Norja','ruotsi'],['Kettu','onko se susi'],['Kettu','kahvi'],['Kettu','joo haha'],['Kettu','ketu'],['Kettu','repo'],['Kettu','ilvess'],['Kettu','onko se kettu'],['Karhu','olisko karhu'],['Karhu','Karhu Kappa'],['Karhu','karhu karhu'],['Samoa','sama'],['Monaco','indonesia'],['Kissa','kissa'],['Kissa','se on kissa varmaan'],['Yhdysvallat','afrikka'],['Pölypunkki','punkki'],['Kettu','mikä toi on']].map(a=>chk(...a));
 let bad=[],twin=0,few=0;for(const it of HZ.ITEMS){if(it.oma)continue;S.item=it;Object.assign(S,HZ.makeOpts(it));for(const a of it.alts){for(const g of [a,a.toLowerCase(),'onko se '+a,a+' lol'])if(!HZ.oikeaNimi(g))bad.push(it.name+'<'+g)}if(new Set(S.opts).size<4)few++;
  for(let k=0;k<20;k++){const o=HZ.makeOpts(it);o.opts.forEach((x,i)=>{if(i!==o.correct&&HZ.oikeaNimi(x))twin++})}}
 out.bad=bad;out.twin=twin;out.few=few;
 let rep=0,hard=0;for(let i=0;i<300;i++){const p=HZ.makePlan(10);if(p.slice(0,3).some(x=>['puut','sienet','mikroskooppi','klassikot'].includes(x.cat)))hard++;if(p.length!==10)rep++}out.plan=[rep,hard];S.item=null;return out});
console.log(r.kirj);r.n.forEach(x=>console.log('  ',x));console.log('hylätyt oikeat',r.bad.length,r.bad.slice(0,30));ok('ei tuplavastauksia',!r.twin,r.twin);ok('4 vaihtoehtoa',!r.few);ok('suunnitelma',!r.plan[0]&&!r.plan[1],r.plan);
// näppäimet
await pg.fill('#channel','ilaris');await pg.press('#channel','Enter');ok('pick',await ph(pg)==='pick');await pg.waitForTimeout(400);await pg.evaluate(()=>document.activeElement.blur());await pg.keyboard.press('1');
ok('taso säilyy',await pg.evaluate(()=>HZ.S.phase==='lobby'&&document.querySelector('.lvl.on').dataset.l==='2'));
await pg.evaluate(()=>{document.getElementById('setDelay').value='8'});await pg.waitForTimeout(400);await pg.keyboard.press(' ');await W(pg,'play');await pg.keyboard.press(' ');ok('välilyönti heti ei ohita',await ph(pg)==='play');
// viive ja juontaja; raf pois
await pg.evaluate(()=>{window.requestAnimationFrame=()=>0});await pg.waitForTimeout(2500);
await pg.evaluate(()=>{const S=HZ.S,o=HZ.ITEMS.find(i=>i.cat===S.item.cat&&i!==S.item&&!S.item.alts.some(a=>i.alts.includes(a)));HZ.chat('ilaris',S.item.name);HZ.chat('Maija',S.item.name);HZ.chat('Pertti',o.name)});
console.log(await pg.evaluate(()=>JSON.stringify([...HZ.S.ans.values()])));
for(const u of ['!valitus'])await pg.evaluate(()=>['Maija','Pertti'].forEach(n=>JomaDuel.chat('ilaris',n,n,'!valitus')));
await pg.waitForTimeout(700);ok('duelli odottaa',await pg.evaluate(()=>JomaDuel.state().phase==='later'&&!JomaDuel.auki()));
await W(pg,'grace',15000);ok('aika loppuu ilman piirtoa',true);await W(pg,'reveal',12000);
await pg.waitForTimeout(6000);ok('duelli auki paljastuksessa',await pg.evaluate(()=>JomaDuel.auki()));await pg.waitForTimeout(4000);ok('peli odottaa',await ph(pg)==='reveal');console.log('virheet',pg.errs);await pg.close();
// ohitus kesken pyyhkäisyn, juoma kesken esittelyn
pg=await open('?testi&kanava=ilaris&aika=10&erikois=0&tauko=1&kohde=Kettu,Suomi,Karhu',{width:1366,height:768});await go(pg);await pg.waitForFunction(()=>HZ.S.shown);await pg.waitForTimeout(800);
await pg.evaluate(()=>{const S=HZ.S;for(let i=0;i<24;i++)HZ.chat('Katsoja_pitkänimi'+i,'ABCD'[(S.correct+(i%3?0:1))%4])});await pg.screenshot({path:'/tmp/hz_play.png'});await pg.evaluate(()=>HZ.paina());await pg.waitForTimeout(1800);await pg.screenshot({path:'/tmp/hz_reveal.png'});
ok('S.lastP',await pg.evaluate(()=>HZ.S.lastP>0.3));await W(pg,'bar',12000);await pg.waitForTimeout(700);await pg.evaluate(()=>HZ.chat(HZ.S.drinkers[0].name,'!juoma lonkero'));
await pg.waitForFunction(()=>HZ.S.drinkStart,null,{timeout:28000}).then(()=>ok('lähtölaskenta alkoi',true),()=>ok('lähtölaskenta alkoi',false));await pg.screenshot({path:'/tmp/hz_bar.png'});
await pg.evaluate(()=>HZ.advance());await pg.waitForTimeout(500);await pg.screenshot({path:'/tmp/hz_back.png'});await pg.evaluate(()=>HZ.advance());await W(pg,'play');await pg.waitForTimeout(600);await pg.screenshot({path:'/tmp/hz_next.png'});
await pg.evaluate(()=>{HZ.chat('Yksi',HZ.S.item.name);HZ.toEnd()});await pg.setViewportSize({width:1600,height:900});await pg.waitForTimeout(1000);await pg.screenshot({path:'/tmp/hz_end.png'});console.log('virheet',pg.errs);await pg.close();
// roikkuva palvelin
pg=await open('?testi&kanava=ilaris&aika=10&erikois=0&tauko=1',undefined,true);const t0=Date.now();await pg.evaluate(()=>{HZ.connect();HZ.advance();HZ.advance()});await W(pg,'play',30000);ok('roikkuva palvelin',Date.now()-t0<6000,Date.now()-t0+' ms');await pg.close();
pg=await open('');await pg.screenshot({path:'/tmp/hz_connect.png'});console.log('virheet',pg.errs);
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
