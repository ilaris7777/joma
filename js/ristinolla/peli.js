(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
const GAME_ID = 'ristinolla', N = 20, WIN = 5, MAX_WARN = 3;
const COLS = 'abcdefghijklmnopqrst';
const BET_PAIRS = [[3, 4], [1, 2]]; // vuorottelu 1/2 ja 3/4, ensimmäinen ottelu saa 1/2
const TEST = /[?&]testi\b/.test(location.search);
const PREF_KEY = 'ristinolla_asetukset';

const S = {
  channel: '', phase: 'connect', players: new Map(), order: [], rounds: [], cur: null,
  bets: new Map(), betEnd: 0, board: null, turn: 0, moves: 0, turnEnd: 0, line: null,
  drinkers: [], drinkStart: 0, drinks: {}, betStats: new Map(), timers: [], game: {}, juomat: new Map()
};
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };
const later = (f, ms) => S.timers.push(setTimeout(f, ms));

/* ---------- asetukset ---------- */
try { const p = JSON.parse(localStorage.getItem(PREF_KEY)) || {}; if (p.v >= 2) { if (p.turn) $('setTurn').value = p.turn; if (p.bet) $('setBet').value = p.bet; } /* v2: oletusajat nostettu 25 s:iin striimiviiveen takia */ if (p.betDrink === false) $('setBetDrink').checked = false; } catch {}
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify({ v: 2, turn: $('setTurn').value, bet: $('setBet').value, betDrink: $('setBetDrink').checked })); } catch {} };
['setTurn', 'setBet', 'setBetDrink'].forEach(id => $(id).onchange = savePrefs);
const turnSec = () => +$('setTurn').value, betSec = () => +$('setBet').value;

/* ---------- ääni ---------- */
const VKEY = 'joma_aanenvoimakkuus';
$('vol').value = localStorage.getItem(VKEY) ?? 70;
$('vol').oninput = () => localStorage.setItem(VKEY, $('vol').value);
let ac = null;
function beep(f = 660, d = .12, type = 'sine', g = .18, when = 0) {
  try {
    ac ??= new AudioContext(); const v = $('vol').value / 100 * g; if (!v) return;
    const o = ac.createOscillator(), gn = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.value = f; gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch {}
}
const sfx = {
  join: () => { beep(520, .1); beep(780, .14, 'sine', .18, .08); },
  move: x => beep(x ? 440 : 330, .09, 'triangle', .22),
  tick: () => beep(1200, .04, 'square', .05),
  warn: () => { beep(220, .25, 'sawtooth', .12); beep(180, .3, 'sawtooth', .12, .2); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, .25, 'triangle', .2, i * .12)),
  drink: () => beep(880, .08, 'sine', .15)
};

/* ---------- tilastot (yhteiset juomat kaikille peleille) ---------- */
const KEY = 'juomapelit_v1';
const db = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = d[chKey()] ??= { all: {}, nights: {}, played: [] }; c.games ??= {}; c.games[GAME_ID] ??= { all: {} }; return c; }

/* !juoma-valinnat yhteiset kaikkien Joman pelien kanssa: juomapelit_v1 → kanava → picks (16 h), avaimena Twitchin käyttäjä-id */
const UIDS = new Map(); // login → Twitchin pysyvä käyttäjä-id
S.juomat = {
  _c: null, _t: 0,
  all() { if (performance.now() - this._t > 700) { this._c = chanDb(db()).picks || {}; this._t = performance.now(); } return this._c; },
  find(u) { const c = this.all(), now = Date.now(), ok = p => p && p.d && now - (p.t || 0) < 16 * 3600e3;
    const k = UIDS.get(u); if (k && ok(c[k])) return c[k]; if (ok(c[u])) return c[u];
    return Object.values(c).find(p => ok(p) && String(p.u || p.n || '').toLowerCase() === u) || null; },
  get(u) { return this.find(u)?.d || ''; },
  set(u, v, name) { const d = db(), c = chanDb(d); c.picks ??= {}; const k = UIDS.get(u) || u;
    for (const [id, p] of Object.entries(c.picks)) if (id !== k && String(p?.u || '').toLowerCase() === u) delete c.picks[id];
    c.picks[k] = { n: name || u, u, d: v.charAt(0).toUpperCase() + v.slice(1), t: Date.now() }; dbSave(d); this._t = 0; },
  delete(u) { const d = db(), c = chanDb(d); if (!c.picks) return; const k = UIDS.get(u) || u; delete c.picks[k];
    for (const [id, p] of Object.entries(c.picks)) if (String(p?.u || p?.n || '').toLowerCase() === u) delete c.picks[id]; dbSave(d); this._t = 0; }
};
function record(rows) { // rows: [{name,p,d,a,c}] p = pisteet, d = juomat, a = veikkauksia, c = oikein
  const d = db(); const c = chanDb(d); const n = c.nights[night()] ??= {}; const gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  window.JomaKausi?.lisaa(c, GAME_ID, rows); // kauden liigapisteet (js/yhteiset/kausi.js)
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(); const c = chanDb(d); const n = c.nights[night()] ??= {};
  const best = Math.min(...Object.values(c.all).map(v => v.f || Infinity));
  for (const b of [S.game, c.all, n]) { const x = b[name] ??= { p: 0, d: 0, a: 0 }; x.k = (x.k || 0) + 1; if (f != null && (!x.f || f < x.f)) x.f = f; }
  dbSave(d);
  const rec = best < Infinity && f < best; if (rec) window.JomaKooste?.ennatys(name, f); // illan kooste
  return rec;
}
function recordWin(name) { const d = db(); const c = chanDb(d); const w = c.games[GAME_ID].wins ??= {}; w[name] = (w[name] || 0) + 1; window.JomaKausi?.lisaa(c, GAME_ID, [{ name, lp: 10 }]); dbSave(d); }

