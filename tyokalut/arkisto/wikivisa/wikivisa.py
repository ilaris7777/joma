# Biisivisa (valmis biisivisa.html ilman biisilistaa) -> Wiki-visa. Ajetaan: python3 wikivisa.py
# Sama runko: Twitch-chat, juontajan napit, äänten laskenta, Baari-70-pöytä, !juoma, !juotu, tilastot, erityismaininnat, Nirmo.
# Vaihdetaan: YouTube -> Wikidata-kysymykset, genret -> aiheet, kuuntelu -> kysymyksen luku, paljastus -> Wikipedia-kortti.
import re, json, sys
SRC = '/tmp/wv/src.html'; DST = '/tmp/wv/out/wikivisa.html'; T = '/tmp/wvs/'
t = open(SRC, encoding='utf-8').read()
def rep(old, new, count=1):
    global t
    n = t.count(old)
    assert n == count, (n, old[:100])
    t = t.replace(old, new)
def block(start, end, new):  # korvaa alku-merkkijonosta loppu-merkkijonoon (loppu jää)
    global t
    a = t.index(start); b = t.index(end, a)
    assert t.count(start) == 1, start
    t = t[:a] + new + t[b:]
def func(name, new):  # korvaa ylätason funktion seuraavaan sarakkeessa 0 alkavaan riviin asti
    global t
    m = re.search(r'^(async )?function ' + re.escape(name) + r'\(', t, re.M); assert m, name
    a = m.start(); b = re.compile(r'^\S', re.M).search(t, t.index('\n', a) + 1)
    while t[b.start():b.start() + 1] == '}': b = re.compile(r'^\S', re.M).search(t, b.start() + 1)
    t = t[:a] + new.rstrip('\n') + '\n' + t[b.start():]

# ---------- head ----------
rep('<title>Biisivisa</title>', '<title>Wiki-visa</title>')
t = re.sub(r'<meta name="claude:search" content="[^"]*">', '<meta name="claude:search" content="Wiki-visa on Twitch-striimiin tehty tietovisa ja juomapeli. Kysymykset luodaan Wikidatan faktoista joka pelissä uudelleen, chat vastaa A, B tai C, ja väärin vastanneet siirtyvät baaripöytään.">', t, count=1)
rep('</style>', open(T + 'wiki.css', encoding='utf-8').read() + '\n</style>')

# ---------- HTML: kanavan valinta ----------
rep('<div id="fileWarn" class="warn hidden">Avaa peli Kaynnista.bat-tiedostolla. Suoraan tiedostosta avattuna YouTube ei soita kappaleita.</div>', '')
rep("if (location.protocol === 'file:') $('fileWarn').classList.remove('hidden');\n", '')
rep('<div class="art"><img src="kuvat/mikki.webp" alt=""></div>', '<div class="art"><img src="kuvat/wiki/tietokirja.webp" alt=""></div>')
# ---------- HTML: aiheen valinta ----------
rep('<div class="logo"><span class="wv"><i></i><i></i><i></i><i></i><i></i></span>Biisivisa</div>\n      <button id="fsBtn"', '<div class="logo"><span class="wlogo">W</span>Wiki-visa</div>\n      <button id="fsBtn"')
rep('<div class="glabel"><span class="wv sm"><i></i><i></i><i></i><i></i><i></i></span><span class="kick" id="gidx"></span></div>\n      <h1 id="gtitle"></h1>',
    '<div class="glabel"><span class="wv sm"><i></i><i></i><i></i><i></i><i></i></span><span class="kick" id="gidx"></span></div>\n      <h1 id="gtitle"></h1>\n      <p id="gdesc"></p>')
rep('<div class="ch-r"><code>a · b · c</code><span>Vastaa, kun äänestys on auki</span></div>',
    '<div class="ch-r"><code>a · b · c</code><span>Vastaa, kun äänestys on auki</span></div>\n        <div class="ch-r"><code>1987</code><span>Vuosilukuarvauksessa vuosi suoraan chattiin</span></div>\n        <div class="ch-r"><code>!1 · !2 · !3</code><span>Aiheäänestys ja kilpajuoksun linkit</span></div>\n        <div class="ch-r"><code>bdac</code><span>Järjestä-kierroksessa kirjaimet oikeaan järjestykseen</span></div>\n        <div class="ch-r"><code>vastaus</code><span>Arvaa artikkeli: kirjoita nimi chattiin, monta yritystä</span></div>\n        <div class="ch-r"><code>!tuplaa · !piilota · !kiire</code><span>Chatin sabotaasi, maksetaan chatin pankista</span></div>')
