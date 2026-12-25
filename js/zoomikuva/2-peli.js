/* Zoomikuva (Ilari 2026-12-19). Kuva loitontuu erittäin läheltä, chat kirjoittaa kohteen nimen suomeksi.
   Oikeasta 5 000 pistettä ja nopeudesta enintään 5 000 lisää (säännöt: Pisteet-kohta alempana). Kesken kuvan ei näytetä, onko joku jo arvannut oikein. Kuvan jälkeen pisteet ja nopein näkyvät kuvassa,
   väärin arvanneet keräävät huikan, sitten 5 s laskuri seuraavaan kuvaan. Huikat juodaan yhdessä joka viidennen kuvan jälkeen.
   Paljastustavat: 3-paljastustavat.js. Hudit ja "on lähellä": 4-arvaukset.js. Sarja (oletus 10 kuvaa) päättyy tulostauluun.
   Kuvat: Wikidatan pääkuvat Wikimedia Commonsista (tyokalut/zoomikuva/kohteet.txt), ladataan valmiiksi aulasta alkaen (js/yhteiset/lataaja.js). */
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
const CATV = ['Juomat', '🍹'], VARA = (globalThis.JOMA_VARA || []).map(([alts, file]) => ({ i: ITEMS.length, cat: 'juomat', alts, name: alts[0], file, w: 560, h: 560, light: true, oma: true })).map((it, k) => (it.i += k, ITEMS.push(it), it)); // varakuvat: eivät kuulu arvontaan
ZMatch.setAll(ITEMS, globalThis.ZK_HARHAT || { nimet: [], sanat: [] }); ZArvaukset.alusta(ITEMS); { const pois = new Set(globalThis.ZK_KARSITUT || []); ITEMS.forEach(it => it.pois = pois.has(it.file)); } // pelkkiä tekstilogoja ei arvota
const COOL = 2000, CD = 5; // väärän arvauksen tauko, laskuri seuraavaan kuvaan
const TAUKO = TEST && +QS.get('tauko') || 5, HUIKAT = 2; // juomatauko joka viidennen kuvan jälkeen, tauolla enintään 2 huikkaa katsojaa kohden
let TIME = 40, COUNT = 10;

let vaihe = 'connect', vaiheT = 0; // vaiheT = milloin vaihe vaihtui (tuplapainallus ei saa ohittaa seuraavaa vaihetta)
const S = { // aihe: null = juontaja ei ole vielä valinnut, '' = Sekoitus
  channel: '', get phase() { return vaihe; }, set phase(v) { vaihe = v; vaiheT = performance.now(); }, aihe: null, round: -1, plan: [], players: new Map(), seen: new Map(), timers: [], game: {},
  guess: new Map(), right: [], owe: new Map(), tavat: [], tries: 0, drinkers: [], drinkStart: 0, fastest: { name: '', f: Infinity }, quick: { name: '', t: Infinity, item: '' }
};
const later = (f, ms) => { const id = setTimeout(f, ms / SP); S.timers.push(id); return id; };
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

/* ---------- tilastot: juomat yhteiset kaikille peleille, tietäjät pelikohtaiset (juomapelit_v1) ---------- */
const KEY = 'juomapelit_v1';
const db = () => JomaKausi.lue();
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = JomaKausi.kanava(d, chKey()); c.games[GAME_ID] ??= { all: Object.create(null) }; return c; }
function record(rows) { // rows: [{name,p,d,a,c}]
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= Object.create(null), gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  window.JomaKausi?.lisaa(c, GAME_ID, rows); // kauden liigapisteet (js/yhteiset/kausi.js)
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= Object.create(null);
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
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto / SP}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(autoEteen, auto / SP); }
}
function autoEteen() { // !valitus-kaksintaistelun ajan peli odottaa; sen jälkeen uusi 5 s laskuri, ettei kuva ala yllättäen
  if (window.JomaDuel?.auki?.()) { S.odotti = true; autoT = setTimeout(autoEteen, 1000); return; }
  if (S.odotti) { S.odotti = false; if (S.phase === 'reveal' && S.tauko) { countdown(); return nextBtn('Seuraava kuva', CD * 1000); } }
  advance();
}
function toast(html, ms = 3000) { const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
function flash(text, cls, ms = 2200) { const f = $('flash'); f.textContent = text; f.className = 'on ' + (cls || ''); clearTimeout(flash.t); flash.t = setTimeout(() => f.className = '', ms / SP); }
function setRing(left, total) {
  const el = $('ring'), c = el.querySelector('.fg'), L = 2 * Math.PI * 44, o = Math.round(400 * clamp(left, 0, total) / total) / 400;
  if (c._o !== o) { c._o = o; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - o); } // piirretään vain, kun rengas tai luku oikeasti muuttuu (ei joka ruudulla)
  const t = el.querySelector('span'), n = String(Math.max(0, Math.ceil(left))); if (t.textContent !== n) t.textContent = n; el.classList.toggle('low', left <= 5 && left > 0);
}

