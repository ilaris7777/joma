# songs2 (176, vanhat harhautukset) + new3 (uudet) + agenttien harhautukset -> songs3.json
import json,glob,collections
OLD=json.load(open('/tmp/bv/songs2.json')); NEW=json.load(open('/tmp/bv/cur/new3.json'))
X={}
for f in sorted(glob.glob('/tmp/bv/dec/out_*_*.json')): X.update(json.load(open(f)))
out=list(OLD); miss=0
for s in NEW:
    x=X.get(s['id'])
    if not x: miss+=1; continue
    s=dict(s); s['x']=x; out.append(s)
json.dump(out,open('/tmp/bv/songs3.json','w'),ensure_ascii=False)
print('songs',len(out),'missing decoys',miss,'fi',sum(1 for s in out if s.get('fi')))
print(sorted(collections.Counter(s['g'] for s in out).items()))
