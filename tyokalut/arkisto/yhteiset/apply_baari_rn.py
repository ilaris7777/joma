#!/usr/bin/env python3
"""Ristinolla + Megaruksi: juojalista -> kuvallinen baaripöytä (joma-baari.js). Ajetaan kerran; tarkistaa ettei ole jo ajettu."""
import sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def sub(s, a, b, n=1):
    if s.count(a) != n: sys.exit(f'ei löytynyt ({s.count(a)}): {a[:90]}')
    return s.replace(a, b)
CSS = ('.pubHost{flex:1;min-height:340px;width:min(1500px,100%);display:flex}\n.pubHost .jb{flex:1}\n'
       '#drinkPop img{height:1.9em;vertical-align:-.55em;margin-right:.3em;filter:drop-shadow(0 4px 8px #000)}\n')
PEOPLE = r'''
/* kuvallinen baaripöytä (joma-baari.js): sama kuin Biisivisassa, omat !juoma-juomat lasissa */
let pub = null;
function pubPeople(list) {
  const P = S.juomat.all();
  return list.map(d => { const host = !!S.channel && d.id === S.channel;
    return { id: d.id, name: d.name, why: d.why, done: d.done, f: d.f, host, token: host ? '★' : /veikka/.test(d.why) ? '?' : '✗', tokBg: /veikka/.test(d.why) ? '' : 'linear-gradient(130deg,#ff9aa8,#ff3b5c)',
      drink: S.juomat.get(d.id) || (host ? P.__host?.d || '' : '') }; });
}
function drawDrinkers(anim) {
  const list = LIST;
  pub ??= JomaBaari.create($('pubHost'), { line: GAME, title: 'Juomaan!', sub: 'Kirjoita <code>!juotu</code> chattiin, kun lasi on tyhjä' });
  const people = pubPeople(list);
  pub.text({ title: people.length ? 'Juomaan!' : 'Kukaan ei juo', sub: people.length ? 'Kirjoita <code>!juotu</code> chattiin, kun lasi on tyhjä' : 'Tällä kertaa kaikki selvisivät kuivin suin.' });
  if (anim) pub.set(people, { round: SEED }); else pub.update(people);
}'''
for fn, game, lst, seed in [('ristinolla.html', "'Ristinolla · ottelu ' + (S.cur ? S.cur.r + 1 : '')", 'S.drinkers', '(S.cur?.r || 0) + (S.cur?.m || 0)'),
                            ('megaruksi.html', "'Megaruksi · matsi ' + S.matchNo", 'S.resultDrinkers || []', 'S.matchNo')]:
    p = os.path.join(ROOT, fn); s = open(p, encoding='utf8').read()
    if 'joma-baari.js' in s: print(fn, 'jo tehty'); continue
    s = sub(s, '<script src="joma-yhteinen.js"></script>', '<script src="joma-yhteinen.js"></script>\n<script src="joma-baari.js"></script>')
    s = sub(s, '</style>', CSS + '</style>')
    s = sub(s, '''  <div class="card drinkBox">
    <h2>Juomaan! Kirjoita <code>!juotu</code>, kun lasi on tyhjä</h2>
    <div id="dlist"></div>
  </div>''', '  <div class="pubHost" id="pubHost"></div>')
    i = s.index('function drawDrinkers(anim) {'); j = s.index('\n}\n', i) + 2
    s = s[:i] + PEOPLE.strip().replace('LIST', lst).replace('GAME', game).replace('SEED', seed) + '\n' + s[j:]
    # juomisaika talteen, jotta lasin alle tulee "· 3,4 s"
    if fn == 'ristinolla.html':
        s = sub(s, "d.done = true; const f = Math.round((performance.now() - S.drinkStart) / 100) / 10; sfx.drink();", "d.done = true; const f = Math.round((performance.now() - S.drinkStart) / 100) / 10; d.f = f; sfx.drink();")
    else:
        s = sub(s, "d.done = true; const f = Math.round((performance.now() - (d.t0 || S.drinkStart)) / 100) / 10; sfx.drink();", "d.done = true; const f = Math.round((performance.now() - (d.t0 || S.drinkStart)) / 100) / 10; d.f = f; sfx.drink();")
        # kesken matsin: "juo huikan" -ilmoitukseen pelaajan oma juoma kuvana
        s = sub(s, "const pop = $('drinkPop'); pop.innerHTML = `🍺 <b>",
                "const pop = $('drinkPop'), dk = JomaBaari.drink(S.juomat.get(u) || ''), own = !!S.juomat.get(u); pop.innerHTML = `${own ? `<img src=\"baari/${encodeURI(dk.file)}.webp\" alt=\"\">` : '🍺 '}<b>")
        s = sub(s, "juo huikan! <small style=\"font-weight:700;color:var(--mute)\">(${esc(why)})</small>", "juo huikan${own ? ` (${esc(dk.name)})` : ''}! <small style=\"font-weight:700;color:var(--mute)\">(${esc(why)})</small>")
    open(p, 'w', encoding='utf8').write(s); print(fn, 'ok')
