/* Nirmopelit: Humalazoom (Ilari 2026-12-22). Vaikeampi Zoomikuva: kuva loitontuu yksityiskohdasta (eläimen silmä, tassu, höyhen…),
   ja samalla se heiluu, sumenee ja tuplaantuu kuin humalassa (js/nirmopelit/1-humala.js), välillä selvät hetket.
   Kaikki aiheet ovat yhtä kategoriaa: jokainen kuva arvotaan koko kuvapankista (data/humalazoom/kohteet.js), aiheet vain järjestävät harhautukset.
   Vastaus: nimi chattiin (eniten pisteitä, ennen vaihtoehtoja vielä enemmän) tai A–D, kun vaihtoehdot tulevat (40 % ajasta).
   Jokaiselta katsojalta lasketaan vain ensimmäinen vastaus. Väärin vastanneet juovat (enintään yksi juoma kuvaa kohden), vastaamatta jättäneet eivät.
   Sarja: 10 kuvaa, kolme ensimmäistä helpompia, viimeinen tuplapisteillä. Humalataso valitaan aulassa. !kippis heilauttaa kuvaa (kerran kuvaa kohden). */
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STREAMERS = window.JomaChat?.STREAMERS || ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa'];
const GAME_ID = 'nirmopelit';
const QS = new URLSearchParams(location.search), TEST = QS.has('testi'), SP = TEST ? +(QS.get('nopea') || 1) : 1;
const rnd = Math.random, shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fi = (v, d = 1) => v.toFixed(d).replace('.', ',');
// aiheet: nimi ja paino arvonnassa (liput ja eläimet ovat isoja aiheita, mikroskooppikuvat yllätyksiä)
const CATS = { elaimet: ['Eläimet', 3], linnut: ['Linnut', 1.4], koirat: ['Koirarodut', 1], puut: ['Puulajit', .7], sienet: ['Sienet', .7], hedelmat: ['Hedelmät', 1],
  liput: ['Liput', 1.4], maalaukset: ['Maalaukset', 1], avaruus: ['Avaruus', 1], retro: ['Retrolaitteet', 1], mikroskooppi: ['Mikroskooppikuvat', .8], klassikot: ['Suomalaiset klassikot', .35] };
const MAXCAT = { mikroskooppi: 2, klassikot: 1 };
const ITEMS = (globalThis.HZ_KOHTEET || []).map(([cat, alts, src, focus, dec, q], i) => {
  const ext = /^https:/.test(src) ? '' : src.slice(3), vec = /\.svg$/i.test(ext);
  return { i, cat, alts, name: alts[0], src, file: ext, dir: ext ? src.slice(0, 2) : '', focus: focus || null, dec: dec || null, q: q || '', vec, light: vec || /\.png$/i.test(ext) || cat === 'liput' };
});
ZMatch.setAll(ITEMS);
const NAMES = new Set(ITEMS.flatMap(it => it.alts.map(ZMatch.norm)));
const REVEAL = .4, CD = 5; // vaihtoehdot tulevat näkyviin (osuus ajasta), laskuri seuraavaan kuvaan
let TIME = 25, COUNT = 10, LEVEL = 2;

const S = { channel: '', phase: 'connect', round: -1, plan: [], players: new Map(), seen: new Map(), timers: [], game: {},
  ans: new Map(), opts: [], correct: 0, shown: 0, drinkers: [], drinkStart: 0, fastest: { name: '', f: Infinity }, quick: { name: '', t: Infinity, item: '' }, kip: new Set(), kipT: 0 };
const later = (f, ms) => { const id = setTimeout(f, ms / SP); S.timers.push(id); return id; };
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

/* ---------- ääni: pehmeät äänet, ei piippauksia ---------- */
const VKEY = 'joma_aanenvoimakkuus';
$('vol').value = localStorage.getItem(VKEY) ?? 70;
let ac = null;
function tone(f = 440, d = .2, type = 'sine', g = .1, when = 0, to = 0) {
  try {
    ac ??= new AudioContext(); const v = $('vol').value / 100 * g; if (!v) return;
    const o = ac.createOscillator(), gn = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + Math.min(.03, d / 3)); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch {}
}
const sfx = {
  go: () => tone(140, .9, 'sine', .12, 0, 70),
  tick: () => { tone(1800, .025, 'triangle', .035); tone(900, .03, 'sine', .03, .01); }, // kellon tikitys viimeisillä sekunneilla
  opt: () => tone(520, .18, 'sine', .07, 0, 620),
  kippis: () => { tone(1320, .35, 'sine', .06); tone(1760, .3, 'sine', .04, .04); },
  reveal: () => tone(220, .8, 'sine', .1, 0, 440),
  right: () => [523, 659, 784].forEach((f, i) => tone(f, .3, 'sine', .08, i * .07)),
  miss: () => tone(196, .5, 'sine', .08, 0, 150),
  count: () => tone(440, .16, 'sine', .07),
  drink: () => tone(980, .12, 'sine', .08),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .4, 'sine', .1, i * .12))
};

