import json,sys,time
sys.path.insert(0,'/tmp/tr'); from dz import get
from concurrent.futures import ThreadPoolExecutor
A=json.load(open('aids.json'))
def f(a):
    res=[]; idx=0
    while True:
        d=get(f'artist/{a}/albums',index=idx,limit=100); data=d.get('data',[])
        res+=[(x['id'],x['title'],x.get('release_date',''),x.get('record_type','')) for x in data]
        if len(data)<100 or idx>=400: break
        idx+=100
    time.sleep(0.5)
    return a,res
out={}
with ThreadPoolExecutor(6) as ex:
    for i,(a,r) in enumerate(ex.map(f,A)):
        out[a]=r
        if i%500==0: print(i,flush=True)
json.dump(out,open('alb.json','w'),ensure_ascii=False)
print('ok')
