# Wiki-visan pankkien kokoaminen (2026-12-24): hae.py:n pohjasta ja Wikidatan ominaisuuksista data/wiki/wiki-1…10.js.
# Säännöt: vain parhaan sijan väitteet, arvot SI-yksiköissä, ristiriitainen arvo jätetään pois ennemmin kuin arvataan. Käsin tarkistetut taulut kasin_*.py ja korjaukset korjaukset.py menevät aina Wikidatan edelle.
import json, os, re, sys, collections; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wd import *; import kasin_maat as KM, kasin_muut as KK, korjaukset as KO
P = json.load(open(RAW + '/../pohja.json')); VANHA = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/wiki.json')); W = {}
REN = {'Alankomaiden kuningaskunta': 'Alankomaat', 'Tanskan kuningaskunta': 'Tanska', 'Kiinan kansantasavalta': 'Kiina', 'Korean demokraattinen kansantasavalta': 'Pohjois-Korea', 'Korean tasavalta': 'Etelä-Korea', 'Yhdistynyt kuningaskunta': 'Iso-Britannia',
 'Amerikan yhdysvallat': 'Yhdysvallat', 'Saksan liittotasavalta': 'Saksa', 'Kiinan tasavalta': 'Taiwan', 'Swazimaa': 'Eswatini', 'Länsi-Saksa': 'Saksa', 'Englanti': 'Iso-Britannia', 'Skotlanti': 'Iso-Britannia', 'Wales': 'Iso-Britannia', 'Pohjois-Irlanti': 'Iso-Britannia',
 'Uuden-Seelannin kuningaskunta': 'Uusi-Seelanti', 'Kreikan kuningaskunta': 'Kreikka', 'Italian kuningaskunta': 'Italia', 'Ruotsin kuningaskunta': 'Ruotsi', 'Norjan kuningaskunta': 'Norja', 'Belgian kuningaskunta': 'Belgia', 'Espanjan kuningaskunta': 'Espanja', 'Ison-Britannian ja Irlannin yhdistynyt kuningaskunta': 'Iso-Britannia', 'Ison-Britannian kuningaskunta': 'Iso-Britannia'}
ren = lambda s: REN.get(s, s)
def yr(d):
    """Wikidatan vuosi 0 on mukana: -489 = 490 eaa. Pankissa vuosi on -490, jolloin pelin |v| on oikea vuosiluku."""
    m = re.match(r'^(-?)0*(\d{1,4})-', d or '')
    if not m: return None
    y = -int(m[2]) if m[1] else int(m[2])
    return y - 1 if y <= 0 else y
def vuodet(ids, *props):
    out = {}
    for p in props:
        for v in erat(ids):
            for r in sparql(f'SELECT ?x ?v ?pr WHERE {{ VALUES ?x {{ {v} }} ?x p:{p} ?s. ?s psv:{p} ?n. ?s wikibase:rank ?k. FILTER(?k != wikibase:DeprecatedRank) ?n wikibase:timeValue ?v; wikibase:timePrecision ?pr }}'):
                if int(r['pr']) >= 9 and yr(r['v']) is not None: out.setdefault(r['x'], []).append(yr(r['v']))
    return out
def rahat(ids, p):
    out = {}
    for v in erat(ids):
        for r in sparql(f'SELECT ?x (MAX(?a) AS ?m) WHERE {{ VALUES ?x {{ {v} }} ?x p:{p}/psv:{p} ?n. ?n wikibase:quantityAmount ?a; wikibase:quantityUnit wd:Q4917 }} GROUP BY ?x'): out[r['x']] = float(r['m'])
    return out
def yksi(d, q, ero=1.12):
    """yksi luku: ristiriitaiset arvot (yli 12 % ero) hylätään"""
    v = [a for a, _ in d.get(q, []) if a > 0]
    return max(v) if v and max(v) / min(v) <= ero else None
