'use strict';
/* Labyrintti: 1-tila-ja-kierros.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
const GAME_ID = 'labyrintti', ROUNDS = 15, BREAKS = [4, 9, 14]; let TIME = 25; // vastausaika säädettävä (oletus 25 s striimiviiveen takia), 15 kierrosta, juomatauot 5., 10. ja 15. kierroksen jälkeen
const QS = new URLSearchParams(location.search), TEST = QS.has('testi'), SP = TEST ? +(QS.get('nopea') || 1) : 1; // testeissä ajan voi nopeuttaa
const OPT = ['#42f3ff', '#ff72be', '#ffc94a', '#aa83ff'], LET = 'ABCD';
const KUVAT = ["aloitus", "ansa-avaruus", "ansa-baari", "ansa-farao", "ansa-joulu", "ansa-neon", "ansa-sieni", "ansa-viemari", "ansa-vihko", "hahmo-auto", "hahmo-etana", "hahmo-juoksija", "hahmo-kavelija", "kerattava-avaruus", "kerattava-baari", "kerattava-farao", "kerattava-joulu", "kerattava-neon", "kerattava-sieni", "kerattava-viemari", "kerattava-vihko", "kyltti-juoma", "labyrintti-ikoni", "lamppu", "lamppu-pois", "maali-avaruus", "maali-baari", "maali-farao", "maali-joulu", "maali-neon", "maali-sieni", "maali-viemari", "maali-vihko", "seikkailija", "tausta-avaruus", "tausta-baari", "tausta-farao", "tausta-joulu", "tausta-neon", "tausta-sieni", "tausta-viemari", "tausta-vihko", "tyyppi-coins", "tyyppi-fog", "tyyppi-keys", "tyyppi-mirror", "tyyppi-oneway", "tyyppi-portals", "tyyppi-race", "tyyppi-reach", "tyyppi-shift", "tyyppi-shortest", "tyyppi-traps", "tyyppi-wires"]; // kuvat/labyrintti-kansiossa olevat valinnaiset kuvat (ilman päätettä); muuten piirretään koodilla
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif', FONT = '"Barlow Condensed","Arial Narrow","Segoe UI",sans-serif';
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fi = (v, d = 1) => v.toFixed(d).replace('.', ',');

/* ---------- kierrostyypit ja teemat ---------- */
const TYPES = {
  reach: { n: 'Umpikuja', q: 'Mikä reitti pääsee maaliin?', r: () => 'Vain yksi reitti vie perille asti. Muut päättyvät umpikujaan.' },
  shortest: { n: 'Nopein reitti', q: 'Mikä reitti on lyhyin?', r: () => 'Kaikki reitit pääsevät maaliin. <b>Lyhin matka</b> voittaa.' },
  race: { n: 'Kilpajuoksu', q: 'Kuka ehtii ensin maaliin?', r: t => `Nopeudet: ${t.racer[0]} <b>×1</b> · ${t.racer[1]} <b>×1,5</b> · ${t.racer[2]} <b>×2</b> · ${t.racer[3]} <b>×3</b>. Nopea kulkija voi voittaa pidemmälläkin reitillä.` },
  traps: { n: 'Ansat', q: 'Mikä reitti selviää maaliin ilman ansoja?', r: t => `Reitti ei saa kulkea yhdenkään ansan <b>${t.trap}</b> kautta. Reitin vieressä oleva ansa ei haittaa.` },
  coins: { n: 'Keräily', q: 'Mikä reitti kerää eniten?', r: t => `Lasketaan vain ne <b>${t.coin}</b>, joiden yli reitti kulkee matkalla maaliin.` },
  oneway: { n: 'Yksisuuntaiset', q: 'Mikä reitti pääsee maaliin?', r: () => '<b>Nuolta vastaan ei saa kulkea.</b> Nuolen suuntaan pääsee.' },
  shift: { n: 'Siirtyvät seinät', q: 'Mikä reitti pääsee maaliin lopussa?', r: () => '<b>Oranssit portit</b> vaihtuvat kahdesti. Vain viimeinen asento ratkaisee.' },
  fog: { n: 'Sumu', q: 'Mikä reitti pääsee maaliin?', r: () => 'Kartta on sumussa. Valokeilat näyttävät vain palan kerrallaan.' },
  keys: { n: 'Avain ja ovi', q: 'Mikä reitti saa ovet auki ja pääsee maaliin?', r: () => 'Ovi aukeaa vain <b>samanvärisellä avaimella</b>, ja avain pitää päästä hakemaan ennen ovea.' },
  portals: { n: 'Portaalit', q: 'Mihin maaliin seikkailija päätyy?', r: () => '<b>Samanlaiset portaalit</b> ovat yhteydessä toisiinsa. Seuraa seikkailijaa lähdöstä maaliin.' },
  wires: { n: 'Langat', q: 'Mikä lanka johtaa lamppuun?', r: () => 'Vain <b>yksi langoista A–D</b> päättyy lamppuun. Risteyksessä lanka jatkaa suoraan.' },
  mirror: { n: 'Käännetty reitti', q: 'Mikä reitti on sama kuin malli?', r: () => 'Mallia on <b>käännetty</b>, mutta ei peilattu. Kolmessa muussa on virhe.' }
};
const EASY = ['reach', 'shortest', 'wires', 'traps', 'coins'], FINALS = ['race', 'keys', 'portals', 'shift'];
const THEMES = {
  neon: { n: 'Neon-luola', geos: ['square', 'hex'], render: ['walls'], bg: ['#070b1a', '#101a3c'], floor: '#0a1024', wall: '#42f3ff', glow: '#42f3ff', pipe: '#1b2f57', pipeEdge: '#42f3ff', pipeIn: '#28457a', goal: '💎', trap: '⚡', coin: '🔹', deco: 'grid', th: '#42f3ff' },
  baari: { n: 'Baarikierros', geos: ['square'], render: ['pipes'], bg: ['#08090f', '#161a2a'], floor: '#0c0e16', wall: '#ff72be', glow: '#ff72be', pipe: '#343a4c', pipeEdge: '#0b0d14', pipeIn: '#ffc94a', lane: true, goal: '🥙', trap: '🚫', coin: '🍺', deco: 'city', th: '#ff72be' },
  viemari: { n: 'Viemäri', geos: ['hex', 'square'], render: ['pipes'], bg: ['#06100c', '#10241b'], floor: '#07140f', wall: '#6fe0a8', glow: '#3fdc93', pipe: '#2e6450', pipeEdge: '#07130e', pipeIn: '#4d9b7c', goal: '🕳️', trap: '🐀', coin: '🧀', deco: 'drops', th: '#5fe3a8' },
  avaruus: { n: 'Avaruusasema', geos: ['hex', 'circle'], render: ['walls'], bg: ['#03040c', '#0d1030'], floor: '#0a0d24', wall: '#c3ceff', glow: '#7d8cff', pipe: '#2a3166', pipeEdge: '#c3ceff', pipeIn: '#414b96', goal: '🚀', trap: '☄️', coin: '⭐', deco: 'stars', th: '#aab6ff' },
  joulu: { n: 'Joulupukin paja', geos: ['square', 'circle'], render: ['walls'], bg: ['#0a1524', '#1a3a58'], floor: '#0e2136', wall: '#f2fbff', glow: '#9fd8ff', pipe: '#27496a', pipeEdge: '#f2fbff', pipeIn: '#3b6a96', goal: '🛷', trap: '🧝', coin: '🎁', deco: 'snow', th: '#bfe6ff' },
  vihko: { n: 'Ruutuvihko', geos: ['square'], render: ['walls'], light: true, bg: ['#f6f2e4', '#e9e2cc'], floor: '#fbf8ee', wall: '#1f2f6b', glow: null, pipe: '#c9d3f0', pipeEdge: '#1f2f6b', pipeIn: '#dfe6fa', goal: '🏆', trap: 'ink', coin: '⭐', deco: 'paper', th: '#8fa6ff' },
  farao: { n: 'Faraon hauta', geos: ['circle', 'square'], render: ['walls'], bg: ['#170f05', '#33230d'], floor: '#241808', wall: '#ecc76e', glow: '#ffb84a', pipe: '#5a4319', pipeEdge: '#ecc76e', pipeIn: '#7a5d26', goal: '⚱️', trap: '🦂', coin: '💰', deco: 'sand', th: '#ecc76e' },
  sieni: { n: 'Sienimetsä', geos: ['hex'], render: ['pipes', 'walls'], bg: ['#071108', '#13291a'], floor: '#0b1b0f', wall: '#8be29b', glow: '#4dffa0', pipe: '#6a5533', pipeEdge: '#0a150c', pipeIn: '#8a7146', goal: '🏡', trap: '🍄', coin: '🍓', deco: 'leaves', th: '#8be29b' }
};
const KEYC = ['#ff5a6e', '#4aa8ff', '#ffd24a', '#e879ff'];
const PORTAL = [['#ff5a6e', '●'], ['#4aa8ff', '▲'], ['#ffd24a', '■'], ['#e879ff', '◆'], ['#5dff9a', '★'], ['#ff9a3c', '✚'], ['#ffffff', '♥'], ['#42f3ff', '♣']];
const RACER = ['🐌', '🚶', '🏃', '🚗'], RACEIMG = ['hahmo-etana', 'hahmo-kavelija', 'hahmo-juoksija', 'hahmo-auto'], RACEX = ['×1', '×1,5', '×2', '×3'];
const IMG = {};
// Kuvat ladataan vasta tarvittaessa (Pagesin latausraja): yleiset pelin alussa, teeman kuvat kierrosta ennen.
const IMG_L = new Set();
function lataaKuva(n) { if (IMG_L.has(n) || !KUVAT.includes(n)) return; IMG_L.add(n); JomaLataa.kuva(['kuvat/labyrintti/' + n + '.webp'], { prio: 1, yritykset: 2 }).valmis.then(r => { if (!r.ok) return IMG_L.delete(n); IMG[n] = r.img; if (n === 'tausta-' + S.R?.themeId && typeof paintStatic === 'function') paintStatic(); }); }
const lataaTeema = id => id && ['tausta', 'ansa', 'kerattava', 'maali'].forEach(k => lataaKuva(k + '-' + id));
const lataaYleiset = () => ['seikkailija', 'lamppu', 'lamppu-pois', 'kyltti-juoma', ...RACEIMG, ...KUVAT.filter(n => n.startsWith('tyyppi-'))].forEach(lataaKuva);
if (KUVAT.includes('aloitus')) $('connect').style.backgroundImage = 'linear-gradient(rgba(5,8,15,.55),rgba(5,8,15,.8)),url("kuvat/labyrintti/aloitus.webp")'; else $('connect').style.background = 'none';

