import json,sys,collections
sys.path.insert(0,'/tmp/tr'); from dz import get
from concurrent.futures import ThreadPoolExecutor
G={'Trance':['trance','trance classics','uplifting trance','vocal trance','progressive trance','psytrance','a state of trance','trance anthems','trance hits','tech trance'],
 'Hardstyle':['hardstyle','hardstyle classics','hardstyle anthems','euphoric hardstyle','rawstyle','raw hardstyle','defqon.1','qlimax','hardstyle top 100','early hardstyle'],
 'Hardcore':['hardcore','gabber','uptempo hardcore','frenchcore','happy hardcore','terror hardcore','thunderdome','masters of hardcore','early hardcore','mainstream hardcore','hardcore classics']}
for y in range(2000,2027):
    for g in G: G[g]=G[g]+[f'{g.lower()} {y}']
out={}
for g,qs in G.items():
    pls={}
    for q in qs:
        for p in get('search/playlist',q=q,limit=15).get('data',[]):
            if p['nb_tracks']>=15: pls[p['id']]=(p['title'],p['nb_tracks'])
    arts=collections.Counter(); names={}
    def f(pid):
        res=[]
        for idx in range(0,min(pls[pid][1],400),100):
            d=get(f'playlist/{pid}/tracks',index=idx,limit=100).get('data',[])
            res+=d
            if len(d)<100: break
        return res
    with ThreadPoolExecutor(6) as ex:
        for res in ex.map(f,list(pls)):
            seen=set()
            for t in res:
                a=t.get('artist') or {}
                if 'id' in a and a['id'] not in seen: seen.add(a['id']); arts[a['id']]+=1; names[a['id']]=a['name']
    out[g]=dict(pls=pls,arts=[(i,names[i],n) for i,n in arts.most_common()])
    print(g,len(pls),len(arts),[names[i] for i,_ in arts.most_common(40)],flush=True)
json.dump(out,open('/tmp/tr/pl.json','w'),ensure_ascii=False)
