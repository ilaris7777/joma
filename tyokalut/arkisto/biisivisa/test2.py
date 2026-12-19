import asyncio
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for g in ['Sekoitus','Suomi']:
            pg=await b.new_page(viewport={'width':1600,'height':900}); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
            await pg.goto('http://localhost:8765/biisivisa.html')
            await pg.check('#testMode'); await pg.click(f'[data-g="{g}"]'); await pg.click('#startBtn')
            await pg.wait_for_timeout(1500)
            print(g, await pg.inner_text('#gname'), await pg.inner_text('#qnum'), errs)
        await b.close()
asyncio.run(main())
