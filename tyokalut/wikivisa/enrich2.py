# Lisäarvot olemassa oleviin pankkeihin: syvyys, lipputulot, budjetti, koordinaatit, hinta, nopeus, sulamispiste
import json, sys; sys.path.insert(0, '/tmp/wvs')
from sq import sparql, qid
from concurrent.futures import ThreadPoolExecutor
d = json.load(open('/tmp/wv/wiki.json'))
def q_of(pool, i): return [r[i] for r in d[pool] if isinstance(r[i], str) and r[i].startswith('Q')]
JOBS = {
 'depth': (q_of('jarvet', 5) + q_of('sjarvet', 3), 'P4511'),
 'boxoffice': (q_of('elokuvat', 5), 'P2142'),
 'budget': (q_of('elokuvat', 5), 'P2130'),
 'bcost': (q_of('rakennukset', 7), 'P2130'),
 'aspeed': (q_of('elaimet', 6), 'P2052'),
 'melt': (q_of('alkuaineet', 5), 'P2101'),
 'boil': (q_of('alkuaineet', 5), 'P2102'),
}
def run(name):
    ids, prop = JOBS[name]; out = {}
    for k in range(0, len(ids), 250):
        v = ' '.join('wd:' + x for x in ids[k:k + 250])
        r = sparql(f'SELECT ?i (MAX(?v) AS ?val) WHERE {{ VALUES ?i {{ {v} }} ?i p:{prop}/psn:{prop}/wikibase:quantityAmount ?v }} GROUP BY ?i', f'en_{name}_{k}')
        out.update({qid(x['i']): float(x['val']) for x in r})
    return name, out
def coords():
    ids = q_of('kaupungit', 5); out = {}
    for k in range(0, len(ids), 250):
        v = ' '.join('wd:' + x for x in ids[k:k + 250])
        r = sparql(f'SELECT ?i (SAMPLE(?c) AS ?co) WHERE {{ VALUES ?i {{ {v} }} ?i wdt:P625 ?c }} GROUP BY ?i', f'en_coord_{k}')
        for x in r:
            p = x['co'].replace('Point(', '').replace(')', '').split()
            out[qid(x['i'])] = [round(float(p[1]), 3), round(float(p[0]), 3)]
    return 'coord', out
res = {}
with ThreadPoolExecutor(3) as ex:
    for n, o in ex.map(run, list(JOBS)): res[n] = o; print(n, len(o), flush=True)
n, o = coords(); res[n] = o; print(n, len(o))
json.dump(res, open('/tmp/wv/enrich2.json', 'w'))