def uusin(d, q):
    """tuorein arvo ajankohdan (P585) mukaan"""
    L = d.get(q, []); 
    if not L: return None
    return max(L, key=lambda t: (t[1].get('P585') or '', t[0]))[0]
def nimilista(d, N): return {q: [N[v][0] for v, _ in L if v in N and N[v][0]] for q, L in d.items()}
def viitteet(ids, p): # q -> nimet
    a = arvot(ids, p); N = nimet({v for L in a.values() for v, _ in L if re.match(r'^Q\d+$', v)}); return nimilista(a, N)
def km(q, d, k=1): v = yksi(d, q); return v and v / k
def karki(ids, n): return dict(sorted(ids.items(), key=lambda t: -t[1])[:n])
r1 = lambda v, n=0: round(v, n) if n else round(v)

# --- maat
mt = [l.split('|') for l in KM.MAAT.split('\n')]; MAAQ = {ren(m[0]): m[9] for m in VANHA['maat']}
mq = [MAAQ[m[0]] for m in mt]; N = nimet(mq)
pop = luvut(mq, 'P1082', ['P585']); ala = maarat(mq, 'P2046'); lippu = kuvat(mq, 'P41'); korkein = viitteet(mq, 'P610'); vaak = kuvat(mq, 'P94')
OLDM = {ren(m[0]): m for m in VANHA['maat']}
W['maat'] = []
for m, q in zip(mt, mq):
    a = yksi(ala, q); a = a / 1e6 if a else OLDM[m[0]][4]
    k = korkein.get(q, []); k = k[0] if len(k) == 1 and m[0] not in KM.EI_KORKEINTA else ''
    W['maat'].append([m[0], m[2], m[4], int(uusin(pop, q) or OLDM[m[0]][3]), r1(KO.MAA_ALA.get(m[0], a)), lippu.get(q, OLDM[m[0]][5]), m[3], KO.KORKEIN.get(m[0], k), N[q][3], q, m[1]])
W['maat'].sort(key=lambda x: -x[8]); MAAT = {m[0] for m in W['maat']}
ADJ = {a: m[0] for m in mt for a in m[5].split(',') if a}
def maa_kuvauksesta(ds):
    """(maa, varma) kuvaustekstin kansallisuudesta: "yhdysvaltalainen näyttelijä" -> Yhdysvallat; kaksi kansallisuutta -> ei varma"""
    t = ds.lower(); 
    if re.search(r'\w+l(ais|äis)-', t): return '', False
    hits = {ADJ[a] for a in ADJ if re.search(r'(^|[\s(])' + a + r'(\b|n\b|sen\b)', t)}
    return (hits.pop(), True) if len(hits) == 1 else ('', not hits)

# --- kaupungit
paak = [q for q in {v for L in arvot(mq, 'P36').values() for v, _ in L}]
K = {q: s for q, s in P['kaupunki'].items() if s >= 80 and q not in P['kunta']}; K.update({q: 0 for q in paak})
pop = luvut(K, 'P1082', ['P585']); co = viitteet(K, 'P17'); kuva = kuvat(K); xy = arvot(K, 'P625'); N = nimet(K)
W['kaupungit'] = []
for q in K:
    n, ds, t, sl = N[q]; p = uusin(pop, q); c = [ren(x) for x in co.get(q, [])]
    if not n or not p or len(c) != 1 or c[0] not in MAAT or q not in xy or (p < 180000 and q not in paak) or q in KO.POIS: continue
    m = re.match(r'Point\((\S+) (\S+)\)', xy[q][0][0]); W['kaupungit'].append([KO.NIMI.get(q, n), c[0], int(p), sl, kuva.get(q, ''), q, [round(float(m[2]), 3), round(float(m[1]), 3)]])
W['kaupungit'] = sorted(W['kaupungit'], key=lambda x: -x[3])[:640]

