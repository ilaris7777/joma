# Hinta oikein: tuotteiden keruu. Käyttö: python3 keraa.py <lähde>
import json, re, sys, time, uuid, html, urllib.request, urllib.parse, random
def get(url, tries=3):
    for t in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'Accept':'application/json','User-Agent':'joma-hintavisa/1.0'}), timeout=30) as r:
                return r.read().decode('utf-8', 'replace')
        except Exception as e:
            err = e; time.sleep(2 + t * 3)
    print('FAIL', url[:120], err, file=sys.stderr); return None
def save(name, items):
    json.dump(items, open(f'out/{name}.json', 'w'), ensure_ascii=False); print(name, len(items))
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(str(s or ''))).strip()

def verkkokauppa():
    terms = ['televisio','kahvinkeitin','kuulokkeet','pelikonsoli','älypuhelin','kannettava tietokone','näytönohjain','robotti-imuri','sähköpotkulauta','drooni','hierontatuoli','ilmafriteeraus','pakastin','jääkaappi','pyykinpesukone','astianpianpesukone','mikroaaltouuni','monitoimikone','vohvelirauta','popcornkone','hiustenkuivaaja','parranajokone','sähköhammasharja','älykello','tabletti','e-kirjan lukulaite','kamera','objektiivi','projektori','soundbar','kaiutin','vinyylisoitin','sähkökitara','digitaalipiano','pelituoli','näppäimistö','hiiri','näyttö','reititin','ulkoinen kovalevy','muistikortti','powerbank','taskulamppu','porakone','ruohonleikkuri','painepesuri','grilli','sähköpyörä','kuntopyörä','juoksumatto','lego','lautapeli','palapeli','nukke','kaukosäädinauto','kahvimylly','espressokone','mehupuristin','tehosekoitin','leivänpaahdin','vedenkeitin','ilmanpuhdistaja','ilmalämpöpumppu','lämpöpuhallin','tuuletin','imuri','silitysrauta','ompelukone','vaaka','herätyskello','radio','pelihiiri','VR-lasit','ratti','pelit','karaokemikrofoni','discovalot','lumilinko','auton lisävaruste','koiran','kissan','sateenvarjo','reppu','matkalaukku','termospullo','kello','aurinkopaneeli','generaattori','hitsauskone','kompressori','sähkösaha','oksasakset','kasvihuone','akvaario','grilliparila','pizzauuni','jäätelökone','limsakone','olutkone','viinikaappi','hiilihapotin']
    seen, out = set(), []
    for q in terms:
        u = 'https://search.service.verkkokauppa.com/fi/api/v1/product-search?' + urllib.parse.urlencode({'page[number]':1,'page[size]':24,'sort':'-score','filter[q]':q,'sessionId':str(uuid.uuid4()),'private':'true','include':'brand,category'})
        t = get(u); time.sleep(0.6)
        if not t: continue
        d = json.loads(t); inc = {(x['type'], x['id']): x for x in d.get('included', [])}
        for x in d.get('data', []):
            a = x['attributes']; pid = x['id']
            if pid in seen or not a.get('active', True): continue
            art = (a.get('articles') or [{}])[0]; pr = (art.get('price') or {}).get('current')
            imgs = a.get('images') or []
            if not pr or not imgs: continue
            if 'A' in str(art.get('externalId','')) : continue
            seen.add(pid)
            br = ((x.get('relationships') or {}).get('brand') or {}).get('data') or {}
            brand = clean(inc.get(('brands', br.get('id')), {}).get('attributes', {}).get('name', ''))
            ca = ((x.get('relationships') or {}).get('category') or {}).get('data') or {}
            cat = clean(inc.get((ca.get('type','categories'), ca.get('id')), {}).get('attributes', {}).get('name', ''))
            specs = []
            if cat: specs.append(['Kategoria', cat])
            if brand: specs.append(['Merkki', brand])
            for b in (a.get('bulletPoints') or [])[:5]: specs.append(['', clean(b)])
            if a.get('descriptionShort'): specs.append(['', clean(a['descriptionShort'])])
            img = imgs[0].get('orig') or imgs[0].get('300') or ''
            out.append({'n': clean(art.get('name') or a.get('name')), 'p': pr, 'i': img, 's': specs, 'q': q, 'u': 'https://www.verkkokauppa.com' + (a.get('href') or '')})
        print(q, len(out), file=sys.stderr)
    save('verkkokauppa', out)

