import json,sys,re,collections,unicodedata
sys.path.insert(0,'/tmp/tr'); from dz import get
P=json.load(open('pl.json'))
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    s=re.sub(r'\((original|radio|extended|club)[^)]*\)|- (original|radio|extended)[^-]*$','',s)
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
out={}
for g,d in P.items():
    T={}
    for pid,(ti,nb) in d['pls'].items():
        seen=set()
        for idx in range(0,min(nb,400),100):
            data=get(f'playlist/{pid}/tracks',index=idx,limit=100).get('data',[])
            for t in data:
                if 'artist' not in t or not t.get('readable',True): continue
                k=norm(t['artist']['name'])+'|'+norm(t.get('title_short') or t['title'])
                if k in seen: continue
                seen.add(k)
                e=T.setdefault(k,dict(a=t['artist']['name'],aid=t['artist']['id'],t=t['title'],ts=t.get('title_short'),ids=[],rank=0,n=0,dur=t.get('duration',0),alb=[]))
                e['n']+=1; e['rank']=max(e['rank'],t.get('rank',0)); e['ids'].append(t['id']); e['alb'].append(t['album']['id'])
            if len(data)<100: break
    out[g]=T
    c=collections.Counter(e['n'] for e in T.values())
    print(g,len(T),sum(1 for e in T.values() if e['n']>=2),sum(1 for e in T.values() if e['n']>=3))
json.dump(out,open('pool.json','w'),ensure_ascii=False)
