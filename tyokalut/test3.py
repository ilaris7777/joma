import asyncio, time
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1500,'height':860}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.goto('http://localhost:8765/biisivisa.html')
        await pg.check('#testMode'); await pg.select_option('#count','10'); await pg.select_option('#delay','3')
        await pg.click('[data-g="Sekoitus"]'); await pg.click('#startBtn')
        shots=set(); t0=time.time(); log=[]
        while time.time()-t0<330:
            await pg.wait_for_timeout(700)
            st=await pg.evaluate("""({ov:document.getElementById('ov').className, next:!document.getElementById('nextBtn').classList.contains('hidden'), lbl:document.getElementById('nextBtn').textContent, stop:!document.getElementById('stopBtn').classList.contains('hidden'), q:document.getElementById('qnum').textContent, prompt:document.getElementById('prompt').textContent, lock:document.getElementById('lock').textContent})""")
            key=(st['ov'],st['lbl'].strip()[:20],st['prompt'][:20])
            if not log or log[-1]!=key: log.append(key)
            for name,cond in [('intro',st['ov']=='intro'),('count',st['ov']=='count'),('vote','Vastaa chattiin' in st['prompt']),('reveal',st['prompt']=='Oikea vastaus' and st['ov'] in ('hidden','')),('drink',st['ov']=='drink'),('board',st['ov']=='board')]:
                if cond and name not in shots: shots.add(name); await pg.screenshot(path=f'/tmp/bv/t3_{name}.png')
            if 'lukitse' in st['lock']: await pg.keyboard.press('2')
            if st['stop']: await pg.keyboard.press('Space')
            elif st['next']: await pg.wait_for_timeout(1500); await pg.keyboard.press('Space')
            if st['ov']=='board': await pg.wait_for_timeout(1000); break
        for l in log: print(l)
        print('errors',errs)
        await b.close()
asyncio.run(main())
