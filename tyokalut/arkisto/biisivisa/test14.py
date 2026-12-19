# Nirmo + paikallinen puhepalvelu (stub 127.0.0.1:8643): ääni haetaan palvelusta, nimikuittaus puhutaan, mute katkaisee
import asyncio, sys
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':1280,'height':720}); errs=[]; posts=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('request',lambda r: posts.append(r.post_data) if r.url.endswith('/puhu') else None)
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.clock.install()
        await pg.goto('http://localhost:8765/biisivisa.html?testi'); await pg.clock.run_for(1500)
        await pg.click('#testBtn'); await pg.clock.run_for(1500)
        await pg.click('[data-g="Pop"]'); await pg.clock.run_for(800)
        await pg.click('#nirmoCard'); await pg.clock.run_for(500)
        await pg.click('#setBtn'); await pg.wait_for_timeout(1500); await pg.clock.run_for(500)
        print('STAT', await pg.evaluate("document.getElementById('nStat').textContent"))
        await pg.click('#nTest'); await pg.wait_for_timeout(2500)
        print('TEST BTN', await pg.evaluate("document.getElementById('nStat').textContent"))
        await pg.evaluate("document.getElementById('count').value='5'"); await pg.click('#setDone')
        await pg.evaluate("document.getElementById('bots').value=8; window.__okP=0.2")
        await pg.click('#startBtn')
        got=set(); last=None
        for i in range(2400):
            await pg.clock.run_for(250)
            if i%4==0: await pg.wait_for_timeout(30)
            s=await pg.evaluate("({q:__bv.Nirmo._q(), phase:__bv.S.phase, next:!document.getElementById('nextBtn').classList.contains('hidden'), stop:!document.getElementById('stopBtn').classList.contains('hidden'), lock:document.getElementById('lock').textContent})")
            c=s['q']['cur']
            if c and c!=last: print('SAY',s['phase'],c['cat'],'audio',c['audio'],'|',c['text'][:70]); got.add((c['cat'],c['audio']))
            last=c
            if c and c['cat']=='named' and c['audio'] and 'mute' not in got:
                await pg.click('#nirmo .nm-mute'); await pg.clock.run_for(100)
                print('AFTER MUTE', await pg.evaluate("__bv.Nirmo._q().cur"), await pg.evaluate("document.querySelector('#nirmo .nm-say').textContent.slice(0,40)"))
                got.add('mute'); await pg.click('#nirmo .nm-mute')
            if s['phase']=='drinking' and 'mute' in got: break
            if 'lukitse' in s['lock'].lower(): await pg.keyboard.press('2')
            if s['stop'] or s['next']: await pg.keyboard.press('Space')
        print('VOICE', (await pg.evaluate("__bv.Nirmo._q()"))['voice'])
        print('POSTS', len(posts), [x[:60] for x in posts if x][:8])
        print('errors', errs)
        await b.close()
asyncio.run(main())
