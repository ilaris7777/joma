#!/usr/bin/env python3
"""Kokoaa labyrintti.html:n: lab.css + body.html + juomien tunnistus (kopio biisivisa.html:n Baari-lohkosta) + lab_gen.js + lab_game.js.
Aja repojuuresta:  python3 tyokalut/labyrintti/build.py"""
import os, re, json
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H))
rd = lambda p: open(os.path.join(H, p), encoding='utf8').read()
bv = open(os.path.join(ROOT, 'biisivisa.html'), encoding='utf8').read()
a = bv.index('/* Baari/juomat.js */'); b = bv.index('/* Baari/chat.js */')
drinks = bv[a:b]
kdir = os.path.join(ROOT, 'kuvat', 'labyrintti')
kuvat = sorted(f[:-5] for f in os.listdir(kdir) if f.endswith('.webp')) if os.path.isdir(kdir) else []
game = re.sub(r'/\*KUVAT\*/.*?/\*KUVAT\*/', lambda m: json.dumps(kuvat, ensure_ascii=False), rd('lab_game.js'))
html = f'''<!DOCTYPE html>
<html lang="fi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Labyrintti – Juomapelit</title>
<meta name="claude:search" content="Labyrintti: joka kierros uusi generoitu kartta ja neljä reittiä A–D, vain yksi on oikea, vähän aikaa (säädettävä, oletus 25 s). Twitch-chat vastaa, väärin vastanneet juovat.">
<script src="joma-yhteinen.js"></script>
<style>
{rd('lab.css')}</style>
</head>
<body>
{rd('body.html').replace('id="menuBtn"', 'id="menuBtn" data-joma-menu')}
<script>
/* Juomien tunnistus ja kuvat: sama moduuli kuin Biisivisassa (tyokalut/labyrintti/build.py kopioi sen) */
{drinks}</script>
<script>
{rd('lab_gen.js')}</script>
<script>
{game}</script>
</body>
</html>
'''
open(os.path.join(ROOT, 'labyrintti.html'), 'w', encoding='utf8').write(html)
print('labyrintti.html', len(html) // 1024, 'kt, kuvia', len(kuvat))
