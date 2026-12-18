import json, re, glob, os, sys, collections
sys.path.insert(0, '/tmp/wvs'); from queries import OCC
RAW = '/tmp/wv/raw/'
def L(n): return json.load(open(RAW + n + '.json')) if os.path.exists(RAW + n + '.json') else []
qid = lambda u: u.rsplit('/', 1)[-1] if u else ''
BADL = re.compile(r'^(Q\d+|t\d+|L\d+)$|genid|^https?:')
REN = {'Alankomaiden kuningaskunta': 'Alankomaat', 'Tanskan kuningaskunta': 'Tanska', 'Kiinan kansantasavalta': 'Kiina', 'Korean demokraattinen kansantasavalta': 'Pohjois-Korea',
       'Korean tasavalta': 'Etelä-Korea', 'Yhdistynyt kuningaskunta': 'Iso-Britannia', 'Amerikan yhdysvallat': 'Yhdysvallat', 'Saksan liittotasavalta': 'Saksa',
       'Neuvostoliitto': 'Neuvostoliitto', 'Kiinan tasavalta': 'Taiwan', 'Uuden-Seelannin kuningaskunta': 'Uusi-Seelanti', 'Kreikan kuningaskunta': 'Kreikka', 'Italian kuningaskunta': 'Italia', 'Saksan valtakunta': 'Saksa', 'Ruotsin kuningaskunta': 'Ruotsi', 'Norjan kuningaskunta': 'Norja', 'Belgian kuningaskunta': 'Belgia', 'Espanjan kuningaskunta': 'Espanja'}
def nm(s):
    if not s or BADL.search(s): return ''
    s = s.strip(); return REN.get(s, s)
def yr(d):
    if not d or BADL.search(d): return None
    m = re.match(r'^(-?)0*(\d{1,4})-', d)
    if not m: return None
    y = int(m.group(2)) * (-1 if m.group(1) else 1)
    return y if -3000 < y <= 2026 else None
def num(v):
    try: x = float(v); return x if x > 0 else None
    except: return None
def file(u): return u.replace('http://commons.wikimedia.org/wiki/Special:FilePath/', '') if u else ''
def grp(rows, key):
    d = collections.OrderedDict()
    for r in rows: d.setdefault(r[key], []).append(r)
    return d
def first(rs, k, f=lambda x: x):
    for r in rs:
        v = r.get(k)
        if v:
            v2 = f(v)
            if v2: return v2
    return None
def allv(rs, k, f=nm):
    out = []
    for r in rs:
        v = f(r.get(k, '')) if r.get(k) else ''
        if v and v not in out: out.append(v)
    return out
OUT = {}
# --- maat
cs = []
for q, rs in grp(L('countries'), 'c').items():
    n = nm(rs[0]['cL'])
    if not n: continue
    cs.append([n, first(rs, 'capL', nm) or '', first(rs, 'contL', nm) or '', int(max([num(r.get('pop')) or 0 for r in rs])), round(max([num(r.get('area')) or 0 for r in rs])),
               first(rs, 'flag', file) or '', first(rs, 'curL', nm) or '', first(rs, 'hiL', nm) or '', int(rs[0]['sl']), qid(q)])
OUT['maat'] = sorted(cs, key=lambda x: -x[8])
def simple(name, cols, key, sort='sl'):
    out = []
    for q, rs in grp(L(name), key).items():
        row = []
        ok = True
        for c, kind in cols:
            if kind == 'n': v = first(rs, c, nm) or ''
            elif kind == 'y': v = first(rs, c, yr)
            elif kind == 'num': v = max([num(r.get(c)) or 0 for r in rs]) or None
            elif kind == 'i': v = int(rs[0].get(c) or 0)
            elif kind == 'f': v = first(rs, c, file) or ''
            elif kind == 'q': v = qid(q)
            elif kind == 'all': v = allv(rs, c)
            row.append(v)
        out.append(row)
    return out
