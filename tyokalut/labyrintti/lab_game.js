/* Labyrintti: peli, piirto ja chat (Ilari 2026-12-18). Generaattorit ovat LabGen-moduulissa. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = ['ilaris', 'omaquu', 'nirmo'];
const GAME_ID = 'labyrintti', ROUNDS = 15; let TIME = 25; // vastausaika säädettävä (oletus 25 s striimiviiveen takia), 15 kierrosta
const QS = new URLSearchParams(location.search), TEST = QS.has('testi'), SP = TEST ? +(QS.get('nopea') || 1) : 1; // testeissä ajan voi nopeuttaa
const OPT = ['#42f3ff', '#ff72be', '#ffc94a', '#aa83ff'], LET = 'ABCD';
const KUVAT = /*KUVAT*/[]/*KUVAT*/; // kuvat/labyrintti-kansiossa olevat valinnaiset kuvat (ilman päätettä); muuten piirretään koodilla
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif', FONT = '"Segoe UI Variable Text","Segoe UI",Inter,system-ui,sans-serif';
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
  wires: { n: 'Langat', q: 'Mikä lanka johtaa lamppuun?', r: () => 'Vain <b>yksi langoista A–D</b> päättyy lamppuun. Muut lamput saavat virtansa harmaista langoista. Risteyksessä lanka jatkaa suoraan.' },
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
KUVAT.forEach(n => { const im = new Image(); im.onload = () => { IMG[n] = im; }; im.src = 'kuvat/labyrintti/' + n + '.webp'; });
if (KUVAT.includes('aloitus')) $('connect').style.backgroundImage = 'linear-gradient(rgba(5,8,15,.55),rgba(5,8,15,.8)),url("kuvat/labyrintti/aloitus.webp")'; else $('connect').style.background = 'none';

const S = {
  channel: '', phase: 'connect', round: -1, plan: [], players: new Map(), ans: new Map(), seen: new Map(), timers: [], game: {},
  drinkers: [], drinkStart: 0, lowStreak: 0, sab: new Set(), sabUsed: false, fogNext: false, fastest: { name: '', f: Infinity }, hintAt: 0
};
const later = (f, ms) => { const id = setTimeout(f, ms / SP); S.timers.push(id); return id; };
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

/* ---------- ääni ---------- */
const VKEY = 'joma_aanenvoimakkuus';
$('vol').value = localStorage.getItem(VKEY) ?? 70;
$('vol').oninput = () => localStorage.setItem(VKEY, $('vol').value);
let ac = null;
function beep(f = 660, d = .12, type = 'sine', g = .18, when = 0, to = 0) {
  try {
    ac ??= new AudioContext(); const v = $('vol').value / 100 * g; if (!v) return;
    const o = ac.createOscillator(), gn = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch {}
}
const sfx = {
  intro: () => { beep(196, .5, 'sawtooth', .07, 0, 392); beep(392, .3, 'triangle', .12, .32); },
  go: () => { beep(660, .1, 'square', .08); beep(990, .22, 'square', .08, .1); },
  tick: n => beep(n <= 3 ? 1320 : 990, .05, 'square', .07),
  pulse: () => beep(82, .12, 'sine', .22),
  vote: () => beep(1500 + rnd() * 400, .04, 'sine', .05),
  end: () => { beep(440, .16, 'square', .1); beep(330, .16, 'square', .1, .15); beep(220, .4, 'square', .1, .3); },
  pop: () => beep(700 + rnd() * 300, .05, 'triangle', .08),
  trace: () => beep(240, .9, 'triangle', .05, 0, 620),
  bad: () => { beep(160, .22, 'sawtooth', .13, 0, 90); },
  ok: () => { [659, 880, 1175].forEach((f, i) => beep(f, .16, 'triangle', .16, i * .07)); },
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, .28, 'triangle', .18, i * .1)),
  shift: () => { beep(700, .35, 'sawtooth', .09, 0, 180); beep(90, .25, 'square', .1, .1); },
  warp: () => beep(300, .25, 'sine', .14, 0, 1400),
  coin: () => beep(1568, .06, 'square', .05),
  count: () => beep(440, .18, 'square', .1),
  kippis: () => { beep(880, .5, 'triangle', .16); beep(1320, .6, 'triangle', .14, .05); },
  drink: () => beep(980, .09, 'sine', .15),
  sab: () => { beep(120, .6, 'sawtooth', .14, 0, 60); beep(900, .4, 'square', .06, .1, 200); }
};

