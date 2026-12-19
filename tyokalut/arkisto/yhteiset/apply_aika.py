"""Biisivisa + Wiki-visa: säädettävä vastausaika (oletus 30 s) ja striimin viive (oletus 8 s).
Molemmat muistetaan selaimessa. Striimin viive on yhteinen kaikille peleille (localStorage joma_viive),
vastausaika pelikohtainen (joma_aika_<peli>).
Ajo: python3 apply_aika.py biisivisa.html  (idempotentti)"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'joma_viive' in s: print('jo paikattu', p); sys.exit()
def rep(old, new, n=1):
    global s
    c = s.count(old); assert c == n, (old, c); s = s.replace(old, new)

OPTS = ''.join(f'<option value="{v}"{" selected" if v == 30 else ""}>{v} s</option>' for v in (15, 20, 25, 30, 40, 45, 60, 90))
DOPTS = ''.join(f'<option value="{v}"{" selected" if v == 8 else ""}>{v} s</option>' for v in (0, 3, 5, 8, 10, 12, 15, 20))
OLD_D = '<select id="delay"><option value="0">0 s</option><option value="3">3 s</option><option value="5" selected>5 s</option><option value="8">8 s</option><option value="12">12 s</option></select>'
wiki = 'id="voteS"' in s
game = 'wikivisa' if wiki else 'biisivisa'
if wiki:
    rep('<select id="voteS"><option value="15">15 s</option><option value="20" selected>20 s</option><option value="25">25 s</option><option value="30">30 s</option></select>',
        f'<select id="voteS">{OPTS}</select>')
    rep(OLD_D, f'<select id="delay">{DOPTS}</select>')
    rep("const VOTE_BASE = () => +($('voteS')?.value || 20);", "const VOTE_BASE = () => +($('voteS')?.value || 30);")
else:
    rep(f'<label>Striimin viive {OLD_D}</label>',
        f'<label>Vastausaika <select id="voteS">{OPTS}</select></label>\n        <label>Striimin viive <select id="delay">{DOPTS}</select></label>')
    rep("const VOTE_S = 20,", "let VOTE_S = 30; const")
    rep("${$('count').value} kysymystä · viive ${$('delay').value} s", "${$('count').value} kysymystä · ${$('voteS').value} s vastausaika · viive ${$('delay').value} s")
    rep("['count', 'delay', 'auto'].forEach(id => $(id).addEventListener('change', setSum));",
        "['count', 'delay', 'auto', 'voteS'].forEach(id => $(id).addEventListener('change', setSum));")
    rep("const streamDelay = () => +$('delay').value;",
        "const streamDelay = () => +$('delay').value;\n$('voteS').addEventListener('change', () => { VOTE_S = +$('voteS').value || 30; }); VOTE_S = +$('voteS').value || 30;")

# muistaminen (ladataan heti asetusten jälkeen, ennen ensimmäistä setSum-kutsua)
rep("const streamDelay = () => +$('delay').value;",
    f"""// vastausaika ja striimin viive muistetaan (viive on yhteinen kaikille peleille)
(() => {{ const ld = (id, k) => {{ try {{ const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; }} catch {{}} }};
  ld('voteS', 'joma_aika_{game}'); ld('delay', 'joma_viive');
  $('voteS').addEventListener('change', () => {{ try {{ localStorage.setItem('joma_aika_{game}', $('voteS').value); }} catch {{}} }});
  $('delay').addEventListener('change', () => {{ try {{ localStorage.setItem('joma_viive', $('delay').value); }} catch {{}} }});
  if (typeof setSum === 'function') setSum(); }})();
const streamDelay = () => +$('delay').value;""")
open(p, 'w', encoding='utf-8').write(s); print('ok', p)
