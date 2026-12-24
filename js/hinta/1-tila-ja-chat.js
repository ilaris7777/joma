'use strict';
/* Hinta oikein: 1-tila-ja-chat.js (pelin osat ladataan järjestyksessä: data/hinta/*.js, 1, 2, 3). Pohja: Labyrintti. */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
const GAME_ID = 'hinta', ROUNDS = 10, BREAKS = [4, 9]; let TIME = 20; // 10 tuotetta, juomatauot 5. ja 10. tuotteen jälkeen
const NEXT_IN = 5; // sekuntia ennen seuraavaa tuotetta
const QS = new URLSearchParams(location.search), TEST = QS.has('testi'), SP = TEST ? +(QS.get('nopea') || 1) : 1;
const OPT = ['#42f3ff', '#ff72be', '#ffc94a', '#aa83ff'], LET = 'ABCD';
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fi = (v, d = 1) => v.toFixed(d).replace('.', ',');

/* ---------- kategoriat (data: data/hinta/*.js → globalThis.HINTA[kat] = [[nimi, hinta, kuva, [[otsikko, arvo], ...]], ...]) ---------- */
const CATS = {
  alko: { n: 'Alko', e: '🍷', d: 'Viinit, oluet, viinat ja kaikki muu Alkon hyllyiltä', src: 'Alko' },
  ruoka: { n: 'Ruokakauppa', e: '🛒', d: 'S-kauppojen ruoka ja kodin tarvikkeet', src: 'S-kaupat' },
  elektro: { n: 'Elektroniikka', e: '🔌', d: 'Verkkokauppa.comin laitteet ja vempaimet', src: 'Verkkokauppa.com' },
  ikea: { n: 'IKEA', e: '🛋️', d: 'Huonekalut ja kodin tavarat hauskoine nimineen', src: 'IKEA' },
  steam: { n: 'Steam-pelit', e: '🎮', d: 'Pelien normaalihinnat ilman alennuksia', src: 'Steam', dark: true },
  tori: { n: 'Tori.fi', e: '📦', d: 'Käytettyjä ja kummallisia myynti-ilmoituksia', src: 'Tori.fi' }
};
const MODES = { mix: { n: 'Sekoitus', e: '🎲', d: 'Tuotteita tasaisesti kaikista kategorioista' }, chat: { n: 'Chat äänestää', e: '🗳️', d: 'Chat äänestää alussa, 10 tuotetta jaetaan äänten mukaan' } };
const DATA = globalThis.HINTA || {};
const ico = (k, c = 'ico') => `<img class="${c}" src="kuvat/hinta/${k}.webp" alt="" draggable="false">`;
const catKeys = () => Object.keys(CATS).filter(k => (DATA[k] || []).length);

let vaihe = 'connect', vaiheT = 0; // vaiheT = milloin vaihe vaihtui (tuplapainallus ei saa ohittaa seuraavaa vaihetta)
const S = {
  channel: '', get phase() { return vaihe; }, set phase(v) { vaihe = v; vaiheT = performance.now(); }, round: -1, mode: '', players: new Map(), ans: new Map(), seen: new Map(), timers: [], game: {},
  owe: new Map(), drinkers: [], drinkStart: 0, fastest: { name: '', f: Infinity }, item: null, hist: [], cv: new Map()
};
const later = (f, ms) => { const id = setTimeout(f, ms / SP); S.timers.push(id); return id; };
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };
// Ilari 2026-12-19: tuotteita ei valita valmiiksi, juontaja valitsee itse joka pelin alussa (joma_hinta_moodi vain valikon yhteenvetoon).