/* ---------- näkymät ---------- */
const SECTIONS = ['connect', 'lobby', 'bracket', 'bet', 'play', 'result', 'end'];
function show(id) { SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); }
let autoT = 0, armed = '';
function nextBtn(label, auto) { // JOUHEVA: auto = ms, jonka jälkeen etenee itsestään (välilyönti heti)
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); armed = ''; bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstChild.textContent = label + ' ';
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(advance, auto); }
}
function arm(key, label, ms) { if (armed === key) return; nextBtn(label, ms); armed = key; }
function toast(html, ms = 2600) { const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 4) $('toast').firstChild.remove(); }
function setRing(el, left, total) {
  const c = el.querySelector('.fg'), L = 2 * Math.PI * 44; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - Math.max(0, left) / total);
  el.querySelector('span').textContent = Math.max(0, Math.ceil(left)); el.classList.toggle('low', left <= 5);
}

/* ---------- chat ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; connect(); };
$('go').onclick = () => connect();
$('modes').onclick = e => { const b = e.target.closest('.mode'); if (b && b.dataset.m === 'megaruksi') location.href = 'megaruksi.html' + ($('channel').value.trim() ? '?kanava=' + encodeURIComponent($('channel').value.trim()) : '') + (TEST ? ($('channel').value.trim() ? '&' : '?') + 'testi' : ''); };
$('channel').onkeydown = e => { if (e.key === 'Enter') connect(); };
let ws = null, wsRetry = 0;
function status(t, on) { $('status').textContent = t; $('status').classList.toggle('on', !!on); }
function connect() {
  const ch = JomaChat.parse($('channel').value);
  if (!ch) { $('channel').focus(); return; }
  $('channel').value = ch; S.channel = ch; clearTimeout(wsRetry); savePrefs(); window.JomaNav?.setChannel(ch);
  if (ws) { ws.onclose = null; ws.close(); ws = null; }
  if (S.phase === 'connect') toLobby();
  if (TEST) { status('Testi #' + ch, true); return; }
  status('Yhdistetään kanavaan #' + ch + '…');
  ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });
}

// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  if (uid) UIDS.set(user, uid);
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(), t = raw.toLowerCase();
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.{1,60}))?$/i);
  if (dm) { const v = (dm[1] || '').trim(); if (!v) return JNO('!juoma ilman juoman nimeä'); if (/^(?:pois|reset|auto)$/i.test(v)) S.juomat.delete(user); else S.juomat.set(user, v, name); return JOK('!juoma ' + v); }
  if (/(?:^|[\s!.,:;])(?:juotu|juottu|juotiin|kippis|skål|skaal|skool|done|tyhjä|tyhja|cheers)(?![a-zåäö])|^[🍺🍻\s]+$/iu.test(raw)) { return drank(user, name); }
  if (S.phase === 'lobby') {
    if (/^!(?:pelaa|join)(?![a-zåäö])/i.test(raw)) { JOK('!pelaa'); return join(user, name); }
    if (/^!pois(?![a-zåäö])/i.test(raw)) { JOK('!pois'); return leave(user); }
    return window.JomaChat?.mark?.('– tavallinen chattiviesti (aulassa komennot !pelaa, !pois, !juoma)');
  }
  if (/^!(?:pelaa|join)(?![a-zåäö])/i.test(raw) && !S.players.has(user) && S.phase !== 'connect') { JNO('turnaus on jo alkanut'); return toast(`${esc(name)}: turnaus on jo alkanut, seuraavaan pääsee mukaan`); }
  if (S.phase === 'bet') {
    const m = t.match(/^!?(\d)(?!\d)/); // Twitch estää saman viestin kahdesti putkeen: numerot vaihtuvat otteluittain
    if (!m || !S.cur) return JNO('veikkauksessa vain numero');
    const pick = S.betPair.indexOf(+m[1]); if (pick < 0) return JNO('numero ' + m[1] + ' ei ole tämän ottelun veikkausnumero (' + S.betPair.join('/') + ')');
    if (user === S.cur.a || user === S.cur.b) return JNO('ottelija ei veikkaa omaa otteluaan'); // ottelijat eivät veikkaa omaa otteluaan
    S.bets.set(user, { name, pick }); drawBets(); return JOK('veikkaus ' + m[1]);
  }
  if (S.phase === 'play') {
    const who = [S.cur.a, S.cur.b][S.turn]; if (user !== who) return JNO(S.cur.a === user || S.cur.b === user ? 'ei ole sinun vuorosi' : 'ei pelaa tätä ottelua');
    const mv = parseMove(t); if (!mv) return JNO('ei ruutu (esim. c3)');
    JOK('siirto ' + COLS[mv[0]] + (mv[1] + 1)); tryMove(mv[0], mv[1]);
  }
}
function parseMove(t) {
  let m = t.match(/^([a-t])\s*[-:]?\s*(\d{1,2})$/) || t.match(/^(\d{1,2})\s*[-:]?\s*([a-t])$/);
  if (!m) return null;
  const [l, n] = /\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
  const x = COLS.indexOf(l), y = +n - 1;
  return x >= 0 && y >= 0 && y < N ? [x, y] : null;
}

/* ---------- aula ---------- */
function toLobby() { window.JomaKooste?.piilota(); S.phase = 'lobby'; show('lobby'); drawLobby(); nextBtn('Aloita turnaus'); }
function join(user, name) {
  if (S.players.has(user)) return;
  S.players.set(user, { id: user, name, warn: 0, out: false, lost: false, w: 0 }); S.order.push(user);
  sfx.join(); drawLobby(true);
}
function leave(user) { if (!S.players.delete(user)) return; S.order = S.order.filter(u => u !== user); drawLobby(); }
function drawLobby(anim) {
  const n = S.order.length;
  $('pcount').textContent = n === 0 ? 'Ei vielä pelaajia. Turnaus tarvitsee vähintään kaksi.' : n === 1 ? '1 pelaaja. Tarvitaan vielä yksi.' : `${n} pelaajaa mukana. Juontaja aloittaa, kun kaikki ovat ilmoittautuneet.`;
  $('plist').innerHTML = S.order.map((u, i) => `<span class="pchip" style="${anim && i === n - 1 ? '' : 'animation:none'}">${esc(S.players.get(u).name)}</span>`).join('');
  $('next').disabled = n < 2;
}

