# Neljä vaihtoehtoa A–D molempiin peleihin (Ilari 2026-12-18: aina neljä, ei asetusta) + Biisivisan uudet harhautukset.
# Ajetaan valmiille tiedostoille: python3 apply_abcd.py biisivisa.html wikivisa.html
# Muuttaa vain vastausvaihtoehtojen määrään liittyvät kohdat. Genreäänestys (1/2/3) ja kilpajuoksu pysyvät ennallaan.
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))

def patch(path):
    t = open(path, encoding='utf-8').read()
    wiki = 'wikivisa' in os.path.basename(path)
    def rep(old, new, need=1):
        nonlocal t
        n = t.count(old)
        if need is not None and n != need: raise SystemExit(f'{path}: {n}x (odotettiin {need}): {old[:90]}')
        t = t.replace(old, new)
    if "'ABCD'[S.correct]" in t and 'abcd1234' in t: print(path, 'on jo päivitetty'); return  # (ajettu jo)
    # chat-vastaukset: a–d tai 1–4
    rep("const m = t.match(/^!?([abc123])(?![\\w])/); if (!m || S.votes.has(user)) return;", "const m = t.match(/^!?([abcd1234])(?![\\w])/); if (!m || S.votes.has(user)) return;")
    if wiki: rep("const i = 'abc'.includes(m[1]) ? 'abc'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.q?.opts?.length || 3)) return;", "const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.q?.opts?.length || 4)) return;")
    else: rep("const i = 'abc'.includes(m[1]) ? 'abc'.indexOf(m[1]) : +m[1] - 1;", "const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.opts?.length || 4)) return;")
    # testibotit
    if wiki: rep("shuffle([...Array(S.q?.opts?.length || 3).keys()].filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abc'[i]);", "shuffle([...Array(S.q?.opts?.length || 4).keys()].filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abcd'[i]);")
    else: rep("shuffle([0, 1, 2].filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abc'[i]);", "shuffle(S.opts.map((_, x) => x).filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abcd'[i]);")
    # kirjaimet
    t = t.replace("'ABC'[", "'ABCD'[")
    # juontajan näppäimet 1–4
    rep("else if (['1', '2', '3'].includes(e.key)) hostLock(+e.key - 1);", "else if (['1', '2', '3', '4'].includes(e.key)) hostLock(+e.key - 1);")
    if not wiki: rep("  if (S.phase !== 'vote' || S.host !== null) return;\n  S.host = i;", "  if (S.phase !== 'vote' || S.host !== null || i >= S.opts.length) return;\n  S.host = i;")
    # tulokset ja paljastus: vaihtoehtojen määrän mukaan
    rep("  const cols = [[], [], []];", "  const cols = S.opts.map(() => []);")
    rep("const counts = [0, 0, 0]; S.votes.forEach(v => counts[v.i]++);", "const counts = S.opts.map(() => 0); S.votes.forEach(v => counts[v.i]++);", None)
    rep("const c = [0, 0, 0]; votes.forEach(v => c[v.i]++);", "const c = S.opts.map(() => 0); votes.forEach(v => c[v.i]++);")
    rep("const wrongIdx = shuffle([0, 1, 2].filter(i => i !== S.correct));", "const wrongIdx = shuffle(S.opts.map((_, i) => i).filter(i => i !== S.correct));", None)
    rep("[0, 1, 2].forEach(i => { const p = R.n ?", "S.opts.forEach((_, i) => { const p = R.n ?", None)
    # äänten laskennan sarakkeet: 4 rinnakkain, kapeassa ikkunassa 2 × 2
    rep(".tcols{width:min(1400px,100%);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:start}",
        ".tcols{width:min(1400px,100%);display:grid;grid-template-columns:repeat(var(--tc,4),minmax(0,1fr));gap:14px;align-items:start}\n@media(max-width:1000px){.tcols.c4{grid-template-columns:repeat(2,minmax(0,1fr))}}\n#opts{gap:10px}#opts .opt{padding-top:10px;padding-bottom:10px}")
    rep('<div class="tcols">${S.opts.map(', '<div class="tcols c${S.opts.length}" style="--tc:${S.opts.length}">${S.opts.map(')
    if not wiki: rep("addEventListener('resize', () => { if (S.tvSlot && document.contains(S.tvSlot)) tvTo(S.tvSlot); });", "addEventListener('resize', () => { if (S.tvSlot && document.contains(S.tvSlot)) tvTo(S.tvSlot); });\naddEventListener('scroll', () => { if (S.tvSlot && document.contains(S.tvSlot)) tvTo(S.tvSlot); }, true); // 2 × 2 -laskennassa kapea näkymä voi vierittyä: video seuraa paikkaansa")
    # lukitut paikat ennen äänestystä (Biisivisa)
    if not wiki: rep("$('opts').innerHTML = [39, 48, 32].map(", "$('opts').innerHTML = [39, 48, 32, 44].map(")
    # neljä vaihtoehtoa mahtuu: hieman tiiviimmät kortit
    # ohjetekstit
    rep('<div class="ch-r"><code>a · b · c</code>', '<div class="ch-r"><code>a · b · c · d</code>')
    if wiki: rep("ex = k(...'abc'.slice(0, n));", "ex = k(...'abcd'.slice(0, n));"); rep("""`Vastaa chattiin ${q.opts.length > 2 ? 'a, b tai c' : 'a tai b'}.`""", """`Vastaa chattiin ${q.opts.length > 3 ? 'a, b, c tai d' : q.opts.length > 2 ? 'a, b tai c' : 'a tai b'}.`""", None)
    else: rep("'Vastaa chattiin a, b tai c.'", "'Vastaa chattiin a, b, c tai d.'")
    t = t.replace('A, B ja C ovat kaikki', 'A, B, C ja D ovat kaikki').replace('kirjaimet A, B ja C, muu', 'kirjaimet A, B, C ja D, muu')
    t = re.sub(r'chat vastaa A, B tai C', 'chat vastaa A, B, C tai D', t)
    # juontaja (kanavan omistaja) voi vastata myös chattiin a–d / 1–4: lasketaan juontajan vastaukseksi kuten näppäimet 1–4
    # (Ilari 2026-12-18: ilaris-kanavalla juontajan chattivastausta ei tunnistettu; koskee kaikkia kanavia)
    rep("  if (S.channel && user === S.channel) return; // juontaja vastaa näppäimillä",
        "  if (S.channel && user === S.channel) { const hm = text.trim().toLowerCase().match(/^!?([abcd1234])(?![\\w])/); if (hm) hostLock('abcd'.includes(hm[1]) ? 'abcd'.indexOf(hm[1]) : +hm[1] - 1); return; } // juontaja vastaa näppäimillä tai chattiin")
    # alkuvalikko (index.html): yläpalkkiin Valikko-nappi ja viimeksi pelattu peli muistiin
    rep("""  const GAMES = [['biisivisa.html', 'Biisivisa'], ['wikivisa.html', 'Wiki-visa']];\n  const here = (location.pathname.split('/').pop() || 'biisivisa.html').toLowerCase();""",
        """  const GAMES = [['index.html', 'Valikko'], ['biisivisa.html', 'Biisivisa'], ['wikivisa.html', 'Wiki-visa']]; // Valikko = alkuvalikko (index.html)\n  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();\n  if (here !== 'index.html') try { localStorage.setItem('joma_viimeisin_peli', here); } catch {}""")
    if not wiki:  # uudet harhautukset
        a = t.index('// väärät vaihtoehdot: noin 30 eri harhautustapaa.'); b = t.index('\n\n\n/* ---------- !drink')
        t = t[:a] + open(os.path.join(HERE, '..', 'harhautus4.js'), encoding='utf-8').read().rstrip('\n') + t[b:]
    open(path, 'w', encoding='utf-8').write(t); print(path, 'ok')

for p in sys.argv[1:]: patch(p)
