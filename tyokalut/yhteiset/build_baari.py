#!/usr/bin/env python3
"""Kokoaa joma-baari.js:n (repojuureen): juomien tunnistus ja pöytäjako (kopio biisivisa.html:n Baari-lohkosta)
+ jbaari.js (kuvallinen baaripöytä) + jbaari.css. Ristinolla, Megaruksi ja Labyrintti lataavat sen.
Aja repojuuresta:  python3 tyokalut/yhteiset/build_baari.py"""
import os, json
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H))
bv = open(os.path.join(ROOT, 'biisivisa.html'), encoding='utf8').read()
a = bv.index('/* Baari/juomat.js */'); b = bv.index('/* Baari/chat.js */')
core = bv[a:b]
js = open(os.path.join(H, 'jbaari.js'), encoding='utf8').read()
css = open(os.path.join(H, 'jbaari.css'), encoding='utf8').read()
js = js.replace("/*CSS*/''", json.dumps(css, ensure_ascii=False))
out = ('/* Joma: kuvallinen baaripöytä kaikkiin peleihin (Ilari 2026-12-18). Rakennettu: tyokalut/yhteiset/build_baari.py – älä muokkaa käsin. */\n'
       'if (!globalThis.BiisiSeats) {\n' + core + '}\n' + js)
open(os.path.join(ROOT, 'joma-baari.js'), 'w', encoding='utf8').write(out)
print('joma-baari.js', len(out) // 1024, 'kt')