/* ---------- kaavio ---------- */
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function buildBracket() {
  const p = shuffle([...S.order]); let size = 1; while (size < p.length) size *= 2;
  const byes = size - p.length, first = [];
  for (let i = 0; i < size / 2; i++) first.push(i < byes ? { a: p.shift(), b: null } : { a: p.shift(), b: p.shift() });
  shuffle(first);
  S.rounds = [first];
  for (let n = size / 4; n >= 1; n /= 2) S.rounds.push(Array.from({ length: n }, () => ({ a: undefined, b: undefined })));
  S.rounds.forEach((r, ri) => r.forEach((m, i) => { m.r = ri; m.i = i; m.w = undefined; }));
  settle();
}
const gone = id => id === null || (id !== undefined && S.players.get(id)?.out);
function place(m) { // voittaja seuraavan kierroksen paikalle
  const nr = S.rounds[m.r + 1]; if (!nr) return;
  const t = nr[m.i >> 1]; if (m.i % 2 === 0) t.a = m.w; else t.b = m.w;
}
function settle() { // ohitukset: tyhjä paikka tai pudonnut pelaaja → vastustaja etenee
  let ch = true;
  while (ch) {
    ch = false;
    for (const r of S.rounds) for (const m of r) {
      if (m.w !== undefined || m.a === undefined || m.b === undefined) continue;
      const ga = gone(m.a), gb = gone(m.b);
      if (ga || gb) { m.w = ga && gb ? null : ga ? m.b : m.a; m.walk = true; place(m); ch = true; }
    }
  }
}
function nextMatch() { for (const r of S.rounds) for (const m of r) if (m.w === undefined && m.a !== undefined && m.b !== undefined) return m; return null; }
function upcoming(after) { let seen = false; for (const r of S.rounds) for (const m of r) { if (m === after) { seen = true; continue; } if (seen && m.w === undefined && m.a && m.b && !gone(m.a) && !gone(m.b)) return m; } return null; }
function roundName(ri) { const left = S.rounds.length - ri; return left === 1 ? 'Finaali' : left === 2 ? 'Välierät' : left === 3 ? 'Puolivälierät' : `Kierros ${ri + 1}`; }
const pname = id => id ? S.players.get(id)?.name || id : '';

