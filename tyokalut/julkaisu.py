#!/usr/bin/env python3
"""GitHub Pages -julkaisu (Ilari 2026-12-19): kopioi pelit kohdekansioon ja niputtaa jokaisen sivun
js/css-moduulit muutamaksi tiedostoksi, jotta yksi sivunlataus tekee vähän pyyntöjä (Pagesin latausraja).

Repo ja HTML-sivut pysyvät ennallaan: lähdemoduulit ladataan <script src> / <link rel=stylesheet> -riveillä
kuten ennenkin, ja koneella (Kaynnista.bat, file://) pelit käyttävät niitä suoraan. Tämä skripti ajetaan vain
julkaisussa (.github/workflows/pages.yml):

    python3 tyokalut/julkaisu.py _site

Peräkkäiset paikalliset script- ja stylesheet-rivit (välissä vain tyhjää tai kommentteja) korvataan
yhdellä nippu-<tiiviste>.css- ja nippu/<tiiviste>.js-tiedostolla samassa kohdassa. Tiiviste nimessä pitää
välimuistin oikeana: uusi julkaisu = uusi tiedostonimi.
"""
import hashlib, os, posixpath, re, shutil, sys
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POIS = {'.git', '.github', 'tyokalut', 'node_modules', '_site'}  # ei julkaista

TAG = re.compile(r'<script\s+src="([^"]+)"\s*>\s*</script>|<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>', re.I)
VALI = re.compile(r'^(\s|<!--.*?-->)*$', re.S)
URL = re.compile(r'url\(\s*(["\']?)([^"\')]+)\1\s*\)')


def paikallinen(u):
    return not re.match(r'^([a-z]+:|//|#)', u, re.I)


def lue(rel):
    with open(os.path.join(ROOT, unquote(rel.split('?')[0].split('#')[0])), encoding='utf-8') as f:
        return f.read()


def css_osoitteet(teksti, lahde):
    """Kirjoittaa url(...)-polut niin, että ne toimivat juuren nippu-*.css-tiedostosta käsin."""
    kansio = posixpath.dirname(lahde)

    def vaihda(m):
        q, u = m.group(1), m.group(2).strip()
        if not paikallinen(u) or u.startswith('/') or u.startswith('data:'):
            return m.group(0)
        uusi = posixpath.relpath(posixpath.normpath(posixpath.join(kansio, u)), '.')
        return f'url({q}{uusi}{q})'
    return URL.sub(vaihda, teksti)


def ajot(html):
    """Peräkkäisten paikallisten script/stylesheet-tagien ryhmät: [(alku, loppu, [(tyyppi, polku)])]."""
    out, cur = [], None
    for m in TAG.finditer(html):
        u = m.group(1) or m.group(2)
        laji = 'js' if m.group(1) else 'css'
        if not paikallinen(u):
            cur = None
            continue
        if cur and VALI.match(html[cur[1]:m.start()]):
            cur[1] = m.end(); cur[2].append((laji, u))
        else:
            cur = [m.start(), m.end(), [(laji, u)]]
            out.append(cur)
    return out


def niputa(sivu, kohde):
    html = lue(sivu)
    nimi = os.path.splitext(sivu)[0]
    osat, loppu, tiedot = [], 0, []
    for k, (a, b, tagit) in enumerate(ajot(html), 1):
        lisa = []
        css = [u for t, u in tagit if t == 'css']
        js = [u for t, u in tagit if t == 'js']
        if len(css) + len(js) < 2:  # yksittäistä tiedostoa ei kannata niputtaa
            continue
        for laji, lista in (('css', css), ('js', js)):
            if not lista:
                continue
            if laji == 'css':
                sisalto = '\n'.join(f'/* ==== {u} ==== */\n' + css_osoitteet(lue(u), u.split('?')[0]) for u in lista)
            else:
                # ';' alkuun: lähdetiedoston 'use strict' ei saa muuttaa koko nipun tilaa (selaimessa tiedostot ovat erillisiä).
                sisalto = ';\n' + '\n;\n'.join(f'// ==== {u} ====\n' + lue(u) for u in lista) + '\n'
            data = sisalto.encode('utf-8')
            h = hashlib.sha1(data).hexdigest()[:10]
            # CSS juureen: CSS-muuttujien url(...) (esim. --tbg tyylissä) ratkeaa tyylitiedoston kansiosta, ja lähteissä ne on kirjoitettu sivun juuresta.
            tied = f'nippu/{h}.js' if laji == 'js' else f'nippu-{h}.css'  # sisällön mukaan: sama nippu (esim. yhteiset moduulit) on välimuistissa kaikille peleille
            with open(os.path.join(kohde, tied), 'wb') as f:
                f.write(data)
            lisa.append(f'<link rel="stylesheet" href="{tied}">' if laji == 'css' else f'<script src="{tied}"></script>')
            tiedot.append(f'{tied} ({len(lista)} tiedostoa, {len(data) // 1024} kt)')
        osat += [html[loppu:a], '\n'.join(lisa)]
        loppu = b
    osat.append(html[loppu:])
    with open(os.path.join(kohde, sivu), 'w', encoding='utf-8') as f:
        f.write(''.join(osat))
    jaljella = len([m for m in TAG.finditer(''.join(osat)) if paikallinen(m.group(1) or m.group(2))])
    print(f'{sivu}: {len(TAG.findall(html))} -> {jaljella} js/css-pyyntöä')
    for t in tiedot:
        print('   ', t)


def main():
    if len(sys.argv) != 2:
        sys.exit('käyttö: python3 tyokalut/julkaisu.py KOHDEKANSIO')
    kohde = os.path.abspath(sys.argv[1])
    if kohde == ROOT or kohde.startswith(ROOT + os.sep) and os.path.basename(kohde) not in POIS:
        sys.exit('kohdekansio ei saa olla repon sisällä (paitsi _site)')
    if os.path.exists(kohde):
        shutil.rmtree(kohde)
    shutil.copytree(ROOT, kohde, ignore=lambda d, n: [x for x in n if d == ROOT and x in POIS])
    os.makedirs(os.path.join(kohde, 'nippu'), exist_ok=True)
    for sivu in sorted(f for f in os.listdir(ROOT) if f.endswith('.html')):
        niputa(sivu, kohde)


if __name__ == '__main__':
    main()
