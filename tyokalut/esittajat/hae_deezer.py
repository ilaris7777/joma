"""Hakee Deezeristä esittäjämoodin lähdetiedot -> tyokalut/esittajat/deezer.json (n. 20 min, 10 hakua/s).
Aja: node tyokalut/esittajat/nimet.cjs nimet.json && python3 tyokalut/esittajat/hae_deezer.py nimet.json
fanit = kuuntelijamäärä, samat = samankaltaiset artistit, mukana = biisillä mukana olevat artistit (YouTube-id -> nimet)."""
import json, os, re, sys, threading, time, unicodedata
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
import requests

S, lukko, seuraava = requests.Session(), threading.Lock(), [0.0]
def hae(u):
    for _ in range(6):
        with lukko:
            t = max(time.time(), seuraava[0]); seuraava[0] = t + .105
        time.sleep(max(0, t - time.time()))
        try:
            r = S.get('https://api.deezer.com/' + u, timeout=20).json()
            if r.get('error', {}).get('code') == 4: time.sleep(2); continue
            return r
        except Exception: time.sleep(1)
    return {}
nz = lambda x: re.sub('[^a-z0-9]', '', ''.join(c for c in unicodedata.normalize('NFKD', x.lower()) if not unicodedata.combining(c)))
N = json.load(open(sys.argv[1])); fanit, samat, mukana = {}, {}, {}
def artisti(a):
    r = [d for d in hae('search/artist?limit=15&q=' + quote(a)).get('data', []) if nz(d['name']) == nz(a)]
    if not r: return
    d = max(r, key=lambda d: d['nb_fan']); fanit[a] = d['nb_fan']
    if a in N['esittajat']:
        rel = hae(f"artist/{d['id']}/related?limit=25").get('data', [])
        samat[a] = [x['name'] for x in rel]
        for x in rel: fanit.setdefault(x['name'], x['nb_fan'])
def biisi(s):
    a = s['a'].split(' ft. ')[0]
    r = [d for d in hae('search?limit=3&q=' + quote(a + ' ' + s['t'])).get('data', []) if nz(d['artist']['name']) in nz(a) or nz(a) in nz(d['artist']['name'])]
    if r: mukana[s['id']] = [c['name'] for c in hae(f"track/{r[0]['id']}").get('contributors', [])]
with ThreadPoolExecutor(10) as p:
    list(p.map(artisti, dict.fromkeys(N['esittajat'] + N['muut'])))
    list(p.map(biisi, N['biisit']))
json.dump({'fanit': fanit, 'samat': samat, 'mukana': {k: v for k, v in mukana.items() if len(v) > 1}},
          open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deezer.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