function drawTree(cur, soon) {
  const rows = S.rounds[0].length, fs = rows > 8 ? 12 : rows > 4 ? 14 : 17;
  const per = Math.max(1, Math.floor(($('tree').clientHeight - 30) / 48)); // isossa kaaviossa kierros jaetaan alasarakkeisiin, ettei mikään leikkaudu
  $('tree').innerHTML = S.rounds.map((r, ri) => { const c = Math.ceil(r.length / per); return `<div class="round"${c > 1 ? ` style="flex:${c};max-width:${250 * c}px"` : ''}><h4>${roundName(ri)}</h4><div class="ms${c > 1 ? ' multi' : ''}"${c > 1 ? ` style="--cols:${c};--rr:${Math.ceil(r.length / c)}"` : ''}>${r.map(m => {
    const cell = id => {
      if (id === null) return `<div class="bye">vapaa</div>`;
      if (id === undefined) return `<div class="tbd">–</div>`;
      const p = S.players.get(id), cls = m.w === undefined ? (p.out ? 'l' : '') : m.w === id ? 'w' : 'l';
      return `<div class="${cls}">${esc(p.name)}${p.warn ? ` <span style="color:var(--gold)">${'!'.repeat(p.warn)}</span>` : ''}</div>`;
    };
    return `<div class="m${m === cur ? ' now' : m === soon ? ' soon' : ''}" style="--fs:${fs}px">${cell(m.a)}${cell(m.b)}</div>`;
  }).join('')}</div></div>`; }).join('');
}
function toBracket() {
  clearTimers(); settle();
  const m = nextMatch();
  if (!m) return toEnd();
  S.cur = m; S.phase = 'bracket'; show('bracket');
  const soon = upcoming(m);
  $('bTitle').textContent = roundName(m.r);
  $('nextm').innerHTML = `Seuraavaksi: <b>${esc(pname(m.a))}</b> vs <i>${esc(pname(m.b))}</i>` + (soon ? `<br><span style="font-size:.7em;color:var(--mute)">Valmistautuu: ${esc(pname(soon.a))} vs ${esc(pname(soon.b))}</span>` : '');
  drawTree(m, soon);
  nextBtn('Veikkaus auki', 9000); // JOUHEVA
}

/* ---------- veikkaus ---------- */
function toBet() {
  const m = S.cur; if (Math.random() < .5) [m.a, m.b] = [m.b, m.a]; // aloittaja arvotaan
  S.phase = 'bet'; S.bets = new Map(); show('bet'); nextBtn('');
  S.betPair = BET_PAIRS[(S.matchNo = (S.matchNo || 0) + 1) % BET_PAIRS.length];
  $('numA').textContent = S.betPair[0]; $('numB').textContent = S.betPair[1];
  $('betAsk').innerHTML = `Kumpi voittaa? Kirjoita chattiin <code>${S.betPair[0]}</code> tai <code>${S.betPair[1]}</code>`;
  $('betRound').textContent = roundName(m.r);
  $('betA').textContent = pname(m.a); $('betB').textContent = pname(m.b);
  S.betEnd = performance.now() + betSec() * 1000; drawBets(); betTick();
}
function mustBet() { return S.order.filter(u => { const p = S.players.get(u); return !p.out && !p.lost && u !== S.cur.a && u !== S.cur.b; }); }
function drawBets() {
  const ls = [[], []]; S.bets.forEach(b => ls[b.pick].push(b.name));
  $('vA').innerHTML = ls[0].map(n => `<span>${esc(n)}</span>`).join(''); $('vB').innerHTML = ls[1].map(n => `<span>${esc(n)}</span>`).join('');
  const miss = mustBet().filter(u => !S.bets.has(u));
  $('must').innerHTML = miss.length ? `Turnauksen pelaajat, veikkaus puuttuu: <b>${miss.map(u => esc(pname(u)) + (S.players.get(u).warn ? ` (${S.players.get(u).warn}/3)` : '')).join(', ')}</b><br>Väliin jäänyt veikkaus antaa varoituksen. Kolmas varoitus pudottaa turnauksesta.` : mustBet().length ? 'Kaikki turnauksen pelaajat ovat veikanneet.' : '';
}
let lastSec = 0;
function betTick() {
  if (S.phase !== 'bet') return;
  const left = (S.betEnd - performance.now()) / 1000; setRing($('betRing'), left, betSec());
  const s = Math.ceil(left); if (s !== lastSec && s <= 5 && s > 0) sfx.tick(); lastSec = s;
  if (left <= 0) return closeBets();
  requestAnimationFrame(betTick);
}
function warn(id, why) {
  const p = S.players.get(id); if (!p || p.out) return false;
  p.warn++; sfx.warn();
  if (p.warn >= MAX_WARN) { p.out = true; toast(`<span style="color:var(--bad)">${esc(p.name)} putosi turnauksesta</span> (3. varoitus: ${why})`, 4500); return true; }
  toast(`Varoitus ${p.warn}/3: <span style="color:var(--gold)">${esc(p.name)}</span> (${why})`, 3500); return false;
}
function closeBets() {
  for (const u of mustBet()) if (!S.bets.has(u)) warn(u, 'ei veikannut');
  if (gone(S.cur.a) || gone(S.cur.b)) return toBracket();
  startMatch();
}

