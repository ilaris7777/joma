'use strict';
/* Megaruksi: 1-tila-ja-aula.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
const GAME_ID = 'megaruksi', N = 20, COLS = 'abcdefghijklmnopqrst';
const MAX_WARN = 3, MAX_MISS = 6; // MAX_MISS: näin monta aikakatkaisua peräkkäin (kaikki pelaajat) päättää matsin
const LEVELS = [0, 3, 7, 11, 16]; // XP tasoille 1–5 (simuloitu: tyokalut/megaruksi/simu.cjs)
const TEST = /[?&]testi\b/.test(location.search);
const PREF_KEY = 'megaruksi_asetukset';
const TEAM = ['Ristit', 'Nollat'], MARK = ['✕', '◯'];
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cname = k => COLS[k % N].toUpperCase() + (Math.floor(k / N) + 1);

/* ---------- ruutujen erikoisuudet ---------- */
// f: v = voima, t = taika, o = onni; s: s/m/b koko
const FX = {
  Ko: { n: 'Kolikko', f: 'o', s: 's', d: '+1 XP lisää' },
  Ki: { n: 'Kilpi', f: 't', s: 's', d: 'tätä merkkiä ei voi poistaa eikä muuttaa' },
  Kr: { n: 'Kiire', f: 't', s: 's', d: 'vastustajan seuraava vuoro on lyhyt' },
  Va: { n: 'Varaus', f: 't', s: 's', d: 'nuolen ruutu on vastustajalta kielletty 2 vuoroa', dir: 1 },
  Kv: { n: 'Kivikasvu', f: 'v', s: 's', d: 'nuolen tyhjä ruutu muuttuu kiveksi', dir: 1 },
  To: { n: 'Tönäisy', f: 'v', s: 's', d: 'viereinen vastustajan merkki siirtyy ruudun poispäin' },
  Is: { n: 'Isku', f: 'v', s: 'm', d: 'lähin vastustajan merkki nuolen suunnassa poistuu', dir: 1 },
  Ha: { n: 'Haara', f: 't', s: 'm', d: 'nuolen tyhjään pikkuruutuun tulee myös oma merkki', dir: 1 },
  Ar: { n: 'Arkku', f: 'o', s: 'm', d: 'valitse 1 kahdesta esineestä' },
  Po: { n: 'Portaali', f: 'o', s: 'm', d: 'merkki ilmestyy myös portaalin parille' },
  Ba: { n: 'Baaritiski', f: 'o', s: 'm', d: 'valitse vastustajasta juoja' },
  Ku: { n: 'Kirottu', f: 'o', s: 'm', d: 'juot itse huikan, +2 XP' },
  Rä: { n: 'Räjähdys', f: 'v', s: 'b', d: 'vastustajan merkit 3×3-alueelta poistuvat' },
  Kä: { n: 'Käännytys', f: 't', s: 'b', d: 'viereinen vastustajan merkki muuttuu omaksi' },
  Li: { n: 'Lisävuoro', f: 'o', s: 'b', d: 'heti uusi siirto' },
  Ja: { n: 'Jackpot', f: 'o', s: 'b', d: 'hahmo nousee tason' }
};
const SMALL = [['Ko', 60], ['Ki', 50], ['Va', 60], ['Kv', 30], ['To', 25]]; // Kiirettä ei enää arvota: striimin viive söi vuoron
const pickW = w => { let s = w.reduce((a, b) => a + b[1], 0), r = Math.random() * s; for (const [k, v] of w) if ((r -= v) < 0) return k; return w[0][0]; };
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], ARROW = ['→', '↓', '←', '↑'];

/* ---------- esineet ---------- */
const ITEMS = {
  pommi: { n: 'Pommi', u: 'pommi d5', d: 'tyhjentää 3×3-alueen merkeistä' },
  tupla: { n: 'Tuplasiirto', u: 'tupla e5 f6', d: 'kaksi merkkiä yhdellä vuorolla' },
  varasta: { n: 'Varastus', u: 'varasta g7', d: 'vastustajan merkki omaksi' },
  kilpi: { n: 'Kilpi', u: 'kilpi h8', d: 'omat merkit 3×3-alueella suojaan 8 vuoroksi' },
  kivi: { n: 'Kivi', u: 'kivi j10', d: 'tyhjä ruutu kiveksi' },
  tyonna: { n: 'Työntö', u: 'tyonna c4 c5', d: 'siirrä oma merkki viereiseen tyhjään' },
  jaadyta: { n: 'Jäädytys', u: 'jaadyta', d: 'vastustajan seuraava menettää vuoronsa' },
  peili: { n: 'Peili', u: 'peili', d: 'torjuu vastustajan seuraavan hyökkäyksen (ilmainen)', free: 1 },
  aika: { n: 'Aikapullo', u: 'aika', d: '+10 s tähän vuoroon ja kelloon (ilmainen)', free: 1 }
};
const COMMON = ['pommi', 'kivi', 'tyonna', 'aika', 'kilpi'], RARE = ['tupla', 'varasta', 'jaadyta', 'peili', 'kilpi'];
const FAM_REWARD = { v: ['pommi', 'tyonna'], t: ['peili', 'jaadyta'], o: null };

