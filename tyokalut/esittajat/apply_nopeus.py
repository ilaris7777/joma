# Biisivisa (Ilari 2026-12-19): vastaaminen jo biisin soidessa, vaihtoehdot esiin vähitellen,
# nopeuspisteet ja esittäjämoodi. Käyttö: python3 apply_nopeus.py tiedosto1 [tiedosto2 ...]
# Jokainen korvaus tehdään täsmälleen kerran jossakin annetuista tiedostoista.
import sys, pathlib
files = [pathlib.Path(p) for p in sys.argv[1:]]
txt = {f: f.read_text(encoding='utf-8') for f in files}
def rep(old, new, count=1):
    hits = [f for f in files if old in txt[f]]
    assert len(hits) == 1 and txt[hits[0]].count(old) == count, ('anchor', old[:80], [str(h) for h in hits])
    txt[hits[0]] = txt[hits[0]].replace(old, new)

# --- vakiot ja tila ---
rep("const MIN_LISTEN = 30, AUTO_STOP = 60, FADE_S = 5, BG_VOL = 14;",
    "const MIN_LISTEN = 30, AUTO_STOP = 60, FADE_S = 5, BG_VOL = 14;\n"
    "// NOPEUS (Ilari 2026-12-19): vastaaminen alkaa jo biisin soidessa. Ensimmäinen vaihtoehto näkyy OPEN_AT s kuuntelun jälkeen,\n"
    "// sitten yksi joka OPEN_STEP s. Oikeasta vastauksesta 100 p + nopeusbonus (max SPEED_MAX), joka hupenee SPEED_S sekunnissa.\n"
    "const OPEN_AT = 5, OPEN_STEP = 2.5, SPEED_MAX = 200, SPEED_S = 45;\n"
    "let MODE = (() => { try { return localStorage.getItem('joma_bv_moodi') === 'esittaja' ? 'esittaja' : 'biisi'; } catch { return 'biisi'; } })();\n"
    "const isArt = () => MODE === 'esittaja';\n"
    "const VOTING = ['listen', 'fade', 'vote', 'grace'];\n"
    "const canVote = () => VOTING.includes(S.phase) && (S.shown || 0) > 0;")

# --- pisteet nopeuden mukaan (t = sekunnit ensimmäisen vaihtoehdon ilmestymisestä; striimin viive vähennetään, koska katsojat näkevät kaiken myöhässä) ---
rep("const pts = t => 100 + Math.round(50 * Math.max(0, 1 - t / VOTE_S));",
    "const pts = t => 100 + Math.round(SPEED_MAX * Math.max(0, 1 - Math.max(0, t - streamDelay()) / SPEED_S));\n"
    "const fmtT = t => (Math.round(t * 10) / 10).toFixed(1).replace('.', ',') + ' s';")

# --- biisin lataus: oikea vastaus ja harhautukset moodin mukaan ---
rep("const opts = shuffle([disp(s), ...pickDecoys(s)]); S.opts = opts; S.correct = opts.indexOf(disp(s));",
    "const right = isArt() ? mainA(s.a) : disp(s); const opts = shuffle([right, ...(isArt() ? artistDecoys(s) : pickDecoys(s))]); S.opts = opts; S.correct = opts.indexOf(right); S.shown = 0; S.voteStart = null; S.hostT = null;")
rep("setP('Kuuntele', 'Tunnistatko biisin?', 'Kuuntele tarkkaan. Äänestys aukeaa, kun juontaja painaa STOP.');",
    "setP('Kuuntele', isArt() ? 'Kuka esittää?' : 'Tunnistatko biisin?', 'Vaihtoehdot tulevat esiin biisin aikana. Vastaa heti kun tiedät: nopeampi oikea vastaus = enemmän pisteitä.');")
rep("""<div class="kick">${esc($('gname').textContent)}</div><h2 class="${final ? 'fin' : ''}">""",
    """<div class="kick">${esc($('gname').textContent)}${isArt() ? ' · Arvaa esittäjä' : ''}</div><h2 class="${final ? 'fin' : ''}">""")

# --- vaihtoehdot esiin yksi kerrallaan kuuntelun aikana ---
rep("  if (S.listened >= AUTO_STOP) stop(false); // JOUHEVA",
    "  while (S.shown < S.opts.length && S.listened >= OPEN_AT + S.shown * OPEN_STEP) showOpt(S.shown);\n"
    "  if (S.listened >= AUTO_STOP) stop(false); // JOUHEVA")