rep('<h2>Valitse genre</h2>', '<h2>Valitse aihe</h2>')
rep('aria-label="Edellinen genre" title="Edellinen genre (←)"', 'aria-label="Edellinen aihe" title="Edellinen aihe (←)"')
rep('aria-label="Seuraava genre" title="Seuraava genre (→)"', 'aria-label="Seuraava aihe" title="Seuraava aihe (→)"')
# ---------- HTML: peli ----------
block('<div id="media">', '<div id="side">', '''<div id="media">
    <div class="bgA"></div><div class="shade"></div>
    <div id="cover">
      <div class="chead"><div class="logo"><span class="wlogo">W</span>Wiki-visa</div><span class="kick" id="qtype"></span><div class="jtop" data-games="0"></div></div>
      <div id="disc"><div id="discIn"><canvas id="vis"></canvas><div id="emblem"></div></div></div>
      <div id="qpic" class="hidden"><img id="qimg" alt=""></div>
      <div id="clues" class="hidden"></div>
      <div id="lause" class="hidden"></div>
      <div id="qmap" class="hidden"></div>
      <div id="fact" class="hidden"></div>
      <div class="tline"><span id="gname"></span><span id="pos"></span></div>
    </div>
  </div>
  ''')
rep('<button id="quitBtn"><svg class="ic"><use href="#back"/></svg><span>Genret</span></button><span class="kick" id="qnum"></span>', '<button id="quitBtn"><svg class="ic"><use href="#back"/></svg><span>Aiheet</span></button><span class="kick" id="qnum"></span><span id="sabo" class="hidden"></span>')
rep('<h2 id="prompt">Kuuntele…</h2>', '<h2 id="prompt">Kysymys tulee…</h2>')
rep('<div id="opts"></div>', '<div id="afmt" class="hidden"></div>\n      <div id="opts"></div>')
rep('''        <button id="stopBtn" class="hidden"><svg class="ic"><use href="#stop"/></svg>STOP <kbd>välilyönti</kbd></button>\n''', '')
# ---------- HTML: asetukset ----------
rep('<h3><svg class="ic"><use href="#music"/></svg>Peli</h3>', '<h3><svg class="ic"><use href="#wiki"/></svg>Peli</h3>')
rep('<label>Kysymyksiä <select id="count"><option>5</option><option selected>10</option><option>12</option></select></label>',
    '<label>Kysymyksiä <select id="count"><option>5</option><option>10</option><option selected>15</option><option>20</option></select></label>\n'
    '        <label>Vaikeus <select id="pDiff"><option value="1">Helppo (tunnetuimmat aiheet)</option><option value="2">Normaali</option><option value="3">Vaikea (kaikki aiheet)</option></select></label>\n'
    '        <label>Vastausaika <select id="voteS"><option value="15">15 s</option><option value="20" selected>20 s</option><option value="25">25 s</option><option value="30">30 s</option></select></label>\n'
    '        <label>Erikoiskierrokset <input type="checkbox" id="pSpecial" role="switch"></label>\n'
    '        <label>Erikoiskierros joka <select id="pSpFreq"><option value="3">3. kysymys</option><option value="4">4. kysymys</option><option value="5">5. kysymys</option></select></label>\n'
    '        <label>Chatin sabotaasi (!tuplaa, !piilota, !kiire) <input type="checkbox" id="pSabo" role="switch"></label>\n'
    '        <label>Taustabiitti äänestykseen ja juomiseen <input type="checkbox" id="pBeat" role="switch"></label>\n'
    '        <label>Biitin voimakkuus <select id="pBeatVol"><option value="15">Hiljainen</option><option value="35">Normaali</option><option value="60">Kova</option></select></label>')
