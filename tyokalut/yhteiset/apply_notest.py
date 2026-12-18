"""Piilottaa testitilan käyttöliittymästä (Ilari 2026-12-18).
Testitila on yhä käytettävissä automaattitesteille piilotetulla URL-parametrilla ?testi
(esim. biisivisa.html?testi). Ajo on idempotentti."""
import sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
for name in ['biisivisa.html', 'wikivisa.html']:
    p = root / name; s = p.read_text(encoding='utf-8'); o = s
    s = s.replace('<div class="or"><span>tai</span></div>\n      <button id="testBtn">',
                  '<div class="or hidden" id="testOr"><span>tai</span></div>\n      <button id="testBtn" class="hidden">')
    s = s.replace("'Yhdistä kanava tai valitse testitila.'", "'Yhdistä ensin Twitch-kanava.'")
    hook = "$('testBtn').onclick = "
    add = "if (/[?&]testi\\b/.test(location.search)) { $('testOr').classList.remove('hidden'); $('testBtn').classList.remove('hidden'); }\n"
    if add not in s:
        s = s.replace(hook, add + hook, 1)
    assert s.count('id="testOr"') == 1 and add in s, name
    if s != o: p.write_text(s, encoding='utf-8'); print('päivitetty', name)
p = root / 'index.html'; s = p.read_text(encoding='utf-8')
s2 = s.replace(' (tai testitila boteilla)', '')
if s2 != s: p.write_text(s2, encoding='utf-8'); print('päivitetty index.html')
