# Kokoaa uuden biisilistan: YouTube- ja Deezer-tiedot, siivous, 100 per genre, Suomi >= 500
import json,re,unicodedata,collections,sys
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def main_artist(a): return re.split(r' ft\. | feat\. | & | x | and |, ',a)[0]
C='/tmp/bv/cur/'
P=json.load(open(C+'picks_final.json')); Y=json.load(open(C+'yt2.json')); D=json.load(open(C+'dz2.json'))
OLD=json.load(open('/tmp/bv/songs2.json'))
PER=int(sys.argv[1]) if len(sys.argv)>1 else 100
REJ_KEYS={'benga|night','spor|strange behaviour','electric youth|without you','eppu normaali|poliisi pamputtaa aina paahan',
 'jesse kaikuranta|viela taalla','kirka|kun mies loytaa naisen','katri helena|tuulinen paiva','dj dano|something bigger here we go again remix',
 'excision|destroid 10 funk hole','apashe|battle royale feat panther','pauli hanhiniemen perunateatteri|siipeen jos sain'}
BADYT=re.compile(r'\b(playing|dvd|rmx|anthem show|live set|liveset|full set|yo-talo)\b|\bat (defqon|qlimax|q-?base|dominator|thunderdome)\b',re.I)
TFIX={'Prinsessa - 65 - Queen of 1964':'Prinsessa -65','Kalajoen Hiekat (California Dreamin\')':'Kalajoen hiekat',
 'Juliet ja Joonatan (Juliette & Jonathan)':'Juliet ja Joonatan','Scream Saver VIP':'Scream Saver',
 'Gypsy Woman (She\'s Homeless) (La Da Dee La Da Da)':'Gypsy Woman (She\'s Homeless)','Mambo No. 5 (a Little Bit of...)':'Mambo No. 5',
 'Black Magic (Kill The Noise Pt. 2)':'Black Magic','Vihreän Joen Rannalla (Kauan Sitten)':'Vihreän joen rannalla','Who Am I (What’s My Name)?':"Who Am I (What's My Name)?"}
AFIX={'Franky Jones & Axel Stephenson present Jones & Stephenson':'Jones & Stephenson','Angerfist and Outblast':'Angerfist & Outblast',
 'Leevi and the leavings':'Leevi and the Leavings','Soulja Boy Tell\'em':'Soulja Boy'}
def ctitle(t,fi):
    t=TFIX.get(t,t)
    t=re.sub(r'\s*[\(\[][^)\]]*\b(remix|rmx|vip|extended|original|version|edit|remaster(ed)?|feat\.?|ft\.)\b[^)\]]*[\)\]]','',t,flags=re.I)
    t=re.sub(r'\s+(feat\.?|ft\.)\s.*$','',t,flags=re.I)
    if fi and ' - ' in t: t=t.split(' - ')[0]
    return t.strip(' -')
FI_EXTRA={'nightwish','him','children of bodom','apocalyptica','sonata arctica','stratovarius','amorphis','lordi','darude','bomfunk mc s',
 'the rasmus','hanoi rocks','michael monroe','poets of the fall','negative','reckless love','turmion katilot','ensiferum','korpiklaani',
 'insomnium','wintersun','beast in black','battle beast','eternal tears of sorrow','kotiteollisuus','teflon brothers','alma','isac elliot',
 'kaapo','the 69 eyes','to die for','sentenced','impaled nazarene','swallow the sun','omnium gatherum','brother firetribe','von hertzen brothers',
 'jvg','cheek','robin','sanni','haloo helsinki','apulanta','kaija koo','antti tuisku','bomfunk mcs','waldo s people','aikakone','movetron',
 'loona','hanna pakarinen','lauri ylonen','smackthat','leningrad cowboys','zen cafe','eppu normaali','popeda','yo','dingo','sielun veljet',
 'neljä ruusua','nelja ruusua','hassisen kone','kauko royhka','pmmp','anssi kela','vesala','paleface','elastinen','gracias','mikael gabriel'}
STRICT_ERA={'Suomirock 80–90':(1978,1999),"90's dance":(1989,1999),"80's disco":(1978,1990),'2000-luvun hitit':(2000,2009)}
GFI={'Suomalainen iskelmä','Suomirock 80–90','Suomi'}
fi_art={norm(main_artist(s['a'])) for s in OLD if s.get('fi')}
for g in GFI:
    for x in P.get(g,[]): fi_art.add(norm(main_artist(AFIX.get(x['a'],x['a']))))
fi_art|=FI_EXTRA
def bpmfix(b):
    b=round(float(b or 0))
    if not b: return 0
    while b<75: b*=2
    while b>190: b/=2
    return round(b)
old_keys={norm(main_artist(s['a']))+'|'+norm(s['t']) for s in OLD}; old_ids={s['id'] for s in OLD}
oldcnt=collections.Counter(s['g'] for s in OLD)
out=[]; why=collections.Counter(); used_ids={}
for g,L in P.items():
    keep=[]
    for x in L:
        k=norm(main_artist(x['a']))+'|'+norm(x['t'])
        v=Y.get(k,{}); d=D.get(k,{})
        if k in REJ_KEYS: why['manual']+=1; continue
        if not v.get('id'): why['noyt']+=1; continue
        if BADYT.search(v.get('yt','')): why['badyt']+=1; continue
        if re.search(r'\bvip\b',v.get('yt',''),re.I) and not re.search(r'\bvip\b',x['t'],re.I): why['vip']+=1; continue
        if k in old_keys or v['id'] in old_ids: why['old']+=1; continue
        y=x.get('y') if isinstance(x.get('y'),int) else None
        if not y and d.get('rd','')[:4].isdigit(): y=int(d['rd'][:4])
        if y and not 1960<=y<=2026: why['era']+=1; continue
        lo,hi=STRICT_ERA.get(g,(1960,2026))
        if y and not lo<=y<=hi: why['strict_era']+=1; continue
        a=AFIX.get(x['a'],x['a']); fi=g in GFI or norm(main_artist(a)) in fi_art
        s={'g':g,'a':a,'t':ctitle(x['t'],fi),'id':v['id'],'y':y or 0}
        b=bpmfix(d.get('bpm'))
        if b: s['bpm']=b
        if fi: s['fi']=True
        keep.append(s)
    n=PER if g=='Suomi' else max(0,PER-oldcnt[g])
    if g=='Suomi': n=len(keep)
    out+=keep[:n]; why['tail']+=max(0,len(keep)-n)
print(why)
c=collections.Counter(s['g'] for s in out); print(sorted(c.items()))
allfi=sum(1 for s in out+OLD if s.get('fi')); print('fi total',allfi,'new',len(out),'unique ids',len({s['id'] for s in out}))
print('bpm missing',sum(1 for s in out if 'bpm' not in s),'year 0',sum(1 for s in out if not s['y']))
json.dump(out,open(C+'new3.json','w'),ensure_ascii=False,indent=0)