/* ---------- tilastot (juomat yhteiset kaikille peleille, tietäjät pelikohtaiset) ---------- */
const KEY = 'juomapelit_v1';
const db = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = d[chKey()] ??= { all: {}, nights: {}, played: [] }; c.all ??= {}; c.nights ??= {}; c.games ??= {}; c.games[GAME_ID] ??= { all: {} }; return c; }
function record(rows) { // rows: [{name,p,d,a,c}] p = pisteet, d = juomat, a = vastauksia, c = oikein
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= {}, gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= {};
  const best = Math.min(...Object.values(c.all).map(v => v.f || Infinity));
  for (const b of [S.game, c.all, n]) { const x = b[name] ??= { p: 0, d: 0, a: 0 }; x.k = (x.k || 0) + 1; if (f != null && (!x.f || f < x.f)) x.f = f; }
  dbSave(d);
  return best < Infinity && f < best;
}
/* !juoma-valinnat yhteiset kaikkien pelien kanssa: juomapelit_v1 → kanava → picks (16 h), avaimena Twitchin käyttäjä-id */
const UIDS = new Map();
const Picks = {
  find(u) {
    const c = chanDb(db()).picks || {}, now = Date.now(), ok = p => p && p.d && now - (p.t || 0) < 16 * 3600e3, k = UIDS.get(u);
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
function show(id) { SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); if (id === 'play') fit(); }
let autoT = 0;
function nextBtn(label, auto) {
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstElementChild.textContent = label;
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto / SP}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(advance, auto / SP); }
}
function toast(html, ms = 3000) { const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
function flash(text, cls, ms = 1800) { const f = $('flash'); f.textContent = text; f.className = 'on ' + (cls || ''); clearTimeout(flash.t); flash.t = setTimeout(() => f.className = '', ms); }
function setRing(left) {
  const el = $('ring'), c = el.querySelector('.fg'), L = 2 * Math.PI * 44; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - clamp(left, 0, TIME) / TIME);
  el.querySelector('span').textContent = Math.max(0, Math.ceil(left)); el.classList.toggle('low', left <= 5 && left > 0);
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
$('typeChips').innerHTML = Object.entries(TYPES).map(([k, t]) => `<span>${KUVAT.includes('tyyppi-' + k) ? `<img src="kuvat/labyrintti/tyyppi-${k}.webp" alt="">` : ''}${t.n}</span>`).join('');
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
const numBase = () => S.round % 2 ? 5 : 1; // numerot vuorottelevat 1–4 ja 5–8, koska Twitch estää saman viestin kahdesti peräkkäin
function parseAnswer(raw) {
  const t = raw.toLowerCase().replace(/^[!\s]+/, '');
  let m = t.match(/^([a-d])\1*(?![a-zåäö0-9])/); if (m) return 'abcd'.indexOf(m[1]);
  m = t.match(/^([1-8])(?!\d)/); if (m) { const n = +m[1] - numBase(); return n >= 0 && n < 4 ? n : -1; }
  return -1;
}
const PICK_T = new Map();
// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(); if (uid) UIDS.set(user, uid);
  if (!S.seen.has(user)) { S.seen.set(user, name); if (S.phase === 'lobby') drawHere(); }
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i);
  if (dm) { JOK('!juoma'); return drinkCmd(user, name, (dm[1] || '').trim()); }
  if (/(?:^|[\s!.,:;])(?:juotu|juottu|juotiin|kippis|skål|skaal|skool|done|tyhjä|tyhja|cheers)(?![a-zåäö])|^[🍺🍻\s]+$/iu.test(raw)) { return drank(user); }
  if (/^!sumu\b/i.test(raw)) { JOK('!sumu'); return sabotage(user, name); }
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')'); // grace: striimin viiveellä tulevat vastaukset
  const p = parseAnswer(raw); if (p < 0) return JNO('ei reittivastaus A–D');
  answer(user, name, p); JOK((isHost(user) ? 'JUONTAJAN ' : '') + 'reitti ' + 'ABCD'[p]);
}
function answer(user, name, p) { // vastaus chatista tai juontajan näppäimistöltä
  const first = !S.ans.has(user);
  S.ans.set(user, { user, name, pick: p, t: (performance.now() - V.t0) / 1000 * SP, host: isHost(user) });
  if (!S.players.has(user)) S.players.set(user, { user, name, miss: 0, pts: 0, ok: 0, bad: 0, drinks: 0, streak: 0, best: 0, host: isHost(user) });
  S.players.get(user).name = name;
  if (first) sfx.vote();
  drawVotes();
}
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
  if (S.sab.size >= need) { S.sabUsed = true; S.fogNext = true; sfx.sab(); toast(`🌫️ <b>Sabotaasi!</b> Seuraava kartta peittyy sumuun (${[...S.sab].map(u => esc(S.seen.get(u) || u)).join(', ')})`, 5000); }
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
  S.phase = 'lobby'; show('lobby'); $('roundTag').textContent = ''; drawHere(); nextBtn('Aloita peli');
  const all = Object.entries((db()[chKey()] || {}).games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  $('lobbyTop').innerHTML = all.length ? '<h2>Kaikkien aikojen suunnistajat</h2><ol>' + all.map(([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`).join('') + '</ol>' : '';
}
function drawHere() {
  if (!S.seen.size) return;
  $('here').innerHTML = [...S.seen].slice(-40).map(([u, n]) => { const p = Picks.find(u); return `<span class="pchip">${esc(n)}${p ? ` <small>${esc(p.d)}</small>` : ''}</span>`; }).join('');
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
  clearTimers(); S.round = -1; S.plan = makePlan(); S.players = new Map(); S.game = {}; S.lowStreak = 0; S.sab = new Set(); S.sabUsed = false; S.fogNext = false; S.fastest = { name: '', f: Infinity };
  if (QS.get('tyyppi')) S.plan.forEach(p => p.kind = QS.get('tyyppi')); if (QS.get('teema')) S.plan.forEach(p => p.theme = QS.get('teema')); if (QS.get('taso')) S.plan.forEach(p => p.tier = +QS.get('taso'));
  nextRound();
}

/* ---------- kierros ---------- */
function buildRound(pl) {
  const th = THEMES[pl.theme]; let R = null, geo;
  for (let t = 0; t < 8 && !R; t++) { geo = QS.get('muoto') || pick(th.geos); R = LabGen.make(t < 6 ? pl.kind : 'reach', { tier: pl.tier, geo }); }
  R.render = R.mode === 'maze' ? pick(th.render) : 'walls'; R.themeId = pl.theme; R.final = pl.final;
  if (S.fogNext && R.kind !== 'fog') { R.fog = true; R.sabotaged = true; } S.fogNext = false;
  return R;
}
function nextRound() {
  clearTimers(); S.round++;
  if (S.round >= ROUNDS) return toEnd();
  const pl = S.plan[S.round], R = buildRound(pl), th = THEMES[R.themeId], ty = TYPES[R.kind];
  S.R = R; S.ans = new Map(); S.phase = 'intro';
  document.documentElement.style.setProperty('--th', th.th);
  $('roundTag').textContent = `Kierros ${S.round + 1}/${ROUNDS}`;
  $('kick').textContent = `Kierros ${S.round + 1}/${ROUNDS} · ${ty.n} · ${th.n}${R.final ? ' · Tuplafinaali' : ''}`;
  const ico = (name, ch) => KUVAT.includes(name) ? `<img src="kuvat/labyrintti/${name}.webp" alt="" style="height:1.5em;vertical-align:-.4em">` : (ch === 'ink' ? '⚫' : ch);
  $('question').textContent = ty.q; $('rule').innerHTML = ty.r({ trap: ico('ansa-' + R.themeId, th.trap), coin: ico('kerattava-' + R.themeId, th.coin), racer: RACER.map((e, k) => ico(RACEIMG[k], e)) });
  const nb = numBase();
  $('keys').innerHTML = [0, 1, 2, 3].map(i => `<div class="o${i}">${LET[i]}<small>tai ${nb + i}</small></div>`).join('');
  $('fmtNote').textContent = 'Pelkkä kirjain tai numero riittää. Jos Twitch estää saman kirjaimen kahdesti, käytä numeroa. Viimeisin vastaus jää voimaan. Juontaja voi vastata myös näppäimillä 1–4.'; $('hostPick').classList.add('hidden');
  $('vTitle').textContent = 'Vastanneet'; $('vCount').textContent = '0'; $('vlist').innerHTML = ''; $('vlist').classList.remove('hidden');
  $('groups').classList.add('hidden'); $('groups').innerHTML = ''; $('verdict').classList.add('hidden'); $('ring').classList.add('off'); setRing(TIME);
  V.R = R; V.th = th; V.hide = true; V.rev = null; V.elim = -1; V.mark = [null, null, null, null]; V.val = ['', '', '', '']; V.fogA = R.fog ? 1 : 0; V.gatePh = 0; V.done = false;
  V.lights = [0, 1, 2].map(() => ({ wx: .45 + rnd() * .5, wy: .4 + rnd() * .5, px: rnd() * 7, py: rnd() * 7 }));
  (R.gates || []).forEach(g => g.f = g.st[0] ? 1 : 0);
  S.hint = S.lowStreak >= 2 && !R.final; if (S.hint) S.lowStreak = 0;
  show('play'); nextBtn(null); layout(); paintStatic();
  const it = $('intro');
  it.innerHTML = `<div class="n">Kierros ${S.round + 1} / ${ROUNDS}${R.final ? ' · Tuplafinaali: väärästä kaksi juomaa' : ''}</div>${IMG['tyyppi-' + R.kind] ? `<img class="tyi" src="kuvat/labyrintti/tyyppi-${R.kind}.webp" alt="">` : ''}<div class="ty" style="color:${th.th}">${ty.n}</div><div class="qq">${ty.q}</div><div class="tm">${th.n} · ${['Lämmittely', 'Kova', 'Lähes mahdoton'][pl.tier]}</div>${R.sabotaged ? '<div class="sab">🌫️ Chatin sabotaasi: kartta on sumussa</div>' : ''}${S.hint ? '<div class="sab" style="background:rgba(77,255,160,.14);border-color:var(--ok);color:#d6ffe9">💡 Vihje tulossa: yksi väärä reitti poistetaan kesken kierroksen</div>' : ''}<div class="bar"><i></i></div>`;
  it.classList.remove('out'); const bar = it.querySelector('.bar i'); requestAnimationFrame(() => { bar.style.transition = `width ${3400 / SP}ms linear`; bar.style.width = '100%'; });
  sfx.intro();
  later(beginPlay, 3500);
}
function beginPlay() {
  S.phase = 'play'; $('intro').classList.add('out'); V.hide = false; V.t0 = performance.now(); V.lastSec = TIME + 1; $('ring').classList.remove('off'); sfx.go();
  if (S.R.fog) flash('🌫️ Sumu: seuraa valokeiloja', 'cy', 2200);
}
function drawVotes() {
  const a = [...S.ans.values()]; $('vCount').textContent = a.length;
  $('vlist').innerHTML = a.map(v => `<span class="${v.host ? 'host' : ''}">${v.host ? '👑 ' : ''}${esc(v.name)}</span>`).join('');
}
function tick(now) { // kutsutaan joka ruudulla pelin aikana
  if (S.phase !== 'play') return;
  const el = (now - V.t0) / 1000 * SP, left = TIME - el, R = S.R; setRing(left);
  const sec = Math.ceil(left);
  if (sec !== V.lastSec) { V.lastSec = sec; if (sec <= 5 && sec > 0) sfx.tick(sec); else if (sec > 0) sfx.pulse(); }
  if (R.gates) { const ph = Math.min(2, Math.floor(el / (TIME / 3))); if (ph !== V.gatePh) { V.gatePh = ph; sfx.shift(); flash(ph === 2 ? '⚠️ Viimeinen asento: tämä ratkaisee' : 'Seinät siirtyvät!', '', 2000); } }
  if (S.hint && V.elim < 0 && left <= 7) { const w = [0, 1, 2, 3].filter(i => i !== R.correct); V.elim = pick(w); sfx.ok(); flash(`💡 Vihje: ${LET[V.elim]} ei ole oikea`, 'cy', 2600); }
  if (left <= 0) { // aika loppui: odotetaan vielä striimin viiveen verran myöhässä tulevia vastauksia
    const d = streamDelay(); if (!d) return closeVotes();
    S.phase = 'grace'; setRing(0); $('ring').classList.add('off'); sfx.end(); flash('⏱️ Aika loppui! Viimeiset vastaukset…', '', d * 1000 / SP); later(closeVotes, d * 1000);
  }
}
function closeVotes() {
  const wasGrace = S.phase === 'grace'; S.phase = 'tally'; setRing(0); $('ring').classList.add('off'); if (!wasGrace) sfx.end(); V.gatePh = 2;
  const A = [...S.ans.values()].sort((a, b) => a.t - b.t), miss = [];
  if ($('setMiss').checked) for (const p of S.players.values()) if (!S.ans.has(p.user) && p.miss < 2) miss.push(p);
  for (const p of S.players.values()) p.miss = S.ans.has(p.user) ? 0 : p.miss + 1; // kaksi väliin jäänyttä kierrosta: katsotaan poistuneeksi
  S.miss = miss;
  $('vTitle').textContent = 'Kuka vastasi mitä?'; $('vlist').classList.add('hidden');
  const g = $('groups'); g.classList.remove('hidden');
  g.innerHTML = [0, 1, 2, 3].map(i => `<div class="grp" data-i="${i}"><div class="L" style="background:${OPT[i]}">${LET[i]}</div><div class="names"></div></div>`).join('') + (miss.length ? '<div class="grp none" data-i="x"><div class="L">⏱</div><div class="names"></div></div>' : '');
  let t = 250;
  const rows = [...[0, 1, 2, 3].map(i => [String(i), A.filter(a => a.pick === i).map(a => ({ n: a.name, h: a.host }))]), ['x', miss.map(p => ({ n: p.name, h: p.host }))]];
  for (const [key, names] of rows) {
    const el = g.querySelector(`[data-i="${key}"]`); if (!el) continue;
    later(() => { el.classList.add('on'); if (!names.length) el.querySelector('.names').innerHTML = '<i>ei ketään</i>'; else if (key === 'x') el.querySelector('.names').innerHTML = '<i>ei ehtinyt:</i>'; }, t); t += 260;
    const step = clamp(900 / (names.length || 1), 45, 170);
    names.forEach(nm => { later(() => { const s = document.createElement('span'); if (nm.h) s.className = 'host'; s.textContent = (nm.h ? '👑 ' : '') + nm.n; el.querySelector('.names').append(s); sfx.pop(); }, t); t += step; });
    t += 120;
  }
  later(startReveal, t + 900);
}

/* ---------- piirto ---------- */
const cv = $('cv'), cx = cv.getContext('2d');
const V = { R: null, th: null, stat: document.createElement('canvas'), bgc: document.createElement('canvas'), fog: document.createElement('canvas'), sc: 1, ox: 0, oy: 0, t0: 0, rev: null, hide: true, elim: -1, mark: [], val: [], badge: [], fogA: 0, lights: [], gatePh: 0, last: 0 };
let VW = 0, VH = 0, DPR = 1;
const X = x => V.ox + x * V.sc, Y = y => V.oy + y * V.sc;
function fit() {
  const r = $('cvWrap').getBoundingClientRect(); if (!r.width) return;
  DPR = Math.min(2, window.devicePixelRatio || 1); const w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
  if (w === VW && h === VH) return; VW = w; VH = h;
  for (const c of [cv, V.stat, V.bgc, V.fog]) { c.width = w; c.height = h; }
  if (V.R) { layout(); paintStatic(); }
}
addEventListener('resize', fit);
const mid = p => p[p.length >> 1].length ? (p.length % 2 ? p[p.length >> 1] : [(p[p.length / 2 - 1][0] + p[p.length / 2][0]) / 2, (p[p.length / 2 - 1][1] + p[p.length / 2][1]) / 2]) : p[0];
function entrance(G, cell) { // lähdön oviaukko: reunasivu, joka osoittaa poispäin keskeltä
  let best = null, bd = -1;
  for (const s of G.border[cell]) { const m = mid(G.sides[s].pts), d = Math.hypot(m[0] - G.W / 2, m[1] - G.H / 2); if (d > bd) { bd = d; best = { s, m }; } }
  const nx = best.m[0] - G.cx[cell], ny = best.m[1] - G.cy[cell], l = Math.hypot(nx, ny) || 1;
  return { s: best.s, mx: best.m[0], my: best.m[1], nx: nx / l, ny: ny / l };
}
function layout() {
  const R = V.R; if (!R || !VW) return;
  if (R.mode === 'maze') {
    const G = R.G, pad = 1.75; V.sc = Math.min(VW / (G.W + 2 * pad), VH / (G.H + 2 * pad)); V.ox = (VW - G.W * V.sc) / 2; V.oy = (VH - G.H * V.sc) / 2;
    V.br = clamp(V.sc * .62, 15 * DPR, 30 * DPR);
    if (R.starts) { V.ent = R.starts.map(c => entrance(G, c)); V.badge = V.ent.map(e => ({ x: X(e.mx + e.nx * .95), y: Y(e.my + e.ny * .95), nx: e.nx, ny: e.ny })); }
    else { V.ent = []; V.badge = R.goals.map(c => ({ x: X(G.cx[c]), y: Y(G.cy[c]), nx: 0, ny: -1, inCell: true })); V.br = clamp(V.sc * .6, 13 * DPR, 24 * DPR); }
  } else if (R.mode === 'wires') {
    V.sc = Math.min(VW / R.W, VH / R.H); V.ox = (VW - R.W * V.sc) / 2; V.oy = (VH - R.H * V.sc) / 2; V.br = clamp(V.sc * .36, 15 * DPR, 30 * DPR);
    V.badge = [0, 1, 2, 3].map(i => { const w = R.wires.find(w => w.label === i); return { x: X(w.pts[0][0]), y: Y(.5), nx: 0, ny: 1 }; });
  } else {
    const s1 = Math.min(VH * .62, VW * .34), s2 = Math.min(VH * .43, VW * .25), gap = Math.min(VW, VH) * .035, tw = s1 + gap * 2.5 + s2 * 2 + gap, x0 = (VW - tw) / 2, y0 = (VH - (s2 * 2 + gap)) / 2;
    V.mr = { ref: { x: x0, y: (VH - s1) / 2 + VH * .03, s: s1 }, opt: [0, 1, 2, 3].map(i => ({ x: x0 + s1 + gap * 2.5 + (i % 2) * (s2 + gap), y: y0 + (i >> 1) * (s2 + gap), s: s2 })) };
    V.sc = s2 / 6; V.br = clamp(s2 * .1, 15 * DPR, 30 * DPR); V.badge = V.mr.opt.map(o => ({ x: o.x + V.br * 1.25, y: o.y + V.br * 1.25, nx: 1, ny: 1 }));
  }
}
function emoji(c, ch, x, y, size) { c.font = `${Math.round(size)}px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, x, y + size * .05); }
function glyph(c, name, ch, x, y, size) { const im = IMG[name]; c.imageSmoothingQuality = 'high'; if (im) c.drawImage(im, x - size * .6, y - size * .6, size * 1.2, size * 1.2); else { c.fillStyle = '#fff'; emoji(c, ch, x, y, size); } }
function poly(c, pts, shrink) {
  let p = pts; if (shrink && shrink !== 1) { const m = mid(pts); p = pts.map(q => [m[0] + (q[0] - m[0]) * shrink, m[1] + (q[1] - m[1]) * shrink]); }
  c.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length; i++) c.lineTo(X(p[i][0]), Y(p[i][1]));
}
function partial(c, pts, a, b) { // murtoviivan osa a..b (0..1) pituuden mukaan
  const L = [0]; for (let i = 1; i < pts.length; i++) L[i] = L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const T = L[L.length - 1], at = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  const p0 = at(a * T), p1 = at(b * T); c.moveTo(X(p0[0]), Y(p0[1]));
  for (let i = 1; i < pts.length - 1; i++) if (L[i] > a * T && L[i] < b * T) c.lineTo(X(pts[i][0]), Y(pts[i][1]));
  c.lineTo(X(p1[0]), Y(p1[1]));
}
function paintBg(c) {
  const th = V.th, im = IMG['tausta-' + V.R.themeId];
  if (im) { const k = Math.max(VW / im.width, VH / im.height); c.drawImage(im, (VW - im.width * k) / 2, (VH - im.height * k) / 2, im.width * k, im.height * k); return; }
  const g = c.createRadialGradient(VW / 2, VH * .45, 0, VW / 2, VH / 2, Math.hypot(VW, VH) * .6); g.addColorStop(0, th.bg[1]); g.addColorStop(1, th.bg[0]); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  let s = 12345; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.save();
  if (th.deco === 'stars') for (let i = 0; i < 260; i++) { c.globalAlpha = .2 + r() * .7; c.fillStyle = r() < .15 ? '#ffd9a0' : '#fff'; c.beginPath(); c.arc(r() * VW, r() * VH, (r() * 1.4 + .3) * DPR, 0, 7); c.fill(); }
  else if (th.deco === 'snow') for (let i = 0; i < 180; i++) { c.globalAlpha = .12 + r() * .35; c.fillStyle = '#fff'; c.beginPath(); c.arc(r() * VW, r() * VH, (r() * 3 + 1) * DPR, 0, 7); c.fill(); }
  else if (th.deco === 'grid') { c.globalAlpha = .07; c.strokeStyle = th.wall; c.lineWidth = DPR; const st = 44 * DPR; c.beginPath(); for (let x = 0; x < VW; x += st) { c.moveTo(x, 0); c.lineTo(x, VH); } for (let y = 0; y < VH; y += st) { c.moveTo(0, y); c.lineTo(VW, y); } c.stroke(); }
  else if (th.deco === 'paper') { c.globalAlpha = .5; c.strokeStyle = '#b8c8ee'; c.lineWidth = DPR; const st = 26 * DPR; c.beginPath(); for (let x = 0; x < VW; x += st) { c.moveTo(x, 0); c.lineTo(x, VH); } for (let y = 0; y < VH; y += st) { c.moveTo(0, y); c.lineTo(VW, y); } c.stroke(); c.globalAlpha = .6; c.strokeStyle = '#e89aa5'; c.lineWidth = 2 * DPR; c.beginPath(); c.moveTo(VW * .045, 0); c.lineTo(VW * .045, VH); c.stroke(); }
  else if (th.deco === 'sand') for (let i = 0; i < 900; i++) { c.globalAlpha = .05 + r() * .12; c.fillStyle = r() < .5 ? '#f3d58a' : '#000'; c.fillRect(r() * VW, r() * VH, (1 + r() * 3) * DPR, (1 + r() * 2) * DPR); }
  else if (th.deco === 'city') for (let i = 0; i < 70; i++) { c.globalAlpha = .05 + r() * .1; c.fillStyle = pick(['#ff72be', '#42f3ff', '#ffc94a']); const w = (20 + r() * 70) * DPR; c.fillRect(r() * VW, r() * VH, w, w * (.4 + r())); }
  else if (th.deco === 'drops') for (let i = 0; i < 120; i++) { c.globalAlpha = .06 + r() * .12; c.strokeStyle = '#7fe6b8'; c.lineWidth = DPR; c.beginPath(); c.arc(r() * VW, r() * VH, (4 + r() * 22) * DPR, 0, 7); c.stroke(); }
  else if (th.deco === 'leaves') for (let i = 0; i < 160; i++) { c.globalAlpha = .06 + r() * .14; c.fillStyle = pick(['#3f8f4f', '#8be29b', '#c9a24a']); const x = r() * VW, y = r() * VH, a = r() * 6, l = (8 + r() * 18) * DPR; c.beginPath(); c.ellipse(x, y, l, l * .42, a, 0, 7); c.fill(); }
  c.restore();
}
function paintStatic() {
  if (!V.R || !VW) return;
  const b = V.bgc.getContext('2d'); b.clearRect(0, 0, VW, VH); paintBg(b);
  const c = V.stat.getContext('2d'); c.clearRect(0, 0, VW, VH); c.drawImage(V.bgc, 0, 0);
  if (V.R.mode === 'maze') paintMaze(c); else if (V.R.mode === 'wires') paintWires(c); else paintMirror(c);
}
function bar(c, pts, color, w, shrink) { // ovi tai portti: värillinen palkki käytävän poikki
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); poly(c, pts, shrink); c.strokeStyle = '#05080f'; c.lineWidth = w * 1.55; c.stroke();
  c.beginPath(); poly(c, pts, shrink); c.strokeStyle = color; c.lineWidth = w; c.stroke();
}
function drawKey(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.lineJoin = 'round';
  const shape = () => { c.beginPath(); c.arc(-s * .24, 0, s * .21, 0, 7); c.rect(-s * .06, -s * .065, s * .55, s * .13); c.rect(s * .34, 0, s * .09, s * .22); c.rect(s * .17, 0, s * .09, s * .16); };
  shape(); c.strokeStyle = '#05080f'; c.lineWidth = s * .17; c.stroke(); c.fillStyle = col; c.fill();
  c.beginPath(); c.arc(-s * .24, 0, s * .08, 0, 7); c.fillStyle = '#05080f'; c.fill(); c.restore();
}
function drawPortal(c, x, y, r, k) {
  const [col, g] = PORTAL[k % PORTAL.length];
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#05080f'; c.fill(); c.lineWidth = r * .34; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = r * .8; c.stroke(); c.shadowBlur = 0;
  c.fillStyle = col; c.font = `900 ${Math.round(r * 1.05)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g, x, y + r * .06);
}
function chevron(c, x, y, dx, dy, s, color) {
  const px = -dy, py = dx; c.lineCap = 'round'; c.lineJoin = 'round';
  const shape = () => { c.beginPath(); for (const o of [-.22, .2]) { c.moveTo(x + (o - .2) * s * dx + px * s * .3, y + (o - .2) * s * dy + py * s * .3); c.lineTo(x + (o + .12) * s * dx, y + (o + .12) * s * dy); c.lineTo(x + (o - .2) * s * dx - px * s * .3, y + (o - .2) * s * dy - py * s * .3); } };
  shape(); c.strokeStyle = '#05080f'; c.lineWidth = s * .3; c.stroke(); shape(); c.strokeStyle = color; c.lineWidth = s * .15; c.stroke();
}
function paintMaze(c) {
  const R = V.R, G = R.G, th = V.th, sc = V.sc, pipes = R.render === 'pipes', ent = new Set(V.ent.map(e => e.s));
  const special = new Set([...(R.bars || []).map(b => b.s), ...(R.gates || []).map(g => g.s)]);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (pipes) {
    const net = () => { c.beginPath(); G.sides.forEach((s, i) => { if (R.open[i] && s.b >= 0) { c.moveTo(X(G.cx[s.a]), Y(G.cy[s.a])); c.lineTo(X(G.cx[s.b]), Y(G.cy[s.b])); } }); V.ent.forEach((e, i) => { const cell = R.starts[i]; c.moveTo(X(G.cx[cell]), Y(G.cy[cell])); c.lineTo(V.badge[i].x, V.badge[i].y); }); };
    net(); c.strokeStyle = th.pipeEdge; c.lineWidth = sc * .66; if (!th.lane) { c.shadowColor = th.glow; c.shadowBlur = sc * .25; } c.stroke(); c.shadowBlur = 0;
    net(); c.strokeStyle = th.pipe; c.lineWidth = sc * .52; c.stroke();
    net(); c.strokeStyle = th.pipeIn; if (th.lane) { c.lineWidth = Math.max(1, sc * .05); c.setLineDash([sc * .16, sc * .2]); c.globalAlpha = .75; } else { c.lineWidth = sc * .16; c.globalAlpha = .55; } c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  } else {
    const t = document.createElement('canvas'); t.width = VW; t.height = VH; const f = t.getContext('2d'); f.fillStyle = th.floor;
    if (G.kind === 'square') f.fillRect(X(0), Y(0), G.W * sc, G.H * sc); else { f.beginPath(); for (let i = 0; i < G.n; i++) { f.moveTo(X(G.cx[i]) + sc * .7, Y(G.cy[i])); f.arc(X(G.cx[i]), Y(G.cy[i]), sc * (G.kind === 'circle' ? 1.05 : .7), 0, 7); } f.fill(); }
    c.globalAlpha = th.light ? .92 : .78; c.drawImage(t, 0, 0); c.globalAlpha = 1;
    c.beginPath(); G.sides.forEach((s, i) => { if (!R.open[i] && !ent.has(i)) poly(c, s.pts); });
    c.strokeStyle = th.wall; c.lineWidth = Math.max(2 * DPR, sc * (th.light ? .1 : .12)); if (th.glow) { c.shadowColor = th.glow; c.shadowBlur = sc * .32; } c.stroke(); c.shadowBlur = 0;
  }
  const isz = sc * (pipes ? .5 : .66);
  for (const b of R.bars || []) { c.shadowColor = KEYC[b.color]; c.shadowBlur = sc * .5; bar(c, G.sides[b.s].pts, KEYC[b.color], sc * .28, pipes ? .7 : .96); c.shadowBlur = 0; const m = mid(G.sides[b.s].pts); c.beginPath(); c.arc(X(m[0]), Y(m[1]), sc * .1, 0, 7); c.fillStyle = '#05080f'; c.fill(); }
  for (const a of R.arrows || []) { const m = mid(G.sides[a.s].pts), dx = G.cx[a.to] - G.cx[a.from], dy = G.cy[a.to] - G.cy[a.from], l = Math.hypot(dx, dy); chevron(c, X(m[0]), Y(m[1]), dx / l, dy / l, sc * .72, th.light ? '#e0263c' : '#ffe14a'); }
  for (const ic of R.icons) {
    const x = X(G.cx[ic.cell]), y = Y(G.cy[ic.cell]);
    if (ic.t === 'trap') {
      c.beginPath(); c.arc(x, y, isz * .62, 0, 7); c.fillStyle = th.light ? 'rgba(224,38,60,.16)' : 'rgba(255,70,90,.28)'; c.fill();
      if (th.trap === 'ink' && !IMG['ansa-' + R.themeId]) { c.fillStyle = '#10142a'; c.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, rr = isz * (.3 + ((ic.cell * 7 + k * 13) % 10) / 45); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
      else glyph(c, 'ansa-' + R.themeId, th.trap, x, y, isz * 1.05);
    } else if (ic.t === 'coin') { c.beginPath(); c.arc(x, y, isz * .56, 0, 7); c.fillStyle = th.light ? 'rgba(255,190,40,.3)' : 'rgba(255,201,74,.2)'; c.fill(); glyph(c, 'kerattava-' + R.themeId, th.coin, x, y, isz * .82); }
    else if (ic.t === 'key') { c.beginPath(); c.arc(x, y, isz * .78, 0, 7); c.fillStyle = KEYC[ic.color] + '40'; c.shadowColor = KEYC[ic.color]; c.shadowBlur = sc * .5; c.fill(); c.shadowBlur = 0; drawKey(c, x, y, isz * 1.4, KEYC[ic.color]); }
    else if (ic.t === 'portal') drawPortal(c, x, y, sc * .43, ic.color);
    else if (ic.t === 'hero') { c.beginPath(); c.arc(x, y, sc * .62, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.shadowColor = '#fff'; c.shadowBlur = sc * .9; c.fill(); c.shadowBlur = 0; glyph(c, 'seikkailija', '🤠', x, y, sc * .9);
      c.font = `900 ${Math.round(sc * .5)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.lineWidth = sc * .16; c.strokeStyle = '#05080f'; c.strokeText('LÄHTÖ', x, y - sc * .68); c.fillStyle = '#fff'; c.fillText('LÄHTÖ', x, y - sc * .68); }
  }
  if (R.goal >= 0) {
    const x = X(G.cx[R.goal]), y = Y(G.cy[R.goal]), g = c.createRadialGradient(x, y, 0, x, y, sc * 1.25); g.addColorStop(0, 'rgba(255,214,90,.75)'); g.addColorStop(1, 'rgba(255,214,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, sc * 1.25, 0, 7); c.fill(); glyph(c, 'maali-' + R.themeId, th.goal, x, y, sc * (pipes ? .82 : .78));
  }
}
function paintWires(c) {
  const R = V.R, th = V.th, sc = V.sc; c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = th.light ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.28)'; c.beginPath(); c.roundRect(X(.25), Y(.2), (R.W - .5) * sc, (R.H - .35) * sc, sc * .3); c.fill();
  for (const pass of [0, 1]) for (const w of R.wires) { c.beginPath(); poly(c, w.pts); c.strokeStyle = pass ? th.wall : '#05080f'; c.lineWidth = sc * (R.cs || .6) * (pass ? .17 : .34); if (pass && th.glow) { c.shadowColor = th.glow; c.shadowBlur = sc * .12; } c.stroke(); c.shadowBlur = 0; }
  R.wires.forEach(w => { if (w.label < 0) { c.beginPath(); c.arc(X(w.pts[0][0]), Y(.62), sc * .16, 0, 7); c.fillStyle = '#5b6680'; c.fill(); c.strokeStyle = '#05080f'; c.lineWidth = sc * .05; c.stroke(); } });
  R.sockets.forEach(s => {
    const x = X(s.x), y = Y(R.H - .62);
    c.beginPath(); c.arc(x, y, sc * .3, 0, 7); c.fillStyle = '#0a0f1c'; c.fill(); c.strokeStyle = s.lamp ? '#ffd24a' : '#6b7690'; c.lineWidth = sc * .07; c.stroke();
    if (s.lamp) { const g = c.createRadialGradient(x, y, 0, x, y, sc * 1.1); g.addColorStop(0, 'rgba(255,214,90,.55)'); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, sc * 1.1, 0, 7); c.fill(); glyph(c, IMG['lamppu-pois'] ? 'lamppu-pois' : 'lamppu', '💡', x, y - sc * .05, sc * .62); }
  });
}
function lattice(o, p) { const m = o.s * .16, k = (o.s - 2 * m) / (V.R.n - 1); return [o.x + m + p[0] * k, o.y + m + p[1] * k]; }
function pathLine(c, o, pts, color, w, upto = 1) {
  const P = pts.map(p => lattice(o, p)), n = (P.length - 1) * upto;
  c.beginPath(); c.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i <= Math.floor(n); i++) c.lineTo(P[i][0], P[i][1]);
  const f = n - Math.floor(n); if (f > 0) { const a = P[Math.floor(n)], b = P[Math.floor(n) + 1]; c.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); }
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  return P;
}
function paintPanel(c, o, pts, title) {
  const th = V.th, ink = th.light ? '#1f2f6b' : '#f4f8ff';
  c.fillStyle = th.light ? 'rgba(255,255,255,.85)' : 'rgba(8,12,24,.82)'; c.strokeStyle = title ? '#ffc94a' : (th.light ? 'rgba(31,47,107,.35)' : 'rgba(255,255,255,.16)'); c.lineWidth = (title ? 3 : 1.5) * DPR;
  c.beginPath(); c.roundRect(o.x, o.y, o.s, o.s, o.s * .06); c.fill(); c.stroke();
  for (let i = 0; i < V.R.n; i++) for (let j = 0; j < V.R.n; j++) { const p = lattice(o, [i, j]); c.beginPath(); c.arc(p[0], p[1], o.s * .012, 0, 7); c.fillStyle = th.light ? 'rgba(31,47,107,.3)' : 'rgba(255,255,255,.22)'; c.fill(); }
  const w = o.s * .05; pathLine(c, o, pts, '#05080f', w * 1.5); const P = pathLine(c, o, pts, title ? '#ffc94a' : (th.light ? th.wall : th.wall), w);
  c.beginPath(); c.arc(P[0][0], P[0][1], w * 1.25, 0, 7); c.fillStyle = ink; c.fill(); c.strokeStyle = '#05080f'; c.lineWidth = w * .3; c.stroke();
  const a = P[P.length - 2], b = P[P.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  c.beginPath(); c.moveTo(b[0] + ux * w * 1.6, b[1] + uy * w * 1.6); c.lineTo(b[0] - ux * w * .6 - uy * w * 1.5, b[1] - uy * w * .6 + ux * w * 1.5); c.lineTo(b[0] - ux * w * .6 + uy * w * 1.5, b[1] - uy * w * .6 - ux * w * 1.5); c.closePath(); c.fillStyle = ink; c.fill(); c.stroke();
  if (title) { c.fillStyle = '#ffc94a'; c.font = `900 ${Math.round(o.s * .085)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(title, o.x + o.s / 2, o.y - o.s * .03); }
}
function paintMirror(c) { const R = V.R, m = V.mr; paintPanel(c, m.ref, R.ref, 'MALLI'); m.opt.forEach((o, i) => paintPanel(c, o, R.opts[i])); }

function drawBadge(c, i, now) {
  const b = V.badge[i]; if (!b) return; const st = V.mark[i], el = V.elim === i && !st;
  const live = S.phase === 'play', r = V.br * (live ? 1 + .05 * Math.sin(now / 160 + i) : 1);
  c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.fillStyle = el ? '#3a4254' : OPT[i]; c.shadowColor = st === 'ok' ? '#4dffa0' : el ? 'transparent' : OPT[i]; c.shadowBlur = st === 'ok' ? r * 1.6 : r * .7; c.fill(); c.shadowBlur = 0;
  c.lineWidth = r * (st ? .2 : .13); c.strokeStyle = st === 'ok' ? '#4dffa0' : st === 'bad' ? '#ff5a6e' : 'rgba(5,8,15,.9)'; c.stroke();
  c.fillStyle = '#06101c'; c.font = `900 ${Math.round(r * 1.22)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LET[i], b.x, b.y + r * .07);
  if (el) { c.strokeStyle = '#ff5a6e'; c.lineWidth = r * .22; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x - r, b.y - r); c.lineTo(b.x + r, b.y + r); c.stroke(); }
  if (st) { const x = b.x + r * .85, y = b.y - r * .85, q = r * .52; c.beginPath(); c.arc(x, y, q, 0, 7); c.fillStyle = st === 'ok' ? '#4dffa0' : '#ff5a6e'; c.fill(); c.strokeStyle = '#05080f'; c.lineWidth = q * .22; c.stroke();
    c.strokeStyle = '#05080f'; c.lineWidth = q * .3; c.lineCap = 'round'; c.beginPath(); if (st === 'ok') { c.moveTo(x - q * .45, y); c.lineTo(x - q * .1, y + q * .38); c.lineTo(x + q * .5, y - q * .35); } else { c.moveTo(x - q * .38, y - q * .38); c.lineTo(x + q * .38, y + q * .38); c.moveTo(x + q * .38, y - q * .38); c.lineTo(x - q * .38, y + q * .38); } c.stroke(); }
  const R = V.R;
  if (R.speeds && !b.inCell) { const k = R.speeds[i], q = r * 1.05, out = (x, y) => Math.max(0, q - x, x - (VW - q)) + Math.max(0, q - y, y - (VH - q)); let x = b.x - b.ny * r * 2.1, y = b.y + b.nx * r * 2.1; const x2 = b.x + b.ny * r * 2.1, y2 = b.y - b.nx * r * 2.1; if (out(x2, y2) < out(x, y)) { x = x2; y = y2; } x = clamp(x, q, VW - q); y = clamp(y, q, VH - q); c.beginPath(); c.arc(x, y, r * .95, 0, 7); c.fillStyle = 'rgba(5,8,15,.85)'; c.fill(); c.strokeStyle = OPT[i]; c.lineWidth = r * .1; c.stroke(); glyph(c, RACEIMG[k], RACER[k], x, y - r * .2, r * .95); c.fillStyle = '#fff'; c.font = `800 ${Math.round(r * .5)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(RACEX[k], x, y + r * .55); }
  if (V.val[i]) { // matka, aika tai saalis badgen viereen
    c.font = `900 ${Math.round(r * .78)}px ${FONT}`; const w = c.measureText(V.val[i]).width + r * .9, h = r * 1.3;
    let x = b.x + (b.inCell ? 0 : (R.mode === 'maze' ? -b.nx : 0) * r * 2.5), y = b.y + (b.inCell ? -r * 2.1 : (R.mode === 'maze' ? -b.ny : 1) * r * 2.5);
    x = clamp(x, w / 2 + 4, VW - w / 2 - 4); y = clamp(y, h / 2 + 4, VH - h / 2 - 4);
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = 'rgba(5,8,15,.9)'; c.fill(); c.strokeStyle = st === 'ok' ? '#4dffa0' : OPT[i]; c.lineWidth = 2 * DPR; c.stroke();
    c.fillStyle = st === 'ok' ? '#4dffa0' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(V.val[i], x, y + r * .05);
  }
}
function cross(c, x, y, s) { c.lineCap = 'round'; for (const [col, w] of [['#05080f', .34], ['#ff5a6e', .2]]) { c.strokeStyle = col; c.lineWidth = s * w; c.beginPath(); c.moveTo(x - s * .4, y - s * .4); c.lineTo(x + s * .4, y + s * .4); c.moveTo(x + s * .4, y - s * .4); c.lineTo(x - s * .4, y + s * .4); c.stroke(); } }

/* ---------- ratkaisun näyttö: jokainen vaihtoehto vuorollaan ---------- */
function startReveal() {
  S.phase = 'reveal'; const R = S.R, G = R.G, items = []; let t = 300;
  $('vTitle').textContent = 'Ratkaisu';
  if (R.mode === 'mirror') { R.routes.forEach((r, i) => { items.push({ i, t0: t, dur: 750, ok: r.ok }); t += 750 + 400; }); }
  else {
    const maxV = R.anim === 'race' ? Math.max(...R.routes.map(r => parseFloat(r.val.replace(',', '.')))) : 0;
    R.routes.forEach((r, i) => {
      let pts, skip = new Set();
      if (R.mode === 'wires') pts = r.pts.map(p => [X(p[0]), Y(p[1])]);
      else { pts = r.cells.map(c => [X(G.cx[c]), Y(G.cy[c])]); if (R.starts) pts.unshift([V.badge[i].x, V.badge[i].y]); (r.jumps || []).forEach(j => skip.add(j)); }
      const L = [0]; for (let k = 1; k < pts.length; k++) L[k] = L[k - 1] + (skip.has(k - 1) ? 0 : Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      const units = L[L.length - 1] / V.sc, v = r.val ? parseFloat(r.val.replace(',', '.')) : 0;
      const dur = R.anim === 'race' ? clamp(2100 * v / maxV, 900, 2100) : R.anim === 'hero' ? clamp(units * 26, 2200, 4200) : clamp(units * 24, 850, 1900);
      items.push({ i: R.anim === 'hero' ? R.correct : i, r, pts, L, skip, t0: t, dur, ok: r.ok, v, hero: R.anim === 'hero' });
      t += dur + 520;
    });
  }
  V.rev = { t0: performance.now(), items, end: t + 200, cur: -1 };
}
function revealFrame(c, now) {
  const rv = V.rev; if (!rv) return; const R = S.R, G = R.G, el = (now - rv.t0) * SP, sc = V.sc;
  for (let k = 0; k < rv.items.length; k++) {
    const it = rv.items[k]; if (el < it.t0) break;
    const p = clamp((el - it.t0) / it.dur, 0, 1), done = p >= 1, col = OPT[it.i];
    if (rv.cur < k) { rv.cur = k; sfx.trace(); }
    const dim = V.done && !it.ok ? .22 : 1;
    if (R.mode === 'mirror') {
      const o = V.mr.opt[it.i]; c.globalAlpha = .85; pathLine(c, o, R.truth[it.i], 'rgba(77,255,160,.55)', o.s * .12, p); c.globalAlpha = 1;
      if (done) { c.lineWidth = 4 * DPR; c.strokeStyle = it.ok ? '#4dffa0' : '#ff5a6e'; c.beginPath(); c.roundRect(o.x, o.y, o.s, o.s, o.s * .06); c.stroke(); }
    } else {
      const d = it.L[it.L.length - 1] * p, w = R.mode === 'wires' ? sc * (R.cs || .6) * .3 : sc * (R.render === 'pipes' ? .3 : .3);
      c.globalAlpha = dim; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [color, lw, blur] of [['#05080f', w * 1.5, 0], [V.done && it.ok ? '#4dffa0' : col, w, sc * .5]]) {
        c.beginPath(); let pen = false, hx = it.pts[0][0], hy = it.pts[0][1];
        for (let s = 1; s < it.pts.length; s++) {
          if (it.L[s - 1] >= d && s > 1) break;
          if (it.skip.has(s - 1)) { pen = false; hx = it.pts[s][0]; hy = it.pts[s][1]; continue; }
          const a = it.pts[s - 1], b = it.pts[s], seg = it.L[s] - it.L[s - 1], f = seg ? clamp((d - it.L[s - 1]) / seg, 0, 1) : 1;
          if (!pen) { c.moveTo(a[0], a[1]); pen = true; }
          hx = a[0] + (b[0] - a[0]) * f; hy = a[1] + (b[1] - a[1]) * f; c.lineTo(hx, hy);
        }
        c.strokeStyle = color; c.lineWidth = lw; c.shadowColor = color; c.shadowBlur = blur; c.stroke(); c.shadowBlur = 0; it.hx = hx; it.hy = hy;
      }
      if (!done) { c.beginPath(); c.arc(it.hx, it.hy, w * .95, 0, 7); c.fillStyle = '#fff'; c.shadowColor = col; c.shadowBlur = sc * .8; c.fill(); c.shadowBlur = 0;
        if (R.speeds) glyph(c, RACEIMG[R.speeds[it.i]], RACER[R.speeds[it.i]], it.hx, it.hy - sc * .2, sc * 1.15); else if (it.hero) glyph(c, 'seikkailija', '🤠', it.hx, it.hy, sc * 1.1); }
      c.globalAlpha = 1;
      // juokseva lukema
      if (R.kind === 'shortest') V.val[it.i] = fi(it.v * p).replace(',0', '') + (done ? '' : '…');
      else if (R.kind === 'race') V.val[it.i] = fi(it.v * p) + ' s';
      else if (R.kind === 'coins') { let n = 0; const upto = Math.floor((it.r.cells.length) * p); for (let q = 0; q < upto; q++) if (it.r.count[q]) n++; if (n !== it.n) { it.n = n; if (!done) sfx.coin(); } V.val[it.i] = n + ' kpl'; }
      if (it.hero && !done) { const seg = it.L.findIndex(l => l > d) - 1; if (it.skip.has(seg - 1) && it.warp !== seg) { it.warp = seg; sfx.warp(); } }
      if (done && it.r.fail) { const f = it.r.fail; let x, y;
        if (f.cell != null) { x = X(G.cx[f.cell]); y = Y(G.cy[f.cell]); } else { const m = mid(G.sides[f.s].pts); x = X(m[0]); y = Y(m[1]); if (f.t === 'wall') { c.beginPath(); poly(c, G.sides[f.s].pts); c.strokeStyle = '#ff5a6e'; c.lineWidth = sc * .2; c.shadowColor = '#ff5a6e'; c.shadowBlur = sc * .5; c.stroke(); c.shadowBlur = 0; } }
        c.globalAlpha = dim; cross(c, x, y, sc * .9); c.globalAlpha = 1; }
      if (done && R.mode === 'wires' && !it.ok) { c.globalAlpha = dim; cross(c, it.hx, it.hy + sc * .35, sc * .7); c.globalAlpha = 1; }
    }
    if (done && !it.fin) { it.fin = true; if (!it.hero && R.anim !== 'race' && R.kind !== 'coins') { V.mark[it.i] = it.ok ? 'ok' : 'bad'; it.ok ? sfx.ok() : sfx.bad(); } else if (it.hero) { V.mark[it.i] = 'ok'; sfx.ok(); } else sfx.pop(); }
  }
  if (V.done && R.mode === 'wires') { const s = R.sockets.find(s => s.lit), x = X(s.x), y = Y(R.H - .62), g = c.createRadialGradient(x, y, 0, x, y, sc * 1.6); g.addColorStop(0, 'rgba(255,224,110,.8)'); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, sc * 1.6, 0, 7); c.fill(); glyph(c, 'lamppu', '💡', x, y - sc * .05, sc * .72); }
  if (el >= rv.end && !V.done) { V.done = true; for (let i = 0; i < 4; i++) V.mark[i] = i === R.correct ? 'ok' : 'bad'; sfx.win(); verdict(); }
}
function fogFrame(c, now) {
  if (V.fogA <= 0) return; if (S.phase !== 'play' && S.phase !== 'intro') V.fogA = Math.max(0, V.fogA - .03);
  const f = V.fog.getContext('2d'), R = V.R, t = (now - V.t0) / 1000 * SP; f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, VW, VH);
  f.fillStyle = V.th.light ? '#cfd3da' : '#04060c'; f.fillRect(0, 0, VW, VH); f.globalCompositeOperation = 'destination-out';
  const w = R.mode === 'maze' ? R.G.W * V.sc : VW * .9, h = R.mode === 'maze' ? R.G.H * V.sc : VH * .85, rad = Math.min(w, h) * (R.tier ? .23 : .27);
  for (const l of V.lights) { const x = VW / 2 + w * .46 * Math.sin(t * l.wx + l.px), y = VH / 2 + h * .44 * Math.sin(t * l.wy + l.py), g = f.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.65, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.beginPath(); f.arc(x, y, rad, 0, 7); f.fill(); }
  c.globalAlpha = V.fogA * .985; c.drawImage(V.fog, 0, 0); c.globalAlpha = 1;
  if (R.mode === 'maze' && R.goal >= 0) { c.globalAlpha = V.fogA; glyph(c, 'maali-' + R.themeId, V.th.goal, X(R.G.cx[R.goal]), Y(R.G.cy[R.goal]), V.sc * .8); c.globalAlpha = 1; }
}
function goalSpots() { // kohteet, joihin katse pitää saada heti kierroksen alussa
  const R = V.R, sc = V.sc;
  if (R.mode === 'maze') {
    if (R.goal >= 0) return [{ x: X(R.G.cx[R.goal]), y: Y(R.G.cy[R.goal]), r: sc * .9, t: 'MAALI' }];
    const h = (R.icons || []).find(i => i.t === 'hero'); return h ? [{ x: X(R.G.cx[h.cell]), y: Y(R.G.cy[h.cell]), r: sc * .95, t: '' }] : [];
  }
  if (R.mode === 'wires') return R.sockets.filter(s => s.lamp).map(s => ({ x: X(s.x), y: Y(R.H - .62), r: sc * .5, t: '' }));
  return [];
}
function goalRing(c, x, y, r, w, a) {
  c.globalAlpha = clamp(a, 0, 1); c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = 'rgba(5,8,15,.85)'; c.lineWidth = w * 1.9; c.stroke();
  c.strokeStyle = '#ffd24a'; c.shadowColor = '#ffd24a'; c.shadowBlur = w * 2.5; c.lineWidth = w; c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1;
}
function goalFrame(c, now) { // alussa renkaat supistuvat maaliin ja muu kartta himmenee hetkeksi, sen jälkeen maalin ympärillä sykkii rengas
  if (S.phase !== 'play') return; const spots = goalSpots(); if (!spots.length) return;
  const t = (now - V.t0) / 1000 * SP, sc = V.sc, far = Math.min(VW, VH) * .45;
  c.save(); c.lineCap = 'round';
  if (t < 1.3 && spots.length === 1) {
    const s = spots[0], a = .58 * Math.min(1, (1.3 - t) / .45) * Math.min(1, t / .12), g = c.createRadialGradient(s.x, s.y, s.r * 1.6, s.x, s.y, s.r * 5.5);
    g.addColorStop(0, 'rgba(3,5,10,0)'); g.addColorStop(1, `rgba(3,5,10,${a})`); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  }
  for (const s of spots) {
    for (let j = 0; j < 3; j++) { const u = (t - j * .26) / .85; if (u <= 0 || u >= 1) continue; const e = 1 - Math.pow(1 - u, 3); goalRing(c, s.x, s.y, s.r + far * (1 - e), sc * (.09 + .1 * e), Math.min(1, u / .12) * (u > .85 ? (1 - u) / .15 : 1)); }
    const on = clamp((t - .85) / .35, 0, 1);
    if (on > 0) { goalRing(c, s.x, s.y, s.r * (1 + .07 * Math.sin(t * 5.5)), sc * .1, on); if (t > 1.5) { const p = (t - 1.5) % 2.2 / 2.2; goalRing(c, s.x, s.y, s.r * (1 + 1.4 * p), sc * .06, (1 - p) * .75); } }
    if (s.t && t < 3.4) {
      const a = Math.min(1, t / .2) * clamp((3.4 - t) / .5, 0, 1), pop = t < .35 ? 1 + .35 * (1 - t / .35) : 1, fs = Math.round(sc * .6 * pop);
      c.font = `900 italic ${fs}px ${FONT}`; const w = c.measureText(s.t).width + fs * .9, h = fs * 1.45;
      let y = s.y - s.r - h * .95; if (y < h * .7) y = s.y + s.r + h * .95; const x = clamp(s.x, w / 2 + 6, VW - w / 2 - 6);
      c.globalAlpha = a; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = '#ffd24a'; c.shadowColor = '#ffd24a'; c.shadowBlur = fs * .6; c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#06101c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.t, x, y + fs * .05); c.globalAlpha = 1;
    }
  }
  c.restore();
}
function gatesFrame(c) {
  const R = V.R; if (!R.gates) return; const G = R.G, sc = V.sc;
  for (const g of R.gates) {
    const target = g.st[V.gatePh] ? 1 : 0; g.f += (target - g.f) * .16; const open = 1 - g.f, pts = G.sides[g.s].pts, k = R.render === 'pipes' ? .7 : .96, m = mid(pts), P = pts.map(q => [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]);
    c.lineCap = 'round';
    for (const [col, w] of [['#05080f', sc * .32], ['#ff9a3c', sc * .2]]) { c.strokeStyle = col; c.lineWidth = w; c.shadowColor = '#ff9a3c'; c.shadowBlur = col === '#ff9a3c' ? sc * .4 : 0;
      c.beginPath(); partial(c, P, 0, .5 - open * .36); c.stroke(); c.beginPath(); partial(c, P, .5 + open * .36, 1); c.stroke(); }
    c.shadowBlur = 0;
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!V.R || !VW || $('play').classList.contains('hidden')) return;
  tick(now);
  cx.clearRect(0, 0, VW, VH);
  if (V.hide) { cx.drawImage(V.bgc, 0, 0); return; }
  cx.drawImage(V.stat, 0, 0);
  gatesFrame(cx); fogFrame(cx, now); goalFrame(cx, now); revealFrame(cx, now);
  for (let i = 0; i < 4; i++) drawBadge(cx, i, now);
}
requestAnimationFrame(frame);

/* ---------- tulos ja juojat ---------- */
function verdict() {
  S.phase = 'verdict'; const R = S.R, c = R.correct, A = [...S.ans.values()], right = A.filter(a => a.pick === c), wrong = A.filter(a => a.pick !== c), mul = R.final ? 2 : 1;
  document.querySelectorAll('#groups .grp').forEach(g => { const i = g.dataset.i; g.classList.add(i === String(c) ? 'win' : 'lose'); });
  const rows = [], D = [];
  for (const a of A) {
    const p = S.players.get(a.user), ok = a.pick === c, pts = ok ? (100 + Math.round(50 * clamp(1 - a.t / TIME, 0, 1))) * mul : 0;
    p.pts += pts; if (ok) { p.ok++; p.streak++; p.best = Math.max(p.best, p.streak); } else { p.bad++; p.streak = 0; D.push({ user: a.user, name: a.name, pick: a.pick, n: mul, host: a.host, why: 'vastasi ' + LET[a.pick] }); }
    rows.push({ name: a.name, p: pts, d: 0, a: 1, c: ok ? 1 : 0, user: a.user });
  }
  for (const p of S.miss || []) { p.streak = 0; D.push({ user: p.user, name: p.name, pick: -1, n: mul, host: p.host, why: 'ei ehtinyt' }); rows.push({ name: p.name, p: 0, d: 0, a: 0, c: 0, user: p.user }); }
  // juontajan bonusjuoma: juontaja oikein ja alle viidennes katsojista oikein → yksi väärin vastannut katsoja saa lisäjuoman
  const viewers = A.filter(a => !a.host), vr = viewers.filter(a => a.pick === c).length, hostOk = A.some(a => a.host && a.pick === c); let bonus = null;
  if (hostOk && viewers.length >= 3 && vr / viewers.length < .2) { const pool = D.filter(d => !d.host && d.pick >= 0); if (pool.length) { bonus = pick(pool); bonus.n++; bonus.bonus = true; } }
  for (const d of D) { const r = rows.find(r => r.user === d.user); r.d = d.n; S.players.get(d.user).drinks += d.n; }
  record(rows); S.drinkers = D;
  S.lowStreak = A.length >= 3 && right.length / A.length < .2 ? S.lowStreak + 1 : 0;
  const fast = right[0], ty = R.kind, info = ty === 'shortest' ? ` Matka ${R.routes[c].val}.` : ty === 'race' ? ` Aika ${R.routes[c].val}.` : ty === 'coins' ? ` Saalis ${R.routes[c].val} kpl.` : '';
  const v = $('verdict'); v.classList.remove('hidden');
  v.innerHTML = `<div class="big">Oikea vastaus: ${LET[c]}</div>${info ? `<div>${info}</div>` : ''}<div>Oikein <b>${right.length}/${A.length}</b>${fast ? ` · nopein <b>${esc(fast.name)}</b> ${fi(fast.t)} s` : ''}</div>` +
    `<div>${D.length ? `Juomaan <b>${D.length}</b>${R.final ? ' · tuplat' : ''}` : A.length ? 'Kukaan ei juo!' : 'Kukaan ei vastannut.'}</div>${bonus ? `<div class="bonus">🎁 Juontajan bonusjuoma: ${esc(bonus.name)}</div>` : ''}`;
  nextBtn(D.length ? 'Juomapöytään' : S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros', 7000); // JOUHEVA
}

/* ---------- juomapöytä ---------- */
/* kuvallinen baaripöytä: sama Baari-70-pöytä kuin Biisivisassa (joma-baari.js); oma !juoma lasissa, muille kiertävät juomat */
let pub = null;
function drawSeats(anim, onShown) {
  pub ??= JomaBaari.create($('seats'), { bare: true });
  const people = S.drinkers.map(d => ({ id: d.user, name: d.name, why: d.why, done: d.done, f: d.f, host: d.host, n: d.n,
    token: d.pick >= 0 ? LET[d.pick] : '⏱', tokBg: d.pick >= 0 ? OPT[d.pick] : '#7b869c', drink: Picks.find(d.user)?.d || '' }));
  if (anim) pub.set(people, { round: S.round, onShown }); else pub.update(people);
}
function feed(html, rec) { const d = document.createElement('div'); if (rec) d.className = 'rec'; d.innerHTML = html; $('feed').append(d); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
function toBar() {
  S.phase = 'bar'; show('bar'); const R = S.R, D = S.drinkers; $('feed').innerHTML = ''; $('clock').classList.add('hidden'); S.drinkStart = 0; $('count').textContent = ''; drawSabo();
  $('barKick').textContent = `Kierros ${S.round + 1}/${ROUNDS} · oikea vastaus ${LET[R.correct]}`;
  $('barTitle').textContent = R.final ? 'Tuplafinaali: väärästä kaksi juomaa' : 'Väärin vastanneet juovat';
  $('allok').classList.add('hidden');
  nextBtn(S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros');
  // juominen (ja !juotu-kuittaukset) alkaa vasta, kun kaikki pöydät on esitelty: sitten lähtölaskenta 3-2-1-KIPPIS!
  $('barSub').innerHTML = 'Juojat esitellään · juominen alkaa lähtölaskennan jälkeen';
  const tok = S.barTok = (S.barTok || 0) + 1;
  drawSeats(true, () => { if (S.phase !== 'bar' || S.barTok !== tok) return; $('barSub').innerHTML = 'Kirjoita chattiin <code>!juotu</code>, kun lasi on tyhjä'; count(); });
  const steps = ['3', '2', '1', 'KIPPIS!'], t = 0;
  const count = () => steps.forEach((s, i) => later(() => { const c = $('count'); c.textContent = s; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); if (i < 3) sfx.count(); else { sfx.kippis(); S.drinkStart = performance.now(); $('clock').classList.remove('hidden'); clock(); } }, t + i * 850));
}
function clock() { if (S.phase !== 'bar' || !S.drinkStart) return; if (S.drinkers.every(d => d.done)) return; $('clock').textContent = fi((performance.now() - S.drinkStart) / 1000) + ' s'; requestAnimationFrame(clock); }
setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s KIPPIS!-merkin jälkeen (ei aikaa, ei ennätystä)
  if (S.phase !== 'bar' || !S.drinkStart || performance.now() - S.drinkStart < 2000 / SP || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); feed(`🍻 <b>${esc(d.name)}</b>: etuajassa tullut kuittaus merkitty juoduksi`); } });
  drawSeats(false); if (S.drinkers.every(x => x.done)) feed('✅ Kaikki lasit tyhjinä. Hyvin juotu!');
}, 400);
function drank(user) {
  const d = S.drinkers.find(x => x.user === user && !x.done); if (!d) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');
  if (S.phase !== 'bar') return JNO('ei juomisvaihe nyt (' + S.phase + ')');
  if (!S.drinkStart || performance.now() - S.drinkStart < 2000 / SP) { // ennen KIPPIS!-merkkiä: kuittaus odottaa, ei hukata
    if (d.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua');
    d.pend = true; JOK('kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa');
    return feed(`⏳ <b>${esc(d.name)}</b>: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu.`);
  }
  d.done = true; d.f = Math.round((performance.now() - S.drinkStart) / 100) / 10; sfx.drink(); JOK('juomakuittaus ✓ aika ' + d.f + ' s');
  const rec = recordKip(d.name, d.f); if (d.f < S.fastest.f) S.fastest = { name: d.name, f: d.f };
  feed(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}<b>${esc(d.name)}</b> joi ${fi(d.f)} sekunnissa`, rec);
  drawSeats(false);
  if (S.drinkers.every(x => x.done)) feed('✅ Kaikki lasit tyhjinä. Hyvin juotu!');
}

/* ---------- loppu: erityismaininnat ja kaikkien aikojen listat ---------- */
let spotT = 0;
function toEnd() {
  S.phase = 'end'; show('end'); nextBtn('Uusi peli'); $('roundTag').textContent = ''; sfx.win();
  const P = [...S.players.values()], top = (f, min = 1) => { const s = P.filter(p => f(p) >= min).sort((a, b) => f(b) - f(a)); return s[0]; };
  const best = top(p => p.pts), drunk = top(p => p.drinks), streak = top(p => p.best, 2), lost = top(p => p.bad, 2);
  const aw = [['🧭', 'Paras suunnistaja', best && best.name, best && `${best.pts} pistettä · ${best.ok} oikein`], ['🍺', 'Eniten juonut', drunk && drunk.name, drunk && `${drunk.drinks} juomaa`], ['⚡', 'Nopein party drinker', S.fastest.name, S.fastest.name && `${fi(S.fastest.f)} sekuntia`], ['🔥', 'Pisin putki', streak && streak.name, streak && `${streak.best} oikein peräkkäin`], ['🌀', 'Eksynein', lost && lost.name, lost && `${lost.bad} kertaa harhassa`]].filter(a => a[2]).slice(0, 4);
  $('awards').innerHTML = aw.length ? aw.map((a, i) => `<div class="card award" style="animation-delay:${i * .15}s"><div class="ic">${a[0]}</div><h3>${a[1]}</h3><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>`).join('') : '<div class="card award" style="grid-column:1/-1"><b>Kukaan ei vastannut tällä kertaa</b></div>';
  const c = db()[chKey()] || {}, list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  const game = P.filter(p => p.pts).sort((a, b) => b.pts - a.pts).slice(0, 8);
  const all = Object.entries(c.games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 8);
  const drinks = Object.entries(c.all || {}).filter(([, v]) => v.d).sort((a, b) => b[1].d - a[1].d).slice(0, 4), fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 4);
  $('boards').innerHTML = `<div class="card board"><h3>Tämän pelin suunnistajat</h3>${list(game, p => `<li>${esc(p.name)} <b>${p.pts}</b></li>`, 'Ei pisteitä.')}</div>` +
    `<div class="card board"><h3>Labyrintin kaikkien aikojen tietäjät</h3>${list(all, ([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`, 'Ei vielä tuloksia.')}</div>` +
    `<div class="card board"><h3>Nopeimmat juojat · kaikki pelit</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${fi(v.f)} s</b></li>`, 'Ei vielä aikoja.')}<h3 style="margin-top:12px">Eniten juoneet · kaikki pelit</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${v.d}</b></li>`, 'Ei vielä juomia.')}</div>`;
  let k = 0; clearInterval(spotT); const B = [...document.querySelectorAll('.board')]; const spot = () => B.forEach((b, i) => b.classList.toggle('spot', i === k % B.length)); spot();
  spotT = setInterval(() => { if (S.phase !== 'end') return clearInterval(spotT); k++; spot(); }, 9000); // taustakierto, jos peli jää auki
}

/* ---------- juontaja ---------- */
function advance() {
  clearTimeout(autoT);
  switch (S.phase) {
    case 'lobby': startGame(); break;
    case 'verdict': if (S.drinkers.length) toBar(); else nextRound(); break;
    case 'bar': nextRound(); break;
    case 'end': toLobby(); break;
  }
}
$('next').onclick = advance;
let armed = ''; const arm = (k, l, ms) => { if (armed === k) return; nextBtn(l, ms); armed = k; };
setInterval(() => { // JOUHEVA: juomapöytä jatkuu itsestään, kun kaikki ovat juoneet (tai aika loppui)
  if (S.phase !== 'bar') { armed = ''; return; }
  const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros';
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
  if (performance.now() - S.drinkStart > 45000 / SP) arm(k + 't', lbl, 4000);
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'range' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else advance(); return; }
  // juontaja vastaa näppäimillä 1–4 (myös 5–8 tai A–D); vastaus kirjautuu kanavan omalla nimellä kuten chatista
  if (S.phase === 'play' && !e.repeat && S.channel) {
    const np = /^Numpad([1-8])$/.exec(e.code || ''), k = np ? np[1] : e.key.toLowerCase(), n = /^[1-8]$/.test(k) ? (+k - 1) % 4 : k.length === 1 ? 'abcd'.indexOf(k) : -1;
    if (n >= 0) { e.preventDefault(); answer(S.channel, S.seen.get(S.channel) || S.channel, n); hostKey(n); }
  }
});
function hostKey(n) { const el = $('hostPick'); el.innerHTML = `Juontajan vastaus <b class="o${n}">${LET[n]}</b>`; el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop'); }
if (TEST) window.LB = { chat: (u, t, id) => onChat(u.toLowerCase(), u, t, id || ''), S, V, advance, connect, TYPES, THEMES, toBar };
/* Valikkonappi: kesken olevasta pelistä varmistus, viimeksi käytetty kanava valmiiksi kenttään */
if (window.JomaNav) {
  JomaNav.busy = () => !['connect', 'lobby', 'end'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (TEST && QS.get('kanava')) { $('channel').value = QS.get('kanava'); }
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect }; // vain ?debug: chat-lokin testit
})();