/* ---------- asetukset (muistetaan) ---------- */
// aihe valitaan aulassa joka sarjaan erikseen: mitään ei ole valittu valmiiksi, eikä kanavan pikanappi ohita valintaa
$('aiheet').innerHTML = [['', ['Sekoitus', '🎲']], ...Object.entries(CATS)].map(([k, [n, e]]) => `<button class="cat" data-k="${k}"><i>${e}</i>${n}</button>`).join('');
$('aiheet').onclick = e => { const b = e.target.closest('.cat'); if (b) { b.blur(); valitseAihe(b.dataset.k); } }; // blur: välilyönti kuuluu Aloita peli -napille
function valitseAihe(k) {
  S.aihe = k; document.querySelectorAll('#aiheet .cat').forEach(b => b.classList.toggle('on', b.dataset.k === k)); applySet();
  if (k != null) arvoSarja(); if (S.phase === 'lobby') nextBtn(k == null ? null : 'Aloita peli');
}
const ldSel = (id, k) => { try { const v = localStorage.getItem(k); if (v != null && [...$(id).options].some(o => o.value === v)) $(id).value = v; } catch {} };
const sv = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
function applySet() {
  TIME = TEST && +QS.get('aika') || +$('setTime').value || 40; COUNT = +$('setCount').value || 10;
  document.querySelectorAll('.tSec').forEach(e => e.textContent = TIME); document.querySelectorAll('.nCount').forEach(e => e.textContent = COUNT);
  document.querySelectorAll('.catName').forEach(e => e.textContent = S.aihe == null ? '' : ' · ' + (S.aihe ? CATS[S.aihe][0] : 'Sekoitus'));
}
ldSel('setTime', 'joma_aika_zoomikuva'); ldSel('setDelay', 'joma_viive'); ldSel('setCount', 'zoomikuva_kuvia'); applySet();
$('setTime').onchange = () => { applySet(); sv('joma_aika_zoomikuva', $('setTime').value); };
$('setCount').onchange = () => { applySet(); sv('zoomikuva_kuvia', $('setCount').value); };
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
  if (JomaChat.juotu(raw)) return drank(user);
  if (raw.startsWith('!')) return JNO('komento, ei arvaus');
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei arvausaikaa nyt (' + (S.phase || '–') + ')');
  if (S.phase === 'grace' && isHost(user)) return JNO('juontajan aika loppui (viivevara on vain katsojille)');
  guess(user, name, raw);
}
/* Pisteet (yhteinen sääntö: js/yhteiset/pisteet.js):
   1. Oikea 6 000 + nopeus 0–4 000. Ensimmäiset 3 s täydet, sitten lisä pienenee tasaisesti nollaan kuvan loppuun mennessä.
   2. Striimin viive vähennetään vain katsojilta: juontaja näkee kuvan heti.
   3. Kopiointi: ensimmäisen oikean jälkeen nopeuslisä säilyy 5 s ja pienenee sitten enintään puoleen. Katsojan aika ei voi olla juontajan jo kirjoittamaa oikeaa parempi.
   4. Väärä arvaus −500 saman kuvan pisteistä, ei alle nollan. Pitkä juttelu (yli 6 sanaa) ei vähennä pisteitä.
   5. Putki: peräkkäiset oikeat kuvat +250, +500, +750, sitten aina +1 000 (lisätään paljastuksessa). */
const OIKEA = 6000, NOPEUS = 4000, VAARA = 500, PUTKI = 250, PUTKI_MAX = 1000;
function pisteet(t, host, vaarat) { // t = arvauksen saapumisaika sekunteina kuvan alusta
  const eka = S.right[0], d = streamDelay(), te = JomaPisteet.rajaa(JomaPisteet.aika(t, host, d), t, host, eka);
  const nop = Math.round(NOPEUS * JomaPisteet.nopeus(te, TIME) * JomaPisteet.kopio(t, host, d, eka)), miinus = Math.min(OIKEA + nop, VAARA * vaarat);
  return { te, nop, miinus, pts: OIKEA + nop - miinus };
}
/* Kesken kuvan mikään ruudulla ei saa kertoa, menikö oikein. Siksi se, onko viesti arvaus, päätetään ennen vertailua oikeaan (ZMatch.arvausko),
   ja Arvauksia-luku kasvaa jokaisesta arvauksesta: myös jo oikein arvanneen ja tauolla olevan. */
