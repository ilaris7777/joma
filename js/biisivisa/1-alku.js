/* Biisivisa: 1-alku.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
const SONGS = globalThis.BIISIT;
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
const ORDER = ['Pop', 'Rock', 'Hip hop', 'R&B', 'EDM', 'Metal', 'Heavy', '2000-luvun hitit', 'Hardstyle', 'Hardcore', 'Trance', '303', 'Dubstep', "90's dance", 'Suomalainen iskelmä', 'Suomirock 80–90', 'Synthwave', "80's disco", 'Suomi', 'Elokuvat ja Sarjat'];
const GENRES = [...new Set(SONGS.map(s => s.g).concat(SONGS.some(s => s.fi) ? ['Suomi'] : []))].sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
const MIX = 'Sekoitus', CHATVOTE = 'Chat äänestää';
// 19 genren teemat (Baari-70 / Teemat/genret.js): tausta, korostusväri, toinen valo, paneelin sävy, otsikkotyyli, polttopiste, otsikon koko
const THEMES = {"Pop": {"f": "01-Pop", "a": "#ff96cf", "l": "#ffb59e", "k": "#220e20", "s": "pop", "x": 26, "y": 31, "z": 116}, "Rock": {"f": "02-Rock", "a": "#ffad56", "l": "#ff735a", "k": "#1c1211", "s": "rock", "x": 27, "y": 38, "z": 116}, "Hip hop": {"f": "03-Hip-hop", "a": "#ffba63", "l": "#79c4ff", "k": "#101928", "s": "block", "x": 24, "y": 47, "z": 94}, "R&B": {"f": "04-RnB", "a": "#ffae8b", "l": "#e991de", "k": "#210e1b", "s": "soul", "x": 27, "y": 25, "z": 120}, "EDM": {"f": "05-EDM", "a": "#42f3ff", "l": "#aa83ff", "k": "#081227", "s": "pulse", "x": 27, "y": 45, "z": 128}, "Metal": {"f": "06-Metal", "a": "#c7e9ff", "l": "#7cabc7", "k": "#0c171e", "s": "steel", "x": 29, "y": 35, "z": 115}, "Heavy": {"f": "07-Heavy", "a": "#ffb452", "l": "#ff6045", "k": "#1f100e", "s": "heavy", "x": 28, "y": 34, "z": 110}, "2000-luvun hitit": {"f": "08-2000-luvun-hitit", "a": "#b5d5ff", "l": "#f6a4ed", "k": "#181329", "s": "bubble", "x": 25, "y": 47, "z": 62}, "Hardstyle": {"f": "09-Hardstyle", "a": "#ffb13e", "l": "#ff8041", "k": "#20120b", "s": "block", "x": 26, "y": 40, "z": 89}, "Hardcore": {"f": "10-Hardcore", "a": "#ff6967", "l": "#ffad92", "k": "#200c11", "s": "steel", "x": 30, "y": 58, "z": 87}, "Dubstep": {"f": "11-Dubstep", "a": "#beff48", "l": "#c48bff", "k": "#121022", "s": "pulse", "x": 25, "y": 50, "z": 91}, "90's dance": {"f": "12-90s-dance", "a": "#67ffdc", "l": "#ff83e0", "k": "#1a1031", "s": "retro", "x": 26, "y": 32, "z": 76}, "Suomalainen iskelmä": {"f": "13-Suomalainen-iskelmä", "a": "#ffda8b", "l": "#ffa573", "k": "#1c190f", "s": "folk", "x": 26, "y": 50, "z": 62}, "Suomirock 80–90": {"f": "14-Suomirock-80-90", "a": "#ffbf90", "l": "#a1c8cc", "k": "#1d1816", "s": "rock", "x": 27, "y": 45, "z": 62}, "Synthwave": {"f": "15-Synthwave", "a": "#ff72be", "l": "#6beaff", "k": "#1b0c2b", "s": "retro", "x": 28, "y": 51, "z": 79}, "80's disco": {"f": "16-80s-disco", "a": "#ffcf7e", "l": "#ff81bd", "k": "#210f1b", "s": "disco", "x": 24, "y": 40, "z": 85}, "Suomi": {"f": "17-Suomi", "a": "#8cd6ff", "l": "#e0efff", "k": "#071831", "s": "nordic", "x": 24, "y": 47, "z": 107}, "Sekoitus": {"f": "18-Sekoitus", "a": "#50eedc", "l": "#ffae56", "k": "#071d21", "s": "pop", "x": 27, "y": 50, "z": 88}, "Trance": {"f": "20-Trance", "a": "#7fd8ff", "l": "#c08bff", "k": "#0e0b2a", "s": "pulse", "x": 70, "y": 40, "z": 116}, "303": {"f": "21-303", "a": "#c6ff3a", "l": "#ffe14a", "k": "#0d1a08", "s": "block", "x": 72, "y": 55, "z": 130}, "Elokuvat ja Sarjat": {"f": "22-Elokuvat-ja-Sarjat", "a": "#ffc65c", "l": "#ff6a5e", "k": "#210b0e", "s": "disco", "x": 26, "y": 60, "z": 62}, "Chat äänestää": {"f": "19-Chat-äänestää", "a": "#c0a3ff", "l": "#57f4f4", "k": "#1a102a", "s": "bubble", "x": 24, "y": 40, "z": 62}};
const th = g => THEMES[g] || THEMES['EDM'];
const img = (g, small) => `kuvat/genret/${small ? 'pienet/' : ''}${th(g).f}.webp`;
const preImg = {};
const TC = { c1: [66, 243, 255], c2: [170, 131, 255], a: [66, 243, 255], b: [170, 131, 255] }; // visualisoinnin värit seuraavat teemaa
let curTheme = '';
let sceneWant = ''; // nopeasti vaihdettaessa hitaammin latautunut vanha kuva ei saa jäädä taustaksi
function setScene(g) { const src = img(g); sceneWant = src; applyTheme(g); preload(src).then(() => { if (sceneWant === src) document.documentElement.style.setProperty('--scene', `url("${absUrl(src)}")`); }); }
const COMMON = ['Pop','Rock','Hip hop','R&B','EDM','Metal','2000-luvun hitit',"90's dance","80's disco",'Suomi'];
let VOTE_S = 5; const MIN_LISTEN = 30, AUTO_STOP = 60, LONG_STOP = 120, FADE_S = 5, BG_VOL = 14;
// NOPEUS (Ilari 2026-12-19): vastaaminen alkaa jo biisin soidessa: vaihtoehdot näkyvät OPEN_AT s kuuntelun jälkeen.
// Oikeasta vastauksesta 200 p + nopeusbonus (max SPEED_MAX), joka hupenee SPEED_S sekunnissa (js/yhteiset/pisteet.js).
// Ilari 2026-12-19: kaikki neljä vaihtoehtoa tulevat yhtä aikaa ja teksti paljastuu hiljalleen vasemmalta oikealle (REVEAL_S).
const OPEN_AT = 5, REVEAL_S = JomaVaihto.KESTO, SPEED_MAX = 100, SPEED_S = 45;
const INTRO_LISA = 5; // s: intro odottaa enintään näin kauan lisää, jos biisi ei ole vielä alkanut soida
let MODE = (() => { try { return localStorage.getItem('joma_bv_moodi') === 'esittaja' ? 'esittaja' : 'biisi'; } catch { return 'biisi'; } })();
const isArt = () => MODE === 'esittaja' && !S.song?.n; // elokuvagenressä arvataan aina teosta (8-elokuvat.js)
const VOTING = ['listen', 'fade', 'vote', 'grace'];
const canVote = () => VOTING.includes(S.phase) && (S.shown || 0) > 0; // BG_VOL: taustamusiikin voimakkuus STOPin jälkeen
const GAME_ID = 'biisivisa', GAME_NAME = 'Biisivisa', GAME_GEN = 'Biisivisan'; // tietäjät-lista on pelikohtainen
// baarin asetukset (tallentuvat selaimeen)
const PREF_KEY = 'biisivisa_asetukset';
const PREFS = Object.assign({ bar: true, own: true, tAuto: true, tSecs: 8, tMax: 6, rot: true, soft: false }, (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { return {}; } })());
const drinkChoices = JuomaChat.create(); // !juoma / !drink -valinnat, avaimena Twitchin pysyvä käyttäjä-id
const SOFT_IDS = [67, 68, 69, 70, 71, 72, 74, 73, 11, 75]; // alkoholittomat kuvat
const MIN_KIP = 1.5; // nopeampi kippis ei kelpaa ennätykseksi
const LOOP_IDLE = 40, LOOP_EACH = 14; // taustakierto pelin jälkeen
const BOTS = ['Pekka_92','kaljakoira','Mirja','TuopinTeemu','huurteinen','SaunaSami','DJ_Rauha','hevi_heikki','Liisa87','Ronja','kossu_kalle','Jaana','pirkko_pop','Masa','Ville_V','tanssiTiina','Esa','Mökki_Make','neon_nina','Kari'];
const disp = s => s.n ? s.n : s.a.split(' ft. ')[0] + ' – ' + s.t;

const S = { channel: '', genre: '', total: 10, qi: -1, queue: [], song: null, opts: [], correct: 0, phase: 'setup',
  votes: new Map(), voteStart: 0, host: null, hostT: 0, listened: 0, stopAt: AUTO_STOP, lastCt: 0, durOk: false, game: {}, kip: new Map(), gvotes: null, gopts: [], drinkers: null, timers: [] };
S.picks = new Map(); S.said = new Set(); S.qUsed = new Set(); S.answers = [];

/* ---------- tilastot ---------- */
const KEY = 'juomapelit_v1';

