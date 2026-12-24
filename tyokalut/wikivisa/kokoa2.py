# Osa 2: käsin tarkistetut pankit (kuvat, kieliversiot ja tunnukset Wikidatasta) ja tiedostojen kirjoitus data/wiki/wiki-1…10.js.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wd import *; import kasin_maat as KM, kasin_muut as KK, korjaukset as KO
W = json.load(open(RAW + '/../osa1.json')); VANHA = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/wiki.json'))
def otsikot(L):
    """fi-wikin otsikko (ohjauksia ei seurata) -> Q-tunnus"""
    out = {}; L = sorted({x[:1].upper() + x[1:] for x in L if x})
    for k in range(0, len(L), 150):
        v = ' '.join(json.dumps(x, ensure_ascii=False) + '@fi' for x in L[k:k + 150])
        for r in sparql(f'SELECT ?t ?x WHERE {{ VALUES ?t {{ {v} }} ?a schema:name ?t; schema:isPartOf <https://fi.wikipedia.org/>; schema:about ?x }}'): out[r['t']] = r['x']
    return out
def rivit(s, n, ero=';'):
    return [(l.split('|') + [''] * n)[:n] for l in re.split('[;\n]' if ero == ';' else '\n', s) if l.strip()]
PUUTTUU = {}
def liita(rows, i, laji, nimi=0, vanhat={}):
    """rivi -> (rivi, q, sl, kuva): artikkeli sarakkeesta i, muuten nimi"""
    T = otsikot([r[i] or r[nimi] for r in rows] + [r[nimi] for r in rows]); up = lambda x: x[:1].upper() + x[1:]
    Q = [KO.Q.get(r[nimi]) or T.get(up(r[i] or r[nimi])) or vanhat.get(r[nimi].lower(), '') for r in rows]
    ids = [q for q in Q if q]; N = nimet(ids); im = kuvat(ids); PUUTTUU[laji] = [r[nimi] for r, q in zip(rows, Q) if not q]
    return [(r, q, N[q][3] if q in N else 0, im.get(q, '')) for r, q in zip(rows, Q)]
num = lambda s: int(s) if s else None
W['euroviisut'] = [[int(a), b, c, d, ''] for a, b, c, d in rivit(KK.EURO_VOITTAJAT + KO.EURO_2026_V, 4, 'r')]
W['euroesiintyjat'] = sorted([[b, d, int(a), 1, c] for a, b, c, d in rivit(KK.EURO_VOITTAJAT + KO.EURO_2026_V, 4, 'r') if d != 'Suomi'] + [[b, d, int(a), int(e), c] for a, b, c, d, e in rivit(KK.EURO_MUUT + KO.EURO_2026_M, 5, 'r')] + [[b, 'Suomi', int(a), int(d), c] for a, b, c, d in rivit(KK.EURO_SUOMI + KO.EURO_2026_S, 4, 'r')], key=lambda x: (x[2], x[3] or 99))
_ = lambda s: s.replace('_', ' ')
W['olympialaiset'] = sorted([[int(y), k, _(c), _(m)] for k, y, c, m in (x.split(' ') for x in KK.OLYMPIA.split(';'))])
W['jalkapallomm'] = [[int(y), a, _(b)] for y, a, b in (x.split(' ') for x in KK.JALKAPALLO.split(';'))]
W['jaakiekkomm'] = [[int(y), a, '' if b == '-' else _(b)] for y, a, b in (x.split(' ') for x in KK.JAAKIEKKO.split(';'))]
# alkuaineet
W['alkuaineet'] = []
for a in VANHA['alkuaineet']:
    if a[2] > 118: continue
    v = KK.ALKU_VUOSI.get(a[2], a[4]); v = None if a[2] > 100 else v; s = KK.SULAMIS.get(a[2])
    W['alkuaineet'].append([a[0], a[1], a[2], '', v, a[5], round(s + 273.15, 1) if s is not None else (a[6] if a[2] <= 99 and a[2] not in KO.EI_SULAMISTA else 0), 0])
vk = {k[0]: k[4] for k in VANHA['keksinnot']}
W['keksinnot'] = [[r[0], r[1], num(r[2]), sl, q] for r, q, sl, im in liita(rivit(KK.KEKSINNOT, 4, 'r'), 3, 'keksinnöt', vanhat=vk)]
# eläimet: vanha lista (tarkistettu), puuttuvat kotieläimet lisää, käsin annetut aikuispainot
el = {e[6]: e for e in VANHA['elaimet'] if e[0].lower() not in KO.EI_ELAIN}
for r, q, sl, im in liita(rivit(KO.ELAIMET_LISAA, 4), 9 if 0 else 3, 'eläimet'):
    if q: el[q] = [r[0], r[1], r[2], im, '', sl, q, 0]
W['elaimet'] = []
for q, e in el.items():
    n = KO.ELAIN_NIMI.get(e[0], e[0]); n = n[:1].lower() + n[1:]; W['elaimet'].append([n, e[1], e[2], KO.ELAIN_KUVA.get(n, e[3]), e[4] if e[4][:1].islower() else '', e[5], q, KK.PAINOT.get(n, 0)])