/* ---------- tilastot (juomat yhteiset kaikille peleille, tietäjät pelikohtaiset) ---------- */
const KEY = 'juomapelit_v1';
const db = () => JomaKausi.lue();
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = JomaKausi.kanava(d, chKey()); c.games[GAME_ID] ??= { all: Object.create(null) }; return c; }
const rivi = (o, n, uusi) => Object.hasOwn(o, n) ? o[n] : (o[n] = uusi); // nimi voi olla myös "constructor"
function record(rows) { // rows: [{name,p,d,a,c}] p = pisteet, d = juomat, a = vastauksia, c = oikein
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= Object.create(null), gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = rivi(b, r.name, { p: 0, d: 0, a: 0 }); x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = rivi(gm, r.name, { p: 0, c: 0, a: 0 }); y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  window.JomaKausi?.lisaa(c, GAME_ID, rows); // kauden liigapisteet (js/yhteiset/kausi.js)
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= Object.create(null);
  const best = Math.min(...Object.values(c.all).map(v => v.f || Infinity));
  for (const b of [S.game, c.all, n]) { const x = rivi(b, name, { p: 0, d: 0, a: 0 }); x.k = (x.k || 0) + 1; if (f != null && (!x.f || f < x.f)) x.f = f; }
  dbSave(d);
  const rec = best < Infinity && f < best; if (rec) window.JomaKooste?.ennatys(name, f); // illan kooste
  return rec;
}
/* !juoma-valinnat yhteiset kaikkien pelien kanssa: juomapelit_v1 → kanava → picks (16 h), avaimena käyttäjä-id */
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
function show(id) { SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); }
let autoT = 0;
function nextBtn(label, auto) {
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstElementChild.textContent = label;
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto / SP}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(autoEteen, auto / SP); }
}
function autoEteen() { if (window.JomaDuel?.auki?.()) { autoT = setTimeout(autoEteen, 1000); return; } advance(); } // !valitus-kaksintaistelun ajan peli odottaa
function toast(html, ms = 3000) { const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
function flash(text, cls, ms = 1800) { const f = $('flash'); f.textContent = text; f.className = 'on ' + (cls || ''); clearTimeout(flash.t); flash.t = setTimeout(() => f.className = '', ms); }
function setRing(left, total = TIME) {
  const el = $('ring'), c = el.querySelector('.fg'), L = 2 * Math.PI * 44, o = Math.round(400 * clamp(left, 0, total) / total) / 400;
  if (c._o !== o) { c._o = o; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - o); } // piirretään vain, kun rengas tai luku oikeasti muuttuu (ei joka ruudulla)
  const t = el.querySelector('span'), n = String(Math.max(0, Math.ceil(left))); if (t.textContent !== n) t.textContent = n; el.classList.toggle('low', left <= 5 && left > 0);
}

/* ---------- yhteys ja asetukset ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; connect(); };
$('go').onclick = () => connect();
$('channel').onkeydown = e => { if (e.key === 'Enter') { e.stopPropagation(); connect(); } };
const ldSel = (id, k) => { try { const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; } catch {} };
const applyTime = () => { TIME = +$('setTime').value || 20; document.querySelectorAll('.tSec').forEach(e => e.textContent = TIME); };
ldSel('setTime', 'joma_aika_hinta'); ldSel('setDelay', 'joma_viive'); applyTime();
$('setTime').onchange = () => { applyTime(); try { localStorage.setItem('joma_aika_hinta', $('setTime').value); } catch {} };
$('setDelay').onchange = () => { try { localStorage.setItem('joma_viive', $('setDelay').value); } catch {} };
if (TEST && QS.get('aika')) TIME = +QS.get('aika');
const streamDelay = () => TEST ? +(QS.get('viive') ?? 0) : +$('setDelay').value || 0;
$('nItems').textContent = ROUNDS;
let ws = null;
function status(t, on) { $('status').textContent = t; $('status').classList.toggle('on', !!on); }
function connect() {
  const ch = JomaChat.parse($('channel').value);
  if (!ch) { $('channel').focus(); return; }
  $('channel').value = ch; S.channel = ch; window.JomaNav?.setChannel(ch);
  if (ws) { ws.onclose = null; ws.close(); ws = null; }
  if (S.phase === 'connect') toLobby();
  if (TEST) { status('Testi #' + ch, true); return; }
  status('Yhdistetään kanavaan #' + ch + '…');
  ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });
}
const isHost = u => !!S.channel && u === S.channel;

/* ---------- chat ---------- */
const PICK_T = new Map();
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(); if (uid) UIDS.set(user, uid);
  if (!S.seen.has(user)) { S.seen.set(user, name); if (S.phase === 'lobby') drawHere(); }
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i);
  if (dm) { JOK('!juoma'); return drinkCmd(user, name, (dm[1] || '').trim()); }
  if (JomaChat.juotu(raw)) return drank(user);
  const sb = /^!(kiire|lasku)(?![a-zåäö0-9])/i.exec(raw); if (sb) return pyydaSabo(user, name, sb[1].toLowerCase()); // sabotaasit: 5-chatin-valta.js
  if (S.phase === 'catvote' || S.phase === 'catgrace') { const p = parseCat(raw); if (p < 0) return JNO('ei kategoriaääni'); S.cv.set(user, p); drawCatVote(); return JOK('kategoriaääni ' + (p + 1)); }
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei arvausaikaa nyt (' + (S.phase || '–') + ')');
  const p = JomaChat.kirjain(raw); /* kirjoitettu hinta ("3,99", "2 euroo") ei ole vastaus */ if (p < 0) return JNO('ei hinta-arvaus A–D');
  if (S.phase === 'grace' && isHost(user)) return JNO('juontajan aika loppui (viivevara on vain katsojille)');
  if (isHost(user) && juontajaMyohassa((performance.now() - S.t0) / 1000 * SP)) return JNO('juontajan aika loppui (chatin !kiire)');
  answer(user, name, p); JOK((isHost(user) ? 'JUONTAJAN ' : '') + 'hinta ' + LET[p]);
}
function answer(user, name, p) { // vastaus chatista tai juontajan näppäimistöltä; viimeisin vastaus ja sen aika jäävät voimaan
  if (S.ans.get(user)?.pick === p) return; // sama vastaus uudelleen: ensimmäinen aika pysyy
  if (isHost(user) && juontajaMyohassa((performance.now() - S.t0) / 1000 * SP)) return;
  S.ans.set(user, { user, name, pick: p, t: (performance.now() - S.t0) / 1000 * SP, host: isHost(user) });
  if (!S.players.has(user)) S.players.set(user, { user, name, pts: 0, ok: 0, bad: 0, drinks: 0, streak: 0, best: 0, far: 0, host: isHost(user), fastest: Infinity });
  S.players.get(user).name = name;
  drawVotes(); graceValmis();
}
function drinkCmd(user, name, rest) {
  const now = Date.now(); if (now - (PICK_T.get(user) || 0) < 1500) return; PICK_T.set(user, now);
  rest = rest.replace(/\s+/g, ' ').slice(0, 40);
  if (!rest) { const p = Picks.find(user); return toast(p ? `${esc(name)}: juomasi on <b>${esc(p.d)}</b>` : `${esc(name)}: kirjoita <b>!juoma</b> ja juoman nimi, esim. !juoma lonkero`); }
  if (/^(?:pois|reset|auto)$/i.test(rest)) { Picks.del(user); toast(`${esc(name)}: oma juoma poistettu, peli valitsee juoman`); }
  else { const m = BiisiSeats.matchDrink(rest); Picks.set(user, name, m); toast(`<img src="baari/${encodeURI(m.file)}.webp" alt="" style="height:26px;vertical-align:-7px;margin-right:6px">${esc(name)}: <b>${esc(m.name)}</b>${m.reason === 'fallback' ? ' · tuntematon juoma, saat vesilasin 💧' : ''}`); }
  if (S.phase === 'lobby') drawHere(); if (S.phase === 'bar') drawSeats(false);
}