# --- Suomen kunnat
kq = {k[5]: k for k in VANHA['kunnat']}; pop = luvut(kq, 'P1082', ['P585']); N = nimet(kq); W['kunnat'] = []
for q, k in kq.items(): W['kunnat'].append([k[0], k[1], int(uusin(pop, q) or k[2]), KO.KUNTA_ALA.get(k[0], k[3]), N[q][3], q, KM.kunta_gen(k[0])])
W['kunnat'].sort(key=lambda x: -x[2])

# --- vuoret, joet, järvet, saaret
def paikat(ids, p, k, ero=1.12):
    d = maarat(ids, p); co = viitteet(ids, 'P17'); kuva = kuvat(ids); N = nimet(ids); out = []
    for q in ids:
        if q in KO.POIS: continue
        v = KO.ARVO.get(q) or km(q, d, k); c = [ren(x) for x in co.get(q, [])]
        if v and N[q][0]: out.append((q, N[q], v, [x for x in dict.fromkeys(c) if x in MAAT], kuva.get(q, '')))
    return sorted(out, key=lambda t: -t[1][3])
v = tunnukset(['Q8502'], 30, lisa='?x wdt:P2044 ?e.')
W['vuoret'] = [[KO.NIMI.get(q, n[0]), r1(x), (KO.VUORI_MAAT.get(n[0]) or c or [''])[0], n[3], im, q, KO.VUORI_MAAT.get(n[0]) or c] for q, n, x, c, im in paikat(v, 'P2044', 1) if x <= 8850][:260]
v = tunnukset(['Q4022'], 35, lisa='?x wdt:P2043 ?e.')
W['joet'] = [[n[0], r1(x), (c or [''])[0], n[3], im, q] for q, n, x, c, im in paikat(v, 'P2043', 1000) if x <= 6800][:320]
v = tunnukset(['Q23397'], 30, lisa='?x wdt:P2046 ?e.'); syv = maarat(v, 'P4511')
W['jarvet'] = [[n[0], round(x, 1), (c or [''])[0], n[3], im, q, KO.SYVYYS.get(n[0], yksi(syv, q) or 0)] for q, n, x, c, im in paikat(v, 'P2046', 1e6)][:200]
v = {j[3]: 1 for j in VANHA['sjarvet']}; v.update(tunnukset(['Q23397'], 6, lisa='?x wdt:P17 wd:Q33; wdt:P2046 ?e.')); syv = maarat(v, 'P4511')
W['sjarvet'] = sorted([[n[0], round(x, 1), n[3], q, KO.SYVYYS.get(n[0], yksi(syv, q) or 0)] for q, n, x, c, im in paikat(v, 'P2046', 1e6) if x > 5], key=lambda t: -t[1])[:130]
v = tunnukset(['Q23442'], 50, lisa='?x wdt:P2046 ?e.')
W['saaret'] = [[n[0], round(x, 1), (c or [''])[0], n[3], q] for q, n, x, c, im in paikat(v, 'P2046', 1e6) if n[0] not in MAAT and n[0] not in KO.EI_SAARI][:230]