const S = {
  channel: '', phase: 'connect', round: -1, plan: [], players: new Map(), ans: new Map(), seen: new Map(), timers: [], game: {},
  drinkers: [], owe: new Map(), kaikkiT: 0, drinkStart: 0, lowStreak: 0, sab: new Set(), sabUsed: false, fogNext: false, fastest: { name: '', f: Infinity }, hintAt: 0
};
const later = (f, ms) => { const id = setTimeout(f, ms / SP); S.timers.push(id); return id; };
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

/* ---------- tilastot (juomat yhteiset kaikille peleille, tietäjät pelikohtaiset) ---------- */
const KEY = 'juomapelit_v1';
const db = () => JomaKausi.lue();
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = JomaKausi.kanava(d, chKey()); c.games[GAME_ID] ??= { all: {} }; return c; }
function record(rows) { // rows: [{name,p,d,a,c}] p = pisteet, d = juomat, a = vastauksia, c = oikein
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= {}, gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  window.JomaKausi?.lisaa(c, GAME_ID, rows); // kauden liigapisteet (js/yhteiset/kausi.js)
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= {};
  const best = Math.min(...Object.values(c.all).map(v => v.f || Infinity));
  for (const b of [S.game, c.all, n]) { const x = b[name] ??= { p: 0, d: 0, a: 0 }; x.k = (x.k || 0) + 1; if (f != null && (!x.f || f < x.f)) x.f = f; }
  dbSave(d);
  const rec = best < Infinity && f < best; if (rec) window.JomaKooste?.ennatys(name, f); // illan kooste
  return rec;
}
/* !juoma-valinnat yhteiset kaikkien pelien kanssa: juomapelit_v1 → kanava → picks (16 h), avaimena Twitchin käyttäjä-id */
const UIDS = new Map();
const Picks = {
  all: () => chanDb(db()).picks || {},
  find(u, c = Picks.all()) { // c: kun haetaan monta nimeä peräkkäin, tietokanta luetaan vain kerran
    const now = Date.now(), ok = p => p && p.d && now - (p.t || 0) < 16 * 3600e3, k = UIDS.get(u);
    if (k && ok(c[k])) return c[k]; if (ok(c[u])) return c[u];
    if (u === S.channel && ok(c.__host)) return c.__host;
    return Object.values(c).find(p => ok(p) && String(p.u || p.n || '').toLowerCase() === u) || null;
  },
  set(u, name, m) { const d = db(), c = chanDb(d); c.picks ??= {}; const k = UIDS.get(u) || u;
    for (const [id, p] of Object.entries(c.picks)) if (id !== k && String(p?.u || '').toLowerCase() === u) delete c.picks[id];
    c.picks[k] = { n: name || u, u, d: m.name.charAt(0).toUpperCase() + m.name.slice(1), id: m.id, file: m.file, t: Date.now() }; dbSave(d); },
  del(u) { const d = db(), c = chanDb(d); if (!c.picks) return; delete c.picks[UIDS.get(u) || u];
    for (const [id, p] of Object.entries(c.picks)) if (String(p?.u || '').toLowerCase() === u) delete c.picks[id]; dbSave(d); }
};

