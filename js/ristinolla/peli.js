(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
const GAME_ID = 'ristinolla', MAX_WARN = 3, { N, COLS, PARI_ALKAEN } = RistiSaannot; // ottelun säännöt: 1-saannot.js
const BET_PAIRS = [[3, 4], [1, 2]]; // vuorottelu 1/2 ja 3/4, ensimmäinen ottelu saa 1/2
const TEST = /[?&]testi\b/.test(location.search);
const PREF_KEY = 'ristinolla_asetukset';

const S = {
  channel: '', phase: 'connect', players: new Map(), order: [], rounds: [], cur: null, toka: null, // toka = rinnakkainen ottelu isossa turnauksessa
  bets: new Map(), bets2: new Map(), betEnd: 0, saanto: null, jono: new Map(), osumat: new Map(),
  drinkers: [], drinkStart: 0, drinks: Object.create(null), betStats: new Map(), timers: [], game: Object.create(null), juomat: new Map(),
  tila: '', kysytty: false, vaiheT: 0
};
const fi = v => v.toFixed(1).replace('.', ','), kpl = (n, yksi, monta) => n + ' ' + (n === 1 ? yksi : monta);
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };
const later = (f, ms) => S.timers.push(setTimeout(f, ms));

/* ---------- asetukset ---------- */
let AIKA = { vuoro: 20, koko: 180 }; // suositus: vuoroaika ja kokonaisaika / pelaaja (s), kello js/yhteiset/kello.js
try { const p = JSON.parse(localStorage.getItem(PREF_KEY)) || {}; AIKA = JomaKello.tallennettu(p, AIKA); if (p.v >= 2) { if (p.bet) $('setBet').value = p.bet; } /* v2: oletusajat nostettu 25 s:iin striimiviiveen takia */ if (p.betDrink === false) $('setBetDrink').checked = false; } catch {}
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify({ v: 3, turn: AIKA.vuoro, koko: AIKA.koko, bet: $('setBet').value, betDrink: $('setBetDrink').checked })); } catch {} };
['setBet', 'setBetDrink'].forEach(id => $(id).onchange = savePrefs);
AIKA = JomaKello.asetukset($('aika'), AIKA, savePrefs);
const turnSec = () => AIKA.vuoro, kokoSec = () => AIKA.koko, betSec = () => +$('setBet').value;

/* ---------- tilastot (yhteiset juomat kaikille peleille) ---------- */
const KEY = 'juomapelit_v1';
const db = () => JomaKausi.lue();
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = JomaKausi.kanava(d, chKey()); c.games[GAME_ID] ??= { all: Object.create(null) }; return c; }

/* !juoma-valinnat yhteiset kaikkien Joman pelien kanssa: juomapelit_v1 → kanava → picks (16 h), avaimena Twitchin käyttäjä-id */
const UIDS = new Map(); // login → Twitchin pysyvä käyttäjä-id
S.juomat = {
  _c: null, _t: 0,
  all() { if (performance.now() - this._t > 700) { this._c = chanDb(db()).picks || {}; this._t = performance.now(); } return this._c; },
  find(u) { const c = this.all(), now = Date.now(), ok = p => p && p.d && now - (p.t || 0) < 16 * 3600e3;
    const k = UIDS.get(u); if (k && ok(c[k])) return c[k]; if (ok(c[u])) return c[u];
    return Object.values(c).find(p => ok(p) && String(p.u || p.n || '').toLowerCase() === u) || null; },
  get(u) { return this.find(u)?.d || ''; },
  set(u, m, name) { const d = db(), c = chanDb(d); c.picks ??= {}; const k = UIDS.get(u) || u;
    for (const [id, p] of Object.entries(c.picks)) if (id !== k && String(p?.u || '').toLowerCase() === u) delete c.picks[id];
    c.picks[k] = { n: name || u, u, d: m.name.charAt(0).toUpperCase() + m.name.slice(1), id: m.id, file: m.file, t: Date.now() }; dbSave(d); this._t = 0; },
  delete(u) { const d = db(), c = chanDb(d); if (!c.picks) return; const k = UIDS.get(u) || u; delete c.picks[k];
    for (const [id, p] of Object.entries(c.picks)) if (String(p?.u || p?.n || '').toLowerCase() === u) delete c.picks[id]; dbSave(d); this._t = 0; }
};
function record(rows) { // rows: [{name,p,d,a,c}] p = pisteet, d = juomat, a = veikkauksia, c = oikein
  const d = db(); const c = chanDb(d); const n = c.nights[night()] ??= Object.create(null); const gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  window.JomaKausi?.lisaa(c, GAME_ID, rows); // kauden liigapisteet (js/yhteiset/kausi.js)
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(); const c = chanDb(d); const n = c.nights[night()] ??= Object.create(null);
  const best = Math.min(...Object.values(c.all).map(v => v.f || Infinity));
  for (const b of [S.game, c.all, n]) { const x = b[name] ??= { p: 0, d: 0, a: 0 }; x.k = (x.k || 0) + 1; if (f != null && (!x.f || f < x.f)) x.f = f; }
  dbSave(d);
  const rec = best < Infinity && f < best; if (rec) window.JomaKooste?.ennatys(name, f); // illan kooste
  return rec;
}
const onJuontaja = u => !!S.channel && u === S.channel, viiveVara = () => JomaPisteet.vara(JomaPisteet.viive()); // katsoja näkee ruudun viiveellä: vuoro ja veikkaus odottavat sen verran, juontajan aika loppuu ajastimeen
function kirjaaLp(name, lp) { const d = db(); window.JomaKausi?.lisaa(chanDb(d), GAME_ID, [{ name, lp }]); dbSave(d); }
function recordWin(name) { const d = db(); const c = chanDb(d); const w = c.games[GAME_ID].wins ??= {}; w[name] = (Object.hasOwn(w, name) ? w[name] : 0) + 1; window.JomaKausi?.lisaa(c, GAME_ID, [{ name, lp: 10 }]); dbSave(d); }