# --- ihmiset
AMM = [('laulaja','Q177220',r'laulaja'),('muusikko','Q639669 Q386854',r'muusikko|kitaristi|rumpali|basisti|rock-'),('räppäri','Q2252262',r'räppäri|rap-|hiphop'),('säveltäjä','Q36834',r'säveltäjä'),('lauluntekijä','Q753110',r'lauluntekijä'),('näyttelijä','Q33999 Q10800557 Q10798782 Q2259451',r'näyttelijä'),
 ('elokuvaohjaaja','Q2526255',r'ohjaaja'),('jalkapalloilija','Q937857',r'jalkapalloilija|jalkapallo'),('jääkiekkoilija','Q11774891',r'jääkiekko'),('koripalloilija','Q3665646',r'koripallo'),('tennispelaaja','Q10833314',r'tennis(?!valm)'),('F1-kuljettaja','Q10841764',r'formula|f1|kilpa-ajaja|autourheilija|kilpa-autoilija'),
 ('yleisurheilija','Q11513337',r'yleisurheilija|juoksija|pikajuoksija|heittäjä|hyppääjä|kävelijä|kuulantyöntäjä|aituri|ottelija'),('nyrkkeilijä','Q11338576',r'nyrkkeilijä'),('maastohiihtäjä','Q13382608',r'maastohiihtäjä|hiihtäjä'),('mäkihyppääjä','Q13382603',r'mäkihyppääjä'),('ampumahiihtäjä','Q16029547',r'ampumahiihtäjä'),
 ('alppihiihtäjä','Q4144610',r'alppihiihtäjä'),('rallikuljettaja','Q10842936',r'rallikuljettaja|ralli'),('pyöräilijä','Q2309784',r'pyöräilijä'),('uimari','Q10843402',r'uimari'),('shakinpelaaja','Q10873124',r'shakinpelaaja|shakki'),('poliitikko','Q82955',r'poliitikko|presidentti|pääministeri|liittokansleri|valtiomies|kansanedustaja|johtaja'),
 ('fyysikko','Q169470 Q19350898',r'fyysikko'),('kemisti','Q593644',r'kemisti'),('matemaatikko','Q170790',r'matemaatikko'),('kirjailija','Q36180 Q6625963 Q49757 Q214917',r'kirjailija|runoilija|novellisti|näytelmäkirjailija'),('taidemaalari','Q1028181',r'taidemaalari|maalari|taiteilija'),('filosofi','Q4964182',r'filosofi'),
 ('tutkimusmatkailija','Q11900058',r'tutkimusmatkailija|löytöretkeilijä'),('keksijä','Q205375',r'keksijä'),('astronautti','Q11631',r'astronautti|kosmonautti|avaruuslentäjä'),('hallitsija','Q116',r'kuningas|kuningatar|keisari|hallitsija|tsaari|sulttaani|faarao'),('paavi','Q19546',r'paavi'),('malli','Q4610556',r'malli\b'),('liikemies','Q43845',r'liikemies|yrittäjä|perustaja|yritysjohtaja'),
 ('tähtitieteilijä','Q11063',r'tähtitieteilijä'),('arkkitehti','Q42973',r'arkkitehti'),('kuvanveistäjä','Q1281618',r'kuvanveistäjä'),('taitoluistelija','Q13219587',r'taitoluistelija'),('kapellimestari','Q158852',r'kapellimestari'),('sotilas','Q47064 Q189290',r'kenraali|sotilas|upseeri|marsalkka|sotapäällikkö|tarkka-ampuja'),('aktivisti','Q15253558',r'aktivisti'),('lääkäri','Q39631',r'lääkäri')]
