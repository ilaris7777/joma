#!/usr/bin/env python3
"""Humalazoomin kuvapankki: tyokalut/humalazoom/kohteet.txt -> data/humalazoom/kohteet.js (globalThis.HZ_KOHTEET).
Rivi: aihe|vastaus;muu hyväksytty nimi;...|kuva|tarkennus x,y|harhautus;harhautus;harhautus|kysymys
  kuva = Wikimedia Commons -tiedoston nimi tai kokonainen https-osoite
  tarkennus = kohta, josta zoomi alkaa (0–1 kuvan leveydestä ja korkeudesta); tyhjä = peli etsii kohdan itse
  harhautukset = vaihtoehtojen väärät vastaukset; tyhjä = saman aiheen lähikohteet listasta
Aja repojuuresta muokattuasi kohteet.txt:tä:  python3 tyokalut/humalazoom/kohteet.py"""
import os, json, hashlib
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H))
def items():
    out = []
    for ln in open(os.path.join(H, 'kohteet.txt'), encoding='utf8').read().splitlines():
        if not ln.strip() or ln.startswith('#'): continue
        cat, alts, f, foc, dec, kys = [x.strip() for x in ln.split('|')]
        al = list(dict.fromkeys(a.strip() for a in alts.split(';') if a.strip()))
        src = f if f.startswith('https://') else hashlib.md5(f.replace(' ', '_').encode('utf8')).hexdigest()[:2] + '/' + f
        fo = [round(float(v), 3) for v in foc.split(',')] if foc else 0
        de = [d.strip() for d in dec.split(';') if d.strip()] or 0
        row = [cat, al, src, fo, de, kys or 0]
        while row[-1] == 0: row.pop()
        out.append(row)
    return out
if __name__ == '__main__':
    it = items()
    rows = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in it)
    js = ('// Humalazoomin kuvapankki (generoitu: tyokalut/humalazoom/kohteet.py kohteet.txt:stä, älä muokkaa käsin)\n'
          '// [aihe, [vastaus, muut hyväksytyt nimet], "md5/Commons-tiedosto" tai https-osoite, tarkennus [x,y] tai 0, harhautukset tai 0, kysymys]\n'
          'globalThis.HZ_KOHTEET = [\n' + rows + '\n];\n')
    os.makedirs(os.path.join(ROOT, 'data/humalazoom'), exist_ok=True)
    open(os.path.join(ROOT, 'data/humalazoom/kohteet.js'), 'w', encoding='utf8').write(js)
    print('data/humalazoom/kohteet.js', len(js.encode()) // 1024, 'kt, kohteita', len(it))
