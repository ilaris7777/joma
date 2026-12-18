# Nirmo AI -juontaja: valinta, asetukset, hahmo, mykistys, hiljaiset vaiheet, pöytäkuittaukset nimellä
import asyncio, json, sys, os
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0].replace("this.setVolume=v=>{window.__vol=v};","this.setVolume=v=>{window.__vol=v};this.getVolume=()=>window.__vol??100;window.__p=this;let mu=false;this.mute=()=>{mu=true};this.unMute=()=>{mu=false};this.isMuted=()=>mu;")
W=int(sys.argv[1]) if len(sys.argv)>1 else 1920
H=int(sys.argv[2]) if len(sys.argv)>2 else 1080
GENRE=sys.argv[3] if len(sys.argv)>3 else 'Heavy'
URL=sys.argv[4] if len(sys.argv)>4 else 'http://localhost:8765/biisivisa.html'
P=f'/tmp/bv/shots13/{W}_'
QUIET={'countdown','listen','fade','pre','vote','grace','gvote'}
async def snap(pg,name,real=700):
    await pg.wait_for_timeout(real); await pg.screenshot(path=P+name+'.png')
async def main():
    os.makedirs('/tmp/bv/shots13',exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':W,'height':H}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' and 'favicon' not in m.text and '8643' not in m.text and 'ERR_CONNECTION_REFUSED' not in m.text else None)
        pg.on('response',lambda r: errs.append(f'http{r.status}:'+r.url) if r.status>=400 else None)
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.clock.install()
        await pg.goto(URL); await pg.clock.run_for(1500)
        await pg.click('#testBtn'); await pg.clock.run_for(1500)
        await pg.click(f'[data-g="{GENRE}"]'); await pg.clock.run_for(1500)
        st=lambda: pg.evaluate("({card:document.getElementById('nirmoCard')?.getAttribute('aria-pressed'), state:document.getElementById('nirmoState')?.textContent, help:document.querySelector('.nm-help')?.hidden, active:__bv.Nirmo.active()})")
        print('CARD before', await st())
        await snap(pg,'01_setup_off')
        await pg.click('#nirmoCard'); await pg.clock.run_for(1200)
        print('CARD after click', await st())
        await snap(pg,'02_setup_on')
        await pg.click('#setBtn'); await pg.clock.run_for(3000)
        print('SETTINGS', await pg.evaluate("({box:!!document.querySelector('.pnirmo'), pick:document.getElementById('nPick').checked, talk:document.getElementById('nTalk').checked, names:document.getElementById('nNames').checked, vol:document.getElementById('nVol').value, stat:document.getElementById('nStat').textContent})"))
        await pg.evaluate("document.querySelector('.pnirmo').scrollIntoView()"); await snap(pg,'03_settings')
        await pg.evaluate("document.getElementById('count').value='5'"); await pg.click('#setDone')
        await pg.evaluate("document.getElementById('bots').value=12")
        await pg.evaluate("window.__ask=false; window.__okP=0.35; window.__picks=4; window.__botNames=['Pekka_92','kaljakoira','Mirja','TuopinTeemu','Liisa87','SaunaSami','DJ_Rauha','Ronja','Jaana','Masa','Esa','Kari']")
        # Liisa87 kieltää nimen
        await pg.evaluate("__bv.onChat('b_Liisa87','Liisa87','!nimi pois')"); await pg.clock.run_for(300)
        print('NONAME', await pg.evaluate("localStorage.getItem('nirmo_einimea')"))
        print('speechName', await pg.evaluate("['Pekka_92','kaljakoira','TuopinTeemu','DJ_Rauha','Liisa87','Mökki_Make','xX_420_Xx','perkele666'].map(n=>__bv.Nirmo.speechName(n))"))
        await pg.click('#startBtn')
        seen=set(); log=[]; said=[]; viol=[]; lastcur=None; hlok=[]
        for step in range(5000):
            await pg.clock.run_for(250)
            s=await pg.evaluate("""(()=>{const q=__bv.Nirmo._q(), n=document.getElementById('nirmo'); const hl=[...document.querySelectorAll('#bar .pub-seat.nirmo-hl')].map(li=>li.dataset.u);
              return {phase:__bv.S.phase, ov:document.getElementById('ov').className, bar:document.getElementById('bar').className.includes('on'), next:!document.getElementById('nextBtn').classList.contains('hidden'), stop:!document.getElementById('stopBtn').classList.contains('hidden'), lock:document.getElementById('lock').textContent, lbl:document.getElementById('nextBtn').textContent,
                q, shown:n&&!n.hidden, side:n&&n.dataset.side, talk:n&&n.classList.contains('talk'), hl, wrong:(__bv.S.drinkers?.wrong||[]).map(w=>w.u), rect:n&&!n.hidden?n.getBoundingClientRect().toJSON():null, gl:n&&n.classList.contains('gl')}})()""")
            c=s['q']['cur']
            if c and (s['phase'] in QUIET): viol.append((s['phase'],c['cat']))
            if c and c!=lastcur:
                said.append((s['phase'],c['cat'],c['text'],c.get('u'),c['audio'])); print('SAY',step,s['phase'],c['cat'],'|',c['text'],'| u=',c.get('u'),'audio',c['audio'],'side',s['side'])
            if c and c.get('u'):
                ok=s['hl']==[c['u']] and c['u'] in s['wrong']; hlok.append(ok)
                if not ok: print('HL MISS',step,s['phase'],c['u'],s['hl'])
            lastcur=c
            key=(s['phase'],s['ov'],s['bar'])
            if not log or log[-1]!=key: log.append(key)
            def once(n):
                if n in seen: return False
                seen.add(n); return True
            if s['shown'] and once('shown'): print('WIDGET', s['side'], s['rect'], 'gl', s['gl']); await snap(pg,'04_intro',900)
            if c and c['cat']=='welcome' and once('welc'): await snap(pg,'05_welcome',300)
            if s['phase']=='listen' and once('listen'): await pg.clock.run_for(1500); await snap(pg,'06_listen',600)
            if s['phase']=='vote' and once('vote'):
                await pg.clock.run_for(1000); await snap(pg,'07_vote',300)
                # mykistys napista kesken pelin
                await pg.click('#nirmo .nm-mute'); await pg.clock.run_for(300)
                m1=await pg.evaluate("[__bv.PREFS.nirmoMute, document.getElementById('nirmo').classList.contains('muted')]")
                await pg.keyboard.press('m'); await pg.clock.run_for(300)
                m2=await pg.evaluate("[__bv.PREFS.nirmoMute, document.getElementById('nirmo').classList.contains('muted')]")
                print('MUTE click',m1,'M key',m2)
            if c and s['phase']=='reveal' and once('revealsay'): await snap(pg,'08_reveal_say',300)
            if c and c.get('u') and once('named'): await snap(pg,'09_named',300); print('NAMED hl',s['hl'],'wrong',s['wrong'][:6],'gl',s['gl'],'rect',s['rect'])
            if c and s['bar'] and not c.get('u') and once('tablesay'): await snap(pg,'09b_table_general',300)
            if s['bar'] and once('bar'): await pg.clock.run_for(2500); await snap(pg,'10_bar',500)
            if s['ov']=='end' or ('Uusi peli' in s['lbl']):
                await pg.clock.run_for(4000); await snap(pg,'12_end',900); break
            if 'lukitse' in s['lock'].lower(): await pg.keyboard.press('2')
            if s['stop'] or s['next']: await pg.keyboard.press('Space')
        # loppurepliikki
        for i in range(40):
            await pg.clock.run_for(250); q=await pg.evaluate("__bv.Nirmo._q()")
            c=q['cur']
            if c and c!=lastcur: said.append(('end',c['cat'],c['text'],None,c['audio'])); print('SAY end',c['cat'],'|',c['text'])
            lastcur=c
        cats=[x[1] for x in said]
        print('CATS',cats)
        print('QUIET VIOLATIONS',viol[:5])
        print('HL ok', all(hlok) if hlok else None, len(hlok))
        print('LIISA named?', any(x[3]=='b_Liisa87' for x in said))
        print('phases', [k[0] for k in log][:60])
        print('errors',errs[:12])
        await b.close()
asyncio.run(main())
