"""Biisivisa: "Kuka vastasi mitä?" -laskennan jälkeen oikea vastaus paljastetaan
suoraan (lyhyt tauko nimien lukemiseen), ilman "Paljasta oikea vastaus" -nappia.
Ajo: python3 apply_autoreveal.py biisivisa.html  (idempotentti)"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
old = "wait(4, revealTally, 'Paljasta oikea vastaus');"
new = "later(revealTally, 1800);"
if new in s: print('jo paikattu', p); sys.exit()
assert s.count(old) == 1, p
open(p, 'w', encoding='utf-8').write(s.replace(old, new)); print('ok', p)