/* ---------- aula ---------- */
function drawCats() {
  const all = { ...MODES, ...Object.fromEntries(catKeys().map(k => [k, CATS[k]])) };
  $('cats').innerHTML = Object.entries(all).map(([k, c]) => `<button class="cat${S.mode === k ? ' on' : ''}" data-k="${k}"><span class="e">${ico(k)}</span><b>${esc(c.n)}</b><small>${esc(c.d)}${DATA[k] ? ` · ${DATA[k].length.toLocaleString('fi-FI')} tuotetta` : ''}</small></button>`).join('');
  const tot = catKeys().reduce((s, k) => s + DATA[k].length, 0);
  $('catInfo').textContent = `Valikoimassa yhteensä ${tot.toLocaleString('fi-FI')} tuotetta. Hinnat kerätty ${globalThis.HINTA_PVM || 'joulukuussa 2026'}.`;
}
$('cats').onclick = e => { const b = e.target.closest('.cat'); if (!b) return; S.mode = b.dataset.k; try { localStorage.setItem('joma_hinta_moodi', S.mode); } catch {} valitseTuotteet(); drawCats(); };
function toLobby() {
  window.JomaKooste?.piilota(); S.phase = 'lobby'; S.mode = ''; S.arvottu = ''; tyhjennaTuotteet(); window.JomaVastakkain?.piiloon(); show('lobby'); $('roundTag').textContent = ''; drawHere(); drawCats(); nextBtn('Aloita peli');
  const all = Object.entries((db()[chKey()] || {}).games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  $('lobbyTop').innerHTML = all.length ? '<h2>Kaikkien aikojen hinta-asiantuntijat</h2><ol>' + all.map(([n, v]) => `<li><span class="nm">${esc(n)}</span> <b>${v.p}</b></li>`).join('') + '</ol>' : '';
}
function drawHere() {
  if (!S.seen.size) return; const el = $('here');
  el.innerHTML = [...S.seen].slice(-40).map(([u, n]) => { const p = Picks.find(u); return `<span class="pchip">${esc(n)}${p ? ` <small>${esc(p.d)}</small>` : ''}</span>`; }).join('');
  // vanhimmat nimet pois, kunnes loput mahtuvat Aloita peli -napin yläpuolelle; piilossa olevien määrä alkuun
  const nimia = () => el.querySelectorAll('.pchip:not(.more)'), merkki = () => { const n = S.seen.size - nimia().length; if (!n) return; let m = el.querySelector('.more'); if (!m) { m = document.createElement('span'); m.className = 'pchip more'; el.prepend(m); } m.textContent = '+' + n; };
  merkki(); while (el.getBoundingClientRect().bottom + scrollY > innerHeight - 78 && nimia().length > 6) { nimia()[0].remove(); merkki(); }
}