rep('Striimin viive pitää äänestyksen auki vielä hetken ajastimen jälkeen.', 'Erikoiskierrokset: vuosilukuarvaus, Kuka olen?, suosiotaisto, Mihin lause kuuluu, Järjestä, Valhe joukossa, Kartta-arvaus, Kuvan zoomaus, Lähimmäs, Yhteinen nimittäjä, Arvaa artikkeli ja Wiki-kilpajuoksu. Oikeat vastaukset kerryttävät chatin pankkia, jolla chat voi sabotoida juontajaa. Striimin viive pitää äänestyksen auki vielä hetken ajastimen jälkeen.')
rep('<img src="kuvat/kuulokkeet.webp" alt="">\n    <h2 id="setTitle">', '<img src="kuvat/wiki/tietokirja.webp" alt="">\n    <h2 id="setTitle">')
rep('src="kuvat/pokaali.webp"', 'src="kuvat/wiki/pokaali.webp"')
# lisäkuvakkeet
rep('<symbol id="glass" viewBox="0 0 24 24">', open(T + 'wiki_icons.svg', encoding='utf-8').read() + '\n<symbol id="glass" viewBox="0 0 24 24">')

# ---------- skripti: data ja generaattori ----------
W = json.load(open('/tmp/wv/wiki.json', encoding='utf-8'))
rep('<script>\n/* Baari/juomat.js */', '<script>\nglobalThis.WIKI = /*WIKI*/' + json.dumps(W, ensure_ascii=False, separators=(',', ':')) + ';\n' + open(T + 'wiki_q.js', encoding='utf-8').read() + '\nconst WORLD = ' + json.dumps(open(T + 'worldpath.txt').read().strip()) + ';\n' + '\n</script>\n<script>\n/* Baari/juomat.js */')
# vakiot: genret -> aiheet
a = t.index('const SONGS = [];'); b = t.index("const th = g => THEMES[g] || THEMES['EDM'];")
t = t[:a] + '''const STREAMERS = ['ilaris', 'omaquu', 'nirmo'];
const MIX = 'Sekalainen', CHATVOTE = 'Chat äänestää';
const TOPICS = WQ.TOPICS; const GENRES = TOPICS.filter(x => x !== MIX);
// aiheiden teemat: korostusväri, toinen valo, paneelin sävy, otsikkotyyli (Baari-70:n tyylit), kuvake, kuvaus
const THEMES = {
  'Sekalainen': { f: 'mix', a: '#50eedc', l: '#ffae56', k: '#071d21', s: 'pop', z: 110, i: 'dice', d: 'Kaikkea kaikista aiheista. Joka kysymys eri aiheesta.' },
  'Maantiede': { f: 'geo', a: '#5fd3ff', l: '#7dffb0', k: '#08192b', s: 'nordic', z: 110, i: 'globe', d: 'Pääkaupungit, liput, valuutat, vuoret, joet ja järvet.' },
  'Suomi': { f: 'fi', a: '#8cd6ff', l: '#e0efff', k: '#071831', s: 'nordic', z: 110, i: 'fi', d: 'Kunnat ja maakunnat, presidentit, suomifilmit, bändit ja yritykset.' },
  'Musiikki': { f: 'mus', a: '#ff72be', l: '#6beaff', k: '#1b0c2b', s: 'retro', z: 110, i: 'music', d: 'Albumit, bändit, euroviisut ja artistien syntymävuodet.' },
  'Elokuvat': { f: 'film', a: '#ffcf7e', l: '#ff6a5a', k: '#211510', s: 'disco', z: 110, i: 'film', d: 'Ohjaajat, ensi-illat ja näyttelijät.' },
  'Urheilu': { f: 'sport', a: '#b8ff5a', l: '#42f3ff', k: '#0c1b12', s: 'block', z: 110, i: 'trophy', d: 'Olympialaiset, MM-kullat, seurat ja urheilijat.' },
  'Historia': { f: 'hist', a: '#ffc98a', l: '#d9a066', k: '#1f1710', s: 'folk', z: 110, i: 'column', d: 'Sodat, valtionjohtajat, vuosiluvut ja nähtävyydet.' },
  'Eläimet': { f: 'ani', a: '#9dff8a', l: '#ffd166', k: '#0f1d0d', s: 'bubble', z: 110, i: 'paw', d: 'Kuvatunnistus, eläinryhmät ja tieteelliset nimet.' },
  'Tiede': { f: 'sci', a: '#7aa8ff', l: '#c48bff', k: '#0c1029', s: 'pulse', z: 110, i: 'atom', d: 'Alkuaineet, keksinnöt, löydöt ja yritykset.' },
  'Kulttuuri': { f: 'cult', a: '#ff96cf', l: '#ffb59e', k: '#220e20', s: 'soul', z: 110, i: 'palette', d: 'Kirjat, maalaukset, kirjailijat ja säveltäjät.' },
  'Keksinnöt': { f: 'keks', a: '#ffd35a', l: '#6fe7ff', k: '#1d1708', s: 'pulse', z: 110, i: 'bulb', d: 'Keksinnöt, keksijät ja keksintövuodet.' },
  'Avaruus': { f: 'avaruus', a: '#8f9bff', l: '#ff7ad9', k: '#090b24', s: 'pulse', z: 110, i: 'rocket', d: 'Planeetat, avaruuslennot ja astronautit.' },
  'Ruoka ja juoma': { f: 'ruoka', a: '#ffb05a', l: '#ff6b8b', k: '#22140a', s: 'soul', z: 110, i: 'fork', d: 'Kansallisruoat, juustot, drinkit ja oluet maailmalta.' },
  'Liput ja vaakunat': { f: 'liput', a: '#ff6b6b', l: '#5fd3ff', k: '#1f0d12', s: 'block', z: 110, i: 'flag', d: 'Liput, maiden ja kuntien vaakunat.' },
  'Ihmiskeho': { f: 'keho', a: '#ff7f9e', l: '#7dffd8', k: '#210c14', s: 'bubble', z: 110, i: 'heart', d: 'Luut, elimet ja kehon ihmeelliset luvut.' },
  'Kielet': { f: 'kielet', a: '#6bf0c8', l: '#ffd56b', k: '#08201b', s: 'folk', z: 110, i: 'lang', d: 'Kielet, puhujamäärät, kirjoitusjärjestelmät ja kieliryhmät.' },
  'Autot': { f: 'autot', a: '#ff5a4f', l: '#ffd166', k: '#200b09', s: 'block', z: 110, i: 'car', d: 'Automerkit, mallit, logot ja huippunopeudet.' },
  'Pelit': { f: 'pelit', a: '#7cff6b', l: '#c48bff', k: '#0b1d0b', s: 'retro', z: 110, i: 'pad', d: 'Videopelit, kehittäjät ja lautapelit.' },
  'Kirjat': { f: 'kirjat', a: '#e6c38a', l: '#ff9f7a', k: '#1e170d', s: 'folk', z: 110, i: 'book', d: 'Kirjailijat, teokset ja klassikot.' },
  'Euroviisut': { f: 'euroviisut', a: '#ff5fd2', l: '#5fe3ff', k: '#200a22', s: 'disco', z: 110, i: 'micst', d: 'Euroviisuvoittajat, maat ja Suomen edustajat.' },
  'Kuninkaalliset ja presidentit': { f: 'kuninkaat', a: '#ffcf5a', l: '#b28bff', k: '#1c1408', s: 'soul', z: 110, i: 'crown', d: 'Hallitsijat, kuningashuoneet ja presidentit.' },
  'Suomen kunnat': { f: 'kunnat', a: '#7fc8ff', l: '#b8ff8a', k: '#0a1a2a', s: 'nordic', z: 110, i: 'house', d: 'Kuntien asukasluvut, naapurit ja vaakunat.' },
  'Chat äänestää': { f: 'vote', a: '#c0a3ff', l: '#57f4f4', k: '#1a102a', s: 'bubble', z: 110, i: 'chat', d: 'Chat valitsee aiheen alussa ja aina tilannekatsauksen jälkeen. Sekalainen on aina vaihtoehtona.' },
};
''' + t[b:]
rep("const th = g => THEMES[g] || THEMES['EDM'];", "const th = g => THEMES[g] || THEMES['Sekalainen'];")
rep("const img = (g, small) => `kuvat/genret/${small ? 'pienet/' : ''}${th(g).f}.webp`;\n", '')
rep("function setScene(g) { const src = img(g); applyTheme(g); preload(src).then(() => document.documentElement.style.setProperty('--scene', `url(\"${src}\")`)); }",
    "const WIMG = {}; const wimg = f => WIMG[f] ??= new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = `kuvat/wiki/${f}.webp`; }); // valinnaiset aihekuvat (kuvat/wiki/*.webp)\n"
    "function setScene(g) { applyTheme(g); const f = th(g).f; document.documentElement.style.setProperty('--scene', 'none'); wimg(f).then(ok => ok && th(S.playGenre || S.genre).f === f && document.documentElement.style.setProperty('--scene', `url(\"kuvat/wiki/${f}.webp\")`)); }")
