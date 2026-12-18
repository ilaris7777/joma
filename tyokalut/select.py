import json, re, glob, unicodedata, collections
G=['Pop','Rock','Hip hop','R&B','EDM','Metal','Heavy','2000-luvun hitit','Hardstyle','Hardcore','Dubstep',"90's dance",'Suomalainen iskelmä','Suomirock 80–90','Synthwave',"80's disco",'Suomi']
FIP={'Suomi','Suomalainen iskelmä','Suomirock 80–90'}
SPEC={'Metal','Heavy','Hardstyle','Hardcore','Dubstep','Synthwave',"80's disco",'Suomalainen iskelmä','Suomirock 80–90'}
FI_ALLOW={'darude','the rasmus','nightwish','him','bomfunk mcs','poets of the fall','lordi','children of bodom','apocalyptica','sunrise avenue','amorphis','stratovarius','sonata arctica','hanoi rocks','negative','the 69 eyes','beats and styles','waldos people','bomfunk mc s','kaija koo','alma','isac elliot','robin','sanni','haloo helsinki','yona','cheek','jvg','teflon brothers','kaarija','bess','lauri tahka','antti tuisku','dingo','popeda','eppu normaali','hassisen kone','yo','neljä ruusua','nelja ruusua','zen cafe','pmmp','apulanta','eppu','kolmas nainen','leevi and the leavings','juice leskinen','j karjalainen','frederik','katri helena','kari tapio','jari sillanpaa','paula koivuniemi','arja koriseva','kikka','topi sorsakoski','danny','irwin goodman','tapio rautavaara','vesa matti loiri','arttu wiskari','erin','jenni vartiainen','chisu','vesala','behm','elastinen','pikku g','mikael gabriel','sakari kuosmanen','matti ja teppo','vicky rosti','marion rung','lea laven','fredi','kirka','agents','eino gron','olavi virta','reijo taipale','laila kinnunen','tapani kansa','pepe willberg','hector','juha tapio','haloo helsinki!','happoradio','eput','sielun veljet','ultra bra','mokoma','kotiteollisuus','stam1na','children of bodom','ensiferum','turmion katilot','korpiklaani','battle beast','blind channel','lordi','gasellit','ibe','william','etta','sexmane','costi','averagekidluke','vilma alina','olavi uusivirta','nikke ankara','jannika b','anssi kela','maija vilkkumaa','egotrippi','scandinavian music group','rajaton','yup','mamba','kake randelin','frederik','dingo','tehosekoitin','miljoonasade','raptori','lapinlahden linnut','hurriganes','wigwam','tasavallan presidentti','eppu normaali','sleepy sleepers','mamba','bomfunk mcs','dj orkidea','jaakko teppo','kalle lindroth','jonne aaron','tommi lantinen','ville valo','michael monroe','andy mccoy','samuli putro','ismo alanko','tuomari nurmio','pave maijanen','lasse martenson','kim lonnholm'}
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
JUNK=re.compile(r'\b(live|karaoke|instrumental|acoustic|cover|medley|tribute|demo|skit|intro|interlude|8d|sped up|slowed|nightcore|reprise|unplugged|orchestral|piano version)\b',re.I)
def clean(t):
    t=re.sub(r'\s*[\(\[](feat|ft|with)\.?[^\)\]]*[\)\]]','',t,flags=re.I)
    t=re.sub(r'\s*[\(\[][^\)\]]*(remaster|version|edit|mono|stereo|single|mix\)|from |deluxe|anniversary|bonus)[^\)\]]*[\)\]]','',t,flags=re.I)
    t=re.sub(r'\s+-\s+.*(remaster|version|edit|mono|stereo|single|from |live).*$','',t,flags=re.I)
    return t.strip()
data={}
for g in G:
    fn='/tmp/bv/dz/g_'+''.join(c for c in g if c.isalnum())+'.json'
    data[g]=json.load(open(fn,encoding='utf-8'))['tracks']
appear=collections.defaultdict(lambda: collections.Counter())
for g,tr in data.items():
    for t in tr: appear[norm(t['a'])][g]+=t['n']
def aff(a,g):
    c=appear[norm(a)]; return c[g]/max(1,sum(c.values()))
def finnish(a):
    na=norm(a); c=appear[na]
    if na in FI_ALLOW or na.replace(' ','') in {x.replace(' ','') for x in FI_ALLOW}: return True
    fi=sum(c[g] for g in FIP); return fi/max(1,sum(c.values()))>=.75
FIW=re.compile(r'[äöå]|\b(ja|on|se|mä|sä|en|ei|kun|minä|sinä|mun|sun|me|te|ne|yö|tää|toi|olen|oot|rakkaus|rakastan|kaikki|vaan|jos|niin|mut|tai|joka|nyt|vielä|aina|koskaan|tänään|huomenna|kesä|talvi|kaupunki|tyttö|poika|nainen|mies|sydän|elämä|laulu|tuuli|meri|taivas|maa|tie|kotiin|kanssa|ilman|takana|sinne|tänne|hei|moi|kiitos|anna|ota|tule|mene|pidä|lähde|kuu|aurinko|valo|pimeä)\b',re.I)
def fiword(r):
    na=norm(r['a'])
    return na in FI_ALLOW or na.replace(' ','') in {x.replace(' ','') for x in FI_ALLOW} or bool(FIW.search(r['t']+' '+r['a']))
out={}
for g in G:
    agg={}
    for t in data[g]:
        if not (120<=t['dur']<=360): continue
        if JUNK.search(t['t']): continue
        ct=clean(t['ts'] if len(t['ts'])>2 else t['t'])
        if not ct: continue
        k=(norm(t['a']),norm(ct))
        a=agg.get(k)
        if not a or t['rank']>a['rank']: agg[k]=dict(a=t['a'],t=ct,did=t['id'],aid=t['aid'],rank=t['rank'],dur=t['dur'],n=(a['n'] if a else 0)+t['n'])
        else: a['n']+=t['n']
    rows=list(agg.values())
    if g in FIP: rows=[r for r in rows if finnish(r['a']) and fiword(r)]
    else:
        thr=.45 if g in SPEC else .2
        rows=[r for r in rows if aff(r['a'],g)>=thr]
    # max 4 songs per artist (variety)
    rows.sort(key=lambda r:-r['rank']*(1+.25*(min(r['n'],5)-1)))
    per=collections.Counter(); sel=[]
    cap=8 if g=='Suomi' else 4
    for r in rows:
        if per[norm(r['a'])]>=cap: continue
        per[norm(r['a'])]+=1; sel.append(r)
    K=900 if g=='Suomi' else 220
    out[g]=sel[:K]
    print(g,len(rows),len(out[g]),'|',', '.join(f"{r['a']} – {r['t']}" for r in out[g][:8]))
json.dump(out,open('/tmp/bv/dz/cands.json','w',encoding='utf-8'),ensure_ascii=False)
