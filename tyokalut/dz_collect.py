import json, time, urllib.request, urllib.parse, sys
def get(path, **q):
    url='https://api.deezer.com/'+path+('?'+urllib.parse.urlencode(q) if q else '')
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=30) as r: d=json.load(r)
            if 'error' in d:
                if d['error'].get('code')==4: time.sleep(2); continue
                return {}
            time.sleep(0.12); return d
        except Exception as e: time.sleep(1)
    return {}
Q={
'Pop':['pop hits all time','greatest pop songs','pop classics','best pop songs ever','80s pop hits','2010s pop hits'],
'Rock':['classic rock','rock classics','greatest rock songs','rock anthems','90s rock'],
'Hip hop':['hip hop classics','best hip hop songs','rap classics','old school hip hop','2000s hip hop'],
'R&B':['r&b classics','best r&b songs','90s r&b','2000s r&b','soul classics'],
'EDM':['edm classics','edm hits','edm anthems','house classics','big room edm'],
'Metal':['metal classics','nu metal','best metal songs','metal anthems','2000s metal'],
'Heavy':['heavy metal classics','80s heavy metal','classic heavy metal','70s heavy metal'],
'2000-luvun hitit':['2000s hits','best of 2000s','00s hits','2000s party hits'],
'Hardstyle':['hardstyle classics','hardstyle anthems','hardstyle hits','hardstyle top 100'],
'Hardcore':['hardcore gabber classics','happy hardcore classics','gabber classics','hardcore classics','early hardcore'],
'Dubstep':['dubstep classics','best dubstep','brostep','dubstep 2011','dubstep anthems'],
"90's dance":['90s dance hits','eurodance 90s','90s eurodance classics','90s dance classics'],
'Suomalainen iskelmä':['iskelmä klassikot','iskelmä','suomi iskelmä','iskelmä hitit','iskelmän kultaiset vuodet'],
'Suomirock 80–90':['suomirock 80-luku','suomirock klassikot','suomirock 90-luku','suomirock','suomirock 80 ja 90'],
'Synthwave':['synthwave','synthwave classics','outrun','retrowave','synthwave essentials'],
"80's disco":['italo disco','80s disco','euro disco 80s','italo disco classics','hi-nrg 80s'],
'Suomi':['suomi hitit','suomipop','suomirap','suomirock','iskelmä klassikot','kotimaiset hitit','suomi 2000-luku','suomi 90-luku','suomi klassikot','suomi top 100','suomihitit kaikkien aikojen','suomi 2010-luku','suomi 80-luku'],
}
import os
out={}
for g,qs in Q.items():
    fn='/tmp/bv/dz/g_'+str(abs(hash(g))%10**8)+'.json'
    fn='/tmp/bv/dz/g_'+''.join(c for c in g if c.isalnum())+'.json'
    if os.path.exists(fn): out[g]=json.load(open(fn,encoding='utf-8')); continue
    tracks={}; pls=[]
    for q in qs:
        res=get('search/playlist',q=q,limit=4).get('data',[])
        for p in res[:3]:
            if p['nb_tracks']<20 or p['id'] in [x[0] for x in pls]: continue
            pls.append((p['id'],p['title'],p['nb_tracks']))
            idx=0
            while idx<min(p['nb_tracks'],600):
                d=get(f"playlist/{p['id']}/tracks",index=idx,limit=200)
                data=d.get('data',[])
                if not data: break
                for t in data:
                    if 'id' not in t or 'artist' not in t: continue
                    k=t['id']
                    if k not in tracks: tracks[k]=dict(id=k,t=t['title'],ts=t.get('title_short',t['title']),a=t['artist']['name'],aid=t['artist']['id'],rank=t.get('rank',0),dur=t.get('duration',0),n=0)
                    tracks[k]['n']+=1
                idx+=200
    out[g]=dict(playlists=pls,tracks=list(tracks.values())); json.dump(out[g],open(fn,'w',encoding='utf-8'),ensure_ascii=False)
    print(g,len(pls),len(tracks),flush=True)
json.dump(out,open('/tmp/bv/dz/raw.json','w',encoding='utf-8'),ensure_ascii=False)