/* ---------- setup UI ---------- */
if (location.protocol === 'file:') $('fileWarn').classList.remove('hidden');
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; $('testMode').checked = false; connect(); };
const ALLG = () => [...GENRES, MIX, CHATVOTE];
let posterTop = 'A';
let posterWant = '';
function posterTo(src) { posterWant = src; preload(src).then(() => { if (posterWant !== src) return; const P = $('setup'), a = P.querySelector('.bgA'), b = P.querySelector('.bgB'); const [on, off] = posterTop === 'A' ? [b, a] : [a, b]; on.style.backgroundImage = `url("${src}")`; on.style.opacity = 1; off.style.opacity = 0; posterTop = posterTop === 'A' ? 'B' : 'A'; }); }
function drawGenres() {
  const all = ALLG(), i = all.indexOf(S.genre);
  $('genres').innerHTML = all.map(g => `<button data-g="${esc(g)}" aria-pressed="${g === S.genre}" class="gcard ${g === S.genre ? 'sel' : ''} ${g === CHATVOTE ? 'wide' : ''}" style="background-image:url('${img(g, 1)}');background-position:0% ${th(g).y}%"><span>${esc(g)}</span><i>${ic('check')}</i></button>`).join('');
  // Ilari 2026-12-19: genreä ei valita valmiiksi, juontaja valitsee itse. Siihen asti neutraali tausta.
  const g0 = S.genre || MIX; $('startBtn').classList.toggle('odottaa', !S.genre); if (S.genre) $('startMsg').textContent = '';
  $('gidx').textContent = S.genre ? `Genre ${String(i + 1).padStart(2, '0')} / ${all.length}` : `${all.length} genreä`;
  $('gtitle').textContent = S.genre || 'Valitse genre'; document.title = 'Biisivisa' + (S.genre ? ' – ' + S.genre : '');
  posterTo(img(g0)); setScene(g0);
  if (window.FilmValmis) filmSetup(S.genre);
  if (window.GenreInfoValmis) { if (S.genre) GenreInfo.onGenre(S.genre, true); else { GenreInfo.stop(); GenreInfo.onGenre('', false); } } // (typeof ei käy: julkaisun nipussa const on silloin vielä alustamatta) // esikuuntelu + tietoruutu (7-genretieto.js)
}
drawGenres();
// Valikon kortit käyttävät pieniä kuvia; isoa taustaa ei esiladata kaikille genreille (Pagesin latausraja), posterTo lataa valitun.
$('genres').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.genre = b.dataset.g; drawGenres(); };
$('gPrev').onclick = () => stepGenre(-1); $('gNext').onclick = () => stepGenre(1);
$('fsBtn').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch {} };
function drawMode() { document.querySelectorAll('#modePick button').forEach(b => b.classList.toggle('on', b.dataset.m === MODE)); }
document.querySelectorAll('#modePick button').forEach(b => b.addEventListener('click', () => { MODE = b.dataset.m; try { localStorage.setItem('joma_bv_moodi', MODE); } catch {} drawMode(); }));
drawMode();
function setSum() { $('setSum').textContent = `${$('count').value}\u00a0biisiä · ${$('voteS').value}\u00a0s · viive\u00a0${$('delay').value}\u00a0s${PREFS.bar ? '' : ' · ei\u00a0baaria'}`; } // sitovat välilyönnit: "8 s" ei katkea kahdelle riville
['count', 'delay', 'voteS'].forEach(id => $(id).addEventListener('change', setSum));
const PF = { pBar: 'bar', pOwn: 'own', pTAuto: 'tAuto', pTSecs: 'tSecs', pTMax: 'tMax', pRot: 'rot', pSoft: 'soft' };
for (const [id, k] of Object.entries(PF)) { const el = $(id); if (el.type === 'checkbox') el.checked = !!PREFS[k]; else el.value = String(PREFS[k]);
  el.addEventListener('change', () => { PREFS[k] = el.type === 'checkbox' ? el.checked : +el.value; savePrefs(); setSum(); syncPrefs(); }); }
