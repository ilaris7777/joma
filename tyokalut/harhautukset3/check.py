# Tarkistaa harhautuserän: python3 check.py N
import json,sys,glob,re,unicodedata
def nz(s): s=unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]','',s)
CODES=set('sa al ly ty tr ri pl an sw hm ft sd ra ex pr st sm ch nu rv ka nm ep yr dc ge mx rm'.split())
n=sys.argv[1]; songs=json.load(open(f'/tmp/bv/dec/in_{n}.json')); out={}; prob=[]
for f in sorted(glob.glob(f'/tmp/bv/dec/out_{n}_*.json')):
    try: d=json.load(open(f))
    except Exception as e: prob.append(f'{f}: not valid JSON: {e}'); continue
    for k,v in d.items():
        if k in out: prob.append(f'{k}: appears in more than one part')
        out[k]=v
for s in songs:
    v=out.get(s['id']); tag=f"{s['id']} ({s['artist']} - {s['title']})"
    if v is None: prob.append(f'{tag}: missing'); continue
    if not isinstance(v,list) or len(v)!=6: prob.append(f'{tag}: needs exactly 6 decoys, has {len(v) if isinstance(v,list) else "?"}'); continue
    A=nz(s['artist'].split(' ft. ')[0]); T=nz(s['title']); seen=set()
    for d in v:
        if not (isinstance(d,list) and len(d)==3 and all(isinstance(x,str) and x.strip() for x in d)): prob.append(f'{tag}: bad item {d}'); continue
        c,a,t=d
        if c not in CODES: prob.append(f'{tag}: unknown code {c}')
        if nz(a)==A and nz(t)==T: prob.append(f'{tag}: decoy equals the right answer {d}')
        if (nz(a),nz(t)) in seen: prob.append(f'{tag}: duplicate decoy {d}')
        seen.add((nz(a),nz(t)))
        if len(t.split())>8: prob.append(f'{tag}: title too long {t}')
    if len({d[0] for d in v if isinstance(d,list) and d})<5: prob.append(f'{tag}: needs at least 5 different codes')
extra=set(out)-{s['id'] for s in songs}
if extra: prob.append(f'ids not in input: {sorted(extra)[:5]}')
print('\n'.join(prob) if prob else f'OK {len(songs)} songs')
