# Nirmo pois: asetusten avaus ei kysele puhepalvelua; Nirmo päällä: kysyy. Lisäksi loppuruutu 820 px.
import asyncio
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':820,'height':760}); errs=[]; req=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('request',lambda r: req.append(r.url) if '8643' in r.url else None)
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.goto('http://localhost:8765/biisivisa.html?testi'); await pg.wait_for_timeout(1000)
        await pg.click('#testBtn'); await pg.wait_for_timeout(600); await pg.click('[data-g="Pop"]'); await pg.wait_for_timeout(400)
        await pg.click('#setBtn'); await pg.wait_for_timeout(1500)
        print('OFF: tts requests', len(req), await pg.evaluate("document.getElementById('nStat').textContent"))
        await pg.click('#nPick'); await pg.wait_for_timeout(3000)
        print('ON via settings: tts requests', len(req), await pg.evaluate("[document.getElementById('nStat').textContent, __bv.Nirmo.active()]"))
        await pg.click('#setDone'); await pg.evaluate("document.getElementById('bots').value=6")
        await pg.click('#startBtn'); await pg.wait_for_timeout(2500)
        await pg.evaluate("end()"); await pg.wait_for_timeout(8000)
        await pg.screenshot(path='/tmp/bv/shots13/820_15_end.png')
        print('errors', errs); await b.close()
asyncio.run(main())
