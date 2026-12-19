import json,collections
R=json.load(open('years.json')); out={}
for g in R:
    V=json.load(open(f'/tmp/agent/{g}_vetted.json'))
    ycount=collections.Counter()
    for y,L in R[g].items():
        for i,c in enumerate(L):
            if V.get(f'{y}-{i}')=='y': ycount[c['aid']]+=1
    per=collections.defaultdict(list)
    for y,L in R[g].items():
        for i,c in enumerate(L):
            v=V.get(f'{y}-{i}','?')
            if v=='n': continue
            if v=='?' and ycount[c['aid']]<2: continue
            if v.startswith('o:'):
                ny=int(v[2:])
                if ny<2000: continue
                c['y']=ny
            per[c['y']].append(c)
    out[g]={y:sorted(per[y],key=lambda c:-c['sc']) for y in range(2000,2027)}
    print(g,[len(out[g][y]) for y in range(2000,2027)])
json.dump(out,open('years2.json','w'),ensure_ascii=False)
# YT job list: top 68 per year
items=[]
for g in out:
    for y,L in out[g].items():
        for c in L[:68]: items.append(c)
import re
for c in items: c['ts']=re.sub(r'\s*[\(\[].*?[\)\]]','',c.get('ts') or c['t']).strip()
json.dump(items,open('cyears.json','w'),ensure_ascii=False); print(len(items))
