'use strict';
/* Labyrintti: 3-tulos-ja-juomat.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- tulos ja juojat ---------- */
function verdict() {
  S.phase = 'verdict'; S.vt = S.vaiheT = performance.now(); const R = S.R, c = R.correct, A = [...S.ans.values()], viive = streamDelay(), wrong = A.filter(a => a.pick !== c), mul = R.final ? 2 : 1;
  // siirtyvissä seinissä vasta viimeinen asento ratkaisee, joten nopeus lasketaan siitä
  const alku = avausS(R); // muistikierroksella siitä, kun kysymys näkyy
  for (const a of A) a.te = Math.max(0, JomaPisteet.aika(a.t, a.host, viive) - alku);
  const right = A.filter(a => a.pick === c).sort((a, b) => a.te - b.te || a.t - b.t);
  document.querySelectorAll('#groups .grp').forEach(g => { const i = g.dataset.i; g.classList.add(i === String(c) ? 'win' : 'lose'); });
  const rows = [], D = [];
  for (const a of A) {
    const p = S.players.get(a.user), ok = a.pick === c, pts = ok ? (100 + Math.round(50 * JomaPisteet.nopeus(a.te, TIME - alku))) * mul : 0;
    p.pts += pts; if (ok) { p.ok++; p.streak++; p.best = Math.max(p.best, p.streak); } else { p.bad++; p.streak = 0; D.push({ user: a.user, name: a.name, pick: a.pick, n: mul, host: a.host, why: 'vastasi ' + LET[a.pick] }); }
    rows.push({ name: a.name, p: pts, d: 0, a: 1, c: ok ? 1 : 0, user: a.user });
  }
  for (const p of S.miss || []) { p.streak = 0; D.push({ user: p.user, name: p.name, pick: -1, n: mul, host: p.host, why: 'ei ehtinyt' }); rows.push({ name: p.name, p: 0, d: 0, a: 0, c: 0, user: p.user }); }
  // juontajan bonusjuoma: juontaja oikein ja alle viidennes katsojista oikein → yksi väärin vastannut katsoja saa lisäjuoman
  const viewers = A.filter(a => !a.host), vr = viewers.filter(a => a.pick === c).length, hostOk = A.some(a => a.host && a.pick === c); let bonus = null;
  if (hostOk && viewers.length >= 3 && vr / viewers.length < .2) { const pool = D.filter(d => !d.host && d.pick >= 0); if (pool.length) { bonus = pick(pool); bonus.n++; bonus.bonus = true; } }
  for (const d of D) { // huikat kerätään, ja ne juodaan yhdessä juomatauolla (kuten Hinta oikein -pelissä)
    const o = S.owe.get(d.user) || { user: d.user, n: 0 }; o.n += d.n; o.name = d.name; o.host = d.host; S.owe.set(d.user, o);
  }
  const putki = putket(right), vs = vsKierros(A, c);
  record(rows); window.JomaKooste?.kierros(rows, `${TYPES[R.kind]?.n || 'Labyrintti'} · kierros ${S.round + 1}`, A.find(a => a.host)?.name);
  S.lowStreak = A.length >= 3 && right.length / A.length < .2 ? S.lowStreak + 1 : 0;
  const fast = right[0], ty = R.kind, info = ty === 'shortest' ? ` Matka ${R.routes[c].val}.` : ty === 'race' ? ` Aika ${R.routes[c].val}.` : ty === 'coins' ? ` Saalis ${R.routes[c].val} kpl.` : '';
  const v = $('verdict'); v.classList.remove('hidden');
  v.innerHTML = `<div class="big">Oikea vastaus: ${LET[c]}</div>${info ? `<div>${info}</div>` : ''}<div>Oikein <b>${right.length}/${A.length}</b>${fast ? ` · nopein <b>${esc(fast.name)}</b> ${fast.te < .05 ? 'heti' : fi(fast.te) + '\u00a0s'}` : ''}</div>` +
    `<div>${D.length ? `${R.final ? 'Kaksi huikkaa' : 'Huikan'} ${D.length > 1 ? 'keräävät' : 'kerää'} <b>${D.length}</b>` : A.length ? 'Kukaan ei kerää huikkaa!' : 'Kukaan ei vastannut.'}</div>${bonus ? `<div class="bonus">🎁 Juontajan bonushuikka: ${esc(bonus.name)}</div>` : ''}${putki}${vs}`;
  fitGroups();
  nextBtn(isBreak() ? 'Juomatauko' : S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros', isBreak() || S.round >= ROUNDS - 1 ? 7000 : 5500); // JOUHEVA
}

/* ---------- juomatauko: kerätyt huikat juodaan yhdessä 5., 10. ja 15. kierroksen jälkeen ---------- */
const isBreak = () => BREAKS.includes(S.round) && S.owe.size > 0;
/* kuvallinen baaripöytä: sama Baari-70-pöytä kuin Biisivisassa (js/yhteiset/baaripoyta.js); oma !juoma lasissa, muille kiertävät juomat */
let pub = null;
function drawSeats(anim, onShown) {
  pub ??= JomaBaari.create($('seats'), { bare: true });
  const picks = Picks.all(), people = S.drinkers.map(d => ({ id: d.user, name: d.name, why: d.why, done: d.done, f: d.f, host: d.host, n: d.n,
    token: '🍺', tokBg: '#7b869c', drink: Picks.find(d.user, picks)?.d || '' }));
  if (anim) pub.set(people, { round: S.round, onShown }); else pub.update(people);
}
function feed(html, rec) { const d = document.createElement('div'); if (rec) d.className = 'rec'; d.innerHTML = html; $('feed').append(d); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
function toBar() {
  S.phase = 'bar'; sabOsa(BREAKS.indexOf(S.round) + 1); show('bar'); $('feed').innerHTML = ''; $('clock').classList.add('hidden'); S.drinkStart = 0; $('count').textContent = ''; drawSabo();
  S.drinkers = [...S.owe.values()].sort((a, b) => b.n - a.n).map(o => ({ ...o, why: o.n > 1 ? `${o.n} huikkaa` : '1 huikka' })); S.owe = new Map();
  for (const d of S.drinkers) { const p = S.players.get(d.user); if (p) p.drinks += d.n; }
  record(S.drinkers.map(d => ({ name: d.name, p: 0, d: d.n, a: 0, c: 0 })));
  $('barKick').textContent = S.round >= ROUNDS - 1 ? 'Viimeinen juomatauko' : `Juomatauko · ${S.round + 1}/${ROUNDS} kierrosta takana`;
  $('barTitle').textContent = 'Eksyneet juovat';
  $('allok').classList.add('hidden');
  nextBtn(S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros');
  // juominen (ja !juotu-kuittaukset) alkaa vasta, kun kaikki pöydät on esitelty: sitten lähtölaskenta 3-2-1-KIPPIS!
  $('barSub').innerHTML = 'Jokainen ottaa keräämänsä huikat · juominen alkaa lähtölaskennan jälkeen';
  const tok = S.barTok = (S.barTok || 0) + 1;
  drawSeats(true, () => { if (S.phase !== 'bar' || S.barTok !== tok) return; $('barSub').innerHTML = 'Kirjoita chattiin <code>!juotu</code>, kun huikat on otettu'; count(); });
  const steps = JomaBaari.LASKU;
  const count = () => steps.forEach((s, i) => later(() => { const c = $('count'); c.textContent = s; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); if (i === JomaBaari.VALMIS) { S.drinkStart = performance.now(); $('clock').classList.remove('hidden'); clock(); } }, i * 1000));
}
function clock() { if (S.phase !== 'bar' || !S.drinkStart) return; if (S.drinkers.every(d => d.done)) return; const k = $('clock'), t = JomaBaari.jaljella((performance.now() - S.drinkStart) / 1000 * SP); if (k.textContent !== t) k.textContent = t; requestAnimationFrame(clock); }
setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s KIPPIS!-merkin jälkeen (ei aikaa, ei ennätystä)
  if (S.phase !== 'bar' || !S.drinkStart || performance.now() - S.drinkStart < 2000 / SP || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); feed(`🍻 <b>${esc(d.name)}</b>: etuajassa tullut kuittaus merkitty juoduksi`); } });
  drawSeats(false); if (S.drinkers.every(x => x.done)) feed('✅ Kaikki huikat otettu. Hyvin juotu!');
}, 400);
function drank(user) {
  const d = S.drinkers.find(x => x.user === user && !x.done); if (!d) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');
  if (S.phase !== 'bar') return JNO('ei juomisvaihe nyt (' + S.phase + ')');
  if (!S.drinkStart || performance.now() - S.drinkStart < 2000 / SP) { // ennen KIPPIS!-merkkiä: kuittaus odottaa, ei hukata
    if (d.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua');
    d.pend = true; JOK('kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa');
    return feed(`⏳ <b>${esc(d.name)}</b>: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu.`);
  }
  d.done = true; d.f = Math.round((performance.now() - S.drinkStart) / 100) / 10; JOK('juomakuittaus ✓ aika ' + d.f + ' s');
  const rec = recordKip(d.name, d.f); if (d.f < S.fastest.f) S.fastest = { name: d.name, f: d.f };
  feed(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}<b>${esc(d.name)}</b> joi ${fi(d.f)} sekunnissa`, rec);
  drawSeats(false);
  if (S.drinkers.every(x => x.done)) feed('✅ Kaikki huikat otettu. Hyvin juotu!');
}

/* ---------- loppu: erityismaininnat ja kaikkien aikojen listat ---------- */
let spotT = 0;
function toEnd() {
  S.phase = 'end'; vsLoppu(); show('end'); nextBtn('Uusi peli'); $('roundTag').textContent = '';
  const P = [...S.players.values()], top = (f, min = 1) => { const s = P.filter(p => f(p) >= min).sort((a, b) => f(b) - f(a)); return s[0]; };
  const best = top(p => p.pts), drunk = top(p => p.drinks), streak = top(p => p.best, 2), lost = top(p => p.bad, 2);
  const aw = [['🧭', 'Paras suunnistaja', best && best.name, best && `${best.pts} pistettä · ${best.ok} oikein`], ['🍺', 'Eniten juonut', drunk && drunk.name, drunk && `${drunk.drinks} ${drunk.drinks > 1 ? 'huikkaa' : 'huikka'}`], ['⚡', 'Nopein juoja', S.fastest.name, S.fastest.name && `${fi(S.fastest.f)} sekuntia`], ['🔥', 'Pisin putki', streak && streak.name, streak && `${streak.best} oikein peräkkäin`], ['🌀', 'Eksynein', lost && lost.name, lost && `${lost.bad} kertaa harhassa`]].filter(a => a[2]).slice(0, 4);
  $('awards').innerHTML = aw.length ? aw.map((a, i) => `<div class="card award" style="animation-delay:${i * .15}s"><div class="ic">${a[0]}</div><h3>${a[1]}</h3><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>`).join('') : '<div class="card award" style="grid-column:1/-1"><b>Kukaan ei vastannut tällä kertaa</b></div>';
  const c = db()[chKey()] || {}, list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  const game = P.filter(p => p.pts).sort((a, b) => b.pts - a.pts).slice(0, 8);
  const all = Object.entries(c.games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 8);
  const drinks = Object.entries(c.all || {}).filter(([, v]) => v.d).sort((a, b) => b[1].d - a[1].d).slice(0, 4), fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 4);
  $('boards').innerHTML = `<div class="card board"><h3>Tämän pelin suunnistajat</h3>${list(game, (p, i) => `<li>${esc(p.name)} <b>${JomaNum.html(p.pts, { vari: i ? 'neon' : 'kulta', koko: '1.3em', efekti: i ? 'pomppu' : 'pomppu hehku', viive: .2 + i * .1 })}</b></li>`, 'Ei pisteitä.')}</div>` +
    `<div class="card board"><h3>Labyrintin kaikkien aikojen tietäjät</h3>${list(all, ([n, v], i) => `<li>${esc(n)} <b>${JomaNum.html(v.p, { vari: i ? 'neon' : 'kulta', koko: '1.3em' })}</b></li>`, 'Ei vielä tuloksia.')}</div>` +
    `<div class="card board"><h3>Nopeimmat juojat · kaikki pelit</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${fi(v.f)} s</b></li>`, 'Ei vielä aikoja.')}<h3 style="margin-top:12px">Eniten juoneet · kaikki pelit</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${JomaNum.html(v.d, { vari: 'punainen', koko: '1.3em' })}</b></li>`, 'Ei vielä juomia.')}</div>`;
  let k = 0; clearInterval(spotT); const B = [...document.querySelectorAll('#boards .board')]; /* ei aulan #lobbyTop-listaa (sai muuten kultareunuksen aulaan) */ const spot = () => B.forEach((b, i) => b.classList.toggle('spot', i === k % B.length)); spot();
  spotT = setInterval(() => { if (S.phase !== 'end') return clearInterval(spotT); k++; spot(); }, 9000); // taustakierto, jos peli jää auki
  window.JomaKooste?.valmis({ kanava: S.channel, // illan kooste -kortti
    voittaja: best ? { n: best.name, v: `${best.pts} pistettä`, s: `${best.ok}/${ROUNDS} oikein` } : null, top: game.slice(1, 3).map(p => ({ n: p.name, v: p.pts + ' p' })),
    palkinnot: aw.filter(a => a[1] !== 'Paras suunnistaja').map(a => ({ ic: a[0], t: a[1], n: a[2], s: a[3] })),
    luvut: [[S.round, 'labyrinttia'], [P.filter(p => p.ok || p.bad).length, 'pelaajaa'], [P.reduce((s, p) => s + (p.drinks || 0), 0), 'huikkaa'], [S.fastest.name ? fi(S.fastest.f) + ' s' : '', 'nopein kippis']] });
}

/* ---------- juontaja ---------- */
function advance() {
  clearTimeout(autoT);
  switch (S.phase) {
    case 'lobby': startGame(); break;
    case 'verdict': if (isBreak()) toBar(); else nextRound(); break;
    case 'bar': nextRound(); break;
    case 'end': toLobby(); break;
  }
}
// juontajan painallus: tuplapainallus ei saa ohittaa juuri alkanutta juomataukoa eikä pyyhkiä lopputuloksia
function painallus() { if (performance.now() - S.vaiheT > (S.phase === 'end' ? 3000 : 600)) advance(); }
$('next').onclick = painallus;
let armed = ''; const arm = (k, l, ms) => { if (armed === k) return; nextBtn(l, ms); armed = k; };
setInterval(() => { // JOUHEVA: juomatauko jatkuu itsestään, kun kaikki ovat juoneet tai aika loppui
  if (S.phase !== 'bar') { armed = ''; return; }
  const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava kierros';
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
  if (performance.now() - S.drinkStart >= JomaBaari.AIKA * 1000 / SP) arm(k + 't', lbl, JomaBaari.jatko()); // aika täynnä: viimeiset kuittaukset ehtivät vielä striimin viiveellä
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'range' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (S.phase === 'connect' && e.target.closest?.('input,select,button,textarea')) return; // välilyönti muuttaa asetusta tai painaa nappia, ei yhdistä
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else painallus(); return; }
  // juontaja vastaa näppäimillä 1–4 (myös 5–8 tai A–D); vastaus kirjautuu kanavan omalla nimellä kuten chatista
  if (S.phase === 'play' && !e.repeat && S.channel && kysymysAuki()) {
    const np = /^Numpad([1-8])$/.exec(e.code || ''), k = np ? np[1] : e.key.toLowerCase(), n = /^[1-8]$/.test(k) ? (+k - 1) % 4 : k.length === 1 ? 'abcd'.indexOf(k) : -1;
    if (n >= 0) { e.preventDefault(); answer(S.channel, S.seen.get(S.channel) || S.channel, n); }
  }
});
if (TEST) window.LB = { chat: (u, t, id) => onChat(u.toLowerCase(), u, t, id || ''), S, V, advance, connect, TYPES, THEMES, toBar };
/* Valikkonappi: kesken olevasta pelistä varmistus, viimeksi käytetty kanava valmiiksi kenttään */
if (window.JomaNav) {
  JomaNav.busy = () => !['connect', 'lobby', 'end'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (TEST && QS.get('kanava')) { $('channel').value = QS.get('kanava'); }
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect }; // vain ?debug: chat-lokin testit

/* juontajan hiirivastaus (Ilari 2026-12-19): klikkaa reitin kirjainta (kartalla tai vastausohjeessa) = sama kirjain chattiin */
if (window.JomaHiiri) {
  JomaHiiri.on('#keys > div', el => 'abcd'[JomaHiiri.idx(el)] || null);
  JomaHiiri.on('#cv', (el, e) => {
    if (!V.R || !V.badge) return null;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) * el.width / r.width, y = (e.clientY - r.top) * el.height / r.height;
    if (V.R.mode === 'mirror' && V.mr) { const i = V.mr.opt.findIndex(o => x >= o.x && x <= o.x + o.s && y >= o.y && y <= o.y + o.s); if (i >= 0) return 'abcd'[i]; }
    if (V.R.mode === 'ice') { const i = V.cards.findIndex(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h); return i >= 0 ? 'abcd'[i] : null; }
    let best = -1, bd = Infinity; V.badge.forEach((b, i) => { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = i; } });
    return best >= 0 && bd <= V.br * 1.8 ? 'abcd'[best] : null;
  });
}
/* !valitus-kaksintaistelu odottaa, kunnes kartta on ratkaistu ja lasit tyhjät (tai juoma-aika ohi); tuloskin ehtii näkyä 4 s */
if (window.JomaDuel) JomaDuel.esta = () => ['intro', 'play', 'grace', 'tally', 'reveal'].includes(S.phase) || S.phase === 'verdict' && performance.now() - S.vt < 4000 / SP
  || S.phase === 'bar' && !(S.drinkStart && ((S.drinkers || []).every(d => d.done) || performance.now() - S.drinkStart > JomaBaari.AIKA * 1000 / SP));
