# Wiki-visan lisäpankit (Ilari 2026-12-18): avaruus, ruoka ja juoma, vaakunat, kielet, autot, pelit, kuninkaalliset, meret, euroviisuesiintyjät
# sekä lisäarvot olemassa oleviin pankkeihin (syvyys, lipputulot, budjetti, koordinaatit, sulamis- ja kiehumispiste). Ajetaan compact.py:n jälkeen.
import json, re, sys; sys.path.insert(0, '/tmp/wvs')
from sq import qid
R = lambda n: json.load(open(f'/tmp/wv/raw/{n}.json'))
W = json.load(open('/tmp/wv/wiki.json')); E = json.load(open('/tmp/wv/enrich2.json'))
F = lambda u: (u or '').rsplit('/', 1)[-1] if u else ''
def Y(s):
    m = re.match(r'^(-?\d{1,4})-', s or '')
    return int(m.group(1)) if m else None
def uniq(rows, key):
    seen, out = set(), []
    for r in rows:
        k = r[key]
        if k in seen: continue
        seen.add(k); out.append(r)
    return out
bad = lambda s: not s or re.match(r'^Q\d+$', s)
# --- avaruus
PL = ['Merkurius', 'Venus', 'Maa', 'Mars', 'Jupiter', 'Saturnus', 'Uranus', 'Neptunus', 'Pluto']
pl = []
for r in uniq(R('planets'), 'p'):
    if r['pL'] == 'cerium': continue
    f = lambda k: float(r[k]) if r.get(k) else 0
    pl.append([r['pL'], f('mass'), f('dist'), f('rad'), f('temp'), f('per'), F(r.get('img')), int(r['sl']), 'p' if r['pL'] in PL else 'k', qid(r['p'])])
W['planeetat'] = sorted(pl, key=lambda x: -x[7])
W['avaruuslennot'] = sorted([[r['mL'], Y(r.get('date')), r.get('opL', ''), int(r['sl']), qid(r['m'])] for r in uniq(R('missions'), 'm') if r.get('date') and not bad(r['mL'])], key=lambda x: -x[3])
# --- ruoka ja juoma
food = {}
for r in R('dishes') + R('cheeses'):
    k = qid(r['d'])
    if k in food or bad(r['dL']): continue
    food[k] = [r['dL'], r['coL'], int(r['sl']), F(r.get('img')), k]
W['ruoat'] = sorted(food.values(), key=lambda x: -x[2])
dr = {}
for r in R('drinks'):
    k = qid(r['d'])
    if k in dr or bad(r['dL']) or r.get('tL') in ('alkoholit', None) or re.search(r'(ssa|ssä|tuotanto)\b', r['dL']): continue
    dr[k] = [r['dL'], r.get('tL', ''), r.get('coL', ''), float(r['abv']) if r.get('abv') else 0, int(r['sl']), F(r.get('img')), k]
W['juomat'] = sorted(dr.values(), key=lambda x: -x[4])
# --- vaakunat (maat ja kunnat)
kunnat = {k[5] for k in W['kunnat']}
W['vaakunat'] = sorted([[r['cL'], F(r['coa']), 'kunta' if qid(r['c']) in kunnat else 'maa', int(r['sl']), qid(r['c'])] for r in uniq(R('coa'), 'c')], key=lambda x: -x[3])
# --- kielet
lang = {}
for r in R('languages'):
    k = qid(r['l'])
    if bad(r['lL']): continue
    x = lang.setdefault(k, [r['lL'], 0, '', '', int(r['sl']), k])
    if r.get('sp'): x[1] = max(x[1], float(r['sp']))
    if r.get('famL') and not x[2]: x[2] = r['famL']
    if r.get('wsL') and not x[3]: x[3] = r['wsL']