/* ---------- luokat ---------- */
const CLASSES = {
  ritari: { n: 'Ritari', ic: '🛡️', d: 'puolustus', ab: [
    { n: 'Kilpimuuri', p: 1, d: 'omat merkit 4 suoran osana eivät poistu eivätkä muutu' },
    { n: 'Torju', cd: 4, free: 1, u: 'kyky h7', d: 'kivi mihin tahansa, saat silti siirtää' },
    { n: 'Linnoitus', p: 1, d: 'isku, räjähdys, tönäisy ja käännytys eivät osu omiin' },
    { n: 'Ajan kelaus', once: 1, u: 'kyky', d: 'vastustajan edellisen siirron merkit poistuvat' }] },
  velho: { n: 'Velho', ic: '🧙', d: 'hyökkäys', ab: [
    { n: 'Tulipallo', cd: 8, free: 1, u: 'kyky h7', d: 'poistaa vastustajan merkin mistä tahansa, ei vie vuoroa' },
    { n: 'Ketjusalama', p: 1, d: 'tulipallo poistaa myös viereisen vastustajan merkin' },
    { n: 'Voimistus', p: 1, d: 'isku, tönäisy, kivikasvu ja pyörre toimivat tuplana' },
    { n: 'Meteorisade', once: 1, u: 'kyky a1 b2 c3', d: '3 räjähdystä valitsemiisi kohtiin' }] },
  varas: { n: 'Varas', ic: '🦹', d: 'huijaus', ab: [
    { n: 'Näppärä', p: 1, d: 'vastustajan arkusta saat hylätyn esineen' },
    { n: 'Taskuvaras', cd: 10, u: 'kyky g7', d: 'vastustajan merkki omaksi' },
    { n: 'Varjo', p: 1, d: 'taskuvaras ei vie vuoroa' },
    { n: 'Suurvarkaus', once: 1, u: 'kyky g7 h8', d: '2 vastustajan merkkiä omiksi' }] },
  rakentaja: { n: 'Rakentaja', ic: '🧱', d: 'kontrolli', ab: [
    { n: 'Muurari', cd: 4, free: 1, u: 'kyky j10', d: 'kivi mihin tahansa, ei vie vuoroa' },
    { n: 'Portaalinvetäjä', cd: 8, u: 'kyky a1 t20', d: 'oma portaalipari kahteen tyhjään ruutuun' },
    { n: 'Arkkitehti', p: 1, u: 'siirra c4 c5', d: 'siirrä oma merkki viereiseen joka vuoro siirron lisäksi' },
    { n: 'Muuri', once: 1, u: 'muuri c4 h4', d: 'enintään 6 ruudun kivirivi suoraan linjaan' }] }
};
const CLASS_KEYS = ['ritari', 'velho', 'varas', 'rakentaja'];

/* ---------- tila ---------- */
const S = {
  channel: '', phase: 'connect', teams: [[], []], queue: [[], []], names: new Map(), warn: new Map(),
  matchNo: 0, bets: new Map(), betEnd: 0, betNums: [1, 2], flip: 0,
  pieces: [], cellP: [], T: null, order: [], ti: 0, turnNo: 0, moves: 0, turnEnd: 0, turnId: 0, paused: 0,
  choiceQ: [], choice: null, line: null, ended: false, matchDrinks: [], drinkers: [], drinkStart: 0,
  drinks: Object.create(null), betStats: new Map(), game: Object.create(null), /* nimi avaimena: ei perittyjä avaimia */ juomat: new Map(), timers: [], effects: {}, cheers: new Map(), hist: [], fog: 0, wins: Object.create(null), miss: 0, poissa: new Set()
};
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };
const later = (f, ms) => S.timers.push(setTimeout(f, ms));
const pname = u => S.names.get(u) || u;