rep("function stop(ended) {",
    """function showOpt(i) { // NOPEUS: yksi vaihtoehto lisää näkyviin; ensimmäisestä alkaa vastausaika ja nopeuslaskenta
  if (i < S.shown || i >= S.opts.length) return;
  if (S.shown === 0) { S.voteStart = performance.now(); bots('vote');
    $('lock').textContent = 'Juontaja: vastaa chattiin a–d (tai näppäimet 1–4)'; $('lock').classList.remove('on');
    if (S.phase === 'listen') setP('Vastaa nyt', isArt() ? 'Kuka esittää?' : 'Mikä biisi soi?', 'Vastaa chattiin a, b, c tai d heti kun tiedät. Mitä nopeammin oikein, sitä enemmän pisteitä!'); }
  S.shown = i + 1;
  const el = $('opts').children[i], o = S.opts[i];
  if (el) { el.outerHTML = `<div class="opt pop"><div class="fill"></div><div class="l">${'ABCD'[i]}</div><span>${esc(o)}</span><span class="pct"></span></div>`; }
  sfx('tick'); drawVoters();
}
function stop(ended) {""")
# vote(): ei nollata ääniä eikä juontajan vastausta, kaikki vaihtoehdot näkyviin, ei uudelleenpiirtoa
rep("""  S.phase = 'vote'; S.voteStart = performance.now(); S.host = null;
  setP('Äänestys käynnissä', 'Tunnistitko biisin?', 'Vastaa chattiin a, b, c tai d.');
  $('opts').innerHTML = S.opts.map((o, i) => `<div class="opt" style="animation-delay:${i * .45}s"><div class="fill"></div><div class="l">${'ABCD'[i]}</div><span>${esc(o)}</span><span class="pct"></span></div>`).join('');
  $('lock').textContent = 'Juontaja: vastaa chattiin a–d (tai näppäimet 1–4)'; $('lock').classList.remove('on');
  drawVoters(); bots('vote');""",
"""  S.phase = 'vote'; while (S.shown < S.opts.length) showOpt(S.shown);
  setP('Äänestys käynnissä', isArt() ? 'Kuka esitti?' : 'Tunnistitko biisin?', 'Viimeiset hetket vastata: a, b, c tai d.');
  drawVoters();""")

# --- vastaukset chatista ja näppäimistä: kelpaavat heti kun vaihtoehto näkyy ---
rep("  if (S.phase !== 'vote' || S.host !== null || i >= S.opts.length) return;\n  S.host = i;",
    "  if (!canVote() || S.host !== null || i >= S.shown) return;\n  S.host = i;")
rep("""  if (!['vote', 'grace'].includes(S.phase)) return JNO('juontaja: ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'fade', 'countdown'].includes(S.phase) ? ', vaihtoehdot tulevat STOPin jälkeen' : ''));""",
    """  if (!canVote()) return JNO('juontaja: ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'countdown', 'intro'].includes(S.phase) ? ', vaihtoehdot tulevat ' + OPEN_AT + ' s kohdalla' : ''));""")
rep("""  if (i >= S.opts.length) return JNO('juontaja: vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');""",
    """  if (i >= S.opts.length) return JNO('juontaja: vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');
  if (i >= S.shown) return JNO('juontaja: vaihtoehto ' + 'ABCD'[i] + ' ei ole vielä näkyvissä');""")
rep("""  if (S.phase !== 'vote' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'fade', 'countdown'].includes(S.phase) ? ': vaihtoehdot eivät ole vielä näkyvissä' : ''));""",
    """  if (!canVote()) return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'countdown', 'intro'].includes(S.phase) ? ': vaihtoehdot eivät ole vielä näkyvissä' : ''));""")
rep("""const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.opts?.length || 4)) return JNO('vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');""",
    """const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.opts?.length || 4)) return JNO('vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');
  if (i >= S.shown) return JNO('vaihtoehto ' + 'ABCD'[i] + ' ei ole vielä näkyvissä');""")
# botit (testit) vastaavat vain näkyviin vaihtoehtoihin
rep("""const i = ok ? S.correct : shuffle(S.opts.map((_, x) => x).filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abcd'[i]);""",
    """const i = ok ? S.correct : shuffle(S.opts.map((_, x) => x).filter(x => x !== S.correct))[0]; if (i >= S.shown && S.phase === 'listen') return later(() => onChat('b_' + b, b, 'abcd'[i]), (OPEN_STEP * 4 + 1) * 1000); onChat('b_' + b, b, 'abcd'[i]);""")

# --- laskenta: nimen viereen vastausaika, paljastuksessa nopein oikea ---
rep("""[...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).forEach(([u, v]) => cols[v.i].push({ u, name: v.name }));
  if (S.host !== null) cols[S.host].unshift({ u: '__host', name: hostName(), host: 1 });""",
    """[...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).forEach(([u, v]) => cols[v.i].push({ u, name: v.name, t: v.t }));
  if (S.host !== null) cols[S.host].unshift({ u: '__host', name: hostName(), host: 1, t: S.hostT });""")
