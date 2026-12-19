/* Zoomikuva (Ilari 2026-12-19). Kuva loitontuu erittäin läheltä, chat kirjoittaa kohteen nimen suomeksi.
   Vain oikein arvanneet saavat pisteitä nopeuden mukaan (20 000 → 500: putoaa alussa jyrkästi, sekunnin sadasosan tarkkuudella). Kuvan jälkeen pisteet ja nopein näkyvät kuvassa,
   väärin arvanneet juovat, sitten 5 s laskuri seuraavaan kuvaan. Sarja (oletus 10 kuvaa) päättyy tulostauluun.
   Kuvat: Wikidatan pääkuvat Wikimedia Commonsista (tyokalut/zoomikuva/kohteet.txt), haetaan pelin aikana Special:FilePath-osoitteella. */
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa']; // lista: js/yhteiset/chat.js
const GAME_ID = 'zoomikuva';
const QS = new URLSearchParams(location.search), TEST = QS.has('testi'), SP = TEST ? +(QS.get('nopea') || 1) : 1;
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fi = (v, d = 1) => v.toFixed(d).replace('.', ',');
const CATS = { elaimet: ['Eläimet', '🦁'], ruoka: ['Ruoka ja juoma', '🍕'], esineet: ['Esineet', '🔧'], kulkuneuvot: ['Kulkuneuvot', '🚂'], nahtavyydet: ['Nähtävyydet', '🗼'], suomi: ['Suomi', '🇫🇮'], kasvit: ['Kasvit ja sienet', '🌻'], liput: ['Liput', '🏳️'], logot: ['Logot', '™️'], julkkikset: ['Julkkikset', '⭐'] };
const ITEMS = (globalThis.ZK_KOHTEET || []).map(([cat, alts, file, w, h, dir], i) => ({ i, cat, alts, name: alts[0], file, w, h, dir, vec: /\.svg$/i.test(file), light: /\.(svg|png)$/i.test(file) || cat === 'logot' || cat === 'liput' }));
ZMatch.setAll(ITEMS);
const COOL = 2000, CUT = 10, CD = 5; // väärän arvauksen tauko, aikaa jäljellä ensimmäisen oikean jälkeen, laskuri seuraavaan kuvaan
let TIME = 40, COUNT = 10;

const S = {
  channel: '', phase: 'connect', round: -1, plan: [], players: new Map(), seen: new Map(), timers: [], game: {},
  guess: new Map(), right: [], tries: 0, drinkers: [], drinkStart: 0, fastest: { name: '', f: Infinity }, quick: { name: '', t: Infinity, item: '' }, cut: 0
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
  go: () => { beep(330, .5, 'sawtooth', .06, 0, 660); beep(990, .18, 'square', .07, .3); },
  tick: n => beep(n <= 3 ? 1320 : 990, .05, 'square', .07),
  pulse: () => beep(82, .12, 'sine', .2),
  miss: () => beep(240, .05, 'triangle', .04),
  right: () => { [784, 1046, 1318].forEach((f, i) => beep(f, .14, 'triangle', .15, i * .06)); },
  first: () => { [523, 659, 784, 1046, 1568].forEach((f, i) => beep(f, .2, 'triangle', .17, i * .07)); },
  end: () => { beep(440, .16, 'square', .1); beep(330, .16, 'square', .1, .15); beep(220, .4, 'square', .1, .3); },
  reveal: () => beep(220, .7, 'sine', .14, 0, 880),
  count: () => beep(440, .18, 'square', .1),
  kippis: () => { beep(880, .5, 'triangle', .16); beep(1320, .6, 'triangle', .14, .05); },
  drink: () => beep(980, .09, 'sine', .15),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, .28, 'triangle', .18, i * .1))
};

/* ---------- tilastot: juomat yhteiset kaikille peleille, tietäjät pelikohtaiset (juomapelit_v1) ---------- */
const KEY = 'juomapelit_v1';
const db = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = d[chKey()] ??= { all: {}, nights: {}, played: [] }; c.all ??= {}; c.nights ??= {}; c.games ??= {}; c.games[GAME_ID] ??= { all: {} }; return c; }
function record(rows) { // rows: [{name,p,d,a,c}]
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
/* !juoma-valinnat yhteiset kaikkien pelien kanssa: juomapelit_v1 → kanava → picks (16 h) */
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
function show(id) { SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); if (id === 'play') layout(); }
let autoT = 0;
function nextBtn(label, auto) {
  const b = $('next'), bar = b.querySelector('.auto'); clearTimeout(autoT); bar.style.transition = 'none'; bar.style.width = '0';
  if (!label) return b.classList.add('hidden');
  b.classList.remove('hidden'); b.firstElementChild.textContent = label;
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto / SP}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(advance, auto / SP); }
}
function toast(html, ms = 3000) { const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
function flash(text, cls, ms = 2200) { const f = $('flash'); f.textContent = text; f.className = 'on ' + (cls || ''); clearTimeout(flash.t); flash.t = setTimeout(() => f.className = '', ms / SP); }
function setRing(left, total) {
  const el = $('ring'), c = el.querySelector('.fg'), L = 2 * Math.PI * 44; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - clamp(left, 0, total) / total);
  el.querySelector('span').textContent = Math.max(0, Math.ceil(left)); el.classList.toggle('low', left <= 5 && left > 0);
}