/* ---------- tilastot (juomapelit_v1, sama rakenne kuin muissa peleissä) ---------- */
const KEY = 'juomapelit_v1';
const db = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = d[chKey()] ??= { all: {}, nights: {}, played: [] }; c.all ??= {}; c.nights ??= {}; c.games ??= {}; c.games[GAME_ID] ??= { all: {} }; return c; }
function record(rows) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= {}, gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  window.JomaKausi?.lisaa(c, GAME_ID, rows);
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= {};
  const best = Math.min(...Object.values(c.all).map(v => v.f || Infinity));
  for (const b of [S.game, c.all, n]) { const x = b[name] ??= { p: 0, d: 0, a: 0 }; x.k = (x.k || 0) + 1; if (f != null && (!x.f || f < x.f)) x.f = f; }
  dbSave(d);
  const rec = best < Infinity && f < best; if (rec) window.JomaKooste?.ennatys(name, f);
  return rec;
}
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
const SECTIONS = ['connect', 'pick', 'lobby', 'play', 'bar', 'end'];
function show(id) { SECTIONS.forEach(s => $(s).classList.toggle('hidden', s !== id)); }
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
const ldSel = (id, k) => { try { const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; } catch {} };
const sv = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const LVL = { 1: 'Hiprakka', 2: 'Humala', 3: 'Kännissä' };
function applySet() {
  TIME = TEST && +QS.get('aika') || +$('setTime').value || 25; COUNT = +$('setCount').value || 10;
  document.querySelectorAll('.tSec').forEach(e => e.textContent = TIME); document.querySelectorAll('.nCount').forEach(e => e.textContent = COUNT);
  document.querySelectorAll('#levels .lvl').forEach(b => b.classList.toggle('on', +b.dataset.l === LEVEL));
}
ldSel('setTime', 'joma_aika_humalazoom'); ldSel('setDelay', 'joma_viive'); ldSel('setCount', 'humalazoom_kuvia');
LEVEL = clamp(+(localStorage.getItem('humalazoom_taso') || (TEST && QS.get('taso')) || 2), 1, 3); if (TEST && QS.get('taso')) LEVEL = +QS.get('taso'); applySet();
$('setTime').onchange = () => { applySet(); sv('joma_aika_humalazoom', $('setTime').value); };
$('setCount').onchange = () => { applySet(); sv('humalazoom_kuvia', $('setCount').value); };
$('setDelay').onchange = () => sv('joma_viive', $('setDelay').value);
$('levels').onclick = e => { const b = e.target.closest('.lvl'); if (!b) return; LEVEL = +b.dataset.l; sv('humalazoom_taso', LEVEL); applySet(); demo(); };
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
  if (S.phase === 'connect') toPick();
  if (TEST) { status('Testi #' + ch, true); return; }
  status('Yhdistetään kanavaan #' + ch + '…');
  ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });
}
const isHost = u => !!S.channel && u === S.channel;
const PICK_T = new Map();
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(); if (uid) UIDS.set(user, uid);
  if (!S.seen.has(user)) { S.seen.set(user, name); if (S.phase === 'lobby') drawHere(); }
  const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i);
  if (dm) { JOK('!juoma'); return drinkCmd(user, name, (dm[1] || '').trim()); }
  if (/^!kippis\b/i.test(raw) && (S.phase === 'play' || S.phase === 'grace')) return kippis(user, name);
  if (/(?:^|[\s!.,:;])(?:juotu|juottu|juotiin|kippis|skål|skaal|skool|done|tyhjä|tyhja|cheers)(?![a-zåäö])|^[🍺🍻\s]+$/iu.test(raw)) return drank(user);
  if (raw.startsWith('!')) return JNO('komento, ei vastaus');
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')');
  answer(user, name, raw);
}
function kippis(user, name) {
  if (S.kip.has(user)) return JNO('!kippis jo käytetty tässä kuvassa');
  const now = performance.now(); if (now - S.kipT < 700) return JNO('!kippis: edellinen heilahdus kesken');
  S.kip.add(user); S.kipT = now; fx.kick(); sfx.kippis(); JOK('!kippis'); toast(`<img src="kuvat/nirmopelit/kippis.webp" alt="" style="height:30px;vertical-align:-9px;margin-right:6px"><b>${esc(name)}</b> heilautti kuvaa`, 1800);
}
/* Pisteet: sama käyrä kuin Zoomikuvassa (20 000 → 500, alussa jyrkkä). Nimi täydet, ennen vaihtoehtoja +25 %, kirjain puolet, viimeinen kuva tuplat. */
function points(te) {
  const p = clamp(te / TIME, 0, 1), f = (Math.exp(-5 * p) - Math.exp(-5)) / (1 - Math.exp(-5));
  return Math.round(500 + 17500 * f + 2000 * (1 - p));
}
const near = (raw, text) => { const a = ZMatch.norm(raw), b = ZMatch.norm(text); return a.length > 1 && (a === b || ZMatch.dist(a, b) <= ZMatch.allow(b.length)); };
function answer(user, name, raw) {
  const t = (performance.now() - S.t0) / 1000 * SP;
  if (S.ans.has(user)) return JNO('vastasi jo tähän kuvaan (vain ensimmäinen lasketaan)');
  let kind, ok, letter = -1;
  const lm = raw.match(/^([abcd])(?:[\s.):!]*)$/i);
  if (lm) {
    letter = 'abcd'.indexOf(lm[1].toLowerCase());
    if (letter >= S.shown) return JNO('vaihtoehto ' + lm[1].toUpperCase() + ' ei ole vielä näkyvissä');
    kind = 'kirjain'; ok = letter === S.correct;
  } else {
    const r = ZMatch.check(raw, S.item, S.item.i);
    if (r.ok) { kind = 'nimi'; ok = true; }
    else if (S.opts.some((o, i) => i !== S.correct && near(raw, o)) || NAMES.has(ZMatch.norm(raw))) { kind = 'nimi'; ok = false; }
    else return JNO('ei vastaus: "' + raw.slice(0, 40) + '"');
  }
  if (!S.players.has(user)) S.players.set(user, { user, name, pts: 0, ok: 0, tried: 0, drinks: 0, best: Infinity, host: isHost(user) });
  const p = S.players.get(user); p.name = name;
  const te = Math.max(0, t - streamDelay()), early = kind === 'nimi' && S.shown === 0, last = S.round === S.plan.length - 1;
  const pts = ok ? Math.round(points(te) * (kind === 'nimi' ? (early ? 1.25 : 1) : .5) * (last ? 2 : 1)) : 0;
  S.ans.set(user, { user, name, t: te, ok, kind, pts, letter, early, host: isHost(user) });
  JOK((isHost(user) ? 'JUONTAJA ' : '') + (kind === 'kirjain' ? 'kirjain ' + 'ABCD'[letter] : 'nimi') + ' kirjattu');
  sfx.opt(); drawAns();
}
function drinkCmd(user, name, rest) {
  const now = Date.now(); if (now - (PICK_T.get(user) || 0) < 1500) return; PICK_T.set(user, now);
  rest = rest.replace(/\s+/g, ' ').slice(0, 40);
  if (!rest) { const p = Picks.find(user); return toast(p ? `${esc(name)}: juomasi on <b>${esc(p.d)}</b>` : `${esc(name)}: kirjoita <b>!juoma</b> ja juoman nimi, esim. !juoma lonkero`); }
  if (/^(?:pois|reset|auto)$/i.test(rest)) { Picks.del(user); toast(`${esc(name)}: oma juoma poistettu, peli valitsee juoman`); }
  else { const m = BiisiSeats.matchDrink(rest); Picks.set(user, name, m); toast(`<img src="baari/${encodeURI(m.file)}.webp" alt="" style="height:26px;vertical-align:-7px;margin-right:6px">${esc(name)}: <b>${esc(m.name)}</b>${m.reason === 'fallback' ? ' · tuntematon juoma, saat vesilasin 💧' : ''}`); }
  if (S.phase === 'lobby') drawHere(); if (S.phase === 'bar') drawSeats(false);
}

