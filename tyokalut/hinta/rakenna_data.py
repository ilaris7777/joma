# Hinta oikein: kerätyt tuotteet -> data/hinta/*.js (ks. README). Käyttö: python3 tyokalut/hinta/rakenna_data.py <keruukansio>
# Keruukansiossa: out/{ikea,skaupat,verkkokauppa,steam,tori}.json (keraa.py) ja tyokalut/hinta/alko.tsv (Alkon tuotehaku selaimesta).
import json, re, os, sys, random, datetime, html as H
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/keruu'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'data', 'hinta'); os.makedirs(OUT, exist_ok=True)
MAXB = 185_000
random.seed(2026)
clean = lambda s: re.sub(r'\s+', ' ', H.unescape(str(s or ''))).strip()
PRICE_RE = re.compile(r'\d[\d .,]*\s*(?:€|e\b|eur|euro)|hinta|hintaa|hintaan|tinki|tingit|ovh|nypyt|kaupan päälle|\bmp\b', re.I)
def cut(s, n=125):
    s = clean(s)
    return s if len(s) <= n else s[:n].rsplit(' ', 1)[0] + '…'
def specs_ok(sp):
    out = []
    for l, v in sp:
        v = cut(v)
        if not v or (l != 'Pantti' and PRICE_RE.search(v)): continue
        out.append([clean(l), v])
    return out[:7]
def load(n):
    p = os.path.join(SRC, 'out', n + '.json')
    return json.load(open(p)) if os.path.exists(p) else []
def scrub_desc(d, title):
    d = clean(d)
    if not d or d.lower() == title.lower(): return ''
    parts = re.split(r'(?<=[.!?])\s+|\s*\n\s*', d)
    keep = [p for p in parts if p and not PRICE_RE.search(p) and not re.search(r'\b(?:puh|tel|soita|whatsapp|wa|sähköposti|@)\b', p, re.I)]
    return cut(' '.join(keep), 170)
cats = {}
# Alko
al = []
for line in open(os.path.join(ROOT, 'tyokalut', 'hinta', 'alko.tsv'), encoding='utf-8'):
    f = line.rstrip('\n').split('|')
    if len(f) < 11: continue
    i, n, p, g, maa, koko, abv, tuot, tyyli, maku, ryp = f
    sp = [['Tyyppi', g], ['Maa', maa], ['Valmistaja', tuot]]
    if abv: sp.append(['Alkoholia', abv.replace('.', ',') + ' %'])
    if tyyli and tyyli not in ('XO', 'VS', 'VSOP'): sp.append(['Tyyli', tyyli])
    elif tyyli: sp.append(['Laatuluokka', tyyli])
    if ryp: sp.append(['Rypäleet', ryp])
    if maku: sp.append(['Maku', maku])
    if koko: sp.append(['Pakkauskoko', koko])
    al.append([n, float(p), f'https://images.alko.fi/images/t_pdp/cdn/{i}/x.jpg', specs_ok(sp)])
cats['alko'] = al
def simple(name, rows, minp=0.2):
    seen, out = set(), []
    for x in rows:
        n = clean(x['n']); k = n.lower()
        if not n or k in seen or not x.get('i') or not x.get('p') or x['p'] < minp: continue
        seen.add(k); p = float(x['p'])
        out.append([n, int(p) if p == int(p) and p >= 20 else round(p, 2), x['i'], specs_ok(x.get('s') or [])])
    return out