W['elaimet'].sort(key=lambda x: -x[5])
W['planeetat'] = [[p[0], p[1], p[2], p[3], KK.LAMMOT.get(p[0], 0), 0, p[6], p[7], p[8], p[9]] for p in VANHA['planeetat'] if p[0] != 'Hyperion']
W['avaruuslennot'] = [[r[0], int(r[1]), KK.LENTAJA[r[2]], sl, q] for r, q, sl, im in liita(rivit(KK.LENNOT, 4), 3, 'lennot')]
W['ruoat'] = [[r[0], r[1], sl, im, q] for r, q, sl, im in liita(rivit(KK.RUOAT, 3), 2, 'ruoat')]
W['juomat'] = [[r[0], r[1], r[2], 0, sl, im, q] for r, q, sl, im in liita(rivit(KK.JUOMAT, 4), 3, 'juomat')]
W['ruoat'].sort(key=lambda x: -x[2]); W['juomat'].sort(key=lambda x: -x[4])
# vaakunat
MQ = {m[9]: m for m in W['maat']}; KQ = {k[5]: k for k in W['kunnat']}; vk = kuvat(list(MQ) + list(KQ), 'P94')
W['vaakunat'] = sorted([[(MQ.get(q) or KQ[q])[0], f, 'maa' if q in MQ else 'kunta', (MQ[q][8] if q in MQ else KQ[q][4]), q] for q, f in vk.items()], key=lambda x: -x[3])
lk = {k[0]: k[5] for k in VANHA['kielet']}
W['kielet'] = [[r[0], float(r[1]), r[2], r[3], sl, q] for r, q, sl, im in liita(rivit(KK.KIELET if hasattr(KK, 'KIELET') else KM.KIELET, 5, 'r'), 4, 'kielet', vanhat=lk)]
W['kielet'].sort(key=lambda x: -x[4])
W['maakielet'] = [[c, l] for c, ls in (x.split(':') for x in KM.MAAKIELET.split(';')) for l in ls.split(',')]
am = {b[0]: b[7] for b in VANHA['automerkit']}; L = liita(rivit(KK.AUTOMERKIT, 6, 'r'), 5, 'automerkit', vanhat={k.lower(): v for k, v in am.items()}); logo = kuvat([q for _r, q, _s, _i in L if q], 'P154')
W['automerkit'] = [[r[0], r[1], num(r[2]), r[3], r[4], logo.get(q, '') if r[0] in KK.LOGOT and not re.search(r'wordmark|text|lettering|with[ %_]*name', logo.get(q, ''), re.I) else '', sl, q] for r, q, sl, im in L]
W['automerkit'].sort(key=lambda x: -x[6])
# automallit: merkki nimen alusta ("Toyota Corolla" -> Toyota, Corolla), ei Wikidatan valmistajakentästä
S = {**tunnukset(['Q3231690', 'Q59773381'], 20), **{m[6]: 1 for m in VANHA['automallit']}}; N = nimet(S); im = kuvat(S); nop = maarat(S, 'P2052'); B = [m[0] for m in W['automerkit']] + KO.MUUT_MERKIT; W['automallit'] = []
for q in S:
    n = N[q][0]; b = next((x for x in sorted(B, key=len, reverse=True) if n.lower().startswith(x.lower() + ' ')), None)
    if not b or q in KO.POIS: continue
    v = [x for x, _q in nop.get(q, [])]; v = round(max(v) * 3.6) if v and max(v) / min(v) < 1.03 else 0
    W['automallit'].append([n, b, None, 0 if n in KO.EI_NOPEUTTA or not 80 <= v <= 500 else v, N[q][3], im.get(q, ''), q, n[len(b) + 1:]])
W['automallit'].sort(key=lambda x: -x[4]); W['automallit'] = KO.eka(W['automallit'], 'x'); W['automallit'] = W['automallit'][:480]
# pelit
S = {**tunnukset(['Q7889'], 30), **{g[5]: 1 for g in VANHA['videopelit']}}; N = nimet(S); dev = arvot(S, 'P178'); DN = nimet({v for L in dev.values() for v, _q in L}); W['videopelit'] = []
y = {}
for v in erat(S):
    for r in sparql(f'SELECT ?x (MIN(YEAR(?d)) AS ?y) WHERE {{ VALUES ?x {{ {v} }} ?x wdt:P577 ?d }} GROUP BY ?x'): y[r['x']] = int(r['y'])
for q in S:
    n = KO.NIMI.get(q, N[q][0]); d = list(dict.fromkeys(KO.KEHITTAJA.get(DN[v][0], DN[v][0]) for v, _q in dev.get(q, []))); d = KO.PELI_KEH.get(n, d[0] if len(d) == 1 else '')
    n = KO.NIMI_PELI.get(n, n)
    if n and y.get(q) and q not in KO.POIS and not n.startswith('Lista'): W['videopelit'].append([n, d, KO.PELI_VUOSI.get(n, y[q]), '', N[q][3], q])