/* ---------- pelin valinta (Ilari 2026-12-22): Nirmopelien alla valitaan peli, toistaiseksi vain Humalazoom ---------- */
function toPick() { window.JomaKooste?.piilota(); S.phase = 'pick'; show('pick'); $('roundTag').textContent = ''; nextBtn('Valitse'); }
$('games').onclick = e => { if (e.target.closest('.game')) toLobby(); };
/* ---------- aula ---------- */
function toLobby() {
  window.JomaKooste?.piilota(); S.phase = 'lobby'; show('lobby'); $('roundTag').textContent = ''; drawHere(); nextBtn('Aloita peli');
  const all = Object.entries((db()[chKey()] || {}).games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  $('lobbyTop').innerHTML = all.length ? '<h2>Kaikkien aikojen selvänäkijät</h2><ol>' + all.map(([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`).join('') + '</ol>' : '';
}
function drawHere() {
  if (!S.seen.size) return;
  $('here').innerHTML = [...S.seen].slice(-40).map(([u, n]) => { const p = Picks.find(u); return `<span class="pchip">${esc(n)}${p ? ` <small>${esc(p.d)}</small>` : ''}</span>`; }).join('');
}
function demo() { const b = document.querySelector(`#levels .lvl[data-l="${LEVEL}"]`); if (!b) return; b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
/* sarja: aiheet painotetusti, sama aihe ei kahdesti peräkkäin, kuvat eivät toistu ennen kuin muut on nähty (humalazoom_nahdyt) */
const SEEN_K = 'humalazoom_nahdyt';
const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN_K)) || []; } catch { return []; } };
function makePlan() {
  if (QS.get('kohde')) return QS.get('kohde').split(',').map(n => ITEMS.find(it => ZMatch.norm(it.name) === ZMatch.norm(n))).filter(Boolean);
  const seenArr = seenList(), seen = new Map(seenArr.map((f, i) => [f, i])), key = it => it.src;
  const pool = c => { const all = ITEMS.filter(it => it.cat === c); return [...shuffle(all.filter(it => !seen.has(key(it)))), ...all.filter(it => seen.has(key(it))).sort((x, y) => seen.get(key(x)) - seen.get(key(y)))]; };
  const pools = Object.fromEntries(Object.keys(CATS).map(c => [c, pool(c)])), used = {}, out = [];
  for (let guard = 0; out.length < COUNT && guard < 2000; guard++) {
    const prev = out[out.length - 1]?.cat, cand = Object.keys(CATS).filter(c => pools[c].length && c !== prev && (used[c] || 0) < (MAXCAT[c] ?? 99));
    if (!cand.length) break;
    let r = rnd() * cand.reduce((s, c) => s + CATS[c][1], 0), c = cand[0]; for (const x of cand) { r -= CATS[x][1]; if (r <= 0) { c = x; break; } }
    out.push(pools[c].shift()); used[c] = (used[c] || 0) + 1;
  }
  return out;
}
function startGame() {
  clearTimers(); applySet(); S.round = -1; S.fails = 0; S.plan = makePlan(); S.players = new Map(); S.game = {}; S.fastest = { name: '', f: Infinity }; S.quick = { name: '', t: Infinity, item: '' }; window.JomaKooste?.nollaa();
  preload(S.plan[0]); nextRound();
}
/* harhautukset: kohteen omat (esim. mikroskooppikuvien isot näköislaiset) tai saman aiheen lähikohteet listassa (lista on järjestetty samankaltaisten ryhmiin) */
function makeOpts(it) {
  let dec = it.dec ? it.dec.slice() : null;
  if (!dec) {
    const same = ITEMS.filter(x => x.cat === it.cat && ZMatch.norm(x.name) !== ZMatch.norm(it.name));
    const close = same.filter(x => Math.abs(x.i - it.i) <= 12);
    dec = [...shuffle(close.length >= 3 ? close : same)].slice(0, 3).map(x => x.name);
    if (dec.length < 3) dec.push(...shuffle(ITEMS.filter(x => x.cat !== it.cat)).slice(0, 3 - dec.length).map(x => x.name));
  }
  const all = shuffle([it.name, ...shuffle(dec).slice(0, 3)]);
  return { opts: all, correct: all.indexOf(it.name) };
}

/* ---------- kuvat: Commons (pienoiskuva 1600 px → alkuperäinen → Special:FilePath) tai suora https-osoite ---------- */
const CB = 'https://upload.wikimedia.org/wikipedia/commons/';
function urls(it) {
  if (!it.file) return [it.src];
  const n = encodeURIComponent(it.file.replace(/ /g, '_')), d = it.dir[0] + '/' + it.dir + '/';
  const thumb = `${CB}thumb/${d}${n}/1600px-${n}${it.vec || /\.(tiff?|webp)$/i.test(it.file) ? '.png' : ''}`;
  return [thumb, ...(it.vec ? [] : [CB + d + n]), 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(it.file) + '?width=1600'];
}
const IMG = new Map();
function preload(it) {
  if (!it || IMG.has(it.src)) return IMG.get(it?.src);
  const rec = { ok: false, fail: false, focus: null, cbs: [] }; IMG.set(it.src, rec);
  const done = () => { rec.cbs.forEach(f => f()); rec.cbs = []; };
  const list = urls(it); let k = 0, cors = true;
  const load = () => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.decoding = 'async';
    im.onload = () => { rec.img = im; rec.ok = true; rec.focus = it.focus || autoFocus(im, it) || [.5 + (rnd() - .5) * .3, .5 + (rnd() - .5) * .3]; done(); };
    im.onerror = () => { if (cors && k === list.length - 1) { cors = false; return load(); } if (++k < list.length) return load(); rec.fail = true; done(); };
    im.src = list[k]; };
  load(); return rec;
}
function autoFocus(im, it) { // yksityiskohtaisin kohta läheltä keskustaa (kuten Zoomikuvassa), jos kohteelle ei ole asetettu tarkennusta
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
    return [clamp(k.cx + (rnd() - .5) / G * .6, .1, .9), clamp(k.cy + (rnd() - .5) / G * .6, .1, .9)];
  } catch { return null; }
}

