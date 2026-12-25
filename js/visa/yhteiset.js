/* Biisivisan ja Wiki-visan yhteiset funktiot (Ilari 2026-12-19: pelit moduuleihin). Ladataan ennen pelin omia tiedostoja;
   funktiot käyttävät pelin omia muuttujia (S, PREFS, $ ...) vasta kutsuhetkellä. */
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#${n}"/></svg>`;
// CSS-muuttujan url(...) ratkeaa sen tyylitiedoston kansiosta, jossa var() on (css/), joten muuttujiin annetaan täysi osoite.
const absUrl = p => new URL(p, document.baseURI).href;
function preload(src) { if (!preImg[src]) { const i = new Image(); i.src = src; preImg[src] = (i.decode ? i.decode() : Promise.resolve()).catch(() => {}); } return preImg[src]; }
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const mixRgb = (a, b, k) => a.map((v, i) => Math.round(v * k + b[i] * (1 - k)));
function applyTheme(g) { // koko käyttöliittymän tunnelma vaihtuu genren mukana
  const T = th(g), r = document.documentElement; if (curTheme === T.f) return; curTheme = T.f;
  const A = hexRgb(T.a), L = hexRgb(T.l), K = hexRgb(T.k);
  r.dataset.look = T.s;
  for (const [k, v] of [['--accent', T.a], ['--light', T.l], ['--ink2', T.k], ['--acc', A.join(',')], ['--lig', L.join(',')], ['--mix', `rgb(${mixRgb(A, L, .45).join(',')})`], ['--surf', mixRgb(K, [2, 4, 10], .88).join(',')], ['--size', T.z]]) r.style.setProperty(k, v);
  TC.c1 = A; TC.c2 = L;
}
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(PREFS)); } catch {} };
const cap1 = s => { s = String(s ?? ''); return s ? s[0].toUpperCase() + s.slice(1) : s; };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kpl = (n, yksi, monta) => n + ' ' + (n === 1 ? yksi : monta); // "1 juoma", "2 juomaa"
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const hostName = () => S.channel ? S.channel + ' (juontaja)' : 'Juontaja';
const db = () => JomaKausi.lue();
const dbSave = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chKey = () => S.channel || 'testi';
function chanDb(d) { const c = JomaKausi.kanava(d, chKey()); c.games[GAME_ID] ??= { all: Object.create(null) }; return c; }
function record(rows) { // rows: [{name,p,d,a,c}] – juomat yhteiset kaikille peleille, tietäjät pelikohtaisesti
  koosteKierros(rows);
  const d = db(); const c = chanDb(d); const n = c.nights[night()] ??= Object.create(null); const gm = c.games[GAME_ID].all;
  for (const r of rows) {
    for (const b of [S.game, c.all, n]) { const x = b[r.name] ??= { p: 0, d: 0, a: 0 }; x.p += r.p; x.d += r.d; x.a += r.a; x.c = (x.c || 0) + (r.c || 0); }
    if (r.a) { const y = gm[r.name] ??= { p: 0, c: 0, a: 0 }; y.p += r.p; y.c += r.c || 0; y.a += r.a; }
  }
  try { window.JomaKausi?.lisaa(c, GAME_ID, rows); } catch (e) { console.error(e); } // liigan virhe ei pysäytä kierrosta; kauden liigapisteet (js/yhteiset/kausi.js)
  dbSave(d);
}
/* illan kooste (js/yhteiset/kooste.js): kierroksen huippuhetket talteen ja loppuruudun tiedot kortille */
function koosteKierros(rows) { window.JomaKooste?.kierros(rows, (GAME_ID === 'biisivisa' ? S.song && disp(S.song) : S.q?.ans) || '', hostName()); }
function koosteVisa() {
  const K = window.JomaKooste; if (!K) return;
  const g = Object.entries(S.game), byP = g.filter(([, v]) => v.p > 0).sort((a, b) => b[1].p - a[1].p || (b[1].c || 0) - (a[1].c || 0));
  const w = byP[0], sum = k => g.reduce((s, [, v]) => s + (v[k] || 0), 0), fast = g.filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f)[0];
  const luku = (n, yksi, monta) => [n, n === 1 ? yksi : monta];
  const pal = [], th = g.filter(([, v]) => v.d > 0).sort((a, b) => b[1].d - a[1].d)[0];
  if (th) pal.push({ ic: '🍺', t: 'Illan janoisin', n: th[0], s: kpl(th[1].d, 'juoma', 'juomaa') });
  (S.ment?.list || []).filter(m => !m.warn && m.t !== 'Illan haastateltava').forEach(m => pal.push({ ic: m.ic, t: m.t, n: m.n, s: m.s }));
  K.valmis({ kanava: S.channel, ala: S.genre || '',
    voittaja: w && { n: w[0], v: kpl(w[1].p, 'piste', 'pistettä'), s: `${w[1].c || 0}/${w[1].a} oikein` },
    top: byP.slice(1, 3).map(([n, v]) => ({ n, v: v.p + ' p' })), palkinnot: pal,
    luvut: [luku(S.qi + 1, ...(GAME_ID === 'biisivisa' ? ['biisi', 'biisiä'] : ['kysymys', 'kysymystä'])), luku(g.filter(([n]) => n !== hostName()).length, 'pelaaja', 'pelaajaa'), luku(sum('d'), 'juoma', 'juomaa'), luku(sum('k'), 'kippis', 'kippistä'), [fast ? fmtS(fast[1].f) : '', 'nopein kippis']] });
}
// kippis-kuittaus: k = kuittauksia, f = nopein aika sekunteina (yhteinen kaikille peleille)
function recordKip(name, f) {
  const d = db(); const c = chanDb(d); const n = c.nights[night()] ??= Object.create(null);
  const best = Math.min(...Object.values(c.all).map(v => v.f || Infinity)), pb = c.all[name]?.f || Infinity;
  for (const b of [S.game, c.all, n]) { const x = b[name] ??= { p: 0, d: 0, a: 0 }; x.k = (x.k || 0) + 1; if (f != null && (!x.f || f < x.f)) x.f = f; }
  dbSave(d);
  if (f != null && best < Infinity && f < best) window.JomaKooste?.ennatys(name, f); // illan kooste
  return f == null ? '' : (best < Infinity && f < best) ? 'record' : (pb < Infinity && f < pb) ? 'pb' : '';
}
function scope(sc) { if (sc === 'game') return S.game; const c = db()[chKey()]; if (!c) return {}; return sc === 'night' ? (c.nights[night()] || {}) : c.all; }
const stepGenre = d => { const all = ALLG(), j = all.indexOf(S.genre); S.genre = all[j < 0 ? (d > 0 ? 0 : all.length - 1) : (j + d + all.length) % all.length]; drawGenres(); };
function status(t, on) { $('status').textContent = t; $('status').classList.toggle('on', !!on); }
function toSetup() { scrollTo(0, 0); document.body.classList.toggle('testing', isTest()); S.picks = loadPicks(); $('connect').classList.add('hidden'); $('setup').classList.remove('hidden'); $('test').classList.toggle('hidden', !isTest()); $('chName').textContent = S.channel ? JomaChat.label() + ' #' + S.channel : 'Testitila'; drawGenres(); }
function connect() {
  const ch = JomaChat.parse($('channel').value);
  $('channel').value = ch; S.channel = ch; S.joined = null; clearTimeout(wsRetry);
  if (ws) { ws.onclose = null; ws.close(); ws = null; }
  if (!ch) return status('Ei yhdistetty');
  window.JomaNav?.setChannel(ch); // sama kanava jatkuu, kun peliä vaihdetaan valikosta
  status('Yhdistetään kanavaan #' + ch + '…');
  ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase, joined: () => { S.joined = ch; if (!$('connect').classList.contains('hidden')) setTimeout(toSetup, 900); } });
}
// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
const isTest = () => $('testMode').checked;
const later = (f, ms) => S.timers.push(setTimeout(f, ms));
const clearLater = () => { S.timers.forEach(clearTimeout); S.timers = []; };
function wait(sec, fn, label, hold) {
  A.t = performance.now(); A.fn = fn; A.left = A.total = sec; A.label = label; A.hold = !!hold; A.paused = !!hold; /* JOUHEVA: aina itsestään */ drawAuto();
}
function go() { if (!A.fn) return false; const f = A.fn; A.fn = null; drawAuto(); f(); return true; }
function cancelWait() { A.fn = null; drawAuto(); }
function togglePause() { if (!A.fn || A.hold) return; A.paused = !A.paused; drawAuto(); }
const streamDelay = () => +$('delay').value;
// Ilari 2026-12-23: vastausaika 10 s lyhyemmäksi. Uusi avain; vanhalla avaimella tallennettu oma aika lyhenee kerran saman verran.
function lyhennaAika(vanha, uusi) {
  try {
    const v = +localStorage.getItem(vanha); if (!v || localStorage.getItem(uusi) != null) return;
    const a = [...$('voteS').options].map(o => +o.value); localStorage.setItem(uusi, Math.max(a[0], ...a.filter(x => x <= v - 10)));
  } catch {}
}
let aaniT = 0, aaniAika = 0;
function drawVoters() { // viestiryöpyssä lista piirretään enintään 16 kertaa sekunnissa: ensimmäinen heti, loput yhdellä kertaa
  const nyt = performance.now(); if (nyt - aaniAika >= 60) { aaniAika = nyt; return piirraAanet(); }
  const v = S.votes; aaniT ||= setTimeout(() => { aaniT = 0; if (S.votes === v && S.phase !== 'intro') drawVoters(); }, 61); // uusi kysymys: vanha lista ei saa palata
}
let VR = {}; // mitä nimilistassa jo on: uusi vastaaja lisätään alkuun, muita ei piirretä uudelleen joka viestistä
function piirraAanet() { // uusin vastaaja ensin, jotta juuri vastannut näkee nimensä; juontaja lasketaan mukaan, kun hän on lukinnut vastauksensa (näppäimillä tai chattiin)
  const h = S.host !== null && S.host !== undefined, vs = $('voters'), n = S.votes.size, w = innerWidth + 'x' + innerHeight;
  $('vcount').textContent = (n + (h ? 1 : 0)) + ' vastannut';
  const nimi = v => `<span>${esc(v.name)}</span>`, sama = VR.votes === S.votes && VR.h === h && VR.w === w && vs.childElementCount > 0;
  if (sama && n === VR.n) return;
  if (sama && n === VR.n + 1) { const uusi = nimi([...S.votes.values()][n - 1]); h ? vs.firstElementChild.insertAdjacentHTML('afterend', uusi) : vs.insertAdjacentHTML('afterbegin', uusi); }
  else vs.innerHTML = (h ? `<span class="hostv">${esc(hostName())}</span>` : '') + [...S.votes.values()].slice(-40).reverse().map(nimi).join('');
  VR = { votes: S.votes, n, h, w };
  const c = [...vs.children], ala = vs.offsetTop + vs.clientTop + vs.clientHeight + 1, y = vs.offsetParent === c[0]?.offsetParent ? ala : vs.clientHeight + 1;
  const i = c.findIndex((e, k) => k && e.offsetTop + e.offsetHeight > y); if (i > 0) c.slice(i).forEach(e => e.remove()); // ei puolikkaita rivejä; mitat luetaan kerran
}
// äänten laskenta: nimet tulevat vaihtoehdoittain yksi kerrallaan
const colEl = i => document.querySelector(`.tcol[data-i="${i}"]`);
function addChip(i, html) { // paljon vastaajia: loput nimet tiivistetään "+N muuta" -lapuksi, ettei sarake valu ruudun alareunan (ja juontajan palkin) yli
  const box = colEl(i).querySelector('.chips'), more = box.querySelector('.chip.more');
  if (more) { more.dataset.n = +more.dataset.n + 1; more.textContent = '+' + more.dataset.n + ' muuta'; return; }
  box.insertAdjacentHTML('beforeend', html);
  if (box.lastElementChild.getBoundingClientRect().bottom <= Math.min($('host').getBoundingClientRect().top, innerHeight - 120) - 50) return; // juontajan palkin yläpuolelle, myös paljastuksessa
  let k = 1; box.lastElementChild.remove(); if (box.children.length > 1) { box.lastElementChild.remove(); k++; }
  box.insertAdjacentHTML('beforeend', `<span class="chip more" data-n="${k}">+${k} muuta</span>`);
}
function setLvl(l) { tahti($('bar'), '--lvl', l.toFixed(3)); } // vain baariin: juureen kirjoitettuna koko sivu laskettiin uudelleen 10 kertaa sekunnissa
// pöytäjako BiisiSeats.planilla; automaattiset juomat asetusten mukaan (ei toistoa saman pöydän sisällä)
function planTables(people, n, round, first) {
  if (!first) return BiisiSeats.plan(people, n, 0); // juomat on jo valittu, vain pöytäjako muuttuu
  const tables = BiisiSeats.plan(people, n, PREFS.rot ? round : 0);
  const order = PREFS.soft ? SOFT_IDS : BiisiSeats.catalog.map(d => d.id);
  const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (const tb of tables) {
    tb.forEach(p => { p.auto = p.reason === 'rotation'; p.unknown = p.reason === 'fallback'; });
    if (!PREFS.soft && PREFS.rot) continue;
    const used = new Set(tb.filter(p => !p.auto).map(p => p.drinkId));
    for (const p of tb) {
      if (!p.auto) continue;
      const k = PREFS.rot ? p.seat + round : hash(p.id); let id = order[0];
      for (let j = 0; j < order.length; j++) { id = order[(k + j) % order.length]; if (!used.has(id)) break; }
      used.add(id); const c = BiisiSeats.catalog.find(d => d.id === id);
      Object.assign(p, { drink: c.tuple, drinkName: c.label, drinkId: id, category: c.category });
    }
  }
  return tables;
}
function barPreview() { // asetuksista: näytä baari esimerkkipelaajilla, ei vaikuta peliin eikä tilastoihin
  const names = ['Jukeboksi', 'VinylVille', 'Kultakurkku', 'Yökiitäjä', 'RiffiRane', 'Taajuus', 'Pekka_92', 'kaljakoira', 'Mirja', 'TuopinTeemu', 'huurteinen', 'SaunaSami', 'DJ_Rauha'];
  const ds = ['lonkero', 'kossu', 'neipa', 'glögi', 'tequila sunrise', 'päärynäsidukka', '', 'rommi kolalla', '', 'west coast ipa', '', 'kahvi', ''];
  const people = names.map((n, i) => Object.assign({ id: 'esim' + i, u: 'esim' + i, name: n, answer: 'AC'[i % 2] }, ds[i] && PREFS.own ? { drinkName: ds[i] } : {}));
  if (S.channel === 'omaquu' && omaHost && PREFS.bar) {
    Object.assign(people[0], { id: '__host', u: '__host', host: 1, name: hostName() });
  }
  Bar.show(people, { preview: true, round: Math.floor(Math.random() * 70), info: `${people.length} pelaajaa · esikatselu · nuolet vaihtavat pöytää, Esc sulkee` });
}
// 5 s valmistautuminen ja 10 s juoma-aika, myös finaalissa (Ilari 2026-12-24): juoma käteen, numero sykkii soivan biisin tahtiin
const JUO_VALMIS = 5, JUO_AIKA = 10;
function drinkWarn() {
  if (S.phase !== 'drinkers') return; S.phase = 'drinkwarn'; Bar.group(); S.dkN = 0;
  bestPart();
  $('bonusArea').innerHTML = '';
  $('pubTimer').classList.remove('hidden'); $('pubTimer').classList.add('wtime'); $('pub').classList.add('timing'); $('ptLbl').textContent = 'Juoma käteen';
  $('pubInfo').innerHTML = 'Juominen alkaa kohta · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>'; Bar.done(true);
  const W = JUO_VALMIS;
  let n = W; const show = () => { if (S.phase !== 'drinkwarn') return; $('dtNum').textContent = n; $('dtBar').style.width = n * 100 / W + '%'; };
  show();
  const iv = setInterval(() => { if (S.phase !== 'drinkwarn') return clearInterval(iv); n--; if (n > 0) return show(); clearInterval(iv); $('pubTimer').classList.remove('wtime'); drinkTimer(JUO_AIKA, () => wait(6, () => next(), nextLbl())); }, 1000);
  S.timers.push(iv);
}
function drinkTimer(sec, done) {
  S.phase = 'drinking'; S.judged = S.aikaOhi = false; bots('drink');
  const t0 = performance.now(); S.dk.forEach((_, u) => S.dkAt.set(u, t0));
  $('ptLbl').textContent = 'Juokaa!'; $('pubInfo').innerHTML = 'Kirjoita chattiin <b>!juotu</b>, kun lasi on tyhjä';
  let shown = '', ohi = false; const viive = Math.max(2, streamDelay()); // katsojat näkevät merkin viiveellä: kuittaukset ehtivät sen verran ajan jälkeen myöhästymättä
  const iv = setInterval(() => {
    const el = performance.now() - t0, left = Math.max(0, Math.ceil(sec - el / 1000));
    if (S.phase !== 'drinking') return clearInterval(iv);
    if (String(left) !== shown) { shown = String(left); $('dtNum').textContent = left || '0'; }
    const lv = Math.max(0, 1 - el / (sec * 1000)); $('dtBar').style.width = lv * 100 + '%';
    const kaikki = S.dk.size && allDrunk();
    if (el >= sec * 1000 && !ohi) { ohi = S.aikaOhi = true; partOut(); $('ptLbl').textContent = 'Aika loppui!'; if (!kaikki) { $('pubInfo').textContent = 'Viimeiset kuittaukset…'; drawRank(); } }
    if (kaikki || el >= (sec + viive) * 1000) { clearInterval(iv); S.phase = 'drinkdone'; if (!ohi) partOut(); $('ptLbl').textContent = kaikki ? 'Kippis!' : 'Aika loppui!'; judge();
      done(); }
  }, 100);
  S.timers.push(iv);
}
const allDrunk = () => [...S.dk.values()].every(c => c.done);
function judge() { // kuittaamatta jääneet myöhästyvät (kerran kierroksessa)
  if (S.judged || S.phase !== 'drinkdone') return; S.judged = true;
  S.dk.forEach((c, u) => { if (!c.done) { c.late = true; Bar.repaint(u); const r = S.kip.get(u); if (r) { r.late++; r.streak = 0; } } });
  const all = allDrunk();
  $('pubInfo').textContent = all ? 'Kaikki lasit tyhjiä. Hienoa työtä!' : 'Kuittaamattomat, me näimme kyllä…';
  drawRank();
  feed('Peli', all ? 'Kaikki lasit tyhjiä. Hienoa työtä!' : 'Aika loppui! Kuittaamattomat, me näimme kyllä…');
}
function drawRank() { // nopeusjärjestys; piirretään uudelleen joka kuittauksesta ajan loputtua. Etuajassa kuitanneet (ei aikaa) ajallisten jälkeen ilman sijaa
  const ppl = Bar.people(), nm = u => ppl.find(p => p.u === u)?.name || u, all = [...S.dk.entries()];
  const done = all.filter(([, c]) => c.done).sort((a, b) => (a[1].rank || Infinity) - (b[1].rank || Infinity) || 0).map(([u, c]) => ({ name: nm(u), t: c.t, rank: c.rank }));
  Bar.ranking(done, S.judged ? all.filter(([, c]) => !c.done).map(([u]) => nm(u)) : [], S.judged);
}
const pick = (arr, n) => arr[Math.floor(Math.random() * arr.length)].replace('{n}', n);
function feed(who, text, reply, cls) { // chat-teksti aina tekstisolmuina
  const f = $('feed'); if (!f || !Bar.visible()) return;
  const d = document.createElement('div'); d.className = 'bub ' + (cls || '');
  const b = document.createElement('b'); b.textContent = who + ':'; d.append(b, ' ' + text);
  if (reply) { const r = document.createElement('div'); r.className = 'rep'; r.textContent = reply; d.append(r); }
  f.prepend(d); while (f.children.length > 4 || (f.children.length > 1 && f.scrollHeight > f.clientHeight + 1)) f.lastElementChild.remove(); // vain kokonaan mahtuvat viestit
}
function drinkChat(user, name, text) {
  const isHost = (S.channel && user === S.channel) || user === '__h';
  const card = S.dk?.get(isHost ? '__host' : user);
  const t = text.toLowerCase();
  if (!card) { if (!isHost) { kipRow(user, name).cheer++; if (Math.random() < .35) feed(name, text.slice(0, 80), pick(R.watcher, name)); } return; }
  if (JomaChat.juotu(text)) {
    // kuittaus lasketaan vasta, kun juomisen ajastin on käynnissä (ei esittelyn tai varoituksen aikana)
    const at0 = S.dkAt?.get(isHost ? '__host' : user);
    if (!card.done && (!['drinking', 'drinkdone'].includes(S.phase) || (at0 && performance.now() - at0 < KIP_EARLY * 1000))) { // liian aikaisin: kirjataan, ei hukata (kuittaus odottaa)
      if (card.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua');
      card.pend = true; Bar.repaint(isHost ? '__host' : user); JOK('juomakuittaus kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa');
      return feed(name, text.slice(0, 80), `${name}: kuittaus kirjattu ⏳ Merkitään juoduksi, kun juomisaika alkaa.`, 'late');
    }
    if (card.done) JNO('on jo kuitannut juoman'); else JOK('juomakuittaus ✓');
    if (!card.done) {
      const wasLate = card.late;
      card.done = true; card.late = false;
      if (['drinking', 'drinkdone'].includes(S.phase)) { const at = S.dkAt?.get(isHost ? '__host' : user); card.rank = (S.dkN = (S.dkN || 0) + 1); card.t = at ? Math.round((performance.now() - at) / 100) / 10 : null; }
      Bar.repaint(isHost ? '__host' : user);
      if (S.phase === 'drinkdone' || S.aikaOhi) drawRank(); // aika loppui, viimeiset kuittaukset: lista elää
      if (!isHost) { const [msg, cls] = kipConfirm(user, name, text, wasLate); return feed(name, text.slice(0, 80), msg, cls); }
    }
    feed(name, text.slice(0, 80), pick(R.cheer, name));
  } else if (card.done) return; // jo juonut: ei enää patisteta
  else if (/^(ei|en|nope|no)\b|en juo|ei käy|epäreilu|huijaus/.test(t)) feed(name, text.slice(0, 80), pick(R.no, name));
  else if (/\?/.test(t)) feed(name, text.slice(0, 80), pick(R.q, name));
  else feed(name, text.slice(0, 80), pick(R.other, name));
}
const fmtS = f => f.toFixed(1).replace('.', ',') + ' s';
function kipRow(u, name) {
  let r = S.kip.get(u);
  if (!r) S.kip.set(u, r = { name, owed: 0, n: 0, late: 0, fast: Infinity, quote: '', streak: 0, maxStreak: 0, cheer: 0 });
  r.name = name; return r;
}
// kippis-kuittaus: aika lasketaan juomisen alusta ("Juokaa!") sellaisenaan (Ilari)
function kipConfirm(u, name, text, wasLate) {
  const r = kipRow(u, name); r.n++; if (wasLate) r.late = Math.max(0, r.late - 1); else r.streak++;
  r.maxStreak = Math.max(r.maxStreak, r.streak);
  const q = text.trim().slice(0, 80); if (q.length > r.quote.length && !/^!\s*\p{L}+[^\p{L}\p{N}]*$/u.test(q)) r.quote = q; // pelkkä komento ei ole lainaus
  const at = S.dkAt?.get(u); const f = at ? Math.round((performance.now() - at) / 100) / 10 : null;
  const ok = f != null && f >= MIN_KIP && !wasLate;
  if (ok && f < r.fast) r.fast = f;
  const first = !S.dkFirst; S.dkFirst = true;
  const res = recordKip(name, ok ? f : null);
  if (res === 'record') return [`UUSI ENNÄTYS! ${name} ${fmtS(f)}, kaikkien aikojen nopein juoja!`, 'rec'];
  if (res === 'pb') return [`${name} paransi omaa ennätystään: ${fmtS(f)}!`, 'rec'];
  if (r.streak >= 3) return [`${name}: ${r.streak} kippistä putkeen! 🔥`];
  if (first && ok) return [`Ensimmäisenä tyhjä lasi: ${name} (${fmtS(f)})`];
  if (wasLate) return [`Myöhässä, mutta kuitattu. Kiitos, ${name}.`];
  return [pick(R.cheer, name)];
}
function roulette(names, win, done) {
  $('bonusArea').innerHTML = `<div class="sub">Alle 20 % osasi, mutta juontaja tiesi! Bonusjuoma arvotaan…</div><div id="roulette">…</div>`;
  let k = 0, delay = 70; const spin = () => {
    k++; $('roulette').textContent = names[k % names.length];
    if (delay > 450) { $('roulette').textContent = '+1 bonusjuoma: ' + win; const w = S.drinkers.wrong.find(w => w.name === win); const st = w && S.dk.get(w.u); if (st) { st.bonus = true; Bar.focus(w.u); Bar.repaint(w.u); } return done(); }
    delay *= 1.1; later(spin, delay); };
  spin();
}
function boardHtml(sc) {
  const data = Object.entries(scope(sc));
  const top = (key) => data.filter(([, v]) => v[key] > 0).sort((a, b) => b[1][key] - a[1][key]).slice(0, 5);
  const li = (arr, key, unit) => arr.length ? arr.map(([n, v], i) => `<li style="animation-delay:${.3 + i * .15}s"><span>${esc(n)}</span><b>${JomaNum.html(v[key], { vari: key === 'd' ? 'punainen' : i ? 'neon' : 'kulta', koko: '1.35em', efekti: i ? 'pomppu' : 'pomppu hehku', viive: .3 + i * .15 })}${unit(v[key]).replace(/^ /, '\u00a0')}</b></li>`).join('') : '<li><span class="mute">Ei vielä merkintöjä</span></li>';
  return `<div class="boards"><div class="lb"><h3>Parhaat pisteet</h3><ol>${li(top('p'), 'p', () => '')}</ol></div><div class="lb"><h3>Kovimmat juojat</h3><ol>${li(top('d'), 'd', n => n === 1 ? ' juoma' : ' juomaa')}</ol></div></div>`;
}
function scopeBtns(sc) { return `<div class="row" style="justify-content:center">${Object.entries(SC).map(([k, v]) => `<button data-sc="${k}" class="${k === sc ? 'sel' : ''}">${v}</button>`).join('')}</div>`; }
function showBoard(sc, mid) {
  S.phase = mid ? 'board' : S.phase;
  showOv('board', `<h2 style="font-size:clamp(40px,6vw,90px)">Tilanne</h2>${scopeBtns(sc)}${boardHtml(sc)}`);
}
// erityismaininnat: pelin oikeat voittajat, jotka kuittasivat juomansa chatissa
function mentions() {
  const rows = [...S.kip.values()], used = new Set(), list = [];
  const best = arr => arr.find(r => !used.has(r.name)) || arr[0];
  const add = (r, o) => { used.add(r.name); list.push(Object.assign({ n: r.name }, o)); };
  const conf = rows.filter(r => r.n > 0);
  const fast = conf.filter(r => r.fast < Infinity).sort((a, b) => a.fast - b.fast);
  if (fast.length) { const r = fast[0]; add(r, { ic: '⚡', t: 'Nopein juoja', s: `kippis ${fmtS(r.fast)} juomisen alusta`, q: r.quote }); }
  const most = conf.slice().sort((a, b) => b.n - a.n || a.fast - b.fast);
  if (most.length) { const r = best(most); add(r, { ic: '🍻', t: 'Kippis-mestari', s: `${r.n}/${r.owed} ${r.owed === 1 ? 'juoma' : 'juomaa'} kuitattu chatissa`, q: r.quote }); }
  const st = conf.filter(r => r.maxStreak >= 3).sort((a, b) => b.maxStreak - a.maxStreak);
  if (st.length) { const r = best(st); add(r, { ic: '🔥', t: 'Kuumin putki', s: `${r.maxStreak} kippistä putkeen`, q: r.quote }); }
  const po = conf.filter(r => r.quote.length >= 14).sort((a, b) => b.quote.length - a.quote.length);
  if (po.length) { const r = best(po); add(r, { ic: '✍️', t: 'Illan runoilija', s: 'paras kippis-viesti', q: r.quote }); }
  const ch = rows.filter(r => r.cheer >= 2).sort((a, b) => b.cheer - a.cheer);
  if (ch.length) { const r = best(ch); add(r, { ic: '📣', t: 'Kannustaja', s: `${r.cheer} viestiä juojille` }); }
  const lt = rows.filter(r => r.late >= 2 || (r.late >= 1 && r.n === 0)).sort((a, b) => b.late - a.late);
  if (lt.length) { const r = lt[0]; add(r, { ic: '👀', t: 'Me näimme kyllä…', s: `${kpl(r.late, 'juoma', 'juomaa')} jäi kuittaamatta`, warn: 1 }); }
  if (S.answers?.length) { const a = rnd(S.answers); list.push({ n: a.name, ic: '🎤', t: 'Illan haastateltava', s: a.q, q: a.v }); }
  return { list, honor: rows.filter(r => r.owed > 0 && r.n >= r.owed).map(r => r.name) };
}
function mentionsHtml(m, slow) {
  const dl = i => slow ? .8 + i * 1.4 : .2 + i * .15;
  return `<h2 style="font-size:clamp(44px,7vw,110px)">Erityismaininnat</h2><div class="sub">Pelin oikeat sankarit kuittasivat juomansa chatissa</div>
   <div class="ments">${m.list.map((x, i) => `<div class="ment ${x.warn ? 'mwarn' : ''}" style="animation-delay:${dl(i)}s"><div class="mic">${x.ic}</div><small>${esc(x.t)}</small><div class="mn" style="font-size:calc(clamp(22px,2.3vw,36px) * ${x.n.length > 12 ? .68 : x.n.length > 9 ? .82 : 1})">${esc(x.n)}</div><div class="ms">${esc(x.s)}</div>${x.q ? `<div class="mq">”${esc(x.q)}”</div>` : ''}</div>`).join('')}</div>
   ${m.honor.length ? `<div class="honor" style="animation-delay:${dl(m.list.length)}s"><small>Kuittasivat jokaisen juomansa</small><div>${m.honor.slice(0, 18).map(n => `<span>${esc(n)} ✓</span>`).join('')}</div></div>` : ''}`;
}
function showMentions(m, slow) {
  S.phase = 'mentions'; showOv('mentions', mentionsHtml(m, slow));
}
function stopLoop() { clearTimeout(LP.t); LP.t = null; }
function startLoop() { stopLoop(); LP.i = 0; LP.t = setTimeout(loopNext, LOOP_IDLE * 1000); }
function hsList(rows, val, sub) {
  return rows.length ? rows.slice(0, 10).map(([n, v], i) => `<li style="animation-delay:${.2 + i * .12}s"><span>${i < 3 ? ['🥇', '🥈', '🥉'][i] + ' ' : ''}${esc(n)}${sub ? `<small>${sub(v)}</small>` : ''}</span><b>${val(v)}</b></li>`).join('') : '';
}
function loopSlides() {
  const c = db()[chKey()] || {}; const all = Object.entries(c.all || {}); const gm = Object.entries(c.games?.[GAME_ID]?.all || {});
  const sl = [];
  const hs = (title, sub, rows, val, sub2) => { const li = hsList(rows, val, sub2); if (li) sl.push(() => showOv('loop', `<h2 style="font-size:clamp(40px,6vw,90px)">${title}</h2><div class="sub">${sub}</div><div class="lb hs"><ol>${li}</ol></div>${dots()}`)); };
  hs('Nopeimmat juojat', 'Nopein kippis chatissa · kaikki ajat · kaikki pelit', all.filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f), v => fmtS(v.f), v => kpl(v.k || 0, 'kippis', 'kippistä'));
  hs(`${GAME_GEN} tietäjät`, `Eniten oikeita vastauksia · kaikki ajat · vain ${GAME_NAME}`, gm.filter(([, v]) => v.c > 0).sort((a, b) => b[1].c - a[1].c || b[1].p - a[1].p), v => JomaNum.html(v.c, { vari: 'kulta', koko: '1.3em', efekti: 'sisaan' }) + ' oikein', v => `${v.p} p · ${Math.round(100 * v.c / Math.max(1, v.a))} %`);
  hs('Kovimmat juojat', 'Eniten juomia · kaikki ajat · kaikki pelit', all.filter(([, v]) => v.d > 0).sort((a, b) => b[1].d - a[1].d), v => JomaNum.html(v.d, { vari: 'punainen', koko: '1.3em', efekti: 'sisaan' }) + (v.d === 1 ? ' juoma' : ' juomaa'));
  hs('Kippis-kuninkaalliset', 'Eniten kuitattuja juomia chatissa · kaikki ajat', all.filter(([, v]) => v.k > 0).sort((a, b) => b[1].k - a[1].k), v => JomaNum.html(v.k, { koko: '1.3em', efekti: 'sisaan' }) + (v.k === 1 ? ' kippis' : ' kippistä'));
  if (S.ment && (S.ment.list.length || S.ment.honor.length)) sl.push(() => showOv('mentions', mentionsHtml(S.ment, false) + dots()));
  sl.push(() => drawEnd('game', true));
  return sl;
}
const dots = () => `<div class="loopdots">${Array.from({ length: loopN }, (_, i) => `<i class="${i === LP.i % loopN ? 'on' : ''}"></i>`).join('')}</div>`;
function loopNext() {
  const sl = loopSlides(); loopN = sl.length;
  if (sl.length < 2) return; // ei vielä mitään näytettävää
  S.phase = 'loop'; sl[LP.i % sl.length](); S.phase = 'loop';
  LP.i++; LP.t = setTimeout(loopNext, LOOP_EACH * 1000);
}
function leaveLoop() { if (S.phase !== 'loop') return false; drawEnd('game'); return true; }
/* Levyn tahti (visFrame). --beat ja --pulse annetaan vain sykkiville elementeille: juurielementissä ne pakottivat selaimen laskemaan
   koko sivun tyylit ja piirtämään kaiken uudelleen joka ruudulla. Kun levy on kokonaan tulosten, äänestyksen tai baarin alla,
   se on piilossa (ei piirretä). VIS_MS: yli 60 hertsin näytöllä levy piirtyy joka toisella ruudulla. */