/* ---------- asetukset (muistetaan) ---------- */
$('setCat').innerHTML = '<option value="">Sekoitus (kaikki aiheet)</option>' + Object.entries(CATS).map(([k, [n, e]]) => `<option value="${k}">${e} ${n} (${ITEMS.filter(it => it.cat === k).length})</option>`).join('');
const ldSel = (id, k) => { try { const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; } catch {} };
const sv = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
function applySet() {
  TIME = TEST && +QS.get('aika') || +$('setTime').value || 40; COUNT = +$('setCount').value || 10;
  document.querySelectorAll('.tSec').forEach(e => e.textContent = TIME); document.querySelectorAll('.nCount').forEach(e => e.textContent = COUNT);
  const c = $('setCat').value; document.querySelectorAll('.catName').forEach(e => e.textContent = c ? CATS[c][0] : 'Sekoitus');
}
ldSel('setTime', 'joma_aika_zoomikuva'); ldSel('setDelay', 'joma_viive'); ldSel('setCount', 'zoomikuva_kuvia'); ldSel('setCat', 'zoomikuva_aihe'); applySet();
$('setTime').onchange = () => { applySet(); sv('joma_aika_zoomikuva', $('setTime').value); };
$('setCount').onchange = () => { applySet(); sv('zoomikuva_kuvia', $('setCount').value); };
$('setCat').onchange = () => { applySet(); sv('zoomikuva_aihe', $('setCat').value); };
$('setDelay').onchange = () => sv('joma_viive', $('setDelay').value);
if (TEST && QS.get('aika')) TIME = +QS.get('aika');
const streamDelay = () => +$('setDelay').value || 0;

/* ---------- chat ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; connect(); };
$('go').onclick = () => connect();
$('channel').onkeydown = e => { if (e.key === 'Enter') { e.stopPropagation(); connect(); } };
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
const PICK_T = new Map();
// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(); if (uid) UIDS.set(user, uid);
  if (!S.seen.has(user)) { S.seen.set(user, name); if (S.phase === 'lobby') drawHere(); }
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i);
  if (dm) { JOK('!juoma'); return drinkCmd(user, name, (dm[1] || '').trim()); }
  if (/(?:^|[\s!.,:;])(?:juotu|juottu|juotiin|kippis|skål|skaal|skool|done|tyhjä|tyhja|cheers)(?![a-zåäö])|^[🍺🍻\s]+$/iu.test(raw)) return drank(user);
  if (raw.startsWith('!')) return JNO('komento, ei arvaus');
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei arvausaikaa nyt (' + (S.phase || '–') + ')');
  guess(user, name, raw);
}
/* Pisteet (Ilari 2026-12-19): jokainen sadasosa vaikuttaa, ja aikainen arvaus antaa todella paljon. Käyrä putoaa alussa jyrkästi
   (eksponentti) ja loppua kohden loivasti (lineaarinen osa pitää sadasosat merkityksellisinä loppuun asti).
   40 s:n kuvassa: 0 s 20 000 · 2 s ≈ 16 000 · 4 s ≈ 12 900 · 10 s ≈ 7 000 · 20 s ≈ 2 800 · 40 s 500. */
