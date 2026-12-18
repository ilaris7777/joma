# Uusille biiseille Deezer-tiedot: bpm ja julkaisuvuosi (valmis välimuisti ensin)
import json, time, urllib.request, urllib.parse, os, re, unicodedata, threading
from concurrent.futures import ThreadPoolExecutor
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def main_artist(a): return re.split(r' ft\. | feat\. | & | x | and |, ',a)[0]
C='/tmp/bv/cur/dz2.json'; cache=json.load(open(C)) if os.path.exists(C) else {}
E=json.load(open('/tmp/bv/dz/enrich_cache.json'))
P=json.load(open('/tmp/bv/data/pools.json')); CA=json.load(open('/tmp/bv/dz/cands.json'))
did={}
for src in (P,CA):
    for g,rows in src.items():
        for r in rows: did.setdefault(norm(main_artist(r['a']))+'|'+norm(r['t']), r['did'])
lock=threading.Lock()
def get(path):
    url='https://api.deezer.com/'+path
    for i in range(5):
        try:
            with urllib.request.urlopen(url,timeout=20) as r: d=json.load(r)
            if 'error' in d:
                if d['error'].get('code')==4: time.sleep(2+i*2); continue
                return {}
            return d
        except Exception: time.sleep(1+i)
    return {}
def track(i):
    k=f'track/{i}'
    if k in E and E[k]: return E[k].get('bpm',0), E[k].get('rd','')
    d=get(k); return d.get('bpm',0), d.get('release_date','')
def job(x):
    key=norm(main_artist(x['a']))+'|'+norm(x['t'])
    if key in cache: return
    i=did.get(key)
    if not i:
        a=main_artist(x['a']); q=f'artist:"{a}" track:"{x["t"]}"'
        r=get('search?'+urllib.parse.urlencode({'q':q,'limit':3})).get('data',[]) or get('search?'+urllib.parse.urlencode({'q':f'{a} {x["t"]}','limit':3})).get('data',[])
        r=[t for t in r if norm(main_artist(a)) in norm(t['artist']['name']) or norm(t['artist']['name']) in norm(a)]
        i=r[0]['id'] if r else None
    res={'did':i,'bpm':0,'rd':''}
    if i: res['bpm'],res['rd']=track(i)
    with lock: cache[key]=res
    time.sleep(.3)
picks=json.load(open('/tmp/bv/cur/picks_final.json'))
items=[x for L in picks.values() for x in L]
n=[0]
def w(x):
    job(x); n[0]+=1
    if n[0]%200==0:
        with lock: json.dump(cache,open(C,'w'))
        print('done',n[0],flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(w,items))
json.dump(cache,open(C,'w')); print('finished',sum(1 for v in cache.values() if v.get('bpm')),'bpm of',len(cache),flush=True)
