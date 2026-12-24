/* Wiki-visa: 1-alku.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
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
  // neljällä uudella aiheella on toistaiseksi lähimmän vanhan aiheen kuva (f)
  'Suomalainen arki': { f: 'fi', a: '#ffd36b', l: '#8cd6ff', k: '#1d1608', s: 'folk', z: 110, i: 'house', d: 'Sanonnat, ruoat, televisio, merkit ja juhlapäivät.' },
  'Pelit ja striimit': { f: 'pelit', a: '#a98bff', l: '#7cff6b', k: '#140c2a', s: 'pulse', z: 110, i: 'pad', d: 'Pelien tekijät, hahmot, konsolit ja Twitch.' },
  'Uudet Euroviisut': { f: 'euroviisut', a: '#6fe7ff', l: '#ff5fd2', k: '#0a1526', s: 'disco', z: 110, i: 'micst', d: 'Vuodesta 2000 alkaen: kappaleet, sijoitukset ja Suomen edustajat.' },
  'Suomen historia': { f: 'hist', a: '#8cc6ff', l: '#ffc98a', k: '#0d1626', s: 'folk', z: 110, i: 'column', d: 'Rauhat, presidentit, kaupungit ja suurmiehet.' },
  'Chat äänestää': { f: 'vote', a: '#c0a3ff', l: '#57f4f4', k: '#1a102a', s: 'bubble', z: 110, i: 'chat', d: 'Chat valitsee aiheen alussa ja aina tilannekatsauksen jälkeen. Sekalainen on aina vaihtoehtona.' },
};
const th = g => THEMES[g] || THEMES['Sekalainen'];
const preImg = {};
const TC = { c1: [66, 243, 255], c2: [170, 131, 255], a: [66, 243, 255], b: [170, 131, 255] }; // visualisoinnin värit seuraavat teemaa
let curTheme = '';
const WIMG = {}; const wimg = (f, pieni) => WIMG[(pieni ? 'p/' : '') + f] ??= new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = `kuvat/wiki/${pieni ? 'pienet/' : ''}${f}.webp`; }); // valinnaiset aihekuvat (kuvat/wiki/*.webp); valikko käyttää pieniä
function setScene(g) { applyTheme(g); const f = th(g).f; document.documentElement.style.setProperty('--scene', 'none'); wimg(f).then(ok => ok && th(S.playGenre || S.genre || MIX).f === f && document.documentElement.style.setProperty('--scene', `url("${absUrl(`kuvat/wiki/${f}.webp`)}")`)); }
const GAME_ID = 'wikivisa', GAME_NAME = 'Wiki-visa', GAME_GEN = 'Wiki-visan'; // tietäjät-lista on pelikohtainen
// baarin asetukset (tallentuvat selaimeen)
const PREF_KEY = 'wikivisa_asetukset';
const PREFS = Object.assign({ bar: true, own: true, tAuto: true, tSecs: 8, tMax: 6, rot: true, soft: false, diff: 2, special: true, spFreq: 4, sabo: true }, (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { return {}; } })());
const drinkChoices = JuomaChat.create(); // !juoma / !drink -valinnat, avaimena Twitchin pysyvä käyttäjä-id
const SOFT_IDS = [67, 68, 69, 70, 71, 72, 74, 73, 11, 75]; // alkoholittomat kuvat
const MIN_KIP = 1.5; // nopeampi kippis ei kelpaa ennätykseksi
const LOOP_IDLE = 40, LOOP_EACH = 14; // taustakierto pelin jälkeen
const BOTS = ['Pekka_92','kaljakoira','Mirja','TuopinTeemu','huurteinen','SaunaSami','DJ_Rauha','hevi_heikki','Liisa87','Ronja','kossu_kalle','Jaana','pirkko_pop','Masa','Ville_V','tanssiTiina','Esa','Mökki_Make','neon_nina','Kari'];

const S = { channel: '', genre: MIX, total: 15, qi: -1, q: null, opts: [], correct: 0, phase: 'setup',
  votes: new Map(), voteStart: 0, host: null, hostT: 0, listened: 0, lastCt: 0, durOk: false, game: {}, kip: new Map(), gvotes: null, gopts: [], drinkers: null, timers: [] };
S.picks = new Map(); S.said = new Set(); S.qUsed = new Set(); S.answers = [];

/* ---------- tilastot ---------- */
const KEY = 'juomapelit_v1';