def ikea():
    terms = ['sohva','nojatuoli','sänky','patja','kirjahylly','vaatekaappi','lipasto','työpöytä','työtuoli','ruokapöytä','tuoli','baarijakkara','sohvapöytä','tv-taso','lamppu','kattovalaisin','matto','verho','tyyny','peitto','pussilakanasetti','pyyhe','kehys','peili','kasvi','ruukku','kynttilä','kattila','paistinpannu','veitsi','lasi','muki','lautanen','säilytyslaatikko','vaatekoukku','kenkäteline','lastensänky','pehmolelu','leikkikeittiö','kylpyhuonekaappi','hana','keittiökaappi','liesituuletin','jääkaappi','astianpesukone','puutarhatuoli','aurinkovarjo','riippumatto','kaappi','vitriini','naulakko','jakkara','arkku','koira','kello','kaiutin','laturi','kassi','lokero','tarjotin','leikkuulauta','hylly','huonejakaja','sermi','lepotuoli','keinutuoli','sohvasänky','kerrossänky','parvisänky']
    seen, out = set(), []
    for q in terms:
        t = get('https://sik.search.blue.cdtapps.com/fi/fi/search-result-page?' + urllib.parse.urlencode({'q':q,'size':24,'types':'PRODUCT'})); time.sleep(0.6)
        if not t: continue
        try: items = json.loads(t)['searchResultPage']['products']['main']['items']
        except Exception: continue
        for it in items:
            p = it.get('product') or {}; pid = p.get('id')
            pr = (p.get('salesPrice') or {}).get('numeral')
            if not pid or pid in seen or not pr or not p.get('mainImageUrl'): continue
            seen.add(pid)
            specs = [['Tyyppi', clean(p.get('typeName'))]]
            if p.get('validDesignText'): specs.append(['Väri / malli', clean(p['validDesignText'])])
            if p.get('itemMeasureReferenceText'): specs.append(['Mitat', clean(p['itemMeasureReferenceText'])])
            nv = (p.get('gprDescription') or {}).get('numberOfVariants')
            if nv and nv > 1: specs.append(['Vaihtoehtoja', f'{nv} eri versiota'])
            if p.get('ratingCount'): specs.append(['Arviot', f"{str(p.get('ratingValue')).replace('.',',')} / 5 ({p['ratingCount']} arviota)"])
            if p.get('tagText'): specs.append(['Merkintä', clean(p['tagText'])])
            pu = clean((p.get('salesPrice') or {}).get('priceUnit') or '')  # esim. "6 kpl": hinta koskee koko pakkausta
            nm = clean(p.get('name')) + ' ' + clean(p.get('typeName'))
            m = re.match(r'^(\d+)\s*kpl$', pu)
            if m and int(m.group(1)) > 1:
                nm += ', ' + pu; specs.insert(1, ['Pakkaus', pu + ' samassa pakkauksessa'])
            out.append({'n': nm, 'p': pr, 'i': p['mainImageUrl'].replace('_s5.jpg', '_s4.jpg'), 's': specs, 'q': q, 'u': p.get('pipUrl')})
        print(q, len(out), file=sys.stderr)
    save('ikea', out)