let AIKA = { vuoro: 20, koko: 120 }; // suositus: vuoroaika ja kokonaisaika / pelaaja (s), kello js/yhteiset/kello.js
try { const p = JSON.parse(localStorage.getItem(PREF_KEY)) || {}; AIKA = JomaKello.tallennettu(p, AIKA); if (p.v >= 2) { if (p.bet) $('setBet').value = p.bet; } /* v2: oletusajat nostettu 25 s:iin striimiviiveen takia */ if (p.betDrink === false) $('setBetDrink').checked = false; } catch {}
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify({ v: 3, turn: AIKA.vuoro, koko: AIKA.koko, bet: $('setBet').value, betDrink: $('setBetDrink').checked })); } catch {} };
['setBet', 'setBetDrink'].forEach(id => $(id).onchange = savePrefs);
AIKA = JomaKello.asetukset($('aika'), AIKA, savePrefs);
const kello = JomaKello.luo();
const turnSec = () => AIKA.vuoro, betSec = () => +$('setBet').value;
const kiireSec = () => Math.min(turnSec(), 8); // Kiire: 8 s; katsojan viive hyvitetään turnTickissä (viiveVara)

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
  _c: null, _t: -1e9,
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
function record(rows) {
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
function recordWin(name) { const d = db(); const c = chanDb(d); const w = c.games[GAME_ID].wins ??= {}; w[name] = (w[name] || 0) + 1; window.JomaKausi?.lisaa(c, GAME_ID, [{ name, lp: 10 }]); dbSave(d); S.wins[name] = (S.wins[name] || 0) + 1; }

/* ---------- näkymät ---------- */
const SECTIONS = ['connect', 'lobby', 'bet', 'play', 'result', 'end'];
function show(id) { S.vaiheT = performance.now(); if (id !== 'play') { $('drinkPop').classList.add('hidden'); if ($('toast').parentNode !== document.body) document.body.append($('toast')); } SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); $('endNight').classList.toggle('hidden', !['lobby', 'result'].includes(id) || !S.matchNo); }
let autoT = 0, armed = '';
function nextBtn(label, auto) { // JOUHEVA: auto = ms, jonka jälkeen etenee itsestään (välilyönti heti)
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); armed = ''; bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstChild.textContent = label + ' ';
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(autoEteen, auto); }
}
function autoEteen() { if (window.JomaDuel?.auki?.()) { autoT = setTimeout(autoEteen, 1000); return; } advance(); } // !valitus-kaksintaistelun ajan peli odottaa
function arm(key, label, ms) { if (armed === key) return; nextBtn(label, ms); armed = key; }
// ilmoitukset pelin aikana tiimikortin alaosaan, ettei lauta peity: juomailmoitus juojan puolelle, muut toiselle puolelle
function ilmoPaikka(t) { const a = $('tc' + t).parentNode, b = $('tc' + (t ^ 1)).parentNode; if ($('drinkPop').parentNode !== a) a.append($('drinkPop')); if ($('toast').parentNode !== b) b.append($('toast')); }
function toast(html, ms = 3200) { const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > (S.phase === 'play' ? 3 : 4)) $('toast').firstChild.remove(); }
function feed(html) { $('feed').innerHTML = html; }
function setRing(el, left, total) {
  if (!el) return; const c = el.querySelector('.fg'), L = 2 * Math.PI * 44, o = Math.round(400 * Math.max(0, left) / total) / 400;
  if (c._o !== o) { c._o = o; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - o); } // piirretään vain, kun rengas tai luku oikeasti muuttuu (ei joka ruudulla)
  const t = el.querySelector('span'), n = String(Math.max(0, Math.ceil(left))); if (t.textContent !== n) t.textContent = n; el.classList.toggle('low', left <= 5);
}
const ringHtml = n => `<div class="ring"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44"/></svg><span>${n}</span></div>`;