LAJI = {'jalkapalloilija':'jalkapallo','jääkiekkoilija':'jääkiekko','koripalloilija':'koripallo','tennispelaaja':'tennis','F1-kuljettaja':'formula 1','yleisurheilija':'yleisurheilu','nyrkkeilijä':'nyrkkeily','maastohiihtäjä':'maastohiihto','mäkihyppääjä':'mäkihyppy','ampumahiihtäjä':'ampumahiihto','alppihiihtäjä':'alppihiihto','rallikuljettaja':'ralli','pyöräilijä':'pyöräily','uimari':'uinti','shakinpelaaja':'shakki','taitoluistelija':'taitoluistelu'}
suom = {r['x']: int(r['sl']) for r in sparql('SELECT DISTINCT ?x ?sl WHERE { VALUES ?ma { wd:Q33 wd:Q62633 } ?x wdt:P27 ?ma; wdt:P31 wd:Q5; wikibase:sitelinks ?sl. FILTER(?sl>=17) ?a schema:about ?x; schema:isPartOf <https://fi.wikipedia.org/>. }')}
I = {q: s for q, s in P['ihminen'].items() if s >= 68}; I.update({q: s for q, s in suom.items()}); I.update({q: 1 for q in KO.IHM_LISAA}); I = {q: s for q, s in I.items() if q not in KO.POIS}
N = nimet(I); syn = {**vuodet(I, 'P569'), **KO.SYNT}; kuo = vuodet(I, 'P570'); suk = arvot(I, 'P21'); kuva = kuvat(I); amm = arvot(I, 'P106'); kans = viitteet(I, 'P27')
AQ = {q: a for a, qs, _ in AMM for q in qs.split()}; RX = {a: re.compile(r) for a, _, r in AMM}
W['ihmiset'] = []
for q in I:
    n, ds, t, sl = N[q]; ds = ds.replace(' nykyinen ', ' '); b = sorted(set(syn.get(q, []))); d = sorted(set(kuo.get(q, []))); a = {v for v, _ in amm.get(q, [])}
    if not n or not b or b[-1] - b[0] > 1 or re.search(r'murhaaja|terrori|jihad|isis|sarjamurh|joukkomurh|rikollinen|uhri|natsi|ss-|pornonäyt|pornotäh', ds.lower()): continue
    low = ds.lower(); occ = list(dict.fromkeys(AQ[v] for v, _ in amm.get(q, []) if v in AQ))
    if not occ: occ = [a for a in KO.KUVAUS_AMM if RX[a].search(low)]  # Wikidatassa vain harvinainen ammattiluokka ("Yrittäjä"): ammatti kuvauksesta
    if re.search('liikemies|yrittäjä|yritysjohtaja', low) and 'liikemies' not in occ: occ.append('liikemies')
    kuvassa = sorted([o for o in occ if RX[o].search(low)], key=lambda o: RX[o].search(low).start())
    c, varma = maa_kuvauksesta(ds); p27 = list(dict.fromkeys(ren(x) for x in kans.get(q, []))); m27 = [x for x in p27 if x in MAAT]
    if c: cz = c if (not p27 or c in p27 or not m27) else ''
    else: cz = p27[0] if varma and len(p27) == 1 else ''
    if b[0] < 1800 and not c: cz = ''
    if cz not in MAAT: cz = ''
    lajit = [LAJI[o] for o in (kuvassa or occ) if o in LAJI]; laji = lajit[0] if len(set(lajit)) == 1 and (kuvassa or len(occ) == 1) else ''
    g = suk.get(q, [('', 0)])[0][0]; o8 = (kuvassa + [o for o in occ if o not in kuvassa])[:5]
    fakta = ds or (f"{next((x for x, y in ADJ.items() if y == cz), '')} {o8[0]}".strip() if cz and o8 else '')
    if not o8 or not (fakta): continue
    W['ihmiset'].append([KO.NIMI.get(q, n), b[0], d[0] if d else None, {'Q6581097': 'm', 'Q6581072': 'f'}.get(g, ''), kuva.get(q, ''), fakta, cz, laji, o8, sl, 1 if q in suom or q in KO.IHM_LISAA else 0, q, len(kuvassa), [x for x in m27 if x != cz]])
W['ihmiset'].sort(key=lambda x: -x[9])

# --- elokuvat
def elokuvat(ids, suomi=0):
    N = nimet(ids); y = vuodet(ids, 'P577'); oh = viitteet(ids, 'P57'); co = viitteet(ids, 'P495'); lt = rahat(ids, 'P2142'); bu = rahat(ids, 'P2130'); out = []
    for q in ids:
        n = KO.NIMI.get(q, N[q][0]); v = KO.VUOSI.get(q) or min(y.get(q, [0]))
        if not n or not v or v < 1895 or v > 2026 or q in KO.POIS: continue
        c = [ren(x) for x in dict.fromkeys(co.get(q, []))]
        if suomi and (not c or c[0] != 'Suomi'): continue
        out.append([n, v, KO.OHJAAJA.get(n) or oh.get(q, [])[:3], c[0] if len(c) == 1 else '', N[q][3], q, round(lt.get(q, 0)), round(bu.get(q, 0))])
    return sorted(out, key=lambda x: -x[4])