/* ---------- näkymät ---------- */
const SECTIONS = ['connect', 'lobby', 'play', 'bar', 'end'];
function show(id) { S.vaiheT = performance.now(); SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); if (id === 'play') fit(); }
let autoT = 0;
function nextBtn(label, auto) {
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstElementChild.textContent = label;
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto / SP}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(autoEteen, auto / SP); }
}
function autoEteen() { if (window.JomaDuel?.auki?.()) { autoT = setTimeout(autoEteen, 1000); return; } advance(); } // !valitus-kaksintaistelun ajan peli odottaa
function toast(html, ms = 3000) { $('toast').classList.toggle('peli', ['intro', 'play', 'grace'].includes(S.phase)); const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
function flash(text, cls, ms = 1800) { const f = $('flash'); f.textContent = text; f.className = 'on ' + (cls || ''); clearTimeout(flash.t); flash.t = setTimeout(() => f.className = '', ms); }
function setRing(left) {
  const el = $('ring'), c = el.querySelector('.fg'), L = 2 * Math.PI * 44, o = Math.round(400 * clamp(left, 0, TIME) / TIME) / 400;
  if (c._o !== o) { c._o = o; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - o); } // piirretään vain, kun rengas tai luku oikeasti muuttuu (ei joka ruudulla)
  const t = el.querySelector('span'), n = String(Math.max(0, Math.ceil(left))); if (t.textContent !== n) t.textContent = n; el.classList.toggle('low', left <= 5 && left > 0);
}

