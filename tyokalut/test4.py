import asyncio, time
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0].replace("this.setVolume=v=>{window.__vol=v};","this.setVolume=v=>{window.__vol=v};this.getVolume=()=>window.__vol??100;")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1500,'height':860}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.goto('http://localhost:8765/biisivisa.html')
        await pg.check('#testMode'); await pg.select_option('#count','5'); await pg.select_option('#delay','3')
        await pg.click('[data-g="Hardstyle"]'); await pg.click('#startBtn')
        shots=set(); t0=time.time(); log=[]; qs=0
        while time.time()-t0<170:
            await pg.wait_for_timeout(600)
            st=await pg.evaluate("""({ov:document.getElementById('ov').className, next:!document.getElementById('nextBtn').classList.contains('hidden'), lbl:document.getElementById('nextBtn').textContent, stop:!document.getElementById('stopBtn').classList.contains('hidden'), prompt:document.getElementById('prompt').textContent, lock:document.getElementById('lock').textContent, dt:(document.getElementById('dtNum')||{}).textContent||''})""")
            key=(st['ov'],st['lbl'].strip()[:24],st['prompt'][:24])
            if not log or log[-1]!=key: log.append(key)
            conds=[('intro',st['ov']=='intro'),('count',st['ov']=='count'),('listen','Kuuntele' in st['prompt'] and st['ov'] in ('hidden','') and st['stop']),('vote','Vastaa chattiin' in st['prompt']),('reveal',st['prompt']=='Oikea vastaus' and st['ov'] in ('hidden','')),('drink',st['ov']=='drink' and 'Juokaa! 1' in st['dt'])]
            for name,cond in conds:
                if cond and name not in shots: shots.add(name); await pg.screenshot(path=f'/tmp/bv/t4_{name}.png')
            if 'lukitse' in st['lock']: await pg.keyboard.press('1')
            if st['stop']:
                await pg.wait_for_timeout(1200)
                if 'listen' not in shots: continue
                await pg.keyboard.press('Space')
            elif st['next']: await pg.wait_for_timeout(800); await pg.keyboard.press('Space')
            if st['ov']=='drink' and 'Aika loppui' in st['dt']: qs+=1
            if 'drink' in shots and st['ov']=='intro' and qs: break
        for l in log: print(l)
        print('errors',errs)
        await b.close()
asyncio.run(main())