E_ = dict(P['elokuva']); E_.update(P['piirretty']); W['elokuvat'] = elokuvat(karki(E_, 640))
SE = {r['x']: int(r['sl']) for r in sparql('SELECT DISTINCT ?x ?sl WHERE { ?x wdt:P31 wd:Q11424; wdt:P495 wd:Q33; wikibase:sitelinks ?sl. FILTER(?sl>=5) ?a schema:about ?x; schema:isPartOf <https://fi.wikipedia.org/>. }')}
SE.update({f[5]: 1 for f in VANHA['selokuvat']}); W['selokuvat'] = [f[:6] for f in elokuvat(SE, 1)][:170]

# --- yhtyeet ja albumit
def yhtyeet(ids):
    N = nimet(ids); y = vuodet(ids, 'P571', 'P2031'); co = viitteet(ids, 'P495'); kuva = kuvat(ids); out = []
    for q in ids:
        n = KO.NIMI.get(q, N[q][0])
        if not n or q in KO.POIS or n in KO.EI_BANDI: continue
        c = list(dict.fromkeys(ren(x) for x in co.get(q, []))); out.append([n, KO.BANDI_VUOSI[n] if n in KO.BANDI_VUOSI else min(y.get(q, [0])) or None, KO.BANDI_MAA.get(n) or (c[0] if len(c) == 1 and c[0] in MAAT else ''), N[q][3], kuva.get(q, ''), q])
    return sorted(out, key=lambda x: -x[3])
SB = {r['x']: int(r['sl']) for r in sparql('SELECT DISTINCT ?x ?sl WHERE { ?x wdt:P495 wd:Q33; wdt:P31/wdt:P279* wd:Q215380; wikibase:sitelinks ?sl. FILTER(?sl>=6) ?a schema:about ?x; schema:isPartOf <https://fi.wikipedia.org/>. }')}
SB.update({b[4]: 1 for b in VANHA['sbandit']})
W['bandit'] = [b for b in yhtyeet({**P['yhtye'], 'Q23471': 1}) if b[5] not in SB or b[5] == 'Q23471' or b[3] >= 50][:330]
W['sbandit'] = [[b[0], b[1], b[3], b[4], b[5]] for b in yhtyeet(SB)][:190]
def albumit(ids):
    N = nimet(ids); y = vuodet(ids, 'P577'); es = viitteet(ids, 'P175'); out = []
    for q in ids:
        n = N[q][0]; e = es.get(q, [])
        if n and len(e) == 1 and y.get(q) and q not in KO.POIS: out.append([n, e[0], min(y[q]), N[q][3], q])
    return sorted(out, key=lambda x: -x[3])
W['albumit'] = albumit({**tunnukset(['Q482994'], 24), **{a[4]: 1 for a in VANHA['albumit']}})[:420]
SA = {r['x']: int(r['sl']) for r in sparql('SELECT DISTINCT ?x ?sl WHERE { ?x wdt:P31 wd:Q482994; wdt:P175 ?p; wikibase:sitelinks ?sl. ?p wdt:P27|wdt:P495 wd:Q33. FILTER(?sl>=4) }')}
W['salbumit'] = albumit(SA)[:560]

# --- seurat
S = {}; [S.update(P[k]) for k in ('seura', 'jaaseura', 'korisseura')]; S = {q: s for q, s in S.items() if s >= 48}
N = nimet(S); co = viitteet(S, 'P17'); ci = viitteet(S, 'P159'); y = vuodet(S, 'P571'); lg = viitteet(S, 'P118'); W['seurat'] = []
KAUP = {k[0] for k in W['kaupungit']}
for q in S:
    n = N[q][0]; c = list(dict.fromkeys(ren(x) for x in co.get(q, []))); k = ci.get(q, [])
    if not n or len(c) != 1 or c[0] not in MAAT or q in KO.POIS or re.search(r'maajoukkue|liiga$', n): continue
    v = KO.SEURA_VUOSI[n] if n in KO.SEURA_VUOSI else min(y.get(q, [0])) or None; l = lg.get(q, [])
    W['seurat'].append([n, c[0], KO.SEURA_KAUP.get(n) or (k[0] if len(k) == 1 and k[0] != c[0] else ''), v, l[0] if len(l) == 1 else '', N[q][3], q])