function guess(user, name, raw) {
  if (!ZMatch.arvausko(raw, S.item.cat)) return JNO('juttelua, ei arvaus');
  const now = performance.now(), host = isHost(user);
  if (!S.players.has(user)) S.players.set(user, { user, name, pts: 0, ok: 0, tried: 0, wrong: 0, drinks: 0, best: Infinity, putki: 0, putkiMax: 0, putkiR: -9, host });
  S.players.get(user).name = name;
  const g = S.guess.get(user) || { n: 0, w: 0, last: -1e9, ok: false, odottaa: null };
  S.guess.set(user, g); S.tries++;
  const jaljella = g.last + COOL / SP - now;
  if (jaljella > 0) { // tauko on sama oikean ja väärän jälkeen: se estää sarjatulen, mutta ei hukkaa vastausta: viimeisin arvaus tarkistetaan, kun tauko päättyy
    if (!g.odottaa) later(() => tauolta(user), jaljella * SP);
    g.odottaa = { raw, name }; JOK('tauolla: tarkistetaan, kun 2 s on kulunut edellisestä arvauksesta');
  } else tarkista(user, name, raw, now);
  drawGuessers(); // sama näkymä joka tapauksessa: oikea selviää vasta paljastuksessa
}
function tauolta(user) { // tauon aikana tullut arvaus, ajaksi tauon päättymishetki
  const g = S.guess.get(user), o = g?.odottaa; if (!o) return; g.odottaa = null; tarkista(user, o.name, o.raw, g.last + COOL / SP);
}
function tarkista(user, name, raw, now) {
  const g = S.guess.get(user), t = (now - S.t0) / 1000 * SP, host = isHost(user), r = ZMatch.check(raw, S.item, S.item.i); g.last = now;
  if (g.ok) { if (!r.ok) ZArvaukset.huti(user, name, raw, S.item); return JNO('arvasi jo oikein'); } // hudit näkyvät samoin kuin muilta, muuten puuttuva huti kertoisi osumasta
  g.n++;
  if (!r.ok) {
    const juttelu = ZMatch.words(raw).length > 6; if (!juttelu) g.w++;
    if (ZArvaukset.huti(user, name, raw, S.item) !== 'yla') g.huti = true; // pelkkä yläkäsite ("lintu" kotkasta) ei tuo huikkaa
    return JNO('väärin: "' + raw.slice(0, 40) + '" (' + r.why + (juttelu ? ', juttelua: ei pistevähennystä)' : ')'));
  }
  g.ok = true; const x = pisteet(t, host, g.w);
  S.right.push({ user, name, t: x.te, at: t, pts: x.pts, nop: x.nop, miinus: x.miinus, putki: 0, host }); JOK((host ? 'JUONTAJA ' : '') + 'oikein +' + x.pts + ' (' + r.why + ')');
  if (x.te < S.quick.t) S.quick = { name, t: x.te, item: S.item.name };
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
  window.JomaKooste?.piilota(); JomaVastakkain.piiloon(); S.phase = 'lobby'; show('lobby'); valitseAihe(null); $('roundTag').textContent = ''; drawHere();
  const all = Object.entries((db()[chKey()] || {}).games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  $('lobbyTop').innerHTML = all.length ? '<h2>Kaikkien aikojen tarkkasilmät</h2><ol>' + all.map(([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`).join('') + '</ol>' : '';
}
function drawHere() {
  if (!S.seen.size) return;
  $('here').classList.toggle('tiivis', S.seen.size > 20);
  $('here').innerHTML = [...S.seen].slice(-40).map(([u, n]) => { const p = Picks.find(u); return `<span class="pchip">${esc(n)}${p ? ` <small>${esc(p.d)}</small>` : ''}</span>`; }).join('');
}
/* sarja: sama kuva ei toistu ennen kuin muut on nähty (muistissa zoomikuva_nahdyt), Sekoituksessa aiheet vuorottelevat */
const SEEN_K = 'zoomikuva_nahdyt';
const seenList = () => { try { const v = JSON.parse(localStorage.getItem(SEEN_K)); return Array.isArray(v) ? v : []; } catch { return []; } };
function makePlan(COUNT) {
  const cat = S.aihe, seenArr = seenList(), seen = new Map(seenArr.map((f, i) => [f, i]));
  // näkemättömät ensin satunnaisessa järjestyksessä, sitten jo nähdyt vanhimmasta alkaen: sarjaan tulee aina valittu määrä kuvia
  const pool = c => { const all = ITEMS.filter(it => it.cat === c && !it.pois); return [...shuffle(all.filter(it => !seen.has(it.file))), ...all.filter(it => seen.has(it.file)).sort((x, y) => seen.get(x.file) - seen.get(y.file))]; };
  if (QS.get('kohde')) return QS.get('kohde').split(',').map(n => ITEMS.find(it => ZMatch.norm(it.name) === ZMatch.norm(n))).filter(Boolean);
  if (cat) return pool(cat).slice(0, COUNT);
  const cats = Object.keys(CATS), pools = Object.fromEntries(cats.map(c => [c, pool(c)])), out = [];
  let order = shuffle(cats.slice());
  for (let guard = 0; out.length < COUNT && guard < 1000; guard++) { if (!order.length) order = shuffle(cats.slice()); const c = order.shift(); if (pools[c].length && out[out.length - 1]?.cat !== c) out.push(pools[c].shift()); }
  return out;
}
function startGame() {
  clearTimers(); applySet(); S.round = -1; arvoSarja(); S.players = new Map(); S.game = Object.create(null); S.fastest = { name: '', f: Infinity }; S.quick = { name: '', t: Infinity, item: '' }; window.JomaKooste?.nollaa(); S.owe = new Map(); JomaVastakkain.alku(S.seen.get(S.channel) || S.channel);
  S.arvottu = ''; JomaLataa.poyta(); nextRound();
}
/* sarja arvotaan ja sen kuvien lataus alkaa jo aulassa; 3 ylimääräistä kuvaa odottaa varalla */
function arvoSarja() {
  const k = S.aihe + '|' + COUNT; if (S.arvottu === k) return; S.arvottu = k;
  const a = makePlan(COUNT + 3); S.plan = a.slice(0, COUNT); S.varalla = a.slice(COUNT); S.tavat = QS.get('tapa') ? S.plan.map((_, i) => QS.get('tapa').split(',')[i % QS.get('tapa').split(',').length]) : ZTavat.arvo(S.plan); K.esilataa(S.plan, 0, S.varalla);
}

/* ---------- kuvat: esilataus, varakuvat ja tarkennuskohta ---------- */
const K = JomaLataa.kuvasarja({
  avain: it => it.file, osoitteet: it => it.oma ? [encodeURI(it.file)] : JomaLataa.wiki(it.file, 1920, { w: it.w }), varakohteet: VARA,
  valmistele: (rec, it) => { rec.focus = focus(rec.img, it) || [.5 + (rnd() - .5) * .3, .5 + (rnd() - .5) * .3]; }
});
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
  const z = $('zimg'), k = $('zkan'); z.style.width = k.style.width = w + 'px'; z.style.height = k.style.height = h + 'px'; k.style.left = Z.fit.x + 'px'; k.style.top = Z.fit.y + 'px';
  if (ZTavat.tapa !== 'zoomi' && Math.abs(Z.kw - w) + Math.abs(Z.kh - h) > 1) ZTavat.koko(w, h); Z.kw = w; Z.kh = h;
  applyZoom(Z.s);
}
function applyZoom(s) {
  const f = Z.fit; if (!f) return; Z.s = s;
  const k = Z.z0 > 1 ? clamp((Z.z0 - s) / (Z.z0 - 1), 0, 1) : 1, e = k * k * (3 - 2 * k); // katse liukuu tarkennuskohdasta kuvan keskelle
  let vx = (Z.rec.focus[0] + (.5 - Z.rec.focus[0]) * e) * f.w, vy = (Z.rec.focus[1] + (.5 - Z.rec.focus[1]) * e) * f.h;
  const hw = f.W / 2 / s, hh = f.H / 2 / s; // ei näytetä kuvan ulkopuolta, kun zoomattu
  vx = hw * 2 >= f.w ? f.w / 2 : clamp(vx, hw, f.w - hw); vy = hh * 2 >= f.h ? f.h / 2 : clamp(vy, hh, f.h - hh);
  $('zimg').style.transform = `translate(${f.W / 2 - s * vx}px,${f.H / 2 - s * vy}px) scale(${s})`;
  const zt = $('zoomTag'), zs = s > 1.05 ? '🔍 ×' + fi(s) : ''; if (zt.textContent !== zs) zt.textContent = zs;
}
addEventListener('resize', () => { if (S.phase && !['connect', 'lobby', 'end', 'bar'].includes(S.phase)) layout(); });

/* ---------- kierros ---------- */
function nextRound() {
  clearTimers(); S.round++;
  if (S.round >= S.plan.length) return toEnd();
  S.phase = 'load'; S.item = null; S.loadErr = false; const r = S.round, elossa = () => S.phase === 'load' && S.round === r;
  $('loading').textContent = 'Ladataan kuvaa…'; K.esilataa(S.plan, r, S.varalla);
  let heti = true; K.odota(S.plan, r, S.varalla, { elossa, valmis: () => { heti = false; if (elossa()) kuvaValmis(); },
    ongelma: () => { S.loadErr = true; $('loading').textContent = 'Verkkoyhteys ei vastaa. Peli jatkuu heti, kun yhteys palaa.'; nextBtn('Yritä uudelleen'); } });
  if (heti) { naytaKierros(null); $('loading').classList.remove('hidden'); }
}
function kuvaValmis() { const it = S.plan[S.round]; naytaKierros(it); $('loading').classList.add('hidden'); beginPlay(K.hae(it)); }
function naytaKierros(it) {
  S.item = it; S.guess = new Map(); S.right = []; S.tries = 0;
  $('roundTag').textContent = `Kuva ${S.round + 1}/${S.plan.length}`;
  $('kick').textContent = `Kuva ${S.round + 1} / ${S.plan.length}`;
  $('catNow').textContent = it ? (CATS[it.cat] || CATV)[1] + ' ' + (CATS[it.cat] || CATV)[0] : '';
  $('question').textContent = !it ? 'Mikä kuvassa on?' : it.cat === 'liput' ? 'Minkä maan lippu?' : it.cat === 'julkkikset' ? 'Kuka kuvassa on?' : it.cat === 'logot' ? 'Kenen logo?' : 'Mikä kuvassa on?';
  $('hintBox').classList.add('hidden'); $('answer').classList.add('hidden'); $('cd').classList.add('hidden'); $('verdict').classList.add('hidden');
  $('vTitle').textContent = 'Arvanneet'; drawGuessers();
  $('ring').classList.add('off'); setRing(TIME, TIME);
  ZArvaukset.uusiKuva(); ZTavat.lopeta($('zkan')); $('ph').classList.remove('kangas'); $('zimg').classList.remove('on'); $('ph').classList.toggle('light', !!it?.light); $('ph').classList.toggle('lippu', it?.cat === 'liput'); $('play').classList.remove('paljas'); S.tauko = false; $('zoomTag').textContent = '';
  show('play'); nextBtn(null);
}
function beginPlay(rec) {
  const it = S.item, z = $('zimg');
  Z.rec = rec; z.src = rec.src; Z.s = 1;
  const long = Math.max(it.w, it.h), src = it.vec ? 1920 : Math.min(long, 1920);
  Z.z0 = it.vec ? 11 : clamp(src / 170, 5, 11);
  layout(); S.tapa = ZTavat.aloita(S.tavat[S.round], { kan: $('zkan'), img: rec.img, item: it, aika: TIME, w: Z.fit.w, h: Z.fit.h });
  if (S.tapa === 'zoomi') applyZoom(Z.z0); else { $('ph').classList.add('kangas'); applyZoom(1); flash(ZTavat.NIMET[S.tapa], 'tapa', 2600); } // koko kuva pysyy piilossa kankaan alla
  $('kick').textContent += ' · ' + ZTavat.NIMET[S.tapa];
  requestAnimationFrame(() => z.classList.add('on'));
  S.phase = 'play'; S.t0 = performance.now(); S.hint = 0; $('ring').classList.remove('off');
  const seen = seenList().filter(f => f !== it.file); seen.push(it.file); sv(SEEN_K, JSON.stringify(seen.slice(-Math.floor(ITEMS.length * .8))));
  cancelAnimationFrame(Z.raf); Z.raf = requestAnimationFrame(frame);
}
function frame(now) {
  if (S.phase === 'play' || S.phase === 'grace') {
    const el = (now - S.t0) / 1000 * SP, p = clamp(el / (TIME * .85), 0, 1);
    if (S.tapa !== 'zoomi') ZTavat.piirra(p, el); else applyZoom(Math.pow(Z.z0, 1 - p)); // tasainen loitonnus: sama nopeus koko ajan, koko kuva näkyy viimeiset 15 %
    if (S.phase === 'play') tick(el);
  } else if (S.phase === 'reveal' && Z.s > 1.001) {
    applyZoom(Math.max(1, Z.s * .9));
  }
  if (['play', 'grace'].includes(S.phase) || S.phase === 'reveal' && Z.s > 1.001) Z.raf = requestAnimationFrame(frame);
}
setInterval(() => { if (S.phase === 'play') tick((performance.now() - S.t0) / 1000 * SP); }, 250); // aika kulkee, vaikka selain ei piirtäisi (toinen välilehti päällä)
function tick(el) {
  const left = TIME - el;
  setRing(left, TIME);
  if (S.hint < 1 && el >= TIME * .5) { S.hint = 1; hint(); }
  if (S.hint < 2 && el >= TIME * .72) { S.hint = 2; hint(); }
  if (left <= 0) aikaLoppui();
}
function aikaLoppui(kesken) { // arvauksia otetaan vielä striimin viiveen verran, myös kun juontaja lopettaa kuvan etuajassa
  const d = JomaPisteet.vara(streamDelay()); setRing(0, TIME); $('ring').classList.add('off');
  if (!d) return reveal();
  S.phase = 'grace'; flash(kesken ? 'Viimeiset arvaukset…' : '⏱️ Aika loppui! Viimeiset arvaukset…', 'warn', d * 1000); later(reveal, d * 1000);
}
function hint() { // 50 %: kirjainten määrä, 72 %: ensimmäinen kirjain
  const osat = S.item.name.split(/\s+|(?<=-)/).map(o => [...o].map((ch, i) => /[\p{L}\p{N}]/u.test(ch) ? (S.hint >= 2 && !i ? ch.toUpperCase() : '_') : ch).join('')); // välimerkit (-, ', &, .) näkyvät sellaisinaan
  const b = $('hintBox'); b.innerHTML = `<small>Vihje ${S.hint}/2 · ${S.hint === 1 ? 'kirjaimia' : 'alkukirjaimet'}</small><code style="--n:${Math.max(...osat.map(o => o.length))}">${osat.map(o => `<span>${esc(o)}</span>`).join(' ')}</code>`; b.classList.remove('hidden'); // sana ei katkea keskeltä
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; flash(S.hint === 1 ? '💡 Vihje: kirjainten määrä' : '💡 Vihje: alkukirjain', 'warn', 2000);
}
function drawGuessers() { // kesken kuvan: kuka on arvannut, ei sitä menikö oikein
  $('vCount').textContent = S.guess.size; $('votes').classList.remove('karki'); $('votes').classList.add('kesken'); $('vlist').classList.remove('tiivis');
  const uusi = S.guess.size > (drawGuessers.n || 0); drawGuessers.n = S.guess.size; // uusin ylimpänä, jotta jokainen näkee nimensä; vain uusi rivi ponnahtaa
  $('vlist').innerHTML = [...S.guess.keys()].slice(-24).reverse().map((u, i) => { const p = S.players.get(u); return `<li class="arv${p.host ? ' host' : ''}${uusi && !i ? ' uusi' : ''}"><span>${esc(p.name)}</span></li>`; }).join('');
  $('tries').innerHTML = S.guess.size ? `Arvauksia <b>${S.tries}</b>` : ''; mahdu();
}
function mahdu() { // nimi, joka ei mahdu kokonaan listaan, jää piiloon eikä näy puolikkaana (vihje ja hudit pienentävät listaa kesken kuvan)
  const L = $('vlist'), kesken = $('votes').classList.contains('kesken'), h = L.clientHeight; if (!L.children.length) return;
  const y0 = L.firstElementChild.offsetTop; for (const li of L.children) li.style.visibility = kesken && li.offsetTop - y0 + li.offsetHeight > h + 1 ? 'hidden' : '';
}
new ResizeObserver(mahdu).observe($('vlist'));
function drawRight() { // paljastus: pisteet ja mistä ne tulivat
  $('vCount').textContent = S.right.length; $('tries').textContent = ''; $('votes').classList.remove('kesken');
  $('vlist').innerHTML = [...S.right].sort((a, b) => b.pts - a.pts || a.t - b.t).map((r, i) => `<li class="${i ? '' : 'first'}${r.host ? ' host' : ''}"><span>${esc(r.name)}</span><em>${fi(r.t, 2)} s</em><b>+${r.pts}</b>` +
    `<small>oikea ${OIKEA} · nopeus ${r.nop}${r.miinus ? ` · väärät −${r.miinus}` : ''}${r.putki ? ` · putki +${r.putki}` : ''}</small></li>`).join('');
  const L = $('vlist'), a = L.firstElementChild, b = L.lastElementChild; L.classList.toggle('tiivis', !!a && b.offsetLeft > a.offsetLeft); // kaikki eivät mahdu: erittely pois, nimet ja pisteet jäävät
}

/* ---------- paljastus: pisteet ja nopein kuvan päällä ---------- */
function reveal() {
  S.guess.forEach((_, u) => tauolta(u)); // tauolla odottavat ehtivät mukaan
  clearTimeout(flash.t); $('flash').className = ''; // ohitetun viiveajan teksti ei jää paljastuksen tai seuraavan kuvan päälle
  S.phase = 'reveal'; S.rv = performance.now(); $('play').classList.add('paljas'); S.barDone = false; ZArvaukset.paljastus(); $('ph').classList.remove('kangas'); ZTavat.lopeta($('zkan')); setRing(0, TIME); $('ring').classList.add('off'); $('hintBox').classList.add('hidden');
  const it = S.item, R = S.right.sort((a, b) => a.t - b.t || a.at - b.at), rows = [], D = [];
  for (const [u, g] of S.guess) S.players.get(u).wrong += g.w;
  for (const r of R) { const p = S.players.get(r.user);
    p.putki = p.putkiR === S.round - 1 ? p.putki + 1 : 1; p.putkiR = S.round; p.putkiMax = Math.max(p.putkiMax, p.putki);
    r.putki = Math.min(PUTKI_MAX, PUTKI * (p.putki - 1)); r.pts += r.putki; p.pts += r.pts; p.ok++; p.tried++; p.best = Math.min(p.best, r.t); rows.push({ name: r.name, p: r.pts, d: 0, a: 1, c: 1, user: r.user }); }
  for (const [u, g] of S.guess) {
    if (g.ok) continue; const p = S.players.get(u); p.tried++;
    rows.push({ name: p.name, p: 0, d: 0, a: 1, c: 0, user: u }); if (!g.huti) continue;
    const o = S.owe.get(u) || { user: u, name: p.name, host: p.host, n: 0 }; if (o.n < HUIKAT) { o.n++; S.owe.set(u, o); D.push(o); } // juodaan tauolla
  }
  const chat = [...S.guess].filter(([u]) => !isHost(u)), oma = S.guess.get(S.channel); // chat vastaan juontaja: vähintään puolet arvanneista katsojista osui
  JomaVastakkain.kierros({ chat: chat.length ? chat.filter(([, g]) => g.ok).length * 2 >= chat.length : null, juontaja: oma ? oma.ok : null });
  record(rows); window.JomaKooste?.kierros(rows, it.name, [...S.players.values()].find(p => p.host)?.name);
  const f = R[0], a = $('answer');
  a.innerHTML = `<div class="k">${esc((CATS[it.cat] || CATV)[0])} · oikea vastaus</div><div class="a">${esc(it.name)}</div>` +
    (f ? `<div class="f"><img src="kuvat/zoomikuva/nopein.webp" alt="" class="fico">Nopein: <b>${esc(f.name)}</b> ${fi(f.t, 2)} s · ${JomaNum.html('+' + f.pts, { vari: 'kulta', koko: '1.6em', efekti: 'pomppu hehku', viive: .3 })} pistettä</div><div class="n">Oikein ${R.length} / ${S.guess.size}</div>`
       : `<div class="f">${S.guess.size ? 'Kukaan ei arvannut oikein!' : 'Kukaan ei arvannut.'}</div>`) +
    (it.oma ? '' : `<div class="cr">Kuva: Wikimedia Commons · ${esc(it.file.replace(/\.[a-z]+$/i, ''))}</div>`);
  a.classList.remove('hidden'); if (f) JomaNum.lenna('+' + f.pts, { el: a }, { vari: 'kulta' }); // nopeimman pisteet lentävät
  $('vTitle').textContent = 'Oikein arvanneet';
  const v = $('verdict'); v.classList.remove('hidden');
  v.innerHTML = D.length ? `<span class="dn"><b class="dr">Huikan ${D.length > 1 ? 'keräävät' : 'kerää'} ${D.length}:</b> ${D.slice(0, 12).map(d => esc(d.name)).join(', ')}${D.length > 12 ? ' …' : ''}</span>` : S.guess.size ? (R.length === S.guess.size ? '<b>Kukaan ei kerää huikkaa!</b> Kaikki arvanneet osuivat.' : '<b>Kukaan ei kerää huikkaa.</b>') : 'Kukaan ei arvannut.';
  drawRight(); // vasta kun juojalista on näkyvissä: se vie tilaa pistelistalta
  cancelAnimationFrame(Z.raf); Z.raf = requestAnimationFrame(frame);
  const last = S.round >= S.plan.length - 1;
  const tauko = onTauko();
  nextBtn(tauko ? 'Juomatauko' : last ? 'Tulostaulu' : 'Seuraava kuva', tauko ? 7000 : 5200);
  if (!tauko && !last) { S.tauko = true; countdown(); } // JOUHEVA: suoraan 5 s laskuri seuraavaan kuvaan
}
function countdown(onBar) { // 5 s laskuri seuraavaan kuvaan (paljastuksen päällä tai juomapöydän jälkeen)
  const el = $('cd'); el.classList.remove('hidden');
  for (let i = 0; i <= CD; i++) later(() => {
    if (i === CD) return;
    el.innerHTML = `Seuraava kuva <b class="pop">${CD - i}</b>`;
  }, i * 1000);
}
function advanceRound() { nextRound(); }

/* ---------- juomapöytä (sama Baari-70-pöytä kuin muissa peleissä, joma-baari.js) ---------- */
let pub = null;
function drawSeats(anim, onShown) {
  pub ??= JomaBaari.create($('seats'), { bare: true });
  const people = S.drinkers.map(d => ({ id: d.user, name: d.name, why: d.n > 1 ? `${d.n} huikkaa` : '1 huikka', done: d.done, f: d.f, host: d.host, n: d.n, token: '✗', tokBg: '#ff5a6e', drink: Picks.find(d.user)?.d || '' }));
  if (anim) pub.set(people, { round: S.round, onShown }); else pub.update(people);
}
function feed(html, rec) { const d = document.createElement('div'); if (rec) d.className = 'rec'; d.innerHTML = html; $('feed').append(d); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
/* Juomatauko joka viidennen kuvan ja viimeisen kuvan jälkeen, jos jollakulla on huikkia. Viimeisellä tauolla juo myös ottelun hävinnyt puoli. */
const viimeinen = () => S.round >= S.plan.length - 1, onTauko = () => (viimeinen() || (S.round + 1) % TAUKO === 0) && (S.owe.size > 0 || viimeinen() && havinneet().length > 0);
const havinneet = () => { const h = JomaVastakkain.havisi(); return h ? [...S.players.values()].filter(p => p.tried && p.host === (h === 'juontaja')) : []; }; // tyhjä, jos hävinnyt puoli ei pelannut: muuten pöytään tultaisiin ilman juojia
function kokoaJuojat() { // palauttaa rivin ottelusta tai tyhjän
  let rivi = ''; const H = viimeinen() ? havinneet() : [], h = H.length ? JomaVastakkain.havisi() : null, t = JomaVastakkain.tilanne();
  for (const p of H) { // hävinneestä chatista juo jokainen vähintään yhden, jolla jo on huikkia ei saa lisää: pelin juomat eivät kasva
    const o = S.owe.get(p.user) || { user: p.user, name: p.name, host: p.host, n: 0 }; if (p.host) o.n++; else o.n = Math.max(1, o.n); S.owe.set(p.user, o); }
  if (h) rivi = h === 'chat' ? `${esc(t.nimi)} voitti chatin ${t.juontaja}–${t.chat}: chat juo` : `Chat voitti juontajan ${t.chat}–${t.juontaja}: ${esc(t.nimi)} juo`;
  S.drinkers = [...S.owe.values()].sort((a, b) => b.n - a.n).map(o => ({ ...o })); S.owe = new Map();
  for (const d of S.drinkers) { const p = S.players.get(d.user); if (p) p.drinks += d.n; }
  record(S.drinkers.map(d => ({ name: d.name, p: 0, d: d.n, a: 0, c: 0 }))); return rivi;
}
function toBar() {
  const rivi = kokoaJuojat();
  S.phase = 'bar'; show('bar'); $('feed').innerHTML = ''; $('clock').classList.add('hidden'); S.drinkStart = 0; $('count').textContent = '';
  $('barKick').textContent = viimeinen() ? 'Viimeinen juomatauko' : `Juomatauko · ${S.round + 1}/${S.plan.length} kuvaa takana`;
  $('barTitle').textContent = 'Hudit juodaan nyt';
  nextBtn(S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva');
  $('barSub').innerHTML = rivi || 'Jokainen ottaa keräämänsä huikat';
  const tok = S.barTok = (S.barTok || 0) + 1;
  drawSeats(true, () => { if (S.phase !== 'bar' || S.barTok !== tok) return; $('barSub').innerHTML = (rivi ? rivi + ' · ' : '') + 'Kirjoita <code>!juotu</code>, kun huikat on otettu'; count(); });
  const steps = JomaBaari.LASKU;
  const count = () => steps.forEach((s, i) => later(() => { const c = $('count'); c.textContent = s; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); if (i === JomaBaari.VALMIS) { S.drinkStart = performance.now(); $('clock').classList.remove('hidden'); clock(); } }, i * 1000));
}
function clock() { if (S.phase !== 'bar' || !S.drinkStart) return; if (S.drinkers.every(d => d.done)) return; const k = $('clock'), t = JomaBaari.jaljella((performance.now() - S.drinkStart) / 1000 * SP); if (k.textContent !== t) k.textContent = t; requestAnimationFrame(clock); }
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
  d.done = true; d.f = Math.round((performance.now() - S.drinkStart) / 100) / 10; JOK('juomakuittaus ✓ aika ' + d.f + ' s');
  const rec = recordKip(d.name, d.f); if (d.f < S.fastest.f) S.fastest = { name: d.name, f: d.f };
  feed(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}<b>${esc(d.name)}</b> joi ${fi(d.f)} sekunnissa`, rec);
  drawSeats(false);
  if (S.drinkers.every(x => x.done)) feed('✅ Kaikki lasit tyhjinä. Hyvin juotu!');
}
function fromBar() { // juomapöydän jälkeen: 5 s laskuri paljastetun kuvan päällä, sitten uusi kuva
  if (S.round >= S.plan.length - 1) return toEnd();
  S.phase = 'reveal'; S.tauko = true; show('play'); layout(); applyZoom(1); nextBtn('Seuraava kuva', CD * 1000); countdown();
  const P = [...S.players.values()].filter(p => p.pts).sort((a, b) => b.pts - a.pts).slice(0, 8); // tauon jälkeen näkyy hetken sarjan kärki
  $('verdict').classList.add('hidden'); $('vTitle').textContent = 'Kärki nyt'; $('vCount').textContent = ''; $('votes').classList.add('karki');
  $('vlist').innerHTML = P.map((p, i) => `<li class="${i ? '' : 'first'}${p.host ? ' host' : ''}"><span>${esc(p.name)}</span><b>${p.pts}</b></li>`).join('');
}

/* ---------- loppu: tulostaulu, erityismaininnat ja kaikkien aikojen listat ---------- */
let spotT = 0;
function toEnd() {
  clearTimers(); const vs = JomaVastakkain.tilanne(); JomaVastakkain.piiloon(); S.phase = 'end'; show('end');
  $('endVs').textContent = vs.chat || vs.juontaja ? `Chat ${vs.chat} – ${vs.juontaja} ${vs.nimi} · ${vs.chat === vs.juontaja ? 'tasapeli' : vs.chat > vs.juontaja ? 'chat voitti' : vs.nimi + ' voitti'}` : ''; nextBtn('Uusi sarja'); $('roundTag').textContent = '';
  const P = [...S.players.values()], N = S.plan.length, top = (f, min = 1) => P.filter(p => f(p) >= min).sort((a, b) => f(b) - f(a))[0];
  const best = top(p => p.pts), drunk = top(p => p.drinks), sharp = top(p => p.ok, 2);
  $('endTitle').textContent = best ? `${best.name} voitti!` : 'Tulostaulu';
  const aw = [['kuvat/zoomikuva/pokaali.webp', 'Voittaja', best?.name, best && `${best.pts} pistettä · ${best.ok}/${N} oikein`], ['kuvat/zoomikuva/nopein.webp', 'Nopein silmä', S.quick.name, S.quick.name && `${fi(S.quick.t, 2)} s · ${S.quick.item}`], ['⚡', 'Nopein juoja', S.fastest.name, S.fastest.name && `${fi(S.fastest.f)} sekuntia`], ['🍺', 'Eniten juonut', drunk?.name, drunk && `${drunk.drinks} ${drunk.drinks > 1 ? 'huikkaa' : 'huikka'}`], ['kuvat/zoomikuva/oikein.webp', 'Eniten oikein', sharp?.name, sharp && `${sharp.ok}/${N} kuvaa`]]
    .filter(a => a[2]).slice(0, 4);
  $('awards').innerHTML = aw.length ? aw.map((a, i) => `<div class="card award" style="animation-delay:${i * .15}s"><div class="ic">${a[0].startsWith('kuvat/') ? `<img src="${a[0]}" alt="">` : a[0]}</div><h3>${a[1]}</h3><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>`).join('') : '<div class="card award" style="grid-column:1/-1"><b>Kukaan ei arvannut tällä kertaa</b></div>';
  const rank = P.filter(p => p.tried).sort((a, b) => b.pts - a.pts || b.ok - a.ok || a.best - b.best).slice(0, 12);
  const c = db()[chKey()] || {}, list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  const all = Object.entries(c.games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  const fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 3), drinks = Object.entries(c.all || {}).filter(([, v]) => v.d).sort((a, b) => b[1].d - a[1].d).slice(0, 3);
  $('boards').innerHTML = `<div class="card board score"><h3>Tulostaulu · ${N} kuvaa</h3>${rank.length ? `<table><tr><th></th><th>Nimi</th><th class="c">Oikein</th><th class="c">Väärät</th><th class="c">Putki</th><th class="c">Nopein</th><th class="p">Pisteet</th></tr>${rank.map((p, i) => `<tr class="${i ? '' : 'w'}"><td class="r">${i + 1}.</td><td>${esc(p.name)}</td><td class="c">${p.ok} / ${N}</td><td class="c">${p.wrong}</td><td class="c">${p.putkiMax}</td><td class="c">${p.best < Infinity ? fi(p.best, 2) + ' s' : '–'}</td><td class="p">${JomaNum.html(p.pts, { vari: i ? 'neon' : 'kulta', koko: '1.3em', efekti: i ? '' : 'hehku' })}</td></tr>`).join('')}</table>` : '<div class="empty">Ei arvauksia.</div>'}</div>` +
    `<div class="card board"><h3>Zoomikuvan kaikkien aikojen tarkkasilmät</h3>${list(all, ([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`, 'Ei vielä tuloksia.')}<h3 style="margin-top:12px">Nopeimmat juojat · kaikki pelit</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${fi(v.f)} s</b></li>`, 'Ei vielä aikoja.')}<h3 style="margin-top:12px">Eniten juoneet · kaikki pelit</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${v.d}</b></li>`, 'Ei vielä juomia.')}</div>`;
  let k = 0; clearInterval(spotT); const B = [...document.querySelectorAll('#boards .board')]; const spot = () => B.forEach((b, i) => b.classList.toggle('spot', i === k % B.length)); spot();
  spotT = setInterval(() => { if (S.phase !== 'end') return clearInterval(spotT); k++; spot(); }, 9000); // taustakierto, jos peli jää auki
  window.JomaKooste?.valmis({ kanava: S.channel, // illan kooste -kortti
    voittaja: best ? { n: best.name, v: `${best.pts} pistettä`, s: `${best.ok}/${N} oikein` } : null, top: rank.filter(p => p.pts).slice(1, 3).map(p => ({ n: p.name, v: p.pts + ' p' })),
    palkinnot: aw.filter(a => a[1] !== 'Voittaja').map(a => ({ ic: a[0], t: a[1], n: a[2], s: a[3] })),
    luvut: [[N, 'kuvaa'], [P.filter(p => p.tried).length, 'pelaajaa'], [P.reduce((s, p) => s + (p.drinks || 0), 0), 'huikkaa'], [S.fastest.name ? fi(S.fastest.f) + ' s' : '', 'nopein kippis']] });
}

/* ---------- juontaja: välilyönti / nappi vain nopeuttaa, kaikki etenee itsestään ---------- */
function advance() {
  clearTimeout(autoT);
  switch (S.phase) {
    case 'lobby': if (S.aihe != null) startGame(); else { const a = $('aiheet'); a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); } break; // ensin aihe
    case 'load': if (S.loadErr) { nextBtn(null); K.yritaUudelleen(S.plan, S.round); } break; // Yritä uudelleen
    case 'play': clearTimers(); aikaLoppui(true); break; // juontaja voi lopettaa kuvan etuajassa
    case 'grace': clearTimers(); reveal(); break;
    case 'reveal': if (!S.barDone && onTauko()) { S.barDone = true; clearTimers(); toBar(); } else { clearTimers(); S.barDone = false; nextRound(); } break;
    case 'bar': S.barDone = true; clearTimers(); fromBar(); break;
    case 'end': toLobby(); break;
  }
}
// juontajan painallus: juuri vaihtunutta vaihetta ei ohiteta vahingossa
function paina() { if (performance.now() - vaiheT >= 400) advance(); }
$('next').onclick = paina;
let armed = ''; const arm = (k, l, ms) => { if (armed === k) return; nextBtn(l, ms); armed = k; };
setInterval(() => { // JOUHEVA: juomapöytä jatkuu itsestään, kun kaikki ovat juoneet (tai juoma-aika on täynnä)
  if (S.phase !== 'bar') { armed = ''; return; }
  const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva';
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
  if (performance.now() - S.drinkStart >= JomaBaari.AIKA * 1000 / SP) arm(k + 't', lbl, JomaBaari.jatko()); // aika täynnä: viimeiset kuittaukset ehtivät vielä striimin viiveellä
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; if (S.phase === 'connect') connect(); else if (S.phase !== 'load' || S.loadErr) paina(); }
});
// kaksintaistelu ei saa peittää kuvaa, paljastusta eikä juomista: se alkaa, kun vastaus on näkynyt 4 s eikä juomataukoa tule, tauon jälkeisen laskurin aikana, aulassa tai lopussa
if (window.JomaDuel) JomaDuel.esta = () => ['load', 'play', 'grace', 'bar'].includes(S.phase) || S.phase === 'reveal' && (!S.tauko || !S.barDone && performance.now() - S.rv < 4000 / SP);
if (TEST) window.ZK = { onTauko, makePlan, chat: (u, t, id) => onChat(u.toLowerCase(), u, t, id || ''), S, Z, advance: () => { if (S.phase === 'lobby' && S.aihe == null) valitseAihe(''); advance(); }, paina, valitseAihe, toEnd, connect, ITEMS, ZMatch, layout };
if (window.JomaNav) {
  JomaNav.busy = () => !['connect', 'lobby', 'end'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (TEST && QS.get('kanava')) { $('channel').value = QS.get('kanava'); }
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect, show, drawSeats, Picks }; // vain ?debug: testit
})();