/* ---------- chat ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; connect(); };
$('go').onclick = () => connect();
$('channel').onkeydown = e => { if (e.key === 'Enter') connect(); };
{ const k = new URLSearchParams(location.search).get('kanava'); if (k) $('channel').value = k; }
let ws = null, wsRetry = 0;
function status(t, on) { $('status').textContent = t; $('status').classList.toggle('on', !!on); }
function connect() {
  const ch = JomaChat.parse($('channel').value);
  if (!ch) { $('channel').focus(); return; }
  $('channel').value = ch; S.channel = ch; clearTimeout(wsRetry); savePrefs(); window.JomaNav?.setChannel(ch);
  $('back').href = 'ristinolla.html?kanava=' + encodeURIComponent(ch);
  if (ws) { ws.onclose = null; ws.close(); ws = null; }
  if (S.phase === 'connect') toLobby();
  if (TEST) { status('Testi #' + ch, true); return; }
  status('Yhdistetään kanavaan #' + ch + '…');
  ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });
}
const inMatch = u => S.teams[0].includes(u) || S.teams[1].includes(u);
const teamOf = u => S.teams[0].includes(u) ? 0 : S.teams[1].includes(u) ? 1 : -1;
const firstNum = t => { const m = t.match(/^!?(\d)(?!\d)/); return m ? +m[1] : null; };

// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  if (uid) UIDS.set(user, uid);
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim().replace(/[\u{E0000}-\u{E007F}\u200b-\u200d]/gu, '').trim(), t = raw.toLowerCase();
  S.names.set(user, name); S.poissa.delete(user);
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.{1,60}))?$/i);
  if (dm) { const v = (dm[1] || '').trim(); JOK('!juoma ' + v); return drinkCmd(user, name, v); }
  if (JomaChat.juotu(raw)) return drank(user, name);
  const jm = t.match(/^!(?:pelaa|join)\s*([12])?\b/);
  if (jm) { JOK('!pelaa'); return join(user, name, jm[1] ? +jm[1] - 1 : -1); }
  if (/^!pois\b/.test(t)) { JOK('!pois'); return leave(user); }
  const cm = t.match(/^!tsemppaa\s*([12])/);
  if (cm) { JOK('!tsemppaa ' + cm[1]); return cheer(user, +cm[1] - 1); }
  if (S.choice) { const n = firstNum(t); if (n != null && choiceVote(user, n)) return JOK('valintaääni ' + n); }
  if (S.phase === 'bet') {
    const n = firstNum(t); if (n == null) return JNO('veikkauksessa vain numero'); if (inMatch(user)) return JNO('pelaaja ei veikkaa omaa matsiaan');
    const i = S.betNums.indexOf(n); if (i < 0) return JNO('numero ' + n + ' ei ole veikkausnumero (' + S.betNums.join('/') + ')');
    if (onJuontaja(user) && performance.now() > S.betEnd) return JNO('juontajan aika loppui (viivevara on vain katsojille)');
    if (S.bets.get(user)?.pick !== i) { S.bets.delete(user); S.bets.set(user, { name, pick: i }); drawBets(user); } return JOK('veikkaus ' + n);
  }
  if (S.tap) { const n = firstNum(t); if (n != null && tapahtumaAani(user, n)) return JOK('tapahtumaääni ' + n); }
  if (S.phase === 'play' && !S.ended) {
    if (user !== curPlayer()) return JNO(inMatch(user) ? 'ei ole sinun vuorosi' : 'ei pelaa tätä matsia');
    if (kello.loppu()) { turnTick(S.turnId); return JNO('kokonaisaika loppui'); }
    if (S.choice && /^!?\d+\D*$/.test(t) && !parseCell(t)) return JNO('ei valinnan numero');
    JOK('pelikomento'); if (S.valissa || S.choice) S.odottaa = { u: user, t }; else command(t); // valinta tai vuoron jälkeinen tapahtuma kesken: siirto odottaa hetken
  }
}

const PICK_T = new Map();
function drinkCmd(user, name, rest) { // !juoma: vahvistus kuten muissa peleissä
  const now = Date.now(); if (now - (PICK_T.get(user) || 0) < 1500) return; PICK_T.set(user, now);
  rest = rest.replace(/\s+/g, ' ').slice(0, 40);
  if (!rest) { const d = S.juomat.get(user); return toast(d ? `${esc(name)}: juomasi on <b>${esc(d)}</b>` : `${esc(name)}: kirjoita <b>!juoma</b> ja juoman nimi, esim. !juoma lonkero`); }
  if (/^(?:pois|reset|auto)$/i.test(rest)) { S.juomat.delete(user); toast(`${esc(name)}: oma juoma poistettu, peli valitsee juoman`); }
  else { S.juomat.set(user, rest, name); const m = JomaBaari.drink(rest); toast(`<img src="baari/${encodeURI(m.file)}.webp" alt="" style="height:26px;vertical-align:-7px;margin-right:6px">${esc(name)}: <b>${esc(m.name)}</b>${m.fallback ? ' · tuntematon juoma, saat vesilasin 💧' : ''}`); }
  if (S.phase === 'play' && teamOf(user) >= 0) drawTeam(teamOf(user));
  if (S.phase === 'result') drawDrinkers();
}

/* ---------- aula ja jono ---------- */
function toLobby() { vapautaJuomat(); S.phase = 'lobby'; show('lobby'); document.querySelector('#lobby .help').prepend($('aika')); drawLobby(); nextBtn(S.matchNo ? 'Seuraava matsi' : 'Aloita matsi'); }
function join(user, name, want) {
  S.names.set(user, name);
  if (inMatch(user) && S.phase !== 'lobby') return JNO('pelaa jo');
  const nyt = [0, 1].find(t => S.teams[t].includes(user) || S.queue[t].includes(user));
  if (nyt != null) { // jo mukana: !pelaa1 / !pelaa2 vaihtaa tiimiä
    if (want < 0 || want === nyt) return JNO('on jo mukana');
    if (S.phase === 'lobby' && inMatch(user) && S.teams[want].length > 1) return toast(`${esc(name)}: ${TEAM[want]} on täynnä`);
    for (const a of [...S.teams, ...S.queue]) { const i = a.indexOf(user); if (i >= 0) a.splice(i, 1); }
  }
  let t = want;
  if (t < 0) t = (S.teams[0].length + S.queue[0].length) <= (S.teams[1].length + S.queue[1].length) ? 0 : 1;
  if (S.phase === 'lobby' && S.teams[t].length < 2) S.teams[t].push(user); else S.queue[t].push(user);
  if (S.phase === 'lobby') drawLobby(true); else toast(`${esc(name)} jonossa: ${TEAM[t]}`);
}
function leave(user) {
  if (['bet', 'play'].includes(S.phase) && inMatch(user)) return JNO('kesken matsin ei voi poistua');
  for (const a of [...S.teams, ...S.queue]) { const i = a.indexOf(user); if (i >= 0) a.splice(i, 1); }
  if (S.phase === 'lobby') drawLobby(); // jonosta täytetään vain aulassa: kesken matsin ei uusia pelaajia tiimiin (drawLobby täyttää)
}
function fillFromQueue(kaikki) { // kaikki = matsi alkaa: vajaakin tiimi täytetään toisen tiimin jonosta
  for (const t of [0, 1]) {
    while (S.teams[t].length < 2 && S.queue[t].length) S.teams[t].push(S.queue[t].shift());
    const o = t ^ 1; // tyhjä tiimi täytetään toisen tiimin jonosta
    while (S.teams[t].length < (kaikki ? 2 : 1) && S.queue[o].length) S.teams[t].push(S.queue[o].shift());
  }
}
function drawLobby(anim) {
  fillFromQueue();
  for (const t of [0, 1]) {
    $('slots' + t).innerHTML = [0, 1].map(i => { const u = S.teams[t][i]; return u ? `<div class="slot f" style="${anim ? '' : 'animation:none'}">${esc(pname(u))}</div>` : `<div class="slot">Vapaa paikka</div>`; }).join('');
    $('q' + t).innerHTML = S.queue[t].length ? `Jonossa: <b>${S.queue[t].map(u => esc(pname(u))).join(', ')}</b>` : 'Jono tyhjä';
  }
  $('next').disabled = !(S.teams[0].length && S.teams[1].length);
}

