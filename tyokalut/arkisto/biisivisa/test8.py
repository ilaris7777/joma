import asyncio, json, sys
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0].replace("this.setVolume=v=>{window.__vol=v};","this.setVolume=v=>{window.__vol=v};this.getVolume=()=>window.__vol??100;window.__p=this;let mu=false;this.mute=()=>{mu=true};this.unMute=()=>{mu=false};this.isMuted=()=>mu;")
W=int(sys.argv[1]) if len(sys.argv)>1 else 1920
H=int(sys.argv[2]) if len(sys.argv)>2 else 1080
GENRE=sys.argv[3] if len(sys.argv)>3 else 'Suomalainen iskelmä'
NQ=sys.argv[4] if len(sys.argv)>4 else '5'
P=f'/tmp/bv/shots8/{W}_'
async def snap(pg,name,real=900):
    await pg.wait_for_timeout(real); await pg.screenshot(path=P+name+'.png')
async def main():
    import os; os.makedirs('/tmp/bv/shots8',exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':W,'height':H}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' and 'favicon' not in m.text else None)
        pg.on('requestfailed',lambda r: errs.append('reqfail:'+r.url) if 'youtube' not in r.url else None)
        pg.on('response',lambda r: errs.append(f'http{r.status}:'+r.url) if r.status>=400 else None)
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.clock.install()
        await pg.goto('http://localhost:8765/biisivisa.html'); await pg.clock.run_for(1500)
        await snap(pg,'01_connect')
        await pg.click('#testBtn'); await pg.clock.run_for(1500)
        await pg.click(f'[data-g="{GENRE}"]'); await pg.clock.run_for(1500)
        await snap(pg,'02_setup',1500)
        await pg.click('#setBtn'); await pg.clock.run_for(600); await snap(pg,'02b_settings',600)
        await pg.select_option('#count',NQ); await pg.click('#setDone')
        await pg.evaluate("document.getElementById('bots').value=14")
        await pg.evaluate('window.__ask=true; window.__okP=0.2; window.__picks=6')
        for m in ['Pekka !juoma päärynäsidukka','Mirja !drink viski fantalla','Ville !juoma','Ville !juoma kossuvissy','Testi !juoma asdfqwer','Pois !juoma lonkero']:
            n,_,t=m.partition(' '); await pg.evaluate('([u,n,t])=>__bv.onChat(u,n,t)',['t_'+n.lower(),n,t]); await pg.clock.run_for(1700)
        await pg.evaluate("__bv.onChat('t_pois','Pois','!juoma pois')"); await pg.clock.run_for(300)
        await snap(pg,'02c_picks',300)
        print('PICKS', await pg.evaluate("JSON.stringify([...__bv.S.picks].map(([k,v])=>[k,v.d,v.id]))"))
        await pg.click('#startBtn')
        seen=set(); log=[]; voted=0
        for step in range(5000):
            await pg.clock.run_for(300)
            st=await pg.evaluate("""({ov:document.getElementById('ov').className, bar:document.getElementById('bar').className, next:!document.getElementById('nextBtn').classList.contains('hidden'), lbl:document.getElementById('nextBtn').textContent, stop:!document.getElementById('stopBtn').classList.contains('hidden'), prompt:document.getElementById('prompt').textContent, lock:document.getElementById('lock').textContent, pt:document.getElementById('ptLbl').textContent, vol:window.__vol, mu:window.__p?window.__p.isMuted():null, st:window.__p?window.__p.getPlayerState():-1, seats:document.querySelectorAll('#seats .pub-seat').length, done:document.querySelectorAll('#seats .pub-seat.done').length, pg:document.getElementById('pgLbl').textContent, right:!!document.querySelector('#ov .tcol.right'), phase:__bv.S.phase})""")
            key=(st['ov'],'bar' if 'on' in st['bar'] else '',st['pt'],st['lbl'].strip()[:22],st['prompt'][:30])
            if not log or log[-1]!=key: log.append(key); print(step, key, 'seats',st['seats'],'pg',st['pg'],'phase',st['phase'])
            if st['ov'] in ('intro','count') and st['st']==1 and not st['mu'] and (st['vol'] or 0)>0: print('!!! AUDIBLE BEFORE LISTEN', st['ov'], st['vol'])
            def once(n):
                if n in seen: return False
                seen.add(n); return True
            if st['stop'] and once('listen'): await snap(pg,'03_listen',1200)
            if 'Äänestys' in st['prompt'] and st['phase']=='vote':
                if once('vote'):
                    for m in ['Pekka a','Mirja b','Ville c','Testi a','Pekka c']:
                        await pg.fill('#testIn',m); await pg.press('#testIn','Enter')
                    await pg.clock.run_for(4000); await snap(pg,'04_vote',800)
                    print('PEKKA vote', await pg.evaluate("JSON.stringify(__bv.S.votes.get('t_pekka'))"))
            if st['ov']=='tally' and once('tally'):
                print('BGVOL at tally', await pg.evaluate('[window.__vol, window.__p.getPlayerState()]'))
                await pg.clock.run_for(2500); await snap(pg,'05_tally',900)
            if st['right'] and once('right'):
                await pg.clock.run_for(1500); print('VOL at reveal', await pg.evaluate('window.__vol')); await snap(pg,'06_right',1200)
            if 'on' in st['bar'] and st['seats'] and once('table'):
                await pg.clock.run_for(5200); await snap(pg,'07_table',2600)
                info=await pg.evaluate("JSON.stringify({tables:__bv.Bar.tables().map(t=>t.map(p=>p.name+':'+p.drinkName+(p.auto?'*':''))), say:document.getElementById('pubSay').innerText})")
                print('BAR', info)
                await pg.keyboard.press('ArrowRight'); await pg.clock.run_for(1200); await snap(pg,'07b_table2',1500)
                print('page after →', await pg.evaluate("document.getElementById('pgLbl').textContent"))
            if st['pt']=='Juoma käteen' and once('warn'): await pg.clock.run_for(1200); await snap(pg,'08_warn',400)
            if st['pt']=='Juokaa!' and once('drink'): await pg.clock.run_for(9000); await snap(pg,'09_drink',600); print('DONE now', await pg.evaluate("document.getElementById('pubDone').textContent"))
            if 'Aika loppui' in st['pt'] and once('dd'): await pg.clock.run_for(1500); await snap(pg,'10_done',400)
            if st['ov']=='mentions' and once('ment'): await pg.clock.run_for(12000); await snap(pg,'11_mentions',9000)
            if st['ov']=='end' or ('Uusi peli' in st['lbl']): await snap(pg,'12_end',1500); break
            if 'lukitse' in st['lock'].lower(): await pg.keyboard.press('2')
            if st['stop']: await pg.keyboard.press('Space')
            elif st['next']: await pg.keyboard.press('Space')
        print('errors',errs[:12])
        await b.close()
asyncio.run(main())