/* ---------- näkymät ---------- */
const SECTIONS = ['connect', 'lobby', 'bracket', 'bet', 'play', 'duo', 'result', 'end'];
function show(id) { S.vaiheT = performance.now(); SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); }
let autoT = 0, armed = '';
function nextBtn(label, auto) { // JOUHEVA: auto = ms, jonka jälkeen etenee itsestään (välilyönti heti)
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); armed = ''; bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstChild.textContent = label + ' ';
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(autoEteen, auto); }
}
function autoEteen() { if (window.JomaDuel?.auki?.()) { autoT = setTimeout(autoEteen, 1000); return; } advance(); } // !valitus-kaksintaistelun ajan peli odottaa
function arm(key, label, ms) { if (armed === key) return; nextBtn(label, ms); armed = key; }
function toast(html, ms = 2600) { const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 4) $('toast').firstChild.remove(); }
function setRing(el, left, total) {
  const c = el.querySelector('.fg'), L = 2 * Math.PI * 44, o = Math.round(400 * Math.max(0, left) / total) / 400;
  if (c._o !== o) { c._o = o; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - o); } // piirretään vain, kun rengas tai luku oikeasti muuttuu (ei joka ruudulla)
  const t = el.querySelector('span'), n = String(Math.max(0, Math.ceil(left))); if (t.textContent !== n) t.textContent = n; el.classList.toggle('low', left <= 5);
}