def tori():
    terms = ['sohva','polkupyörä','lastenrattaat','kitara','vinyylilevy','lego','playstation','xbox','nintendo','puhelin','televisio','kello','koru','sormus','takki','kengät','laukku','moottorisaha','ruohonleikkuri','vene','perämoottori','mönkijä','moottoripyörä','mopo','kelkka','sukset','lumilauta','golfmailat','kuntolaite','akvaario','terraario','häkki','antiikki','taulu','veistos','lamppu','matto','nojatuoli','kirjahylly','astiasto','iittala','arabia','marimekko','muumimuki','kahvikuppi','postimerkki','kolikko','seteli','sarjakuva','kirja','dvd','lelu','pehmolelu','nukke','pienoismalli','juna','keräily','vintage','retro','outo','erikoinen','hauska','kummallinen','harvinainen','pukki','joulu','saunakiuas','palju','kylpytynnyri','kasvihuone','grilli','mökki','teltta','haalari','pipo','hattu','peruukki','asu','naamio','kaappikello','jukeboksi','flipperi','pelikone','juke box','arcade','trampoliini','keinu','kanootti','kajakki','sup-lauta','kahvinkeitin','espressokone','tietokone','näytönohjain','kamera','objektiivi','drooni','sähköpotkulauta','hiihtomonot','luistimet','jääkiekkomaila','golf']
    seen, out = set(), []
    for q in terms:
        for page in (1, 2):
            t = get('https://www.tori.fi/recommerce/forsale/search/api/search/SEARCH_ID_BAP_COMMON?' + urllib.parse.urlencode({'q': q, 'page': page, 'trade_type': 1})); time.sleep(0.6)
            if not t: continue
            for x in json.loads(t).get('docs', []):
                pr = (x.get('price') or {}).get('amount'); iid = x.get('id')
                if not pr or pr < 2 or iid in seen or not x.get('image') or x.get('trade_type') != 'Myydään': continue
                seen.add(iid)
                out.append({'id': iid, 'n': clean(x.get('heading')), 'p': pr, 'i': x['image']['url'].replace('/default/', '/1280w/'), 'loc': clean(x.get('location')), 'yr': 'yritys' if 'company' in (x.get('flags') or []) else 'yksityinen', 'q': q, 'u': x.get('canonical_url'), 'ts': x.get('timestamp')})
        print(q, len(out), file=sys.stderr)
    save('tori_lista', out)

def tori_tiedot():
    items = json.load(open('out/tori_lista.json')); out = []
    for k, x in enumerate(items):
        t = get(x['u']); time.sleep(0.35)
        if not t: continue
        try: it = json.loads(t)['itemData']
        except Exception: continue
        if it.get('disposed') or it.get('price') != x['p']: continue
        c = it.get('category') or {}; chain = []
        while c: chain.append(c.get('value')); c = c.get('parent')
        x['cat'] = ' › '.join(reversed(chain[:2])) if chain else ''
        x['extras'] = [[e.get('label'), str(e.get('value'))] for e in it.get('extras') or [] if e.get('label') and e.get('value')][:4]
        x['desc'] = clean(it.get('description'))[:600]
        x['loc'] = clean((it.get('location') or {}).get('postalName')) or x['loc']
        x['imgs'] = [i.get('uri') for i in (it.get('images') or [])][:3]
        out.append(x)
        if k % 100 == 0: print(k, len(out), file=sys.stderr)
    save('tori', out)