function points(te) {
  const p = clamp(te / TIME, 0, 1), f = (Math.exp(-5 * p) - Math.exp(-5)) / (1 - Math.exp(-5));
  return Math.round(500 + 17500 * f + 2000 * (1 - p));
}
function guess(user, name, raw) {
  const now = performance.now(), t = (now - S.t0) / 1000 * SP;
  if (!S.players.has(user)) S.players.set(user, { user, name, pts: 0, ok: 0, tried: 0, drinks: 0, best: Infinity, host: isHost(user) });
  const p = S.players.get(user); p.name = name;
  const g = S.guess.get(user) || { n: 0, last: -1e9, ok: false };
  S.guess.set(user, g);
  if (g.ok) return JNO('arvasi jo oikein');
  if (now - g.last < COOL / SP) return JNO('jäähy: väärän arvauksen jälkeen 2 s tauko');
  g.n++; S.tries++;
  const r = ZMatch.check(raw, S.item, S.item.i);
  if (!r.ok) { g.last = now; sfx.miss(); drawTries(); return JNO('väärin: "' + raw.slice(0, 40) + '" (' + r.why + ')'); }
  g.ok = true; const te = Math.max(0, t - streamDelay()), pts = points(te);
  const entry = { user, name, t: te, pts, host: isHost(user) };
  S.right.push(entry); JOK((entry.host ? 'JUONTAJA ' : '') + 'oikein +' + pts + ' (' + r.why + ')');
  if (te < S.quick.t) S.quick = { name, t: te, item: S.item.name };
  if (S.right.length === 1) {
    const left = TIME - t, cut = left > CUT && S.phase === 'play'; if (cut) { S.cut = t + CUT; $('ring').classList.add('cut'); }
    sfx.first(); flash(`✓ ${name} arvasi oikein!${cut ? ` Aikaa enintään ${CUT} s` : ''}`, '', 3200);
  } else sfx.right();
  drawRight(); drawTries();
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
function toLobby() {
  window.JomaKooste?.piilota(); S.phase = 'lobby'; show('lobby'); $('roundTag').textContent = ''; drawHere(); nextBtn('Aloita peli');
  const all = Object.entries((db()[chKey()] || {}).games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  $('lobbyTop').innerHTML = all.length ? '<h2>Kaikkien aikojen tarkkasilmät</h2><ol>' + all.map(([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`).join('') + '</ol>' : '';
}
function drawHere() {
  if (!S.seen.size) return;
  $('here').innerHTML = [...S.seen].slice(-40).map(([u, n]) => { const p = Picks.find(u); return `<span class="pchip">${esc(n)}${p ? ` <small>${esc(p.d)}</small>` : ''}</span>`; }).join('');
}
/* sarja: sama kuva ei toistu ennen kuin muut on nähty (muistissa zoomikuva_nahdyt), Sekoituksessa aiheet vuorottelevat */
const SEEN_K = 'zoomikuva_nahdyt';
const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN_K)) || []; } catch { return []; } };
function makePlan() {
  const cat = $('setCat').value, seenArr = seenList(), seen = new Map(seenArr.map((f, i) => [f, i]));
  // näkemättömät ensin satunnaisessa järjestyksessä, sitten jo nähdyt vanhimmasta alkaen: sarjaan tulee aina valittu määrä kuvia
  const pool = c => { const all = ITEMS.filter(it => it.cat === c); return [...shuffle(all.filter(it => !seen.has(it.file))), ...all.filter(it => seen.has(it.file)).sort((x, y) => seen.get(x.file) - seen.get(y.file))]; };
  if (QS.get('kohde')) return QS.get('kohde').split(',').map(n => ITEMS.find(it => ZMatch.norm(it.name) === ZMatch.norm(n))).filter(Boolean);
  if (cat) return pool(cat).slice(0, COUNT);
  const cats = Object.keys(CATS), pools = Object.fromEntries(cats.map(c => [c, pool(c)])), out = [];
  let order = shuffle(cats.slice());
  for (let guard = 0; out.length < COUNT && guard < 1000; guard++) { if (!order.length) order = shuffle(cats.slice()); const c = order.shift(); if (pools[c].length && out[out.length - 1]?.cat !== c) out.push(pools[c].shift()); }
  return out;
}
function startGame() {
  clearTimers(); applySet(); S.round = -1; S.fails = 0; S.plan = makePlan(); S.players = new Map(); S.game = {}; S.fastest = { name: '', f: Infinity }; S.quick = { name: '', t: Infinity, item: '' }; window.JomaKooste?.nollaa();
  preload(S.plan[0]); nextRound();
}

/* ---------- kuvat: Commonsin Special:FilePath, esilataus ja tarkennuskohta ---------- */
// Suora upload.wikimedia.org-osoite (CORS sallittu, joten tarkennuskohta voidaan laskea); varalla Special:FilePath (uudelleenohjaus ilman CORSia)
const direct = it => { const n = encodeURIComponent(it.file.replace(/ /g, '_')), b = 'https://upload.wikimedia.org/wikipedia/commons/';
  return it.vec || it.w > 1920 ? `${b}thumb/${it.dir}/${n}/1920px-${n}${it.vec ? '.png' : ''}` : b + it.dir + '/' + n; };
const url = (it, alt) => !alt && it.dir ? direct(it) : 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(it.file) + (it.vec || it.w > 1920 ? '?width=1920' : '');
const IMG = new Map(); // file → { img, ok, fail, focus:[x,y] }
function preload(it) {
  if (!it || IMG.has(it.file)) return IMG.get(it?.file);
  const rec = { ok: false, fail: false, focus: null, cbs: [] }; IMG.set(it.file, rec);
  const done = () => { rec.cbs.forEach(f => f()); rec.cbs = []; };
  const load = cors => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.decoding = 'async';
    im.onload = () => { rec.img = im; rec.ok = true; rec.focus = focus(im, it) || [.5 + (rnd() - .5) * .3, .5 + (rnd() - .5) * .3]; done(); };
    im.onerror = () => { if (cors) return load(false); rec.fail = true; done(); };
    im.src = url(it, !cors); };
  load(true); return rec;
}
function focus(im, it) { // yksityiskohtaisin kohta läheltä keskustaa, ettei zoomaus ala tyhjästä taivaasta tai taustasta
  try {
    const W = 72, H = Math.max(8, Math.round(W * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); if (it.light) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); } x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, L = (i, j) => { const k = (j * W + i) * 4; return d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; };
    const G = 6, cw = W / G, chh = H / G, cells = [];
    for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
      let s = 0; for (let j = Math.floor(gy * chh) + 1; j < Math.floor((gy + 1) * chh); j++) for (let i = Math.floor(gx * cw) + 1; i < Math.floor((gx + 1) * cw); i++) s += Math.abs(L(i, j) - L(i - 1, j)) + Math.abs(L(i, j) - L(i, j - 1));
      const cx = (gx + .5) / G, cy = (gy + .5) / G, bias = 1 - .55 * Math.hypot(cx - .5, cy - .5) / .7; cells.push({ s: s * bias, cx, cy });
    }
    cells.sort((a, b) => b.s - a.s); const k = cells[Math.floor(rnd() * 3)];
    return [clamp(k.cx + (rnd() - .5) / G * .6, .08, .92), clamp(k.cy + (rnd() - .5) / G * .6, .08, .92)];
  } catch { return null; } // ilman CORSia kuvaa ei voi lukea: arvotaan kohta keskeltä
}

/* ---------- zoomaus ---------- */
const Z = { fit: null, z0: 8, s: 1, t0: 0, end: 0, out: 0, raf: 0 };
function layout() {
  const ph = $('ph'), it = S.item; if (!it || !Z.rec?.img) return;
  const W = ph.clientWidth, H = ph.clientHeight, im = Z.rec.img, ar = im.naturalWidth / im.naturalHeight;
  let w = W, h = W / ar; if (h > H) { h = H; w = H * ar; }
  Z.fit = { W, H, w, h, x: (W - w) / 2, y: (H - h) / 2 };
  const z = $('zimg'); z.style.width = w + 'px'; z.style.height = h + 'px';
  applyZoom(Z.s);
}
function applyZoom(s) {
  const f = Z.fit; if (!f) return; Z.s = s;
  const k = Z.z0 > 1 ? clamp((Z.z0 - s) / (Z.z0 - 1), 0, 1) : 1, e = k * k * (3 - 2 * k); // katse liukuu tarkennuskohdasta kuvan keskelle
  let vx = (Z.rec.focus[0] + (.5 - Z.rec.focus[0]) * e) * f.w, vy = (Z.rec.focus[1] + (.5 - Z.rec.focus[1]) * e) * f.h;
  const hw = f.W / 2 / s, hh = f.H / 2 / s; // ei näytetä kuvan ulkopuolta, kun zoomattu
  vx = hw * 2 >= f.w ? f.w / 2 : clamp(vx, hw, f.w - hw); vy = hh * 2 >= f.h ? f.h / 2 : clamp(vy, hh, f.h - hh);
  $('zimg').style.transform = `translate(${f.W / 2 - s * vx}px,${f.H / 2 - s * vy}px) scale(${s})`;
  $('zoomTag').textContent = s > 1.05 ? '🔍 ×' + fi(s) : '';
}
addEventListener('resize', () => { if (S.phase && !['connect', 'lobby', 'end', 'bar'].includes(S.phase)) layout(); });

/* ---------- kierros ---------- */
function nextRound() {
  clearTimers(); S.round++;
  if (S.round >= S.plan.length) return toEnd();
  const it = S.plan[S.round]; S.item = it; S.guess = new Map(); S.right = []; S.tries = 0; S.cut = 0; S.phase = 'load';
  preload(S.plan[S.round + 1]);
  $('roundTag').textContent = `Kuva ${S.round + 1}/${S.plan.length}`;
  $('kick').textContent = `Kuva ${S.round + 1} / ${S.plan.length}`;
  $('catNow').textContent = CATS[it.cat][1] + ' ' + CATS[it.cat][0];
  $('question').textContent = it.cat === 'liput' ? 'Minkä maan lippu?' : it.cat === 'julkkikset' ? 'Kuka kuvassa on?' : it.cat === 'logot' ? 'Kenen logo?' : 'Mikä kuvassa on?';
  $('hintBox').classList.add('hidden'); $('answer').classList.add('hidden'); $('cd').classList.add('hidden'); $('verdict').classList.add('hidden');
  $('vTitle').textContent = 'Oikein arvanneet'; drawRight(); drawTries();
  $('ring').classList.add('off'); $('ring').classList.remove('cut'); setRing(TIME, TIME);
  $('zimg').classList.remove('on'); $('ph').classList.toggle('light', it.light); $('zoomTag').textContent = '';
  show('play'); nextBtn(null);
  const rec = preload(it);
  $('loading').textContent = 'Ladataan kuvaa…'; S.loadErr = false;
  const go = () => {
    if (S.item !== it || S.phase !== 'load') return;
    if (!rec.ok) { // kuva ei latautunut: vaihdetaan toiseen saman aiheen kuvaan
      if (++S.fails >= 3) { // Commons ei vastaa: ei kahlata kaikkia kuvia läpi, vaan kerrotaan juontajalle ja annetaan yrittää uudelleen
        S.loadErr = true; $('loading').textContent = 'Kuvat eivät lataudu: Wikimedia Commons ei vastaa. Tarkista verkkoyhteys.'; $('loading').classList.remove('hidden');
        return nextBtn('Yritä uudelleen');
      }
      const alt = shuffle(ITEMS.filter(x => x.cat === it.cat && !S.plan.includes(x) && !IMG.get(x.file)?.fail))[0];
      if (alt) { S.plan[S.round] = alt; S.round--; return nextRound(); } return advanceRound();
    }
    $('loading').classList.add('hidden'); beginPlay(rec);
  };
  if (rec.ok || rec.fail) go(); else { $('loading').classList.remove('hidden'); rec.cbs.push(go); later(() => { if (!rec.ok) { rec.fail = true; go(); } }, 12000); }
}
function beginPlay(rec) {
  const it = S.item, z = $('zimg');
  Z.rec = rec; z.crossOrigin = rec.img.crossOrigin; z.src = rec.img.src; Z.s = 1;
  const long = Math.max(it.w, it.h), src = it.vec ? 1920 : Math.min(long, 1920);
  Z.z0 = it.vec ? 11 : clamp(src / 170, 5, 11);
  layout(); applyZoom(Z.z0);
  requestAnimationFrame(() => z.classList.add('on'));
  S.phase = 'play'; S.fails = 0; S.t0 = performance.now(); S.lastSec = TIME + 1; S.hint = 0; $('ring').classList.remove('off'); sfx.go();
  const seen = seenList().filter(f => f !== it.file); seen.push(it.file); sv(SEEN_K, JSON.stringify(seen.slice(-Math.floor(ITEMS.length * .8))));
  cancelAnimationFrame(Z.raf); Z.raf = requestAnimationFrame(frame);
}
function frame(now) {
  if (S.phase === 'play' || S.phase === 'grace') {
    const el = (now - S.t0) / 1000 * SP, p = clamp(el / (TIME * .85), 0, 1);
    applyZoom(Math.pow(Z.z0, 1 - p)); // tasainen loitonnus: sama nopeus koko ajan, koko kuva näkyy viimeiset 15 %
    if (S.phase === 'play') tick(el);
  } else if (S.phase === 'reveal' && Z.s > 1.001) {
    applyZoom(Math.max(1, Z.s * .9));
  }
  if (['play', 'grace', 'reveal'].includes(S.phase)) Z.raf = requestAnimationFrame(frame);
}
function tick(el) {
  const end = S.cut ? Math.min(TIME, S.cut) : TIME, left = end - el;
  setRing(left, S.cut ? CUT : TIME);
  const sec = Math.ceil(left);
  if (sec !== S.lastSec) { S.lastSec = sec; if (sec <= 5 && sec > 0) sfx.tick(sec); else if (sec > 0 && sec % 2 === 0) sfx.pulse(); }
  if (S.hint < 1 && el >= TIME * .5) { S.hint = 1; hint(); }
  if (S.hint < 2 && el >= TIME * .72) { S.hint = 2; hint(); }
  if (left <= 0) { // aika loppui: arvauksia otetaan vielä striimin viiveen verran
    const d = streamDelay(); setRing(0, TIME); $('ring').classList.add('off'); sfx.end();
    if (!d) return reveal();
    S.phase = 'grace'; flash('⏱️ Aika loppui! Viimeiset arvaukset…', 'warn', d * 1000); later(reveal, d * 1000);
  }
}
function hint() { // 50 %: kirjainten määrä, 72 %: ensimmäinen kirjain
  const n = [...S.item.name], mask = n.map((ch, i) => !/[\p{L}\p{N}]/u.test(ch) ? (ch === ' ' ? '\u2003' : ch) : (S.hint >= 2 && (i === 0 || /[\s-]/.test(n[i - 1])) ? ch.toUpperCase() : '_')).join(' '); // välimerkit (-, ', &, .) näkyvät sellaisinaan
  const b = $('hintBox'); b.innerHTML = `<small>Vihje ${S.hint}/2 · ${S.hint === 1 ? 'kirjaimia' : 'alkukirjaimet'}</small><code>${esc(mask)}</code>`; b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; flash(S.hint === 1 ? '💡 Vihje: kirjainten määrä' : '💡 Vihje: alkukirjain', 'warn', 2000);
}
function drawRight() {
  $('vCount').textContent = S.right.length;
  $('vlist').innerHTML = S.right.map((r, i) => `<li class="${i ? '' : 'first'}${r.host ? ' host' : ''}"><span>${esc(r.name)}</span><em>${fi(r.t, 2)} s</em><b>+${r.pts}</b></li>`).join('');
}
function drawTries() {
  const wrong = [...S.guess.values()].reduce((a, g) => a + (g.ok ? g.n - 1 : g.n), 0), who = [...S.guess.keys()].length;
  $('tries').innerHTML = who ? `Arvauksia <b>${wrong}</b> väärin · <b>${who}</b> pelaajaa mukana` : 'Kirjoita arvauksesi chattiin';
}

/* ---------- paljastus: pisteet ja nopein kuvan päällä ---------- */
function reveal() {
  S.phase = 'reveal'; S.barDone = false; setRing(0, TIME); $('ring').classList.add('off'); $('hintBox').classList.add('hidden'); sfx.reveal();
  const it = S.item, R = S.right, rows = [], D = [];
  for (const r of R) { const p = S.players.get(r.user); p.pts += r.pts; p.ok++; p.tried++; p.best = Math.min(p.best, r.t); rows.push({ name: r.name, p: r.pts, d: 0, a: 1, c: 1, user: r.user }); }
  for (const [u, g] of S.guess) {
    if (g.ok) continue; const p = S.players.get(u); p.tried++;
    D.push({ user: u, name: p.name, host: p.host, n: 1, why: `${g.n} väärä${g.n > 1 ? 'ä' : ''} arvaus${g.n > 1 ? 'ta' : ''}` });
    rows.push({ name: p.name, p: 0, d: 1, a: 1, c: 0, user: u });
  }
  for (const d of D) S.players.get(d.user).drinks += d.n;
  record(rows); S.drinkers = D; window.JomaKooste?.kierros(rows, it.name, [...S.players.values()].find(p => p.host)?.name);
  const f = R[0], a = $('answer');
  a.innerHTML = `<div class="k">${esc(CATS[it.cat][0])} · oikea vastaus</div><div class="a">${esc(it.name)}</div>` +
    (f ? `<div class="f"><img src="kuvat/zoomikuva/nopein.webp" alt="" class="fico">Nopein: <b>${esc(f.name)}</b> ${fi(f.t, 2)} s · ${JomaNum.html('+' + f.pts, { vari: 'kulta', koko: '1.6em', efekti: 'pomppu hehku', viive: .3 })} pistettä</div><div class="n">Oikein ${R.length} / ${S.guess.size}${R.length > 1 ? ' · ' + R.slice(1, 6).map(r => `${esc(r.name)} ${JomaNum.html('+' + r.pts, { koko: '1.2em' })}`).join(' · ') + (R.length > 6 ? ' …' : '') : ''}</div>`
       : `<div class="f">${S.guess.size ? 'Kukaan ei arvannut oikein!' : 'Kukaan ei arvannut.'}</div>`) +
    `<div class="cr">Kuva: Wikimedia Commons · ${esc(it.file.replace(/\.[a-z]+$/i, ''))}</div>`;
  a.classList.remove('hidden'); if (f) JomaNum.lenna('+' + f.pts, { el: a }, { vari: 'kulta' }); // nopeimman pisteet lentävät
  $('vTitle').textContent = 'Pisteet tästä kuvasta';
  const v = $('verdict'); v.classList.remove('hidden');
  v.innerHTML = D.length ? `<span class="dn"><b class="dr">Juomaan ${D.length}:</b> ${D.slice(0, 12).map(d => esc(d.name)).join(', ')}${D.length > 12 ? ' …' : ''}</span><small style="color:var(--mute)">Arvasivat, mutta eivät osuneet oikeaan.</small>` : (S.guess.size ? '<b>Kukaan ei juo!</b> Kaikki arvanneet osuivat oikeaan.' : 'Kukaan ei arvannut, kukaan ei juo.');
  if (!R.length && S.guess.size) sfx.end(); else if (R.length) sfx.right();
  cancelAnimationFrame(Z.raf); Z.raf = requestAnimationFrame(frame);
  const last = S.round >= S.plan.length - 1;
  nextBtn(D.length ? 'Juomapöytään' : last ? 'Tulostaulu' : 'Seuraava kuva', D.length ? 7000 : 5200);
  if (!D.length && !last) countdown(); // JOUHEVA: suoraan 5 s laskuri seuraavaan kuvaan
}
function countdown(onBar) { // 5 s laskuri seuraavaan kuvaan (paljastuksen päällä tai juomapöydän jälkeen)
  const el = $('cd'); el.classList.remove('hidden');
  for (let i = 0; i <= CD; i++) later(() => {
    if (i === CD) return;
    el.innerHTML = `Seuraava kuva <b class="pop">${CD - i}</b>`; if (CD - i <= 3) sfx.tick(CD - i);
  }, i * 1000);
}
function advanceRound() { nextRound(); }

/* ---------- juomapöytä (sama Baari-70-pöytä kuin muissa peleissä, joma-baari.js) ---------- */
let pub = null;
function drawSeats(anim, onShown) {
  pub ??= JomaBaari.create($('seats'), { bare: true });
  const people = S.drinkers.map(d => ({ id: d.user, name: d.name, why: d.why, done: d.done, f: d.f, host: d.host, n: d.n, token: '✗', tokBg: '#ff5a6e', drink: Picks.find(d.user)?.d || '' }));
  if (anim) pub.set(people, { round: S.round, onShown }); else pub.update(people);
}
function feed(html, rec) { const d = document.createElement('div'); if (rec) d.className = 'rec'; d.innerHTML = html; $('feed').append(d); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
function toBar() {
  S.phase = 'bar'; show('bar'); $('feed').innerHTML = ''; $('clock').classList.add('hidden'); S.drinkStart = 0; $('count').textContent = '';
  $('barKick').textContent = `Kuva ${S.round + 1}/${S.plan.length} · oikea vastaus: ${S.item.name}`;
  $('barTitle').textContent = 'Väärin arvanneet juovat';
  nextBtn(S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva');
  $('barSub').innerHTML = 'Juojat esitellään · juominen alkaa lähtölaskennan jälkeen';
  const tok = S.barTok = (S.barTok || 0) + 1;
  drawSeats(true, () => { if (S.phase !== 'bar' || S.barTok !== tok) return; $('barSub').innerHTML = 'Kirjoita chattiin <code>!juotu</code>, kun lasi on tyhjä'; count(); });
  const steps = ['3', '2', '1', 'KIPPIS!'];
  const count = () => steps.forEach((s, i) => later(() => { const c = $('count'); c.textContent = s; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); if (i < 3) sfx.count(); else { sfx.kippis(); S.drinkStart = performance.now(); $('clock').classList.remove('hidden'); clock(); } }, i * 850));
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
  if (!S.drinkStart || performance.now() - S.drinkStart < 2000 / SP) {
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
function fromBar() { // juomapöydän jälkeen: 5 s laskuri paljastetun kuvan päällä, sitten uusi kuva
  if (S.round >= S.plan.length - 1) return toEnd();
  S.phase = 'reveal'; show('play'); layout(); applyZoom(1); nextBtn('Seuraava kuva', CD * 1000); countdown();
}

/* ---------- loppu: tulostaulu, erityismaininnat ja kaikkien aikojen listat ---------- */
let spotT = 0;
function toEnd() {
  clearTimers(); S.phase = 'end'; show('end'); nextBtn('Uusi sarja'); $('roundTag').textContent = ''; sfx.win();
  const P = [...S.players.values()], N = S.plan.length, top = (f, min = 1) => P.filter(p => f(p) >= min).sort((a, b) => f(b) - f(a))[0];
  const best = top(p => p.pts), drunk = top(p => p.drinks), sharp = top(p => p.ok, 2);
  $('endTitle').textContent = best ? `${best.name} voitti!` : 'Tulostaulu';
  const aw = [['kuvat/zoomikuva/pokaali.webp', 'Voittaja', best?.name, best && `${best.pts} pistettä · ${best.ok}/${N} oikein`], ['kuvat/zoomikuva/nopein.webp', 'Nopein silmä', S.quick.name, S.quick.name && `${fi(S.quick.t, 2)} s · ${S.quick.item}`], ['⚡', 'Nopein party drinker', S.fastest.name, S.fastest.name && `${fi(S.fastest.f)} sekuntia`], ['🍺', 'Eniten juonut', drunk?.name, drunk && `${drunk.drinks} juomaa`], ['kuvat/zoomikuva/oikein.webp', 'Eniten oikein', sharp?.name, sharp && `${sharp.ok}/${N} kuvaa`]]
    .filter(a => a[2]).slice(0, 4);
  $('awards').innerHTML = aw.length ? aw.map((a, i) => `<div class="card award" style="animation-delay:${i * .15}s"><div class="ic">${a[0].startsWith('kuvat/') ? `<img src="${a[0]}" alt="">` : a[0]}</div><h3>${a[1]}</h3><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>`).join('') : '<div class="card award" style="grid-column:1/-1"><b>Kukaan ei arvannut tällä kertaa</b></div>';
  const rank = P.filter(p => p.tried).sort((a, b) => b.pts - a.pts || b.ok - a.ok || a.best - b.best).slice(0, 12);
  const c = db()[chKey()] || {}, list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  const all = Object.entries(c.games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  const fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 3), drinks = Object.entries(c.all || {}).filter(([, v]) => v.d).sort((a, b) => b[1].d - a[1].d).slice(0, 3);
  $('boards').innerHTML = `<div class="card board score"><h3>Tulostaulu · ${N} kuvaa</h3>${rank.length ? `<table><tr><th></th><th>Nimi</th><th class="c">Oikein</th><th class="c">Nopein</th><th class="p">Pisteet</th></tr>${rank.map((p, i) => `<tr class="${i ? '' : 'w'}"><td class="r">${i + 1}.</td><td>${esc(p.name)}</td><td class="c">${p.ok} / ${N}</td><td class="c">${p.best < Infinity ? fi(p.best, 2) + ' s' : '–'}</td><td class="p">${JomaNum.html(p.pts, { vari: i ? 'neon' : 'kulta', koko: '1.3em', efekti: i ? '' : 'hehku' })}</td></tr>`).join('')}</table>` : '<div class="empty">Ei arvauksia.</div>'}</div>` +
    `<div class="card board"><h3>Zoomikuvan kaikkien aikojen tarkkasilmät</h3>${list(all, ([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`, 'Ei vielä tuloksia.')}<h3 style="margin-top:12px">Nopeimmat juojat · kaikki pelit</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${fi(v.f)} s</b></li>`, 'Ei vielä aikoja.')}<h3 style="margin-top:12px">Eniten juoneet · kaikki pelit</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${v.d}</b></li>`, 'Ei vielä juomia.')}</div>`;
  let k = 0; clearInterval(spotT); const B = [...document.querySelectorAll('#boards .board')]; const spot = () => B.forEach((b, i) => b.classList.toggle('spot', i === k % B.length)); spot();
  spotT = setInterval(() => { if (S.phase !== 'end') return clearInterval(spotT); k++; spot(); }, 9000); // taustakierto, jos peli jää auki
  window.JomaKooste?.valmis({ kanava: S.channel, // illan kooste -kortti
    voittaja: best ? { n: best.name, v: `${best.pts} pistettä`, s: `${best.ok}/${N} oikein` } : null, top: rank.filter(p => p.pts).slice(1, 3).map(p => ({ n: p.name, v: p.pts + ' p' })),
    palkinnot: aw.filter(a => a[1] !== 'Voittaja').map(a => ({ ic: a[0], t: a[1], n: a[2], s: a[3] })),
    luvut: [[N, 'kuvaa'], [P.filter(p => p.tried).length, 'pelaajaa'], [P.reduce((s, p) => s + (p.drinks || 0), 0), 'juomaa'], [S.fastest.name ? fi(S.fastest.f) + ' s' : '', 'nopein kippis']] });
}

/* ---------- juontaja: välilyönti / nappi vain nopeuttaa, kaikki etenee itsestään ---------- */
function advance() {
  clearTimeout(autoT);
  switch (S.phase) {
    case 'lobby': startGame(); break;
    case 'load': if (S.loadErr) { S.fails = 0; for (const [f, r] of IMG) if (r.fail) IMG.delete(f); S.round--; nextRound(); } break; // Yritä uudelleen
    case 'play': case 'grace': clearTimers(); reveal(); break; // juontaja voi lopettaa kuvan etuajassa
    case 'reveal': if (S.drinkers.length && $('bar').classList.contains('hidden') && !S.barDone) { S.barDone = true; clearTimers(); toBar(); } else { clearTimers(); S.barDone = false; nextRound(); } break;
    case 'bar': S.barDone = true; clearTimers(); fromBar(); break;
    case 'end': toLobby(); break;
  }
}
$('next').onclick = advance;
let armed = ''; const arm = (k, l, ms) => { if (armed === k) return; nextBtn(l, ms); armed = k; };
setInterval(() => { // JOUHEVA: juomapöytä jatkuu itsestään, kun kaikki ovat juoneet (tai 45 s kulunut)
  if (S.phase !== 'bar') { armed = ''; return; }
  const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva';
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
  if (performance.now() - S.drinkStart > 45000 / SP) arm(k + 't', lbl, 4000);
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else if (S.phase !== 'load' || S.loadErr) advance(); }
});
if (TEST) window.ZK = { chat: (u, t, id) => onChat(u.toLowerCase(), u, t, id || ''), S, Z, advance, toEnd, connect, ITEMS, ZMatch, layout };
if (window.JomaNav) {
  JomaNav.busy = () => !['connect', 'lobby', 'end'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (TEST && QS.get('kanava')) { $('channel').value = QS.get('kanava'); }
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect, show, drawSeats, Picks }; // vain ?debug: testit
})();
