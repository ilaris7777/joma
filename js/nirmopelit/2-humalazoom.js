/* Nirmopelit: Humalazoom (Ilari 2026-12-22). Vaikeampi Zoomikuva: kuva loitontuu yksityiskohdasta (eläimen silmä, tassu, höyhen…),
   ja samalla se heiluu, sumenee ja tuplaantuu kuin humalassa (js/nirmopelit/1-humala.js), välillä selvät hetket.
   Kaikki aiheet ovat yhtä kategoriaa: jokainen kuva arvotaan koko kuvapankista (data/humalazoom/kohteet.js), aiheet vain järjestävät harhautukset.
   Vastaus: nimi chattiin (eniten pisteitä, ennen vaihtoehtoja vielä enemmän) tai A–D, kun vaihtoehdot tulevat (40 % ajasta).
   Jokaiselta katsojalta lasketaan vain ensimmäinen vastaus. Väärästä vastauksesta kertyy huikka, vastaamatta jättäminen ei maksa.
   Huikat juodaan yhdessä joka viidennen kuvan jälkeen, enintään 3 tauolla. Chat ja juontaja ottelevat keskenään (JomaVastakkain).
   Noin joka kolmas kuva on erikoiskuva (1-erikoiset.js), ja katsojat humalluttavat kuvaa yhdessä komennolla !huikka (1-huikkamittari.js).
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
const VAIKEAT = ['puut', 'sienet', 'mikroskooppi', 'klassikot'];
const MAXCAT = { mikroskooppi: 2, klassikot: 1 };
const ITEMS = (globalThis.HZ_KOHTEET || []).map(([cat, alts, src, focus, dec, q], i) => {
  const ext = /^https:/.test(src) ? '' : src.slice(3), vec = /\.svg$/i.test(ext);
  return { i, cat, alts, name: alts[0], src, file: ext, dir: ext ? src.slice(0, 2) : '', focus: focus || null, dec: dec || null, q: q || '', vec, light: vec || /\.png$/i.test(ext) || cat === 'liput' };
});
const VARA = (globalThis.JOMA_VARA || []).map(([alts, src]) => { const it = { i: ITEMS.length, cat: 'juomat', alts, name: alts[0][0].toUpperCase() + alts[0].slice(1), src, file: '', dir: '', focus: null, dec: null, q: '', vec: false, light: true, oma: true }; ITEMS.push(it); return it; }); // varakuvat: eivät kuulu arvontaan
ZMatch.setAll(ITEMS);
const NAMES = new Set(ITEMS.filter(it => !it.oma).flatMap(it => it.alts.map(ZMatch.norm)));
const PUHE = HumalaPuhe; // arkisanat (1-puhe.js)
const TAUKO = TEST && +QS.get('tauko') || 5, KATTO = 3; // juomatauko joka viidennen kuvan jälkeen, enintään 3 huikkaa henkeä kohden
const REVEAL = .4, CD = 5; // vaihtoehdot tulevat näkyviin (osuus ajasta), laskuri seuraavaan kuvaan
const ERA = TEST && HumalaErikois.T[QS.get('erikois')] ? QS.get('erikois') : '', ERA0 = TEST && QS.get('erikois') === '0'; // testit: ?erikois=peili joka kuvaan, 0 = ei erikoiskuvia
let TIME = 25, COUNT = 10, LEVEL = 2;

let vaihe = 'connect', vaiheT = 0; // vaiheT = milloin vaihe vaihtui (liian nopea toinen painallus ei saa ohittaa seuraavaa vaihetta)
const S = { channel: '', get phase() { return vaihe; }, set phase(v) { vaihe = v; vaiheT = performance.now(); }, round: -1, plan: [], players: new Map(), seen: new Map(), timers: [], game: {},
  ans: new Map(), nahty: new Map(), opts: [], correct: 0, shown: 0, drinkers: [], drinkStart: 0, fastest: { name: '', f: Infinity }, quick: { name: '', t: Infinity, item: '' }, kip: new Set(), kipT: 0,
  owe: new Map(), era: null, eraPaikat: new Set(), eraKaytetyt: [], parit: new Map(), ottelu: '' };
const later = (f, ms) => { const id = setTimeout(f, ms / SP); S.timers.push(id); return id; };
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

/* ---------- tilastot (juomapelit_v1, sama rakenne kuin muissa peleissä) ---------- */
const KEY = 'juomapelit_v1';
const db = () => JomaKausi.lue();
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = JomaKausi.kanava(d, chKey()); c.games[GAME_ID] ??= { all: Object.create(null) }; return c; }
function record(rows) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= Object.create(null), gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a || r.p) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  window.JomaKausi?.lisaa(c, GAME_ID, rows);
  dbSave(d);
}
function recordKip(name, f) {
  const d = db(), c = chanDb(d), n = c.nights[night()] ??= Object.create(null);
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
  if (auto) { requestAnimationFrame(() => { bar.style.transition = `width ${auto / SP}ms linear`; bar.style.width = '100%'; }); autoT = setTimeout(autoEteen, auto / SP); }
}
function autoEteen() { // !valitus-kaksintaistelun ajan peli odottaa; sen jälkeen uusi 5 s laskuri, ettei kuva ala yllättäen
  if (window.JomaDuel?.auki?.()) { S.odotti = true; autoT = setTimeout(autoEteen, 1000); return; }
  if (S.odotti) { S.odotti = false; if (S.phase === 'reveal' && S.tauko) { countdown(); return nextBtn('Seuraava kuva', CD * 1000); } }
  advance();
}
function toast(html, ms = 3000) { $('toast').classList.toggle('peli', !$('play').classList.contains('hidden')); const d = document.createElement('div'); d.innerHTML = html; $('toast').append(d); setTimeout(() => d.remove(), ms); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
function flash(text, cls, ms = 2200) { const f = $('flash'); f.textContent = text; f.className = 'on ' + (cls || ''); clearTimeout(flash.t); flash.t = setTimeout(() => f.classList.remove('on'), ms / SP); }
function flashPois() { clearTimeout(flash.t); $('flash').className = ''; }
function setRing(left, total) {
  const el = $('ring'), c = el.querySelector('.fg'), L = 2 * Math.PI * 44, o = Math.round(400 * clamp(left, 0, total) / total) / 400;
  if (c._o !== o) { c._o = o; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - o); } // piirretään vain, kun rengas tai luku oikeasti muuttuu (ei joka ruudulla)
  const t = el.querySelector('span'), n = String(Math.max(0, Math.ceil(left))); if (t.textContent !== n) t.textContent = n; el.classList.toggle('low', left <= 5 && left > 0);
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
$('setCount').onchange = () => { applySet(); sv('humalazoom_kuvia', $('setCount').value); if (S.phase === 'lobby') arvoSarja(); };
$('setDelay').onchange = () => sv('joma_viive', $('setDelay').value);
$('levels').onclick = e => { const b = e.target.closest('.lvl'); if (!b) return; LEVEL = +b.dataset.l; sv('humalazoom_taso', LEVEL); applySet(); demo(); };
const streamDelay = () => +$('setDelay').value || 0;

/* ---------- chat ---------- */
$('streamers').innerHTML = STREAMERS.map(s => `<button class="stream" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('streamers').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('channel').value = b.dataset.s; connect(); };
$('go').onclick = () => connect();
$('channel').onkeydown = e => { if (e.key === 'Enter') { e.stopPropagation(); if (!e.repeat) connect(); } };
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
  if (/^!huikka\b/i.test(raw)) return huikka(user, name);
  if (JomaChat.juotu(raw)) return drank(user);
  if (raw.startsWith('!') && !((S.phase === 'play' || S.phase === 'grace') && /^![a-d1-4](?![a-zåäö0-9])/i.test(raw))) return JNO('komento, ei vastaus');
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')');
  answer(user, name, raw);
}
function huikka(user, name) {
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('!huikka: kuva ei ole käynnissä');
  if (isHost(user)) return JNO('!huikka on vain katsojille');
  if (HumalaMittari.huikka(user, name)) JOK('!huikka'); else JNO('!huikka jo käytetty tässä kuvassa');
}
function kippis(user, name) {
  if (S.kip.has(user)) return JNO('!kippis jo käytetty tässä kuvassa');
  const now = performance.now(); if (now - S.kipT < 700) return JNO('!kippis: edellinen heilahdus kesken');
  S.kip.add(user); S.kipT = now; fx.kick(); JOK('!kippis'); toast(`<img src="kuvat/nirmopelit/kippis.webp" alt="" style="height:30px;vertical-align:-9px;margin-right:6px"><b>${esc(name)}</b> heilautti kuvaa`, 1800);
}
/* Pisteet (yhteinen sääntö: js/yhteiset/pisteet.js): oikea 12 000 + nopeus 0–8 000. Nimi täydet, ennen vaihtoehtoja +25 %, kirjain puolet, viimeinen kuva tuplat.
   Nimi näkyy chatissa: ensimmäisen oikean nimen jälkeen nopeuslisä pienenee enintään puoleen. */
const points = (te, k = 1) => 12000 + Math.round(8000 * JomaPisteet.nopeus(te, TIME) * k);
const ilmanTaytetta = HumalaTayte; // 1-puhe.js
// kirjain: a, A), a?, !a, aaa, "a varmaan", "vastaus a", 1–8 yksinään. "D:" ja "C-kasetti" eivät ole kirjaimia. "a vai b" ei ole vastaus.
function kirjain(raw) {
  const t = ilmanTaytetta(raw.replace(/^!/, '')), n = t.match(/^\(?([1-8])[\s.):!?]*$/); if (n) return (+n[1] - 1) % 4; // 5–8 kuten muissa peleissä
  const m = t.match(/^\(?([a-d])\1*(?![a-zåäö0-9'’´`:-])(.*)$/i); if (!m || (m[2].match(/(?<![a-zåäö0-9])[a-d](?![a-zåäö0-9])/gi) || []).some(x => x.toLowerCase() !== m[1].toLowerCase()) || ZMatch.words(m[2]).length > 3) return -1;
  return 'abcd'.indexOf(m[1].toLowerCase());
}
const lahella = (n, nimi) => { const b = ZMatch.norm(nimi), max = ZMatch.allow(b.length); return n === b || ZMatch.dist(n, b, max) <= max; };
// oikea nimi: ZMatch, mutta arkisanasta tai pitkästä jutustelusta ei tehdä kirjoitusvirhettä
function oikeaNimi(raw) {
  const r = [raw, ilmanTaytetta(raw)].map(x => ZMatch.check(x, S.item, S.item.i)).find(x => x.ok); if (!r) return false; // "olisko karhu": täytesana ei ole lisko, eikä Kappa-emote kärppä
  const pitka = ZMatch.words(ilmanTaytetta(raw)).length > 2, n = ZMatch.norm(ilmanTaytetta(raw));
  if (r.d > 0 && (PUHE.has(n) || r.win && (pitka || ZMatch.words(raw).some(x => PUHE.has(ZMatch.norm(x)) && lahella(ZMatch.norm(x), r.alt))))) return false;
  if (r.win && pitka && PUHE.has(ZMatch.norm(r.alt))) return false;
  if (r.d > 0 && S.item.cat === 'liput') { // "irakin lippu" ei ole Iran: yhtä lähellä toista maata
    const x = ZMatch.norm(ilmanTaytetta(raw).replace(/\s*lippu\S*\s*$/i, '')), oma = Math.min(...S.item.alts.map(a => ZMatch.dist(x, ZMatch.norm(a), 5)));
    if (ITEMS.some(it => it.cat === 'liput' && it !== S.item && it.alts.some(a => { const b = ZMatch.norm(a); return x.startsWith(b) || ZMatch.dist(x, b, oma) <= oma; }))) return false;
  }
  return true;
}
// kaksoiskuva: 1 = molemmat kohteet nimetty (kelpaa), -1 = vain se, jota ei kysytty (ei lasketa vastaukseksi), 0 = muu
function toinenKuva(raw) {
  const it = S.pari; if (!it || oikeaNimi(raw)) return 0;
  const w = ZMatch.words(ilmanTaytetta(raw).replace(/[+&/]/g, ' ')).filter(x => x !== 'ja'), on = o => t => o.alts.some(a => lahella(ZMatch.norm(t), a)), A = on(S.item), B = on(it);
  for (let k = 1; k < w.length; k++) { const a = w.slice(0, k).join(' '), b = w.slice(k).join(' '); if (A(a) && B(b) || A(b) && B(a)) return 1; }
  return B(w.join(' ')) ? -1 : 0;
}
// väärä nimi: toinen vaihtoehto (palauttaa sen numeron), saman aiheen kohde tai muu kuvapankin nimi (−1); null = ei vastaus
function vaaraNimi(raw) {
  const t = ilmanTaytetta(raw).replace(/\s*lippu\S*\s*$/i, ''), n = ZMatch.norm(t); if (n.length < 2 || ZMatch.words(t).length > 4) return null;
  const arki = PUHE.has(n), sama = arki ? x => ZMatch.norm(x) === n : x => lahella(n, x), o = S.opts.findIndex((x, i) => i !== S.correct && sama(x)); if (o >= 0) return o;
  if (ITEMS.some(it => it.cat === S.item.cat && it !== S.item && it.alts.some(sama))) return -1;
  return !arki && NAMES.has(n) ? -1 : null;
}
/* Kesken kuvan mikään ruudulla ei saa kertoa, menikö oikein. Lista näyttää siksi jokaisen, jonka viesti näyttää nimeltä, vaikka peli ei tuntisi nimeä eikä lukitsisi sitä:
   muuten puuttuva nimi olisi varmasti väärä. Katsojan ensimmäinen viesti määrää rivin. */
