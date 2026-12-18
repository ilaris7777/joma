import asyncio, sys
from playwright.async_api import async_playwright
MOCK="""window.YT={Player:function(el,cfg){const self=this;let t=0,state=-1,vid=cfg.videoId;
this.getCurrentTime=()=>t;this.getDuration=()=>200;this.getPlayerState=()=>state;this.setVolume=v=>{window.__vol=v};this.playVideo=()=>{state=1};this.pauseVideo=()=>{state=2};this.seekTo=x=>{t=x};this.loadVideoById=id=>{vid=id;t=0;state=1};this.getVideoData=()=>({video_id:vid});
setInterval(()=>{if(state===1)t+=1},250);setTimeout(()=>cfg.events.onReady({target:self}),100);}};setTimeout(()=>window.onYouTubeIframeAPIReady(),50);"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1600,'height':900})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://localhost:8765/biisivisa.html')
        await pg.screenshot(path='/tmp/bv/s0.png')
        await pg.check('#testMode'); await pg.select_option('#count','5')
        await pg.click('[data-g="Pop"]'); await pg.click('#startBtn')
        for q in range(5):
            await pg.wait_for_timeout(3000)
            if q==0: await pg.keyboard.press('s'); await pg.screenshot(path='/tmp/bv/s1.png')
            await pg.wait_for_function("!document.getElementById('stopBtn').classList.contains('hidden')",timeout=20000)
            await pg.keyboard.press('Space')
            await pg.wait_for_timeout(5600)
            await pg.keyboard.press(str(1+q%3))
            await pg.fill('#testIn','Ilari_testi b'); await pg.press('#testIn','Enter')
            await pg.wait_for_timeout(15000)
            if q==0: await pg.screenshot(path='/tmp/bv/s2.png')
            await pg.wait_for_timeout(6000)
            if q==0: await pg.screenshot(path='/tmp/bv/s3.png')
            await pg.click('body'); await pg.keyboard.press('Space')
            await pg.wait_for_timeout(4500)
            if q in (0,4): await pg.screenshot(path=f'/tmp/bv/s4_{q}.png')
            await pg.keyboard.press('Space')
        await pg.wait_for_timeout(1000)
        await pg.screenshot(path='/tmp/bv/s5.png')
        print('phase', await pg.evaluate("document.getElementById('ov').className"))
        print('errors',errs)
        await b.close()
asyncio.run(main())