/* ---------- kierros ---------- */
const fx = HumalaFX.create($('hz'));
let raf = 0;
function nextRound() {
  clearTimers(); S.round++;
  if (S.round >= S.plan.length) return toEnd();
  const it = S.plan[S.round]; S.item = it; S.ans = new Map(); S.kip = new Set(); S.shown = 0; S.phase = 'load';
  Object.assign(S, makeOpts(it));
  preload(S.plan[S.round + 1]);
  const last = S.round === S.plan.length - 1;
  $('roundTag').textContent = `Kuva ${S.round + 1}/${S.plan.length}`;
  $('kick').textContent = `Kuva ${S.round + 1} / ${S.plan.length} · ${LVL[LEVEL]}${last ? ' · tuplapisteet' : ''}`;
  $('question').textContent = 'Mikä kuvassa on?';
  $('answer').classList.add('hidden'); $('cd').classList.add('hidden'); $('verdict').classList.add('hidden');
  JomaVaihto.lukitut($('opts')); $('rule').textContent = 'Kirjoita nimi chattiin.'; $('vTitle').textContent = 'Vastanneet'; drawAns();
  $('ring').classList.add('off'); setRing(TIME, TIME); $('ph').classList.toggle('light', it.light); $('hz').classList.remove('on');
  show('play'); nextBtn(null);
  const rec = preload(it);
  $('loading').textContent = 'Ladataan kuvaa…'; S.loadErr = false;
  const go = () => {
    if (S.item !== it || S.phase !== 'load') return;
    if (!rec.ok) {
      if (++S.fails >= 3) { S.loadErr = true; $('loading').textContent = 'Kuvat eivät lataudu. Tarkista verkkoyhteys.'; $('loading').classList.remove('hidden'); return nextBtn('Yritä uudelleen'); }
      const alt = shuffle(ITEMS.filter(x => x.cat === it.cat && !S.plan.includes(x) && !IMG.get(x.src)?.fail))[0];
      if (alt) { S.plan[S.round] = alt; S.round--; return nextRound(); } return nextRound();
    }
    $('loading').classList.add('hidden'); beginPlay(rec);
  };
  if (rec.ok || rec.fail) go(); else { $('loading').classList.remove('hidden'); rec.cbs.push(go); later(() => { if (!rec.ok) { rec.fail = true; go(); } }, 12000); }
}
function beginPlay(rec) {
  const it = S.item, im = rec.img, long = Math.max(im.naturalWidth, im.naturalHeight), easy = S.round < 3;
  let z0 = it.vec ? 9 : clamp(Math.min(long, 1600) / 180, 4, 9); if (easy) z0 *= .75;
  fx.set(im, { focus: rec.focus, light: it.light, z0 }); S.easy = easy;
  requestAnimationFrame(() => $('hz').classList.add('on'));
  S.phase = 'play'; S.fails = 0; S.t0 = performance.now(); S.lastP = 0; S.lastF = 1; S.lastSec = TIME + 1; $('ring').classList.remove('off'); sfx.go();
  const seen = seenList().filter(f => f !== it.src); seen.push(it.src); sv(SEEN_K, JSON.stringify(seen.slice(-Math.floor(ITEMS.length * .8))));
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function frame(now) {
  const el = (now - S.t0) / 1000 * SP;
  if (S.phase === 'play' || S.phase === 'grace') {
    const fade = clamp((1 - el / TIME) / .2, 0, 1); // viimeinen viidennes: efektit hellittävät
    const r = fx.frame(el, clamp(el / (TIME * .85), 0, 1), { level: LEVEL, easy: S.easy, fade });
    $('selva').classList.toggle('on', !!r && r.clear < .35 && fade > .5 && LEVEL > 0); // selvä hetki S.lastP = clamp(el / (TIME * .85), 0, 1); S.lastF = fade;
    if (S.phase === 'play') tick(el);
  } else if (S.phase === 'reveal') { $('selva').classList.remove('on'); // paljastus: kuva selkenee ja loitontuu kokonaan
    const r = (now - S.rv) / 1000; fx.frame(el, clamp(S.lastP + r * 1.4, 0, 1), { level: LEVEL, fade: clamp(S.lastF - r * 2.5, 0, 1) });
    if (r > 1.2) return;
  }
  if (['play', 'grace', 'reveal'].includes(S.phase)) raf = requestAnimationFrame(frame);
}
addEventListener('resize', () => { if (S.phase === 'reveal' || S.phase === 'bar') fx.still(); });
function tick(el) {
  const left = TIME - el; setRing(left, TIME);
  if (!S.shown && el >= TIME * REVEAL) showOpts();
  const sec = Math.ceil(left); if (sec !== S.lastSec) { S.lastSec = sec; if (sec <= 5 && sec > 0) sfx.tick(); }
  if (left <= 0) {
    const d = streamDelay(); setRing(0, TIME); $('ring').classList.add('off');
    if (!d) return reveal();
    S.phase = 'grace'; flash('Aika loppui! Viimeiset vastaukset…', 'warn', d * 1000); later(reveal, d * 1000);
  }
}
function showOpts(kesto) { // kaikki vaihtoehdot yhtä aikaa, tekstit paljastuvat hitaasti (JomaVaihto)
  if (S.shown) return; S.shown = 4;
  $('question').textContent = S.item.q || 'Mikä kuvassa on?'; $('rule').textContent = 'Vastaa chattiin nimi tai a, b, c tai d.';
  JomaVaihto.nayta($('opts'), S.opts, { kesto, nopeus: SP }); drawAns();
}
function drawAns() {
  const A = [...S.ans.values()]; $('vCount').textContent = A.length;
  if (S.phase === 'reveal' || S.phase === 'bar') {
    const R = A.filter(a => a.ok).sort((a, b) => b.pts - a.pts);
    $('vlist').innerHTML = R.map((r, i) => `<li class="${i ? '' : 'first'}${r.host ? ' host' : ''}"><span>${esc(r.name)}</span><em>${r.kind === 'nimi' ? (r.early ? 'nimi heti' : 'nimi') : 'ABCD'[r.letter]} · ${fi(r.t, 2)} s</em><b>+${r.pts}</b></li>`).join('');
    $('tries').innerHTML = A.length ? `Oikein <b>${R.length}</b> / ${A.length}` : '';
    return;
  }
  $('vlist').innerHTML = A.slice(-14).map(a => `<li class="pend${a.host ? ' host' : ''}"><span>${esc(a.name)}</span><em>${a.kind === 'nimi' ? 'nimi' : 'vaihtoehto'}</em></li>`).join('');
  $('tries').innerHTML = '';
}
window.JomaHiiri?.on('#opts .opt[data-i]', el => 'abcd'[+el.dataset.i]);

/* ---------- paljastus ---------- */
function reveal() {
  S.phase = 'reveal'; S.barDone = false; S.rv = performance.now(); setRing(0, TIME); $('ring').classList.add('off'); sfx.reveal();
  showOpts(0);
  const it = S.item, A = [...S.ans.values()], R = A.filter(a => a.ok).sort((a, b) => a.t - b.t), rows = [], D = [];
  for (const a of A) {
    const p = S.players.get(a.user); p.tried++;
    if (a.ok) { p.pts += a.pts; p.ok++; p.best = Math.min(p.best, a.t); rows.push({ name: a.name, p: a.pts, d: 0, a: 1, c: 1, user: a.user }); if (a.t < S.quick.t) S.quick = { name: a.name, t: a.t, item: it.name }; }
    else { D.push({ user: a.user, name: a.name, host: a.host, n: 1, why: a.kind === 'kirjain' ? `vastasi ${'ABCD'[a.letter]}` : 'väärä nimi' }); rows.push({ name: a.name, p: 0, d: 1, a: 1, c: 0, user: a.user }); p.drinks++; }
  }
  record(rows); S.drinkers = D; window.JomaKooste?.kierros(rows, it.name, [...S.players.values()].find(p => p.host)?.name);
  document.querySelectorAll('#opts .opt').forEach((o, i) => o.classList.add(i === S.correct ? 'right' : 'wrong'));
  const f = R[0], a = $('answer'), credit = it.file ? 'Kuva: Wikimedia Commons · ' + esc(it.file.replace(/\.[a-z]+$/i, '')) : 'Kuva: S-kaupat';
  a.innerHTML = `<div class="k">${esc(CATS[it.cat]?.[0] || '')} · oikea vastaus</div><div class="a">${esc(it.name)}</div>` +
    (f ? `<div class="f">Nopein: <b>${esc(f.name)}</b> ${fi(f.t, 2)} s · ${JomaNum.html('+' + f.pts, { vari: 'kulta', koko: '1.6em', efekti: 'pomppu hehku', viive: .3 })} pistettä</div>`
       : `<div class="f">${A.length ? 'Kukaan ei vastannut oikein!' : 'Kukaan ei vastannut.'}</div>`) + `<div class="cr">${credit}</div>`;
  a.classList.remove('hidden'); if (f) JomaNum.lenna('+' + f.pts, { el: a }, { vari: 'kulta' });
  $('vTitle').textContent = 'Pisteet tästä kuvasta'; drawAns();
  const v = $('verdict'); v.classList.remove('hidden');
  v.innerHTML = D.length ? `<span class="dn"><b class="dr">Juomaan ${D.length}:</b> ${D.slice(0, 12).map(d => esc(d.name)).join(', ')}${D.length > 12 ? ' …' : ''}</span>` : (A.length ? '<b>Kukaan ei juo!</b> Kaikki vastanneet osuivat oikeaan.' : 'Kukaan ei vastannut, kukaan ei juo.');
  if (R.length) sfx.right(); else if (A.length) sfx.miss();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  const last = S.round >= S.plan.length - 1;
  nextBtn(D.length ? 'Juomapöytään' : last ? 'Tulostaulu' : 'Seuraava kuva', D.length ? 7000 : 5200);
  if (!D.length && !last) countdown();
}
function countdown() {
  const el = $('cd'); el.classList.remove('hidden');
  for (let i = 0; i <= CD; i++) later(() => { if (i === CD) return; el.innerHTML = `Seuraava kuva <b class="pop">${CD - i}</b>`; if (CD - i <= 3) sfx.tick(); }, i * 1000);
}

/* ---------- juomapöytä (yhteinen JomaBaari) ---------- */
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
  $('barTitle').textContent = 'Väärin vastanneet juovat';
  nextBtn(S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva');
  $('barSub').innerHTML = 'Juojat esitellään · juominen alkaa lähtölaskennan jälkeen';
  const tok = S.barTok = (S.barTok || 0) + 1;
  drawSeats(true, () => { if (S.phase !== 'bar' || S.barTok !== tok) return; $('barSub').innerHTML = 'Kirjoita chattiin <code>!juotu</code>, kun lasi on tyhjä'; count(); });
  const steps = ['3', '2', '1', 'KIPPIS!'];
  const count = () => steps.forEach((s, i) => later(() => { const c = $('count'); c.textContent = s; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); if (i < 3) sfx.count(); else { sfx.kippis(); S.drinkStart = performance.now(); $('clock').classList.remove('hidden'); clock(); } }, i * 850));
}
function clock() { if (S.phase !== 'bar' || !S.drinkStart) return; if (S.drinkers.every(d => d.done)) return; $('clock').textContent = fi((performance.now() - S.drinkStart) / 1000) + ' s'; requestAnimationFrame(clock); }
setInterval(() => {
  if (S.phase !== 'bar' || !S.drinkStart || performance.now() - S.drinkStart < 2000 / SP || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); feed(`🍻 <b>${esc(d.name)}</b>: etuajassa tullut kuittaus merkitty juoduksi`); } });
  drawSeats(false); if (S.drinkers.every(x => x.done)) feed('✅ Kaikki lasit tyhjinä. Hyvin juotu!');
}, 400);
function drank(user) {
  const d = S.drinkers.find(x => x.user === user && !x.done); if (!d) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');
  if (S.phase !== 'bar') return JNO('ei juomisvaihe nyt (' + S.phase + ')');
  if (!S.drinkStart || performance.now() - S.drinkStart < 2000 / SP) {
    if (d.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua');
    d.pend = true; JOK('kirjattu etuajassa');
    return feed(`⏳ <b>${esc(d.name)}</b>: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu.`);
  }
  d.done = true; d.f = Math.round((performance.now() - S.drinkStart) / 100) / 10; sfx.drink(); JOK('juomakuittaus ✓ aika ' + d.f + ' s');
  const rec = recordKip(d.name, d.f); if (d.f < S.fastest.f) S.fastest = { name: d.name, f: d.f };
  feed(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}<b>${esc(d.name)}</b> joi ${fi(d.f)} sekunnissa`, rec);
  drawSeats(false);
  if (S.drinkers.every(x => x.done)) feed('✅ Kaikki lasit tyhjinä. Hyvin juotu!');
}
function fromBar() {
  if (S.round >= S.plan.length - 1) return toEnd();
  S.phase = 'reveal'; show('play'); fx.still(); nextBtn('Seuraava kuva', CD * 1000); countdown();
}

/* ---------- loppu ---------- */
let spotT = 0;
function toEnd() {
  clearTimers(); S.phase = 'end'; show('end'); nextBtn('Uusi sarja'); $('roundTag').textContent = ''; sfx.win();
  const P = [...S.players.values()], N = S.plan.length, top = (f, min = 1) => P.filter(p => f(p) >= min).sort((a, b) => f(b) - f(a))[0];
  const best = top(p => p.pts), drunk = top(p => p.drinks), sharp = top(p => p.ok, 2);
  $('endTitle').textContent = best ? `${best.name} voitti!` : 'Tulostaulu';
  const aw = [['kuvat/zoomikuva/pokaali.webp', 'Voittaja', best?.name, best && `${best.pts} pistettä · ${best.ok}/${N} oikein`], ['kuvat/zoomikuva/nopein.webp', 'Selvin katse', S.quick.name, S.quick.name && `${fi(S.quick.t, 2)} s · ${S.quick.item}`], ['⚡', 'Nopein party drinker', S.fastest.name, S.fastest.name && `${fi(S.fastest.f)} sekuntia`], ['🍺', 'Eniten juonut', drunk?.name, drunk && `${drunk.drinks} juomaa`], ['kuvat/zoomikuva/oikein.webp', 'Eniten oikein', sharp?.name, sharp && `${sharp.ok}/${N} kuvaa`]]
    .filter(a => a[2]).slice(0, 4);
  $('awards').innerHTML = aw.length ? aw.map((a, i) => `<div class="card award" style="animation-delay:${i * .15}s"><div class="ic">${a[0].startsWith('kuvat/') ? `<img src="${a[0]}" alt="">` : a[0]}</div><h3>${a[1]}</h3><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>`).join('') : '<div class="card award" style="grid-column:1/-1"><b>Kukaan ei vastannut tällä kertaa</b></div>';
  const rank = P.filter(p => p.tried).sort((a, b) => b.pts - a.pts || b.ok - a.ok || a.best - b.best).slice(0, 12);
  const c = db()[chKey()] || {}, list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  const all = Object.entries(c.games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  const fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 3), drinks = Object.entries(c.all || {}).filter(([, v]) => v.d).sort((a, b) => b[1].d - a[1].d).slice(0, 3);
  $('boards').innerHTML = `<div class="card board score"><h3>Tulostaulu · ${N} kuvaa</h3>${rank.length ? `<table><tr><th></th><th>Nimi</th><th class="c">Oikein</th><th class="c">Nopein</th><th class="p">Pisteet</th></tr>${rank.map((p, i) => `<tr class="${i ? '' : 'w'}"><td class="r">${i + 1}.</td><td>${esc(p.name)}</td><td class="c">${p.ok} / ${N}</td><td class="c">${p.best < Infinity ? fi(p.best, 2) + ' s' : '–'}</td><td class="p">${JomaNum.html(p.pts, { vari: i ? 'neon' : 'kulta', koko: '1.3em', efekti: i ? '' : 'hehku' })}</td></tr>`).join('')}</table>` : '<div class="empty">Ei vastauksia.</div>'}</div>` +
    `<div class="card board"><h3>Humalazoomin kaikkien aikojen selvänäkijät</h3>${list(all, ([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`, 'Ei vielä tuloksia.')}<h3 style="margin-top:12px">Nopeimmat juojat · kaikki pelit</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${fi(v.f)} s</b></li>`, 'Ei vielä aikoja.')}<h3 style="margin-top:12px">Eniten juoneet · kaikki pelit</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${v.d}</b></li>`, 'Ei vielä juomia.')}</div>`;
  let k = 0; clearInterval(spotT); const B = [...document.querySelectorAll('#boards .board')]; const spot = () => B.forEach((b, i) => b.classList.toggle('spot', i === k % B.length)); spot();
  spotT = setInterval(() => { if (S.phase !== 'end') return clearInterval(spotT); k++; spot(); }, 9000);
  window.JomaKooste?.valmis({ kanava: S.channel,
    voittaja: best ? { n: best.name, v: `${best.pts} pistettä`, s: `${best.ok}/${N} oikein` } : null, top: rank.filter(p => p.pts).slice(1, 3).map(p => ({ n: p.name, v: p.pts + ' p' })),
    palkinnot: aw.filter(a => a[1] !== 'Voittaja').map(a => ({ ic: a[0], t: a[1], n: a[2], s: a[3] })),
    luvut: [[N, 'kuvaa'], [P.filter(p => p.tried).length, 'pelaajaa'], [P.reduce((s, p) => s + (p.drinks || 0), 0), 'juomaa'], [S.fastest.name ? fi(S.fastest.f) + ' s' : '', 'nopein kippis']] });
}

/* ---------- juontaja: välilyönti / nappi nopeuttaa, kaikki etenee itsestään ---------- */
function advance() {
  clearTimeout(autoT);
  switch (S.phase) {
    case 'pick': toLobby(); break;
    case 'lobby': startGame(); break;
    case 'load': if (S.loadErr) { S.fails = 0; for (const [f, r] of IMG) if (r.fail) IMG.delete(f); S.round--; nextRound(); } break;
    case 'play': case 'grace': clearTimers(); reveal(); break;
    case 'reveal': if (S.drinkers.length && $('bar').classList.contains('hidden') && !S.barDone) { S.barDone = true; clearTimers(); toBar(); } else { clearTimers(); S.barDone = false; nextRound(); } break;
    case 'bar': S.barDone = true; clearTimers(); fromBar(); break;
    case 'end': toLobby(); break;
  }
}
$('next').onclick = advance;
let armed = ''; const arm = (k, l, ms) => { if (armed === k) return; nextBtn(l, ms); armed = k; };
setInterval(() => {
  if (S.phase !== 'bar') { armed = ''; return; }
  const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva';
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
  if (performance.now() - S.drinkStart > 45000 / SP) arm(k + 't', lbl, 4000);
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else if (S.phase !== 'load' || S.loadErr) advance(); }
  if (S.phase === 'pick' && e.key === '1') toLobby();
  if (S.phase === 'lobby' && e.key === 'Escape') toPick();
  if (S.phase === 'lobby' && /^[123]$/.test(e.key)) { LEVEL = +e.key; sv('humalazoom_taso', LEVEL); applySet(); demo(); }
});
if (TEST) window.HZ = { chat: (u, t, id) => onChat(u.toLowerCase(), u, t, id || ''), S, fx, advance, toEnd, connect, ITEMS, makeOpts, urls };
if (window.JomaNav) {
  JomaNav.busy = () => !['connect', 'pick', 'lobby', 'end'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (TEST && QS.get('kanava')) { $('channel').value = QS.get('kanava'); }
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect, show, drawSeats, Picks };
})();