/* ---------- chat ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; connect(); };
$('go').onclick = () => connect();
function valitseTila() { S.tila = 'turnaus'; document.querySelector('.mode[data-m=turnaus]').classList.add('sel'); $('modeAsk').textContent = 'Valitse pelimuoto'; $('modes').classList.remove('kysy'); }
$('modes').onclick = e => { const b = e.target.closest('.mode'); if (!b) return;
  if (b.dataset.m === 'turnaus') { valitseTila(); if (S.kysytty) connect(); else if (!$('channel').value.trim()) $('channel').focus(); return; } // yhdistämistä pyydettiin jo: jatketaan suoraan
  location.href = 'megaruksi.html' + ($('channel').value.trim() ? '?kanava=' + encodeURIComponent($('channel').value.trim()) : '') + (TEST ? ($('channel').value.trim() ? '&' : '?') + 'testi' : ''); };
$('channel').onkeydown = e => { if (e.key === 'Enter') connect(); };
let ws = null, wsRetry = 0;
function status(t, on) { $('status').textContent = t; $('status').classList.toggle('on', !!on); }
function connect(jatko) { // jatko = muistista palautettava turnaus
  const ch = JomaChat.parse($('channel').value);
  if (!ch) { $('channel').focus(); return; }
  if (!S.tila) { S.kysytty = true; $('channel').value = ch; $('modeAsk').textContent = 'Valitse ensin pelimuoto'; $('modes').classList.add('kysy'); return; } // juontaja valitsee tilan aina itse
  $('channel').value = ch; S.channel = ch; clearTimeout(wsRetry); savePrefs(); window.JomaNav?.setChannel(ch);
  if (ws) { ws.onclose = null; ws.close(); ws = null; }
  if (S.phase === 'connect') { if (jatko?.vaihe) muisti.palauta(jatko); else toLobby(); }
  if (TEST) { status('Testi #' + ch, true); return; }
  status('Yhdistetään kanavaan #' + ch + '…');
  ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });
}

// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  if (uid) UIDS.set(user, uid);
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(), t = raw.toLowerCase();
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i);
  if (dm) { JOK('!juoma'); return drinkCmd(user, name, (dm[1] || '').trim()); }
  if (JomaChat.juotu(raw)) return drank(user, name);
  if (S.phase === 'lobby') {
    if (/^!(?:pelaa|join)(?![a-zåäö])/i.test(raw)) { JOK('!pelaa'); return join(user, name); }
    if (/^!pois(?![a-zåäö])/i.test(raw)) { JOK('!pois'); return leave(user); }
    return window.JomaChat?.mark?.('– tavallinen chattiviesti (aulassa komennot !pelaa, !pois, !juoma)');
  }
  if (S.phase !== 'connect') {
    if (/^!(?:pelaa|join)(?![a-zåäö])/i.test(raw)) return jonoon(user, name);
    if (/^!pois(?![a-zåäö])/i.test(raw) && S.jono.delete(user)) { JOK('!pois: pois seuraavan turnauksen jonosta'); drawJono(); return tallenna(); }
    if (/^!luovuta(?![a-zåäö])/i.test(raw)) return luovuta(user);
  }
  if (S.phase === 'bet') { // Twitch estää saman viestin kahdesti putkeen: numerot vaihtuvat otteluittain. Rinnakkaisissa otteluissa 1/2 ja 3/4, myös samassa viestissä ("1 3")
    const m = t.match(/^!?(\d)(?:[\s,.+&/]*(\d))?(?!\d)/);
    if (!m || !S.cur) return JNO('veikkauksessa vain numero');
    if (onJuontaja(user) && performance.now() > S.betEnd) return JNO('juontajan aika loppui (viivevara on vain katsojille)');
    let ok = '', syy = '', uusi = false;
    for (const n of [m[1], m[2]].filter(Boolean)) {
      const v = veikattavat().find(v => v.nro.includes(+n)); if (!v) { syy = 'numero ' + n + ' ei ole tämän ottelun veikkausnumero (' + veikattavat().map(v => v.nro.join('/')).join(', ') + ')'; continue; }
      if (user === v.m.a || user === v.m.b) { syy = 'ottelija ei veikkaa omaa otteluaan'; continue; } // ottelijat eivät veikkaa omaa otteluaan
      const pick = v.nro.indexOf(+n); ok += ' ' + n; if (v.bets.get(user)?.pick === pick) continue;
      v.bets.delete(user); v.bets.set(user, { name, pick }); uusi = true; // viimeisin veikkaaja listan loppuun
    }
    if (!ok) return JNO(syy); if (uusi) drawBets(user); return JOK('veikkaus' + ok);
  }
  if (S.phase === 'bracket' && S.aanestys) { // chat valitsee erikoisottelun säännön
    const m = t.match(/^!?(\d)(?!\d)/), i = m ? S.aanestys.nro.indexOf(+m[1]) : -1; if (i < 0) return JNO('ei säännön numero');
    S.aanestys.aanet.set(user, i); drawSaanto(); return JOK('sääntö ' + m[1]);
  }
  if (S.phase === 'play') {
    const mv = parseMove(t), G = O.omaPeli(user), k = mv && mv[1] * N + mv[0];
    if (mv && G && !G.done) { JOK('siirto ' + COLS[mv[0]] + (mv[1] + 1)); return O.siirto(user, mv[0], mv[1]); }
    if (mv) return R.yleiso.veikkaa(user, name, k) ? JOK('siirtoveikkaus ' + COLS[mv[0]] + (mv[1] + 1)) : JNO('ruutu on jo varattu');
    const num = t.match(/^!?([1-4])!*$/); if (num && R.yleiso.kannata(user, +num[1])) return JOK('voittajamittari ' + num[1]);
    const ohi = t.replace(REUNA, '').match(/^(?:[a-zåäö]\s*[-:.,]?\s*\d+|\d+\s*[-:.,]?\s*[a-zåäö])$/);
    if (ohi && G && !G.done && (G.kumpi || O.pelaajat(G)[G.turn] === user)) O.feed(G, `${ohi[0]} ei ole laudalla. Sarakkeet a–t, rivit 1–20.`); // vain vuorossa olevan kirjoitusvirhe näkyy ruudulla
    return JNO(ohi ? 'ruutu ei ole laudalla' : 'ei ruutu (esim. c3)');
  }
}
/* ---------- seuraavan turnauksen jono ja luovutus ---------- */
function jonoon(user, name) {
  if (S.jono.has(user)) return JNO('on jo seuraavan turnauksen jonossa');
  S.jono.set(user, name); JOK('!pelaa: seuraavan turnauksen jonoon'); drawJono(); tallenna();
  if (S.phase !== 'end') toast(`${esc(name)} on mukana seuraavassa turnauksessa (${S.jono.size})`);
}
function drawJono() { $('jono').innerHTML = `Seuraavaan turnaukseen <code>!pelaa1</code>` + (S.jono.size ? ` <b>${S.jono.size} mukana:</b> ${[...S.jono.values()].slice(0, 24).map(esc).join(', ')}${S.jono.size > 24 ? ` +${S.jono.size - 24}` : ''}` : ''); }
function luovuta(user) {
  const p = S.players.get(user); if (!p || p.out || p.lost || !['bracket', 'bet', 'play', 'won', 'result'].includes(S.phase)) return JNO('ei ole mukana turnauksessa');
  if (O.luovuta(user)) return JOK('!luovuta: ottelu luovutettu');
  if (S.phase === 'won' || S.phase === 'play' && O.omaPeli(user)) return JNO('ottelu on jo ratkennut');
  p.out = p.luov = true; JOK('!luovuta: pois turnauksesta'); toast(`${esc(p.name)} luovutti ja on poissa turnauksesta`, 3500);
  const ottelija = [S.cur, S.toka].some(m => m && (m.a === user || m.b === user));
  if (S.phase !== 'play' && S.phase !== 'result' && ottelija) return toBracket(); // vastustaja etenee
  if (S.phase === 'bet') drawBets(); tallenna();
}
const REUNA = /^[^\p{L}\p{N}]+|(?:\s+[:;=][-']?[dpo3]+|\s+x+d+)?[^\p{L}\p{N}]*$/gu; // "!j10", "(j10)", "j10!" ja "j10 :D" ovat siirtoja
const ruutu = t => t.match(/^([a-t])\s*[-:.,]?\s*(\d{1,2})$/) || t.match(/^(\d{1,2})\s*[-:.,]?\s*([a-t])$/);
function parseMove(t) {
  const siisti = t.replace(REUNA, '').replace(/^siirto[\s:]+/, '');
  const m = ruutu(t) || ruutu(siisti);
  if (!m) return null;
  const [l, n] = /\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
  const x = COLS.indexOf(l), y = +n - 1;
  return x >= 0 && y >= 0 && y < N ? [x, y] : null;
}

const PICK_T = new Map(); // !juoma: sama vahvistus kuin muissa peleissä, enintään 40 merkkiä
function drinkCmd(user, name, rest) {
  const now = Date.now(); if (now - (PICK_T.get(user) || 0) < 1500) return; PICK_T.set(user, now);
  rest = rest.replace(/\s+/g, ' ').slice(0, 40);
  if (!rest) { const p = S.juomat.find(user); return toast(p ? `${esc(name)}: juomasi on <b>${esc(p.d)}</b>` : `${esc(name)}: kirjoita <b>!juoma</b> ja juoman nimi, esim. !juoma lonkero`); }
  if (/^(?:pois|reset|auto)$/i.test(rest)) { S.juomat.delete(user); toast(`${esc(name)}: oma juoma poistettu, peli valitsee juoman`); }
  else { const m = BiisiSeats.matchDrink(rest); S.juomat.set(user, m, name); toast(`<img src="baari/${encodeURI(m.file)}.webp" alt="" style="height:26px;vertical-align:-7px;margin-right:6px">${esc(name)}: <b>${esc(m.name)}</b>${m.reason === 'fallback' ? ' · tuntematon juoma, saat vesilasin 💧' : ''}`); }
  { const G = O.omaPeli(user); if (S.phase === 'play' && G) O.kortit(G); }
  if (S.phase === 'result' && S.drinkStart) drawDrinkers();
}

/* ---------- aula ---------- */
function toLobby() { window.JomaKooste?.piilota(); S.phase = 'lobby'; show('lobby'); document.querySelector('#lobby .help').prepend($('aika')); nextBtn('Aloita turnaus'); drawLobby(); tallenna(); }
function join(user, name) {
  if (S.players.has(user)) return;
  S.players.set(user, { id: user, name, warn: 0, out: false, lost: false, w: 0 }); S.order.push(user);
  drawLobby(true); tallenna();
}
function leave(user) { if (!S.players.delete(user)) return; S.order = S.order.filter(u => u !== user); drawLobby(); tallenna(); }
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
/* Isossa turnauksessa alkukierrosten ottelut pelataan kaksi kerrallaan; välierät ja finaali aina yksin */
function nextPair() {
  const a = nextMatch(); if (!a || S.order.length < PARI_ALKAEN || S.rounds.length - a.r <= 2) return [a, null];
  return [a, S.rounds[a.r].find(m => m !== a && m.w === undefined && m.a !== undefined && m.b !== undefined) || null];
}
function upcoming(after) { let seen = false; for (const r of S.rounds) for (const m of r) { if (m === after) { seen = true; continue; } if (seen && m.w === undefined && m.a && m.b && !gone(m.a) && !gone(m.b)) return m; } return null; }
function roundName(ri) { const left = S.rounds.length - ri; return left === 1 ? 'Finaali' : left === 2 ? 'Välierät' : left === 3 ? 'Puolivälierät' : `Kierros ${ri + 1}`; }
const pname = id => id ? S.players.get(id)?.name || id : '';

function drawTree(cur, soon, cur2) {
  const rows = S.rounds[0].length, fs = rows > 8 ? 12 : rows > 4 ? 14 : 17;
  const per = Math.max(1, Math.floor(($('tree').clientHeight - 30) / 48)); // isossa kaaviossa kierros jaetaan alasarakkeisiin, ettei mikään leikkaudu
  $('tree').innerHTML = S.rounds.map((r, ri) => { const c = Math.ceil(r.length / per); return `<div class="round"${c > 1 ? ` style="flex:${c};max-width:${250 * c}px"` : ''}><h4>${roundName(ri)}</h4><div class="ms${c > 1 ? ' multi' : ''}"${c > 1 ? ` style="--cols:${c};--rr:${Math.ceil(r.length / c)}"` : ''}>${r.map(m => {
    const cell = id => {
      if (id === null) return `<div class="bye">vapaa</div>`;
      if (id === undefined) return `<div class="tbd">–</div>`;
      const p = S.players.get(id), cls = m.w === undefined ? (p.out ? 'l' : '') : m.w === id ? 'w' : 'l';
      return `<div class="${cls}">${esc(p.name)}${p.warn ? ` <span style="color:var(--gold)">${'!'.repeat(p.warn)}</span>` : ''}</div>`;
    };
    return `<div class="m${m === cur || m === cur2 ? ' now' : m === soon ? ' soon' : ''}" style="--fs:${fs}px">${cell(m.a)}${cell(m.b)}</div>`;
  }).join('')}</div></div>`; }).join('');
}
function toBracket() {
  clearTimers(); settle();
  const [m, m2] = nextPair();
  S.toka = m2; S.saanto = null; S.aanestys = null;
  if (!m) return toEnd();
  S.cur = m; S.phase = 'bracket'; show('bracket'); S.lohko = (S.lohko || 0) + 1;
  const soon = upcoming(m2 || m), pari = (x, l = ' vs ') => `<b>${esc(pname(x.a))}</b>${l}<i>${esc(pname(x.b))}</i>`;
  $('bTitle').textContent = roundName(m.r);
  $('nextm').innerHTML = `Seuraavaksi: ${pari(m)}` + (m2 ? ` <span class="ja">ja</span> ${pari(m2)}` : '') + (soon ? `<br><span style="font-size:.7em;color:var(--mute)">Valmistautuu: ${esc(pname(soon.a))} vs ${esc(pname(soon.b))}</span>` : '');
  // erikoisottelu: välierissä ja joka kolmannessa lohkossa chat valitsee säännön (ei finaalissa)
  const jalj = S.rounds.length - m.r; if (jalj === 2 || jalj > 2 && S.lohko % 3 === 0) S.aanestys = { nro: S.saantoNro = S.saantoNro?.[0] === 5 ? [7, 8, 9] : [5, 6, 7], lajit: ['pika', 'valmis', 'tupla'], aanet: new Map() };
  drawSaanto(); drawTree(m, soon, m2); tallenna();
  nextBtn('Veikkaus auki', S.aanestys ? Math.max(9, viive() + 7) * 1000 : S.lohko > 1 ? 6000 : 9000); // JOUHEVA: ensimmäinen kaavio on uusi kaikille, sen jälkeen lyhyempi
}
function drawSaanto() {
  const a = S.aanestys, el = $('saanto'); el.classList.toggle('hidden', !a); if (!a) return; const n = [0, 0, 0]; a.aanet.forEach(i => n[i]++); const max = Math.max(...n);
  el.innerHTML = `<h3>Erikoisottelu: chat valitsee säännön</h3>` + a.lajit.map((l, i) => `<div class="sk${max && n[i] === max ? ' joht' : ''}"><code>${a.nro[i]}</code><div><b>${O.SAANNOT[l][0]}</b><span>${O.SAANNOT[l][1]}</span></div><em>${n[i] || ''}</em></div>`).join('');
}
function ratkaiseSaanto() { const a = S.aanestys; if (!a) return; S.aanestys = null; const n = [0, 0, 0]; a.aanet.forEach(i => n[i]++); const max = Math.max(...n), par = [0, 1, 2].filter(i => n[i] === max); S.saanto = a.lajit[par[Math.floor(Math.random() * par.length)]]; } // tasan tai ei ääniä → arpa

/* ---------- veikkaus ---------- */
const veikattavat = () => [{ m: S.cur, nro: S.betPair, bets: S.bets }, ...(S.toka ? [{ m: S.toka, nro: S.betPair2, bets: S.bets2 }] : [])];
function toBet() {
  const m = S.cur; for (const x of [m, S.toka]) if (x && Math.random() < .5) [x.a, x.b] = [x.b, x.a]; // aloittaja arvotaan
  ratkaiseSaanto(); S.phase = 'bet'; S.bets = new Map(); S.bets2 = new Map(); S.betCut = 0; show('bet'); nextBtn('');
  S.betPair = S.toka ? [1, 2] : BET_PAIRS[(S.matchNo = (S.matchNo || 0) + 1) % BET_PAIRS.length]; S.betPair2 = [3, 4];
  $('bet').classList.toggle('kaksi', !!S.toka); $('vs2').classList.toggle('hidden', !S.toka);
  const nro = v => `<code>${v.nro[0]}</code> tai <code>${v.nro[1]}</code>`;
  $('betAsk').innerHTML = S.toka ? 'Ketkä voittavat? Kirjoita molemmat numerot, esim. <code>1 4</code>' : `Kumpi voittaa? Kirjoita chattiin ${nro(veikattavat()[0])}`;
  $('betRound').textContent = roundName(m.r) + (S.saanto ? ' · ' + O.SAANNOT[S.saanto].join(': ') : m.r === S.rounds.length - 1 ? ' · paras kolmesta' : '');
  veikattavat().forEach((v, i) => [['num', v.nro[0], v.nro[1]], ['bet', pname(v.m.a), pname(v.m.b)]].forEach(([e, a, b]) => { $(e + 'AC'[i]).textContent = a; $(e + 'BD'[i]).textContent = b; }));
  S.betStart = performance.now(); S.betEnd = S.betStart + betSec() * 1000; drawBets(); tallenna(); betTick();
}
const pelissa = u => [S.cur, S.toka].some(m => m && (m.a === u || m.b === u));
function mustBet() { return S.order.filter(u => { const p = S.players.get(u); return !p.out && !p.lost && !pelissa(u); }); }
const veikannut = u => veikattavat().every(v => v.bets.has(u));
function drawBets(uusi) { // uusi = juuri veikannut: vain hänen nimensä animoituu
  veikattavat().forEach((v, i) => { const ls = [[], []]; v.bets.forEach((b, u) => ls[b.pick].push([b.name, u]));
    ls.forEach((l, p) => {
      const k = ['AB', 'CD'][i][p], el = $('v' + k), nimet = l.map(([n, u]) => `<span${u === uusi ? '' : ' style="animation:none"'}>${esc(n)}</span>`);
      $('c' + k).textContent = nimet.length ? kpl(nimet.length, 'ääni', 'ääntä') : '';
      const mahtuu = k => { el.innerHTML = (k ? `<span style="animation:none">+${k}</span>` : '') + nimet.slice(k).join(''); return el.scrollHeight <= el.clientHeight + 2; };
      if (!mahtuu(0)) { let a = 0, b = nimet.length - 1; while (b - a > 1) { const k = (a + b) >> 1; mahtuu(k) ? b = k : a = k; } if (b) mahtuu(b); } // puolitushaku: isossa ryöpyssä yksi kerrallaan mittaaminen jumitti peliä. Ei mahdu: vanhimmat luvuksi, uusin veikkaaja näkee aina nimensä
    }); });
  const miss = mustBet().filter(u => !veikannut(u));
  $('must').classList.toggle('monta', miss.length > 18); // iso turnaus: lista mahtuu ruudulle
  $('must').innerHTML = miss.length ? `Turnauksen pelaajat, veikkaus puuttuu: <b>${miss.map(u => esc(pname(u)) + (S.players.get(u).warn ? ` (${S.players.get(u).warn}/3)` : '')).join(', ')}</b><br>Väliin jäänyt veikkaus antaa varoituksen. Kolmas varoitus pudottaa turnauksesta.` : mustBet().length ? 'Kaikki turnauksen pelaajat ovat veikanneet.' : '';
  // ei turhaa odottelua: kun turnauslaiset ja 3/4 viimeksi veikanneista katsojista ovat veikanneet, veikkaus päättyy 4 s kuluttua
  const ed = [...S.edVeikkaajat || []].filter(u => !pelissa(u) && !onJuontaja(u)); if (!S.betCut && S.edVeikkaajat?.size && !miss.length && ed.filter(veikannut).length >= ed.length * .75) S.betCut = Math.max(performance.now() + 4000, S.betStart + (viive() + 8) * 1000);
}
function betTick() {
  if (S.phase !== 'bet') return;
  const left = (S.betEnd - performance.now()) / 1000; [$('betRing'), $('betRing2')].forEach(r => setRing(r, S.betCut ? Math.min(left, (S.betCut - performance.now()) / 1000) : left, betSec()));
  if (S.betCut && performance.now() >= S.betCut) return closeBets();
  if (left <= -viiveVara()) return closeBets();
  if (left <= 0 && S.viiveBet !== S.lohko) { S.viiveBet = S.lohko; $('betAsk').textContent = 'Aika loppui, odotetaan striimin viivettä…'; }
  kehys(betTick);
}
/* Rengas piirtyy ruudunpäivityksen tahdissa, mutta selain pysäyttää sen piilossa olevassa ikkunassa: ajastin pitää kellon käynnissä. */
let raf = 0; const kehys = f => { cancelAnimationFrame(raf); raf = requestAnimationFrame(f); };
setInterval(() => { if (S.phase === 'bet') betTick(); }, 500); // ottelun kello: 2-ottelu.js
function warn(id, why, hiljaa) { // hiljaa = kutsuja kokoaa ilmoituksen itse
  const p = S.players.get(id); if (!p || p.out) return false;
  p.warn++;
  if (hiljaa) return p.out = p.warn >= MAX_WARN;
  if (p.warn >= MAX_WARN) { p.out = true; toast(`<span style="color:var(--bad)">${esc(p.name)} putosi turnauksesta</span> (3. varoitus: ${why})`, 4500); return true; }
  toast(`Varoitus ${p.warn}/3: <span style="color:var(--gold)">${esc(p.name)}</span> (${why})`, 3500); return false;
}
function closeBets() {
  const vain = [], ulos = [];
  for (const u of mustBet()) if (!veikannut(u)) (warn(u, '', true) ? ulos : vain).push(u);
  const ryhmat = [[ulos, 'Putosi turnauksesta (3. varoitus)', 'bad'], ...[2, 1].map(n => [vain.filter(u => S.players.get(u).warn === n), `Varoitus ${n}/3, ei veikannut`, 'gold'])].filter(([l]) => l.length);
  const rivit = ryhmat.flatMap(([l, otsikko, vari]) => { // kahden laudan näkymässä ilmoitus on yksi rivi: pitkä lista näytetään peräkkäisinä riveinä, ettei se peitä pelaajien nimiä
    const nimet = l.slice(0, 10).map(pname), osat = [[]]; let pit = 0;
    for (const n of nimet) { if (S.toka && pit + n.length > 85) { osat.push([]); pit = 0; } osat.at(-1).push(n); pit += n.length + 2; }
    return osat.map((o, i) => `${otsikko}: <span style="color:var(--${vari})">${o.map(esc).join(', ')}</span>${i === osat.length - 1 && l.length > 10 ? ` ja ${l.length - 10} muuta` : ''}`);
  });
  S.edVeikkaajat = new Set(veikattavat().flatMap(v => [...v.bets.keys()]));
  if ([S.cur, S.toka].some(m => m && (gone(m.a) || gone(m.b)))) return toBracket();
  JomaLataa.poyta(); // baaripöydän kuvat valmiiksi ennen juomataukoa
  O.aloita();
  if (S.toka) rivit.forEach((r, i) => later(() => toast(r, 3500), i * 3300)); else if (rivit.length) toast(rivit.join('<br>'), 5000);
}

/* ---------- tulos ja juomat ---------- */
const toResult = (w, l, how) => tulos([{ m: S.cur, w, l, how, bets: S.bets }]);
function tulos(ottelut) { // [{ m, w, l, how, bets }]: yksi ottelu tai kaksi rinnakkaista
  settle(); S.phase = 'result'; show('result'); nextBtn(jatko()); // settle: pudonneiden vastustajat etenevät heti, joten tiedetään jo nyt, päättyikö turnaus
  const mestari = S.rounds.at(-1)[0].w, final = mestari != null && ottelut.some(o => o.w === mestari);
  $('winner').innerHTML = `<small>${final ? 'Turnauksen voittaja' : 'Jatkoon'}</small>${ottelut.map(o => esc(pname(o.w))).join(' <span class="ja">ja</span> ')}`;
  const rows = [], juojat = new Map(), juo = (id, name, why) => { const d = juojat.get(id); if (d) { d.n++; if (!d.why.includes(why)) d.why += ' · ' + why; } else juojat.set(id, { id, name, why, n: 1, done: false }); };
  for (const o of ottelut) juo(o.l, pname(o.l), o.how === 'pudotus' ? 'putosi' : o.how === 'luovutus' ? 'luovutti' : 'hävisi');
  const selite = [];
  for (const { m, w, l, how, bets } of ottelut) {
    const right = [];
    bets.forEach((b, u) => { const ok = [m.a, m.b][b.pick] === w; if (ok) right.push(b.name); const st = S.betStats.get(u) ?? { name: b.name, a: 0, c: 0 }; st.a++; st.c += ok; S.betStats.set(u, st); rows.push({ name: b.name, p: ok ? 1 : 0, d: 0, a: 1, c: ok ? 1 : 0, lp: ok ? 4 : 1 }); if (!ok && $('setBetDrink').checked) juo(u, b.name, 'veikkasi väärin'); });
    kirjaaLp(pname(w), 10); if (!['pudotus', 'luovutus', 'molemmat poissa'].includes(how)) kirjaaLp(pname(l), 2);
    if (bets.size >= 3 && !right.length) window.JomaKooste?.hetki({ key: 'ylla-' + w, ic: '💥', t: 'Yllätysvoitto', n: pname(w), s: `yksikään ${bets.size} veikkaajasta ei uskonut`, w: 70 + bets.size });
    if (/arpa/.test(how)) window.JomaKooste?.hetki({ key: 'arpa', ic: '🎲', t: 'Arpa ratkaisi', n: pname(w), s: 'suorat menivät tasan, onni suosi', w: 40 });
    if (bets.size) selite.push(S.toka ? `${esc(pname(w))}: oikein veikkasi ${right.length}/${bets.size}` : `Oikein veikkasi ${right.length}/${bets.size}${right.length ? ': ' + right.slice(0, 12).map(esc).join(', ') + (right.length > 12 ? ` +${right.length - 12} muuta` : '') : ''}`);
  }
  S.drinkers = [...juojat.values()];
  S.drinkers.forEach(d => { S.drinks[d.name] = (S.drinks[d.name] || 0) + d.n; rows.push({ name: d.name, p: 0, d: d.n, a: 0 }); });
  record(rows); tallenna();
  $('rWarn').innerHTML = (selite.length ? selite.join(' · ') + '. ' : '') + outList();
  S.drinkStart = 0; drawDrinkers(true); // juominen alkaa vasta pöytäesittelyn ja lähtölaskennan jälkeen
}
const jatko = () => nextMatch() ? 'Kaavioon' : 'Lopputulokset';
function outList() { const o = S.order.filter(u => S.players.get(u).out && !S.players.get(u).luov).map(u => esc(pname(u))); return o.length ? `<span class="out">Pudonneet varoituksilla: ${o.join(', ')}</span>` : ''; }
/* kuvallinen baaripöytä (js/yhteiset/baaripoyta.js): sama kuin Biisivisassa, omat !juoma-juomat lasissa */
let pub = null;
function pubPeople(list) {
  const P = S.juomat.all();
  return list.map(d => { const host = !!S.channel && d.id === S.channel;
    return { id: d.id, name: d.name, why: d.why, n: d.n || 1, done: d.done, f: d.f, host, token: host ? '★' : /veikka/.test(d.why) ? '?' : '✗', tokBg: /veikka/.test(d.why) ? '' : 'linear-gradient(130deg,#ff9aa8,#ff3b5c)',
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
    pub.countdown(() => { if (S.phase !== 'result' || S.resTok !== tok) return; S.drinkStart = performance.now(); drawDrinkers(); }); } });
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
  d.done = true; const f = Math.round((performance.now() - S.drinkStart) / 100) / 10; d.f = f; JOK('juomakuittaus ✓ aika ' + d.f + ' s');
  const rec = recordKip(d.name, f);
  if (f < fastest.f) { fastest.f = f; fastest.name = d.name; }
  toast(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}${esc(d.name)} joi ${fi(f)} s:ssa`);
  drawDrinkers();
}

/* ---------- loppu ---------- */
function toEnd() {
  S.phase = 'end'; show('end'); $('toast').innerHTML = ''; nextBtn('Uusi turnaus'); drawJono();
  const fin = S.rounds.at(-1)[0], champ = fin.w;
  if (champ) recordWin(pname(champ));
  $('champ').innerHTML = champ ? `<small>Mestari</small>${esc(pname(champ))}` : '<small>Ei voittajaa</small>Kaikki putosivat';
  const bets = [...S.betStats.values()].filter(b => b.c).sort((a, b) => b.c - a.c || a.a - b.a).slice(0, 5);
  const drinks = Object.entries(S.drinks).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const c = db()[chKey()] || {}, wins = Object.entries(c.games?.[GAME_ID]?.wins || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 5);
  const list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  const siirtotietaja = [...S.osumat.values()].sort((a, b) => b.n - a.n)[0];
  $('endGrid').innerHTML =
    `<div class="card"><h3>Paras veikkaaja</h3>${list(bets, b => `<li>${esc(b.name)} <b>${JomaNum.html(b.c + '/' + b.a, { koko: '1.3em', efekti: 'pomppu' })}</b></li>`, 'Kukaan ei veikannut oikein.')}${siirtotietaja ? `<p style="margin:10px 0 0">Siirtotietäjä: <b style="color:var(--gold)">${esc(siirtotietaja.name)}</b>, ${siirtotietaja.n} ${siirtotietaja.n === 1 ? 'osuma' : 'osumaa'}</p>` : ''}</div>` +
    `<div class="card"><h3>Illan juojat</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${JomaNum.html(v, { vari: 'punainen', koko: '1.3em', efekti: 'pomppu' })}</b></li>`, 'Ei juomia.')}${fastest.name ? `<p style="margin:10px 0 0">Nopein juoja: <b style="color:var(--gold)">${esc(fastest.name)}</b> ${fi(fastest.f)} s</p>` : ''}</div>` +
    `<div class="card"><h3>Kaikkien aikojen mestarit</h3>${list(wins, ([n, v], i) => `<li>${esc(n)} <b>${JomaNum.html(v, { vari: 'kulta', koko: '1.3em', efekti: i ? '' : 'hehku' })}</b></li>`, '–')}${fast.length ? `<h3 style="margin-top:14px">Nopeimmat juojat</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${fi(v.f)} s</b></li>`, '')}` : ''}</div>`;
  koosteTurnaus(fin, champ, bets, drinks); tallenna();
}
function koosteTurnaus(fin, champ, bets, drinks) { // illan kooste -kortti
  if (!window.JomaKooste) return; const ru = champ && [fin.a, fin.b].find(u => u !== undefined && u !== champ);
  const pal = [], th = drinks[0], b = bets[0];
  if (b) pal.push({ ic: '🔮', t: 'Paras veikkaaja', n: b.name, s: `${b.c}/${b.a} veikkausta oikein` });
  if (th) pal.push({ ic: '🍺', t: 'Illan janoisin', n: th[0], s: kpl(th[1], 'juoma', 'juomaa') });
  if (fastest.name) pal.push({ ic: '⚡', t: 'Nopein juoja', n: fastest.name, s: `kippis ${fi(fastest.f)} sekunnissa` });
  const pelatut = S.rounds.flat().filter(m => m.how).length, juotuja = Object.values(S.drinks).reduce((s, v) => s + v, 0); // how vain pelatuilla: vapaakierros ei ole matsi
  JomaKooste.valmis({ kanava: S.channel, voittaja: champ ? { n: pname(champ), v: 'Turnauksen mestari', s: kpl(S.players.get(champ)?.w || 0, 'voitto', 'voittoa') } : null,
    top: ru ? [{ n: pname(ru), v: 'finaali' }] : [], palkinnot: pal,
    luvut: [[S.order.length, 'pelaajaa'], [pelatut, pelatut === 1 ? 'matsi' : 'matsia'], [juotuja, juotuja === 1 ? 'juoma' : 'juomaa'], [fastest.name ? fi(fastest.f) + ' s' : '', 'nopein kippis']] });
}
function reset() {
  clearTimers(); S.players = new Map(); S.order = []; S.rounds = []; S.cur = null; S.drinks = Object.create(null); S.betStats = new Map(); S.game = Object.create(null);
  fastest.name = ''; fastest.f = Infinity; S.matchNo = 0; S.viiveBet = 0; S.lohko = 0; S.toka = null; S.osumat.clear(); S.edVeikkaajat = null;
  for (const [u, name] of S.jono) { S.players.set(u, { id: u, name, warn: 0, out: false, lost: false, w: 0 }); S.order.push(u); } S.jono = new Map(); // jonosta suoraan aulaan
  toLobby();
}

/* ---------- ottelu, yleisö ja muisti omissa tiedostoissaan (2-ottelu.js, 3-yleiso.js, 4-muisti.js) ---------- */
const viive = () => JomaPisteet.viive();
const R = { S, $, esc, pname, setRing, JNO, JOK, show, nextBtn, later, warn, place, onJuontaja, viiveVara, viive, turnSec, kokoSec, tulos, toBracket, toLobby, reset, tallenna: () => tallenna(), O: () => O };
const O = RistiOttelu(R); R.yleiso = RistiYleiso(R, () => O);
const muisti = RistiMuisti(R); function tallenna() { muisti.talteen(); }
function jatkaTurnausta(o) { valitseTila(); $('channel').value = o.ch; connect(o); }

/* ---------- juontaja ---------- */
function advance() {
  switch (S.phase) {
    case 'lobby': if (S.order.length >= 2) { window.JomaKooste?.nollaa(); buildBracket(); toBracket(); } break;
    case 'bracket': toBet(); break;
    case 'result': toBracket(); break;
    case 'play': O.ohita(); break; // vain kun vuorossa oleva on selvästi poissa
    case 'end': reset(); break;
  }
}
// juontajan painallus: tuplapainallus ei saa ohittaa juuri vaihtunutta vaihetta eikä pyyhkiä lopputuloksia
function painallus() { if (performance.now() - S.vaiheT > (S.phase === 'end' ? 3000 : 600)) advance(); }
$('next').onclick = painallus;
const juotuLoppu = () => !S.drinkers.length || S.drinkStart && (S.drinkers.every(d => d.done) || performance.now() - S.drinkStart > JomaBaari.AIKA * 1000);
if (window.JomaDuel) JomaDuel.esta = () => ['bet', 'play', 'won'].includes(S.phase) || S.phase === 'result' && !juotuLoppu(); // kaksintaistelu ei peitä veikkausta, siirtovuoroja eikä juomista
setInterval(() => { // JOUHEVA: tulosnäkymä jatkuu kaavioon itsestään, kun juotu (tai aika loppui)
  if (S.phase !== 'result') return; const L = S.drinkers || [], k = 'r' + S.resTok;
  if (!L.length) return arm(k, jatko(), 8000);
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', jatko(), 4000);
  if (performance.now() - S.drinkStart >= JomaBaari.AIKA * 1000) arm(k + 't', jatko(), JomaBaari.jatko());
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.closest?.('.aika') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (S.phase === 'connect' && e.target.closest?.('button,a')) return; // näppäimistöllä valittu nappi tekee oman työnsä
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else painallus(); }
});
if (TEST) window.RN = { chat: (u, t) => onChat(u.toLowerCase(), u, t), S, advance, painallus, connect: () => { valitseTila(); connect(); }, toResult, toEnd, O, yleiso: R.yleiso };
/* Valikkonappi (Ilari 2026-12-18): kesken olevasta pelistä varmistus, viimeksi käytetty kanava valmiiksi kenttään */
if (window.JomaNav) {
  JomaNav.busy = () => S.phase === 'lobby' ? S.order.length > 0 : ['play', 'won', 'bet', 'bracket', 'result'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect: () => { valitseTila(); connect(); }, show, drawDrinkers }; // vain ?debug: chat-lokin ja baaripöydän testit
/* juontajan hiirivastaus (Ilari 2026-12-19): klikkaus = sama teksti chattiin juontajan nimellä */
if (window.JomaHiiri) {
  JomaHiiri.on('#lobby .card.join', () => S.phase === 'lobby' ? '!pelaa' : null);
  JomaHiiri.on('#bet .card.side', el => S.phase === 'bet' && S.betPair ? String((el.closest('#vs2') ? S.betPair2 : S.betPair)[el.classList.contains('o') ? 1 : 0]) : null);
  JomaHiiri.on('#saanto .sk', el => S.phase === 'bracket' && S.aanestys ? el.querySelector('code').textContent : null);
  JomaHiiri.on('#boardWrap .c,#duo .c', el => { const k = +el.id.slice(1), oma = O.omaPeli(S.channel), i = el.id[0] === 'd' ? 1 : 0; // ottelijana vain omalle laudalle, muuten siirtoveikkaus
    return S.phase === 'play' && k >= 0 && (!oma || oma.done || oma.i === i) ? COLS[k % N] + (Math.floor(k / N) + 1) : null; });
}
{ // kesken jäänyt turnaus: F5 jatkaa heti, muuten Jatka-nappi alkuruudussa
  const o = muisti.lue(); if (o) { $('jatka').textContent = muisti.kuvaus(o); $('jatka').classList.remove('hidden'); $('jatka').onclick = () => jatkaTurnausta(o); if (muisti.f5()) jatkaTurnausta(o); }
}
})();
