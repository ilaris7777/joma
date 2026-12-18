# Uusien biisien YouTube-haku: hakutulos -> osuma (artisti + nimi), kesto 2-6 min, ei live/cover/remix, upotettava (oEmbed)
import json, re, sys, time, os, threading, urllib.parse, urllib.request, unicodedata
from concurrent.futures import ThreadPoolExecutor
H={'Accept-Language':'en','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36','Cookie':'CONSENT=YES+1; SOCS=CAI'}
CACHE='/tmp/bv/cur/yt2.json'; OLD='/tmp/bv/data/yt_cache.json'
cache=json.load(open(CACHE)) if os.path.exists(CACHE) else {}
old=json.load(open(OLD))
lock=threading.Lock()
def get(url):
    req=urllib.request.Request(url,headers=H)
    with urllib.request.urlopen(req,timeout=30) as r: return r.status, r.read().decode('utf-8','replace')
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def secs(t):
    s=0
    for x in t.split(':'): s=s*60+int(x)
    return s
def walk(o,out):
    if isinstance(o,dict):
        if 'videoRenderer' in o: out.append(o['videoRenderer'])
        for v in o.values(): walk(v,out)
    elif isinstance(o,list):
        for v in o: walk(v,out)
EMB={}
def embeddable(vid):
    if vid in EMB: return EMB[vid]
    ok=False
    for i in range(3):
        try:
            st,_=get('https://www.youtube.com/oembed?format=json&url='+urllib.parse.quote('https://www.youtube.com/watch?v='+vid)); ok=st==200; break
        except urllib.error.HTTPError as e:
            ok=False
            if e.code in (401,403,404): break
            time.sleep(2)
        except Exception: time.sleep(2)
    EMB[vid]=ok; return ok
BAD=re.compile(r'\b(live|concert|cover|karaoke|remix|reaction|1 hour|10 hours|slowed|sped up|nightcore|8d|instrumental|tutorial|lesson|guitar|drum|piano|bass cover|mashup|megamix|full album|extended|reverb|tribute)\b')
def main_artist(a): return re.split(r' ft\. | feat\. | & | x | and |, ',a)[0]
def find(a,t,y):
    key=norm(main_artist(a))+'|'+norm(t)
    if key in cache: return cache[key]
    q=f"{main_artist(a)} {t}"
    res=None
    for attempt in range(3):
        try:
            _,html=get('https://www.youtube.com/results?search_query='+urllib.parse.quote(q))
            m=re.search(r'var ytInitialData = (\{.*?\});</script>',html)
            data=json.loads(m.group(1)); vrs=[]; walk(data,vrs); break
        except Exception as e:
            vrs=None; time.sleep(3+attempt*3)
    if vrs is None: return {'err':'fetch'}
    tk=[w for w in norm(t).split() if len(w)>2 and w not in ('the','and','feat')] or norm(t).split()
    ak=[w for w in norm(main_artist(a)).split() if len(w)>1 and w!='the'] or norm(main_artist(a)).split()
    cands=[]
    for i,v in enumerate(vrs[:10]):
        try:
            title=v['title']['runs'][0]['text']; L=secs(v['lengthText']['simpleText'])
            owner=v.get('ownerText',{}).get('runs',[{}])[0].get('text','')
        except Exception: continue
        nt=norm(title); no=norm(owner)
        if not (120<=L<=375): continue
        if sum(k in nt for k in tk) < max(1,(len(tk)+1)//2): continue
        if not any(k in nt+' '+no for k in ak): continue
        if BAD.search(nt) and not BAD.search(norm(t)): continue
        sc=10-i
        if 'official' in nt: sc+=4
        if 'audio' in nt: sc+=1
        if no.endswith('topic') or 'vevo' in no or any(k in no for k in ak): sc+=4
        if 'lyric' in nt: sc-=2
        cands.append((sc,v['videoId'],title,owner,L))
    cands.sort(reverse=True)
    for sc,vid,title,owner,L in cands[:4]:
        if embeddable(vid): res={'id':vid,'yt':title,'owner':owner,'len':L}; break
    if not res: res={'err':'nomatch','c':[c[2] for c in cands[:3]]}
    with lock: cache[key]=res
    return res
if __name__=='__main__':
    picks=json.load(open(sys.argv[1]))
    items=[(g,x) for g,L in picks.items() for x in L]
    done=[0]
    def job(it):
        g,x=it; r=find(x['a'],x['t'],x.get('y')); done[0]+=1
        if done[0]%100==0:
            with lock: json.dump(cache,open(CACHE,'w'),ensure_ascii=False)
            print('done',done[0],'of',len(items),flush=True)
        time.sleep(0.3); return r
    with ThreadPoolExecutor(4) as ex: list(ex.map(job,items))
    json.dump(cache,open(CACHE,'w'),ensure_ascii=False)
    ok=sum(1 for g,x in items if 'id' in cache.get(norm(main_artist(x['a']))+'|'+norm(x['t']),{}))
    print('finished ok',ok,'of',len(items),flush=True)