rep("const COMMON = ['Pop','Rock','Hip hop','R&B','EDM','Metal','2000-luvun hitit',\"90's dance\",\"80's disco\",'Suomi'];\n", '')
rep("const VOTE_S = 20, MIN_LISTEN = 30, FADE_S = 5, BG_VOL = 14; // BG_VOL: taustamusiikin voimakkuus STOPin jälkeen\n", '')
rep("const GAME_ID = 'biisivisa', GAME_NAME = 'Biisivisa', GAME_GEN = 'Biisivisan';", "const GAME_ID = 'wikivisa', GAME_NAME = 'Wiki-visa', GAME_GEN = 'Wiki-visan';")
rep("const PREF_KEY = 'biisivisa_asetukset';", "const PREF_KEY = 'wikivisa_asetukset';")
rep("const PREFS = Object.assign({ bar: true, own: true, tAuto: true, tSecs: 8, tMax: 6, rot: true, soft: false }", "const PREFS = Object.assign({ bar: true, own: true, tAuto: true, tSecs: 8, tMax: 6, rot: true, soft: false, diff: 2, special: true, beat: true, beatVol: 35, spFreq: 4, sabo: true }")
rep("const disp = s => s.a.split(' ft. ')[0] + ' – ' + s.t;\n", '')
rep("const S = { channel: '', genre: GENRES[0], total: 10, qi: -1, queue: [], song: null,", "const S = { channel: '', genre: MIX, total: 15, qi: -1, q: null,")
# ---------- aiheiden valikko ----------
rep("const ALLG = () => [...GENRES, MIX, CHATVOTE];", "const ALLG = () => [MIX, ...GENRES, CHATVOTE];")
func('posterTo', "function posterTo() {}")
func('drawGenres', '''function drawGenres() {
  const all = ALLG(), i = all.indexOf(S.genre);
  $('genres').innerHTML = all.map(g => `<button data-g="${esc(g)}" aria-pressed="${g === S.genre}" class="gcard tcard ${g === S.genre ? 'sel' : ''} ${g === CHATVOTE ? 'wide' : ''}" style="--ta:${th(g).a};--tl:${th(g).l};--tk:${th(g).k}">${ic(th(g).i)}<span>${esc(g)}</span></button>`).join('');
  all.forEach(g => wimg(th(g).f).then(ok => { const b = ok && document.querySelector(`.tcard[data-g="${CSS.escape(g)}"]`); if (b) { b.style.setProperty('--tbg', `url("kuvat/wiki/pienet/${th(g).f}.webp")`); b.classList.add('hasimg'); } }));
  $('gidx').textContent = `Aihe ${String(i + 1).padStart(2, '0')} / ${all.length}`;
  $('gtitle').textContent = S.genre; $('gdesc').textContent = th(S.genre).d; document.title = 'Wiki-visa – ' + S.genre;
  $('poster').dataset.topic = th(S.genre).f; $('poster').style.setProperty('--pi', `url("data:image/svg+xml,${encodeURIComponent(iconSvg(th(S.genre).i))}")`); setScene(S.genre);
}
function iconSvg(id) { const s = document.getElementById(id); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${s ? s.innerHTML : ''}</svg>`; }''')
rep("S.genre = ALLG().includes('EDM') ? 'EDM' : GENRES[0];", "S.genre = MIX;")
rep("ALLG().forEach(g => prefetch(img(g, 1)));\nsetTimeout(() => ALLG().forEach((g, k) => setTimeout(() => preload(img(g)), k * 160)), 900); // taustat valmiiksi, ei välähdyksiä\n", '')
rep("function setSum() { $('setSum').textContent = `${$('count').value} kysymystä · viive ${$('delay').value} s${$('auto').checked ? ' · itsestään' : ''}${PREFS.bar ? '' : ' · ei baaria'}`; }",
    "function setSum() { $('setSum').textContent = `${$('count').value} kysymystä · ${['', 'helppo', 'normaali', 'vaikea'][+PREFS.diff || 2]} · ${$('voteS').value} s${PREFS.special ? ' · erikoiskierrokset' : ''}${$('auto').checked ? ' · itsestään' : ''}${PREFS.bar ? '' : ' · ei baaria'}`; }")
