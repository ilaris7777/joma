import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':880,'height':850})
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body='',content_type='text/javascript'))
        await pg.goto('http://localhost:8765/biisivisa.html'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/bv/narrow.png'); await b.close()
asyncio.run(main())
