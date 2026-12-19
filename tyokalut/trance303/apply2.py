import json,collections,re
R=json.load(open('years.json')); B=json.load(open('years_big.json')); out={}
for g in B:
    V={}
    v1=json.load(open(f'/tmp/agent/{g}_vetted.json'))
    for y,L in R[g].items():
        for i,c in enumerate(L): V[(c['a'],c['t'])]=v1.get(f'{y}-{i}','?')
    try: v2=json.load(open(f'/tmp/agent/{g}_vetted2.json'))
    except: v2={}
    for y,L in B[g].items():
        for i,c in enumerate(L):
            k=(c['a'],c['t'])
            if k not in V: V[k]=v2.get(f'{y}-x{i}','skip')
    ycount=collections.Counter()
    for y,L in B[g].items():
        for c in L:
            if V[(c['a'],c['t'])]=='y': ycount[c['aid']]+=1
    per=collections.defaultdict(list)
    for y,L in B[g].items():
        for c in L:
            v=V[(c['a'],c['t'])]
            if v in ('n','skip'): continue
            if v=='?' and ycount[c['aid']]<2: continue
            if v.startswith('o:'):
                ny=int(v[2:])
                if ny<2000: continue
                c['y']=ny
            per[c['y']].append(c)
    out[g]={y:sorted(per[y],key=lambda c:-c['sc']) for y in range(2000,2027)}
    print(g,[len(out[g][y]) for y in range(2000,2027)])
json.dump(out,open('years3.json','w'),ensure_ascii=False)
done={(c['a'],c['t']) for c in json.load(open('cyears.json'))}
items=[]
for g in out:
    for y,L in out[g].items():
        for c in L[:75]:
            if (c['a'],c['t']) not in done: items.append(c)
for c in items: c['ts']=re.sub(r'\s*[\(\[].*?[\)\]]','',c.get('ts') or c['t']).strip()
json.dump(items,open('cyears2.json','w'),ensure_ascii=False); print(len(items))