function syncPrefs() { $('pTSecs').disabled = !PREFS.tAuto || !PREFS.bar; $('pTMax').disabled = !PREFS.bar; }
syncPrefs(); setSum();
$('setBtn').onclick = () => { $('pHost').value = S.picks?.get('__host')?.d || ''; try { $('settings').showModal(); } catch { $('settings').setAttribute('open', ''); } };
$('pHost').addEventListener('change', () => setHostDrink($('pHost').value));
$('setDone').onclick = $('setX').onclick = () => $('settings').close();
$('resetPicks').onclick = () => { drinkChoices.clear(); S.picks = new Map(); const d = db(); const c = chanDb(d); c.picks = {}; dbSave(d); $('resetPicks').textContent = 'Juomavalinnat nollattu ✓'; setTimeout(() => { $('resetPicks').textContent = 'Nollaa juomavalinnat'; }, 2500); };
$('barPrevBtn').onclick = () => { $('settings').close(); barPreview(); };
$('host').prepend($('test'));
$('testMin').onclick = () => { $('test').classList.toggle('min'); $('testMin').textContent = $('test').classList.contains('min') ? 'avaa' : 'pienennä'; };
$('connectBtn').onclick = () => { $('testMode').checked = false; connect(); };
$('channel').onkeydown = e => { if (e.key === 'Enter') connect(); };
if (/[?&]testi\b/.test(location.search)) { $('testOr').classList.remove('hidden'); $('testBtn').classList.remove('hidden'); }
$('testBtn').onclick = () => { $('testMode').checked = true; if (ws) { ws.onclose = null; ws.close(); ws = null; } S.channel = ''; S.joined = null; status('Testitila'); toSetup(); };
$('changeChat').onclick = () => { GenreInfo.stop(); $('setup').classList.add('hidden'); $('connect').classList.remove('hidden'); $('testMode').checked = false; $('test').classList.add('hidden'); };
$('resetBtn').onclick = () => { const b = $('resetBtn'); if (b.dataset.sure) { const d = db(); delete d[chKey()]; dbSave(d); b.textContent = 'Tilastot nollattu'; delete b.dataset.sure; } else { b.dataset.sure = 1; b.textContent = 'Paina uudelleen: nollaa kanavan ' + chKey() + ' tilastot'; } };
$('startBtn').onclick = start;

