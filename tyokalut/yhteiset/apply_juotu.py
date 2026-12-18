"""Biisivisa + Wiki-visa: !juotu / kippis hyväksytään vasta, kun juomisen ajastin on käynnistynyt
(Ilari 2026-12-18). Juomapöydän esittelyn ja 10 s varoituksen aikana tullut kuittaus ei merkitse lasia
tyhjäksi, ja alle 2 s ajastimen alusta tullut kuittaus (esim. edellisen kierroksen myöhästynyt viesti)
hylätään. Ajo: python3 apply_juotu.py biisivisa.html  (idempotentti)"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'KIP_EARLY' in s: print('jo paikattu', p); sys.exit()
def rep(old, new, n=1):
    global s
    c = s.count(old); assert c == n, (old, c); s = s.replace(old, new)
rep("""  if (/kippis|sk[aå]l|juotu|tyhj|done|cheers|h[oö]lkyn|nam|🍺|🍻|glug|gulp/.test(t)) {
    if (!card.done) {""", """  if (/kippis|sk[aå]l|juotu|tyhj|done|cheers|h[oö]lkyn|nam|🍺|🍻|glug|gulp/.test(t)) {
    // kuittaus lasketaan vasta, kun juomisen ajastin on käynnissä (ei esittelyn tai varoituksen aikana)
    const at0 = S.dkAt?.get(isHost ? '__host' : user);
    if (!card.done && (!['drinking', 'drinkdone'].includes(S.phase) || (at0 && performance.now() - at0 < KIP_EARLY * 1000))) return feed(name, text.slice(0, 80), pick(R.early, name), 'late');
    if (!card.done) {""")
rep("  watcher: [", "  early: ['{n}, malta hetki! Juominen ei ole vielä alkanut. Kirjoita !juotu vasta, kun ajastin käy.', 'Liian aikaisin, {n}. Odota ajastinta ja kuittaa sitten !juotu.', '{n}, ei vielä! Kuittaus lasketaan vasta, kun juomisen aika alkaa.'],\n  watcher: [")
rep("const pick = (arr, n) =>", "const KIP_EARLY = 2; // s: ajastimen alusta, tätä nopeampi kuittaus on ehditty kirjoittaa ennen kuin juominen alkoi\nconst pick = (arr, n) =>")
rep("S.dk?.get('__host') && ['drinkwarn', 'drinking', 'drinkdone'].includes(S.phase)) drinkChat(", "S.dk?.get('__host') && ['drinking', 'drinkdone'].includes(S.phase)) drinkChat(")
# juomisaika mitataan ajastimen alusta ilman striimiviiveen vähennystä (8 s viive teki nopeista "ennustajia")
rep("card.t = at ? Math.max(0, Math.round(((performance.now() - at) / 1000 - (isHost ? 0 : streamDelay())) * 10) / 10) : null;", "card.t = at ? Math.round((performance.now() - at) / 100) / 10 : null;")
rep("const f = at ? Math.round(((performance.now() - at) / 1000 - streamDelay()) * 10) / 10 : null;", "const f = at ? Math.round((performance.now() - at) / 100) / 10 : null;")
open(p, 'w', encoding='utf-8').write(s); print('ok', p)
