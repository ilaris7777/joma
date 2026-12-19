#!/usr/bin/env python3
"""Juontaja vain yhteen paikkaan juomapöydässä (Ilari 2026-12-18): Biisivisa + Wiki-visa.
Jos juontajan oma tunnus (kanavan nimi) tai sama henkilö on myös äänissä, se poistetaan; juontajalla on oma __host-paikkansa.
Lisäksi sama id vain kerran. Aja valmiisiin HTML:iin repojuuresta: python3 tyokalut/yhteiset/apply_hostonce.py"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OLD = "  return people;\n}\n// pöytäjako BiisiSeats.planilla"
NEW = ("  { const seen = new Set(), ch = String(S.channel || '').toLowerCase(); // juontaja vain kerran: oma paikka, ei toista paikkaa katsojana\n"
       "    return people.filter(p => { if (!p.host && ch && (String(p.u || '').toLowerCase() === ch || String(p.id || '').toLowerCase() === ch)) return false;\n"
       "      const k = p.host ? '__host' : String(p.id || p.u); if (seen.has(k)) return false; seen.add(k); return true; }); }\n}\n// pöytäjako BiisiSeats.planilla")
for fn in ['biisivisa.html', 'wikivisa.html']:
    p = os.path.join(ROOT, fn); s = open(p, encoding='utf8').read()
    if 'juontaja vain kerran' in s: print(fn, 'jo tehty'); continue
    if s.count(OLD) != 1: sys.exit(fn + ': kohtaa ei löytynyt')
    open(p, 'w', encoding='utf8').write(s.replace(OLD, NEW)); print(fn, 'ok')