/* ---------- setup UI ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; $('testMode').checked = false; connect(); };
const ALLG = () => [MIX, ...GENRES, CHATVOTE];
let posterTop = 'A';
// Valitun aiheen iso kuva vasemman puolen taustaksi (Ilari 2026-12-19); ladataan vasta kun aihe valitaan.
function posterTo(f) { wimg(f).then(ok => { if (th(S.genre || MIX).f !== f) return; const P = $('setup'), a = P.querySelector('.sbg .bgA'), b = P.querySelector('.sbg .bgB'); const [on, off] = posterTop === 'A' ? [b, a] : [a, b];
  on.style.backgroundImage = ok ? `url("kuvat/wiki/${f}.webp")` : 'none'; on.style.opacity = 1; off.style.opacity = 0; $('poster').classList.toggle('kuva', ok); posterTop = posterTop === 'A' ? 'B' : 'A'; }); }
function drawGenres() {
  const all = ALLG(), i = all.indexOf(S.genre);
  $('genres').innerHTML = all.map(g => `<button data-g="${esc(g)}" aria-pressed="${g === S.genre}" class="gcard tcard ${g === S.genre ? 'sel' : ''} ${g === CHATVOTE ? 'wide' : ''}" style="--ta:${th(g).a};--tl:${th(g).l};--tk:${th(g).k}">${ic(th(g).i)}<span>${esc(g)}</span></button>`).join('');
  all.forEach(g => wimg(th(g).f, 1).then(ok => { const b = ok && document.querySelector(`.tcard[data-g="${CSS.escape(g)}"]`); if (b) { b.style.setProperty('--tbg', `url("${absUrl(`kuvat/wiki/pienet/${th(g).f}.webp`)}")`); b.classList.add('hasimg'); } }));
  // Ilari 2026-12-19: aihetta ei valita valmiiksi, juontaja valitsee itse. Siihen asti neutraali Sekoitus-tausta.
  const g0 = S.genre || MIX; $('startBtn').classList.toggle('odottaa', !S.genre); if (S.genre) $('startMsg').textContent = '';
  $('gidx').textContent = S.genre ? `Aihe ${String(i + 1).padStart(2, '0')} / ${all.length}` : `${all.length} aihetta`;
  $('gtitle').textContent = S.genre || 'Valitse aihe'; $('gdesc').textContent = S.genre ? th(S.genre).d : ''; document.title = 'Wiki-visa' + (S.genre ? ' – ' + S.genre : '');
  $('poster').dataset.topic = th(g0).f; posterTo(th(g0).f); $('poster').style.setProperty('--pi', `url("data:image/svg+xml,${encodeURIComponent(iconSvg(th(g0).i))}")`); setScene(g0);
}
function iconSvg(id) { const s = document.getElementById(id); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${s ? s.innerHTML : ''}</svg>`; }
S.genre = '';
drawGenres();
$('genres').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.genre = b.dataset.g; drawGenres(); };
$('gPrev').onclick = () => stepGenre(-1); $('gNext').onclick = () => stepGenre(1);
$('fsBtn').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch {} };
function setSum() { $('setSum').textContent = `${$('count').value} kysymystä · ${['', 'helppo', 'normaali', 'vaikea'][+PREFS.diff || 2]} · ${$('voteS').value} s${PREFS.special ? ' · erikoiskierrokset' : ''}${PREFS.bar ? '' : ' · ei baaria'}`; }
['count', 'delay', 'voteS'].forEach(id => $(id).addEventListener('change', setSum));
const PF = { pBar: 'bar', pOwn: 'own', pTAuto: 'tAuto', pTSecs: 'tSecs', pTMax: 'tMax', pRot: 'rot', pSoft: 'soft', pDiff: 'diff', pSpecial: 'special', pSpFreq: 'spFreq', pSabo: 'sabo' };
for (const [id, k] of Object.entries(PF)) { const el = $(id); if (el.type === 'checkbox') el.checked = !!PREFS[k]; else el.value = String(PREFS[k]);
  el.addEventListener('change', () => { PREFS[k] = el.type === 'checkbox' ? el.checked : +el.value; savePrefs(); setSum(); syncPrefs(); }); }
function syncPrefs() { $('pTSecs').disabled = !PREFS.tAuto || !PREFS.bar; $('pTMax').disabled = !PREFS.bar; $('pSpFreq').disabled = !PREFS.special; drawBank?.(); }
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
$('changeChat').onclick = () => { $('setup').classList.add('hidden'); $('connect').classList.remove('hidden'); $('testMode').checked = false; $('test').classList.add('hidden'); };
$('resetBtn').onclick = () => { const b = $('resetBtn'); if (b.dataset.sure) { const d = db(); delete d[chKey()]; dbSave(d); b.textContent = 'Tilastot nollattu'; delete b.dataset.sure; } else { b.dataset.sure = 1; b.textContent = 'Paina uudelleen: nollaa kanavan ' + chKey() + ' tilastot'; } };
$('startBtn').onclick = start;

/* ---------- Chat (Twitch / Kick, js/yhteiset/chat.js) ---------- */
let ws, wsRetry;
// järjestys: "bdac", "B D A C!", "2-4-1-3", "bdac 😀", "vastaus bdac"
const ordP = t => { const w = String(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(x => x.replace(/[1-4]/g, d => 'abcd'[+d - 1]));
  return [w.join(''), w.filter(x => x.length === 1).join(''), ...w.reverse()].find(s => /^[abcd]{4}$/.test(s) && new Set(s).size === 4) || null; };
// aihe- ja kilpajuoksuääni 1–3: numero yksin ("2", "2!") tai huutomerkin kanssa ("!2 historia"); "3 min" ei ole ääni
const aani123 = t => { const m = String(t).trim().match(/^(?:!\s?([123])(?![\p{L}\p{N}])|\(?([123])\s*[).!]*$)/u); return m ? +(m[1] || m[2]) - 1 : -1; };
function onChat(user, name, text, uid) {
  const hostU = S.channel && user === S.channel, raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim();
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i); // !juoma ei koskaan ole ääni
  if (dm) { S.tipSeen?.add(uid || user); JOK('!juoma'); return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || ''); }
  if (!hostU && !user.startsWith('__')) noteNew(uid || user, name);
  const am = raw.match(/^!(?:vastaa|answer|v)\s+(.+)/i);
  if (am) { JOK('!vastaa (Nirmon kysymys)'); return askAnswer(user, name, am[1]); }
  const nmm = raw.match(/^!nimi\s+(pois|päälle|paalle|on|off)\s*$/i); // Nirmon nimikuittausten esto omalle nimelle
  if (nmm) { JOK('!nimi'); return Nirmo.nameOpt(uid || user, /pois|off/i.test(nmm[1])); }
  if (saboCmd(user, name, raw)) return JOK('sabotaasikomento'); // myös paljastuksessa ja juomatauolla: pankki kasvaa juuri silloin
  if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone', 'reveal'].includes(S.phase)) {
    if (S.phase === 'reveal') return JNO('vastausaika on jo päättynyt (paljastus)');
    JOK('juomapöydän viesti (!juotu / kommentti)'); drinkChat(user, name, raw); return;
  }
  if (hostU && !['gvote', 'rvote'].includes(S.phase)) { hostChat(raw); return; } // juontaja: chattivastaus = juontajan vastaus; aihe- ja kilpajuoksuäänestys kuten muilla
  const t = raw.toLowerCase();
  if (S.phase === 'gvote') { const v = aani123(t); if (v < 0) return JNO('aiheäänestyksessä vain 1, 2 tai 3'); if (S.gvotes.has(user)) return JNO('on jo äänestänyt aihetta'); S.gvotes.set(user, v); drawGVote(); return JOK('aiheääni ' + (v + 1)); }
  if (S.phase === 'rvote') { raceVote(user, t, name, uid); return; }
  const early = S.phase === 'read' && S.q && S.q.kind !== 'race'; // vastaus jo kysymyksen luvun aikana (pieni striimiviive): lasketaan, aika 0
  if (!early && S.phase !== 'vote' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')');
  if (wikiChat(user, name, raw, uid)) { if (early && S.votes.get(user)) S.votes.get(user).t = 0; return; }
  const i = JomaChat.kirjain(raw); if (i < 0) return JNO('ei A–D-vastaus'); if (S.votes.has(user)) return JNO('vain ensimmäinen vastaus lasketaan (oli ' + 'ABCD'[S.votes.get(user).i] + ')');
  if (i >= (S.q?.opts?.length || 4)) return JNO('vaihtoehtoa ' + 'ABCD'[i] + ' ei ole tässä kysymyksessä');
  S.votes.set(user, { name, i, t: early ? 0 : Math.max(0, (performance.now() - S.voteStart) / 1000), id: uid || user });
  drawVoters(); JOK('vastaus ' + 'ABCD'[i]);
}
$('testIn').onkeydown = e => { if (e.key !== 'Enter') return; const v = $('testIn').value.trim(); const sp = v.indexOf(' '); if (sp > 0) onChat('t_' + v.slice(0, sp).toLowerCase(), v.slice(0, sp), v.slice(sp + 1)); $('testIn').value = ''; };
function bots(kind) {
  if (!isTest()) return;
  if (kind === 'pick') { const ds = ['lonkero', 'kossu', 'kossuvissy', 'rommi kolalla', 'viski fantalla', 'gin sprite', 'tequila sunrise', 'west coast ipa', 'neipa', 'päärynäsidukka', 'punaviini', 'glögi', 'kilju', 'kahvi', 'pepsi max', 'vesi', 'Karhu', 'jallu', 'Guinness', 'b52', 'mojito', 'lakkalikööri', 'valkovenäläinen']; shuffle(BOTS).slice(0, window.__picks ?? 7).forEach((b, i) => setTimeout(() => onChat('b_' + b, b, (i % 4 ? '!juoma ' : '!drink ') + ds[Math.floor(Math.random() * ds.length)]), 2500 + i * 2200)); return; }
  if (kind === 'drink') { const lines = ['!juotu', '!juotu', 'kippis!', 'skål', '!juotu 🍺', 'ei oo reilua', 'mistä sen olis tiennyt?', 'hyvä kysymys', 'KIPPIS', 'tyhjä on']; S.drinkers.wrong.forEach(w => { if (Math.random() < (window.__drinkP ?? .8)) later(() => onChat(w.u, w.name, lines[Math.floor(Math.random() * lines.length)]), 1500 + Math.random() * 15000); }); later(() => onChat('b_katsoja', 'Katsoja_Kalle', 'hahah'), 4000); return; }
  const NB = window.__botNames || BOTS, n = Math.min(+$('bots').value || 0, NB.length);
  shuffle(NB).slice(0, n).forEach(b => later(() => {
    if (kind === 'gvote') onChat('b_' + b, b, '!' + (1 + Math.floor(Math.random() * 3)));
    else if (S.q?.kind === 'pika') onChat('b_' + b, b, [...S.q.order].map(c => Math.random() < (window.__okP ?? .6) ? c : c === 't' ? 'v' : 't').join(''));
    else if (kind === 'rvote') onChat('b_' + b, b, '!' + (1 + Math.floor(Math.random() * (S.race?.opts?.length || 3))));
    else if (S.q?.kind === 'order') { const ok = Math.random() < (window.__okP ?? .35); onChat('b_' + b, b, ok ? S.q.order : shuffle([...'abcd']).join('')); }
    else if (S.q?.kind === 'free') { const ok = Math.random() < (window.__okP ?? .45); onChat('b_' + b, b, ok ? S.q.alts[0] : shuffle(['en tiedä', 'Ruotsi', 'Helsinki', 'Queen', 'Casablanca'])[0]); }
    else if (S.q?.kind === 'year' && S.q.num) { onChat('b_' + b, b, String(Math.round(S.q.y * (0.4 + Math.random() * 1.3)))); }
    else if (S.q?.kind === 'year') { const s = Math.max(2, S.q.tol * 3); onChat('b_' + b, b, (Math.random() < .2 ? 'veikkaan ' : '') + Math.round(S.q.y + (Math.random() - .5) * 2 * s * (Math.random() < .3 ? 3 : 1))); }
    else { const ok = Math.random() < (window.__okP ?? .55); const i = ok ? S.correct : shuffle([...Array(S.q?.opts?.length || 4).keys()].filter(x => x !== S.correct))[0]; onChat('b_' + b, b, 'abcd'[i]); if (Math.random() < .04 && (S.bank || 0) > 3) later(() => onChat('b_' + b, b, shuffle(['!tuplaa', '!piilota', '!kiire', '!laske', '!sekoita'])[0]), 3000); }
  }, 800 + Math.random() * (kind === 'gvote' || kind === 'rvote' ? 9000 : 16000)));
}

