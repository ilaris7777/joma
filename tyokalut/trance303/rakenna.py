# Trance / 303 / Hardstyle+Hardcore vuosittain (Ilari 2026-12-19): kokoaa keruun tuloksista data/biisit/biisit-5..N.js
# ja data/esittajat-2.js. Syötteet /tmp/tr (keruu: Deezer-soittolistat -> diskografioiden julkaisuvuodet ->
# agenttien genretarkistus -> YouTube-haku). Ks. LUEMINUT.md.
# HUOM: biisit-5..13.js:ää on korjattu käsin tämän ajon jälkeen (väärät videot, tuplat, vuodet, m-kenttä). Uusi ajo hävittää korjaukset:
# siirrä ne ja aja node tyokalut/biisit/testi.cjs. Hyväksy video vain, kun sekä artisti että nimi ovat otsikossa tai kanavassa.
import json,re,glob,random,unicodedata,collections,math
random.seed(303)
T='/tmp/tr/'; ROOT='/home/user/joma/'
def norm(s):
    s=unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def base(t): return norm(re.sub(r'\s*[\(\[].*?[\)\]]|\s+-\s+.*$','',t))
def main_artist(a): return re.split(r' ft\. | feat\. | & | x | and |, ',a)[0]
# vakiintuneet duot: &-merkki kuuluu nimeen, joten vaihtoehdoissa ei saa lukea pelkkä "Above" tai "Blank"
DUOT={d.split(' & ')[0].lower():d for d in ['Aly & Fila','Above & Beyond','D-Block & S-te-Fan','Super8 & Tab','Kyau & Albert','Blank & Jones','Josh & Wesz','Harris & Ford','DJ Sakin & Friends','XiJaro & Pitch','Svenson & Gielen','Stoneface & Terminal','Agnelli & Nelson','Flamman & Abraxas','Voodoo & Serano','Smith & Pledger','Abyss & Judge','Styles & Breeze','Alex Sonata & TheRio','Gabriel & Dresden','Jam & Spoon','Hemstock & Jennings','Reese & Santonio','Nick & Danny Chatelain','Nalin & Kane','Holden & Thompson','Nico & Tetta']}
def naytto(a): m=main_artist(a); return DUOT.get(m.lower(),m)
yt={}
for f in ['yt.json','yt_b.json']:
    try: yt.update({k:v for k,v in json.load(open(T+f)).items() if 'id' in v})
    except FileNotFoundError: pass
def ytk(a,ts): return norm(main_artist(a))+'|'+norm(ts)
ART=json.load(open(T+'art.json')); ART={int(k):v for k,v in ART.items()}
MIXRE=re.compile(r'\s*[\(\[]\s*(original|radio|extended|club|vocal|album|single|main|short|uplifting|official|remaster|\d{4} remaster|edit\b|original version|radio version)[^)\]]*[\)\]]',re.I)
def clean(a,t):
    feat=None
    m=re.search(r'\s*[\(\[]\s*(?:feat\.?|ft\.?|featuring)\s+([^)\]]+)[\)\]]',t,re.I)
    if m: feat=m.group(1).strip(); t=t[:m.start()]+t[m.end():]
    for _ in range(3): t=MIXRE.sub('',t)
    t=re.sub(r'\s+-\s+(original|radio|extended|club)[^-]*$','',t,flags=re.I).strip()
    t=re.sub(r'\s*[\(\[][^)\]]*[\)\]]','',t).strip()  # kaikki sulkeet pois: vaihtoehdoissa ei saa olla miksausnimiä, jotka paljastaisivat oikean
    t=re.sub(r'\s+-\s+.*$','',t).strip()
    if feat and len(feat)<40: a=f'{a} ft. {feat}'
    return a,t
# olemassa olevat
EXI=set(); EXK=set()
src=''.join(open(f).read() for f in sorted(glob.glob(ROOT+'data/biisit/biisit-[1-4].js')))
for m in re.finditer(r'"a":"(.*?)","t":"(.*?)","id":"(.*?)"',src): EXI.add(m.group(3)); EXK.add(norm(main_artist(m.group(1)))+'|'+base(m.group(2)))
used=set(EXI); usedk=set(EXK); songs=[]
def take(c,g,y):
    k=ytk(c['a'],c.get('ts') or c['t']); r=yt.get(k)
    if not r or r['id'] in used: return False
    a,t=clean(c['a'],c['t']); kk=norm(main_artist(a))+'|'+base(t)
    if kk in usedk or not t: return False
    used.add(r['id']); usedk.add(kk)
    songs.append(dict(g=g,a=a,t=t,id=r['id'],y=y,aid=c.get('aid'),rank=c.get('rank',0))); return True
Y=json.load(open(T+'years3.json')); stat={}
for g in ['Trance','Hardstyle','Hardcore']:
    stat[g]=[]
    for y in range(2000,2027):
        n=0
        for c in Y[g][str(y)]:
            if n>=50: break
            if take(c,g,y): n+=1
        stat[g].append(n)