/* ---------- ottelu ---------- */
function startMatch() {
  S.phase = 'play'; show('play'); nextBtn('');
  S.board = new Int8Array(N * N); S.turn = 0; S.moves = 0; S.line = null; S.last = -1;
  buildBoard(); drawPlayers(); $('feed').textContent = ''; fitBanner();
  beginTurn();
}
function buildBoard() {
  let h = '<div class="lb"></div>' + [...COLS].map(c => `<div class="lb">${c}</div>`).join('');
  for (let y = 0; y < N; y++) { h += `<div class="lb">${y + 1}</div>`; for (let x = 0; x < N; x++) h += `<div class="c" id="c${y * N + x}"></div>`; }
  $('boardWrap').innerHTML = h;
}
function drawPlayers() {
  const m = S.cur;
  [['pcX', m.a], ['pcO', m.b]].forEach(([el, id], i) => {
    const p = S.players.get(id), c = $(el), dr = S.juomat.get(id);
    c.querySelector('.nm').textContent = p.name;
    c.querySelector('.wr').innerHTML = `Varoitukset <b>${p.warn}/3</b>` + (dr ? `<br>🍺 ${esc(dr)}` : '');
    c.classList.toggle('turn', (S.phase === 'play' && S.turn === i) || S.cur.w === id);
    c.querySelector('.tag').textContent = S.cur.w === id ? 'Voittaja' : 'Sinun vuorosi';
    c.querySelector('.ring').style.visibility = S.phase === 'play' && S.turn === i ? '' : 'hidden';
  });
}
const bannerHtml = i => `Vuorossa <span class="${i ? 'o' : 'x'}">${esc(pname([S.cur.a, S.cur.b][i]))} ${i ? '◯' : '✕'}</span>: kirjoita ruutu, esim. <code>j10</code>`;
function fitBanner() { // pitkä nimi voi rivittää bannerin: varataan molempien vuorojen korkein ja pienennetään lautaa sen verran
  const bn = $('banner');
  for (let k = 0; k < 2; k++) { // 2. kierros: laudan leveys muuttui --bh:n mukana
    bn.style.minHeight = ''; let h = 0;
    for (const i of [0, 1]) { bn.innerHTML = bannerHtml(i); h = Math.max(h, bn.offsetHeight); }
    bn.style.minHeight = h + 'px'; $('play').style.setProperty('--bh', h + 'px');
  }
}
function beginTurn() {
  if (S.phase !== 'play') return;
  $('banner').innerHTML = bannerHtml(S.turn);
  S.turnEnd = performance.now() + turnSec() * 1000; S.turnId = (S.turnId || 0) + 1; drawPlayers(); turnTick(S.turnId);
}
function turnTick(tid) {
  if (S.phase !== 'play' || tid !== S.turnId || S.line) return;
  const left = (S.turnEnd - performance.now()) / 1000, el = (S.turn ? $('pcO') : $('pcX')).querySelector('.ring');
  setRing(el, left, turnSec());
  const s = Math.ceil(left); if (s !== lastSec && s <= 5 && s > 0) sfx.tick(); lastSec = s;
  if (left <= 0) return timeout();
  requestAnimationFrame(() => turnTick(tid));
}
function timeout() {
  const id = [S.cur.a, S.cur.b][S.turn];
  $('feed').innerHTML = `<b>${esc(pname(id))}</b> ei ehtinyt siirtää. Vuoro siirtyy.`;
  const out = warn(id, 'siirto jäi väliin');
  if (out) return finish(S.turn ? 0 : 1, 'pudotus');
  S.turn ^= 1; beginTurn();
}
function tryMove(x, y) {
  const k = y * N + x;
  if (S.board[k]) { JNO('ruutu on jo varattu'); $('feed').textContent = `${COLS[x]}${y + 1} on jo varattu. Valitse toinen ruutu.`; return; }
  S.board[k] = S.turn + 1; S.moves++;
  if (S.last >= 0) $('c' + S.last).classList.remove('last');
  const c = $('c' + k); c.textContent = S.turn ? '◯' : '✕'; c.classList.add(S.turn ? 'O' : 'X', 'last'); S.last = k;
  sfx.move(S.turn === 0); $('feed').textContent = `${pname([S.cur.a, S.cur.b][S.turn])}: ${COLS[x]}${y + 1}`;
  const line = winLine(x, y, S.turn + 1);
  if (line) { S.line = line; line.forEach(i => $('c' + i).classList.add('win')); return finish(S.turn, 'viisi suoraan'); }
  if (S.moves >= N * N) return finish(Math.random() < .5 ? 0 : 1, 'lauta täynnä, arpa ratkaisi');
  S.turn ^= 1; beginTurn();
}
function winLine(x, y, v) {
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const cells = [y * N + x];
    for (const s of [1, -1]) { let cx = x + dx * s, cy = y + dy * s; while (cx >= 0 && cy >= 0 && cx < N && cy < N && S.board[cy * N + cx] === v) { cells.push(cy * N + cx); cx += dx * s; cy += dy * s; } }
    if (cells.length >= WIN) return cells;
  }
  return null;
}
function finish(wi, how) {
  S.turnId++; const m = S.cur, w = [m.a, m.b][wi], l = [m.a, m.b][wi ^ 1];
  m.w = w; m.how = how; S.players.get(l).lost = true; S.players.get(w).w++;
  place(m); sfx.win(); S.phase = 'won'; drawPlayers();
  $('banner').innerHTML = `<span class="${wi ? 'o' : 'x'}">${esc(pname(w))}</span> voitti (${esc(how)})!`;
  later(() => toResult(w, l, how), how === 'viisi suoraan' ? 3200 : 2200);
}

