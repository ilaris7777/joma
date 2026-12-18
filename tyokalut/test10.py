import asyncio, sys
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for W,H,g in [(860,760,'Suomalainen iskelmä'),(800,900,'Synthwave'),(600,900,'Metal'),(390,844,'EDM'),(1100,800,'Hardstyle'),(2560,1440,'Synthwave')]:
            pg=await b.new_page(viewport={'width':W,'height':H}); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
            await pg.goto('http://localhost:8765/biisivisa.html'); await pg.wait_for_timeout(700)
            if W==860: await pg.screenshot(path=f'/tmp/bv/shots10/{W}_connect.png')
            await pg.click('#testBtn'); await pg.wait_for_timeout(500)
            await pg.click(f'[data-g="{g}"]'); await pg.wait_for_timeout(1400)
            await pg.screenshot(path=f'/tmp/bv/shots10/{W}_setup.png')
            sb=await pg.evaluate("(()=>{const r=document.getElementById('startBtn').getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),innerHeight, document.documentElement.scrollHeight]})()")
            print(W,H,'startBtn',sb,'errs',errs)
            if W in (860,390):
                await pg.screenshot(path=f'/tmp/bv/shots10/{W}_setup_full.png',full_page=True)
            if W in (860,2560):
                await pg.click('#setBtn'); await pg.wait_for_timeout(600); await pg.screenshot(path=f'/tmp/bv/shots10/{W}_settings.png')
                await pg.fill('#pHost','gin tonic'); await pg.press('#pHost','Tab'); await pg.wait_for_timeout(200)
                print('host pick', await pg.evaluate("JSON.stringify(window.__bv.S.picks.get('__host'))"))
            await pg.close()
        await b.close()
asyncio.run(main())
