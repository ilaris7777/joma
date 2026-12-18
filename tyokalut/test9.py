import asyncio, json, sys
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0]
W=int(sys.argv[1]) if len(sys.argv)>1 else 1920
H=int(sys.argv[2]) if len(sys.argv)>2 else 1080
P=f'/tmp/bv/shots9/{W}_'
EXPECT={1:[1],2:[2],3:[3],6:[6],7:[4,3],8:[4,4],9:[5,4],10:[5,5],11:[6,5],12:[6,6],13:[5,4,4],20:[5,5,5,5]}
async def main():
    import os; os.makedirs('/tmp/bv/shots9',exist_ok=True)
    fails=[]
    def check(c,msg):
        if not c: fails.append(msg); print('FAIL',msg)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':W,'height':H}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' and 'favicon' not in m.text else None)
        pg.on('response',lambda r: errs.append(f'http{r.status}:'+r.url) if r.status>=400 else None)
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.goto('http://localhost:8765/biisivisa.html'); await pg.wait_for_timeout(800)
        await pg.click('#testBtn'); await pg.wait_for_timeout(800)
        # --- 70 juomakuvaa + kitin 14 kuvaa ---
        res=await pg.evaluate("""async()=>{const files=[...new Set(BiisiSeats.catalog.map(d=>d.file))];
          const kit=['01','02','03','04','05','06','07','08','09','10','11','12','13','14'];
          const load=src=>new Promise(r=>{const i=new Image();i.onload=()=>r([src,i.naturalWidth]);i.onerror=()=>r([src,0]);i.src=src});
          const a=await Promise.all(files.map(f=>load('baari/'+f+'.webp')));
          return {n:files.length, bad:a.filter(x=>!x[1]).map(x=>x[0]), cat:BiisiSeats.catalog.length}}""")
        print('DRINK IMAGES', res['n'], 'catalog', res['cat'], 'bad', res['bad'])
        check(res['n']>=70 and not res['bad'], 'drink images')
        # --- 19 genreteemaa ---
        th=await pg.evaluate("""async()=>{const out=[];const gs=[...document.querySelectorAll('[data-g]')].map(c=>c.dataset.g);
          const load=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src=src});
          for(const g0 of gs){let c=document.querySelector('[data-g="'+CSS.escape(g0)+'"]');c.click();c=document.querySelector('[data-g="'+CSS.escape(g0)+'"]'); await new Promise(r=>setTimeout(r,250));
            const g=c.dataset.g, cs=getComputedStyle(document.documentElement);
            out.push({g, accent:cs.getPropertyValue('--accent').trim(), look:document.documentElement.dataset.look||'', big:await load(__bv.img?__bv.img(g):''), title:document.getElementById('gtitle')?.textContent, pressed:c.getAttribute('aria-pressed')});}
          return out}""")
        for t in th: print('THEME', t)
        check(len(th)==19,'19 genres'); check(len({t['accent'] for t in th})>=8,'accents vary'); check(all(t['pressed']=='true' for t in th),'aria-pressed')
        check(all(t['big']>0 for t in th) if 'img' in await pg.evaluate("Object.keys(__bv)") else True,'bg images')
        bg=await pg.evaluate("""async()=>{const load=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src=src});
          const out=[];
          const urls=[...document.querySelectorAll('[data-g]')].map(c=>getComputedStyle(c).backgroundImage.replace(/^url\\("?|"?\\)$/g,''));
          for(const u of urls) out.push([u.split('/').pop(), await load(u)]); return out}""")
        print('THUMBS', [x for x in bg if not x[1]] or 'all ok', len(bg))
        check(len(bg)==19 and all(x[1] for x in bg),'thumbnails')
        for g in ['Hardstyle','Synthwave','Suomi','Metal','Chat äänestää','Sekoitus']:
            await pg.click(f'[data-g="{g}"]'); await pg.wait_for_timeout(1300); await pg.screenshot(path=P+'theme_'+g.replace(' ','_')+'.png')
        # --- pelaajamäärät, juomat, asetukset ---
        async def run(n, prefs, picks=0):
            return await pg.evaluate("""([n,prefs,picks])=>{Object.assign(__bv.PREFS,{bar:true,own:true,tAuto:false,tSecs:8,tMax:6,rot:true,soft:false},prefs);
              const ds=['lonkero','kossu','neipa','glögi','tequila sunrise','päärynäsidukka','rommi kolalla','west coast ipa','kahvi','asdfgh'];
              const people=Array.from({length:n},(_,i)=>Object.assign({id:'p'+i,u:'p'+i,name:'Pelaaja'+i,answer:'AC'[i%2]}, i<picks?{drinkName:ds[i%ds.length]}:{}));
              __bv.Bar.show(people,{preview:true,round:3});
              const T=__bv.Bar.tables();
              return {sizes:T.map(t=>t.length), plain:document.getElementById('bar').classList.contains('plain'),
                dup:T.map(t=>{const ids=t.filter(p=>p.auto).map(p=>p.drinkId);return ids.length-new Set(ids).size}),
                autoSoft:T.flat().filter(p=>p.auto).every(p=>[67,68,69,70,71,72,74,73,11].includes(p.drinkId)),
                pickOk:T.flat().filter(p=>+p.id.slice(1)<picks).sort((a,b)=>+a.id.slice(1)-+b.id.slice(1)).map(p=>[p.drinkName,p.drinkId,p.auto,p.unknown]),
                seats:document.querySelectorAll('#seats>li').length, pager:!document.getElementById('pager').hidden}}""",[n,prefs,picks])
        for n,exp in EXPECT.items():
            r=await run(n,{})
            print('N',n,r['sizes'],'seats',r['seats'],'dup',r['dup'])
            check(r['sizes']==exp,f'split {n}: {r["sizes"]} != {exp}'); check(sum(r['dup'])==0,f'dup {n}'); check(r['seats']==exp[0],f'seats drawn {n}')
            check(r['pager']==(len(exp)>1),f'pager {n}')
        r=await run(0,{}); print('N 0',r); check(r['sizes'] in ([],[[]]) or sum(r['sizes'])==0,'zero')
        await pg.evaluate("__bv.Bar.hide(true)"); await pg.wait_for_timeout(300)
        r=await run(13,{},picks=10); print('PICKS',r['pickOk'][:10]); check(all(not x[2] for x in r['pickOk']),'picks kept'); check(r['pickOk'][9][3] is True and r['pickOk'][9][1]==67,'unknown->water')
        await pg.wait_for_timeout(3500); await pg.screenshot(path=P+'bar13_picks.png')
        r=await run(12,{'soft':True}); print('SOFT',r['sizes'],r['autoSoft'],r['dup']); check(r['autoSoft'] and sum(r['dup'])==0,'soft')
        await pg.wait_for_timeout(3500); await pg.screenshot(path=P+'bar12_soft.png')
        r=await run(12,{'rot':False}); print('ROT OFF',r['sizes'],r['dup']); check(sum(r['dup'])==0,'rot off')
        r1=await run(12,{'rot':False});
        same=await pg.evaluate("__bv.Bar.tables().flat().map(p=>p.drinkId).join()")
        r2=await run(12,{'rot':False}); same2=await pg.evaluate("__bv.Bar.tables().flat().map(p=>p.drinkId).join()")
        check(same==same2,'rot off stable')
        r=await run(9,{'tMax':4}); print('TMAX4',r['sizes']); check(max(r['sizes'])<=4,'tMax 4')
        r=await run(9,{'bar':False}); print('PLAIN',r['sizes'],r['plain']); check(r['plain'],'plain')
        await pg.wait_for_timeout(2500); await pg.screenshot(path=P+'plain9.png')
        r=await run(9,{'own':False},picks=5); print('OWN OFF',r['pickOk'][:3])
        # paging + auto
        await run(20,{}); await pg.wait_for_timeout(3000)
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(1600)
        lbl=await pg.evaluate("document.getElementById('pgLbl').textContent"); print('PAGE',lbl); check(lbl=='Pöytä 2 / 4','arrow page')
        await pg.screenshot(path=P+'bar20_p2.png')
        await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(1600)
        lbl=await pg.evaluate("document.getElementById('pgLbl').textContent"); print('PAGE wrap',lbl); check(lbl=='Pöytä 4 / 4','wrap')
        await pg.evaluate("Object.assign(__bv.PREFS,{tAuto:true,tSecs:3})"); await run(10,{'tAuto':True,'tSecs':3}); await pg.wait_for_timeout(4000)
        lbl0=await pg.evaluate("document.getElementById('pgLbl').textContent"); check(lbl0=='Pöytä 1 / 2','auto waits for settle'); await pg.wait_for_timeout(4500)
        lbl=await pg.evaluate("document.getElementById('pgLbl').textContent"); print('AUTO',lbl); check(lbl=='Pöytä 2 / 2','auto switch')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(1200)
        vis=await pg.evaluate("__bv.Bar.visible()"); print('ESC closes',not vis); check(not vis,'esc')
        # esikatselu asetuksista
        await pg.evaluate("Object.assign(__bv.PREFS,{bar:true,own:true,tAuto:false,tMax:6,rot:true,soft:false})")
        await pg.click('#setBtn'); await pg.wait_for_timeout(500); await pg.click('#barPrevBtn'); await pg.wait_for_timeout(4200)
        print('PREVIEW', await pg.evaluate("[__bv.Bar.isPreview(),__bv.Bar.tables().map(t=>t.length),document.getElementById('settings').open]"))
        await pg.screenshot(path=P+'preview.png')
        # !juoma kesken esikatselun: lasi vaihtuu
        await pg.evaluate("__bv.onChat('jukeboksi','Jukeboksi','!juoma kossuvissy','esim0')")
        await pg.wait_for_timeout(1200); await pg.screenshot(path=P+'preview_swap.png')
        print('SWAP', await pg.evaluate("__bv.Bar.people().find(p=>p.id==='esim0')?.drinkName"))
        await pg.click('#barClose'); await pg.wait_for_timeout(1200)
        check(not await pg.evaluate("__bv.Bar.visible()"),'close btn')
        # roskasyöte: ei HTML:ää
        await pg.evaluate("""__bv.onChat('x','<img src=x onerror=alert(1)>','!juoma <b>kossu</b><script>','123')""")
        await pg.wait_for_timeout(300)
        inj=await pg.evaluate("[...document.querySelectorAll('#picks img')].map(i=>i.getAttribute('src'))"); print('INJ imgs',inj)
        check(all(s.startswith('baari/') for s in inj),'no injected img')
        await pg.screenshot(path=P+'setup_after.png', full_page=True)
        print('errors', errs); print('FAILS', fails)
        await b.close()
asyncio.run(main())
