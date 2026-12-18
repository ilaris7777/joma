import asyncio, time, json
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0].replace("this.setVolume=v=>{window.__vol=v};","this.setVolume=v=>{window.__vol=v};this.getVolume=()=>window.__vol??100;")
W=int(__import__('sys').argv[1]) if len(__import__('sys').argv)>1 else 1500
async def game(pg, tag, shots_want):
    await pg.select_option('#count','5'); await pg.select_option('#delay','3')
    await pg.click('[data-g="Hardstyle"]'); await pg.click('#startBtn')
    log=[]; shots=set()
    for step in range(3000):
        await pg.clock.run_for(400)
        st=await pg.evaluate("""({ov:document.getElementById('ov').className, next:!document.getElementById('nextBtn').classList.contains('hidden'), lbl:document.getElementById('nextBtn').textContent, stop:!document.getElementById('stopBtn').classList.contains('hidden'), prompt:document.getElementById('prompt').textContent, lock:document.getElementById('lock').textContent, dt:(document.getElementById('dtNum')||{}).textContent||'', feed:[...document.querySelectorAll('#feed .bub')].map(b=>b.textContent).slice(0,1)})""")
        key=(st['ov'],st['lbl'].strip()[:24])
        if not log or log[-1][:2]!=key: log.append(key+(st['feed'][:1],))
        if st['ov']=='drink' and 'Aika loppui' in st['dt'] and 'drink' in shots_want and 'drink' not in shots:
            shots.add('drink'); await pg.screenshot(path=f'/tmp/bv/m_{tag}_drink.png')
        if st['ov']=='mentions':
            await pg.clock.run_for(12000); await pg.screenshot(path=f'/tmp/bv/m_{tag}_ment.png')
            await pg.keyboard.press('Space'); await pg.clock.run_for(3000)
            await pg.screenshot(path=f'/tmp/bv/m_{tag}_end.png'); break
        if st['ov']=='end': await pg.screenshot(path=f'/tmp/bv/m_{tag}_end.png'); break
        if 'lukitse' in st['lock']: await pg.keyboard.press('1')
        if st['stop']: await pg.keyboard.press('Space')
        elif st['next']: await pg.keyboard.press('Space')
    return log
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':W,'height':860}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css'))
        await pg.clock.install()
        await pg.goto('http://localhost:8765/biisivisa.html'); await pg.clock.run_for(1000)
        await pg.click('#testBtn'); await pg.clock.run_for(1000)
        for g in (1,2):
            log=await game(pg, f'{W}_{g}', {'drink'})
            for l in log: print(l)
            print('--- phase', await pg.evaluate('document.getElementById("nextBtn").textContent'))
            if g==1:
                # taustakierto
                for i in range(6):
                    await pg.clock.run_for(40000 if i==0 else 14000); await pg.clock.run_for(1500)
                    h=await pg.evaluate("document.querySelector('#ov h2')?.textContent")
                    print('loop',i,h); await pg.screenshot(path=f'/tmp/bv/m_{W}_loop{i}.png')
                await pg.keyboard.press('Space'); await pg.clock.run_for(800)
                print('after key', await pg.evaluate("document.querySelector('#ov h2')?.textContent"))
                await pg.click('#nextBtn'); await pg.clock.run_for(1200)
        data=await pg.evaluate("localStorage.getItem('juomapelit_v1')")
        d=json.loads(data)['testi']
        print('fast', sorted([(v.get('f'),k) for k,v in d['all'].items() if v.get('f')])[:5])
        print('games', list(d['games']), list(d['games']['biisivisa']['all'].items())[:3])
        print('errors',errs)
        await b.close()
asyncio.run(main())