W['videopelit'].sort(key=lambda x: -x[4]); W['videopelit'] = KO.eka([g for g in W['videopelit'] if g[0] not in KO.EI_PELI], 'x'); W['videopelit'] = W['videopelit'][:330]
W['lautapelit'] = [[r[0], int(r[1]), sl] for r, q, sl, im in liita(rivit(KK.LAUTAPELIT, 2), 0, 'lautapelit')]
# hallitsijat
vk = {k[0].lower(): k[6] for k in VANHA['kuninkaalliset']}; L = liita(rivit(KK.HALLITSIJAT, 3), 2, 'hallitsijat', vanhat=vk); ids = [q for _r, q, _s, _i in L if q]
import importlib; b = {}; d = {}
def vuos(ids, p):
    out = {}
    for v in erat(ids):
        for r in sparql(f'SELECT ?x ?v WHERE {{ VALUES ?x {{ {v} }} ?x p:{p} ?s. ?s a wikibase:BestRank; psv:{p} ?n. ?n wikibase:timeValue ?v; wikibase:timePrecision ?pr FILTER(?pr >= 9) }}'):
            m = re.match(r'^(-?)0*(\d+)-', r['v']); y = -int(m[2]) if m[1] else int(m[2]); out.setdefault(r['x'], set()).add(y - 1 if y <= 0 else y)
    return {q: s for q, s in out.items() if max(s) - min(s) <= 1}
b = vuos(ids, 'P569'); d = vuos(ids, 'P570')
W['kuninkaalliset'] = sorted([[r[0], min(b[q]), max(d[q]) if q in d else None, r[1], sl, im, q] for r, q, sl, im in L if q in b], key=lambda x: -x[4]); PUUTTUU['hallitsijat, ei syntymävuotta'] = [r[0] for r, q, s, i in L if q and q not in b]
W['meret'] = [[r[0], float(r[1]), float(r[2]), sl, q] for r, q, sl, im in liita(rivit(KK.MERET, 3), 0, 'meret')]
KO.lopuksi(W, liita, arvot, nimet, None)
json.dump(W, open(RAW + '/../kaikki.json', 'w'), ensure_ascii=False); print('ei artikkelia:', PUUTTUU)

# --- tiedostot: enintään noin 200 kt, ihmiset jaetaan osiin
import math
RAJA = 196000; osat = []; nyt = []; koko = 0
def js(v): return json.dumps(v, ensure_ascii=False, separators=(',', ':'))
JARJ = ['maat', 'kaupungit', 'kunnat', 'vuoret', 'joet', 'jarvet', 'sjarvet', 'saaret', 'ihmiset', 'elokuvat', 'selokuvat', 'bandit', 'sbandit', 'albumit', 'salbumit', 'euroviisut', 'olympialaiset', 'jalkapallomm', 'jaakiekkomm', 'seurat', 'tapahtumat', 'johtajat', 'yritykset', 'syritykset', 'alkuaineet', 'keksinnot', 'kirjat', 'maalaukset', 'rakennukset', 'elaimet', 'planeetat', 'avaruuslennot', 'ruoat', 'juomat', 'vaakunat', 'kielet', 'maakielet', 'automerkit', 'automallit', 'videopelit', 'lautapelit', 'kuninkaalliset', 'meret', 'euroesiintyjat']
assert set(JARJ) == set(W), set(JARJ) ^ set(W)
for k in JARJ:
    rows = [js(r) for r in W[k]]; eka = 1
    while rows:
        otto = []; tila = RAJA - koko
        while rows and sum(map(len, [])) >= 0 and tila - len(rows[0].encode()) - 1 > 0: tila -= len(rows[0].encode()) + 1; otto.append(rows.pop(0))
        if otto: nyt.append((k, f"WIKI.{k} = [{','.join(otto)}];" if eka else f"WIKI.{k}.push(...[{','.join(otto)}]);")); eka = 0; koko = RAJA - tila
        if rows: osat.append(nyt); nyt = []; koko = 0
osat.append(nyt); D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'wiki')
assert len(osat) <= 10, f'liikaa tiedostoja: {len(osat)}'
while len(osat) < 10: osat.append([])
for i, o in enumerate(osat):
    open(f'{D}/wiki-{i + 1}.js', 'w').write(f"/* Wiki-visan Wikidata-pankit, osa {i + 1}/10: {', '.join(k for k, _q in o) or 'tyhjä'}. Ladataan järjestyksessä. Kootaan: tyokalut/wikivisa/kokoa.py ja kokoa2.py. */\nglobalThis.WIKI ||= {{}};\n" + '\n'.join(s for _k, s in o) + '\n')
print({k: len(v) for k, v in W.items()}, 'tiedostoja', sum(1 for o in osat if o), [os.path.getsize(f'{D}/wiki-{i + 1}.js') // 1024 for i in range(10)])