rep("['count', 'delay', 'auto'].forEach(id => $(id).addEventListener('change', setSum));", "['count', 'delay', 'auto', 'voteS'].forEach(id => $(id).addEventListener('change', setSum));")
rep("const PF = { pBar: 'bar', pOwn: 'own', pTAuto: 'tAuto', pTSecs: 'tSecs', pTMax: 'tMax', pRot: 'rot', pSoft: 'soft' };", "const PF = { pBar: 'bar', pOwn: 'own', pTAuto: 'tAuto', pTSecs: 'tSecs', pTMax: 'tMax', pRot: 'rot', pSoft: 'soft', pDiff: 'diff', pSpecial: 'special', pBeat: 'beat', pBeatVol: 'beatVol', pSpFreq: 'spFreq', pSabo: 'sabo' };")
rep("function syncPrefs() { $('pTSecs').disabled = !PREFS.tAuto || !PREFS.bar; $('pTMax').disabled = !PREFS.bar; }", "function syncPrefs() { $('pTSecs').disabled = !PREFS.tAuto || !PREFS.bar; $('pTMax').disabled = !PREFS.bar; $('pBeatVol').disabled = !PREFS.beat; $('pSpFreq').disabled = !PREFS.special; drawBank?.(); }")

# ---------- chat: vuosiluvut ----------
rep("""  if (S.phase !== 'vote' && S.phase !== 'grace') return;
  const m = t.match(/^!?([abc123])(?![\\w])/); if (!m || S.votes.has(user)) return;
  const i = 'abc'.includes(m[1]) ? 'abc'.indexOf(m[1]) : +m[1] - 1;""",
    """  if (S.phase === 'rvote') { raceVote(user, t); return; }
  if (S.phase !== 'vote' && S.phase !== 'grace') return;
  if (wikiChat(user, name, raw, uid)) return;
  const m = t.match(/^!?([abc123])(?![\\w])/); if (!m || S.votes.has(user)) return;
  const i = 'abc'.includes(m[1]) ? 'abc'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.q?.opts?.length || 3)) return;""")
