# Juontaja pelaa chatin kautta samalla tavalla kuin muut (Ilari 2026-12-18), kaikilla kanavilla ja molemmissa peleissä.
# Kanavan omistajan viestit (kirjautumistunnus == yhdistetty kanava) ohjataan juontajan vastaukseksi:
#   a–d / 1–4, vuosiluku tai luku, järjestys (bdac), Arvaa artikkeli -arvaus. Aihe- ja kilpajuoksuäänestys kuten muilla.
# Juontaja näkyy "vastannut"-laskurissa ja nimilistassa, äänten laskennassa (kuten ennenkin) ja saa pisteet ja juomat.
# Ajetaan apply_abcd.py:n jälkeen: python3 apply_hostchat.py biisivisa.html wikivisa.html [wiki_game.js]
import sys, os

HOSTCHAT_BV = r'''
// juontaja vastaa chattiin kuten muut: lasketaan juontajan vastaukseksi (näppäimet 1–4 toimivat edelleen)
function hostChat(raw) {
  const m = raw.toLowerCase().match(/^!?([abcd1234])(?![\w])/); if (!m) return;
  const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1;
  if (!['vote', 'grace'].includes(S.phase) || S.host !== null || i >= S.opts.length) return;
  S.host = i; S.hostT = (performance.now() - S.voteStart) / 1000;
  $('lock').textContent = '✓ Juontajan vastaus lukittu (chat)'; $('lock').classList.add('on'); drawVoters();
}
'''

HOSTCHAT_WV = r'''
// juontaja vastaa chattiin kuten muut: kaikki vastausmuodot lasketaan juontajan vastaukseksi (näppäimet toimivat edelleen)
function hostChat(raw) {
  const q = S.q, t = raw.trim(), lt = t.toLowerCase();
  if (!q || !['read', 'vote', 'grace'].includes(S.phase) || S.host !== null || rushOver()) return;
  const now = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000;
  const lock = (v, txt) => { S.host = v; S.hostT = now; $('lock').textContent = '✓ ' + txt + ' (chat)'; $('lock').classList.add('on'); drawVoters(); };
  if (q.kind === 'abc') { const m = lt.match(/^!?([abcd1234])(?![\w])/); if (!m) return; const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i < q.opts.length) lock(i, 'Juontajan vastaus lukittu'); return; }
  if (q.kind === 'year') {
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return; }
    else { const ym = t.match(/(?:^|[^\d])(\d{1,4})(?!\d)\s*(eaa|ekr|bc|eKr)?/i); if (!ym || (!ym[2] && ym[1].length < 3)) return; y = +ym[1] * (ym[2] ? -1 : 1); }
    S.hostY = String(y); lock(y, `Juontajan ${q.num ? 'luku' : 'vuosi'} lukittu (piilossa)`); return;
  }
  if (q.kind === 'order') { const m = lt.replace(/[\s,\-]/g, '').match(/^!?([abcd]{4})$/); if (!m || new Set(m[1]).size < 4) return; S.hostY = m[1]; lock(m[1], 'Juontajan järjestys lukittu (piilossa)'); return; }
  if (q.kind === 'free') { if (q.alts.some(a => fuzzy(t.replace(/^!/, ''), a))) { S.hostOk = true; S.hostChatOk = true; lock(1, `Juontaja arvasi oikein chatissa (${now.toFixed(1)} s)`); sfx('ok'); } return; }
}
'''

DRAW_OLD = """function drawVoters() {
  $('vcount').textContent = S.votes.size + ' vastannut';
  $('voters').innerHTML = [...S.votes.values()].slice(-40).map(v => `<span>${esc(v.name)}</span>`).join('');
}"""
DRAW_NEW = """function drawVoters() { // juontaja lasketaan mukaan, kun hän on lukinnut vastauksensa (näppäimillä tai chattiin)
  const h = S.host !== null && S.host !== undefined;
  $('vcount').textContent = (S.votes.size + (h ? 1 : 0)) + ' vastannut';
  $('voters').innerHTML = (h ? `<span class="hostv">${esc(hostName())}</span>` : '') + [...S.votes.values()].slice(-40).map(v => `<span>${esc(v.name)}</span>`).join('');
}"""
CSS = "#voters .hostv{background:var(--cy);color:#04121a;font-weight:800}\n</style>"

def patch(path):
    t = open(path, encoding='utf-8').read()
    base = os.path.basename(path)
    if 'function hostChat(' in t: print(path, 'on jo päivitetty'); return
    def rep(old, new, need=1):
        nonlocal t
        n = t.count(old)
        if need is not None and n != need: raise SystemExit(f'{path}: {n}x (odotettiin {need}): {old[:90]}')
        t = t.replace(old, new)
    if base == 'wiki_game.js':  # Wiki-visan lähde: vain tässä tiedostossa olevat kohdat
        rep(DRAW_OLD, DRAW_NEW)
        rep("  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on');\n}", "  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on'); drawVoters();\n}" + HOSTCHAT_WV)
        rep("later(() => { if (S.host !== null) { S.phase = 'judge'", "later(() => { if (S.host !== null && !S.hostChatOk) { S.phase = 'judge'")
        rep("S.firstOk = null; S.hostOk = null;", "S.firstOk = null; S.hostOk = null; S.hostChatOk = false;")
        open(path, 'w', encoding='utf-8').write(t); print(path, 'ok'); return
    wiki = base.startswith('wikivisa')
    rep(DRAW_OLD, DRAW_NEW)
    rep("</style>", CSS, None)
    rep("  if (S.channel && user === S.channel) { const hm = text.trim().toLowerCase().match(/^!?([abcd1234])(?![\\w])/); if (hm) hostLock('abcd'.includes(hm[1]) ? 'abcd'.indexOf(hm[1]) : +hm[1] - 1); return; } // juontaja vastaa näppäimillä tai chattiin",
        "  if (hostU && !['gvote', 'rvote'].includes(S.phase)) { hostChat(raw); return; } // juontaja: chattivastaus = juontajan vastaus; aihe- ja kilpajuoksuäänestys kuten muilla")
    if wiki:
        rep("  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on');\n}", "  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on'); drawVoters();\n}" + HOSTCHAT_WV)
        rep("later(() => { if (S.host !== null) { S.phase = 'judge'", "later(() => { if (S.host !== null && !S.hostChatOk) { S.phase = 'judge'")
        rep("S.firstOk = null; S.hostOk = null;", "S.firstOk = null; S.hostOk = null; S.hostChatOk = false;")
        rep("if (hostWikiKey(e.key) || hostYearKey(e.key)) { e.preventDefault(); return; }", "if (hostWikiKey(e.key) || hostYearKey(e.key)) { e.preventDefault(); drawVoters(); return; }")
    else:
        rep("  S.host = i; S.hostT = (performance.now() - S.voteStart) / 1000;\n  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on');\n}",
            "  S.host = i; S.hostT = (performance.now() - S.voteStart) / 1000;\n  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on'); drawVoters();\n}" + HOSTCHAT_BV)
    open(path, 'w', encoding='utf-8').write(t); print(path, 'ok')

for p in sys.argv[1:]: patch(p)
