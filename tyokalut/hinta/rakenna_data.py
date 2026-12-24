# Hinta oikein: kerätyt tuotteet -> data/hinta/*.js (ks. README). Käyttö: python3 tyokalut/hinta/rakenna_data.py <keruukansio>
# Pelkkä siivous ilman uutta keruuta: python3 tyokalut/hinta/rakenna_data.py --siivoa (lukee nykyiset data/hinta/*.js ja alko.tsv:n, päivä ei muutu).
# Keruukansiossa: out/{ikea,skaupat,verkkokauppa,steam,tori}.json (keraa.py) ja tyokalut/hinta/alko.tsv (Alkon tuotehaku selaimesta).
import json, re, os, sys, glob, random, datetime, html as H
SIIVOA = '--siivoa' in sys.argv
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/keruu'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'data', 'hinta'); os.makedirs(OUT, exist_ok=True)
MAXB = 185_000
random.seed(2026)
clean = lambda s: re.sub(r'\s+', ' ', H.unescape(str(s or ''))).strip()
PRICE_RE = re.compile(r'\d[\d .,]*\s*(?:€|e\b|eu\b|eur|euro)|https?://|\b[\w-]+\.com\b|hinta|hintaa|hintaan|tinki|tingit|ovh|nypyt|kaupan päälle|\bmp\b', re.I)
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
    keep = [p for p in parts if p and not PRICE_RE.search(p) and not re.search(r'\b(?:puh|tel|soita|whatsapp|wa|sähköposti|@|linkkipaini\w*)\b', p, re.I)]
    return cut(' '.join(keep), 170)
def nykyinen(c):  # jo rakennettu kategoria kokonaisin kuvaosoittein
    pre = json.loads(re.search(r'HINTA_IMG = (\{.*?\});', open(os.path.join(OUT, 'hinnat.js'), encoding='utf-8').read()).group(1)); out = []
    for k in range(1, 1 + len(glob.glob(os.path.join(OUT, c + '-*.js')))):
        t = open(os.path.join(OUT, f'{c}-{k}.js'), encoding='utf-8').read(); out += json.loads(t[t.index('.push(...') + 9:t.rindex(');')])
    for x in out: x[2] = pre.get(c, '') + x[2][1:] if x[2].startswith('~') else x[2]
    return out
if SIIVOA:
    pvm = datetime.date(*map(int, reversed(re.search(r'HINTA_PVM = "([\d.]+)"', open(os.path.join(OUT, 'hinnat.js'), encoding='utf-8').read()).group(1).split('.'))))
else: pvm = datetime.date.today()
# IKEAn haku katkaisee tuotetyypin 32 merkkiin: lyhenteet auki
IKEA_AUKI = [(r'1:n istutt$', '1:n istuttava'), (r'4:n ist ', '4:n istuttavan '), (r'5-ist\. sohva', '5:n istuttava'), (r'säilytystil\+turval\+säl$', 'säilytystila, turvalaita ja sälepohja'),
    (r'säilytystil$', 'säilytystila'), (r'ja säilytys$', 'ja säilytystila'), (r'Induktiokeitts/integ ', 'Induktiokeittotaso/integroitu '), (r'Kannett paristokäytt ', 'Kannettava paristokäyttöinen '), (r'sijoitett ', 'sijoitettava '),
    (r'2 etusrj/', '2 etusarjaa/'), (r'jätelaj$', 'jätteidenlajittelulle'), (r'ulos ved\. ', 'ulosvedettävät '), (r'pakastime$', 'pakastimelle'), (r'akust\. sermi/valkt$', 'akustiikkasermi/valkotaulu'), (r', ulk$', ', ulkokäyttöön'),
    (r'lämpömitt/herätysklo', 'lämpömittari/herätyskello'), (r'nojatuol$', 'nojatuoliin'), (r'opettel\.$', 'opetteluun'), (r'2 laatik$', '2 laatikkoa'), (r'Matalaselk ', 'Matalaselkäinen '), (r', 7 os$', ', 7 osaa'),
    (r', 1 lt$', ', 1 laatikko'), (r'4-paikk ', '4-paikkainen '), (r'2-ov ', '2-ovinen '), (r'ulosvedet ', 'ulosvedettävä ')]