/* ---------- ei soitinta: Wiki-visassa ei ole YouTubea. ---------- */
let player = null;
let fadeIv;
function fade(from, to, secs, done) { clearInterval(fadeIv); done && setTimeout(done, secs * 1000); }
const Beat = { // taustan visuaalinen syke äänestykseen ja juomiseen, ei ääntä (Ilari 2026-12-22)
  play(bpm, level) { V.bpm = bpm; V.t0 = performance.now(); V.on = level; },
  stop() { V.on = 0; }
};

/* ---------- rauhallinen eteneminen: ajastin, jonka juontaja voi pysäyttää ---------- */
// wait(sekuntia, seuraava vaihe, teksti): etenee itsestään, välilyönti jatkaa heti, P pysäyttää (tilaa puhua)
const A = { fn: null, left: 0, total: 0, label: '', paused: false, hold: false };
let aKello = performance.now(); // todellinen kulunut aika: piilossa oleva välilehti saa ajastimen vain kerran sekunnissa
setInterval(() => { const n = performance.now(), d = Math.min(2, (n - aKello) / 1000); aKello = n; if (!A.fn || A.paused || window.JomaDuel?.auki?.()) return; /* !valitus-kaksintaistelun ajan peli odottaa */ if (A.left <= .2 && S.phase === 'intro' && Nirmo.kesken()) return; /* Nirmo puhuu lauseensa loppuun ennen kysymystä */ A.left -= d; if (A.left <= 0) go(); else drawAuto(); }, 100);
function drawAuto() {
  const on = !!A.fn;
  $('autoBox').classList.toggle('hidden', !on);
  $('nextBtn').classList.toggle('hidden', !on);
  $('idleBtn').classList.toggle('hidden', on);
  if (!on) { $('pauseBtn').classList.add('invis'); return; }
  const auto = !A.hold;
  $('nextLbl').textContent = A.label;
  $('autoLbl').textContent = !auto ? (S.phase === 'vote' ? 'Äänestys sulkeutuu itsestään' : 'Odottaa juontajaa') : A.paused ? 'Tauko, P jatkaa ajastinta' : 'Itsestään ' + Math.ceil(A.left) + ' s kuluttua';
  $('autoTrack').classList.toggle('hidden', !auto);
  $('pauseBtn').classList.toggle('invis', !auto);
  $('autoBar').style.width = (100 * (1 - A.left / A.total)) + '%';
  $('pauseBtn').textContent = A.paused ? 'Jatka ajastinta' : 'Tauko ⏸';
}
$('pauseBtn').onclick = togglePause;
$('nextBtn').onclick = go;
// vastausaika ja striimin viive muistetaan (viive on yhteinen kaikille peleille)
(() => { const ld = (id, k) => { try { const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; } catch {} };
  lyhennaAika('joma_aika_wikivisa', 'joma_aika_wikivisa2'); ld('voteS', 'joma_aika_wikivisa2'); ld('delay', 'joma_viive');
  $('voteS').addEventListener('change', () => { try { localStorage.setItem('joma_aika_wikivisa2', $('voteS').value); } catch {} });
  $('delay').addEventListener('change', () => { try { localStorage.setItem('joma_viive', $('delay').value); } catch {} });
  if (typeof setSum === 'function') setSum(); })();
