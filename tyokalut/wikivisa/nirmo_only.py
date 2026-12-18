# Ilari 2026-12-18: Nirmo-kortti ja Nirmo-asetukset näkyvät vain, kun kanavaksi on valittu nirmo. Muilla kanavilla Nirmo ei ole mukana.
import sys
R = [
 ("const active = () => !PREFS.nirmoOff && (!!PREFS.nirmoPick || S.joined === 'nirmo');",
  "const onNirmo = () => S.channel === 'nirmo' || S.joined === 'nirmo' || !!window.__nirmoTest; // vain kanavalla #nirmo\n  const active = () => onNirmo() && !PREFS.nirmoOff;"),
 ("b.onclick = () => { PREFS.nirmoPick = !PREFS.nirmoPick; if (PREFS.nirmoPick) PREFS.nirmoOff = false; savePrefs(); sync(); if (active()) { hello(); check(true); } };",
  "b.onclick = () => { PREFS.nirmoOff = !PREFS.nirmoOff; savePrefs(); sync(); if (active()) { hello(); check(true); } };"),
 ("+ '<label>Nirmo mukana <input type=\"checkbox\" id=\"nPick\" role=\"switch\"></label>'\n        + '<label>Nirmo pois (myös kanavalla #nirmo) <input type=\"checkbox\" id=\"nOff\" role=\"switch\"></label>'",
  "+ '<label>Nirmo pois <input type=\"checkbox\" id=\"nOff\" role=\"switch\"></label>'"),
 ("const P = { nPick: 'nirmoPick', nOff: 'nirmoOff',", "const P = { nOff: 'nirmoOff',"),
 ("if ((k === 'nirmoPick' || k === 'nirmoOff') && active()) check(true);", "if (k === 'nirmoOff' && active()) check(true);"),
 ("    const b = $('nirmoCard'); if (!b) return; const on = active();\n    b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);\n    $('nirmoState').textContent = PREFS.nirmoOff ? '· pois' : on ? (S.joined === 'nirmo' && !PREFS.nirmoPick ? '· mukana (#nirmo)' : '· mukana') : '';\n    document.querySelectorAll('.nm-help').forEach(r => r.hidden = !on);\n    const p = $('nPick'); if (p) p.checked = !!PREFS.nirmoPick;",
  "    const b = $('nirmoCard'); if (!b) return; const on = active(), here = onNirmo();\n    b.hidden = !here; document.querySelectorAll('.pnirmo').forEach(x => x.hidden = !here);\n    b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);\n    $('nirmoState').textContent = PREFS.nirmoOff ? '· pois' : on ? '· mukana' : '';\n    document.querySelectorAll('.nm-help').forEach(r => r.hidden = !on);"),
]
for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read(); n = 0
    for a, b in R:
        if a in s: s = s.replace(a, b); n += 1
        else: print('PUUTTUU', p, a[:60])
    open(p, 'w', encoding='utf-8').write(s); print(p, n, '/', len(R))
