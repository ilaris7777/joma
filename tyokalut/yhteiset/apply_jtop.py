import sys
js=open('/tmp/shared/jtop.js').read(); css=open('/tmp/shared/jtop.css').read()
for p in sys.argv[1:]:
    s=open(p,encoding='utf-8').read()
    if 'joma_aanenvoimakkuus' in s: print('already',p); continue
    def R(a,b):
        global s; assert s.count(a)==1,(p,a[:60]); s=s.replace(a,b)
    R('</style>', css+'</style>')
    R('<button id="fsBtn" class="icon" title="Koko näyttö" aria-label="Koko näyttö"><svg class="ic"><use href="#expand"/></svg></button>',
      '<button id="fsBtn" class="icon" title="Koko näyttö" aria-label="Koko näyttö"><svg class="ic"><use href="#expand"/></svg></button>\n      <div class="jtop"></div>')
    if '<div class="chead"><div class="logo"><span class="wv"><i></i><i></i><i></i><i></i><i></i></span>Biisivisa</div></div>' in s:
        R('<div class="chead"><div class="logo"><span class="wv"><i></i><i></i><i></i><i></i><i></i></span>Biisivisa</div></div>','<div class="chead"><div class="logo"><span class="wv"><i></i><i></i><i></i><i></i><i></i></span>Biisivisa</div><div class="jtop" data-games="0"></div></div>')
    R('events: { onReady: e => { ', 'events: { onReady: e => { JomaVol.wrapYT(e.target); ')
    R('</body>', '<script>\n'+js+'</script>\n</body>')
    open(p,'w',encoding='utf-8').write(s); print('ok',p)