rep("""  if (S.channel && user === S.channel) return; // juontaja vastaa näppäimillä""", """  if (saboCmd(user, name, raw)) return;
  if (S.channel && user === S.channel) return; // juontaja vastaa näppäimillä""")
rep("""    else { const ok = Math.random() < (window.__okP ?? .55); const i = ok ? S.correct : shuffle([0, 1, 2].filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abc'[i]); }""",
    """    else if (kind === 'rvote') onChat('b_' + b, b, '!' + (1 + Math.floor(Math.random() * (S.race?.opts?.length || 3))));
    else if (S.q?.kind === 'order') { const ok = Math.random() < (window.__okP ?? .35); onChat('b_' + b, b, ok ? S.q.order : shuffle([...'abcd']).join('')); }
    else if (S.q?.kind === 'free') { const ok = Math.random() < (window.__okP ?? .45); onChat('b_' + b, b, ok ? S.q.alts[0] : shuffle(['en tiedä', 'Pekka', 'Helsinki', 'joku bändi', 'Napoleon'])[0]); }
    else if (S.q?.kind === 'year' && S.q.num) { onChat('b_' + b, b, String(Math.round(S.q.y * (0.4 + Math.random() * 1.3)))); }
    else if (S.q?.kind === 'year') { const s = Math.max(2, S.q.tol * 3); onChat('b_' + b, b, (Math.random() < .2 ? 'veikkaan ' : '') + Math.round(S.q.y + (Math.random() - .5) * 2 * s * (Math.random() < .3 ? 3 : 1))); }
    else { const ok = Math.random() < (window.__okP ?? .55); const i = ok ? S.correct : shuffle([...Array(S.q?.opts?.length || 3).keys()].filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abc'[i]); if (Math.random() < .04 && (S.bank || 0) > 3) later(() => onChat('b_' + b, b, shuffle(['!tuplaa', '!piilota', '!kiire'])[0]), 3000); }""")