/* ---------- Chat (Twitch / Kick, js/yhteiset/chat.js) ---------- */
let ws, wsRetry;
function onChat(user, name, text, uid) {
  const hostU = S.channel && user === S.channel, raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim();
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i); // !juoma ei koskaan ole ääni
  if (dm) { S.tipSeen?.add(uid || user); JOK('!juoma'); return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || ''); }
  if (!hostU && !user.startsWith('__')) noteNew(uid || user, name);
  const am = raw.match(/^!(?:vastaa|answer|v)\s+(.+)/i);
  if (am) { JOK('!vastaa (Nirmon kysymys)'); return askAnswer(user, name, am[1]); }
  const nmm = raw.match(/^!nimi\s+(pois|päälle|paalle|on|off)\s*$/i); // Nirmon nimikuittausten esto omalle nimelle
  if (nmm) { JOK('!nimi'); return Nirmo.nameOpt(uid || user, /pois|off/i.test(nmm[1])); }
  if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone', 'reveal'].includes(S.phase)) {
    if (S.phase === 'reveal') return JNO('vastausaika on jo päättynyt (paljastus)');
    JOK('juomapöydän viesti (!juotu / kommentti)'); drinkChat(user, name, raw); return;
  }
  if (hostU && !['gvote', 'rvote'].includes(S.phase)) { hostChat(raw); return; } // juontaja: chattivastaus = juontajan vastaus; aihe- ja kilpajuoksuäänestys kuten muilla
  const t = raw.toLowerCase();
  if (S.phase === 'gvote') { const m = t.match(/^!?([123])(?![\p{L}\p{N}'’-])/u); if (!m) return JNO('genreäänestyksessä vain 1, 2 tai 3'); if (S.gvotes.has(user)) return JNO('on jo äänestänyt genreä'); S.gvotes.set(user, +m[1] - 1); drawGVote(); return JOK('genreääni ' + m[1]); }
  if (!canVote()) return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'countdown', 'intro'].includes(S.phase) ? ': vaihtoehdot eivät ole vielä näkyvissä' : ''));
  const i = JomaChat.kirjain(raw); if (i < 0) return JNO('ei A–D-vastaus'); if (S.votes.has(user)) return JNO('vain ensimmäinen vastaus lasketaan (oli ' + 'ABCD'[S.votes.get(user).i] + ')');
  if (i >= (S.opts?.length || 4)) return JNO('vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');
  if (i >= S.shown) return JNO('vaihtoehto ' + 'ABCD'[i] + ' ei ole vielä näkyvissä');
  S.votes.set(user, { name, i, t: (performance.now() - S.voteStart) / 1000, id: uid || user });
  drawVoters(); JOK('vastaus ' + 'ABCD'[i]);
}
$('testIn').onkeydown = e => { if (e.key !== 'Enter') return; const v = $('testIn').value.trim(); const sp = v.indexOf(' '); if (sp > 0) onChat('t_' + v.slice(0, sp).toLowerCase(), v.slice(0, sp), v.slice(sp + 1)); $('testIn').value = ''; };
function bots(kind) {
  if (!isTest()) return;
  if (kind === 'pick') { const ds = ['lonkero', 'kossu', 'kossuvissy', 'rommi kolalla', 'viski fantalla', 'gin sprite', 'tequila sunrise', 'west coast ipa', 'neipa', 'päärynäsidukka', 'punaviini', 'glögi', 'kilju', 'kahvi', 'pepsi max', 'vesi', 'Karhu', 'jallu', 'Guinness', 'b52', 'mojito', 'lakkalikööri', 'valkovenäläinen']; shuffle(BOTS).slice(0, window.__picks ?? 7).forEach((b, i) => setTimeout(() => onChat('b_' + b, b, (i % 4 ? '!juoma ' : '!drink ') + ds[Math.floor(Math.random() * ds.length)]), 2500 + i * 2200)); return; }
  if (kind === 'drink') { const lines = ['!juotu', '!juotu', 'kippis!', 'skål', '!juotu 🍺', 'ei oo reilua', 'mikä biisi se oli?', 'hyvä biisi', 'KIPPIS', 'tyhjä on']; S.drinkers.wrong.forEach(w => { if (Math.random() < (window.__drinkP ?? .8)) later(() => onChat(w.u, w.name, lines[Math.floor(Math.random() * lines.length)]), 1500 + Math.random() * 15000); }); later(() => onChat('b_katsoja', 'Katsoja_Kalle', 'hahah'), 4000); return; }
  const NB = window.__botNames || BOTS, n = Math.min(+$('bots').value || 0, NB.length);
  shuffle(NB).slice(0, n).forEach(b => later(() => {
    if (kind === 'gvote') onChat('b_' + b, b, '!' + (1 + Math.floor(Math.random() * 3)));
    else { const ok = Math.random() < (window.__okP ?? .55); const i = ok ? S.correct : shuffle(S.opts.map((_, x) => x).filter(x => x !== S.correct))[0]; if (i >= S.shown && S.phase === 'listen') return later(() => onChat('b_' + b, b, 'abcd'[i]), 1000); onChat('b_' + b, b, 'abcd'[i]); }
  }, 800 + Math.random() * (kind === 'gvote' ? 9000 : 16000)));
}

