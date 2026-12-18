#!/usr/bin/env python3
"""!juotu vasta juomisvaiheessa (Ilari 2026-12-18): Ristinolla + Megaruksi.
Pöydät esitellään ensin, sitten lähtölaskenta 3-2-1-KIPPIS! ja vasta sitten kuittaukset lasketaan (alle 2 s = kirjoitettu ennen).
Megaruksin huikka kesken matsin: ilmoituksessa oma lähtölaskenta 3-2-1-JUO NYT!. Liian aikaiset !juotu saavat huomautuksen."""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def sub(s, a, b):
    if s.count(a) != 1: sys.exit(f'ei löytynyt ({s.count(a)}): {a[:100]}')
    return s.replace(a, b)
EARLY = '''const earlyNag = new Map(); // liian aikainen !juotu: huomautus kerran 8 s:ssa / käyttäjä
function early(user, name) { const t = performance.now(); if (t - (earlyNag.get(user) || -1e9) < 8000) return; earlyNag.set(user, t);
  toast(`⏳ ${esc(name || user)}, malta! Juominen ei ole vielä alkanut.`, 3000); }
'''
DRAW = '''function drawDrinkers(anim) {
  const list = LIST;
  pub ??= JomaBaari.create($('pubHost'), { line: GAME, title: 'Juomaan!', sub: '' });
  const people = pubPeople(list), on = !!S.drinkStart;
  pub.text({ line: GAME, title: !people.length ? 'Kukaan ei juo' : on ? 'Juokaa!' : 'Juomaan!',
    sub: !people.length ? 'Tällä kertaa kaikki selvisivät kuivin suin.' : on ? 'Kirjoita <code>!juotu</code> chattiin, kun lasi on tyhjä' : 'Juojat esitellään · juominen alkaa lähtölaskennan jälkeen' });
  if (!anim) return pub.update(people);
  const tok = S.resTok = (S.resTok || 0) + 1;
  pub.set(people, { round: SEED, onShown: () => { if (S.phase !== 'result' || S.resTok !== tok || !people.length) return;
    pub.countdown(() => { if (S.phase !== 'result' || S.resTok !== tok) return; START; drawDrinkers(); }, i => i < 3 ? sfx.tick() : sfx.win()); } });
}'''
for fn, game, lst, seed, start in [
    ('ristinolla.html', "'Ristinollaturnaus · kierros ' + ((S.cur?.r ?? 0) + 1)", 'S.drinkers', '(S.cur?.r || 0) * 7 + (S.cur?.i || 0)', 'S.drinkStart = performance.now()'),
    ('megaruksi.html', "'Megaruksi · matsi ' + S.matchNo", 'S.resultDrinkers || []', 'S.matchNo', 'S.drinkStart = performance.now(); (S.resultDrinkers || []).forEach(d => { if (!d.done) d.t0 = S.drinkStart; })')]:
    p = os.path.join(ROOT, fn); s = open(p, encoding='utf8').read()
    if 'earlyNag' in s: print(fn, 'jo tehty'); continue
    i = s.index('function drawDrinkers(anim) {'); j = s.index('\n}\n', i) + 2
    s = s[:i] + DRAW.replace('LIST', lst).replace('GAME', game).replace('SEED', seed).replace('START', start) + '\n' + EARLY + s[j:]
    if fn == 'ristinolla.html':
        s = sub(s, 'S.drinkStart = performance.now(); drawDrinkers(true);', 'S.drinkStart = 0; drawDrinkers(true); // juominen alkaa vasta pöytäesittelyn ja lähtölaskennan jälkeen')
        s = sub(s, "  if (performance.now() - S.drinkStart < 2000) return; // kuittaus vasta juomisen alettua: alle 2 s on kirjoitettu ennen tätä vaihetta",
                   "  if (!S.drinkStart || performance.now() - S.drinkStart < 2000) return early(user, name); // kuittaus vasta juomisen alettua: alle 2 s on kirjoitettu ennen tätä vaihetta")
    else:
        s = sub(s, "  const d = S.drinkers.find(x => x.id === user && !x.done && performance.now() - (x.t0 || S.drinkStart) >= 2000); if (!d) return; // kuittaus vasta juomisen alettua: alle 2 s on kirjoitettu ennen tätä vaihetta",
                   "  const mine = S.drinkers.filter(x => x.id === user && !x.done); if (!mine.length) return;\n"
                   "  const d = mine.find(x => performance.now() - x.t0 >= 2000); if (!d) return early(user, name); // kuittaus vasta juomisen alettua (t0 = lähtölaskennan loppu): alle 2 s on kirjoitettu ennen")
        s = sub(s, "  S.drinkers.push({ id: u, name: pname(u), why, done: false, t0: performance.now() });\n  S.drinks[pname(u)]",
                   "  S.drinkers.push({ id: u, name: pname(u), why, done: false, t0: performance.now() + 2550 }); // juominen alkaa ilmoituksen lähtölaskennan jälkeen\n  S.drinks[pname(u)]")
        s = sub(s, "<br><span style=\"font-size:.6em\">Kirjoita <code>!juotu</code></span>`;",
                   "<br><span class=\"cd\" style=\"font-size:.6em\">Juominen alkaa: <b>3</b></span>`;\n"
                   "  clearInterval(addDrink.c); let k = 3; addDrink.c = setInterval(() => { const c = pop.querySelector('.cd'); if (!c) return clearInterval(addDrink.c); k--;\n"
                   "    if (k > 0) { c.innerHTML = `Juominen alkaa: <b>${k}</b>`; sfx.tick(); } else { c.innerHTML = '<b style=\"color:var(--gold)\">JUO NYT!</b> Kirjoita <code>!juotu</code>, kun lasi on tyhjä'; sfx.fx(); clearInterval(addDrink.c); } }, 850);")
        s = sub(s, "clearTimeout(addDrink.t); addDrink.t = setTimeout(() => pop.classList.add('hidden'), 4000);", "clearTimeout(addDrink.t); addDrink.t = setTimeout(() => pop.classList.add('hidden'), 6500);")
        s = sub(s, "function addDrinkQuiet(u, why) { S.drinkers.push({ id: u, name: pname(u), why, done: false, t0: performance.now() });",
                   "function addDrinkQuiet(u, why) { S.drinkers.push({ id: u, name: pname(u), why, done: false, t0: Infinity }); /* t0 asetetaan, kun pöydän lähtölaskenta loppuu */")
        s = sub(s, "  S.drinkStart = performance.now();\n  $('rInfo')", "  S.drinkStart = 0; (S.resultDrinkers || []).forEach(d => { if (!d.done) d.t0 = Infinity; }); // juominen alkaa pöytäesittelyn ja lähtölaskennan jälkeen\n  $('rInfo')")
    open(p, 'w', encoding='utf8').write(s); print(fn, 'ok')
