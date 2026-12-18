import json, time, urllib.request, urllib.parse, os, threading
from concurrent.futures import ThreadPoolExecutor
C='/tmp/bv/dz/enrich_cache.json'
cache=json.load(open(C)) if os.path.exists(C) else {}
lock=threading.Lock()
def slim_track(d):
    return dict(bpm=d.get('bpm',0), rd=d.get('release_date',''), alb=(d.get('album') or {}).get('id'), rank=d.get('rank',0))
def slim_album(d):
    return dict(g=[x['name'] for x in (d.get('genres') or {}).get('data',[])], rt=d.get('record_type',''), rd=d.get('release_date',''), t=d.get('title',''))
def get(path):
    if path in cache: return cache[path]
    url='https://api.deezer.com/'+path
    d={}
    for i in range(5):
        try:
            with urllib.request.urlopen(url, timeout=20) as r: d=json.load(r)
            if 'error' in d:
                if d['error'].get('code')==4: time.sleep(2+i*2); continue
                break
            break
        except Exception: time.sleep(1+i)
    if path.startswith('track/'): d=slim_track(d) if d else {}
    elif path.startswith('album/'): d=slim_album(d) if d else {}
    with lock: cache[path]=d
    return d
cands=json.load(open('/tmp/bv/dz/cands.json',encoding='utf-8'))
items=[r for g in cands for r in cands[g]]
uniq={r['did']:r for r in items}
print('tracks',len(uniq),flush=True)
done=[0]
def f(did):
    t=get(f'track/{did}')
    if t:
        a=t.get('alb')
        if a: get(f'album/{a}')
    done[0]+=1
    if done[0]%200==0:
        print('done',done[0],flush=True)
        with lock: json.dump(cache,open(C,'w'))
# Deezer limit ~50 req / 5 s -> 4 threads with tiny sleeps
def g(did):
    f(did); time.sleep(0.25)
with ThreadPoolExecutor(4) as ex: list(ex.map(g,list(uniq)))
json.dump(cache,open(C,'w'))
print('finished',flush=True)
