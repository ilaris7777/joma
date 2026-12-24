# Vaihe 1: kaikki fi-wikissä olevat kohteet, joilla on vähintään 40 kieliversiota, ja niiden luokat. Vaihe 2: ominaisuudet pankeittain (kokoa.py).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wd import *
VALIT = [(200,9999),(150,200),(120,150),(100,120),(90,100),(80,90),(74,80),(68,74),(64,68),(60,64),(58,60),(56,58),(54,56),(52,54),(50,52),(49,50),(48,49),(47,48),(46,47),(45,46),(44,45),(43,44),(42,43),(41,42),(40,41)]
# juuriluokat; tarkat (ilman alaluokkia) erikseen kokoa.py:ssä
JUURET = {'kaupunki':'Q515','vuori':'Q8502','joki':'Q4022','jarvi':'Q23397','saari':'Q23442','elokuva':'Q11424','yhtye':'Q215380','albumi':'Q482994','seura':'Q476028','jaaseura':'Q4498974','korisseura':'Q13393265',
 'sota':'Q198','taistelu':'Q178561','vallankumous':'Q10931','katastrofi':'Q3839081','yritys':'Q4830453','kirja':'Q7725634','kirjasarja':'Q277759','maalaus':'Q3305213','rakennelma':'Q811979','peli':'Q7889','auto':'Q3231690','lento':'Q2133344','luotain':'Q26529','kunta':'Q856076','pelisarja':'Q7058673','elokuvasarja':'Q24856','piirretty':'Q202866','teosto':'Q47461344','nahtavyys':'Q570116','maailmanperinto':'Q9259'}
def pohja():
    X = {}
    for a, b in VALIT:
        q = f'''SELECT ?x ?sl ?c WHERE {{ ?x wikibase:sitelinks ?sl. hint:Prior hint:rangeSafe true. FILTER(?sl>={a} && ?sl<{b})
 ?x wdt:P31 ?c. ?a schema:about ?x; schema:isPartOf <https://fi.wikipedia.org/>. }}'''
        for r in sparql(q):
            e = X.setdefault(r['x'], [int(r['sl']), []]); e[1].append(r['c'])
    return X
def luokat(X):
    """luokka -> juuriluokat: alaluokat haetaan juuri kerrallaan (nopeampi kuin luokka kerrallaan)"""
    out = {}
    for r in JUURET.values():
        t = time.time()
        for x in sparql(f'SELECT DISTINCT ?c WHERE {{ ?c wdt:P279* wd:{r} }}'): out.setdefault(x['c'], set()).add(r)
        print(r, round(time.time() - t, 1), len(out), flush=True)
    return out
if __name__ == '__main__':
    X = pohja(); print(len(X)); C = luokat(X); inv = {v: k for k, v in JUURET.items()}
    P = {}
    for q, (sl, cs) in X.items():
        for c in cs:
            for r in C.get(c, ()): P.setdefault(inv[r], {})[q] = sl
        if 'Q5' in cs: P.setdefault('ihminen', {})[q] = sl
        if 'Q16521' in cs: P.setdefault('taksoni', {})[q] = sl
        if 'Q11344' in cs: P.setdefault('alkuaine', {})[q] = sl
    json.dump(P, open(RAW + '/../pohja.json', 'w')); print({k: len(v) for k, v in P.items()})
