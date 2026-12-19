import json,sys,re,math,unicodedata
sys.path.insert(0,'/tmp/tr'); from dz import get
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
def base(t): return norm(re.sub(r'\s*[\(\[].*?[\)\]]|\s+-\s+.*$','',t))
qs=['acid house','acid house classics','acid techno','acid trance','tb-303','303 acid','acid','acid techno classics','schranz','hard techno acid','acid rave','acid breaks','acid tech house','acid classics','303','acid house 90s','acid trance classics','hard acid techno','acid 2020','acid techno 2024','acid house 2023','acid rave classics','acid house 1988','acid techno 90s','acid techno 2023','acid tekno','acid trance 90s','acid underground','acid house anthems','acid house 2024','acid 303 techno','acid rave 2024','acid techno 2025','tb303','acid bangers','acid house music','acid techno 2022','acid house 2025','acid trance 2024','303 techno','acid house 2000s','acid electro','acid jams','acid techno mix','hard acid','acid core','acidcore','acid house hits','acid techno essentials','acid house essentials','303 classics','acid trance anthems','303 bassline']
pls={}
for q in qs:
    for p in get('search/playlist',q=q,limit=25).get('data',[]):
        ti=p['title']
        if p['nb_tracks']>=15 and re.match(r'\W*(hard |old school )?(acid|tb.?303|303)\b',ti,re.I) and len(ti)<40 and not re.search(r'jazz|lounge|chill|rock|rap|lofi|lo-fi',ti,re.I): pls[p['id']]=(ti,p['nb_tracks'])
T={}
for pid,(ti,nb) in pls.items():
    key=norm(ti)[:30]
    for idx in range(0,min(nb,300),100):
        data=get(f'playlist/{pid}/tracks',index=idx,limit=100).get('data',[])
        for t in data:
            if 'artist' not in t: continue
            k=norm(t['artist']['name'])+'|'+base(t.get('title_short') or t['title'])
            e=T.setdefault(k,dict(a=t['artist']['name'],t=t['title'],ts=t.get('title_short'),P=set(),rank=0,dur=t.get('duration',0),did=t['id'],alb=t['album']['id']))
            e['P'].add(key)
            if t.get('rank',0)>e['rank']: e.update(rank=t['rank'],did=t['id'],t=t['title'],dur=t.get('duration',0),alb=t['album']['id'])
        if len(data)<100: break
C={}
for line in open('seed303.txt'):
    a,t=line.strip().split('|')
    r=get('search',q=f'{a} {t}',limit=10).get('data',[])
    r=[x for x in r if norm(a) in norm(x['artist']['name']) or norm(x['artist']['name']) in norm(a)]
    r=[x for x in r if base(t)[:8] in base(x['title'])]
    if not r: print('MISS',a,t); continue
    x=max(r,key=lambda z:z.get('rank',0))
    k=norm(x['artist']['name'])+'|'+base(x['title'])
    C[k]=dict(a=x['artist']['name'],t=x['title'],rank=x['rank'],n=99,dur=x['duration'],seed=1,did=x['id'],alb=x['album']['id'])
BAD=re.compile(r'remix|rework|re-edit|\bedit\b|rmx|\bdub\b|version|mixed|- live|\blive\b',re.I)
for k,e in T.items():
    n=len(e['P']); e['n']=n; del e['P']
    if n<2 or k in C or (n<3 and not re.search(r'acid|303',e['t'],re.I) and e['rank']<150000): continue
    if BAD.search(e['t']) and not re.search(r'acid mix|original',e['t'],re.I): continue
    e['sc']=n+1.5*math.log10(e['rank']+1000)
    C[k]=e
L=sorted(C.values(),key=lambda e:-(e.get('sc') or 999))
from collections import Counter
cnt=Counter(); out=[]
for e in L:
    a=norm(re.split(r',| & | feat',e['a'])[0])
    if cnt[a]>=8 and not e.get('seed'): continue
    cnt[a]+=1; out.append(e)
print(len(out), sum(1 for e in out if e['n']>=3))
json.dump(out[:1100],open('cand303s4.json','w'),ensure_ascii=False)
for i in [0,60,200,400,600,800,1000]:
    for e in out[i:i+8]: print(i,e.get('n'),e['rank'],e['a'],'–',e['t'])
