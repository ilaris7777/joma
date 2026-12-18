import json, re, sys, time, urllib.parse, urllib.request, unicodedata
from concurrent.futures import ThreadPoolExecutor
H={'Accept-Language':'en','User-Agent':'Mozilla/5.0','Cookie':'CONSENT=YES+1; SOCS=CAI'}
def get(url):
    req=urllib.request.Request(url,headers=H)
    with urllib.request.urlopen(req,timeout=30) as r: return r.status, r.read().decode('utf-8','replace')
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9 ]',' ',s)
def secs(t):
    p=[int(x) for x in t.split(':')]; s=0
    for x in p: s=s*60+x
    return s
def walk(o,out):
    if isinstance(o,dict):
        if 'videoRenderer' in o: out.append(o['videoRenderer'])
        for v in o.values(): walk(v,out)
    elif isinstance(o,list):
        for v in o: walk(v,out)
def embeddable(vid):
    try:
        st,_=get('https://www.youtube.com/oembed?format=json&url='+urllib.parse.quote('https://www.youtube.com/watch?v='+vid))
        return st==200
    except Exception: return False
def find(line):
    g,a,t,y,d1,d2=line.split('|')
    q=f"{a.split(' ft.')[0]} {t}"
    try:
        _,html=get('https://www.youtube.com/results?search_query='+urllib.parse.quote(q))
        m=re.search(r'var ytInitialData = (\{.*?\});</script>',html)
        data=json.loads(m.group(1)); vrs=[]; walk(data,vrs)
    except Exception as e:
        return dict(line=line,err=str(e))
    keys=[w for w in norm(t).split() if len(w)>2] or norm(t).split()
    akeys=[w for w in norm(a.split(' ft.')[0].split(' & ')[0]).split() if len(w)>1]
    for v in vrs[:8]:
        try:
            title=v['title']['runs'][0]['text']; L=secs(v['lengthText']['simpleText'])
            owner=v.get('ownerText',{}).get('runs',[{}])[0].get('text','')
        except Exception: continue
        nt=norm(title+' '+owner)
        if not (120<=L<=360): continue
        if not any(k in nt for k in keys): continue
        if not any(k in nt for k in akeys): continue
        if re.search(r'\b(live|cover|karaoke|remix|lyrics? video|reaction|1 hour|slowed|sped)\b',norm(title)) and 'remaster' not in norm(title): continue
        if not embeddable(v['videoId']): continue
        return dict(line=line,id=v['videoId'],yt=title,owner=owner,len=L)
    return dict(line=line,err='nomatch',cands=[(v.get('title',{}).get('runs',[{}])[0].get('text'),v.get('lengthText',{}).get('simpleText')) for v in vrs[:5]])
lines=[l.strip() for l in open(sys.argv[1],encoding='utf-8') if l.strip()]
with ThreadPoolExecutor(4) as ex: res=list(ex.map(find,lines))
json.dump(res,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False,indent=0)
ok=sum('id' in r for r in res); print('ok',ok,'of',len(res))
for r in res:
    if 'err' in r: print('FAIL',r['line'].split('|')[1:3],r.get('err'),r.get('cands'))