W['kielet'] = sorted(lang.values(), key=lambda x: -x[4])
W['maakielet'] = sorted({(r['cL'], r['lL']) for r in R('offlang') if not bad(r['lL'])})
# --- autot
cm = R('carmodels'); makers = {r['mkL'] for r in cm}
br = {}
for r in R('carbrands'):
    k = qid(r['b'])
    if r['bL'] not in makers or k in br: continue
    br[k] = [r['bL'], r.get('coL', ''), Y(r.get('inc')), r.get('fdL', '') if r.get('fdL', '') and not r['fdL'].startswith(('Neuvosto', 'Q')) else '', r.get('parL', ''), F(r.get('logo')), int(r['sl']), k]
W['automerkit'] = sorted(br.values(), key=lambda x: -x[6])
mo = {}
for r in cm:
    k = qid(r['m'])
    if k in mo: continue
    mo[k] = [r['mL'], r['mkL'], Y(r.get('inc')), round(float(r['sp']) * 3.6) if r.get('sp') else 0, int(r['sl']), F(r.get('img')), k]
W['automallit'] = sorted(mo.values(), key=lambda x: -x[4])
# --- pelit
vg = {}
for r in R('videogames'):
    k = qid(r['g'])
    if not r.get('gL') or k in vg: continue
    vg[k] = [r['gL'], r.get('devL', ''), Y(r.get('date')), r.get('serL', ''), int(r['sl']), k]
W['videopelit'] = sorted(vg.values(), key=lambda x: -x[4])
W['lautapelit'] = sorted([[r['gL'], Y(r.get('date')), int(r['sl'])] for r in uniq(R('boardgames'), 'g') if r.get('date')], key=lambda x: -x[2])
# --- kuninkaalliset
ro = {}
for r in R('royals'):
    k = qid(r['p'])
    if k in ro or bad(r['pL']): continue
    ro[k] = [r['pL'], Y(r.get('b')), Y(r.get('d')), r.get('czL', ''), int(r['sl']), F(r.get('img')), k]
W['kuninkaalliset'] = sorted(ro.values(), key=lambda x: -x[4])
# --- meret
W['meret'] = sorted([[r['sL'], float(r.get('area') or 0) / 1e6, float(r.get('depth') or 0), int(r['sl']), qid(r['s'])] for r in uniq(R('seas'), 's') if not bad(r['sL'])], key=lambda x: -x[3])
# --- euroviisuesiintyjät: [esiintyjä, maa, vuosi, sijoitus]
ey = {qid(r['con']): Y(r['date']) for r in R('euro_years')}
eu = set()
for r in R('euroentries'):
    y = ey.get(qid(r['con']))
    if not y or not r.get('eL') or bad(r['eL']): continue
    eu.add((r['eL'], r.get('coL', ''), y, int(float(r['pl'])) if r.get('pl') else 0))
W['euroesiintyjat'] = sorted(eu, key=lambda x: (x[2], x[3] or 99))
# --- lisäarvot olemassa oleviin (lisätään rivin loppuun, indeksit eivät muutu)
for j in W['jarvet']: j.append(E['depth'].get(j[5], 0))
for j in W['sjarvet']: j.append(E['depth'].get(j[3], 0))
for f in W['elokuvat']: f += [E['boxoffice'].get(f[5], 0), E['budget'].get(f[5], 0)]
for k in W['kaupungit']: k.append(E['coord'].get(k[5], []))
for a in W['alkuaineet']: a += [E['melt'].get(a[5], 0), E['boil'].get(a[5], 0)]
json.dump(W, open('/tmp/wv/wiki.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for k in ['planeetat', 'avaruuslennot', 'ruoat', 'juomat', 'vaakunat', 'kielet', 'maakielet', 'automerkit', 'automallit', 'videopelit', 'lautapelit', 'kuninkaalliset', 'meret', 'euroesiintyjat']:
    print(k, len(W[k]), W[k][:2])
import os; print(os.path.getsize('/tmp/wv/wiki.json') // 1024, 'KB')
