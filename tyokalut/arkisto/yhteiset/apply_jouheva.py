"""Jouheva eteneminen (Ilari 2026-12-18): ei ylimääräisiä juontajan painalluksia.
Biisivisa/Wiki-visa: vaiheet etenevät aina itsestään (asetus "Etene itsestään" poistettu),
välilyönti/iso nappi vie heti eteenpäin, P pysäyttää. Biisivisa: STOP tulee itsestään 60 s kuuntelun jälkeen.
Ristinolla/Megaruksi/Labyrintti: kaavio, tulos/juomapöytä ja matsien väli etenevät ajastimella.
Aja repojuuressa: python3 tyokalut/yhteiset/apply_jouheva.py"""
import re, sys

def sub(s, old, new, n=1, f=''):
    c = s.count(old)
    if c != n: sys.exit(f'{f}: odotettiin {n}, löytyi {c}: {old[:70]!r}')
    return s.replace(old, new)

def quiz(f, label_line):
    s = open(f, encoding='utf-8').read()
    if 'JOUHEVA' in s: return print(f, 'jo tehty')
    s = sub(s, label_line, '', f=f)
    s = sub(s, 'Oletuksena juontaja vie peliä eteenpäin oikean alakulman isolla napilla (tai välilyönnillä). "Etene itsestään" etenee rauhallisella ajastimella, jonka P-näppäin pysäyttää.',
        'Peli etenee itsestään rauhallisella ajastimella. Iso nappi oikeassa alakulmassa (tai välilyönti) vie heti eteenpäin, P pysäyttää ajastimen puhumisen ajaksi.', f=f)
    s = sub(s, "${$('auto').checked ? ' · itsestään' : ''}", '', f=f)
    s = sub(s, "['count', 'delay', 'auto', 'voteS']", "['count', 'delay', 'voteS']", f=f)
    s = sub(s, "A.paused = hold || !$('auto').checked;", "A.paused = !!hold; /* JOUHEVA: aina itsestään */", f=f)
    s = sub(s, "const auto = $('auto').checked && !A.hold;", "const auto = !A.hold;", f=f)
    return s

# Biisivisa
f = 'biisivisa.html'; s = quiz(f, '        <label>Etene itsestään <input type="checkbox" id="auto" role="switch"></label>\n')
if s:
    s = sub(s, "const MIN_LISTEN = 30, FADE_S = 5,", "const MIN_LISTEN = 30, AUTO_STOP = 60, FADE_S = 5,", f=f)
    s = sub(s, "  $('hint').textContent = ''; $('idleBtn').textContent = canStop ? 'Odota…' : 'STOP avautuu ' + Math.ceil(MIN_LISTEN - S.listened) + ' s';\n}, 250);",
        "  $('hint').textContent = ''; $('idleBtn').textContent = canStop ? 'Odota…' : 'STOP avautuu ' + Math.ceil(MIN_LISTEN - S.listened) + ' s';\n"
        "  if (canStop) $('heard').innerHTML = fmt(S.listened) + '<br>STOP itsestään ' + Math.max(0, Math.ceil(AUTO_STOP - S.listened)) + ' s';\n"
        "  if (S.listened >= AUTO_STOP) stop(false); // JOUHEVA: juontajan ei ole pakko painaa STOPia\n}, 250);", f=f)
    open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')

f = 'wikivisa.html'; s = quiz(f, '        <label>Etene itsestään <input type="checkbox" id="auto" role="switch"></label>\n')
if s: open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')

# yhteinen automaattinappi Ristinollaan ja Megaruksiin (sama kuin Labyrintissa)
NEXT_OLD = "function nextBtn(label) { const b = $('next'); if (!label) return b.classList.add('hidden'); b.classList.remove('hidden'); b.firstChild.textContent = label + ' '; }"
NEXT_NEW = """let autoT = 0, armed = '';
function nextBtn(label, auto) { // JOUHEVA: auto = ms, jonka jälkeen etenee itsestään (välilyönti heti)
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); armed = ''; bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstChild.textContent = label + ' ';
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(advance, auto); }
}
function arm(key, label, ms) { if (armed === key) return; nextBtn(label, ms); armed = key; }"""
CSS_OLD = "#next{position:fixed;right:22px;bottom:20px;z-index:15}"
CSS_NEW = CSS_OLD + "\n#next{overflow:hidden}#next .auto{position:absolute;left:0;bottom:0;height:4px;background:rgba(0,0,0,.35);width:0}"
BTN_OLD = '<button class="btn hidden" id="next">Seuraava <kbd>Välilyönti</kbd></button>'
BTN_NEW = '<button class="btn hidden" id="next">Seuraava <kbd>Välilyönti</kbd><i class="auto"></i></button>'
DRINK_MAX = 45000  # juomisaika KIPPIS!-merkistä, jos kaikki eivät kuittaa