/* ---------- chat ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; connect(); };
$('go').onclick = () => connect();
$('channel').onkeydown = e => { if (e.key === 'Enter') { e.stopPropagation(); connect(); } };
try { if (localStorage.getItem('labyrintti_miss') === '0') $('setMiss').checked = false; } catch {}
$('setMiss').onchange = () => { try { localStorage.setItem('labyrintti_miss', $('setMiss').checked ? '1' : '0'); } catch {} };
// vastausaika (pelikohtainen) ja striimin viive (yhteinen kaikille peleille) muistetaan
const ldSel = (id, k) => { try { const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; } catch {} };
const applyTime = () => { TIME = +$('setTime').value || 25; document.querySelectorAll('.tSec').forEach(e => e.textContent = TIME); };
ldSel('setTime', 'joma_aika_labyrintti'); ldSel('setDelay', 'joma_viive'); applyTime();
$('setTime').onchange = () => { applyTime(); try { localStorage.setItem('joma_aika_labyrintti', $('setTime').value); } catch {} };
$('setDelay').onchange = () => { try { localStorage.setItem('joma_viive', $('setDelay').value); } catch {} };
if (TEST && QS.get('aika')) TIME = +QS.get('aika');
const streamDelay = () => +$('setDelay').value || 0;
let ws = null, wsRetry = 0;
function status(t, on) { $('status').textContent = t; $('status').classList.toggle('on', !!on); }
function connect() {
  const ch = JomaChat.parse($('channel').value);
  if (!ch) { $('channel').focus(); return; }
  $('channel').value = ch; S.channel = ch; clearTimeout(wsRetry); window.JomaNav?.setChannel(ch);
  if (ws) { ws.onclose = null; ws.close(); ws = null; }
  if (S.phase === 'connect') toLobby();
  if (TEST) { status('Testi #' + ch, true); return; }
  status('Yhdistetään kanavaan #' + ch + '…');
  ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });
}
const isHost = u => !!S.channel && u === S.channel;
const PICK_T = new Map();
// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(); if (uid) UIDS.set(user, uid);
  if (!S.seen.has(user)) { S.seen.set(user, name); if (S.phase === 'lobby') drawHere(); }
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i);
  if (dm) { JOK('!juoma'); return drinkCmd(user, name, (dm[1] || '').trim()); }
  if (JomaChat.juotu(raw)) { return drank(user); }
  if (/^!sumu\b/i.test(raw)) { JOK('!sumu'); return sabotage(user, name); }
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')'); // grace: striimin viiveellä tulevat vastaukset
  const p = JomaChat.kirjain(raw); if (p < 0) return JNO('ei reittivastaus A–D');
  if (S.phase === 'grace' && isHost(user)) return JNO('juontajan aika loppui (viivevara on vain katsojille)');
  answer(user, name, p); JOK((isHost(user) ? 'JUONTAJAN ' : '') + 'reitti ' + 'ABCD'[p]);
  if (S.phase === 'grace') viimeinenVastasi();
}
function answer(user, name, p) { // vastaus chatista tai juontajan näppäimistöltä
  if (isHost(user)) hostAnswered();
  if (S.ans.get(user)?.pick === p) return; // sama vastaus uudelleen: ensimmäinen aika (ja nopeusbonus) säilyy
  S.ans.set(user, { user, name, pick: p, t: (performance.now() - V.t0) / 1000 * SP, host: isHost(user) });
  if (!S.players.has(user)) S.players.set(user, { user, name, miss: 0, pts: 0, ok: 0, bad: 0, drinks: 0, streak: 0, best: 0, host: isHost(user) });
  S.players.get(user).name = name;
  drawVotes();
}
function hostAnswered() { const el = $('hostPick'); el.textContent = 'Juontaja vastasi'; el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop'); } // ei kirjainta: chat voisi kopioida sen
function drinkCmd(user, name, rest) {
  const now = Date.now(); if (now - (PICK_T.get(user) || 0) < 1500) return; PICK_T.set(user, now);
  rest = rest.replace(/\s+/g, ' ').slice(0, 40);
  if (!rest) { const p = Picks.find(user); return toast(p ? `${esc(name)}: juomasi on <b>${esc(p.d)}</b>` : `${esc(name)}: kirjoita <b>!juoma</b> ja juoman nimi, esim. !juoma lonkero`); }
  if (/^(?:pois|reset|auto)$/i.test(rest)) { Picks.del(user); toast(`${esc(name)}: oma juoma poistettu, peli valitsee juoman`); }
  else { const m = BiisiSeats.matchDrink(rest); Picks.set(user, name, m); toast(`<img src="baari/${encodeURI(m.file)}.webp" alt="" style="height:26px;vertical-align:-7px;margin-right:6px">${esc(name)}: <b>${esc(m.name)}</b>${m.reason === 'fallback' ? ' · tuntematon juoma, saat vesilasin 💧' : ''}`); }
  if (S.phase === 'lobby') drawHere(); if (S.phase === 'bar') drawSeats(false);
}
function sabotage(user, name) {
  if (S.sabUsed || S.phase === 'connect' || S.phase === 'lobby' || S.phase === 'end' || S.round >= ROUNDS - 1) return;
  S.sab.add(user); const need = S.players.size < 6 ? 2 : 3;
  if (S.sab.size >= need) { S.sabUsed = true; S.fogNext = true; toast(`🌫️ <b>Sabotaasi!</b> Seuraava kartta peittyy sumuun (${[...S.sab].map(u => esc(S.seen.get(u) || u)).join(', ')})`, 5000); }
  else toast(`🌫️ ${esc(name)} haluaa sumua: ${S.sab.size}/${need}`);
  drawSabo();
}
function drawSabo() {
  const el = $('sabo'), need = S.players.size < 6 ? 2 : 3;
  el.classList.toggle('hidden', S.sabUsed && !S.fogNext || S.round >= ROUNDS - 1);
  el.innerHTML = S.fogNext ? '🌫️ Sabotaasi onnistui: seuraava kartta on sumussa' : `Sabotaasi: kirjoita <code>!sumu</code>, niin seuraava kartta peittyy sumuun (${S.sab.size}/${need})`;
}

/* ---------- aula ---------- */
function toLobby() {
  window.JomaKooste?.piilota(); S.phase = 'lobby'; show('lobby'); $('roundTag').textContent = ''; drawHere(); nextBtn('Aloita peli');
  const all = Object.entries((db()[chKey()] || {}).games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  $('lobbyTop').innerHTML = all.length ? '<h2>Kaikkien aikojen suunnistajat</h2><ol>' + all.map(([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`).join('') + '</ol>' : '';
}
function drawHere() {
  if (!S.seen.size) return;
  const picks = Picks.all(), el = $('here'), box = el.parentElement;
  el.innerHTML = [...S.seen].slice(-60).map(([u, n]) => { const p = Picks.find(u, picks); return `<span class="pchip"><i>${esc(n)}</i>${p ? ` <small>${esc(p.d)}</small>` : ''}</span>`; }).join('');
  // vanhimmat nimet pois, kunnes loput mahtuvat ruudulle; piilossa olevien määrä alkuun
  const yli = () => el.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom - 16, more = () => { const n = S.seen.size - el.querySelectorAll('.pchip:not(.more)').length; if (!n) return; let m = el.querySelector('.more'); if (!m) { m = document.createElement('span'); m.className = 'pchip more'; el.prepend(m); } m.textContent = '+' + n; };
  more(); while (yli() && el.querySelectorAll('.pchip:not(.more)').length > 1) { el.querySelector('.pchip:not(.more)').remove(); more(); }
}
function makePlan() {
  const easy = shuffle(EASY.slice()).slice(0, 3), fin = pick(FINALS), rest = Object.keys(TYPES).filter(k => !easy.includes(k) && k !== fin);
  const extra = shuffle(Object.keys(TYPES).filter(k => k !== 'mirror' && k !== fin)).slice(0, ROUNDS - 4 - rest.length);
  let mid; for (let t = 0; t < 200; t++) { mid = shuffle([...rest, ...extra]); const all = [...easy, ...mid, fin]; if (all.every((k, i) => !i || k !== all[i - 1])) break; }
  const kinds = [...easy, ...mid, fin]; let th = null, left = 0; const order = shuffle(Object.keys(THEMES)); let ti = 0;
  return kinds.map((kind, i) => {
    if (left-- <= 0) { th = order[ti++ % order.length]; left = 1; } // teema vaihtuu kahden kierroksen välein, kaikki kahdeksan ehtivät mukaan
    return { kind, tier: i < 3 ? 0 : i < 9 ? 1 : 2, theme: th, final: i === ROUNDS - 1 };
  });
}
function startGame() {
  clearTimers(); S.round = -1; S.plan = makePlan(); S.players = new Map(); S.owe = new Map(); S.drinkers = []; S.game = {}; S.lowStreak = 0; S.sab = new Set(); S.sabUsed = false; S.fogNext = false; S.fastest = { name: '', f: Infinity }; window.JomaKooste?.nollaa();
  if (QS.get('tyyppi')) S.plan.forEach(p => p.kind = QS.get('tyyppi')); if (QS.get('teema')) S.plan.forEach(p => p.theme = QS.get('teema')); if (QS.get('taso')) S.plan.forEach(p => p.tier = +QS.get('taso'));
  lataaYleiset(); lataaTeema(S.plan[0]?.theme);
  JomaLataa.poyta(); nextRound();
}

/* ---------- kierros ---------- */
function buildRound(pl) {
  const th = THEMES[pl.theme]; let R = null, geo;
  for (let t = 0; t < 8 && !R; t++) { geo = QS.get('muoto') || pick(th.geos); R = LabGen.make(t < 6 ? pl.kind : 'reach', { tier: pl.tier, geo }); }
  R.render = R.mode === 'maze' ? pick(th.render) : 'walls'; R.themeId = pl.theme; R.final = pl.final;
  if (S.fogNext && R.kind !== 'fog') { R.fog = true; R.sabotaged = true; S.fogNext = false; } // jos kartta on jo valmiiksi sumussa, sabotaasi siirtyy seuraavaan
  return R;
}
function nextRound() {
  clearTimers(); S.round++;
  if (S.round >= ROUNDS) return toEnd();
  const pl = S.plan[S.round], R = buildRound(pl), th = THEMES[R.themeId], ty = TYPES[R.kind];
  lataaTeema(R.themeId); lataaTeema(S.plan[S.round + 1]?.theme); // seuraavan kierroksen kuvat valmiiksi
  S.R = R; S.ans = new Map(); S.kaikkiT = 0; S.phase = 'intro';
  document.documentElement.style.setProperty('--th', th.th);
  $('roundTag').textContent = `Kierros ${S.round + 1}/${ROUNDS}`;
  $('kick').textContent = `Kierros ${S.round + 1}/${ROUNDS} · ${ty.n} · ${th.n}${R.final ? ' · Tuplafinaali' : BREAKS.includes(S.round) ? ' · juomatauko tämän jälkeen' : ''}`;
  const ico = (name, ch) => KUVAT.includes(name) ? `<img src="kuvat/labyrintti/${name}.webp" alt="" style="height:1.5em;vertical-align:-.4em">` : (ch === 'ink' ? '⚫' : ch);
  $('question').textContent = ty.q; $('rule').innerHTML = ty.r({ trap: ico('ansa-' + R.themeId, th.trap), coin: ico('kerattava-' + R.themeId, th.coin), racer: RACER.map((e, k) => ico(RACEIMG[k], e)) });
  $('keys').innerHTML = [0, 1, 2, 3].map(i => `<div class="o${i}">${LET[i]}<small>tai ${i + 1}</small></div>`).join('');
  $('hostPick').classList.add('hidden');
  $('vTitle').textContent = 'Vastanneet'; $('vCount').textContent = '0'; $('vlist').innerHTML = ''; $('vlist').classList.remove('hidden');
  $('toast').classList.add('peli'); $('groups').classList.add('hidden'); $('groups').innerHTML = ''; $('verdict').classList.add('hidden'); $('ring').classList.add('off'); setRing(TIME);
  V.R = R; V.th = th; V.hide = true; V.piir = 0; V.rev = null; V.elim = -1; V.mark = [null, null, null, null]; V.val = ['', '', '', '']; V.fogA = R.fog ? 1 : 0; V.gatePh = 0; V.done = false;
  V.lights = [0, 1, 2].map(() => ({ wx: .45 + rnd() * .5, wy: .4 + rnd() * .5, px: rnd() * 7, py: rnd() * 7 }));
  (R.gates || []).forEach(g => g.f = g.st[0] ? 1 : 0);
  S.hint = S.lowStreak >= 2 && !R.final; if (S.hint) S.lowStreak = 0;
  $('play').classList.remove('closed'); show('play'); nextBtn(null); layout(); paintStatic();
  const it = $('intro');
  it.innerHTML = `<div class="n">Kierros ${S.round + 1} / ${ROUNDS}${R.final ? ' · Tuplafinaali: väärästä kaksi huikkaa' : ''}</div>${IMG['tyyppi-' + R.kind] ? `<img class="tyi" src="kuvat/labyrintti/tyyppi-${R.kind}.webp" alt="">` : ''}<div class="ty" style="color:${th.th}">${ty.n}</div><div class="qq">${ty.q}</div><div class="tm">${th.n} · ${['Lämmittely', 'Kova', 'Lähes mahdoton'][pl.tier]}</div>${R.sabotaged ? '<div class="sab">🌫️ Chatin sabotaasi: kartta on sumussa</div>' : ''}${S.hint ? '<div class="sab" style="background:rgba(77,255,160,.14);border-color:var(--ok);color:#d6ffe9">💡 Vihje tulossa: yksi väärä reitti poistetaan kesken kierroksen</div>' : ''}<div class="bar"><i></i></div>`;
  it.classList.remove('out'); const bar = it.querySelector('.bar i'); requestAnimationFrame(() => { bar.style.transition = `width ${3400 / SP}ms linear`; bar.style.width = '100%'; });
  later(beginPlay, 3500);
}
function beginPlay() {
  S.phase = 'play'; $('intro').classList.add('out'); V.hide = false; V.t0 = performance.now(); $('ring').classList.remove('off');
  if (S.R.fog) flash('🌫️ Sumu: seuraa valokeiloja', 'cy', 2200);
}
function drawVotes() {
  const a = [...S.ans.values()]; $('vCount').textContent = a.length;
  $('vlist').innerHTML = a.map(v => `<span class="${v.host ? 'host' : ''}">${v.host ? '👑 ' : ''}${esc(v.name)}</span>`).join('');
}
/* Kaikki mukana olevat ovat vastanneet: vastausaikaa ei istuta loppuun. Mukana = viimeisillä kahdella kierroksella vastanneet (1. kierroksella ei vielä tiedetä).
   Vastausta ehtii vielä vaihtaa 3 s. Siirtyvissä seinissä odotetaan viimeistä asentoa, koska vasta se ratkaisee. */
const KAIKKI_MIN = 8, KAIKKI_S = 3;
function kaikkiVastanneet(el) {
  if (S.round < 1 || el < KAIKKI_MIN + streamDelay() || S.R.gates && V.gatePh < 2) return false;
  const mukana = [...S.players.values()].filter(p => p.miss < 2); // yhden kierroksen väliin jättänyttä odotetaan, koska väliin jäämisestä saa vielä huikan
  return mukana.length > 1 && mukana.every(p => S.ans.has(p.user) || p.host && S.phase === 'grace'); // juontajan aika loppuu ajastimeen, joten viivevaralla häntä ei odoteta
}
function viimeinenVastasi() { // viivevaralla: kun viimeinenkin mukana oleva on vastannut, loppuvaraa ei istuta (sama 3 s vaihtamiseen)
  if (S.kaikkiT || !kaikkiVastanneet(TIME)) return; S.kaikkiT = TIME; clearTimeout(S.varaT);
  later(closeVotes, clamp(S.varaEnd - performance.now(), 0, KAIKKI_S * 1000 / SP) * SP);
}
function tick(now) { // kutsutaan joka ruudulla pelin aikana
  if (S.phase !== 'play') return;
  const el = (now - V.t0) / 1000 * SP, left = TIME - el, R = S.R; setRing(left);
  if (R.gates) { const ph = Math.min(2, Math.floor(el / (TIME / 3))); if (ph !== V.gatePh) { V.gatePh = ph; flash(ph === 2 ? '⚠️ Viimeinen asento: tämä ratkaisee' : 'Seinät siirtyvät!', '', 2000); } }
  if (S.hint && V.elim < 0 && left <= 7) { const w = [0, 1, 2, 3].filter(i => i !== R.correct); V.elim = pick(w); flash(`💡 Vihje: ${LET[V.elim]} ei ole oikea`, 'cy', 2600); }
  if (!S.kaikkiT && left > KAIKKI_S && kaikkiVastanneet(el)) { S.kaikkiT = el; flash('✅ Kaikki ovat vastanneet!', 'cy', KAIKKI_S * 1000 / SP); }
  if (S.kaikkiT && el >= S.kaikkiT + KAIKKI_S) { setRing(0); $('ring').classList.add('off'); return closeVotes(); } // myöhästyneitä ei ole, joten viivettä ei odoteta
  if (left <= 0) { // aika loppui: odotetaan vielä striimin viiveen verran myöhässä tulevia vastauksia
    const d = JomaPisteet.vara(streamDelay()); if (!d) return closeVotes();
    S.phase = 'grace'; setRing(0); $('ring').classList.add('off'); flash('⏱️ Aika loppui!', '', 2500 / SP); $('vTitle').textContent = 'Viimeiset vastaukset…'; /* odotus näkyy sivupalkissa: ilmoitus peittäisi reittien kirjaimia koko varan ajan */ S.varaEnd = performance.now() + d * 1000 / SP; S.varaT = later(closeVotes, d * 1000); viimeinenVastasi();
  }
}
function closeVotes() {
  S.phase = 'tally'; $('play').classList.add('closed'); // matalalla ruudulla vastausohje pois, jotta ryhmät ja tulos mahtuvat (css)
  setRing(0); $('ring').classList.add('off'); V.gatePh = 2;
  const A = [...S.ans.values()].sort((a, b) => a.t - b.t), miss = [];
  if ($('setMiss').checked) for (const p of S.players.values()) if (!S.ans.has(p.user) && p.miss < 2) miss.push(p);
  for (const p of S.players.values()) p.miss = S.ans.has(p.user) ? 0 : p.miss + 1; // kaksi väliin jäänyttä kierrosta: katsotaan poistuneeksi
  S.miss = miss;
  $('vTitle').textContent = 'Kuka vastasi mitä?'; $('vlist').classList.add('hidden');
  const g = $('groups'); g.classList.remove('hidden');
  g.innerHTML = [0, 1, 2, 3].map(i => `<div class="grp" data-i="${i}"><div class="L" style="background:${OPT[i]}">${LET[i]}</div><b class="lkm"></b><div class="names"></div></div>`).join('') + (miss.length ? '<div class="grp none" data-i="x"><div class="L">⏱</div><b class="lkm"></b><div class="names"></div></div>' : '');
  let t = 250;
  const rows = [...[0, 1, 2, 3].map(i => [String(i), A.filter(a => a.pick === i).map(a => ({ n: a.name, h: a.host }))]), ['x', miss.map(p => ({ n: p.name, h: p.host }))]];
  for (const [key, names] of rows) {
    const el = g.querySelector(`[data-i="${key}"]`); if (!el) continue;
    el.querySelector('.lkm').textContent = names.length || '';
    el.querySelector('.names').innerHTML = (names.length ? key === 'x' ? '<i>ei ehtinyt</i>' : '' : '<i>ei ketään</i>') + names.map(n => `<span class="odota${n.h ? ' host' : ''}">${n.h ? '👑 ' : ''}${esc(n.n)}</span>`).join('') + '<em class="hidden"></em>';
    later(() => el.classList.add('on'), t); t += 260;
    const step = clamp(900 / (names.length || 1), 45, 170);
    el.querySelectorAll('.odota').forEach(s => { later(() => s.classList.remove('odota'), t); t += step; });
    t += 120;
  }
  fitGroups();
  later(startReveal, t + 900);
}
// Nimet riveittäin: niin monta riviä kuin kaikille ryhmille mahtuu, loput "+N". Oikea ryhmä ei saa jäädä piiloon, vaikka vastaajia olisi 50.
function fitGroups() {
  const box = $('votes'), G = [...document.querySelectorAll('#groups .names')]; if (!G.length || $('groups').classList.contains('hidden')) return;
  const rivit = (el, max) => {
    const kids = [...el.querySelectorAll('span')], em = el.querySelector('em'), H = el.firstElementChild.offsetHeight || 20, r = x => Math.round((x.offsetTop - el.firstElementChild.offsetTop) / (H + 4));
    kids.forEach(k => k.classList.remove('hidden')); em.classList.add('hidden'); el.classList.toggle('tiivis', max === 1);
    let n = kids.filter(k => r(k) < max).length; if (n === kids.length) return;
    em.classList.remove('hidden');
    for (; n >= 0; n--) { kids.forEach((k, i) => k.classList.toggle('hidden', i >= n)); em.textContent = '+' + (kids.length - n); if (r(em) < max || !n) break; }
    if (n <= 0) em.classList.add('hidden'); // lukumäärä on jo kirjaimen vieressä
  };
  for (const max of [12, 8, 6, 5, 4, 3, 2, 1]) { G.forEach(el => rivit(el, max)); if (box.scrollHeight <= box.clientHeight + 1) break; }
  const win = document.querySelector('#groups .win .names'); // jäljelle jäänyt tila oikein vastanneille
  if (win) for (const max of [12, 8, 6, 5, 4, 3, 2, 1]) { rivit(win, max); if (box.scrollHeight <= box.clientHeight + 1) break; }
}
/* Taustalla oleva tai pienennetty ikkuna ei piirrä ruutuja, joten kello ja paljastuksen loppu tarkistetaan myös ajastimella. */
setInterval(() => {
  const now = performance.now(); if (now - V.last < 400) return;
  if (S.phase === 'play') tick(now); else if (S.phase === 'reveal' && V.rev && (now - V.rev.t0) * SP >= V.rev.end) revealDone();
}, 500);
