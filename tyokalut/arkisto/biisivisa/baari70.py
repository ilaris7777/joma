# template6 -> template7: Baari-70 (modulaarinen baaripöytä, !juoma + tunnistus) ja 19 genren teemat
import re, json, sys
SRC = '/tmp/bv/template6.html'; DST = '/tmp/bv/template7.html'
KIT = '/tmp/baari70/x/Biisivisa-Baari-70-Claude/Baari/'
t = open(SRC, encoding='utf-8').read()

def rep(old, new, count=1):
    global t
    n = t.count(old)
    assert n == count, (n, old[:90])
    t = t.replace(old, new)

# ---------- 1. head: ei verkkofontteja, paikallinen Segoe UI -pino ----------
rep('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '')
rep('<link href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,600;0,700;0,800;0,900;1,800;1,900&display=swap" rel="stylesheet">\n', '')

# CSS-osan värit teemaan: syaani -> genren korostusväri
a, b = t.index('<style>'), t.index('</style>')
css = t[a:b]
css = css.replace('rgba(62,240,255,', 'rgba(var(--acc),')
css = re.sub(r'#3ef[03]ff', 'var(--accent)', css)
css = css.replace('#7fb0ff', 'var(--light)').replace('#a8f6ff', 'var(--light)')
css = css.replace('Inter,system-ui,sans-serif', 'var(--font)').replace('Inter,sans-serif', 'var(--font)')
css = css.replace(':root{--bg:#05080f;', ':root{--font:"Segoe UI Variable Text","Segoe UI",Inter,system-ui,-apple-system,sans-serif;--bg:#05080f;')
css = css.replace('--cy:var(--accent);--cy2:var(--light);', '--cy:var(--accent);--cy2:var(--light);')
css = css.replace('--grad:linear-gradient(90deg,var(--accent),var(--light))', '--grad:linear-gradient(110deg,var(--accent) 25%,var(--mix))')
t = t[:a] + css + t[b:]
assert 'rgba(62,240,255' not in t[a:t.index('</style>')]

t = t.replace('url("kuvat/poyta.jpg") center/cover no-repeat,', '')
NEWCSS = open('/tmp/bvscripts/baari70.css', encoding='utf-8').read()
rep('</style>', NEWCSS + '\n</style>')
rep('</head>', '''<link rel="stylesheet" href="omaquu/omaquu.css">
<script src="omaquu/liike.js"></script>
<script src="omaquu/omaquu.js"></script>
</head>''')

# ---------- 2. HTML ----------
SPRITE = '''<svg aria-hidden="true" class="icons" xmlns="http://www.w3.org/2000/svg">
<symbol id="prev" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></symbol>
<symbol id="next" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
<symbol id="back" viewBox="0 0 24 24"><path d="m11 5-7 7 7 7M4 12h16"/></symbol>
<symbol id="expand" viewBox="0 0 24 24"><path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/></symbol>
<symbol id="play" viewBox="0 0 24 24"><path fill="currentColor" d="M6 4v16l13-8Z"/></symbol>
<symbol id="stop" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></symbol>
<symbol id="check" viewBox="0 0 24 24"><path stroke-width="2.6" d="m5 12 4 4 10-10"/></symbol>
<symbol id="close" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></symbol>
<symbol id="chat" viewBox="0 0 24 24"><path d="M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5 4v-4H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z"/><path d="M9.5 9v3m5-3v3"/></symbol>
<symbol id="sliders" viewBox="0 0 24 24"><path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></symbol>
<symbol id="wave" viewBox="0 0 24 24"><path stroke-width="2.4" d="M3 10v5m4.5-9v12M12 3v18m4.5-13v8M21 5v13"/></symbol>
<symbol id="headphones" viewBox="0 0 24 24"><path d="M3 14v-2a9 9 0 0 1 18 0v2M3 13h3q2 0 2 2v4q0 2-2 2H5q-2 0-2-2Zm18 0h-3q-2 0-2 2v4q0 2 2 2h1q2 0 2-2Z"/></symbol>
<symbol id="timer" viewBox="0 0 24 24"><circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m6 2 2-2m-8 8 3-3"/></symbol>
<symbol id="results" viewBox="0 0 24 24"><path d="M4 20v-8m8 8V4m8 16V9" stroke-width="3"/></symbol>
<symbol id="users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 6 0 0 1 14 0m-1-15a3.5 3.5 0 0 1 0 6.5m2 3a6 6 0 0 1 5 5.5"/></symbol>
<symbol id="lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></symbol>
<symbol id="music" viewBox="0 0 24 24"><path d="M9 17V6l11-3v12M9 10l11-3"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/></symbol>
<symbol id="trophy" viewBox="0 0 24 24"><path d="M6 3h12v5a6 6 0 0 1-12 0Zm0 2H2v1q0 5 5 5m11-6h4v1q0 5-5 5m-5 3v6m-5 1h10"/></symbol>
<symbol id="eye" viewBox="0 0 24 24"><path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/></symbol>
<symbol id="refresh" viewBox="0 0 24 24"><path d="M3 4v6h6M3 10a9 9 0 0 1 16-4m2 14v-6h-6m6 0a9 9 0 0 1-16 4"/></symbol>
<symbol id="glass" viewBox="0 0 24 24"><path d="M6 3h12l-1.5 16a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2Z"/><path d="M6.6 9h10.8"/></symbol>
</svg>'''
rep('<body>\n', '<body>\n' + SPRITE + '\n')

# genrevalikko: tausta koko leveydelle kahdella ristiinhäivytettävällä kerroksella
rep('''<section id="setup" class="hidden">
  <div id="poster">
    <div class="bgA"></div><div class="bgB"></div>''', '''<section id="setup" class="hidden">
  <div class="sbg"><div class="bgA"></div><div class="bgB"></div></div>
  <div id="poster">''')
rep('''<button id="fsBtn" class="icon" title="Koko näyttö" aria-label="Koko näyttö"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>''',
    '''<button id="fsBtn" class="icon" title="Koko näyttö" aria-label="Koko näyttö"><svg class="ic"><use href="#expand"/></svg></button>''')
rep('''        <div class="ch-r"><code>!drink lonkero</code><span>Kerro juomasi, se näkyy juomapöydässä</span></div>''',
    '''        <div class="ch-r"><code>!juoma lonkero</code><span>Valitse oma juomasi chatissa kirjoittamalla !juoma ja juoman nimi.</span></div>
        <div class="ch-r"><code>!juoma pois</code><span>Peli valitsee juoman taas itse</span></div>''')
rep('''<button class="icon" id="gPrev" aria-label="Edellinen genre">‹</button><button class="icon" id="gNext" aria-label="Seuraava genre">›</button>''',
    '''<button class="icon" id="gPrev" aria-label="Edellinen genre" title="Edellinen genre (←)"><svg class="ic"><use href="#prev"/></svg></button><button class="icon" id="gNext" aria-label="Seuraava genre" title="Seuraava genre (→)"><svg class="ic"><use href="#next"/></svg></button>''')
rep('''<button class="info" id="changeChat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M9 10h.01M13 10h.01"/></svg>''',
    '''<button class="info" id="changeChat"><svg class="ic"><use href="#chat"/></svg>''')
rep('''<button class="info" id="setBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>''',
    '''<button class="info" id="setBtn"><svg class="ic"><use href="#sliders"/></svg>''')
rep('<span class="chev">›</span>', '<svg class="ic chev"><use href="#next"/></svg>', 2)

old_settings = t[t.index('    <div id="settings" class="glass hidden">'):t.index('    <button id="startBtn" class="cta">')]
rep(old_settings, '')
rep('<button id="startBtn" class="cta">▶&nbsp; Aloita peli</button>', '<button id="startBtn" class="cta"><svg class="ic"><use href="#play"/></svg>Aloita peli</button>')
SETTINGS = '''<dialog id="settings" class="popup" aria-labelledby="setTitle">
  <form method="dialog" class="pform">
    <button type="button" class="icon cross" id="setX" aria-label="Sulje"><svg class="ic"><use href="#close"/></svg></button>
    <img src="kuvat/kuulokkeet.webp" alt="">
    <h2 id="setTitle">Pelin asetukset</h2>
    <div class="pcols">
      <div class="pcol">
        <h3><svg class="ic"><use href="#music"/></svg>Peli</h3>
        <label>Kysymyksiä <select id="count"><option>5</option><option selected>10</option><option>12</option></select></label>
        <label>Striimin viive <select id="delay"><option value="0">0 s</option><option value="3">3 s</option><option value="5" selected>5 s</option><option value="8">8 s</option><option value="12">12 s</option></select></label>
        <label>Etene itsestään <input type="checkbox" id="auto" role="switch"></label>
        <label>Juontajan oma juoma <input type="text" id="pHost" placeholder="Esim. glögi" maxlength="40" autocomplete="off" spellcheck="false"></label>
        <p class="mute">Striimin viive pitää äänestyksen auki vielä hetken ajastimen jälkeen. Oletuksena juontaja vie peliä eteenpäin oikean alakulman isolla napilla (tai välilyönnillä). "Etene itsestään" etenee rauhallisella ajastimella, jonka P-näppäin pysäyttää.</p>
        <button type="button" id="resetBtn">Nollaa tilastot</button>
      </div>
      <div class="pcol">
        <h3><svg class="ic"><use href="#glass"/></svg>Baari</h3>
        <label>Baaripöytä <input type="checkbox" id="pBar" role="switch"></label>
        <label>Katsojien omat juomat (!juoma) <input type="checkbox" id="pOwn" role="switch"></label>
        <label>Pöydät vaihtuvat itsestään <input type="checkbox" id="pTAuto" role="switch"></label>
        <label>Pöydän näyttöaika <select id="pTSecs"><option value="5">5 s</option><option value="8">8 s</option><option value="10">10 s</option><option value="15">15 s</option></select></label>
        <label>Pelaajia pöydässä enintään <select id="pTMax"><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
        <label>Automaattinen juomakierto <input type="checkbox" id="pRot" role="switch"></label>
        <label>Vain alkoholittomat automaattiset juomat <input type="checkbox" id="pSoft" role="switch"></label>
        <div class="row"><button type="button" id="resetPicks">Nollaa juomavalinnat</button><button type="button" id="barPrevBtn"><svg class="ic"><use href="#eye"/></svg>Esikatsele baari</button></div>
        <p class="viewer"><svg class="ic"><use href="#chat"/></svg><span>Katsojille: <b>Valitse oma juomasi chatissa kirjoittamalla !juoma ja juoman nimi.</b></span></p>
      </div>
    </div>
    <button type="button" id="setDone" class="cta"><svg class="ic"><use href="#check"/></svg>Valmis</button>
  </form>
</dialog>
'''
rep('<div id="ov" class="hidden"></div>', SETTINGS + '<div id="ov" class="hidden"></div>\n<section id="bar" aria-label="Väärin vastanneet"></section>')

rep('<div class="shead"><button id="quitBtn">← Genret</button>', '<div class="shead"><button id="quitBtn"><svg class="ic"><use href="#back"/></svg><span>Genret</span></button>')
rep('<span id="chTag"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>', '<span id="chTag"><svg class="ic"><use href="#chat"/></svg>')
rep('<button id="stopBtn" class="hidden">■ STOP <kbd>välilyönti</kbd></button>', '<button id="stopBtn" class="hidden"><svg class="ic"><use href="#stop"/></svg>STOP <kbd>välilyönti</kbd></button>')
rep('<button id="nextBtn" class="pri hidden">Jatka ▶ <kbd>välilyönti</kbd></button>', '<button id="nextBtn" class="pri hidden"><span id="nextLbl">Jatka</span><svg class="ic"><use href="#next"/></svg><kbd>välilyönti</kbd></button>')

# ---------- 3. Baari-paketin moduulit (puhdasta logiikkaa, ei verkkoa eikä DOMia) ----------
mods = []
for f in ['juomat.js', 'tagit.js', 'sanasto.js', 'tunnistus.js', 'paikat.js', 'chat.js']:
    src = open(KIT + f, encoding='utf-8').read()
    assert '</script' not in src.lower() and '/*SONGS*/' not in src
    mods.append('/* Baari/' + f + ' */\n' + src.strip())
rep('<script>\n{\nconst SONGS', '<script>\n' + '\n'.join(mods) + '\n</script>\n<script>\n{\nconst SONGS')

# ---------- 4. JS ----------
GEN = json.load(open('/tmp/bvscripts/genret.json', encoding='utf-8'))
THEMES = {g['name']: {'f': g['file'], 'a': g['accent'], 'l': g['light'], 'k': g['ink'], 's': g['style'], 'x': g['x'], 'y': g['y'], 'z': g['size']} for g in GEN}
rep('''const GIMG = { 'EDM': 'edm', 'Rock': 'rock', 'Pop': 'pop', 'R&B': 'rnb', 'Suomalainen iskelmä': 'iskelma', 'Metal': 'metal', 'Hip hop': 'hiphop', '2000-luvun hitit': '2000', 'Heavy': 'heavy', 'Hardstyle': 'hardstyle', 'Hardcore': 'hardcore', "90's dance": '90dance', 'Dubstep': 'dubstep', 'Suomirock 80–90': 'suomirock', 'Synthwave': 'synthwave', "80's disco": '90dance', 'Suomi': 'suomi', 'Sekoitus': 'sekoitus', 'Chat äänestää': 'chat' };
const GSMALL = { "80's disco": 'disco' }; // kortin kuva, kunnes isompi kuva tulee
const img = (g, small) => `kuvat/${(small && GSMALL[g]) || GIMG[g] || 'edm'}${small ? '_pieni' : ''}.jpg`;
const preImg = {};
function preload(src) { if (!preImg[src]) { const i = new Image(); i.src = src; preImg[src] = (i.decode ? i.decode() : Promise.resolve()).catch(() => {}); } return preImg[src]; }
function setScene(g) { const src = img(g); preload(src).then(() => document.documentElement.style.setProperty('--scene', `url("${src}")`)); }''',
'''// 19 genren teemat (Baari-70 / Teemat/genret.js): tausta, korostusväri, toinen valo, paneelin sävy, otsikkotyyli, polttopiste, otsikon koko
const THEMES = ''' + json.dumps(THEMES, ensure_ascii=False) + ''';
const th = g => THEMES[g] || THEMES['EDM'];
const img = (g, small) => `kuvat/genret/${small ? 'pienet/' : ''}${th(g).f}.webp`;
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#${n}"/></svg>`;
const preImg = {};
function preload(src) { if (!preImg[src]) { const i = new Image(); i.src = src; preImg[src] = (i.decode ? i.decode() : Promise.resolve()).catch(() => {}); } return preImg[src]; }
const fetched = new Set(); function prefetch(src) { if (fetched.has(src)) return; fetched.add(src); const i = new Image(); i.decoding = 'async'; i.src = src; }
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const mixRgb = (a, b, k) => a.map((v, i) => Math.round(v * k + b[i] * (1 - k)));
const TC = { c1: [66, 243, 255], c2: [170, 131, 255], a: [66, 243, 255], b: [170, 131, 255] }; // visualisoinnin värit seuraavat teemaa
let curTheme = '';
function applyTheme(g) { // koko käyttöliittymän tunnelma vaihtuu genren mukana
  const T = th(g), r = document.documentElement; if (curTheme === T.f) return; curTheme = T.f;
  const A = hexRgb(T.a), L = hexRgb(T.l), K = hexRgb(T.k);
  r.dataset.look = T.s;
  for (const [k, v] of [['--accent', T.a], ['--light', T.l], ['--ink2', T.k], ['--acc', A.join(',')], ['--lig', L.join(',')], ['--mix', `rgb(${mixRgb(A, L, .45).join(',')})`], ['--surf', mixRgb(K, [2, 4, 10], .88).join(',')], ['--size', T.z]]) r.style.setProperty(k, v);
  TC.c1 = A; TC.c2 = L;
}
function setScene(g) { const src = img(g); applyTheme(g); preload(src).then(() => document.documentElement.style.setProperty('--scene', `url("${src}")`)); }''')

rep('''const DRINKS = [['03-Keskiolut', 'Vaalea lager', 1, .018], ['06-Sininen-shotti', 'Sininen shotti', .54, .06], ['09-Jäitä', 'Viski jäillä', .76, .04], ['11-Karpalo', 'Karpalolimu', 1.14, .02], ['05-Tumma-tuoppi', 'Tumma olut', 1, .02], ['04-Punainen-shotti', 'Marjashotti', .54, .076], ['08-Vehnäolut', 'Vehnäolut', 1.22, .025], ['10-Kerrosshotti', 'Kerrosshotti', .64, .045], ['07-Limetti', 'Limettishotti', .63, .045], ['12-Vihreä-shotti', 'Minttushotti', .55, .045]];
''', '''// baarin asetukset (tallentuvat selaimeen)
const PREF_KEY = 'biisivisa_asetukset';
const PREFS = Object.assign({ bar: true, own: true, tAuto: true, tSecs: 8, tMax: 6, rot: true, soft: false }, (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { return {}; } })());
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(PREFS)); } catch {} };
const drinkChoices = JuomaChat.create(); // !juoma / !drink -valinnat, avaimena Twitchin pysyvä käyttäjä-id
const SOFT_IDS = [67, 68, 69, 70, 71, 72, 74, 73, 11]; // alkoholittomat kuvat
const cap1 = s => { s = String(s ?? ''); return s ? s[0].toUpperCase() + s.slice(1) : s; };
''')

rep('.pub-seat{animation:none!important}\n', '')
rep("  $('pubInfo').innerHTML = 'Juominen alkaa kohta · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>';", "  $('pubInfo').innerHTML = 'Juominen alkaa kohta · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>'; Bar.done(true);")
# genrekortit: pienet WebP-kuvat, polttopiste ja valintamerkki
rep('''  $('genres').innerHTML = all.map(g => `<button data-g="${esc(g)}" class="gcard ${g === S.genre ? 'sel' : ''} ${g === CHATVOTE ? 'wide' : ''}" style="background-image:url('${img(g, 1)}')"><span>${esc(g)}</span></button>`).join('');
  $('gidx').textContent = `Genre ${String(i + 1).padStart(2, '0')} / ${all.length}`;
  $('gtitle').textContent = S.genre; $('gtitle').style.fontSize = S.genre.length > 13 ? 'clamp(40px,5.4vw,88px)' : '';
  posterTo(img(S.genre)); setScene(S.genre);''',
'''  $('genres').innerHTML = all.map(g => `<button data-g="${esc(g)}" aria-pressed="${g === S.genre}" class="gcard ${g === S.genre ? 'sel' : ''} ${g === CHATVOTE ? 'wide' : ''}" style="background-image:url('${img(g, 1)}');background-position:0% ${th(g).y}%"><span>${esc(g)}</span><i>${ic('check')}</i></button>`).join('');
  $('gidx').textContent = `Genre ${String(i + 1).padStart(2, '0')} / ${all.length}`;
  $('gtitle').textContent = S.genre; document.title = 'Biisivisa – ' + S.genre;
  posterTo(img(S.genre)); setScene(S.genre);''')
rep("function posterTo(src) { preload(src).then(() => { const P = $('poster'), a = P.querySelector('.bgA'), b = P.querySelector('.bgB');",
    "function posterTo(src) { preload(src).then(() => { const P = $('setup'), a = P.querySelector('.bgA'), b = P.querySelector('.bgB');")
rep("setTimeout(() => ALLG().forEach((g, k) => setTimeout(() => preload(img(g)), k * 120)), 800); // kuvat valmiiksi, ei välähdyksiä",
    "ALLG().forEach(g => prefetch(img(g, 1)));\nsetTimeout(() => ALLG().forEach((g, k) => setTimeout(() => preload(img(g)), k * 160)), 900); // taustat valmiiksi, ei välähdyksiä")

# asetukset dialogina
rep('''function setSum() { $('setSum').textContent = `${$('count').value} kysymystä · viive ${$('delay').value} s${$('auto').checked ? ' · itsestään' : ''}`; }
['count', 'delay', 'auto'].forEach(id => $(id).addEventListener('change', setSum)); setSum();
$('setBtn').onclick = () => $('settings').classList.toggle('hidden');
$('setDone').onclick = () => $('settings').classList.add('hidden');''',
'''function setSum() { $('setSum').textContent = `${$('count').value} kysymystä · viive ${$('delay').value} s${$('auto').checked ? ' · itsestään' : ''}${PREFS.bar ? '' : ' · ei baaria'}`; }
['count', 'delay', 'auto'].forEach(id => $(id).addEventListener('change', setSum));
const PF = { pBar: 'bar', pOwn: 'own', pTAuto: 'tAuto', pTSecs: 'tSecs', pTMax: 'tMax', pRot: 'rot', pSoft: 'soft' };
for (const [id, k] of Object.entries(PF)) { const el = $(id); if (el.type === 'checkbox') el.checked = !!PREFS[k]; else el.value = String(PREFS[k]);
  el.addEventListener('change', () => { PREFS[k] = el.type === 'checkbox' ? el.checked : +el.value; savePrefs(); setSum(); syncPrefs(); }); }
function syncPrefs() { $('pTSecs').disabled = !PREFS.tAuto || !PREFS.bar; $('pTMax').disabled = !PREFS.bar; }
syncPrefs(); setSum();
$('setBtn').onclick = () => { $('pHost').value = S.picks?.get('__host')?.d || ''; try { $('settings').showModal(); } catch { $('settings').setAttribute('open', ''); } };
$('pHost').addEventListener('change', () => setHostDrink($('pHost').value));
$('setDone').onclick = $('setX').onclick = () => $('settings').close();
$('resetPicks').onclick = () => { drinkChoices.clear(); S.picks = new Map(); const d = db(); const c = chanDb(d); c.picks = {}; dbSave(d); $('resetPicks').textContent = 'Juomavalinnat nollattu ✓'; setTimeout(() => { $('resetPicks').textContent = 'Nollaa juomavalinnat'; }, 2500); };
$('barPrevBtn').onclick = () => { $('settings').close(); barPreview(); };''')

# Twitch: pysyvä käyttäjä-id tagista
rep("    onChat(m[2].toLowerCase(), (tags['display-name'] || '').replace(/\\\\s/g, ' ') || m[2], m[3]);",
    "    onChat(m[2].toLowerCase(), (tags['display-name'] || '').replace(/\\\\s/g, ' ') || m[2], m[3], /^\\d+$/.test(tags['user-id'] || '') ? tags['user-id'] : '');")
rep('''function onChat(user, name, text) {
  const hostU = S.channel && user === S.channel, raw = text.trim();
  const dm = raw.match(/^!(?:drink|juoma)\\s+(.+)/i);
  if (dm) return drinkPick(hostU ? '__host' : user, hostU ? hostName() : name, dm[1]);''',
'''function onChat(user, name, text, uid) {
  const hostU = S.channel && user === S.channel, raw = text.trim();
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.*))?$/i); // !juoma ei koskaan ole ääni
  if (dm) return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || '');''')
rep("  S.votes.set(user, { name, i, t: (performance.now() - S.voteStart) / 1000 });",
    "  S.votes.set(user, { name, i, t: (performance.now() - S.voteStart) / 1000, id: uid || user });")
rep("  if (kind === 'pick') { const ds = ['lonkero', 'Karhu', 'jallu', 'Salmari', 'vesi', 'Guinness', 'B52', 'minttu', 'gin tonic', 'vehnäolut', 'siideri', 'Jäger', 'kossu', 'Lapin Kulta', 'mojito', 'kahvi']; shuffle(BOTS).slice(0, 7).forEach((b, i) => setTimeout(() => onChat('b_' + b, b, '!drink ' + ds[Math.floor(Math.random() * ds.length)]), 2500 + i * 2200)); return; }",
    "  if (kind === 'pick') { const ds = ['lonkero', 'kossu', 'kossuvissy', 'rommi kolalla', 'viski fantalla', 'gin sprite', 'tequila sunrise', 'west coast ipa', 'neipa', 'päärynäsidukka', 'punaviini', 'glögi', 'kilju', 'kahvi', 'pepsi max', 'vesi', 'Karhu', 'jallu', 'Guinness', 'b52', 'mojito', 'lakkalikööri', 'valkovenäläinen']; shuffle(BOTS).slice(0, window.__picks ?? 7).forEach((b, i) => setTimeout(() => onChat('b_' + b, b, (i % 4 ? '!juoma ' : '!drink ') + ds[Math.floor(Math.random() * ds.length)]), 2500 + i * 2200)); return; }")
rep("  if (kind === 'drink') { const lines = ['!juotu', '!juotu', 'kippis!', 'skål', '!juotu 🍺', 'ei oo reilua', 'mikä biisi se oli?', 'hyvä biisi', 'KIPPIS', 'tyhjä on']; S.drinkers.wrong.forEach(w => { if (Math.random() < .8) later(",
    "  if (kind === 'drink') { const lines = ['!juotu', '!juotu', 'kippis!', 'skål', '!juotu 🍺', 'ei oo reilua', 'mikä biisi se oli?', 'hyvä biisi', 'KIPPIS', 'tyhjä on']; S.drinkers.wrong.forEach(w => { if (Math.random() < (window.__drinkP ?? .8)) later(")
rep("  const n = Math.min(+$('bots').value || 0, BOTS.length);\n  shuffle(BOTS).slice(0, n).forEach(b => later(() => {",
    "  const NB = window.__botNames || BOTS, n = Math.min(+$('bots').value || 0, NB.length);\n  shuffle(NB).slice(0, n).forEach(b => later(() => {")
rep("    else { const ok = Math.random() < .55; const i = ok ? S.correct :",
    "    else { const ok = Math.random() < (window.__okP ?? .55); const i = ok ? S.correct :")

rep("function drawAuto() {", "function drawAuto() {")
rep("  $('nextBtn').firstChild.textContent = A.label + ' ▶ ';", "  $('nextLbl').textContent = A.label;")

# pelin aloitus: baarin kuvat valmiiksi
rep("  scrollTo(0, 0); $('setup').classList.add('hidden'); $('game').classList.remove('hidden'); $('chTagT').textContent = S.channel ? '#' + S.channel : 'testitila';",
    "  scrollTo(0, 0); $('setup').classList.add('hidden'); $('game').classList.remove('hidden'); $('chTagT').textContent = S.channel ? '#' + S.channel : 'testitila';\n  ['01-Savubaari', '02-Tammipöytä', '13-Savu', '14-Shottirivi'].forEach(f => prefetch('baari/' + f + '.webp'));\n  setTimeout(() => BiisiSeats.drinks.forEach((d, k) => setTimeout(() => prefetch('baari/' + d[0] + '.webp'), k * 80)), 4000);")

# kuuntelun aikana lukitut vastausrivit, levykuva takaisin
rep("  tvOff(); showVideo(false); $('opts').innerHTML = ''; $('timer').textContent = '';",
    "  tvOff(); showVideo(false); $('vinyl').src = 'kuvat/vinyyli.webp'; $('opts').innerHTML = [39, 48, 32].map((w, i) => `<div class=\"opt locked\"><div class=\"l\">${'ABC'[i]}</div><span class=\"mask\" style=\"width:${w}%\"></span>${ic('lock')}</div>`).join(''); $('timer').textContent = '';")
rep('''${S.qi === 0 ? '<div class="tip">Chat: kirjoita <b>!drink</b> ja juomasi, esim. <b>!drink lonkero</b>, niin se näkyy juomapöydässä.</div>' : ''}''',
    '''${S.qi === 0 && PREFS.own ? '<div class="tip">Valitse oma juomasi chatissa kirjoittamalla <b>!juoma</b> ja juoman nimi. Esim. <b>!juoma lonkero</b></div>' : ''}''')

# vaiheotsikot kuvakkeilla ja pehmeällä vaihdolla
rep('''function setP(label, head, sub) {
  if (label != null) $('plabel').innerHTML = label ? `<span class="wv sm"><i></i><i></i><i></i><i></i><i></i></span>${esc(label)}` : '';
  if (head != null) $('prompt').textContent = head;''',
'''const PIC = { 'Kuuntele': 'headphones', 'Stop': 'stop', 'Valmistaudu': 'timer', 'Äänestys käynnissä': 'chat', 'Striimiviive': 'timer', 'Laskenta': 'results', 'Paljastus': 'eye', 'Oikea vastaus': 'music' };
function setP(label, head, sub) {
  if (label != null) $('plabel').innerHTML = label ? `${ic(PIC[label] || 'wave')}${esc(label)}` : '';
  if (head != null && $('prompt').textContent !== head) { $('prompt').textContent = head; try { $('prompt').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch {} }''')

rep('''$('quitBtn').onclick = () => {
  const b = $('quitBtn');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '← Paina uudelleen: lopeta peli'; return setTimeout(() => { b.classList.remove('sure'); b.textContent = '← Genret'; }, 3000); }
  b.classList.remove('sure'); b.textContent = '← Genret';''',
'''$('quitBtn').onclick = () => {
  const b = $('quitBtn'), tx = b.querySelector('span');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); tx.textContent = 'Paina uudelleen: lopeta peli'; return setTimeout(() => { b.classList.remove('sure'); tx.textContent = 'Genret'; }, 3000); }
  b.classList.remove('sure'); tx.textContent = 'Genret';''')

# paljastus: kultainen nuottilevy
rep("  showVideo(true); try { player.playVideo(); } catch {} fade(0, 70, 3);",
    "  $('vinyl').src = 'kuvat/vastauslevy.webp'; showVideo(true); try { player.playVideo(); } catch {} fade(0, 70, 3);")

# ---------- juomapöytä: väärät vastaajat baariin moduulien kautta ----------
s0 = t.index('function toTable() {'); s1 = t.index('// juomisen ajaksi biisin paras kohta')
t = t[:s0] + open('/tmp/bvscripts/baari70_table.js', encoding='utf-8').read() + '\n' + t[s1:]

rep('''function drinkWarn() {
  S.phase = 'drinkwarn'; if (!$('pubTimer')) return;''', '''function drinkWarn() {
  if (S.phase !== 'drinkers') return; S.phase = 'drinkwarn';''')
rep("  $('pubTimer').classList.remove('hidden'); $('pubTimer').classList.add('wtime'); $('pubTimer').closest('.pub')?.classList.add('timing'); $('ptLbl').textContent = 'Juoma käteen';",
    "  $('pubTimer').classList.remove('hidden'); $('pubTimer').classList.add('wtime'); $('pub').classList.add('timing'); $('ptLbl').textContent = 'Juoma käteen';")
rep("  let n = 10; const show = () => { if (!$('dtNum')) return; $('dtNum').textContent = n;", "  let n = 10; const show = () => { if (S.phase !== 'drinkwarn') return; $('dtNum').textContent = n;")
rep("  const iv = setInterval(() => { n--; if (n > 0) return show(); clearInterval(iv); $('pubTimer')?.classList.remove('wtime');",
    "  const iv = setInterval(() => { if (S.phase !== 'drinkwarn') return clearInterval(iv); n--; if (n > 0) return show(); clearInterval(iv); $('pubTimer').classList.remove('wtime');")
rep("  S.phase = 'drinking'; bots('drink'); if (!$('dtNum')) return done();", "  S.phase = 'drinking'; bots('drink');")
rep("    if (!$('dtNum')) return clearInterval(iv);", "    if (S.phase !== 'drinking') return clearInterval(iv);")
rep('''      S.dk.forEach((c, u) => { if (!c.classList.contains('done')) { c.classList.add('late'); const r = S.kip.get(u); if (r) { r.late++; r.streak = 0; } } });
      const all = [...S.dk.values()].every(c => c.classList.contains('done'));''',
'''      S.dk.forEach((c, u) => { if (!c.done) { c.late = true; Bar.repaint(u); const r = S.kip.get(u); if (r) { r.late++; r.streak = 0; } } });
      const all = [...S.dk.values()].every(c => c.done);''')
rep('''  if (/kippis|sk[aå]l|juotu|tyhj|done|cheers|h[oö]lkyn|nam|🍺|🍻|glug|gulp/.test(t)) {
    if (!card.classList.contains('done')) {
      const wasLate = card.classList.contains('late');
      card.classList.add('done'); card.classList.remove('late'); sfx('ok');''',
'''  if (/kippis|sk[aå]l|juotu|tyhj|done|cheers|h[oö]lkyn|nam|🍺|🍻|glug|gulp/.test(t)) {
    if (!card.done) {
      const wasLate = card.late;
      card.done = true; card.late = false; Bar.repaint(isHost ? '__host' : user); sfx('ok');''')
rep('''function feed(who, text, reply, cls) {
  const f = $('feed'); if (!f) return;
  f.insertAdjacentHTML('afterbegin', `<div class="bub ${cls || ''}"><b>${esc(who)}:</b> ${esc(text)}${reply ? `<div class="rep">${esc(reply)}</div>` : ''}</div>`);
  while (f.children.length > 4) f.lastElementChild.remove();
}''', '''function feed(who, text, reply, cls) { // chat-teksti aina tekstisolmuina
  const f = $('feed'); if (!f || !Bar.visible()) return;
  const d = document.createElement('div'); d.className = 'bub ' + (cls || '');
  const b = document.createElement('b'); b.textContent = who + ':'; d.append(b, ' ' + text);
  if (reply) { const r = document.createElement('div'); r.className = 'rep'; r.textContent = reply; d.append(r); }
  f.prepend(d); while (f.children.length > 4) f.lastElementChild.remove();
}''')
rep('''    if (delay > 450) { $('roulette').textContent = '+1 bonusjuoma: ' + win; const w = S.drinkers.wrong.find(w => w.name === win); if (w) S.dk.get(w.u)?.classList.add('bonus'); sfx('buzz'); return done(); }''',
'''    if (delay > 450) { $('roulette').textContent = '+1 bonusjuoma: ' + win; const w = S.drinkers.wrong.find(w => w.name === win); const st = w && S.dk.get(w.u); if (st) { st.bonus = true; Bar.focus(w.u); Bar.repaint(w.u); } sfx('buzz'); return done(); }''')
rep("  $('bonusArea').innerHTML = `<div class=\"sub\" style=\"color:#fff\">Alle 20 % osasi, mutta juontaja tiesi! Bonusjuoma arvotaan…</div><div id=\"roulette\">…</div>`;",
    "  $('bonusArea').innerHTML = `<div class=\"sub\">Alle 20 % osasi, mutta juontaja tiesi! Bonusjuoma arvotaan…</div><div id=\"roulette\">…</div>`;")
rep('''function next() {
  clearLater(); tvOff();''', '''function next() {
  clearLater(); tvOff(); Bar.hide();''')
rep('''function end() {
  cancelWait(); clearLater(); tvOff();''', '''function end() {
  cancelWait(); clearLater(); tvOff(); Bar.hide();''')
rep("function newGame() { stopLoop(); cancelWait(); clearLater(); tvOff(); hideOv();", "function newGame() { stopLoop(); cancelWait(); clearLater(); tvOff(); Bar.hide(true); hideOv();")

# näppäimet: nuolet vaihtavat pöytää / genreä, Esc sulkee esikatselun
rep('''  if (S.phase === 'loop') { e.preventDefault(); leaveLoop(); return; }''',
'''  if (Bar.isPreview()) { if (e.key === 'Escape' || e.code === 'Space') { e.preventDefault(); Bar.hide(); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') Bar.step(e.key === 'ArrowLeft' ? -1 : 1); return; }
  if (document.querySelector('dialog[open]')) return;
  if (S.phase === 'loop') { e.preventDefault(); leaveLoop(); return; }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const d = e.key === 'ArrowLeft' ? -1 : 1; if (Bar.visible()) { e.preventDefault(); Bar.step(d); } else if (S.phase === 'setup' && !$('setup').classList.contains('hidden')) { e.preventDefault(); stepGenre(d); } return; }''')

# ---------- !juoma, maininnat ja kysymykset ----------
rep("// [tunnistus, kuva (DRINKS-indeksi), maininnat, kysymys, vaihtoehdot ('num' = numero 1–10)]\n", '')
s0 = t.index('const DK = ['); s1 = t.index('/* ---------- visualisointi')
t = t[:s0] + open('/tmp/bvscripts/baari70_drinks.js', encoding='utf-8').read() + '\n' + t[s1:]

# visualisointi: 128 palkkia, värit teemasta
rep("const V = { bpm: 120, prof: [1, .8, .8], t0: performance.now(), lvl: 0, bars: new Float32Array(56) };",
    "const V = { bpm: 120, prof: [1, .8, .8], t0: performance.now(), lvl: 0, bars: new Float32Array(64) };")
rep('''  const glow = g.createRadialGradient(cx, cy, R * .6, cx, cy, R * 1.9);
  glow.addColorStop(0, `rgba(62,240,255,${.16 * V.lvl + .04})`); glow.addColorStop(1, 'rgba(155,107,255,0)');''',
'''  TC.a = TC.a.map((v, i) => v + (TC.c1[i] - v) * .06); TC.b = TC.b.map((v, i) => v + (TC.c2[i] - v) * .06);
  const glow = g.createRadialGradient(cx, cy, R * .6, cx, cy, R * 1.9);
  glow.addColorStop(0, `rgba(${TC.a.map(Math.round)},${.16 * V.lvl + .04})`); glow.addColorStop(1, `rgba(${TC.b.map(Math.round)},0)`);''')
rep('''    const len = 5 + v * M * .19, hue = 186 + 84 * (.5 - .5 * Math.cos(a + Math.PI / 2));
    g.strokeStyle = `hsla(${hue},100%,${62 + v * 10}%,${.55 + v * .45})`;''',
'''    const len = 5 + v * M * .19, k = .5 + .5 * Math.cos(a + Math.PI / 2), cc = TC.a.map((x, j) => Math.round(x * k + TC.b[j] * (1 - k)));
    g.strokeStyle = `rgba(${cc},${.55 + v * .45})`;''')

rep("requestAnimationFrame(visFrame);\n\n/* ---------- äänet", "requestAnimationFrame(visFrame);\nwindow.__bv = { S, PREFS, Bar, drinkChoices, applyTheme, THEMES, onChat, barPreview }; // testejä varten\n\n/* ---------- äänet")

# STOP: biisi jää hiljaa taustamusiikiksi äänestyksen ja laskennan ajaksi (Ilari 18.12.), paljastus nostaa sen takaisin
rep("const VOTE_S = 20, MIN_LISTEN = 30, FADE_S = 5;", "const VOTE_S = 20, MIN_LISTEN = 30, FADE_S = 5, BG_VOL = 14; // BG_VOL: taustamusiikin voimakkuus STOPin jälkeen")
rep("  setP('Stop', 'Musiikki hiljenee…', ''); $('vinyl').classList.remove('spin');\n  const after = () => { try { player.pauseVideo(); } catch {} S.phase = 'pre';",
    "  setP('Stop', 'Musiikki hiljenee taustalle…', ''); $('vinyl').classList.remove('spin');\n  const after = () => { S.phase = 'pre';")
rep("  fade(player.getVolume?.() ?? 100, 0, FADE_S, after);\n}", "  fade(player.getVolume?.() ?? 100, BG_VOL, FADE_S, after); // ei pysäytystä: jää soimaan hiljaa\n}")
rep("showVideo(true); try { player.playVideo(); } catch {} fade(0, 70, 3);", "showVideo(true); try { player.unMute?.(); player.playVideo(); } catch {} fade(Math.min(player?.getVolume?.() ?? 0, 70), 70, 3);")
# rikkinäiset videot: ohitus heti, muistetaan selaimessa eikä niitä arvota uudestaan
rep("      onError: () => { if (S.phase === 'listen' || S.phase === 'countdown' || S.phase === 'intro') { toast('Kappale ei toimi, vaihdetaan toiseen'); S.queue.length ? loadSong() : end(); } } } });",
    "      onError: () => { if (!S.song || !['listen', 'countdown', 'intro'].includes(S.phase)) return; markBad(S.song.id); clearInterval(S.cdIv); clearInterval(fadeIv); toast('Kappale ei toimi, vaihdetaan toiseen'); S.queue.length ? loadSong() : end(); } } });\n}\nconst BAD_KEY = 'biisivisa_rikki', BAD = new Set((() => { try { return JSON.parse(localStorage.getItem(BAD_KEY) || '[]'); } catch { return []; } })());\nfunction markBad(id) { BAD.add(id); try { localStorage.setItem(BAD_KEY, JSON.stringify([...BAD].slice(-400))); } catch {}")
rep("  const iv = setInterval(() => { n--; if (n > 0) return show(); clearInterval(iv); hideOv();", "  clearInterval(S.cdIv); const iv = S.cdIv = setInterval(() => { n--; if (n > 0) return show(); clearInterval(iv); hideOv();")
rep("  const order = list => [...shuffle(list.filter(s => !played.has(s.id))), ...shuffle(list.filter(s => played.has(s.id)))];",
    "  const order = list => { list = list.filter(s => !BAD.has(s.id)); return [...shuffle(list.filter(s => !played.has(s.id))), ...shuffle(list.filter(s => played.has(s.id)))]; };")

# Suomi-genren biisit (g: 'Suomi') eivät saa tuplata genrevalikkoa
rep("const GENRES = [...new Set(SONGS.map(s => s.g))].concat(SONGS.some(s => s.fi) ? ['Suomi'] : []).sort(",
    "const GENRES = [...new Set(SONGS.map(s => s.g).concat(SONGS.some(s => s.fi) ? ['Suomi'] : []))].sort(")
# Nirmo pikanapiksi (Ilari 18.12.)
rep("const STREAMERS = ['ilaris', 'omaquu'];", "const STREAMERS = ['ilaris', 'omaquu', 'nirmo'];")
# !juoma-vinkki: pelin alussa, uusille pelaajille ja välillä vapaina hetkinä (Ilari 18.12.)
rep("function pickChip(file, name, text) {", "function pickChip(file, name, text, ms = 6000, cls = '') {")
rep("  const el = document.createElement('div'); el.className = 'pick';\n  if (file)", "  const el = document.createElement('div'); el.className = 'pick' + (cls ? ' ' + cls : '');\n  if (file)")
rep("  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 6000);\n}",
"""  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, ms);
}
const TIP_TXT = 'kirjoita chattiin !juoma ja juoman nimi, esim. !juoma lonkero';
const inGame = () => !$('game').classList.contains('hidden');
function drinkTip(title, text, ms = 11000) { if (!PREFS.own || !inGame()) return; S.lastTip = Date.now(); pickChip(null, title, text, ms, 'tip'); }
const joinNames = n => n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' ja ' + n[n.length - 1];
function noteNew(id, name) { // katsojan ensimmäinen viesti tässä pelissä: uusi pelaaja saa tervetulotoivotuksen ja !juoma-ohjeen
  if (!PREFS.own || !S.tipSeen || S.tipSeen.has(id) || !inGame()) return;
  S.tipSeen.add(id);
  const d = db(), c = chanDb(d), known = c.all[name] || c.seen?.[id]; (c.seen ??= {})[id] = 1; dbSave(d);
  if (known || S.picks?.has(id)) return;
  S.newbies.push(name); if (S.tipT) return;
  const wait = Math.max(0, (S.lastTip || 0) + 20000 - Date.now()) + 1500; // vähintään 20 s edellisestä vinkistä, uudet kootaan yhteen
  S.tipT = setTimeout(() => { S.tipT = null; const n = S.newbies.splice(0, 3), more = S.newbies.length; S.newbies = [];
    if (n.length) drinkTip('Tervetuloa ' + (more ? n.join(', ') + ' ja muut uudet' : joinNames(n)) + '!', 'valitse oma juomasi: ' + TIP_TXT.replace('kirjoita chattiin ', ''), 12000); }, wait);
}
function freeTip() { // vapaa hetki: muistutus, jos joku pelaaja juo vielä pelin valitsemaa juomaa
  if (!S.tipSeen || Date.now() - (S.lastTip || 0) < 45000) return;
  const free = [...S.tipSeen].filter(id => !S.picks?.has(id)).length;
  if (free) drinkTip('Vinkki', 'oman juoman voi valita koska tahansa: ' + TIP_TXT.replace('kirjoita chattiin ', 'kirjoita '), 11000);
}""")
rep("  if (dm) return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || '');",
    "  if (dm) { S.tipSeen?.add(uid || user); return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || ''); }\n  if (!hostU && !user.startsWith('__')) noteNew(uid || user, name);")
rep("S.lastAsk = -9; S.answers = []; S.ask = null; stopLoop(); bots('pick');",
    "S.lastAsk = -9; S.answers = []; S.ask = null; stopLoop(); bots('pick');\n  S.tipSeen = new Set(); S.newbies = []; clearTimeout(S.tipT); S.tipT = null; S.lastTip = 0; setTimeout(() => drinkTip('Valitse oma juomasi', TIP_TXT, 13000), 3500); // pelin alku")
rep("  S.ask = null; S.song = s; S.phase = 'intro';", "  if (S.qi > 0 && S.qi % 4 === 0) setTimeout(freeTip, 2500); // välillä vapaa hetki: muistutus\n  S.ask = null; S.song = s; S.phase = 'intro';")

# ---------- Nirmo AI -juontaja (Nirmo-Baaripoyta.zip, Ilari 18.12.) ----------
import json as _json
_nl = open('/tmp/bvscripts/nirmo_src/nirmo_lines.json', encoding='utf-8').read()
_hahmo = open('/tmp/bvscripts/nirmo_src/hahmo.js', encoding='utf-8').read().replace('window.makeSanta = function makeSanta(', 'const makeSanta = function makeSanta(')
_talvi = open('/tmp/bvscripts/nirmo_src/talvi.js', encoding='utf-8').read().replace("'use strict';", '', 1)
assert 'const makeSanta' in _hahmo and 'async function landscape' in _talvi
_nj = open('/tmp/bvscripts/baari70_nirmo.js', encoding='utf-8').read()
_nj = _nj.replace('/*NIRMO_LINES*/null', _json.dumps(_json.loads(_nl), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
_nj = _nj.replace('/*NIRMO_GL*/', '\n' + _hahmo + '\n' + _talvi + '\n')
assert '/*NIRMO' not in _nj
rep("window.__bv = { S, PREFS, Bar, drinkChoices, applyTheme, THEMES, onChat, barPreview }; // testejä varten",
    _nj + "\nwindow.__bv = { S, PREFS, Bar, drinkChoices, applyTheme, THEMES, onChat, barPreview, Nirmo }; // testejä varten")
_nc = open('/tmp/bvscripts/nirmo.css', encoding='utf-8').read()
rep("</style>", _nc + "\n</style>")
# kanavayhteys: Nirmo aktivoituu kanavalla #nirmo vain, kun yhteys on oikeasti auki
rep("$('channel').value = ch; S.channel = ch; clearTimeout(wsRetry);", "$('channel').value = ch; S.channel = ch; S.joined = null; clearTimeout(wsRetry);")
rep("if (/ 366 /.test(line)) { status('Yhdistetty chattiin #' + ch, true);", "if (/ 366 /.test(line)) { S.joined = ch; status('Yhdistetty chattiin #' + ch, true);")
rep("ws.onclose = () => { status('Yhteys katkesi, yhdistetään uudelleen…');", "ws.onclose = () => { S.joined = null; status('Yhteys katkesi, yhdistetään uudelleen…');")
rep("S.channel = ''; status('Testitila');", "S.channel = ''; S.joined = null; status('Testitila');")
# pelin tapahtumat
rep("setTimeout(() => drinkTip('Valitse oma juomasi', TIP_TXT, 13000), 3500); // pelin alku", "setTimeout(() => drinkTip('Valitse oma juomasi', TIP_TXT, 13000), 3500); Nirmo.gameStart(); // pelin alku")
rep("  if (free) drinkTip('Vinkki',", "  if (free) Nirmo.tip();\n  if (free) drinkTip('Vinkki',")
rep("    if (n.length) drinkTip('Tervetuloa '", "    if (n.length) Nirmo.newPlayers(n);\n    if (n.length) drinkTip('Tervetuloa '")
rep("    colEl(S.correct).classList.add('right'); sfx('ok');", "    colEl(S.correct).classList.add('right'); sfx('ok'); Nirmo.result();")
rep("onPage: showSay, info:", "onPage: () => { showSay(); Nirmo.table(); }, info:")
rep("function end() {\n  cancelWait(); clearLater();", "function end() {\n  cancelWait(); clearLater(); Nirmo.finishGame();")
rep("  if (am) return askAnswer(user, name, am[1]);", "  if (am) return askAnswer(user, name, am[1]);\n  const nmm = raw.match(/^!nimi\\s+(pois|päälle|paalle|on|off)\\s*$/i); // Nirmon nimikuittausten esto omalle nimelle\n  if (nmm) return Nirmo.nameOpt(uid || user, /pois|off/i.test(nmm[1]));")
open(DST, 'w', encoding='utf-8').write(t)
print('ok', len(t) // 1024, 'KB')