function start() {
  if (!isTest() && !S.channel) { $('startMsg').textContent = 'Yhdistä ensin chat-kanava.'; return; }
  if (!S.genre) { $('startMsg').textContent = 'Valitse ensin aihe.'; return; }
  S.total = +$('count').value; S.seur = null; S.game = Object.create(null) /* avaimina katsojien nimet */; S.kip = new Map(); window.JomaKooste?.nollaa(); S.qi = -1; S.said = new Set(); S.qUsed = new Set(); S.cuse = {}; S.lastCodes = null; S.lastAsk = -9; S.answers = []; S.ask = null; stopLoop(); bots('pick');
  S.tipSeen = new Set(); S.newbies = []; clearTimeout(S.tipT); S.tipT = null; S.lastTip = Date.now(); if (S.genre === CHATVOTE) setTimeout(() => drinkTip('Valitse oma juomasi', TIP_TXT, 13000), 3500); /* muuten vinkki on jo 1. kysymyksen introssa */ Nirmo.gameStart(); // pelin alku
  WQ.reset(); WQ.setDiff(+PREFS.diff || 2); S.specials = shuffle(SPECIALS_ALL); S.bank = 0; S.saboNext = null; S.sabo = null; S.saboVotes = {}; nollaaTauot(); setTimeout(drawBank, 50); S.voteTopic = S.genre === CHATVOTE;
  $('lock').textContent = ''; $('lock').classList.remove('on'); $('hint').textContent = ''; // edellisen pelin juontajarivi ei jää aiheäänestykseen
  scrollTo(0, 0); $('setup').classList.add('hidden'); $('game').classList.remove('hidden'); $('chTagT').textContent = S.channel ? '#' + S.channel : 'testitila';
  JomaLataa.poyta();
  if (S.voteTopic) genreVote(() => { S.qi++; loadQuestion(); }); else begin(S.genre);
}
function drawBank() { const el = $('sabo'); if (!el) return; el.classList.toggle('hidden', PREFS.sabo === false || !S.total); const bk = S.bank || 0, muutos = el.dataset.b !== undefined && +el.dataset.b !== bk; el.dataset.b = bk;
  el.innerHTML = `${ic('star')}<b>${JomaNum.html(bk, { vari: 'kulta', koko: '1.3em', efekti: muutos ? 'veny' : '' })}</b><span>chatin pankki</span>${S.saboNext ? `<em>${esc(Object.keys(S.saboNext).map(k => '!' + k).join(' '))} tulossa</em>` : S.phase !== 'setup' && saboTarjous() ? `<em class="tarjous">${saboTarjous()}</em>` : ''}`; }
