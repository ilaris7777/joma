import json, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
def get(path, **q):
    url='https://api.deezer.com/'+path+('?'+urllib.parse.urlencode(q) if q else '')
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=20) as r: d=json.load(r)
            if 'error' in d: time.sleep(1.5); continue
            return d
        except Exception: time.sleep(1)
    return {}
songs=json.load(open('/tmp/bv/songs.json',encoding='utf-8'))
def f(s):
    a=s['a'].split(' ft. ')[0].split(' & ')[0]
    r=get('search',q=f'artist:"{a}" track:"{s["t"]}"',limit=3).get('data',[]) or get('search',q=f'{a} {s["t"]}',limit=3).get('data',[])
    for t in r:
        d=get(f"track/{t['id']}")
        if d.get('bpm'): return s['id'],round(d['bpm'])
    return s['id'],0
with ThreadPoolExecutor(3) as ex: res=dict(ex.map(f,songs))
n=0
for s in songs:
    b=res.get(s['id'],0)
    while b and b<75: b*=2
    while b>190: b/=2
    if b: s['bpm']=round(b); n+=1
json.dump(songs,open('/tmp/bv/songs.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('bpm found',n,'of',len(songs)); print([(s['t'],s.get('bpm')) for s in songs[:12]])
