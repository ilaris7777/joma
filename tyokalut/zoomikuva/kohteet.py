#!/usr/bin/env python3
"""Zoomikuvan kohteet: tyokalut/zoomikuva/kohteet.txt -> data/zoomikuva/kohteet.js (globalThis.ZK_KOHTEET).
Rivi: aihe|vastaus;muu hyväksytty nimi;...|Commons-tiedosto|leveys|korkeus
Aja repojuuresta muokattuasi kohteet.txt:tä:  python3 tyokalut/zoomikuva/kohteet.py"""
import os, json, hashlib
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H))
def items():
    out = []
    for ln in open(os.path.join(H, 'kohteet.txt'), encoding='utf8').read().splitlines():
        if not ln.strip() or ln.startswith('#'): continue
        cat, alts, f, w, h = [x.strip() for x in ln.split('|')]
        al = list(dict.fromkeys(a.strip() for a in alts.split(';') if a.strip()))
        md = hashlib.md5(f.replace(' ', '_').encode('utf8')).hexdigest()
        out.append([cat, al, f, int(w), int(h), md[0] + '/' + md[:2]])  # Commonsin hakemisto upload.wikimedia.org-osoitteeseen
    return out
if __name__ == '__main__':
    it = items()
    rows = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in it)
    js = ('// Zoomikuvan kohteet (generoitu: tyokalut/zoomikuva/kohteet.py kohteet.txt:stä, älä muokkaa käsin)\n'
          '// [aihe, [vastaus, muut hyväksytyt nimet], Wikimedia Commons -tiedosto, leveys, korkeus, hakemisto (md5)]\n'
          'globalThis.ZK_KOHTEET = [\n' + rows + '\n];\n')
    os.makedirs(os.path.join(ROOT, 'data/zoomikuva'), exist_ok=True)
    open(os.path.join(ROOT, 'data/zoomikuva/kohteet.js'), 'w', encoding='utf8').write(js)
    print('data/zoomikuva/kohteet.js', len(js.encode()) // 1024, 'kt, kohteita', len(it))
