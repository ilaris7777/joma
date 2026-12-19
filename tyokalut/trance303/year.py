import json,re,math,unicodedata,collections
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
def base(t): return norm(re.sub(r'\s*[\(\[].*?[\)\]]|\s+-\s+.*$','',t))
P=json.load(open('pool.json')); A=json.load(open('alb.json'))
EX=set()
import glob
s=''.join(open(f).read() for f in sorted(glob.glob('/home/user/joma/data/biisit/*.js')))
for m in re.finditer(r'"a":"(.*?)","t":"(.*?)"',s): EX.add(norm(m.group(1).split(' ft. ')[0])+'|'+base(m.group(2)))
BAD=re.compile(r'remix|rework|re-edit|\bedit\b(?<!radio edit)|rmx|\bdub\b|\blive\b|mixed|\bintro\b|- live|bootleg|vip\b|acoustic|piano version|orchestral|\bmashup\b|\bcut\)|\bset\b|continuous|asot ?\d|episode',re.I)
OK=re.compile(r'radio edit|original mix|extended mix|club mix|vocal mix|radio mix|extended version|original version',re.I)
# genre affinity: which genre each key belongs to (max n)
best={}
for g,T in P.items():
    for k,e in T.items():
        if k not in best or e['n']>best[k][1]: best[k]=(g,e['n'])
artcnt={g:collections.Counter(e['aid'] for e in T.values() if e['n']>=2) for g,T in P.items()}
res={}
for g,T in P.items():
    byb={}
    for k,e in T.items():
        if best[k][0]!=g: continue
        t=e['t']
        if BAD.search(re.sub(OK,'',t)): continue
        if e['n']<2 and artcnt[g][e['aid']]<3: continue
        bk=norm(e['a'])+'|'+base(t)
        if bk in EX: continue
        albs=A.get(str(e['aid'])) or A.get(e['aid']) or []
        ys=[]
        ids=set(e['alb'])
        for aid,ati,rd,rt in albs:
            if not rd or rd.startswith('0000'): continue
            if aid in ids or base(ati)==base(t): ys.append(int(rd[:4]))
        if not ys: continue
        y=min(ys)
        if y<2000 or y>2026: continue
        sc=math.log10(e['rank']+1000)+0.08*min(e['n'],25)
        c=dict(g=g,a=e['a'],t=t,ts=e.get('ts'),y=y,rank=e['rank'],n=e['n'],sc=sc,dur=e['dur'],did=e['ids'][0],aid=e['aid'])
        if bk not in byb or byb[bk]['sc']<sc: byb[bk]=c
    per=collections.defaultdict(list)
    for c in byb.values(): per[c['y']].append(c)
    out={}
    for y in range(2000,2027):
        L=sorted(per[y],key=lambda c:-c['sc']); cnt=collections.Counter(); pick=[]
        for c in L:
            if cnt[c['aid']]>=4: continue
            cnt[c['aid']]+=1; pick.append(c)
            if len(pick)>=90: break
        out[y]=pick
    res[g]=out
    print(g,[len(out[y]) for y in range(2000,2027)])
json.dump(res,open('years.json','w'),ensure_ascii=False)