/* ---------- YouTube ---------- */
let player, ytApi = new Promise(r => { window.onYouTubeIframeAPIReady = r; });
(function lataaYt() { const tag = document.createElement('script'); tag.src = 'https://www.youtube.com/iframe_api'; tag.onerror = () => { tag.remove(); setTimeout(lataaYt, 5000); }; document.head.append(tag); })();
async function play(id) { // ladataan hiljaisena, ääni nousee kun lähtölaskenta loppuu
  await ytApi;
  if (player) { if (player.loadVideoById) { clearInterval(fadeIv); player.mute?.(); player.setVolume(0); player.loadVideoById(id, 0); } return; }
  player = new YT.Player('yt', { videoId: id, playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, rel: 0, playsinline: 1 },
    events: { onReady: e => { JomaVol.wrapYT(e.target); if (S.phase === 'setup') { e.target.stopVideo(); return; } /* peli lopetettiin ennen kuin soitin oli valmis */ e.target.setVolume(0); S.phase === 'listen' ? fade(0, 100, nousu()) : e.target.mute?.(); if (S.song && e.target.getVideoData?.().video_id !== S.song.id) e.target.loadVideoById(S.song.id, 0); else e.target.playVideo(); },
      onStateChange: e => { Mainos.tila(); if (e.data === 1 && S.phase === 'listen' && S.listened < .3) fade(0, 100, nousu()); /* biisi alkoi vasta nyt (hidas lataus tai mainos): ääni nousee eikä hyppää täysille */ if (e.data === 0) S.phase === 'listen' ? stop(true) : filmLoop(); },
      onError: e => { if (S.song && ['listen', 'countdown', 'intro'].includes(S.phase)) vaihdaBiisi('Kappale ei toimi, vaihdetaan toiseen', e?.data); } } });
}
/* Mainokset (Ilari 2026-12-24): YouTube voi näyttää mainoksen aina, kun uusi video ladataan. Mainoksen aikana soittimen tila on -1 ja
   getCurrentTime() etenee (mainoksen aika); jumissa oleva video on myös -1, mutta aika seisoo. Mitattu oikealla soittimella.
   Mainosta ei peitetä eikä ohiteta pelin toimesta: se näytetään, jotta juontaja voi painaa YouTuben omaa Ohita-nappia, ja lähtölaskenta
   odottaa sen loppuun. Biisiä ei vaihdeta mainoksen takia, koska uusi lataus voi tuoda uuden mainoksen. */
const Mainos = (() => {
  let on = false, ct = 0, id = '', liike = 0, nousut = 0; // liike = milloin mainoksen aika viimeksi eteni
  function tila() {
    if (!player?.getPlayerState) return;
    const now = performance.now(), t = player.getCurrentTime() || 0, v = S.song?.id || '';
    if (player.getPlayerState() !== -1 || v !== id) { id = v; ct = t; nousut = 0; return aseta(false); }
    if (t > ct) { nousut++; liike = now; } ct = t;
    if (nousut >= 2) aseta(now - liike < 8000); // jos aika seisoo 8 s, kyse on jumista: jumivahti hoitaa
  }
  function aseta(x) {
    const b = $('ytBox'), piilossa = !$('media').classList.contains('vid'), ov = $('ov');
    on = x; b.classList.toggle('ad', x);
    b.classList.toggle('mainos', x && piilossa); ov.classList.toggle('mainos', x && piilossa);
    b.classList.toggle('keski', x && piilossa && !ov.classList.contains('hidden'));
  }
  setInterval(tila, 100);
  return { tila, on: () => on };
})();
/* Rikkinäiset biisit. Pysyvästi muistetaan vain videot, jotka YouTube ilmoittaa poistetuiksi tai upotuskielletyiksi (100, 101, 150);
   muut virheet koskevat vain tätä istuntoa. Vanha lista (biisivisa_rikki) hylätään: siihen on voinut kertyä YouTube-häiriön takia kokonaisia genrejä. */