/* ---------- veikkaus ---------- */
function toBet() {
  S.phase = 'bet'; S.matchNo++; S.bets = new Map(); S.viiveBet = 0; show('bet'); nextBtn(null);
  S.betNums = S.matchNo % 2 ? [1, 2] : [3, 4];
  arvoTeema();
  $('betAsk').innerHTML = `Kumpi voittaa? Kirjoita chattiin <code>${S.betNums[0]}</code> tai <code>${S.betNums[1]}</code>`;
  $('betN0').textContent = S.betNums[0]; $('betN1').textContent = S.betNums[1];
  $('betA').innerHTML = '✕ Ristit<br><small style="font-size:.6em">' + S.teams[0].map(u => esc(pname(u))).join(' & ') + '</small>';
  $('betB').innerHTML = '◯ Nollat<br><small style="font-size:.6em">' + S.teams[1].map(u => esc(pname(u))).join(' & ') + '</small>';
  drawBets(); S.betEnd = performance.now() + betSec() * 1000; betTick(S.matchNo);
}
function drawBets(uusi) { // uusi = juuri veikannut: vain hänen nimensä animoituu (sama kuin Turnauksessa)
  const v = [[], []]; S.bets.forEach((b, u) => v[b.pick].push([b.name, u]));
  ['A', 'B'].forEach((k, i) => {
    const el = $('v' + k), nimet = v[i].map(([n, u]) => `<span${u === uusi ? '' : ' style="animation:none"'}>${esc(n)}</span>`);
    let pois = 0; el.innerHTML = nimet.join('');
    while (el.scrollHeight > el.clientHeight + 2 && pois < nimet.length - 1) { pois++; el.innerHTML = `<span style="animation:none">+${pois}</span>` + nimet.slice(pois).join(''); } // ei mahdu: vanhimmat luvuksi, uusin veikkaaja näkee aina nimensä
  });
}
/* Kellot piirtyvät ruudunpäivityksen tahdissa, mutta selain pysäyttää sen piilossa olevassa ikkunassa: ajastin pitää veikkauksen, vuoron ja valinnan käynnissä. */
const RAF = {}, kehys = (k, f) => { cancelAnimationFrame(RAF[k]); RAF[k] = requestAnimationFrame(f); };
setInterval(() => { if (S.phase === 'bet') betTick(S.matchNo); else if (S.phase === 'play' && !S.ended) { if (S.choice) choiceTick(S.choice.id); else turnTick(S.turnId); } }, 500);
function betTick(m) {
  if (S.phase !== 'bet' || m !== S.matchNo) return;
  const left = (S.betEnd - performance.now()) / 1000; setRing($('betRing'), Math.max(0, left), betSec());
  if (left <= -viiveVara()) return startMatch();
  if (left <= 0 && S.viiveBet !== m) { S.viiveBet = m; $('betAsk').textContent = 'Aika loppui, odotetaan striimin viivettä…'; }
  kehys('bet', () => betTick(m));
}

