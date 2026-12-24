# Wikidatan haut Wiki-visan pankkeihin (2026-12-24): välimuisti, nimet järjestyksessä fi -> mul -> en ja arvot SI-yksiköissä.
import json, os, re, sys, time, hashlib, urllib.request, urllib.parse
RAW = os.environ.get('WD_RAW', '/tmp/wikidata/raw'); os.makedirs(RAW, exist_ok=True)
UA = 'quiz-data-builder/2.0'
def sparql(q, timeout=75):
    fn = f'{RAW}/{hashlib.md5(q.encode()).hexdigest()[:16]}.json'
    if os.path.exists(fn): return json.load(open(fn))
    data = urllib.parse.urlencode({'query': q, 'format': 'json'}).encode(); e = None
    for k in range(4):
        try:
            req = urllib.request.Request('https://query.wikidata.org/sparql', data=data, headers={'User-Agent': UA, 'Accept': 'application/sparql-results+json'})
            r = json.load(urllib.request.urlopen(req, timeout=timeout))
            rows = [{a: v['value'].replace('http://www.wikidata.org/entity/', '') for a, v in b.items()} for b in r['results']['bindings']]
            json.dump(rows, open(fn, 'w'), ensure_ascii=False); time.sleep(.6); return rows
        except Exception as x:
            e = x; print('uusi yritys', str(x)[:80], q[:90].replace('\n', ' '), file=sys.stderr); time.sleep(8 * (k + 1))
    raise RuntimeError(f'haku ei onnistu: {e}: {q[:300]}')
def erat(ids, n=300):
    ids = sorted(set(ids))
    for k in range(0, len(ids), n): yield ' '.join('wd:' + x for x in ids[k:k + n])
def tunnukset(luokat, sl, lisa='', fiwiki=True, puu=True):
    """Luokan (ja alaluokkien) kohteet, joilla on vähintään sl kieliversiota ja artikkeli suomenkielisessä Wikipediassa."""
    out = {}
    for c in luokat:
        art = '?a schema:about ?x; schema:isPartOf <https://fi.wikipedia.org/>.' if fiwiki else ''
        for r in sparql(f'SELECT DISTINCT ?x ?sl WHERE {{ ?x wdt:P31{"/wdt:P279*" if puu else ""} wd:{c}; wikibase:sitelinks ?sl. FILTER(?sl>={sl}) {lisa} {art} }}'): out[r['x']] = int(r['sl'])
    return out
def nimet(ids):
    """q -> (nimi, kuvaus, fi-wikin otsikko, kieliversiot). Nimi: fi-wikin otsikko ilman tarkennetta, muuten Wikidatan fi -> mul -> en.
    Pelkkä fi-nimi ei riitä: kansainväliset nimet (The Beatles, Titanic) ovat nykyään usein vain mul-nimenä."""
    out = {}
    for v in erat(ids):
        for r in sparql(f'''SELECT ?x ?sl ?t ?xLabel ?ds WHERE {{ VALUES ?x {{ {v} }} ?x wikibase:sitelinks ?sl. OPTIONAL{{?a schema:about ?x; schema:isPartOf <https://fi.wikipedia.org/>; schema:name ?t}}
 SERVICE wikibase:label {{ bd:serviceParam wikibase:language "fi,mul,en". }} SERVICE wikibase:label {{ bd:serviceParam wikibase:language "fi". ?x schema:description ?ds. }} }}'''):
            n = r.get('xLabel', ''); n = '' if re.match(r'^Q\d+$', n) else n
            out[r['x']] = (re.sub(r' \([^)]*\)$', '', r.get('t', '')) or n, r.get('ds', ''), r.get('t', ''), int(r['sl']))
    return out
def arvot(ids, p, quals=()):
    """q -> [(arvo, {määre: arvo})] parhaan sijan (preferred, muuten normal) väitteistä."""
    out = {}
    qs = ' '.join(f'OPTIONAL{{?s pq:{x} ?q{x}}}' for x in quals)
    for v in erat(ids):
        for r in sparql(f'SELECT ?x ?v {" ".join("?q" + x for x in quals)} WHERE {{ VALUES ?x {{ {v} }} ?x p:{p} ?s. ?s ps:{p} ?v; a wikibase:BestRank. {qs} }}'):
            if '/.well-known/' in r['v']: continue
            t = (r['v'], {x: r.get('q' + x) for x in quals if r.get('q' + x)}); L = out.setdefault(r['x'], [])
            if t not in L: L.append(t)
    return out
def maarat(ids, p, quals=()):
    """q -> [(luku SI-yksikössä, määreet)]"""
    out = {}
    qs = ' '.join(f'OPTIONAL{{?s pq:{x} ?q{x}}}' for x in quals)
    for v in erat(ids):
        for r in sparql(f'SELECT ?x ?v {" ".join("?q" + x for x in quals)} WHERE {{ VALUES ?x {{ {v} }} ?x p:{p} ?s. ?s a wikibase:BestRank; psn:{p}/wikibase:quantityAmount ?v. {qs} }}'):
            out.setdefault(r['x'], []).append((float(r['v']), {x: r.get('q' + x) for x in quals if r.get('q' + x)}))
    return out
def luvut(ids, p, quals=()): # yksiköttömillä luvuilla (väkiluku) ei ole psn-arvoa
    return {q: [(float(v), k) for v, k in L] for q, L in arvot(ids, p, quals).items()}
def kuvat(ids, p='P18'):
    return {q: v[0][0].rsplit('/', 1)[-1] for q, v in arvot(ids, p).items()}