function nayta(user, name, kind) { if (!S.nahty.has(user)) S.nahty.set(user, { name, kind, host: isHost(user) }); drawAns(); }
const nimenNakoinen = raw => { const t = ilmanTaytetta(raw), n = ZMatch.norm(t); return NAMES.has(n) || kirjain(raw) < 0 && !PUHE.has(n) && ZMatch.arvausko(t); };
function answer(user, name, raw) {
  const t = (performance.now() - S.t0) / 1000 * SP, host = isHost(user);
  if (S.ans.has(user)) return JNO('vastasi jo tähän kuvaan (vain ensimmäinen lasketaan)');
  if (host && S.phase === 'grace') return JNO('juontajan aika loppui (viivevara on vain katsojille)');
  let kind = 'nimi', ok, letter = -1, opt = -1; const l = kirjain(raw), toinen = toinenKuva(raw);
  if (toinen < 0) { nayta(user, name, 'nimi'); return JNO('kaksoiskuvan toinen kohde, ei kysytty: saa vastata uudelleen'); }
  if (toinen || oikeaNimi(raw)) { ok = true; opt = S.correct; }
  else if (l >= 0) {
    if (l >= S.shown) return JNO('vaihtoehto ' + 'ABCD'[l] + ' ei ole vielä näkyvissä');
    kind = 'kirjain'; letter = opt = l; ok = l === S.correct;
  } else { const v = vaaraNimi(raw); if (v === null) { if (nimenNakoinen(raw)) nayta(user, name, 'nimi'); return JNO('ei vastaus: "' + raw.slice(0, 40) + '"'); } ok = false; opt = v; }
  if (!S.players.has(user)) S.players.set(user, { user, name, pts: 0, ok: 0, tried: 0, drinks: 0, best: Infinity, host });
  const p = S.players.get(user); p.name = name;
  // juontaja näkee kuvan heti, katsojat vasta viiveen jälkeen: viive vähennetään vain katsojilta, ja lisäpisteet lasketaan katsojan omasta kellosta
  const d = streamDelay(), eka = kind === 'nimi' && ok ? [...S.ans.values()].find(a => a.ok && a.kind === 'nimi') : null; let te = JomaPisteet.aika(t, host, d);
  if (kind === 'kirjain') te = Math.max(te, TIME * REVEAL); // kirjainta ei voi tietää ennen kuin vaihtoehdot näkyvät omalla ruudulla
  te = JomaPisteet.rajaa(te, t, host, eka); // juontajan nimen kopiointi ei ole nopeampi kuin juontaja
  const early = kind === 'nimi' && te < TIME * REVEAL, last = S.round === S.plan.length - 1;
  const pts = ok ? Math.round(points(te, JomaPisteet.kopio(t, host, d, eka)) * (kind === 'nimi' ? (early ? 1.25 : 1) : .5) * (last ? 2 : 1)) : 0;
  S.ans.set(user, { user, name, t: te, at: t, ok, kind, pts, letter, opt, early, host });
  JOK((host ? 'JUONTAJA ' : '') + (kind === 'kirjain' ? 'kirjain ' + 'ABCD'[letter] : 'nimi') + ' kirjattu');
  nayta(user, name, kind);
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
function toPick() { window.JomaKooste?.piilota(); S.phase = 'pick'; show('pick'); arvoSarja(); $('roundTag').textContent = ''; nextBtn('Valitse'); }
$('games').onclick = e => { if (e.target.closest('.game')) toLobby(); };
/* ---------- aula ---------- */
function toLobby() {
  window.JomaKooste?.piilota(); window.JomaVastakkain?.piiloon(); S.phase = 'lobby'; show('lobby'); arvoSarja(); $('roundTag').textContent = ''; drawHere(); nextBtn('Aloita peli');
  const all = Object.entries((db()[chKey()] || {}).games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 5);
  $('lobbyTop').innerHTML = all.length ? '<h2>Kaikkien aikojen selvänäkijät</h2><ol>' + all.map(([n, v]) => `<li>${esc(n)} <b>${v.p}</b></li>`).join('') + '</ol>' : '';
}
function drawHere() {
  if (!S.seen.size) return;
  const uusi = S.seen.size !== drawHere.n; drawHere.n = S.seen.size; // uusin ensin, vain uusi nimi ponnahtaa
  $('here').innerHTML = [...S.seen].slice(-40).reverse().map(([u, n], i) => { const p = Picks.find(u); return `<span class="pchip${uusi && !i ? ' uusi' : ''}">${esc(n)}${p ? ` <small>${esc(p.d)}</small>` : ''}</span>`; }).join('');
}
function demo() { const b = document.querySelector(`#levels .lvl[data-l="${LEVEL}"]`); if (!b) return; b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
/* sarja: aiheet painotetusti, sama aihe ei kahdesti peräkkäin, kuvat eivät toistu ennen kuin muut on nähty (humalazoom_nahdyt) */
const SEEN_K = 'humalazoom_nahdyt';
const seenList = () => { try { const v = JSON.parse(localStorage.getItem(SEEN_K)); return Array.isArray(v) ? v : []; } catch { return []; } };
function makePlan(COUNT) {
  if (QS.get('kohde')) return QS.get('kohde').split(',').map(n => ITEMS.find(it => ZMatch.norm(it.name) === ZMatch.norm(n))).filter(Boolean);
  const seenArr = seenList(), seen = new Map(seenArr.map((f, i) => [f, i])), key = it => it.src;
  const pool = c => { const all = ITEMS.filter(it => it.cat === c); return [...shuffle(all.filter(it => !seen.has(key(it)))), ...all.filter(it => seen.has(key(it))).sort((x, y) => seen.get(key(x)) - seen.get(key(y)))]; };
  const pools = Object.fromEntries(Object.keys(CATS).map(c => [c, pool(c)])), used = {}, out = [];
  for (let guard = 0; out.length < COUNT && guard < 2000; guard++) {
    const prev = out[out.length - 1]?.cat, kaikki = Object.keys(CATS).filter(c => pools[c].length && c !== prev && (used[c] || 0) < (MAXCAT[c] ?? 99));
    if (!kaikki.length) break;
    // aihe, jonka kaikki kuvat on jo nähty, odottaa; kolme ensimmäistä kuvaa eivät tule vaikeimmista aiheista
    const uudet = kaikki.filter(c => !seen.has(key(pools[c][0]))), helpot = uudet.filter(c => out.length >= 3 || !VAIKEAT.includes(c)), cand = helpot.length ? helpot : uudet.length ? uudet : kaikki;
    let r = rnd() * cand.reduce((s, c) => s + CATS[c][1], 0), c = cand[0]; for (const x of cand) { r -= CATS[x][1]; if (r <= 0) { c = x; break; } }
    out.push(pools[c].shift()); used[c] = (used[c] || 0) + 1;
  }
  return out;
}
function startGame() {
  clearTimers(); applySet(); S.round = -1; arvoSarja(); S.players = new Map(); S.game = Object.create(null); S.fastest = { name: '', f: Infinity }; S.quick = { name: '', t: Infinity, item: '' }; window.JomaKooste?.nollaa();
  S.owe = new Map(); S.drinkers = []; S.eraKaytetyt = []; S.ottelu = ''; HumalaMittari.nollaa(); window.JomaVastakkain?.alku(S.seen.get(S.channel) || S.channel);
  S.arvottu = 0; JomaLataa.poyta(); nextRound();
}
/* sarja arvotaan ja sen kuvien lataus alkaa jo ennen aloitusta; 3 ylimääräistä kuvaa odottaa varalla */
function arvoSarja() {
  if (S.arvottu === COUNT) return; S.arvottu = COUNT;
  const a = makePlan(COUNT + 3); S.plan = a.slice(0, COUNT); S.varalla = a.slice(COUNT); K.esilataa(S.plan, 0, S.varalla);
  // erikoiskuvien paikat; kaksoiskuvan pari ladataan valmiiksi (yksi kymmentä kuvaa kohden)
  S.parit.forEach(p => JomaLataa.vapauta(p.rec)); S.parit = new Map(); if (ERA0) return S.eraPaikat = new Set();
  S.eraPaikat = ERA ? new Set(S.plan.keys()) : HumalaErikois.paikat(S.plan.length);
  for (const i of shuffle([...S.eraPaikat]).sort((x, y) => (x < 3) - (y < 3))) { // kolme ensimmäistä kuvaa ovat helpompia
    if (S.parit.size >= (ERA ? 99 : Math.ceil(COUNT / 10))) break;
    const it = S.plan[i], p = HumalaErikois.pari(it, ITEMS, [...a]); if (p) S.parit.set(it.src, { it: p, rec: JomaLataa.kuva(urls(p), { prio: 3 }) });
  }
}
function valitseEra(it) { // tyyppi vasta nyt, koska lataaja voi vaihtaa kuvan; kaksoiskuva vain, jos pari ehti latautua
  S.pari = null; S.era = null; if (!it || !S.eraPaikat.has(S.round)) return;
  const p = S.parit.get(it.src), kaksois = p?.rec.ok && (!ERA || ERA === 'kaksois');
  S.era = kaksois ? 'kaksois' : ERA && ERA !== 'kaksois' ? ERA : HumalaErikois.valitse(it, S.eraKaytetyt); if (kaksois) S.pari = p.it; if (S.era) S.eraKaytetyt.push(S.era);
}
/* harhautukset: kohteen omat (esim. mikroskooppikuvien isot näköislaiset) tai saman aiheen lähikohteet listassa (lista on järjestetty samankaltaisten ryhmiin) */
function makeOpts(it) {
  const omat = new Set(it.alts.map(ZMatch.norm)); // sama asia toisella nimellä (Monacon ja Indonesian lippu, Mars ja Olympus Mons) ei kelpaa harhautukseksi
  let dec = it.dec ? it.dec.filter(d => !omat.has(ZMatch.norm(d))) : null;
  if (!dec) {
    const same = ITEMS.filter(x => x.cat === it.cat && x !== it && !x.alts.some(a => omat.has(ZMatch.norm(a))));
    const close = same.filter(x => Math.abs(x.i - it.i) <= 6);
    dec = [...shuffle(close.length >= 3 ? close : same)].slice(0, 3).map(x => x.name);
    if (dec.length < 3) dec.push(...shuffle(ITEMS.filter(x => x.cat !== it.cat)).slice(0, 3 - dec.length).map(x => x.name));
  }
  const all = shuffle([it.name, ...shuffle(dec).slice(0, 3)]);
  return { opts: all, correct: all.indexOf(it.name) };
}

/* ---------- kuvat: esilataus ja varakuvat (js/yhteiset/lataaja.js) ---------- */
const urls = it => it.oma ? [encodeURI(it.src)] : it.file ? JomaLataa.wiki(it.file, 1920) : [it.src];
const K = JomaLataa.kuvasarja({
  avain: it => it.src, osoitteet: urls, varakohteet: VARA,
  valmistele: (rec, it) => { rec.focus = it.focus || autoFocus(rec.img, it) || [.5 + (rnd() - .5) * .3, .5 + (rnd() - .5) * .3]; }
});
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
  S.phase = 'load'; S.item = null; S.loadErr = false; const r = S.round, elossa = () => S.phase === 'load' && S.round === r;
  $('loading').textContent = 'Ladataan kuvaa…'; K.esilataa(S.plan, r, S.varalla);
  let heti = true; K.odota(S.plan, r, S.varalla, { elossa, valmis: () => { heti = false; if (elossa()) kuvaValmis(); },
    ongelma: () => { S.loadErr = true; $('loading').textContent = 'Verkkoyhteys ei vastaa. Peli jatkuu heti, kun yhteys palaa.'; nextBtn('Yritä uudelleen'); } });
  if (heti) { naytaKierros(null); $('loading').classList.remove('hidden'); }
}
function kuvaValmis() { const it = S.plan[S.round]; naytaKierros(it); $('loading').classList.add('hidden'); beginPlay(K.hae(it)); }
const kysymys = () => S.pari ? HumalaErikois.kysymys(S.item) : S.shown && S.item?.q || 'Mikä kuvassa on?';
function naytaKierros(it) {
  S.item = it; S.ans = new Map(); S.nahty = new Map(); S.kip = new Set(); S.shown = 0; S.tauko = false;
  valitseEra(it); if (it) Object.assign(S, makeOpts(it));
  const last = S.round === S.plan.length - 1;
  $('roundTag').textContent = `Kuva ${S.round + 1}/${S.plan.length}`;
  $('kick').textContent = `Kuva ${S.round + 1} / ${S.plan.length} · ${S.era ? HumalaErikois.T[S.era].nimi : LVL[LEVEL]}${last ? ' · tuplapisteet' : ''}`;
  $('question').textContent = kysymys();
  $('answer').classList.add('hidden'); $('cd').classList.add('hidden'); $('verdict').classList.add('hidden'); flashPois(); $('hz').style.height = ''; $('vlist').classList.remove('palj');
  JomaVaihto.lukitut($('opts')); $('rule').textContent = S.era ? HumalaErikois.T[S.era].ohje : it ? 'Kirjoita nimi chattiin.' : ''; $('vTitle').textContent = 'Vastanneet'; drawAns();
  $('ring').classList.add('off'); setRing(TIME, TIME); $('ph').classList.toggle('light', !!it?.light); $('hz').classList.remove('on');
  show('play'); nextBtn(null);
}
function beginPlay(rec) {
  const it = S.item, im = rec.img, long = Math.max(im.naturalWidth, im.naturalHeight), easy = S.round < 3;
  let z0 = it.vec ? 9 : clamp(Math.min(long, 1600) / 180, 4, 9); if (easy) z0 *= .75;
  const pr = S.pari && S.parit.get(it.src).rec;
  fx.set(im, { focus: rec.focus, light: it.light, z0, pari: pr?.img, pariFocus: pr && (S.pari.focus || autoFocus(pr.img, S.pari)) }); S.easy = easy || !!S.era;
  if (S.era) flash(HumalaErikois.T[S.era].nimi, 'era', 2600); HumalaMittari.uusiKuva(S.vastasi ?? [...S.seen.keys()].filter(u => !isHost(u)).length); HumalaMittari.nayta(true);
  requestAnimationFrame(() => $('hz').classList.add('on'));
  S.phase = 'play'; S.t0 = performance.now(); S.lastP = 0; S.lastF = 1; $('ring').classList.remove('off');
  const seen = seenList().filter(f => f !== it.src); seen.push(it.src); sv(SEEN_K, JSON.stringify(seen.slice(-Math.floor(ITEMS.length * .8))));
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
setInterval(() => { if (S.phase === 'play') tick((performance.now() - S.t0) / 1000 * SP); }, 100); // aika kulkee, vaikka selain ei piirtäisi (toinen välilehti päällä)
let piir = 0;
function frame(now) {
  if (now - piir < 12) { raf = requestAnimationFrame(frame); return; } piir = now; // 144 Hz:n näytöllä joka toinen ruutu riittää
  const el = (now - S.t0) / 1000 * SP;
  if (S.phase === 'play' || S.phase === 'grace') {
    const fade = clamp((1 - el / TIME) / .2, 0, 1); // viimeinen viidennes: efektit hellittävät
    const r = fx.frame(el, clamp(el / (TIME * .85), 0, 1), { level: LEVEL, easy: S.easy, fade, era: S.era });
    $('selva').classList.toggle('on', !!r && r.clear < .35 && fade > .5 && LEVEL > 0 && !S.era); // selvä hetki
    S.lastP = clamp(el / (TIME * .85), 0, 1); S.lastF = fade;
  } else if (S.phase === 'reveal') { $('selva').classList.remove('on'); // paljastus: kuva selkenee ja loitontuu kokonaan
    const r = (now - S.rv) / 1000; fx.frame(el, clamp(S.lastP + r * 1.4, 0, 1), { level: LEVEL, easy: S.easy, fade: clamp(S.lastF - r * 2.5, 0, 1), era: S.era });
    if (r > 1.2) return fx.still();
  }
  if (['play', 'grace', 'reveal'].includes(S.phase)) raf = requestAnimationFrame(frame);
}
addEventListener('resize', () => { if (S.phase === 'reveal' || S.phase === 'bar') fx.still(); });
function tick(el) {
  const left = TIME - el; setRing(left, TIME);
  if (!S.shown && el >= TIME * REVEAL) showOpts();
  const h = HumalaMittari.tarkista(el, TIME); if (h) { fx.huikka(el, h); toast(`<b>${esc(HumalaMittari.tila().viime)}</b> kaatoi viimeisen huikan`, 2400); }
  if (left <= 0) aikaLoppui();
}
function aikaLoppui(kesken) { // katsojia odotetaan striimin viiveen verran, myös kun juontaja lopettaa kuvan etuajassa
  const d = JomaPisteet.vara(streamDelay()); setRing(0, TIME); $('ring').classList.add('off');
  if (!d) return reveal();
  S.phase = 'grace'; flash(kesken ? 'Viimeiset vastaukset…' : 'Aika loppui! Viimeiset vastaukset…', 'warn', d * 1000); later(reveal, d * 1000);
}
function showOpts(kesto) { // kaikki vaihtoehdot yhtä aikaa, tekstit paljastuvat hitaasti (JomaVaihto)
  if (S.shown) return; S.shown = 4;
  $('question').textContent = kysymys(); $('rule').textContent = 'Vastaa chattiin nimi tai a, b, c tai d.';
  JomaVaihto.nayta($('opts'), S.opts, { kesto, nopeus: SP }); drawAns();
}
function drawAns() {
  const A = [...S.ans.values()]; $('vCount').textContent = A.length;
  if (S.phase === 'reveal' || S.phase === 'bar') {
    const R = A.filter(a => a.ok).sort((a, b) => b.pts - a.pts); $('vCount').textContent = R.length; $('vlist').classList.add('palj');
    $('vlist').innerHTML = R.map((r, i) => `<li class="${i ? '' : 'first'}${r.host ? ' host' : ''}"><span>${esc(r.name)}</span><em>${r.kind === 'nimi' ? (r.early ? 'nimi heti' : 'nimi') : 'ABCD'[r.letter]} · ${fi(r.t, 2)} s</em><b>+${r.pts}</b></li>`).join('');
    $('tries').innerHTML = A.length ? `Oikein <b>${R.length}</b> / ${A.length}` : '';
    return;
  }
  const N = [...S.nahty.values()], uusi = N.length > (drawAns.n || 0); drawAns.n = N.length; $('vCount').textContent = N.length; // uusin ylimpänä, vain uusi rivi ponnahtaa
  $('vlist').innerHTML = N.slice(-14).reverse().map((a, i) => `<li class="pend${a.host ? ' host' : ''}${uusi && !i ? ' uusi' : ''}"><span>${esc(a.name)}</span><em>${a.kind === 'nimi' ? 'nimi' : 'vaihtoehto'}</em></li>`).join('');
  $('tries').innerHTML = '';
}
window.JomaHiiri?.on('#opts .opt[data-i]', el => 'abcd'[+el.dataset.i]);

/* ---------- paljastus ---------- */
// huikka talteen: enintään KATTO yhdellä tauolla
function kerryta(user, name, host) { const o = S.owe.get(user) || { user, n: 0 }, mahtuu = o.n < KATTO; o.name = name; o.host = host; if (mahtuu) o.n++; S.owe.set(user, o); return mahtuu; }
const viimeinen = () => S.round >= S.plan.length - 1, isBreak = () => S.owe.size > 0 && (viimeinen() || (S.round + 1) % TAUKO === 0);
/* chat vastaan juontaja: chatin yhteinen vastaus on yleisin valinta (vaihtoehtojen ulkopuoliset nimet ovat jokainen oma valintansa) */
function otteluKierros(A) {
  const V = window.JomaVastakkain; if (!V) return; const K = A.filter(a => !a.host), h = A.find(a => a.host);
  V.kierros({ chat: K.length ? V.enemmisto(K.map((a, i) => a.opt < 0 ? 'x' + i : a.opt)) === S.correct : null, juontaja: h ? h.ok : null });
  if (!viimeinen()) return; const P = [...S.players.values()], host = P.find(p => p.host), t = V.tilanne(), h2 = V.havisi(); if (!host || !P.some(p => !p.host)) return; // toinen puoli ei pelannut
  S.ottelu = h2 === 'juontaja' ? `chat voitti juontajan ${t.chat}–${t.juontaja}` : h2 ? `juontaja voitti chatin ${t.juontaja}–${t.chat}` : `chat ja juontaja tasan ${t.chat}–${t.chat}`;
  if (h2) P.filter(p => p.host === (h2 === 'juontaja')).forEach(p => kerryta(p.user, p.name, p.host));
}
function reveal() {
  S.phase = 'reveal'; S.barDone = false; S.rv = performance.now(); setRing(0, TIME); $('ring').classList.add('off');
  showOpts(0); flashPois(); $('rule').textContent = ''; JomaVaihto.nayta($('opts'), S.opts, { kesto: 0 }); // kesken jäänyt paljastus valmiiksi, muuten oikea vastaus jää piiloon
  const it = S.item, A = [...S.ans.values()], R = A.filter(a => a.ok).sort((a, b) => a.t - b.t), rows = [], D = []; HumalaMittari.nayta(false); S.vastasi = A.filter(a => !a.host).length;
  for (const a of A) {
    const p = S.players.get(a.user); p.tried++;
    if (a.ok) { p.pts += a.pts; p.ok++; p.best = Math.min(p.best, a.t); rows.push({ name: a.name, p: a.pts, d: 0, a: 1, c: 1, user: a.user }); if (a.t < S.quick.t) S.quick = { name: a.name, t: a.t, item: it.name }; }
    else { if (kerryta(a.user, a.name, a.host)) D.push(a); /* katto täynnä: ei uutta huikkaa, ei listalle */ rows.push({ name: a.name, p: 0, d: 0, a: 1, c: 0, user: a.user }); }
  }
  record(rows); S.drinkers = []; window.JomaKooste?.kierros(rows, it.name, [...S.players.values()].find(p => p.host)?.name);
  document.querySelectorAll('#opts .opt').forEach((o, i) => {
    o.classList.add(i === S.correct ? 'right' : 'wrong'); if (!A.length) return;
    const p = Math.round(A.filter(a => a.opt === i).length / A.length * 100) + '%'; o.querySelector('.fill').style.width = p; o.querySelector('.pct').textContent = p.replace('%', ' %');
  });
  otteluKierros(A);
  const f = R[0], a = $('answer'), credit = it.file ? 'Kuva: Wikimedia Commons · ' + esc([it, S.pari].filter(Boolean).map(x => x.file.replace(/\.[a-z]+$/i, '')).join(' · ')) : it.oma ? '' : 'Kuva: S-kaupat';
  a.innerHTML = `<div class="k">${esc(CATS[it.cat]?.[0] || 'Juomat')} · oikea vastaus</div><div class="a">${esc(it.name)}</div>` +
    (f ? `<div class="f">Nopein: <b>${esc(f.name)}</b> ${fi(f.t, 2)} s · ${JomaNum.html('+' + f.pts, { vari: 'kulta', koko: '1.6em', efekti: 'pomppu hehku', viive: .3 })} pistettä</div>`
       : `<div class="f">${A.length ? 'Kukaan ei vastannut oikein!' : 'Kukaan ei vastannut.'}</div>`) + (S.pari ? `<div class="n">Toinen kuva: ${esc(S.pari.name)}</div>` : '') + `<div class="cr">${credit}</div>`;
  a.classList.remove('hidden'); $('hz').style.height = `calc(100% - ${a.offsetHeight}px)`; /* koko kuva näkyy vastauksen yläpuolella */ if (f) JomaNum.lenna('+' + f.pts, { el: a }, { vari: 'kulta' });
  $('vTitle').textContent = 'Pisteet tästä kuvasta'; drawAns();
  const v = $('verdict'); v.classList.remove('hidden');
  v.innerHTML = D.length ? `<span class="dn"><b class="dr">Huikan ${D.length > 1 ? 'keräävät' : 'kerää'} ${D.length}:</b> ${D.slice(0, 12).map(d => esc(d.name)).join(', ')}${D.length > 12 ? ' …' : ''}</span>` : (A.length ? '<b>Kukaan ei kerää huikkaa!</b>' : '');
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  v.classList.toggle('hidden', !v.textContent); const last = viimeinen(), tauko = isBreak(), ms = tauko || D.length ? 6200 : 5200; // nimille hetki aikaa
  nextBtn(tauko ? 'Juomatauko' : last ? 'Tulostaulu' : 'Seuraava kuva', ms);
  if (!tauko && !last) { S.tauko = true; later(() => countdown(), ms - 5200); }
}
function countdown(n = CD) {
  const el = $('cd'); el.classList.remove('hidden');
  for (let i = 0; i < n; i++) later(() => { el.innerHTML = `Seuraava kuva <b class="pop">${n - i}</b>`; }, i * 1000);
}

/* ---------- juomapöytä (yhteinen JomaBaari) ---------- */
let pub = null;
function drawSeats(anim, onShown) {
  pub ??= JomaBaari.create($('seats'), { bare: true });
  const people = S.drinkers.map(d => ({ id: d.user, name: d.name, why: d.why, done: d.done, f: d.f, host: d.host, n: d.n, token: '🍺', tokBg: '#7b869c', drink: Picks.find(d.user)?.d || '' }));
  if (anim) pub.set(people, { round: S.round, onShown }); else pub.update(people);
}
function feed(html, rec) { const d = document.createElement('div'); if (rec) d.className = 'rec'; d.innerHTML = html; $('feed').append(d); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
function toBar() {
  S.phase = 'bar'; show('bar'); $('feed').innerHTML = ''; $('clock').classList.add('hidden'); S.drinkStart = 0; $('count').textContent = '';
  S.drinkers = [...S.owe.values()].sort((a, b) => b.n - a.n).map(o => ({ ...o, why: o.n > 1 ? `${o.n} huikkaa` : '1 huikka' })); S.owe = new Map();
  for (const d of S.drinkers) { const p = S.players.get(d.user); if (p) p.drinks += d.n; }
  record(S.drinkers.map(d => ({ name: d.name, p: 0, d: d.n, a: 0, c: 0 })));
  $('barKick').textContent = viimeinen() ? S.ottelu && window.JomaVastakkain.havisi() ? `Viimeinen tauko · ${S.ottelu}, häviäjälle huikka lisää` : 'Viimeinen juomatauko' : `Juomatauko · ${S.round + 1}/${S.plan.length} kuvaa takana`;
  $('barTitle').textContent = 'Harhanäkijät juovat';
  nextBtn(S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva');
  $('barSub').innerHTML = 'Jokainen ottaa keräämänsä huikat · juominen alkaa lähtölaskennan jälkeen';
  const tok = S.barTok = (S.barTok || 0) + 1;
  drawSeats(true, () => { if (S.phase !== 'bar' || S.barTok !== tok) return; $('barSub').innerHTML = 'Kirjoita chattiin <code>!juotu</code>, kun huikat on otettu'; count(); });
  const steps = JomaBaari.LASKU; let alkoi = false;
  later(() => { if (S.phase === 'bar' && S.barTok === tok) count(); }, 30000); // varmistus: juominen alkaa, vaikka pöydän esittely jäisi kesken
  const count = () => alkoi || (alkoi = true) && steps.forEach((s, i) => later(() => { const c = $('count'); c.textContent = s; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); if (i === JomaBaari.VALMIS) { S.drinkStart = performance.now(); $('clock').classList.remove('hidden'); clock(); } }, i * 1000));
}
function clock() { if (S.phase !== 'bar' || !S.drinkStart) return; if (S.drinkers.every(d => d.done)) return; const k = $('clock'), t = JomaBaari.jaljella((performance.now() - S.drinkStart) / 1000 * SP); if (k.textContent !== t) k.textContent = t; requestAnimationFrame(clock); }
setInterval(() => {
  if (S.phase !== 'bar' || !S.drinkStart || performance.now() - S.drinkStart < 2000 / SP || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); feed(`🍻 <b>${esc(d.name)}</b>: etuajassa tullut kuittaus merkitty juoduksi`); } });
  drawSeats(false); if (S.drinkers.every(x => x.done)) feed('✅ Kaikki huikat otettu. Hyvin juotu!');
}, 400);
function drank(user) {
  const d = S.drinkers.find(x => x.user === user && !x.done); if (!d) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');
  if (S.phase !== 'bar') return JNO('ei juomisvaihe nyt (' + S.phase + ')');
  if (!S.drinkStart || performance.now() - S.drinkStart < 2000 / SP) {
    if (d.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua');
    d.pend = true; JOK('kirjattu etuajassa');
    return feed(`⏳ <b>${esc(d.name)}</b>: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu.`);
  }
  d.done = true; d.f = Math.round((performance.now() - S.drinkStart) / 100) / 10; JOK('juomakuittaus ✓ aika ' + d.f + ' s'); // sellaisenaan kuten muissa peleissä: ennätyslista on yhteinen
  const rec = recordKip(d.name, d.f); if (d.f < S.fastest.f) S.fastest = { name: d.name, f: d.f };
  feed(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}<b>${esc(d.name)}</b> joi ${fi(d.f)} sekunnissa`, rec);
  drawSeats(false);
  if (S.drinkers.every(x => x.done)) feed('✅ Kaikki huikat otettu. Hyvin juotu!');
}
function fromBar() {
  if (S.round >= S.plan.length - 1) return toEnd();
  S.phase = 'reveal'; S.tauko = true; show('play'); fx.still(); nextBtn('Seuraava kuva', 3000); countdown(3);
}

/* ---------- loppu ---------- */
let spotT = 0;
function toEnd() {
  clearTimers(); S.phase = 'end'; window.JomaVastakkain?.piiloon(); $('endKick').textContent = 'Sarja päättyi' + (S.ottelu ? ` · ${S.ottelu}` : ''); show('end'); nextBtn('Uusi sarja'); $('roundTag').textContent = '';
  const P = [...S.players.values()], N = S.plan.length, top = (f, min = 1) => P.filter(p => f(p) >= min).sort((a, b) => f(b) - f(a))[0];
  const rank = P.filter(p => p.tried).sort((a, b) => b.pts - a.pts || b.ok - a.ok || a.best - b.best).slice(0, 12), best = rank.find(p => p.pts), drunk = top(p => p.drinks), sharp = top(p => p.ok, 2);
  $('endTitle').textContent = best ? `${best.name} voitti!` : 'Tulostaulu';
  const aw = [['kuvat/zoomikuva/pokaali.webp', 'Voittaja', best?.name, best && `${best.pts} pistettä · ${best.ok}/${N} oikein`], ['kuvat/zoomikuva/nopein.webp', 'Selvin katse', S.quick.name, S.quick.name && `${fi(S.quick.t, 2)} s · ${S.quick.item}`], ['⚡', 'Nopein juoja', S.fastest.name, S.fastest.name && `${fi(S.fastest.f)} sekuntia`], ['🍺', 'Eniten juonut', drunk?.name, drunk && `${drunk.drinks} ${drunk.drinks === 1 ? 'huikka' : 'huikkaa'}`], ['kuvat/zoomikuva/oikein.webp', 'Eniten oikein', sharp?.name, sharp && `${sharp.ok}/${N} kuvaa`]]
    .filter(a => a[2]).slice(0, 4);
  $('awards').innerHTML = aw.length ? aw.map((a, i) => `<div class="card award" style="animation-delay:${i * .15}s"><div class="ic">${a[0].startsWith('kuvat/') ? `<img src="${a[0]}" alt="">` : a[0]}</div><h3>${a[1]}</h3><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>`).join('') : '<div class="card award" style="grid-column:1/-1"><b>Kukaan ei vastannut tällä kertaa</b></div>';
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
    luvut: [[N, 'kuvaa'], [P.filter(p => p.tried).length, 'pelaajaa'], [P.reduce((s, p) => s + (p.drinks || 0), 0), 'huikkaa'], [S.fastest.name ? fi(S.fastest.f) + ' s' : '', 'nopein kippis']] });
}

/* ---------- juontaja: välilyönti / nappi nopeuttaa, kaikki etenee itsestään ---------- */
function advance() {
  clearTimeout(autoT);
  switch (S.phase) {
    case 'pick': toLobby(); break;
    case 'lobby': startGame(); break;
    case 'load': if (S.loadErr) { nextBtn(null); K.yritaUudelleen(S.plan, S.round); } break;
    case 'play': clearTimers(); aikaLoppui(true); break;
    case 'grace': clearTimers(); reveal(); break;
    case 'reveal': if (isBreak() && !S.barDone) { S.barDone = true; clearTimers(); toBar(); } else { clearTimers(); S.barDone = false; nextRound(); } break;
    case 'bar': S.barDone = true; clearTimers(); fromBar(); break;
    case 'end': toLobby(); break;
  }
}
// juontajan painallus: juuri vaihtunutta vaihetta ei ohiteta vahingossa
function paina() { if (performance.now() - vaiheT < ({ play: 1500, end: 1500, pick: 300, lobby: 300 }[S.phase] ?? 700)) return; advance(); }
$('next').onclick = paina;
let armed = ''; const arm = (k, l, ms) => { if (armed === k) return; nextBtn(l, ms); armed = k; };
setInterval(() => {
  if (S.phase !== 'bar') { armed = ''; return; }
  const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= S.plan.length - 1 ? 'Tulostaulu' : 'Seuraava kuva';
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
  if (performance.now() - S.drinkStart >= JomaBaari.AIKA * 1000 / SP) arm(k + 't', lbl, JomaBaari.jatko()); // aika täynnä: viimeiset kuittaukset ehtivät vielä striimin viiveellä
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; if (S.phase === 'connect') connect(); else if (S.phase !== 'load' || S.loadErr) paina(); return; }
  if (S.phase === 'pick' && e.key === '1') return toLobby(); // return: sama näppäin ei saa vaihtaa humalatasoa
  if (S.phase === 'pick' && e.key === 'Escape') { S.phase = 'connect'; show('connect'); return nextBtn(null); }
  if (S.phase === 'lobby' && e.key === 'Escape') return toPick();
  if (S.phase === 'lobby' && /^[123]$/.test(e.key)) { LEVEL = +e.key; sv('humalazoom_taso', LEVEL); applySet(); demo(); }
});
if (window.JomaDuel) JomaDuel.esta = () => ['load', 'play', 'grace'].includes(S.phase) || S.phase === 'reveal' && performance.now() - S.rv < 4000 / SP || S.phase === 'bar' && !(S.drinkStart && S.drinkers.every(d => d.done)); // kaksintaistelu ei peitä käynnissä olevaa kuvaa eikä juomista
if (TEST) window.HZ = { chat: (u, t, id) => onChat(u.toLowerCase(), u, t, id || ''), S, fx, advance, paina, kirjain, oikeaNimi, vaaraNimi, makePlan, toEnd, connect, ITEMS, makeOpts, urls, toinenKuva, isBreak };
if (window.JomaNav) {
  JomaNav.busy = () => !['connect', 'pick', 'lobby', 'end'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (TEST && QS.get('kanava')) { $('channel').value = QS.get('kanava'); }
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect, show, drawSeats, Picks };
})();