/* ---------- laudan generointi (säännöt suunnitelmasta) ---------- */
function genBoard() {
  const P = [], cp = Array(N * N).fill(-1);
  const mir = ([x, y]) => [N - 1 - x, N - 1 - y];
  const edge = (x, y) => Math.min(x, y, N - 1 - x, N - 1 - y);
  const free = cells => cells.every(([x, y]) => x >= 0 && y >= 0 && x < N && y < N && cp[y * N + x] < 0);
  function place(cells, kind) {
    const m = cells.map(mir), all = cells.concat(m);
    if (new Set(all.map(c => c + '')).size < all.length || !free(all)) return false;
    if (kind !== 'one') for (const [x, y] of all) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && cp[Y * N + X] >= 0 && P[cp[Y * N + X]].kind !== 'one') return false;
    }
    const ids = [];
    for (const set of [cells, m]) { const id = P.length; P.push({ id, kind, cells: set.map(([x, y]) => y * N + x), owner: 0, q: [0, 0, 0, 0] }); set.forEach(([x, y]) => cp[y * N + x] = id); ids.push(id); }
    P[ids[0]].mate = ids[1]; P[ids[1]].mate = ids[0];
    return true;
  }
  const shapes = { sq: [[0, 0], [1, 0], [0, 1], [1, 1]], h: [[0, 0], [1, 0]], v: [[0, 0], [0, 1]], L: [[0, 0], [0, 1], [1, 1]], J: [[1, 0], [0, 1], [1, 1]] };
  const centers = [], far = (x, y, d) => centers.every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) >= d);
  function tryZ(n, sh) { let k = 0, t = 0; while (k < n && t < 20000) { t++; const x = rnd(N), y = rnd(N); const cells = shapes[sh].map(([a, b]) => [x + a, y + b]); if (!cells.every(([a, b]) => edge(a, b) >= 2)) continue; if (!(far(x, y, 4) && far(N - 1 - x, N - 1 - y, 4))) continue; if (place(cells, 'big')) { k++; centers.push([x, y], [N - 1 - x, N - 1 - y]); } } }
  tryZ(2, 'h'); tryZ(2, 'v'); tryZ(1, 'L'); tryZ(1, 'J');
  { let k = 0, t = 0; const sp = []; while (k < 6 && t < 20000) { t++; const x = 6 + rnd(8), y = 6 + rnd(8); if (sp.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) < 2)) continue; if (place([[x, y]], 'split')) { k++; sp.push([x, y], [N - 1 - x, N - 1 - y]); } } }
  { let k = 0, t = 0; const rk = []; const kivia = S.teema?.kivet || 6, kesk = kivia > 6 ? 8 : 6; while (k < kivia && t < 20000) { t++; const x = rnd(N), y = rnd(N); if (x >= kesk && x < N - kesk && y >= kesk && y < N - kesk) continue; if (rk.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) < (kivia > 6 ? 2 : 3))) continue; if (place([[x, y]], 'rock')) { k++; rk.push([x, y], [N - 1 - x, N - 1 - y]); } } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (cp[y * N + x] < 0) { const [mx, my] = mir([x, y]); if (cp[my * N + mx] >= 0) continue; place([[x, y]], 'one'); }
  // vaikutukset
  const pairs = []; P.forEach(p => { if (p.id < p.mate) pairs.push([p, P[p.mate]]); });
  const ctr = p => { const xs = p.cells.map(k => k % N), ys = p.cells.map(k => Math.floor(k / N)); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
  const setE = (pr, e) => { const d = rnd(4); pr[0].e = e; pr[0].d = d; pr[1].e = e; pr[1].d = (d + 2) % 4; };
  const placed = [];
  const ok = (pr, c, big) => { const [x, y] = ctr(pr[0]); return placed.every(q => { const dd = Math.min(...q.pr.map(p => { const [a, b] = ctr(p); return Math.max(Math.abs(a - x), Math.abs(b - y)); })); return dd >= (q.big && big ? 5 : (q.big || big) ? 2 : (q.c === c ? 3 : 1)); }); };
  const jako = ruutujako(), bigList = shuffle(jako.big), medList = shuffle(jako.med); // matsin teema (5-chat-ja-teemat.js)
  for (const pr of shuffle(pairs.filter(p => p[0].kind === 'big'))) { const c = bigList.length && Math.random() < .6 ? bigList.pop() : medList.pop(); setE(pr, c); placed.push({ pr, c, big: FX[c].s === 'b' }); }
  const singles = shuffle(pairs.filter(p => p[0].kind === 'one'));
  const ed = p => edge(p.cells[0] % N, Math.floor(p.cells[0] / N));
  for (const c of bigList) { const pr = singles.find(p => !p[0].e && ed(p[0]) >= 3 && ok(p, c, true)); if (pr) { setE(pr, c); placed.push({ pr, c, big: true }); } }
  for (const c of medList) { const pr = singles.find(p => !p[0].e && ed(p[0]) >= 1 && ok(p, c, false)); if (pr) { setE(pr, c); placed.push({ pr, c, big: false }); } }
  for (const pr of singles) if (!pr[0].e) setE(pr, pickW(SMALL));
  for (const pr of pairs) if (pr[0].kind === 'split') { const e = [0, 1, 2, 3].map(() => pickW(SMALL)); pr[0].e = e; pr[1].e = [e[3], e[2], e[1], e[0]]; const d = rnd(4); pr[0].d = d; pr[1].d = (d + 2) % 4; }
  // portaalit: Po-ruudut parittain peilikuvansa kanssa
  P.forEach(p => { if (p.e === 'Po') p.portal = p.mate; });
  S.pieces = P; S.cellP = cp; teemaReunat();
}