f = 'ristinolla.html'; s = open(f, encoding='utf-8').read()
if 'JOUHEVA' not in s:
    s = sub(s, NEXT_OLD, NEXT_NEW, f=f); s = sub(s, CSS_OLD, CSS_NEW, f=f); s = sub(s, BTN_OLD, BTN_NEW, f=f)
    s = sub(s, "  nextBtn('Veikkaus auki');\n}", "  nextBtn('Veikkaus auki', 9000); // JOUHEVA\n}", f=f)
    s = sub(s, "$('next').onclick = advance;", f"""$('next').onclick = advance;
setInterval(() => {{ // JOUHEVA: tulosnäkymä jatkuu kaavioon itsestään, kun juotu (tai aika loppui)
  if (S.phase !== 'result') return; const L = S.drinkers || [], k = 'r' + S.resTok;
  if (!L.length) return arm(k, 'Kaavioon', 8000);
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', 'Kaavioon', 4000);
  if (performance.now() - S.drinkStart > {DRINK_MAX}) arm(k + 't', 'Kaavioon', 4000);
}}, 500);""", f=f)
    open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')

f = 'megaruksi.html'; s = open(f, encoding='utf-8').read()
if 'JOUHEVA' not in s:
    s = sub(s, NEXT_OLD, NEXT_NEW, f=f); s = sub(s, CSS_OLD, CSS_NEW, f=f); s = sub(s, BTN_OLD, BTN_NEW, f=f)
    s = sub(s, "$('next').onclick = advance;", f"""$('next').onclick = advance;
setInterval(() => {{ // JOUHEVA: tulos → aula → seuraava matsi etenevät itsestään (ensimmäinen matsi aloitetaan napilla)
  if (S.phase === 'result') {{ const L = S.resultDrinkers || [], k = 'r' + S.resTok;
    if (!L.length) return arm(k, 'Seuraava matsi', 8000);
    if (!S.drinkStart) return;
    if (L.every(d => d.done)) return arm(k + 'ok', 'Seuraava matsi', 4000);
    if (performance.now() - S.drinkStart > {DRINK_MAX}) arm(k + 't', 'Seuraava matsi', 4000);
    return; }}
  if (S.phase === 'lobby' && S.matchNo) {{ const k = 'l' + S.matchNo, ok = S.teams[0].length && S.teams[1].length;
    if (ok) arm(k, 'Seuraava matsi', 15000); else if (armed === k) nextBtn('Seuraava matsi'); }}
}}, 500);""", f=f)
    open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')

for f in ['labyrintti.html', 'tyokalut/labyrintti/lab_game.js']:
  s = open(f, encoding='utf-8').read()
  if 'JOUHEVA' not in s:
      s = sub(s, "nextBtn(D.length ? 'Juomapöytään' : S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros', D.length ? 7000 : 0);",
          "nextBtn(D.length ? 'Juomapöytään' : S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros', 7000); // JOUHEVA", f=f)
      s = sub(s, "$('next').onclick = advance;", f"""$('next').onclick = advance;
  let armed = ''; const arm = (k, l, ms) => {{ if (armed === k) return; nextBtn(l, ms); armed = k; }};
  setInterval(() => {{ // JOUHEVA: juomapöytä jatkuu itsestään, kun kaikki ovat juoneet (tai aika loppui)
    if (S.phase !== 'bar') {{ armed = ''; return; }}
    const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros';
    if (!S.drinkStart) return;
    if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
    if (performance.now() - S.drinkStart > {DRINK_MAX} / SP) arm(k + 't', lbl, 4000);
  }}, 500);""", f=f)
      open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')