rep("  }, 800 + Math.random() * (kind === 'gvote' ? 9000 : 16000)));", "  }, 800 + Math.random() * (kind === 'gvote' || kind === 'rvote' ? 9000 : 16000)));")
rep("'mikä biisi se oli?', 'hyvä biisi'", "'mistä sen olis tiennyt?', 'hyvä kysymys'")

# ---------- pelin kulku: YouTube-osa -> Wiki-osa ----------
block('/* ---------- YouTube ---------- */', '// juomapöytä: väärin vastanneet siirtyvät baaripöytään', open(T + 'wiki_game.js', encoding='utf-8').read())
rep("const nextLbl = () => S.qi + 1 >= S.total ? 'Pelin päätös' : 'Seuraava biisi';", "const nextLbl = () => S.qi + 1 >= S.total ? 'Pelin päätös' : 'Seuraava kysymys';")
rep("""  const people = BiisiSeats.wrong(PREFS.own ? drinkChoices.attach(votes) : votes, 'ABC'[S.correct]);""",
    """  const people = (S.q?.kind || 'abc') === 'abc' ? BiisiSeats.wrong(PREFS.own ? drinkChoices.attach(votes) : votes, 'ABC'[S.correct])
    : (w => PREFS.own ? drinkChoices.attach(w) : w)(S.drinkers.wrong.map(w => ({ id: S.votes.get(w.u)?.id || w.u, u: w.u, name: w.name, answer: '' })));""")
rep("answer: S.host === null ? '–' : 'ABC'[S.host], host: 1 }", "answer: S.host === null ? '–' : (S.q?.kind || 'abc') === 'abc' ? 'ABC'[S.host] : '', host: 1 }")
rep("<div class=\"pub-line\" id=\"pubLine\">Biisivisa</div>", "<div class=\"pub-line\" id=\"pubLine\">Wiki-visa</div>")
rep("$('pubLine').textContent = 'Biisivisa' + (fin ? ' · finaali' : '');", "$('pubLine').textContent = 'Wiki-visa' + (fin ? ' · finaali' : '');")
rep("  fade(player?.getVolume?.() ?? 70, 35, 2); // oikea biisi jää soimaan hiljempaa taustalle\n", '')
func('bestPart', "function bestPart() { Beat.play(128, 1); } // juomisen ajaksi taustabiitti kovemmalle")
func('partOut', "function partOut() { Beat.stop(); }")
func('next', '''function next() {
  clearLater(); tvOff(); Bar.hide(); Beat.stop();
  if ((S.qi + 1) % 5 === 0 && S.qi + 1 < S.total && S.phase !== 'board') { showBoard('game', true); return wait(15, S.voteTopic ? () => genreVote(next2) : next2, S.voteTopic ? 'Aiheäänestys' : 'Seuraava kysymys'); }
  next2();
}''')
func('next2', '''function next2() {
  if (S.qi + 1 >= S.total) return end();
  S.qi++; loadQuestion();
}''')
rep("cancelWait(); clearLater(); Nirmo.finishGame(); tvOff(); Bar.hide(); fade(player?.getVolume?.() ?? 30, 0, 2, () => { try { player.pauseVideo(); } catch {} });",
    "cancelWait(); clearLater(); Nirmo.finishGame(); tvOff(); Bar.hide(); Beat.stop(); clearInterval(S.vIv);")
rep("function newGame() { stopLoop(); cancelWait(); clearLater(); tvOff(); Bar.hide(true); hideOv();", "function newGame() { stopLoop(); cancelWait(); clearLater(); tvOff(); Bar.hide(true); hideOv(); Beat.stop(); clearInterval(S.vIv); clearInterval(S.gIv);")
# näppäimet
rep("  if (e.code === 'Space') { e.preventDefault(); if (S.phase === 'listen') stop(false); else go(); }\n  else if (e.key === 's' || e.key === 'S') skip();",
    "  if (hostWikiKey(e.key) || hostYearKey(e.key)) { e.preventDefault(); return; }\n  if (e.code === 'Space') { e.preventDefault(); go(); }")