/* ---------- matsi ---------- */
function newTeam(t) { return { t, xp: 0, lvl: 1, fam: { v: 0, t: 0, o: 0 }, famGot: { v: 0, t: 0, o: 0 }, cls: null, bag: [], cd: {}, used: {}, cheer: 0, skip: 0, short: 0, mirror: 0, archUsed: -1, lvlUpShown: 1 }; }
function startMatch() {
  JomaLataa.poyta(); // baaripöydän kuvat valmiiksi ennen juomataukoa
  S.phase = 'play'; show('play'); nextBtn(null);
  genBoard(); S.T = [newTeam(0), newTeam(1)];
  const a = S.teams[0], b = S.teams[1];
  S.order = [a[0], b[0], a[1] || a[0], b[1] || b[0]];
  kello.nollaa(S.order.map(u => [u, kokoAika(u)]));
  S.ti = S.matchNo % 2 ? 0 : 1; /* aloittava joukkue vuorottelee matseittain */ S.turnNo = 0; S.moves = 0; S.line = null; S.ended = false; S.matchDrinks = []; S.choiceQ = []; S.choice = null;
  S.userPortals = []; S.extra = 0; S.afterChoices = null; S.miss = 0; S.poissa = new Set(); S.warn = new Map(); ilmoPaikka(1); // edellisestä matsista ei jää mitään
  S.effects = {}; S.cheers = new Map(); S.hist = []; S.fog = 0; S.reserved = new Map(); S.lastMove = null;
  matsinAlku(); buildBoard(); drawAll(); feed(`<b>${S.teema.n}.</b> ${S.teema.d} Kirjoita ruutu, esim. <b>j10</b>`);
  beginTurn();
}
const kokoAika = u => AIKA.koko * S.order.filter(x => x === u).length; // yksin tiimissä pelaava tekee kahden vuorot: kaksinkertainen aika
const curPlayer = () => S.order[S.ti % 4];
const curTeam = () => (S.ti % 4) % 2; // 0,1,0,1

