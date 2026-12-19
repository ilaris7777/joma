# uudet biisit + juomavinkit + Nirmo-pikanappi
import asyncio, json
from playwright.async_api import async_playwright
MOCK=open('/tmp/bvscripts/test.py').read().split('MOCK="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':1920,'height':1080}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        await pg.clock.install()
        await pg.goto('http://localhost:8765/biisivisa.html'); await pg.clock.run_for(1500)
        print('STREAMERS', await pg.evaluate("[...document.querySelectorAll('#connect button')].map(b=>b.textContent.trim()).filter(t=>t)"))
        await pg.screenshot(path='/tmp/bv/shots8/12_connect.png')
        await pg.click('#testBtn'); await pg.clock.run_for(1500)
        r=await pg.evaluate("""()=>{ const S=__bv.S; const g=[...document.querySelectorAll('[data-g]')].map(e=>e.dataset.g);
          return {cards:g, dupSuomi:g.filter(x=>x==='Suomi').length}; }""")
        print('GENRE CARDS',len(r['cards']),r['cards'],'Suomi cards',r['dupSuomi'])
        # jonot per genre + harhautukset kaikille biiseille (pickDecoys sisäinen -> testataan begin)
        await pg.click('[data-g="Suomi"]'); await pg.clock.run_for(800)
        await pg.screenshot(path='/tmp/bv/shots8/12_setup.png')
        await pg.evaluate("document.getElementById('count').value='5'")
        await pg.evaluate("document.getElementById('bots').value=6")
        await pg.click('#startBtn'); await pg.clock.run_for(4500)
        tips=await pg.evaluate("[...document.querySelectorAll('#picks .pick.tip')].map(e=>e.textContent)")
        print('START TIP',tips); await pg.screenshot(path='/tmp/bv/shots8/12_starttip.png')
        print('QUEUE', await pg.evaluate("__bv.S.queue.length+1"), 'song', await pg.evaluate("JSON.stringify(__bv.S.song)"))
        print('OPTS', await pg.evaluate("JSON.stringify([__bv.S.opts, __bv.S.dcodes])"))
        # uudet pelaajat
        for u in ['Uusi1','Uusi2','Uusi3','Uusi4']:
            await pg.evaluate("([u])=>__bv.onChat('t_'+u.toLowerCase(),u,'moi')",[u]); await pg.clock.run_for(300)
        await pg.clock.run_for(25000)
        tips=await pg.evaluate("[...document.querySelectorAll('#picks .pick.tip')].map(e=>e.textContent)")
        print('NEW TIP',tips); await pg.screenshot(path='/tmp/bv/shots8/12_newtip.png')
        # toisella kertaa ei uudestaan
        await pg.clock.run_for(15000)
        await pg.evaluate("__bv.onChat('t_uusi1','Uusi1','heippa')"); await pg.clock.run_for(30000)
        print('AGAIN', await pg.evaluate("[...document.querySelectorAll('#picks .pick.tip')].map(e=>e.textContent)"))
        print('ERRORS',errs)
        await b.close()
asyncio.run(main())