rep("""`<span class="chip ${p.host ? 'host' : ''}" data-u="${esc(p.u)}">${p.host ? '🎙 ' : ''}${esc(p.name)}</span>`""",
    """`<span class="chip ${p.host ? 'host' : ''}" data-u="${esc(p.u)}">${p.host ? '🎙 ' : ''}${esc(p.name)}${p.t != null ? ` <small class="ct">${fmtT(p.t)}</small>` : ''}</span>`""")
rep("""  record(rows);
  S.drinkers = { wrong, host: !hostOk, hostNone: S.host === null, bonus, final };""",
    """  record(rows);
  const fast = [...S.votes.values()].filter(v => v.i === S.correct).map(v => ({ name: v.name, t: v.t }));
  if (hostOk && S.hostT != null) fast.push({ name: hostName(), t: S.hostT });
  fast.sort((a, b) => a.t - b.t); S.fast = fast.slice(0, 3).map(f => ({ ...f, p: pts(f.t) }));
  S.drinkers = { wrong, host: !hostOk, hostNone: S.host === null, bonus, final };""")
rep("""    revealStage(R); later(() => tvTo($('tvSlot')), 300);""",
    """    if (S.fast?.length) $('tsub').insertAdjacentHTML('beforeend', `<div class="fastest">⚡ Nopeimmat oikein: ${S.fast.map((f, k) => `<b>${esc(f.name)}</b> ${fmtT(f.t)} <span>+${f.p} p</span>`).join(' · ')}</div>`);
    revealStage(R); later(() => tvTo($('tvSlot')), 300);""")
rep("""  setP('Oikea vastaus', S.song.t, S.song.a.split(' ft. ')[0] + (S.song.y ? ' · ' + S.song.y : '') + ' · oikea vastaus oli ' + 'ABCD'[S.correct] + '.');""",
    """  setP('Oikea vastaus', isArt() ? S.song.a.split(' ft. ')[0] : S.song.t, (isArt() ? S.song.t : S.song.a.split(' ft. ')[0]) + (S.song.y ? ' · ' + S.song.y : '') + ' · oikea vastaus oli ' + 'ABCD'[S.correct] + '.');""")
rep("""const PIC = { 'Kuuntele': 'headphones',""", """const PIC = { 'Vastaa nyt': 'chat', 'Kuuntele': 'headphones',""")

# --- moodivalinta aloitusruudulle ---
rep("""    <button id="startBtn" class="cta">""",
    """    <div class="modepick" id="modePick"><span>Arvataan</span><button type="button" data-m="biisi">Biisi</button><button type="button" data-m="esittaja">Vain esittäjä</button></div>
    <button id="startBtn" class="cta">""")
rep("""function setSum() {""",
    """function drawMode() { document.querySelectorAll('#modePick button').forEach(b => b.classList.toggle('on', b.dataset.m === MODE)); }
document.querySelectorAll('#modePick button').forEach(b => b.addEventListener('click', () => { MODE = b.dataset.m; try { localStorage.setItem('joma_bv_moodi', MODE); } catch {} drawMode(); }));
drawMode();
function setSum() {""")
rep("""<div class="ch-r"><code>a · b · c · d</code><span>Vastaa, kun äänestys on auki</span></div>""",
    """<div class="ch-r"><code>a · b · c · d</code><span>Vastaa jo biisin soidessa: nopein oikea saa eniten pisteitä</span></div>""")
open_css = """.modepick{display:flex;align-items:center;gap:8px;margin:12px 0 0;flex-wrap:wrap}
.modepick>span{font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.75;margin-right:4px}
.modepick button{flex:1;min-width:120px;padding:9px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:inherit;font:inherit;font-weight:800;cursor:pointer}
.modepick button.on{background:var(--grad);color:#04121a;border-color:transparent;box-shadow:0 0 18px rgba(var(--acc),.35)}
.opt.pop{animation:optPop .55s cubic-bezier(.2,.9,.25,1.2) both}
@keyframes optPop{from{opacity:0;transform:translateY(14px) scale(.94)}to{opacity:1;transform:none}}
.chip .ct{opacity:.7;font-weight:600;font-size:.8em;margin-left:4px}
.fastest{margin-top:8px;font-weight:700;font-size:clamp(14px,1.5vw,19px)}
.fastest span{color:var(--ok,#5dff9a);font-weight:900}
"""
# tyylit: lisätään css/biisivisa.css:n loppuun (tehty kerran käsin)
for f in files: f.write_text(txt[f], encoding='utf-8')
print('ok')