OUT['kaupungit'] = sorted([r for r in simple('cities', [('cL','n'),('coL','n'),('pop','num'),('sl','i'),('img','f'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[3])
MK = {}
kun = []
for q, rs in grp(L('kunnat'), 'c').items():
    n = nm(rs[0]['cL']); m = first(rs, 'rL', nm) or ''
    m = re.sub(r'n maakunta$', '', m)
    fix = {'Uudenmaa': 'Uusimaa', 'Satakunna': 'Satakunta', 'Kanta-Hämee': 'Kanta-Häme', 'Päijät-Hämee': 'Päijät-Häme', 'Varsinais-Suome': 'Varsinais-Suomi', 'Satakunta': 'Satakunta', 'Kanta-Häme': 'Kanta-Häme', 'Pirkanmaa': 'Pirkanmaa', 'Päijät-Häme': 'Päijät-Häme',
           'Kymenlaakso': 'Kymenlaakso', 'Etelä-Karjala': 'Etelä-Karjala', 'Etelä-Savo': 'Etelä-Savo', 'Pohjois-Savo': 'Pohjois-Savo', 'Pohjois-Karjala': 'Pohjois-Karjala',
           'Keski-Suome': 'Keski-Suomi', 'Etelä-Pohjanmaa': 'Etelä-Pohjanmaa', 'Pohjanmaa': 'Pohjanmaa', 'Keski-Pohjanmaa': 'Keski-Pohjanmaa', 'Pohjois-Pohjanmaa': 'Pohjois-Pohjanmaa',
           'Kainuu': 'Kainuu', 'Lapi': 'Lappi', 'Ahvenanmaa': 'Ahvenanmaa', 'Ahvenanmaan maakunta': 'Ahvenanmaa'}
    m = fix.get(m, m)
    pop = max([num(r.get('pop')) or 0 for r in rs]); ar = max([num(r.get('area')) or 0 for r in rs])
    if n and pop: kun.append([n, m, int(pop), round(ar), int(rs[0]['sl']), qid(q)])
OUT['kunnat'] = sorted(kun, key=lambda x: -x[2])
OUT['vuoret'] = sorted([r for r in simple('mountains', [('cL','n'),('el','num'),('coL','n'),('sl','i'),('img','f'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[3])
OUT['joet'] = sorted([r for r in simple('rivers', [('cL','n'),('len','num'),('coL','n'),('sl','i'),('img','f'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[3])
OUT['jarvet'] = sorted([r for r in simple('lakes', [('cL','n'),('area','num'),('coL','n'),('sl','i'),('img','f'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[3])
OUT['sjarvet'] = sorted([r for r in simple('finlakes', [('cL','n'),('area','num'),('sl','i'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[1])
OUT['saaret'] = sorted([r for r in simple('islands', [('cL','n'),('area','num'),('coL','n'),('sl','i'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[3])
# --- ihmiset
OCCFI = {'singer':'laulaja','musician':'muusikko','actor':'näyttelijä','filmactor':'näyttelijä','footballer':'jalkapalloilija','hockey':'jääkiekkoilija','basketball':'koripalloilija',
 'tennis':'tennispelaaja','f1':'F1-kuljettaja','athletics':'yleisurheilija','boxer':'nyrkkeilijä','xcski':'maastohiihtäjä','skijump':'mäkihyppääjä','politician':'poliitikko',
 'physicist':'fyysikko','chemist':'kemisti','mathematician':'matemaatikko','writer':'kirjailija','painter':'taidemaalari','composer':'säveltäjä','director':'elokuvaohjaaja',
 'philosopher':'filosofi','explorer':'tutkimusmatkailija','inventor':'keksijä','astronaut':'astronautti','chess':'shakinpelaaja','rapper':'räppäri','cyclist':'pyöräilijä',
 'swimmer':'uimari','alpine':'alppihiihtäjä','rally':'rallikuljettaja','biathlete':'ampumahiihtäjä'}
QOCC = {v[0]: k for k, v in OCC.items()}
P = collections.OrderedDict()
def addp(r, occ):
    q = qid(r['p']); n = nm(r['pL'])
    if not n: return
    p = P.setdefault(q, {'n': n, 'b': None, 'd': None, 'g': '', 'img': '', 'ds': '', 'cz': '', 'sp': '', 'oc': [], 'sl': 0, 'fi': 0})
    p['b'] = p['b'] or yr(r.get('b')); p['d'] = p['d'] or yr(r.get('d'))
    g = qid(r.get('g', '')); p['g'] = p['g'] or ('m' if g == 'Q6581097' else 'f' if g == 'Q6581072' else '')
    p['img'] = p['img'] or file(r.get('img', '')); p['ds'] = p['ds'] or (r.get('ds') or '')
    p['cz'] = p['cz'] or nm(r.get('czL', '')); 
    sp = nm(r.get('spL', ''))
    if sp and not p['sp'] and not re.search(r'[A-Z].*(Series|Cup|League)', sp): p['sp'] = sp
    if occ and OCCFI[occ] not in p['oc']: p['oc'].append(OCCFI[occ])
    p['sl'] = max(p['sl'], int(r.get('sl') or 0))
for k in OCC:
    for r in L('oc_' + k): addp(r, k)
for r in L('finpeople'):
    addp(r, QOCC.get(qid(r.get('oc', ''))))
    p = P.get(qid(r['p']))
    if p:
        p['fi'] = 1
        if r.get('czL') == 'Suomi': p['cz'] = 'Suomi'
        o = nm(r.get('ocL', ''))
        if o and o not in p['oc'] and len(p['oc']) < 6 and not re.search(r'[A-Z]', o): p['oc'].append(o)
OUT['ihmiset'] = sorted([[p['n'], p['b'], p['d'], p['g'], p['img'], p['ds'], p['cz'], p['sp'], p['oc'], p['sl'], p['fi'], q] for q, p in P.items() if p['b']], key=lambda x: -x[9])
# --- kulttuuri
def films(name):
    out = []
    for q, rs in grp(L(name), 'f').items():
        n = nm(rs[0]['fL']); y = min([v for v in (yr(r.get('date')) for r in rs) if v] or [0]) or None
        dirs = allv(rs, 'dirL')
        if n and y: out.append([n, y, dirs[:2], first(rs, 'coL', nm) or ('Suomi' if name == 'finfilms' else ''), int(rs[0]['sl']), qid(q)])
    return sorted(out, key=lambda x: -x[4])
OUT['elokuvat'] = films('films'); OUT['selokuvat'] = films('finfilms')
FOREIGN = {p['n'] for p in P.values() if p['cz'] and p['cz'] != 'Suomi'}
OUT['selokuvat'] = [f for f in OUT['selokuvat'] if not any(d in FOREIGN for d in f[2])]
OUT['bandit'] = sorted([r for r in simple('bands', [('bL','n'),('inc','y'),('coL','n'),('sl','i'),('img','f'),('b','q')], 'b') if r[0]], key=lambda x: -x[3])
OUT['sbandit'] = sorted([r for r in simple('finbands', [('bL','n'),('inc','y'),('sl','i'),('img','f'),('b','q')], 'b') if r[0]], key=lambda x: -x[2])
def albums(name):
    out = []
    for q, rs in grp(L(name), 'a').items():
        n = nm(rs[0].get('aL') or rs[0].get('aL2') or ''); pf = allv(rs, 'pfL')
        y = min([v for v in (yr(r.get('date')) for r in rs) if v] or [0]) or None
        if n and pf and len(pf) == 1: out.append([n, pf[0], y, int(rs[0]['sl']), qid(q)])
    return sorted(out, key=lambda x: -x[3])
OUT['albumit'] = albums('albums'); OUT['salbumit'] = albums('finalbums')
ev = []
for q, rs in grp(L('eurovision'), 'e').items():
    y = re.search(r'(\d{4})', rs[0]['eL'])
    pf = allv(rs, 'pfL'); song = first(rs, 'wL', lambda s: s) or ''
    if y and pf: ev.append([int(y.group(1)), pf[0], song, first(rs, 'pcL', nm) or '', first(rs, 'cityL', nm) or ''])
OUT['euroviisut'] = sorted(ev)
ol = []
for q, rs in grp(L('olympics'), 'e').items():
    y = re.match(r'(\d{4}) (Summer|Winter) Olympics$', rs[0]['eL'])
    if not y: continue
    city = first(rs, 'locL', nm) or ''; co = first(rs, 'coL', nm) or ''
    if city: ol.append([int(y.group(1)), 'k' if y.group(2) == 'Summer' else 't', city, co])
OUT['olympialaiset'] = sorted(ol)
def wc(name, pat):
    out = []
    for q, rs in grp(L(name), 'e').items():
        y = re.search(pat, rs[0].get('eL') or rs[0].get('date') or '')
        w = first(rs, 'wL', nm) or ''
        w = re.sub(r' ?(miesten )?(jalkapallo|jääkiekko)maajoukkue$', '', w).strip()
        GEN = {'Suomen': 'Suomi', 'Tšekin': 'Tšekki', 'Yhdysvaltojen': 'Yhdysvallat', 'Neuvostoliiton': 'Neuvostoliitto', 'Tšekkoslovakian': 'Tšekkoslovakia', 'Englannin': 'Englanti', 'Länsi-Saksan': 'Länsi-Saksa', 'Iso-Britannian': 'Iso-Britannia', 'Ison-Britannian': 'Iso-Britannia', 'Britannian': 'Iso-Britannia', 'Yhdysvaltain': 'Yhdysvallat'}
        w = GEN.get(w, w[:-1] if w.endswith('n') and w not in ('Japan',) else w)
        if y and w and int(y.group(1)) <= 2026: out.append([int(y.group(1)), w, first(rs, 'coL', nm) or ''])
    return sorted(out)
OUT['jalkapallomm'] = wc('worldcup', r'(\d{4})')
OUT['jaakiekkomm'] = [r for r in wc('hockeywc', r'^(\d{4}) (?!.*(Women|U20|U18|Junior|Division|Pool|Group|qualif)).*World.*Championships?$') ]
OUT['seurat'] = sorted([r for r in simple('clubs', [('cL','n'),('coL','n'),('cityL','n'),('inc','y'),('lgL','n'),('sl','i'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[5])
OUT['tapahtumat'] = sorted([r for r in simple('wars', [('wL','n'),('s','y'),('e','y'),('sl','i'),('w','q')], 'w') if r[0] and r[1]], key=lambda x: -x[3])
ld = []
for r in L('leaders'):
    n = nm(r.get('pL', '')); s = yr(r.get('s')); e = yr(r.get('e'))
    if n and s: ld.append([r['oL'], n, s, e])
OUT['johtajat'] = ld
OUT['yritykset'] = sorted([r for r in simple('companies', [('cL','n'),('inc','y'),('coL','n'),('fdL','n'),('sl','i'),('c','q')], 'c') if r[0]], key=lambda x: -x[4])
OUT['syritykset'] = sorted([r for r in simple('fincompanies', [('cL','n'),('inc','y'),('sl','i'),('c','q')], 'c') if r[0] and r[1]], key=lambda x: -x[2])
OUT['alkuaineet'] = sorted([r for r in simple('elements', [('eL','n'),('sym','n'),('n','i'),('discL','n'),('dd','y'),('e','q')], 'e') if r[0]], key=lambda x: x[2])
OUT['keksinnot'] = sorted([r for r in simple('inventions', [('iL','n'),('invL','n'),('dd','y'),('sl','i'),('i','q')], 'i') if r[0] and r[1] and r[0][0].islower()], key=lambda x: -x[3])
OUT['kirjat'] = sorted([r for r in simple('books', [('bL','n'),('auL','n'),('date','y'),('sl','i'),('b','q')], 'b') if r[0] and r[1] and r[2] and r[2] > 1000], key=lambda x: -x[3])
OUT['maalaukset'] = sorted([r for r in simple('paintings', [('wL','n'),('crL','n'),('img','f'),('sl','i'),('w','q')], 'w') if r[0] and r[1]], key=lambda x: -x[3])
OUT['rakennukset'] = sorted([r for r in simple('buildings', [('bL','n'),('cityL','n'),('coL','n'),('h','num'),('img','f'),('inc','y'),('sl','i'),('b','q')], 'b') if r[0]], key=lambda x: -x[6])
tx = []
CLS = {'mammals': 'nisäkäs', 'birds': 'lintu', 'fish': 'kala', 'reptiles': 'matelija', 'insects': 'hyönteinen', 'amphibians': 'sammakkoeläin'}
seen = set()
for k, c in CLS.items():
    for q, rs in grp(L('tx_' + k), 't').items():
        n = nm(rs[0]['tL'])
        if not n or q in seen or n[0].isupper() and ' ' in n: continue
        seen.add(q); tx.append([n, rs[0].get('sci', ''), c, first(rs, 'img', file) or '', first(rs, 'parL', nm) or '', int(rs[0]['sl']), qid(q)])
OUT['elaimet'] = sorted(tx, key=lambda x: -x[5])
_ms = json.load(open('/tmp/wv/animal_size.json')) if os.path.exists('/tmp/wv/animal_size.json') else {}  # massa kg (Wikidata P2067), haettu erikseen
for e in OUT['elaimet']: e.append(round(_ms[e[6]][0], 3) if _ms.get(e[6]) and _ms[e[6]][0] else 0)
json.dump(OUT, open('/tmp/wv/wiki.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for k, v in OUT.items(): print(k, len(v), json.dumps(v[:2], ensure_ascii=False)[:230])
print(os.path.getsize('/tmp/wv/wiki.json') // 1024, 'KB')