const VIS_MS = 12, OV_PEITTO = /\b(tally|intro|gvote|board|end|mentions|loop)\b/; // nämä näkymät ovat täysin peittäviä (alimpana --bg)
function tahti(el, k, v) { const n = el._t ??= {}; if (n[k] !== v) { n[k] = v; el.style.setProperty(k, v); } }
function levyNakyy() {
  if ($('game').classList.contains('hidden')) return false;
  const o = $('ov'), b = $('bar'), kokonaan = e => getComputedStyle(e).opacity === '1'; // tulo- ja poistumishäivytyksessä levy näkyy läpi
  const piiloon = !!(b?.classList.contains('show') && kokonaan(b)) || OV_PEITTO.test(o.className) && !o.classList.contains('hidden') && kokonaan(o);
  if (levyNakyy.p !== piiloon) $('cover').style.visibility = (levyNakyy.p = piiloon) ? 'hidden' : '';
  return !piiloon;
}
['--beat', '--pulse'].forEach(k => tahti($('discIn'), k, '0'));
function syke(beat, pulse) { // beat = levy ja paljastuvat vaihtoehdot, pulse = levyn kehä ja juoma-ajan numero
  const n = $('dtNum'), nakyy = levyNakyy(); if (n) tahti(n, '--pulse', nakyy ? '0' : pulse);
  if (!nakyy) return false;
  tahti($('discIn'), '--beat', beat); tahti($('discIn'), '--pulse', pulse); if ($('opts').querySelector('.revealing')) tahti($('opts'), '--beat', beat);
  return true;
}
function showOv(cls, html) { const o = $('ov'); o.className = cls; o.innerHTML = html; }
function hideOv() { const o = $('ov'); if (o.classList.contains('hidden')) return; o.classList.add('out'); setTimeout(() => { if (o.classList.contains('out')) { o.className = 'hidden'; o.innerHTML = ''; } }, 450); }
function toast(t) { $('toast').textContent = t; $('toast').classList.remove('hidden'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.add('hidden'), 3000); }
const rnd = a => a[Math.floor(Math.random() * a.length)];
// Viinasekoitus (tunnukset 27 ja 47–64, tai vapaa teksti "rommi vesi", "kossu ja maito") ei saa veden, maidon, kahvin tai limun tekstiä.
const SEKO_V = /kossu|koskenkorva|vodka|votka|viina|rommi|jallu|jekku|\bgini?|viski|whisk|konjak|kapu|bacardi|tequila/, SEKO_L = /vesi|vett|maito|kahvi|kokis|kola|cola|coca|coke|pepsi|fanta|jaffa|sprite|limu|limppari|mehu|energ|battery/, HOLITON = /alkoholiton|holiton|virgin|0[,.]0|nolla/;
function dkFind(d, id) {
  if (!d) return null;
  const s = String(d).toLowerCase(), i = DK.findIndex(e => e[0].test(s)), m = DK.findIndex(e => e[4]?.[1] === 'viina'); // m = sekoitusrivi
  const seko = !HOLITON.test(s) && (id === 27 || (id >= 47 && id <= 64) || (SEKO_V.test(s) && SEKO_L.test(s)));
  return DK[seko && (i < 0 || i > m) ? m : i] || null; // tarkempi oma rivi (kossuvissy, jallukola) saa jäädä
}
const dkOf = p => (!p.auto && dkFind(p.drinkName, p.drinkId)) || dkFind(p.drink?.[1], p.drinkId);
// !juoma-valinnat: muistissa (JuomaChat) + selaimessa kanavakohtaisesti 16 h, avaimena Twitchin pysyvä käyttäjä-id
function loadPicks() {
  const c = chanDb(db()).picks || {}, now = Date.now(), m = new Map(); drinkChoices.clear();
  for (const [id, p] of Object.entries(c)) if (p && p.d && now - p.t < 16 * 3600e3) { const x = BiisiSeats.matchDrink(p.d); drinkChoices.accept(id, '!juoma ' + p.d); m.set(id, { n: p.n, d: p.d, id: x.id, file: x.file, t: p.t }); }
  return m;
}
function drinkCmd(id, name, rest) {
  if (!PREFS.own) return; // asetus pois: komento kuitataan hiljaa, ei vaikuta mihinkään
  const now = Date.now(); if (now - (PICK_T.get(id) || 0) < 1500) return; PICK_T.set(id, now);
  rest = rest.replace(/\s+/g, ' ').trim(); S.picks ??= new Map();
  if (!rest) { const p = S.picks.get(id); return pickChip(p ? p.file : null, name, p ? `juomasi on ${p.d} · !juoma pois palauttaa automaattisen` : 'kirjoita !juoma ja juoman nimi, esim. !juoma lonkero'); }
  const x = db(), c = chanDb(x); c.picks ??= {};
  if (/^(?:pois|reset|auto)$/i.test(rest)) { drinkChoices.accept(id, '!juoma pois'); S.picks.delete(id); delete c.picks[id]; dbSave(x); return pickChip(null, name, 'oma juoma poistettu, peli valitsee juoman'); }
  drinkChoices.accept(id, '!juoma ' + rest);
  const m = BiisiSeats.matchDrink(rest), d = cap1(m.name);
  const P = { n: name, d, id: m.id, file: m.file, t: now };
  S.picks.set(id, P); c.picks[id] = P; dbSave(x); S.said?.delete(String(id).toLowerCase());
  if (Bar.visible() && !Bar.isPreview()) Bar.setDrink(id, d);
  pickChip(m.file, name, d + (m.reason === 'fallback' ? ' · tuntematon juoma, saat vesilasin 💧' : ''));
}
function setHostDrink(v) { // asetuksista: juontajan oma juoma (tyhjä = peli valitsee)
  v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 40); S.picks ??= new Map();
  const x = db(), c = chanDb(x); c.picks ??= {};
  if (!v) { drinkChoices.accept('__host', '!juoma pois'); S.picks.delete('__host'); delete c.picks.__host; }
  else { drinkChoices.accept('__host', '!juoma ' + v); const m = BiisiSeats.matchDrink(v); const P = { n: hostName(), d: cap1(m.name), id: m.id, file: m.file, t: Date.now() }; S.picks.set('__host', P); c.picks.__host = P; }
  dbSave(x);
}
function pickChip(file, name, text, ms = 6000, cls = '') { // kuva tulee aina tunnistuksen tiedostonimestä, ei koskaan chatin tekstistä
  let box = $('picks'); if (!box) { box = document.createElement('div'); box.id = 'picks'; document.body.append(box); }
  const inBar = Bar.visible(), tv = $('barTv').getBoundingClientRect(); box.dataset.at = inBar ? 'bar' : $('setup').classList.contains('hidden') ? 'game' : 'setup';
  if (inBar) box.style.setProperty('--pk-top', Math.round(tv.height ? tv.bottom + 14 : 24) + 'px');
  const el = document.createElement('div'); el.className = 'pick' + (cls ? ' ' + cls : '');
  if (file) { const im = new Image(); im.alt = ''; im.src = 'baari/' + file + '.webp'; el.append(im); } else { const s = document.createElement('span'); s.className = 'pk-ic'; s.innerHTML = ic('glass'); el.append(s); }
  const tx = document.createElement('div'), b = document.createElement('b'); b.textContent = name; tx.append(b, ' · ' + text); el.append(tx);
  box.prepend(el); while (box.children.length > 3) box.lastElementChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, ms);
}
const inGame = () => !$('game').classList.contains('hidden');
function drinkTip(title, text, ms = 11000) { if (!PREFS.own || !inGame()) return; S.lastTip = Date.now(); pickChip(null, title, text, ms, 'tip'); }
const joinNames = n => n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' ja ' + n[n.length - 1];
function noteNew(id, name) { // katsojan ensimmäinen viesti tässä pelissä: uusi pelaaja saa tervetulotoivotuksen ja !juoma-ohjeen
  if (!PREFS.own || !S.tipSeen || S.tipSeen.has(id) || !inGame()) return;
  S.tipSeen.add(id);
  const d = db(), c = chanDb(d), known = c.all[name] || c.seen?.[id]; (c.seen ??= {})[id] = 1; dbSave(d);
  if (known || S.picks?.has(id)) return;
  S.newbies.push(name); if (S.tipT) return;
  const wait = () => Math.max(0, (S.lastTip || 0) + 20000 - Date.now()) + 1500; // vähintään 20 s edellisestä vinkistä, uudet kootaan yhteen
  S.tipT = setTimeout(function tip() { if (['gvote', 'gdone', 'rvote'].includes(S.phase)) return S.tipT = setTimeout(tip, wait()); /* ei äänestyksen päälle */ S.tipT = null; const n = S.newbies.splice(0, 3), more = S.newbies.length; S.newbies = [];
    if (n.length) Nirmo.newPlayers(n);
    if (n.length) drinkTip('Tervetuloa ' + (more ? n.join(', ') + ' ja muut uudet' : joinNames(n)) + '!', 'valitse oma juomasi: ' + TIP_TXT.replace('kirjoita chattiin ', ''), 12000); }, wait());
}
function freeTip() { // vapaa hetki: muistutus, jos joku pelaaja juo vielä pelin valitsemaa juomaa
  if (!S.tipSeen || Date.now() - (S.lastTip || 0) < 45000) return;
  const free = [...S.tipSeen].filter(id => !S.picks?.has(id)).length;
  if (free) Nirmo.tip();
  if (free) drinkTip('Vinkki', 'oman juoman voi valita koska tahansa: ' + TIP_TXT.replace('kirjoita chattiin ', 'kirjoita '), 11000);
}
// erikoismaininnat: enintään yksi per pöytä, ensin oman juomansa kertoneet; kysymys harvoin, enintään yksi kierroksessa
function markSaid(p) { S.said.add(p.id); const st = S.dk?.get(p.u); if (st) { st.said = true; Bar.repaint(p.u); } }
function planSays() {
  if (!Bar.visible() || Bar.isPreview() || !['drinkers', 'drinkwarn', 'drinking'].includes(S.phase)) return;
  S.said ??= new Set(); S.qUsed ??= new Set(); S.sayFor = new Map();
  const dname = p => p.auto ? p.drinkName : cap1(p.drinkName);
  for (const tb of Bar.tables()) {
    const fresh = tb.filter(p => !S.said.has(p.id)), picked = fresh.filter(p => !p.auto);
    let p = null, line = '';
    if (picked.length && Math.random() < .85) { p = rnd(picked); const e = dkOf(p); line = p.unknown ? '{d}? Peli ei tunne tätä, joten lasissa on vettä 💧' : e ? rnd(e[2]) : '{d} – hyvä valinta! 🍻'; }
    else if (fresh.length && Math.random() < .35) { p = rnd(fresh); const e = dkFind(p.drink?.[1], p.drinkId); line = e ? rnd(e[2]) : ''; if (!line) p = null; }
    if (p) S.sayFor.set(p.id, { p, line: line.replaceAll('{d}', dname(p)) });
  }
  const canAsk = window.__ask ?? (S.qi - (S.lastAsk ?? -9) >= 2 && Math.random() < .3);
  if (canAsk) {
    const all = Bar.people().filter(x => !x.host), ment = [...S.sayFor.values()].map(v => v.p).filter(x => !x.host && !x.auto);
    const target = ment.length ? rnd(ment) : all.length ? rnd(all) : null;
    if (target) {
      const e = S.sayFor.has(target.id) ? dkOf(target) : null;
      const own = e && e[3] && !S.qUsed.has(e[3]) ? [e[3], e[4]] : null, gen = GENQ.filter(x => !S.qUsed.has(x[0]));
      const q = own || (gen.length ? rnd(gen) : null);
      if (q) {
        S.lastAsk = S.qi; S.qUsed.add(q[0]);
        S.ask = { u: target.u, id: target.id, name: target.name, q: q[0], o: q[1], line: S.sayFor.get(target.id)?.line || '', done: false };
        S.sayFor.delete(target.id); markSaid(target); Bar.focus(target.u);
        if (isTest() && target.u.startsWith('b_')) later(() => {
          if (S.ask?.u !== target.u) return;
          const o = q[1], a = o === 'num' ? String(1 + Math.floor(Math.random() * 10)) : Array.isArray(o) ? rnd(o) + (Math.random() < .5 ? '!' : ', ehdottomasti') : rnd(['Mirjalle!', 'Ei ollut mun päivä', 'Kari seuraavaksi', 'Darude – Sandstorm', 'Hyvä kysymys']);
          onChat(target.u, target.name, '!vastaa ' + a);
        }, 3500 + Math.random() * 4000);
      }
    }
  }
  for (const v of S.sayFor.values()) markSaid(v.p);
  showSay();
}
function showSay() { // näkyvän pöydän maininta + kierroksen kysymys samassa kortissa
  const box = $('pubSay'); if (!box || !Bar.visible() || Bar.isPreview()) return;
  const m = Bar.current().map(p => S.sayFor?.get(p.id)).find(Boolean), A2 = S.ask;
  const key = (m ? m.p.id : '') + '|' + (A2 ? A2.u + (A2.done ? 1 : 0) : '');
  if (box.dataset.k === key) return; box.dataset.k = key;
  const sec = (cls, head, line) => { const d = document.createElement('div'); d.className = 'sec ' + cls; const s = document.createElement('small'); s.textContent = head; const t = document.createElement('div'); t.className = 'say'; t.textContent = line; d.append(s, t); return d; };
  const parts = [];
  if (m) parts.push(sec('m', 'Erikoismaininta · ' + m.p.name, m.line));
  if (A2) {
    const d = sec('q', 'Kysymys · @' + A2.name, (A2.line ? A2.line + ' ' : '') + A2.q);
    if (!A2.done) { const h = document.createElement('span'); h.className = 'hint'; const b = document.createElement('b'); b.textContent = '!vastaa'; h.append(A2.name + ', vastaa chattiin: ', b, ' ja vastauksesi'); d.append(h); }
    else { const an = document.createElement('div'); an.className = 'ans'; const b = document.createElement('b'); b.textContent = A2.name + ':'; an.append(b, ' ' + A2.v); const r = document.createElement('div'); r.className = 'rep'; r.textContent = A2.r; d.append(an, r); d.querySelector('.say').style.fontSize = '15px'; }
    parts.push(d);
  }
  box.replaceChildren(...parts); box.className = parts.length ? '' : 'hidden';
  if (parts.length) try { box.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch {}
}
function askAnswer(u, name, v) {
  const A2 = S.ask;
  if (!A2 || !Bar.visible()) return;
  if (u !== A2.u) { if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone'].includes(S.phase)) feed(name, '!vastaa ' + v.slice(0, 60), `Kysymys oli osoitettu: ${A2.name} 😉`); return; }
  if (A2.done) return; A2.done = true;
  v = v.replace(/\s+/g, ' ').trim().slice(0, 80);
  const lv = v.toLowerCase(); let r = '';
  if (A2.o === 'num') { const mm = lv.match(/\d+/); const n = mm ? +mm[0] : NaN;
    r = isNaN(n) ? `Ei numeroa, mutta hyvä vastaus, ${name}!` : n > 10 ? `${n}/10? Asteikko ylittyi, ${name}! 😂` : n <= 3 ? `Vain ${n}/10? ${name} on kova kuin kivi 💪` : n <= 7 ? `${n}/10, kunnon suoritus, ${name}!` : `${n}/10! Se oli tunteella, ${name} 😵`; }
  else if (Array.isArray(A2.o)) { const hit = A2.o.filter(o => lv.includes(o));
    r = hit.length === 1 ? rnd([`Selvä valinta, ${name}! 👏`, `Hyvä valinta, ${name}. Chat, oletteko samaa mieltä?`, `Kirjattu illan pöytäkirjaan, ${name}.`]) : hit.length > 1 ? `Molemmat? Diplomaatti, ${name}! 😄` : `Yllättävä vastaus, ${name}! Peli arvostaa.`; }
  else r = rnd([`Hyvä vastaus, ${name}! 👏`, `Kirjattu, ${name}. Peli muistaa tämän.`, `${name} vastasi. Chat, oletteko samaa mieltä?`, `Rehellinen vastaus, ${name}. Arvostetaan.`]);
  A2.v = v; A2.r = r; Bar.focus(A2.u); showSay();
  (S.answers ??= []).push({ name, q: A2.q, v });
}

/* ---------- juontajan hiirivastaus (Ilari 2026-12-19): klikkaus = sama teksti chattiin juontajan nimellä ---------- */
if (window.JomaHiiri) {
  const ORD = { q: null, seq: [] }; // järjestyskysymys (Wiki-visa): klikkaa neljä kohtaa järjestyksessä, uusi klikkaus poistaa
  JomaHiiri.on('#opts .opt', el => {
    if (el.classList.contains('locked')) return null;
    const i = JomaHiiri.idx(el); if (i < 0 || i > 3) return null;
    if (S.q?.kind !== 'order') return 'abcd'[i];
    if (ORD.q !== S.q) { ORD.q = S.q; ORD.seq = []; }
    if (S.host != null && S.host !== false) return true;
    const k = ORD.seq.indexOf(i); if (k >= 0) ORD.seq.splice(k, 1); else ORD.seq.push(i);
    if (ORD.seq.length < (S.q.items?.length || 4)) { $('lock').textContent = `Juontajan järjestys: ${ORD.seq.length}/${S.q.items?.length || 4} klikattu`; return true; }
    const t = ORD.seq.map(x => 'abcd'[x]).join(''); ORD.seq = []; return t;
  });
}
