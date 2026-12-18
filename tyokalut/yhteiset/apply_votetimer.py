"""Biisivisa + Wiki-visa: äänestys alkaa heti STOPin häivytyksen jälkeen + näkyvä ajastinrengas.
Korjaa myös SVG-symbolien id-törmäykset (timer/lock/wave), joiden takia ajastin,
juontajan lukitusteksti ja aaltomuoto menivät näkymättömään symboliin.
Ajo: python3 apply_votetimer.py biisivisa.html  (idempotentti)"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
DONE = 'id="vtimer"' in s
def rep(old, new, n=1):
    global s
    c = s.count(old); assert c == n, (old, c); s = s.replace(old, new)
# 0) juontajan ohjeteksti: juontaja vastaa chattiin
if "'Juontaja: lukitse vastaus näppäimellä 1, 2 tai 3'" in s: rep("'Juontaja: lukitse vastaus näppäimellä 1, 2 tai 3'", "'Juontaja: vastaa chattiin a–d (tai näppäimet 1–4)'")
W1 = "`Juontaja: lukitse vastaus näppäimellä 1${q.opts.length > 2 ? ', 2 tai 3' : ' tai 2'} (voit lukita jo nyt)`"
if W1 in s: rep(W1, "`Juontaja: vastaa chattiin kuten muut (tai näppäimet 1–${q.opts.length})`")
W2 = "'Juontaja: lukitse vastaus näppäimellä 1' + (q.opts.length > 2 ? ', 2 tai 3' : ' tai 2')"
if W2 in s: rep(W2, "'Juontaja: vastaa chattiin kuten muut (tai näppäimet 1–' + q.opts.length + ')'")
if DONE: open(p, 'w', encoding='utf-8').write(s); print('jo paikattu', p); sys.exit()
# 1) symbolit omiin nimiinsä
for k in ('timer', 'lock', 'wave'):
    if s.count(f'id="{k}"') > 1: rep(f'<symbol id="{k}" ', f'<symbol id="i-{k}" ')
WAVE = 'i-wave' if '<symbol id="i-wave"' in s else 'wave'
rep("${ic('lock')}", "${ic('i-lock')}")
rep("'Valmistaudu': 'timer'", "'Valmistaudu': 'i-timer'")
rep("'Striimiviive': 'timer'", "'Striimiviive': 'i-timer'")
if WAVE == 'i-wave': rep("ic(PIC[label] || 'wave')", "ic(PIC[label] || 'i-wave')")
# 2) heti äänestykseen
old = "const after = () => { S.phase = 'pre'; setP('Valmistaudu', 'Äänestys aukeaa pian…', 'Juontaja avaa äänestyksen.'); wait(4, vote, 'Avaa äänestys'); };"
if old in s: rep(old, "const after = () => vote(); // vaihtoehdot ja aika alkavat heti häivytyksen jälkeen")
# 3) ajastinrengas otsikon oikealle puolelle (ei peitä vaihtoehtoja)
rep('<div class="trow"><div id="timer"></div><div id="vcount"></div></div>', '<div class="trow"><div id="vcount"></div></div>')
rep('<div id="plabel" class="kick"></div>',
    '<div id="vtimer" class="hidden"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" id="vtArc" cx="50" cy="50" r="44" pathLength="100"/></svg><b id="timer"></b><small>s</small></div>\n      <div id="plabel" class="kick"></div>')
TOT = 'VOTE_S' if "let left = VOTE_S;" in s else 'S.voteS'
rep(f"let left = {TOT}; $('timer').textContent = left;",
    "let left = TOT; const vt = () => { $('timer').textContent = Math.max(0, left); $('vtArc').style.strokeDashoffset = 100 - 100 * Math.max(0, left) / TOT; $('vtimer').classList.toggle('low', left <= 5); };\n  $('vtimer').className = ''; vt();".replace('TOT', TOT))
rep("left--; $('timer').textContent = Math.max(0, left);", "left--; vt();")
rep("S.phase = 'grace'; $('timer').textContent = '';", "S.phase = 'grace'; $('vtimer').className = 'hidden';")
rep("$('timer').textContent = '';", "$('timer').textContent = ''; $('vtimer').className = 'hidden';")
css = """
/* äänestyksen ajastin: rengas otsikon oikealla puolella */
.pmid{position:relative}
#vtimer{position:absolute;top:-6px;right:0;width:clamp(74px,8vw,104px);aspect-ratio:1;display:grid;place-items:center;z-index:2;transition:opacity .4s}
#vtimer.hidden{display:grid!important;opacity:0;pointer-events:none}
#vtimer svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
#vtimer circle{fill:none;stroke-width:7}
#vtimer .bg{stroke:rgba(255,255,255,.12);fill:rgba(6,8,18,.55)}
#vtimer .fg{stroke:rgb(var(--acc));stroke-linecap:round;stroke-dasharray:100;transition:stroke-dashoffset 1s linear,stroke .3s;filter:drop-shadow(0 0 6px rgba(var(--acc),.7))}
#vtimer b{position:relative;font-weight:900;font-size:clamp(28px,3vw,42px);line-height:1;color:#fff;text-shadow:0 0 18px rgba(var(--acc),.6)}
#vtimer small{position:absolute;bottom:13%;font-size:11px;font-weight:800;color:var(--mute);letter-spacing:.1em}
#vtimer.low .fg{stroke:#ff4d6d;filter:drop-shadow(0 0 8px rgba(255,77,109,.8))}
#vtimer.low b{color:#ff8fa3;animation:vtpulse 1s infinite}
@keyframes vtpulse{50%{transform:scale(1.15)}}
.pmid:has(#vtimer:not(.hidden)) #prompt,.pmid:has(#vtimer:not(.hidden)) #answer{padding-right:clamp(84px,9vw,116px)}
"""
i = s.rindex('</style>'); s = s[:i] + css + s[i:]
open(p, 'w', encoding='utf-8').write(s); print('ok', p)