cats['ikea'] = simple('ikea', load('ikea'))
cats['ruoka'] = simple('ruoka', load('skaupat'))[:2200]
cats['elektro'] = simple('elektro', load('verkkokauppa'), 5)
random.shuffle(cats['elektro']); cats['elektro'] = cats['elektro'][:1500]
cats['steam'] = simple('steam', load('steam'), 1)
tori = []
for x in load('tori'):
    sp = []
    if x.get('cat'): sp.append(['Osasto', x['cat']])
    if x.get('loc'):  # vain kunta ja maakunta, ei kaupunginosaa
        lp = [v.strip() for v in x['loc'].split(',')]
        sp.append(['Sijainti', ', '.join(dict.fromkeys([lp[0], lp[-1]]))])
    for l, v in x.get('extras') or []: sp.append([l, v])
    sp.append(['Myyjä', x.get('yr') or 'yksityinen'])
    if x.get('ts'): sp.append(['Ilmoitettu', datetime.datetime.fromtimestamp(x['ts'] / 1000).strftime('%-d.%-m.%Y')])
    d = scrub_desc(x.get('desc'), x.get('n', ''))
    if d:  # yhteystiedot pois striimistä: puhelinnumerot, sähköpostit, osoitteet
        d = re.sub(r'\S+@\S+', '', d)
        d = re.sub(r'(\+?358|\b0)[\d \-]{6,14}\d', '', d)
        d = re.sub(r'\b(puh|p|tel|soita|tekstaa|whatsapp|wa)\b\.?:?\s*', '', d, flags=re.I) if re.search(r'\d{3}', d) is None else d
        d = re.sub(r'\s{2,}', ' ', d).strip(' ,.-')
    if d: sp.append(['', '”' + d + '”'])
    p = float(x['p'])
    if p > 200000: continue
    tori.append([clean(x['n']), int(p) if p == int(p) else round(p, 2), x['i'], specs_ok(sp)])
cats['tori'] = tori
# kuvaosoitteiden yhteinen alku talteen (pienempi tiedosto)
def prefix(urls):
    if not urls: return ''
    p = os.path.commonprefix(urls[:400])
    return p[:p.rfind('/') + 1] if '/' in p else ''
for f in os.listdir(OUT):
    if f.endswith('.js'): os.remove(os.path.join(OUT, f))
files, pre, counts = [], {}, {}
for c, items in cats.items():
    if not items: continue
    random.shuffle(items)
    px = prefix([i[2] for i in items]); pre[c] = px
    for i in items:
        if px and i[2].startswith(px): i[2] = '~' + i[2][len(px):]
    counts[c] = len(items); chunk, k = [], 1
    def flush():
        global k
    parts, cur, size = [], [], 0
    for i in items:
        s = len(json.dumps(i, ensure_ascii=False)) + 1
        if cur and size + s > MAXB: parts.append(cur); cur, size = [], 0
        cur.append(i); size += s
    if cur: parts.append(cur)
    for n, part in enumerate(parts, 1):
        fn = f'{c}-{n}.js'; files.append(fn)
        with open(os.path.join(OUT, fn), 'w', encoding='utf-8') as fh:
            fh.write(f'/* Hinta oikein: {c} osa {n}/{len(parts)} (tyokalut/hinta/rakenna_data.py). [nimi, hinta €, kuva, [[otsikko, arvo], ...]] */\n')
            fh.write(f'((globalThis.HINTA ??= {{}})["{c}"] ??= []).push(...' + json.dumps(part, ensure_ascii=False, separators=(',', ':')) + ');\n')
pvm = datetime.date.today()
with open(os.path.join(OUT, 'hinnat.js'), 'w', encoding='utf-8') as fh:
    fh.write('/* Hinta oikein: kuvaosoitteiden alku (~ kuvan alussa) ja keruupäivä. Tuotteet: data/hinta/<kategoria>-<n>.js */\n')
    fh.write('globalThis.HINTA_IMG = ' + json.dumps(pre, ensure_ascii=False) + ';\n')
    fh.write(f'globalThis.HINTA_PVM = "{pvm.day}.{pvm.month}.{pvm.year}";\n')
# hinta.html: data-skriptit merkkien väliin
hp = os.path.join(ROOT, 'hinta.html'); h = open(hp, encoding='utf-8').read()
block = '<!--DATA-->\n<script src="data/hinta/hinnat.js"></script>\n' + ''.join(f'<script src="data/hinta/{f}"></script>\n' for f in files) + '<!--/DATA-->'
h = re.sub(r'<!--DATA-->.*?<!--/DATA-->', block, h, flags=re.S) if '<!--DATA-->' in h else h.replace('<script src="data/hinta/hinnat.js"></script>', block)
open(hp, 'w', encoding='utf-8').write(h)
print(counts, len(files), 'files', sum(os.path.getsize(os.path.join(OUT, f)) for f in files) // 1024, 'KB')