const BAD_KEY = 'biisivisa_rikki2', PYSYVA_VIRHE = [100, 101, 150];
const badMuisti = new Set((() => { try { localStorage.removeItem('biisivisa_rikki'); const v = JSON.parse(localStorage.getItem(BAD_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } })());
const BAD = new Set(badMuisti);
const badTalleta = () => { try { localStorage.setItem(BAD_KEY, JSON.stringify([...badMuisti].slice(-400))); } catch {} };
function markBad(id, koodi) { BAD.add(id); if (PYSYVA_VIRHE.includes(koodi)) { badMuisti.add(id); badTalleta(); } }
function vapauta(biisit) { biisit.forEach(s => { BAD.delete(s.id); badMuisti.delete(s.id); }); badTalleta(); }
// Genre ei saa koskaan tyhjentyä merkintöjen takia: jos yli puolet siitä on merkitty, syy on YouTubessa eikä biiseissä.
function elvyta(lista) { if (lista.filter(s => !BAD.has(s.id)).length < Math.max(S.total, lista.length / 2)) vapauta(lista); }
/* Biisi ei soi: vaihdetaan toiseen. VIRHE_MAX virhettä peräkkäin tarkoittaa häiriötä: merkinnät perutaan ja odotetaan, eikä genreä polteta loppuun.
   Häiriön jälkeen yksikin virhe palaa odotukseen, kunnes jokin biisi soi. */
const VIRHE_MAX = 5, HAIRIO_S = 15, HAIRIO_MAX = 12;
let virheet = [], hairiot = 0;
function vaihdaBiisi(teksti, koodi) { // koodi = YouTuben virhekoodi; ilman koodia biisi vain jumittui, eikä sitä merkitä
  clearInterval(S.cdIv); clearInterval(fadeIv);
  if (koodi) markBad(S.song.id, koodi);
  virheet.push(S.song);
  if (!hairiot && virheet.length < VIRHE_MAX && S.queue.length) { toast(teksti); return loadSong(); }
  vapauta(virheet); S.queue.push(...virheet); virheet = [];
  cancelWait(); clearLater(); try { player.pauseVideo(); } catch {}
  if (++hairiot > HAIRIO_MAX) { hairiot = 0; toast('YouTube ei soita, peli päättyi'); if (S.qi < 1) return newGame(); S.qi--; return end(); }
  S.phase = 'hairio'; drawLong(); $('toast').classList.add('hidden'); // edellinen "vaihdetaan toiseen" pois
  showOv('intro', '<h2>YouTube ei soita</h2><div class="sub">Yritetään uudelleen…</div><button type="button" id="hairioLopeta">Lopeta peli</button>');
  $('hairioLopeta').onclick = newGame;
  wait(HAIRIO_S, loadSong, 'Yritä uudelleen');
}
const soiko = () => player?.getPlayerState?.() === 1 && (player.getVideoData?.().video_id ?? S.song?.id) === S.song?.id; // juuri tämän kysymyksen biisi soi
function liianLyhyt() { // kerran biisiä kohti; jo introssa, kun biisi soi mykistettynä
  if (S.durOk) return false;
  const dur = player.getDuration() || 0; if (!(dur > 0) || (S.phase !== 'listen' && !soiko())) return false;
  S.durOk = true; return dur < (S.song?.n ? 58 : 120); // ei ylärajaa (Ilari 2026-12-19): biisiä ei kuunnella loppuun
}
/* Jumivahti (Ilari 2026-12-22): jos YouTube jää lataamaan eikä biisi etene, soittoa yritetään ensin uudelleen (8 s) ja sitten peli jatkuu itse (20 s):
   ennen vaihtoehtoja vaihdetaan biisi, vaihtoehtojen jälkeen siirrytään vastausaikaan. */
let jumi = {};
setInterval(() => {
  if (S.phase !== 'listen' || Mainos.on()) { jumi = {}; return; }
  const now = performance.now();
  if (jumi.s !== S.song || S.listened > jumi.l + .1) { jumi = { s: S.song, l: S.listened, t: now - (jumi.s !== S.song ? S.odotti * 1000 : 0) }; return; } // introssa odotettu aika lasketaan mukaan
  if (now - jumi.t > 8000 && !jumi.y) { jumi.y = true; try { player.playVideo(); } catch {} }
  if (now - jumi.t > 20000) { jumi = {}; if (S.shown) return stop(true); vaihdaBiisi('Biisi ei lataudu, vaihdetaan toiseen'); }
}, 500);
let fadeIv;
const nousu = () => onLyhyt() ? .2 : 1.5; // s: äänen nousu biisin alussa (5 sekunnin biisissä lyhyt)
function fade(from, to, secs, done) {
  // kesto kellosta eikä askelista: häivytys valmistuu ajallaan, vaikka selain hidastaisi ajastimia. Neliöllinen käyrä kuulostaa tasaiselta.
  clearInterval(fadeIv); let t0 = performance.now(); const a = Math.sqrt(Math.max(0, from)), b = Math.sqrt(to);
  player?.setVolume?.(Math.round(from));
  const lataa = () => S.phase === 'listen' && S.listened < .3 && player?.getPlayerState?.() !== 1 && !Mainos.on(); // biisi ei vielä soi: nousu odottaa sen alkua
  fadeIv = setInterval(() => { if (lataa()) { t0 = performance.now(); return; } const p = secs > 0 ? Math.min(1, (performance.now() - t0) / (secs * 1000)) : 1; player?.setVolume?.(Math.round((a + (b - a) * p) ** 2)); if (p >= 1) { clearInterval(fadeIv); done && done(); } }, 50);
}
setInterval(() => {
  if (!['intro', 'countdown', 'listen'].includes(S.phase) || !player?.getCurrentTime) return;
  if (Mainos.on()) { if (S.phase === 'listen') { S.lastCt = Infinity; $('skipBtn').disabled = true; $('vinyl').classList.remove('spin'); $('idleBtn').textContent = 'Mainos…'; } return; } // kuunteluaika ei käy
  if (liianLyhyt()) { toast('Kappale on liian lyhyt, vaihdetaan'); return loadSong(); }
  if (S.phase !== 'listen') return;
  const ct = player.getCurrentTime() || 0, dur = player.getDuration() || 0, st = player.getPlayerState();
  if (st === 1) { const d = ct - S.lastCt, r = S.eri?.nopeus || 1; if (d > 0 && d < 1.5) S.listened += d / r; soittonopeus(r); } // hidastettu biisi: kuunteluaika on silti oikeita sekunteja
  S.lastCt = ct;
  if (S.listened > 1) { virheet = []; hairiot = 0; } // YouTube soittaa taas
  const rg = Math.min(1, S.listened / MIN_LISTEN); $('ring').style.setProperty('--ring', rg.toFixed(3)); $('ring').classList.toggle('ready', rg >= 1);
  $('heard').innerHTML = fmt(S.listened) + '<br>' + (rg >= 1 ? 'STOP valmis' : 'kuunneltu');
  $('pos').textContent = dur ? fmt(ct) + ' / ' + fmt(dur) : '';
  $('wave').style.setProperty('--prog', dur ? (100 * ct / dur).toFixed(2) + '%' : '0%');
  $('vinyl').classList.toggle('spin', st === 1);
  $('skipBtn').disabled = !dur || dur - ct <= MIN_LISTEN;
  const canStop = S.listened >= MIN_LISTEN;
  $('stopBtn').classList.toggle('hidden', !canStop);
  $('hint').textContent = ''; $('idleBtn').textContent = canStop ? 'Odota…' : 'STOP avautuu ' + Math.ceil(MIN_LISTEN - S.listened) + ' s';
  if (canStop) $('heard').innerHTML = fmt(S.listened) + '<br>' + (S.stopAt === Infinity ? 'loppuun asti' : 'STOP ' + Math.max(0, Math.ceil(S.stopAt - S.listened)) + ' s');
  if (onLyhyt()) { $('idleBtn').textContent = 'Odota…'; if (S.listened >= LYHYT_S) lyhytSeis(); return; }
  if (!S.shown && S.listened >= OPEN_AT) showOpts();
  if (S.listened >= S.stopAt) stop(false); // JOUHEVA: juontajan ei ole pakko painaa STOPia
}, 250);
function skip() {
  if (S.phase !== 'listen' || onLyhyt() || $('skipBtn').disabled) return;
  const ct = player.getCurrentTime(), dur = player.getDuration();
  const nt = Math.min(ct + 15, dur - MIN_LISTEN);
  if (nt > ct) { player.setVolume(0); player.seekTo(nt, true); S.lastCt = nt; fade(0, 100, .5); } // hyppy ilman napsahdusta
}
$('skipBtn').onclick = skip;
// Soita pidempään (Ilari 2026-12-24): 1. painallus siirtää itsestään tulevan STOPin 2 minuuttiin, 2. painallus soittaa biisin loppuun.
// STOP-nappi toimii koko ajan ja vie seuraavaan vaiheeseen.
function drawLong() {
  $('longBtn').classList.toggle('hidden', S.phase !== 'listen' || S.stopAt === Infinity || onLyhyt());
  $('longLbl').textContent = S.stopAt === AUTO_STOP ? 'Soita 2 min' : 'Soita loppuun';
}
function longer() {
  if (S.phase !== 'listen' || S.stopAt === Infinity || onLyhyt()) return;
  S.stopAt = S.stopAt === AUTO_STOP ? LONG_STOP : Infinity; drawLong(); $('longBtn').blur(); // välilyönti jää STOPille
}
$('longBtn').onclick = longer;

/* ---------- rauhallinen eteneminen: ajastin, jonka juontaja voi pysäyttää ---------- */
// wait(sekuntia, seuraava vaihe, teksti): etenee itsestään, välilyönti jatkaa heti, P pysäyttää (tilaa puhua)
const A = { fn: null, t: 0, left: 0, total: 0, label: '', paused: false, hold: false };
setInterval(() => { const nyt = performance.now(), dt = (nyt - A.t) / 1000; A.t = nyt; // kulunut aika, ei askelten määrä (piilossa oleva välilehti, kuormittunut kone)
  if (!A.fn || A.paused || window.JomaDuel?.auki?.()) return; /* !valitus-kaksintaistelun ajan peli odottaa */ if (A.left - dt <= .2 && S.phase === 'intro' && Nirmo.kesken()) return; /* Nirmo puhuu lauseensa loppuun ennen kysymystä */ A.left -= dt; if (A.left <= 0) go(); else drawAuto(); }, 100);
let autoNyt = '';
function drawAuto() {
  const on = !!A.fn; if (on) $('autoBar').style.width = (100 * (1 - A.left / A.total)) + '%';
  const tila = on ? [A.label, A.hold, A.paused, Math.ceil(A.left)].join('|') : ''; if (tila === autoNyt && on) return; autoNyt = tila; // kymmenen kertaa sekunnissa: tekstit vaihtuvat vain tarvittaessa
  $('autoBox').classList.toggle('hidden', !on);
  $('nextBtn').classList.toggle('hidden', !on);
  if (!on) { $('pauseBtn').classList.add('invis'); return; }
  const auto = !A.hold;
  $('nextLbl').textContent = A.label;
  $('autoLbl').textContent = !auto ? 'Odottaa juontajaa' : A.paused ? 'Tauko, P jatkaa ajastinta' : 'Itsestään ' + Math.ceil(A.left) + ' s kuluttua';
  $('autoTrack').classList.toggle('hidden', !auto);
  $('pauseBtn').classList.toggle('invis', !auto);
  $('pauseBtn').textContent = A.paused ? 'Jatka ajastinta' : 'Tauko ⏸';
}
$('pauseBtn').onclick = togglePause;
$('nextBtn').onclick = go;
// !valitus-kaksintaistelu ei keskeytä kierrosta: se odottaa seuraavaa taukoa (paljastuksen jälkeen, tilannetaulu, juomisen jälkeen, loppuruutu)
if (window.JomaDuel) JomaDuel.esta = () => ['gvote', 'intro', 'countdown', 'listen', 'fade', 'vote', 'grace', 'counting', 'drinkers', 'drinkwarn', 'drinking', 'out'].includes(S.phase) || S.phase === 'reveal' && !A.fn;
// vastausaika, biisien määrä ja striimin viive muistetaan (viive on yhteinen kaikille peleille)
(() => { const ld = (id, k) => { try { const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; } catch {} };
  // Ilari 2026-12-19: vastata voi jo biisin aikana, joten STOPin jälkeinen "Tunnistitko biisin?" -vaihe on lyhyt: oletus 5 s (2026-12-23, ennen 15 s)
  lyhennaAika('joma_aika_biisivisa2', 'joma_aika_biisivisa3'); ld('voteS', 'joma_aika_biisivisa3'); ld('delay', 'joma_viive'); ld('count', 'joma_bv_maara');
  $('count').addEventListener('change', () => { try { localStorage.setItem('joma_bv_maara', $('count').value); } catch {} });
  $('voteS').addEventListener('change', () => { try { localStorage.setItem('joma_aika_biisivisa3', $('voteS').value); } catch {} });
  $('delay').addEventListener('change', () => { try { localStorage.setItem('joma_viive', $('delay').value); } catch {} });
  if (typeof setSum === 'function') setSum(); })();
$('voteS').addEventListener('change', () => { VOTE_S = +$("voteS").value || 5; }); VOTE_S = +$("voteS").value || 5;
function start() {
  if (!isTest() && !S.channel) { $('startMsg').textContent = 'Yhdistä ensin chat-kanava.'; return; }
  if (!S.genre) { $('startMsg').textContent = 'Valitse ensin genre.'; return; }
  S.total = +$('count').value; S.game = Object.create(null); S.kip = new Map(); window.JomaKooste?.nollaa(); S.qi = -1; S.said = new Set(); S.qUsed = new Set(); S.cuse = {}; S.lastCodes = null; S.lastAsk = -9; S.answers = []; S.ask = null; stopLoop(); bots('pick');
  S.tipSeen = new Set(); S.newbies = []; clearTimeout(S.tipT); S.tipT = null; S.lastTip = Date.now(); if (S.genre === CHATVOTE) setTimeout(() => drinkTip('Valitse oma juomasi', TIP_TXT, 13000), 3500); /* muuten sama ohje on jo ensimmäisen kysymyksen alkuruudussa */ Nirmo.gameStart(); // pelin alku
  ['kulta', 'neon'].forEach(JomaNum.esilataa); // illan ensimmäinen paljastus: pistenumerot ovat jo valmiina
  huikatAlku(); GenreInfo.stop(); scrollTo(0, 0); $('setup').classList.add('hidden'); $('game').classList.remove('hidden'); $('chTagT').textContent = S.channel ? '#' + S.channel : 'testitila';
  JomaLataa.poyta();
  if (S.genre === CHATVOTE) genreVote(); else begin(S.genre);
}