W['seurat'].sort(key=lambda x: -x[5]); W['seurat'] = W['seurat'][:480]

# --- tapahtumat
S = {}; [S.update(P[k]) for k in ('sota', 'taistelu', 'vallankumous')]; S.update({t[4]: 1 for t in VANHA['tapahtumat']}); S.update({q: 1 for q in KO.TAPAHTUMAT_LISAA})
N = nimet(S); a = vuodet(S, 'P580'); b = vuodet(S, 'P582'); c = vuodet(S, 'P585'); W['tapahtumat'] = []
for q in S:
    n = KO.NIMI.get(q, N[q][0]); s = min(a.get(q) or c.get(q) or [0]); e = max(b.get(q) or c.get(q) or [0])
    if q in KO.TAPAHTUMA_VUOSI: s, e = KO.TAPAHTUMA_VUOSI[q]
    if n and s and q not in KO.POIS and not re.search(KO.EI_TAPAHTUMA, n): W['tapahtumat'].append([n, s, e or None, N[q][3], q])
W['tapahtumat'].sort(key=lambda x: -x[3])

# --- johtajat
VIRAT = {'Q29558': 'Suomen tasavallan presidentti', 'Q11696': 'Yhdysvaltain presidentti', 'Q14211': 'Yhdistyneen kuningaskunnan pääministeri', 'Q191954': 'Ranskan tasavallan presidentti', 'Q19546': 'paavi', 'Q218295': 'Venäjän presidentti', 'Q4970706': 'Saksan liittokansleri', 'Q687075': 'Ruotsin pääministeri', 'Q839078': 'Kanadan pääministeri'}
W['johtajat'] = KO.johtajat(sparql, nimet, yr)

# --- yritykset
S = {q: s for q, s in P['yritys'].items() if s >= 50 and q not in P['seura'] and q not in KO.POIS}
def yritykset(ids, n0):
    N = nimet(ids); y = vuodet(ids, 'P571'); co = viitteet(ids, 'P17'); pe = viitteet(ids, 'P112'); out = []
    for q in ids:
        n = KO.NIMI.get(q, N[q][0]); c = list(dict.fromkeys(ren(x) for x in co.get(q, []))); f = pe.get(q, [])
        ys_ = sorted(set(y.get(q, []))); v = KO.YRITYS_VUOSI[n] if n in KO.YRITYS_VUOSI else (ys_[0] if ys_ and ys_[-1] - ys_[0] <= 1 else None)
        if n and q not in KO.POIS and n not in KO.EI_YRITYS: out.append([n, v, KO.YRITYS_MAA.get(n) or (c[0] if len(c) == 1 and c[0] in MAAT else ''), f[0] if len(f) == 1 else '', N[q][3], q])
    return sorted(out, key=lambda x: -x[4])[:n0]
W['yritykset'] = yritykset(S, 380)
S = {c[3]: 1 for c in VANHA['syritykset']}
for c in ['Q4830453', 'Q891723', 'Q6881511', 'Q783794', 'Q786820']:
    S.update({r['x']: int(r['sl']) for r in sparql(f'SELECT DISTINCT ?x ?sl WHERE {{ ?x wdt:P31 wd:{c}; wdt:P17 wd:Q33; wikibase:sitelinks ?sl. FILTER(?sl>=8) ?a schema:about ?x; schema:isPartOf <https://fi.wikipedia.org/>. }}')})
W['syritykset'] = [[c[0], c[1], c[4], c[5]] for c in yritykset(S, 200) if c[1]]