/* ---------- tulos ja juomat ---------- */
function toResult(w, l, how) {
  S.phase = 'result'; show('result'); nextBtn('Kaavioon');
  const final = S.rounds.length - 1 === S.cur.r;
  $('winner').innerHTML = `<small>${final ? 'Turnauksen voittaja' : 'Jatkoon'}</small>${esc(pname(w))}`;
  const rows = [], drinkers = [{ id: l, name: pname(l), why: how === 'pudotus' ? 'putosi' : 'hävisi' }];
  const right = [], wrong = [];
  S.bets.forEach((b, u) => { const ok = [S.cur.a, S.cur.b][b.pick] === w; (ok ? right : wrong).push(b.name); const st = S.betStats.get(u) ?? { name: b.name, a: 0, c: 0 }; st.a++; st.c += ok; S.betStats.set(u, st); rows.push({ name: b.name, p: ok ? 1 : 0, d: 0, a: 1, c: ok ? 1 : 0 }); if (!ok && $('setBetDrink').checked) drinkers.push({ id: u, name: b.name, why: 'veikkasi väärin' }); });
  const seen = new Set(); S.drinkers = drinkers.filter(d => !seen.has(d.id) && seen.add(d.id)).map(d => ({ ...d, done: false }));
  S.drinkers.forEach(d => { S.drinks[d.name] = (S.drinks[d.name] || 0) + 1; rows.push({ name: d.name, p: 0, d: 1, a: 0 }); });
  record(rows);
  if (S.bets.size >= 3 && !right.length) window.JomaKooste?.hetki({ key: 'ylla-' + w, ic: '💥', t: 'Yllätysvoitto', n: pname(w), s: `yksikään ${S.bets.size} veikkaajasta ei uskonut`, w: 70 + S.bets.size });
  if (/arpa/.test(how)) window.JomaKooste?.hetki({ key: 'arpa', ic: '🎲', t: 'Arpa ratkaisi', n: pname(w), s: 'lauta täyttyi, onni suosi', w: 40 });
  $('rWarn').innerHTML = (S.bets.size ? `Oikein veikkasi ${right.length}/${S.bets.size}${right.length ? ': ' + right.slice(0, 12).map(esc).join(', ') + (right.length > 12 ? ` +${right.length - 12} muuta` : '') : ''}. ` : '') + outList();
  S.drinkStart = 0; drawDrinkers(true); // juominen alkaa vasta pöytäesittelyn ja lähtölaskennan jälkeen
}
function outList() { const o = S.order.filter(u => S.players.get(u).out).map(u => esc(pname(u))); return o.length ? `<span class="out">Pudonneet varoituksilla: ${o.join(', ')}</span>` : ''; }
/* kuvallinen baaripöytä (js/yhteiset/baaripoyta.js): sama kuin Biisivisassa, omat !juoma-juomat lasissa */
let pub = null;
function pubPeople(list) {
  const P = S.juomat.all();
  return list.map(d => { const host = !!S.channel && d.id === S.channel;
    return { id: d.id, name: d.name, why: d.why, done: d.done, f: d.f, host, token: host ? '★' : /veikka/.test(d.why) ? '?' : '✗', tokBg: /veikka/.test(d.why) ? '' : 'linear-gradient(130deg,#ff9aa8,#ff3b5c)',
      drink: S.juomat.get(d.id) || (host ? P.__host?.d || '' : '') }; });
}
function drawDrinkers(anim) {
  const list = S.drinkers;
  pub ??= JomaBaari.create($('pubHost'), { line: 'Ristinollaturnaus · kierros ' + ((S.cur?.r ?? 0) + 1), title: 'Juomaan!', sub: '' });
  const people = pubPeople(list), on = !!S.drinkStart;
  pub.text({ line: 'Ristinollaturnaus · kierros ' + ((S.cur?.r ?? 0) + 1), title: !people.length ? 'Kukaan ei juo' : on ? 'Juokaa!' : 'Juomaan!',
    sub: !people.length ? 'Tällä kertaa kaikki selvisivät kuivin suin.' : on ? 'Kirjoita <code>!juotu</code> chattiin, kun lasi on tyhjä' : 'Juojat esitellään · juominen alkaa lähtölaskennan jälkeen' });
  if (!anim) return pub.update(people);
  const tok = S.resTok = (S.resTok || 0) + 1;
  pub.set(people, { round: (S.cur?.r || 0) * 7 + (S.cur?.i || 0), onShown: () => { if (S.phase !== 'result' || S.resTok !== tok || !people.length) return;
    pub.countdown(() => { if (S.phase !== 'result' || S.resTok !== tok) return; S.drinkStart = performance.now(); drawDrinkers(); }, i => i < 3 ? sfx.tick() : sfx.win()); } });
}
setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s KIPPIS!-merkin jälkeen (ei aikaa, ei ennätystä)
  if (S.phase !== 'result' || !S.drinkStart || performance.now() - S.drinkStart < 2000 || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); toast(`🍻 ${esc(d.name)}: etuajassa tullut kuittaus merkitty juoduksi`, 2500); } }); drawDrinkers();
}, 400);
const earlyNag = new Map(); // liian aikainen !juotu: huomautus kerran 8 s:ssa / käyttäjä
function early(user, name) { const t = performance.now(); if (t - (earlyNag.get(user) || -1e9) < 8000) return; earlyNag.set(user, t);
  toast(`⏳ ${esc(name || user)}, malta! Juominen ei ole vielä alkanut.`, 3000); }