# 303: agentin hylkäämät pois, "y" ensin suosiojärjestyksessä, sitten "?"
V=json.load(open('/tmp/agent/303_vetted.json')); L=json.load(open(T+'c303.json'))
X=[dict(a=a,t=t,ts=t) for a,t in V['extra']]
order=[e for i,e in enumerate(L) if V['verdicts'].get(str(i))=='y']+X+[e for i,e in enumerate(L) if V['verdicts'].get(str(i))=='?']
n303=0
for e in order:
    y=None  # Deezerin päiväys on 303-biiseillä usein uusintajulkaisun, joten vuotta ei näytetä
    if take(e,'303',y): n303+=1
    if n303>=650: break
stat['303']=n303
# harhautukset x: sa (sama artisti, oikea biisi), sw (samankaltainen artisti + oikea nimi), sd/ra (samankaltaisen artistin biisi), yr (saman genren aikalainen)
byA=collections.defaultdict(list)
for s in songs: byA[norm(main_artist(s['a']))].append(s)
allS=songs
def tops(aid): return [t for t,_ in (ART.get(aid,{}).get('top') or [])]
def rel(aid): return [n for _,n in (ART.get(aid,{}).get('rel') or [])]
nameToAid={}
for aid,v in ART.items():
    for rid,n in v.get('rel',[]): nameToAid.setdefault(norm(n),rid)
for s in songs:
    A=main_artist(s['a']); B=base(s['t']); x=[]; seen={norm(A)+'|'+B}
    def add(code,a,t):
        a2,t2=clean(a,t); t2=re.sub(r'\s*[\(\[].*?[\)\]]','',t2).strip(); k=norm(a2)+'|'+base(t2)
        if not t2 or k in seen or base(t2)==B and norm(a2)==norm(A) or len(t2)>48: return
        seen.add(k); x.append([code,naytto(a2),t2])
    own=[t for t in tops(s['aid']) if base(t)!=B]+[o['t'] for o in byA[norm(A)] if o is not s]
    random.shuffle(own)
    for t in own[:2]: add('sa',A,t)
    R=rel(s['aid']); random.shuffle(R)
    for r in R[:1]: add('sw',r,s['t'])
    k=0
    for r in R:
        cand=[o for o in byA.get(norm(r),[])]+[dict(t=t) for t in tops(nameToAid.get(norm(r)))][:3]
        if cand: add('sd',r,random.choice(cand)['t']); k+=1
        if k>=2: break
    peers=[o for o in allS if o['g']==s['g'] and o is not s and norm(main_artist(o['a']))!=norm(A) and (not s['y'] or not o['y'] or abs(o['y']-s['y'])<=2)]
    random.shuffle(peers)
    for o in peers:
        if len(x)>=7: break
        add('yr',o['a'],o['t'])
    s['x']=x[:8]
# esittäjätilan harhautukset uusille artisteille
EXA=set(re.findall(r'"([^"]+)":\[',open(ROOT+'data/esittajat-2.js').read()))
E2={}
for s in songs:
    A=naytto(s['a'])
    if A in EXA or A in E2: continue
    r=[n for n in rel(s['aid']) if norm(n)!=norm(A)][:5]
    if len(r)>=3: E2[A]=r
out=[{k:s[k] for k in ('g','a','t','id','y','x') if s.get(k) is not None} for s in songs]
# tiedostot alle 200 kt
parts=[]; cur=[]; size=0
for s in out:
    j=len(json.dumps(s,ensure_ascii=False))+1
    if size+j>185000 and cur: parts.append(cur); cur=[]; size=0
    cur.append(s); size+=j
parts.append(cur)
for f in glob.glob(ROOT+'data/biisit/biisit-*.js'):
    if int(re.search(r'-(\d+)\.js',f).group(1))>=5: __import__('os').remove(f)
for i,p in enumerate(parts):
    n=5+i
    open(ROOT+f'data/biisit/biisit-{n}.js','w').write(f'/* Biisivisan biisit, osa {n}: Trance, 303 sekä Hardstyle/Hardcore vuosittain 2000–2026 ({len(p)} biisiä). Lähde: tyokalut/trance303/rakenna.py */\n(globalThis.BIISIT ||= []).push(...'+json.dumps(p,ensure_ascii=False,separators=(',',':'))+');\n')
# 2026-12-24 alkaen harhautukset kootaan: E2:n rivit tyokalut/esittajat/all.txt:hen ja node tyokalut/esittajat/rakenna.cjs
open('/tmp/tr/esittajat-2.js','w').write('/* Esittäjämoodin harhautukset uusille artisteille (Trance, 303, Hardstyle, Hardcore): Deezerin samankaltaiset artistit. Lähde: tyokalut/trance303/rakenna.py */\nObject.assign(globalThis.ESITTAJAT ||= {}, '+json.dumps(E2,ensure_ascii=False,separators=(',',':'))+');\n')
print(json.dumps(stat)); print('songs',len(out),'files',len(parts),'esittajat',len(E2))
print(collections.Counter(len(s['x']) for s in out))