# harhautukset (biisit) pois
a = t.index('// väärät vaihtoehdot: noin 30 eri harhautustapaa.'); b = t.index('/* ---------- !drink: oma juoma juomapöytään')
t = t[:a] + t[b:]
rep("'Mikä on paras 90-luvun dance-biisi?'],\n  [/kerros", "'Mikä on paras 90-luvun muisto?'],\n  [/kerros")
rep("[/kerros|b-?52|layer/, 0, ['{d} – taidetta lasissa 🎨'], 'Mikä on paras 90-luvun dance-biisi?'],", "[/kerros|b-?52|layer/, 0, ['{d} – taidetta lasissa 🎨'], 'Mikä on kaunein näkemäsi drinkki?'],")
t = t.replace("['Mikä on illan paras biisi tähän mennessä?']", "['Mikä on illan vaikein kysymys tähän mennessä?']").replace("['Arvosana tälle biisille 1–10?', 'num']", "['Arvosana tälle kysymykselle 1–10?', 'num']").replace("['Mikä biisi pitää soittaa seuraavaksi?']", "['Mistä aiheesta pitäisi kysyä seuraavaksi?']")
t = re.sub(r"\['Tiesitkö biisin, mutta vastasit silti väärin\?'", "['Tiesitkö oikean vastauksen, mutta vastasit silti väärin?'", t)
# visualisointi: soitin -> taustabiitti
func('visSong', "function visSong() {}")
rep("  const playing = player?.getPlayerState?.() === 1;\n  const vol = playing ? (player.getVolume?.() ?? 100) / 100 : 0;", "  const playing = V.on > 0;\n  const vol = playing ? V.on : .18;")
rep("const V = { bpm: 120, prof: [1, .8, .8], t0: performance.now(), lvl: 0, bars: new Float32Array(64) };", "const V = { bpm: 100, prof: [1, .85, .8], t0: performance.now(), lvl: 0, on: 0, bars: new Float32Array(64) };")
# Nirmo: ei puhetta kysymyksen lukemisen aikana, biisirepliikit pois, Wiki-visan omat repliikit
rep("const QUIET = new Set(['countdown', 'listen', 'fade', 'pre', 'vote', 'grace', 'gvote']);", "const QUIET = new Set(['read', 'vote', 'grace', 'gvote', 'counting']);")
m = re.search(r'const DATA = (\{"lines".*?\}), LINES = DATA\.lines, WAV = DATA\.wav;', t, re.S); assert m
WL = json.load(open(T + 'nirmo_wiki.json', encoding='utf-8'))
t = t[:m.end()] + '''
  { const MUS = /biisi|kappale|soi|musa|levy|kuunt|sävel|laulu|genre|rumpu|kitara|basso|nuotti|melodi|kertosä|radio|\\bdj|bändi|korvat|äänilev|kasetti|lirkut|rallat|tanssi|diskos|tahti/i, ADD = ''' + json.dumps(WL, ensure_ascii=False) + ''';
    for (const k of Object.keys(LINES)) { LINES[k] = LINES[k].filter(s => !MUS.test(s)).concat(ADD[k] || []); } }''' + t[m.end():]
rep('window.__bv = { S, PREFS, Bar, drinkChoices, applyTheme, THEMES, onChat, barPreview, Nirmo }; // testejä varten', 'window.__bv = window.__wv = { S, A, PREFS, Bar, drinkChoices, applyTheme, THEMES, onChat, barPreview, Nirmo, $, go, Beat }; // testejä varten')
# ---------- kirjoitetaan ----------
for bad in ['skipBtn', "$('ring')", "$('vinyl')", "'listen'", 'S.song', 'SONGS', 'ytBox']:
    if bad in t: print('HUOM: jäljellä', bad, [t[max(0, i - 80):i + 60] for i in [t.index(bad)]])
open(DST, 'w', encoding='utf-8').write(t)
print('ok', len(t) // 1024, 'KB')