# --- kirjat
S = {}; [S.update(P[k]) for k in ('kirja', 'kirjasarja', 'teosto')]; S = {q: s for q, s in S.items() if s >= 45 and q not in P['elokuva'] and q not in P['maalaus']}; S.update({k[4]: 1 for k in VANHA['kirjat']}); S.update({q: 1 for q in KO.KIRJAT_LISAA})
au = viitteet(S, 'P50'); S = {q: s for q, s in S.items() if len(au.get(q, [])) == 1}; N = nimet(S); y = vuodet(S, 'P577', 'P571'); W['kirjat'] = []
for q in S:
    n = KO.NIMI.get(q, N[q][0]); v = KO.KIRJA_VUOSI[n] if n in KO.KIRJA_VUOSI else min(y.get(q, [0])) or None
    if n and q not in KO.POIS and n not in KO.EI_KIRJA: W['kirjat'].append([n, KO.KIRJAILIJA.get(n) or au[q][0], v, N[q][3], q])
W['kirjat'].sort(key=lambda x: -x[3]); W['kirjat'] = [k for k in W['kirjat'] if k[2]][:520]

# --- maalaukset
S = {**tunnukset(['Q3305213'], 20), **{m[4]: 1 for m in VANHA['maalaukset']}, **{q: 1 for q in KO.MAALAUKSET_LISAA}}; N = nimet(S); cr = viitteet(S, 'P170'); kuva = kuvat(S)
W['maalaukset'] = sorted([[KO.NIMI.get(q, N[q][0]), cr[q][0], kuva[q], N[q][3], q] for q in S if N[q][0] and len(cr.get(q, [])) == 1 and q in kuva and q not in KO.POIS], key=lambda x: -x[3])

# --- rakennukset
S = {}; [S.update(P[k]) for k in ('rakennelma', 'nahtavyys', 'maailmanperinto')]; S = {q: s for q, s in S.items() if s >= 55 and q not in P['kaupunki'] and q not in P['saari'] and q not in P['vuori'] and q not in P['joki'] and q not in P['yritys']}; S.update({b[7]: 1 for b in VANHA['rakennukset']})
N = nimet(S); co = viitteet(S, 'P17'); kuva = kuvat(S); kork = maarat(S, 'P2048'); y = vuodet(S, 'P571', 'P1619'); W['rakennukset'] = []
KQ = {k[5]: k[0] for k in W['kaupungit']}; kaup = collections.defaultdict(set)
for v in erat(S, 150):
    for r in sparql(f'SELECT DISTINCT ?x ?k WHERE {{ VALUES ?x {{ {v} }} ?x wdt:P131/wdt:P131?/wdt:P131?/wdt:P131? ?k }}'):
        if r['k'] in KQ: kaup[r['x']].add(KQ[r['k']])
for q in S:
    n = KO.NIMI.get(q, N[q][0]); c = list(dict.fromkeys(ren(x) for x in co.get(q, [])))
    if not n or len(c) != 1 or c[0] not in MAAT or q in KO.POIS or n in KO.EI_RAKENNUS: continue
    k = KO.RAK_KAUP.get(n, next(iter(kaup[q])) if len(kaup[q]) == 1 else ''); h = KO.RAK_KORK[n] if n in KO.RAK_KORK else yksi(kork, q)
    v = KO.RAK_VUOSI[n] if n in KO.RAK_VUOSI else (min(y[q]) if y.get(q) and max(y[q]) - min(y[q]) <= 5 else None)
    W['rakennukset'].append([n, k, c[0], r1(h) if h and h > 3 else None, kuva.get(q, ''), v, N[q][3], q])
W['rakennukset'].sort(key=lambda x: -x[6]); W['rakennukset'] = W['rakennukset'][:260]

json.dump(W, open(RAW + '/../osa1.json', 'w'), ensure_ascii=False); print({k: len(v) for k, v in W.items()})