function vuoroAika() { // vuorossa olevan vuoroaika sekunteina
  let sec = turnSec();
  if (S.effects.fast > S.turnNo) sec = Math.max(kiireSec(), Math.round(sec / 2));
  if (S.T[curTeam()].short) sec = kiireSec();
  return Math.min(sec, kello.jaljella(curPlayer()));
}
function beginTurn() {
  if (S.ended) return;
  const T = S.T[curTeam()];
  if (T.skip) { T.skip = 0; feed(`<b>${esc(pname(curPlayer()))}</b> on jäässä, vuoro menee ohi.`); return endTurn(true); }
  const u = curPlayer(), sec = vuoroAika(); T.short = 0; S.vuoroKay = true; kello.aloita(u, onJuontaja(u) ? 0 : viiveVara(), sec); // katsojan kello lähtee vasta, kun vuoro on ehtinyt näkyä striimissä
  S.turnSec = sec; S.turnEnd = performance.now() + sec * 1000; S.turnId++;
  T.archUsed = -1; tapahtumaAuki();
  drawAll(); turnTick(S.turnId);
}
function turnTick(id) {
  if (S.phase !== 'play' || id !== S.turnId || S.ended) return;
  if (S.choice || S.valissa) return kehys('turn', () => turnTick(id)); // vuoron jälkeinen tapahtuma kesken: edellisen vuoron kello ei saa enää laueta
  const left = (S.turnEnd - performance.now()) / 1000;
  setRing(document.querySelector('#banner .ring'), Math.max(0, left), S.turnSec); kello.piirra();
  if (kello.loppu()) return aikaLoppui();
  if (left <= 0) {
    if (left <= -(onJuontaja(curPlayer()) ? 0 : viiveVara())) return timeout();
    if (S.viiveId !== id) { S.viiveId = id; feed('Aika loppui, odotetaan striimin viivettä…'); }
  } else if (S.viiveId === id) { S.viiveId = 0; feed(''); } // Aikapullo viivevaralla: vuoro jatkuu
  kehys('turn', () => turnTick(id));
}
function aikaLoppui() { // kokonaisaika loppui: tiimi häviää. Jos kukaan ei ole siirtänyt, hylätty matsi keskeytyy eikä jaa voittoja ja juomia
  const u = curPlayer(); kello.nolla(); S.poissa.add(u); S.miss++;
  if (!S.moves || S.miss >= MAX_MISS) return keskeyta('Kukaan ei siirtänyt, matsi keskeytyi');
  finish(curTeam() ^ 1, 'aika loppui: ' + pname(u));
}
function timeout() {
  const u = curPlayer(); const w = (S.warn.get(u) || 0) + 1; S.warn.set(u, w); S.poissa.add(u); S.miss++;
  feed(`<b>${esc(pname(u))}</b> ei ehtinyt siirtää. Varoitus ${w}/${MAX_WARN}.`);
  if (w >= MAX_WARN) {
    S.warn.set(u, 0); addDrink(u, 'kolmas varoitus');
    const t = teamOf(u), q = S.queue[t].length ? S.queue[t] : S.queue[t ^ 1];
    if (q.length) { const sub = q.shift(); S.bets.delete(sub); /* pelaaja ei voi veikata omaa matsiaan */ S.teams[t][S.teams[t].indexOf(u)] = sub; S.order = S.order.map(x => x === u ? sub : x); kello.uusi(sub, kokoAika(sub)); S.queue[t].push(u); toast(`🔁 ${esc(pname(sub))} tulee kentälle, ${esc(pname(u))} siirtyy jonoon`); }
  }
  if (S.miss >= MAX_MISS) return keskeyta('Kukaan ei siirtänyt, matsi keskeytyi');
  endTurn(true);
}
/* matsi loppuu ilman voittajaa (kukaan ei pelaa tai juontaja lopettaa): veikkaukset raukeavat, poissaolijat lähtevät tiimeistä ja jonosta */
function keskeyta(syy) {
  if (S.phase !== 'play' || S.ended) return;
  kello.seis(); S.ended = true; S.turnId++; S.choice = null; S.choiceQ = []; S.afterChoices = null; S.tap = null; S.odottaa = null; S.valissa = 0; $('choice').classList.add('hidden');
  for (const a of [S.teams, S.queue]) for (const t of [0, 1]) a[t] = a[t].filter(u => !S.poissa.has(u));
  S.bets = new Map(); toLobby(); toast(esc(syy), 5000);
}
function endTurn(noMoveCount) {
  if (S.ended) return;
  kello.seis(); S.vuoroKay = false; S.turnNo++; S.ti++;
  for (const T of S.T) for (const k in T.cd) if (T.cd[k] > 0) T.cd[k]--;
  runChoices(() => vuoronJalkeen(() => beginTurn()));
}