const fastest = { name: '', f: Infinity };
function drank(user, name) {
  if (S.phase !== 'result') return JNO('ei juomisvaihe nyt');
  const d = S.drinkers.find(x => x.id === user && !x.done); if (!d) return JNO('ei juotavaa (ei pöydässä tai jo kuitattu)');
  if (!S.drinkStart || performance.now() - S.drinkStart < 2000) { if (d.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua'); d.pend = true; JOK('kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa'); return toast(`⏳ ${esc(name || user)}: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu`, 3000); } // kuittaus odottaa: ei hukata
  d.done = true; const f = Math.round((performance.now() - S.drinkStart) / 100) / 10; d.f = f; sfx.drink(); JOK('juomakuittaus ✓ aika ' + d.f + ' s');
  const rec = recordKip(d.name, f);
  if (f < fastest.f) { fastest.f = f; fastest.name = d.name; }
  toast(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}${esc(d.name)} joi ${f.toFixed(1)} s:ssa`);
  drawDrinkers();
}

/* ---------- loppu ---------- */
function toEnd() {
  S.phase = 'end'; show('end'); nextBtn('Uusi turnaus');
  const fin = S.rounds.at(-1)[0], champ = fin.w;
  if (champ) recordWin(pname(champ));
  $('champ').innerHTML = champ ? `<small>Mestari</small>${esc(pname(champ))}` : '<small>Ei voittajaa</small>Kaikki putosivat';
  const bets = [...S.betStats.values()].filter(b => b.c).sort((a, b) => b.c - a.c || a.a - b.a).slice(0, 5);
  const drinks = Object.entries(S.drinks).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const c = db()[chKey()] || {}, wins = Object.entries(c.games?.[GAME_ID]?.wins || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 5);
  const list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  $('endGrid').innerHTML =
    `<div class="card"><h3>Paras veikkaaja</h3>${list(bets, b => `<li>${esc(b.name)} <b>${JomaNum.html(b.c + '/' + b.a, { koko: '1.3em', efekti: 'pomppu' })}</b></li>`, 'Kukaan ei veikannut oikein.')}</div>` +
    `<div class="card"><h3>Illan juojat</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${JomaNum.html(v, { vari: 'punainen', koko: '1.3em', efekti: 'pomppu' })}</b></li>`, 'Ei juomia.')}${fastest.name ? `<p style="margin:10px 0 0">Nopein party drinker: <b style="color:var(--gold)">${esc(fastest.name)}</b> ${fastest.f.toFixed(1)} s</p>` : ''}</div>` +
    `<div class="card"><h3>Kaikkien aikojen mestarit</h3>${list(wins, ([n, v], i) => `<li>${esc(n)} <b>${JomaNum.html(v, { vari: 'kulta', koko: '1.3em', efekti: i ? '' : 'hehku' })}</b></li>`, '–')}${fast.length ? `<h3 style="margin-top:14px">Nopeimmat juojat</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${v.f.toFixed(1)} s</b></li>`, '')}` : ''}</div>`;
  koosteTurnaus(fin, champ, bets, drinks);
}
function koosteTurnaus(fin, champ, bets, drinks) { // illan kooste -kortti
  if (!window.JomaKooste) return; const fi = v => v.toFixed(1).replace('.', ','), ru = champ && [fin.a, fin.b].find(u => u !== undefined && u !== champ);
  const pal = [], th = drinks[0], b = bets[0];
  if (b) pal.push({ ic: '🔮', t: 'Paras veikkaaja', n: b.name, s: `${b.c}/${b.a} veikkausta oikein` });
  if (th) pal.push({ ic: '🍺', t: 'Illan janoisin', n: th[0], s: `${th[1]} juomaa` });
  if (fastest.name) pal.push({ ic: '⚡', t: 'Nopein party drinker', n: fastest.name, s: `kippis ${fi(fastest.f)} sekunnissa` });
  const pelatut = S.rounds.flat().filter(m => m.w !== undefined && m.a !== undefined && m.b !== undefined).length;
  JomaKooste.valmis({ kanava: S.channel, voittaja: champ ? { n: pname(champ), v: 'Turnauksen mestari', s: `${S.players.get(champ)?.w || 0} voittoa` } : null,
    top: ru ? [{ n: pname(ru), v: 'finaali' }] : [], palkinnot: pal,
    luvut: [[S.order.length, 'pelaajaa'], [pelatut, 'matsia'], [Object.values(S.drinks).reduce((s, v) => s + v, 0), 'juomaa'], [fastest.name ? fi(fastest.f) + ' s' : '', 'nopein kippis']] });
}
function reset() {
  clearTimers(); S.players = new Map(); S.order = []; S.rounds = []; S.cur = null; S.drinks = {}; S.betStats = new Map(); S.game = {};
  fastest.name = ''; fastest.f = Infinity; S.matchNo = 0; toLobby();
}

/* ---------- juontaja ---------- */
function advance() {
  switch (S.phase) {
    case 'lobby': if (S.order.length >= 2) { window.JomaKooste?.nollaa(); buildBracket(); toBracket(); } break;
    case 'bracket': toBet(); break;
    case 'result': toBracket(); break;
    case 'end': reset(); break;
  }
}
$('next').onclick = advance;
setInterval(() => { // JOUHEVA: tulosnäkymä jatkuu kaavioon itsestään, kun juotu (tai aika loppui)
  if (S.phase !== 'result') return; const L = S.drinkers || [], k = 'r' + S.resTok;
  if (!L.length) return arm(k, 'Kaavioon', 8000);
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', 'Kaavioon', 4000);
  if (performance.now() - S.drinkStart > 45000) arm(k + 't', 'Kaavioon', 4000);
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else advance(); }
});
if (TEST) window.RN = { chat: (u, t) => onChat(u.toLowerCase(), u, t), S, advance, connect, toResult, toEnd };
/* Valikkonappi (Ilari 2026-12-18): kesken olevasta pelistä varmistus, viimeksi käytetty kanava valmiiksi kenttään */
if (window.JomaNav) {
  JomaNav.busy = () => ['play', 'won', 'bet', 'bracket', 'result'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect, show, drawDrinkers }; // vain ?debug: chat-lokin ja baaripöydän testit
/* juontajan hiirivastaus (Ilari 2026-12-19): klikkaus = sama teksti chattiin juontajan nimellä */
if (window.JomaHiiri) {
  JomaHiiri.on('#lobby .card.join', () => S.phase === 'lobby' ? '!pelaa' : null);
  JomaHiiri.on('#bet .card.side', el => S.phase === 'bet' && S.betPair ? String(S.betPair[el.classList.contains('o') ? 1 : 0]) : null);
  JomaHiiri.on('#boardWrap .c', el => { const k = +el.id.slice(1); return S.phase === 'play' && k >= 0 ? COLS[k % N] + (Math.floor(k / N) + 1) : null; });
}
})();