STEAM_OHJELMA = r'mallinnus|Apuohjelma|kuvitus|Videotuotanto|Äänituotanto|Valokuv|Verkkojulkaisu|Kirjanpito'
def siisti(c, x):  # valmiin tuotteen siivous joka rakennuksessa; None = tuote pois
    n, p, img, sp = x; kaikki = n + ' ' + ' '.join(v for _, v in sp)
    if c == 'tori':
        # vuokraukset (vuorokausihinta), varatut ja myydyt, huutokaupan lähtöhinnat sekä metri- ja kappalehinnat eivät ole tuotteen hintoja
        if re.search(r'vuokra(?!k[äa])|varattu\W*$|\(varattu|[”"]varattu|\bmyyty\b|catawiki|\d\s*(?:eur|€|e)\s*/\s*\w', kaikki, re.I): return None
        n = clean(re.sub(r'\s*[,(]?\s*\bovh[^)]*\)?', ' ', n, flags=re.I))  # ohjehinta pois nimestä
        s2 = []
        for l, v in sp:
            if l == 'Myyjä': continue  # lähes kaikilla "yksityinen", myös kaupoilla
            if not l and (PRICE_RE.search(v) or 'linkkipaini' in v): v = scrub_desc(v.strip('”'), n); v = v and '”' + v + '”'
            if v: s2.append([l, v])
        sp = s2
    elif c == 'ikea':
        def auki(t):
            for a, b in IKEA_AUKI: t = re.sub(a, b, t)
            return t
        m = re.search(r', \d+ kpl$', n); kpl = m.group(0) if m and any(l == 'Pakkaus' for l, _ in sp) else ''
        n = auki(n[:len(n) - len(kpl)]) + kpl; perus = n[:len(n) - len(kpl)]
        sp = [[l, re.sub(r'\(1 arviota\)', '(1 arvio)', v)] for l, v in sp if not (l == 'Tyyppi' and perus.lower().endswith(auki(v).lower()))]  # tyyppi on jo nimessä
    elif c == 'steam':
        if re.search(STEAM_OHJELMA, dict(sp).get('Lajityyppi', '')) or re.search(r'\bEA Play\b|Ling Player|VEGAS Pro|Wallpaper Engine|Aseprite|Substance 3D|Basecoat', n): return None  # ohjelmat ja tilaukset eivät ole pelejä
        def julk(l, v):
            m = re.match(r'(\d+)\.(\d+)\.(\d{4})$', v); return 'Julkaistaan' if l == 'Julkaistu' and m and datetime.date(int(m[3]), int(m[2]), int(m[1])) > pvm else l
        sp = [[julk(l, v), v] for l, v in sp]
    sp = [[l, re.sub(r'(\d) tunti\(a\)', lambda m: m[1] + (' tunti' if v.startswith('1 tunti') else ' tuntia'), v)] for l, v in sp]
    return [n, p, img, sp]
cats = {}
# Alko
al = []
for line in open(os.path.join(ROOT, 'tyokalut', 'hinta', 'alko.tsv'), encoding='utf-8'):
    f = line.rstrip('\n').split('|')
    if len(f) < 11: continue
    i, n, p, g, maa, koko, abv, tuot, tyyli, maku, ryp = f
    g = {'ready to drink': 'juomasekoitukset'}.get(g, g)
    # pullokoko aina nimeen (Ilari: määrän pitää näkyä heti): pienoispullo näyttää kuvassa täysikokoiselta
    if koko and not re.search(r'\d\s*(?:l|litraa|cl)\b', n): n += (', yhteensä ' if re.search(r'\d-pack', n) else ', ') + koko
    sp = [['Tyyppi', g], ['Maa', maa], ['Valmistaja', tuot]]
    if abv: sp.append(['Alkoholia', abv.replace('.', ',') + ' %'])
    if tyyli and tyyli not in ('XO', 'VS', 'VSOP'): sp.append(['Tyyli', tyyli])
    elif tyyli: sp.append(['Laatuluokka', tyyli])
    if ryp: sp.append(['Rypäleet', ryp])
    if maku: sp.append(['Maku' if koko else 'Kuvaus', maku])  # kassit ja kortit: ei makua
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
if SIIVOA:
    for c in ('ikea', 'ruoka', 'elektro', 'steam', 'tori'): cats[c] = nykyinen(c)
else:
    cats['ikea'] = simple('ikea', load('ikea'))
    cats['ruoka'] = simple('ruoka', load('skaupat'))[:2200]
    cats['elektro'] = simple('elektro', load('verkkokauppa'), 5)
    random.shuffle(cats['elektro']); cats['elektro'] = cats['elektro'][:1500]
    cats['steam'] = simple('steam', load('steam'), 1)
tori = []
for x in [] if SIIVOA else load('tori'):
    sp = []
    if x.get('cat'): sp.append(['Osasto', x['cat']])
    if x.get('loc'):  # vain kunta ja maakunta, ei kaupunginosaa
        lp = [v.strip() for v in x['loc'].split(',')]
        sp.append(['Sijainti', ', '.join(dict.fromkeys([lp[0], lp[-1]]))])
    for l, v in x.get('extras') or []: sp.append([l, v])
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
if not SIIVOA: cats['tori'] = tori
for c in cats:  # siivous; sama kuva ja sama hinta = sama tuote (värit, koot, mallikoodit)
    nahty, out = set(), []
    for x in cats[c]:
        x = siisti(c, x); k = x and (x[2], x[1])
        if x and k not in nahty: nahty.add(k); out.append(x)
    cats[c] = out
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
    if not SIIVOA: random.shuffle(items)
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
