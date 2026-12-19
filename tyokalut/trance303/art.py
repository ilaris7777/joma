import json,sys
sys.path.insert(0,'/tmp/tr'); from dz import get
from concurrent.futures import ThreadPoolExecutor
A=set()
for c in json.load(open('cyears.json'))+json.load(open('cyears2.json')): A.add(c['aid'])
# 303: artist ids via track
L=json.load(open('c303.json'))
def tr(e):
    d=get(f"track/{e['did']}") if e.get('did') else {}
    return d.get('artist',{}).get('id'), d.get('release_date') or d.get('album',{}).get('release_date')
with ThreadPoolExecutor(5) as ex: R=list(ex.map(tr,L))
for e,(aid,rd) in zip(L,R): e['aid']=aid; e['rd']=rd; A.add(aid)
json.dump(L,open('c303.json','w'),ensure_ascii=False)
A.discard(None)
def f(a): return a,get(f'artist/{a}/top',limit=15).get('data',[]),get(f'artist/{a}/related',limit=10).get('data',[])
out={}
with ThreadPoolExecutor(5) as ex:
    for a,t,r in ex.map(f,sorted(A)): out[a]=dict(top=[(x['title'],x.get('rank',0)) for x in t],rel=[(x['id'],x['name']) for x in r])
json.dump(out,open('art.json','w'),ensure_ascii=False); print(len(out))