def skaupat():
    cats = ['alkoholi-ja-virvoitusjuomat','hedelmat-ja-vihannekset','hillot-ja-sailykkeet','hyvinvointi','juustot-tofut-ja-kasvipohjaiset','kahvit-teet-ja-mehut','kala-ja-merenelavat','karkit-suklaat-ja-keksit','keittio-ja-kattaus','kodinhoito-ja-taloustarvikkeet','kosmetiikka-ja-hygienia','kuivatuotteet-ja-leivonta','kukat-ja-koti','lapset','leivat-ja-leivonnaiset','lemmikit','liha-ja-kasviproteiinit','maito-munat-ja-rasvat','oljyt-maustaminen-ja-kastikkeet','pakasteet','pastat-riisit-ja-nuudelit','snacksit','texmex-ja-maailman-makuja','valmisruoka','vapaa-aika','joulu']
    seen, out = set(), []
    for c in cats:
        for page in (1,):
            h = get(f'https://www.s-kaupat.fi/tuotteet/{c}' + (f'?page={page}' if page > 1 else '')); time.sleep(0.8)
            if not h: continue
            for m in re.finditer(r'"Product:\{\\"id\\":\\"(\d+)\\",\\"storeId\\":\\"\d+\\"\}":(\{.*?"__typename":"Product".*?)(?="Product:\{|"ROOT_QUERY")', h):
                ean = m.group(1)
                if ean in seen: continue
                b = m.group(2)
                def f(k):
                    mm = re.search(r'"' + k + r'":("(?:[^"\\]|\\.)*"|[0-9.]+|null|true|false)', b)
                    return json.loads(mm.group(1)) if mm else None
                name, pr = f('name'), f('price')
                if not name or not pr or f('approxPrice') or f('isAgeLimitedByAlcohol'): continue
                seen.add(ean)
                hp = re.findall(r'"HierarchyPathItem","id":"[^"]*","slug":"[^"]*","name":"([^"]*)"', b)
                specs = []
                if hp: specs.append(['Osasto', ' › '.join(reversed(hp[:3]))])
                if f('brandName'): specs.append(['Merkki', f('brandName')])
                lb = re.search(r'"packagingLabels":\[([^\]]*)\]', b)
                if lb and lb.group(1): specs.append(['Merkinnät', ', '.join(json.loads('[' + lb.group(1) + ']'))[:120]])
                if f('frozen'): specs.append(['', 'Pakaste'])
                if f('depositPrice'): specs.append(['Pantti', f"{f('depositPrice'):.2f} €".replace('.', ',')])
                if f('isNewProduct'): specs.append(['', 'Uutuustuote'])
                ut = re.search(r'"urlTemplate":"(https://cdn\.s-cloud\.fi/v1/\{MODIFIERS\}/[^"]+)"', b)
                img = ut.group(1).replace('{MODIFIERS}', 'w500h500@_q75').replace('{EXTENSION}', 'webp') if ut else f'https://cdn.s-cloud.fi/v1/w500h500@_q75/product/ean/{ean}_kuva1.webp'
                out.append({'n': name, 'p': pr, 'i': img, 's': specs, 'q': c, 'u': f'https://www.s-kaupat.fi/tuote/{f("slug") or ""}/{ean}', 'ean': ean})
            print(c, page, len(out), file=sys.stderr)
    save('skaupat', out)

def steam():
    ids = []
    for start in range(0, 600, 100):
        t = get(f'https://store.steampowered.com/search/results/?query&start={start}&count=100&filter=topsellers&cc=fi&json=1&infinite=1'); time.sleep(1)
        if not t: continue
        ids += re.findall(r'data-ds-appid=\\"(\d+)\\"', t)
    t = get('https://store.steampowered.com/api/featuredcategories?cc=fi&l=finnish')
    if t:
        for k, v in json.loads(t).items():
            if isinstance(v, dict): ids += [str(i['id']) for i in v.get('items', []) if i.get('type') == 0]
    ids = list(dict.fromkeys(ids)); print('ids', len(ids), file=sys.stderr); out = []
    for k, a in enumerate(ids[:650]):
        t = get(f'https://store.steampowered.com/api/appdetails?appids={a}&cc=fi&l=finnish'); time.sleep(1.6)
        if not t: continue
        try: d = json.loads(t)[a]['data']
        except Exception: continue
        po = d.get('price_overview')
        if d.get('type') != 'game' or not po or po.get('currency') != 'EUR': continue
        pr = po['initial'] / 100  # normaalihinta (ei alennusta)
        specs = []
        if d.get('developers'): specs.append(['Kehittäjä', ', '.join(d['developers'][:2])])
        if (d.get('release_date') or {}).get('date'): specs.append(['Julkaistu', d['release_date']['date']])
        g = [x['description'] for x in d.get('genres', [])][:4]
        if g: specs.append(['Lajityyppi', ', '.join(g)])
        if (d.get('recommendations') or {}).get('total'): specs.append(['Suositukset', f"{d['recommendations']['total']:,} arvostelua".replace(',', ' ')])
        if (d.get('metacritic') or {}).get('score'): specs.append(['Metacritic', str(d['metacritic']['score'])])
        if d.get('short_description'): specs.append(['', clean(re.sub('<[^>]+>', '', d['short_description']))[:260]])
        out.append({'n': clean(d.get('name')), 'p': pr, 'i': d.get('header_image', '').split('?')[0], 's': specs, 'u': f'https://store.steampowered.com/app/{a}', 'disc': po.get('discount_percent', 0)})
        if k % 50 == 0: print(k, len(out), file=sys.stderr)
    save('steam', out)

globals()[sys.argv[1]]()
