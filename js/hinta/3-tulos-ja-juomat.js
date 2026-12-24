'use strict';
/* Hinta oikein: 3-tulos-ja-juomat.js — pisteet, kauimmas arvanneiden huikat, juomatauot, tulostaulu ja juontajan näppäimet. */

/* ---------- tulos: pisteet ja huikat ---------- */
function verdict() {
  S.phase = 'result'; const I = S.item, c = I.correct, A = [...S.ans.values()], d = streamDelay(), rows = [];
  const right = A.filter(a => a.pick === c); for (const a of A) a.te = JomaPisteet.aika(a.t, a.host, d);
  right.sort((a, b) => a.te - b.te || a.t - b.t);
  for (const a of A) {
    const p = S.players.get(a.user), ok = a.pick === c, te = a.te, pts = ok ? JomaPisteet.laske({ t: a.t, host: a.host, viive: d, ikkuna: TIME, perus: 200, lisa: 100 }) : 0;
    a.pts = pts; p.pts += pts;
    if (ok) { p.ok++; p.streak++; p.best = Math.max(p.best, p.streak); p.fastest = Math.min(p.fastest, te); } else { p.bad++; p.streak = 0; }
    rows.push({ name: a.name, p: pts, d: 0, a: 1, c: ok ? 1 : 0 });
  }
  record(rows); window.JomaKooste?.kierros(rows, `${I.name} ${fmtP(I.price, I.int)}`);
  // kauimmas arvanneet: väärä vaihtoehto, joka on suhteessa kauimpana oikeasta hinnasta ja jota joku valitsi
  const dist = I.dist || (i => Math.abs(Math.log(I.opts[i] / I.price))), cand = [0, 1, 2, 3].filter(i => i !== c && dist(i) >= 0 && S.round < ROUNDS - 1 && A.some(a => a.pick === i)); // I.dist: erikoiskierrokset; viimeisessä tuotteessa huikat ratkaisee ottelu chat vastaan juontaja
  const far = cand.length ? cand.reduce((x, y) => dist(y) > dist(x) ? y : x) : -1, farA = A.filter(a => a.pick === far);
  for (const a of farA) { const o = S.owe.get(a.user) || { user: a.user, name: a.name, host: a.host, n: 0 }; o.n++; o.pick = far; o.name = a.name; S.owe.set(a.user, o); S.players.get(a.user).far++; }
  S.kauimpana = new Set(farA.map(a => a.user)); const valta = valtaTulos(A, right);
  document.querySelectorAll('#opts .opt').forEach(o => { const i = +o.dataset.i; o.classList.add(i === c ? 'right' : 'wrong'); if (i === far) { o.classList.add('far'); o.querySelector('.wt').insertAdjacentHTML('beforeend', `<span class="tag">${I.farTag || 'KAUIMPANA'}</span>`); } });
  document.querySelectorAll('#groups .grp').forEach(g => g.classList.add(+g.dataset.i === c ? 'win' : 'lose'));
  $('fast').innerHTML = right.length ? '<h3 style="margin:6px 0 2px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--mute)">Nopeimmat oikein</h3>' + right.slice(0, 3).map((a, k) => `<div style="animation-delay:${k * .15}s">${['🥇', '🥈', '🥉'][k]} <span class="fn">${esc(a.name)}</span> <small>${fi(a.te)} s</small><b>${JomaNum.html('+' + a.pts, { vari: k ? 'neon' : 'kulta', koko: '1.25em', efekti: k ? 'pomppu' : 'pomppu hehku', viive: .2 + k * .15 })}</b></div>`).join('') : '';
  const v = $('verdict'); v.classList.remove('hidden');
  if (right[0]) JomaNum.lenna('+' + right[0].pts, { el: $('fast') }, { vari: 'kulta' }); // nopeimman pisteet lentävät
  v.innerHTML = `<div class="big">${I.teksti ? `Oikein: ${LET[c]}` : `Oikea hinta: ${fmtP(I.price, I.int)}`}</div><div>Oikein <b>${right.length}/${A.length}</b>${right[0] ? ` · nopein <b>${esc(right[0].name)}</b>` : ''}</div>` +
    `<div>${far >= 0 ? `🍺 ${I.farT ? I.farT(far) : `Kauimpana ${LET[far]} (${fmtP(I.opts[far], I.int)})`}: <b>${farA.slice(0, farA.length > 6 ? 5 : 6).map(a => esc(a.name)).join(', ')}${farA.length > 6 ? ` +${farA.length - 5} muuta` : ''}</b> ${farA.length > 1 ? 'keräävät' : 'kerää'} huikan` : !A.length ? 'Kukaan ei vastannut.' : right.length === A.length ? 'Kaikki osuivat oikeaan, kukaan ei kerää huikkaa!' : S.round < ROUNDS - 1 ? 'Kukaan ei kerää huikkaa.' : esc(otteluTeksti())}</div>${valta}`;
  fitGroups();
  later(countdown, 2600);
  nextBtn(isBreak() ? 'Juomatauko' : S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava tuote');
}
const isBreak = () => BREAKS.includes(S.round) && S.owe.size > 0;
function countdown() { // 5 s ajastin ennen seuraavaa tuotetta (välilyönti ohittaa)
  if (S.phase !== 'result') return;
  const el = $('nextIn'), lbl = isBreak() ? 'Juomatauko' : S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava tuote';
  el.classList.remove('hidden');
  for (let k = 0; k <= NEXT_IN; k++) later(() => { if (S.phase !== 'result') return; el.innerHTML = `${lbl}<b>${NEXT_IN - k}</b>`; if (k >= NEXT_IN) afterItem(); }, k * 1000);
}
function afterItem() {
  clearTimers(); $('nextIn').classList.add('hidden');
  if (isBreak()) return toBar();
  if (BREAKS.includes(S.round) && S.round < ROUNDS - 1) toast('Juomatauko: kukaan ei kerännyt huikkia 🎉', 3500);
  nextRound();
}

/* ---------- juomatauko: kerätyt huikat juodaan yhdessä ---------- */
let pub = null;
function drawSeats(anim, onShown) {
  pub ??= JomaBaari.create($('seats'), { bare: true });
  const people = S.drinkers.map(d => ({ id: d.user, name: d.name, why: d.why, done: d.done, f: d.f, host: d.host, n: d.n,
    token: d.pick >= 0 ? LET[d.pick] : '🍺', tokBg: d.pick >= 0 ? OPT[d.pick] : '#7b869c', drink: Picks.find(d.user)?.d || '' }));
  if (anim) pub.set(people, { round: S.round, onShown }); else pub.update(people);
}
function feed(html, rec) { const d = document.createElement('div'); if (rec) d.className = 'rec'; d.innerHTML = html; $('feed').append(d); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
function toBar() {
  S.phase = 'bar'; show('bar'); $('feed').innerHTML = ''; $('clock').classList.add('hidden'); S.drinkStart = 0; $('count').textContent = '';
  S.drinkers = [...S.owe.values()].map(o => ({ user: o.user, name: o.name, n: o.n, host: o.host, pick: o.pick, why: o.n > 1 ? `${o.n} huikkaa` : '1 huikka' }));
  S.owe = new Map();
  for (const d of S.drinkers) { const p = S.players.get(d.user); if (p) p.drinks += d.n; }
  record(S.drinkers.map(d => ({ name: d.name, p: 0, d: d.n, a: 0, c: 0 })));
  const last = S.round >= ROUNDS - 1;
  $('barKick').textContent = last ? 'Viimeinen juomatauko' : `Juomatauko · ${S.round + 1}/${ROUNDS} tuotetta takana`;
  $('barTitle').textContent = 'Kerätyt huikat juodaan'; if (last && otteluTeksti()) $('barKick').textContent += ` · ${otteluTeksti()}`;
  $('allok').classList.add('hidden');
  nextBtn(last ? 'Tulokset' : 'Seuraava tuote');
  $('barSub').innerHTML = 'Jokainen ottaa keräämänsä huikat · juominen alkaa lähtölaskennan jälkeen';
  const tok = S.barTok = (S.barTok || 0) + 1;
  drawSeats(true, () => { if (S.phase !== 'bar' || S.barTok !== tok) return; $('barSub').innerHTML = 'Kirjoita chattiin <code>!juotu</code>, kun huikat on otettu'; count(); });
  const count = () => JomaBaari.LASKU.forEach((s, i) => later(() => { const c = $('count'); c.textContent = s; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); if (i === JomaBaari.VALMIS) { S.drinkStart = performance.now(); $('clock').classList.remove('hidden'); clock(); } }, i * 1000));
}
function clock() { if (S.phase !== 'bar' || !S.drinkStart) return; if (S.drinkers.every(d => d.done)) return; $('clock').textContent = JomaBaari.jaljella((performance.now() - S.drinkStart) / 1000 * SP); requestAnimationFrame(clock); }
setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s KIPPIS!-merkin jälkeen (ei aikaa, ei ennätystä)
  if (S.phase !== 'bar' || !S.drinkStart || performance.now() - S.drinkStart < 2000 / SP || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); feed(`🍻 <b>${esc(d.name)}</b>: etuajassa tullut kuittaus merkitty juoduksi`); } });
  drawSeats(false); if (S.drinkers.every(x => x.done)) feed('✅ Kaikki huikat otettu. Hyvin juotu!');
}, 400);
function drank(user) {
  const d = (S.drinkers || []).find(x => x.user === user && !x.done); if (!d) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');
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
  if (S.drinkers.every(x => x.done)) feed('✅ Kaikki huikat otettu. Hyvin juotu!');
}

/* ---------- loppu: voittaja, tulostaulu, erityismaininnat ---------- */
let spotT = 0;
function toEnd() {
  clearTimers(); S.phase = 'end'; $('endKick').textContent = ['Peli päättyi', otteluTeksti()].filter(Boolean).join(' · '); JomaVastakkain.piiloon(); show('end'); nextBtn('Uusi peli'); $('roundTag').textContent = '';
  const P = [...S.players.values()].sort((a, b) => b.pts - a.pts || b.ok - a.ok), w = P[0];
  $('winner').innerHTML = w && w.pts ? `<div class="cup">${ico('pokaali')}${ico('jalusta', 'ped')}</div><div><small>Voittaja</small><b>${esc(w.name)}</b><span>${JomaNum.html(w.pts, { vari: 'kulta', koko: '1.5em', efekti: 'sisaan hehku' })} pistettä · ${w.ok}/${S.hist.length} oikein</span></div>` : `<div class="cup">${ico('hintalappu')}</div><div><small>Peli päättyi</small><b>Kukaan ei saanut pisteitä</b></div>`;
  $('yllatysPaikka').innerHTML = yllatysKortti();
  const top = (f, min = 1, low) => P.filter(p => f(p) >= min && f(p) < Infinity).sort((a, b) => low ? f(a) - f(b) : f(b) - f(a))[0];
  const fastP = P.filter(p => p.fastest < Infinity).sort((a, b) => a.fastest - b.fastest)[0], drunk = top(p => p.drinks), streak = top(p => p.best, 2), far = top(p => p.far, 2);
  const aw = [['⚡', 'Nopein oikea arvaus', fastP && fastP.name, fastP && `${fi(fastP.fastest)} sekunnissa`], ['🔥', 'Pisin putki', streak && streak.name, streak && `${streak.best} oikein peräkkäin`], ['🍺', 'Eniten huikkia', drunk && drunk.name, drunk && `${drunk.drinks} huikkaa`], ['🥇', 'Nopein party drinker', S.fastest.name, S.fastest.name && `${fi(S.fastest.f)} sekuntia`], ['💸', 'Hinnat hukassa', far && far.name, far && `${far.far} kertaa kauimpana`]].filter(a => a[2]).slice(0, 4);
  $('awards').innerHTML = aw.map((a, i) => `<div class="card award" style="animation-delay:${i * .15}s"><div class="ic">${a[0]}</div><h3>${a[1]}</h3><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>`).join('');
  const c = db()[chKey()] || {}, list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  const all = Object.entries(c.games?.[GAME_ID]?.all || {}).filter(([, v]) => v.p).sort((a, b) => b[1].p - a[1].p).slice(0, 8);
  const drinks = Object.entries(c.all || {}).filter(([, v]) => v.d).sort((a, b) => b[1].d - a[1].d).slice(0, 4), fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 4);
  $('boards').innerHTML = `<div class="card board res spot"><h3>Tulostaulu</h3>${list(P.filter(p => p.pts || p.ok || p.bad).slice(0, 10), (p, i) => `<li class="${i ? '' : 'me1'}"><span class="nm">${esc(p.name)}</span><span>${p.ok} oikein</span> <b>${JomaNum.html(p.pts, { vari: i ? 'neon' : 'kulta', koko: '1.2em', efekti: i ? '' : 'hehku' })}</b></li>`, 'Ei vastauksia.')}</div>` +
    `<div class="card board"><h3>Kaikkien aikojen hinta-asiantuntijat</h3>${list(all, ([n, v]) => `<li><span class="nm">${esc(n)}</span> <b>${JomaNum.html(v.p, { koko: '1.2em' })}</b></li>`, 'Ei vielä tuloksia.')}</div>` +
    `<div class="card board prods"><h3>Tämän pelin tuotteet</h3><ol>${S.hist.map(h => `<li><span class="nm">${CATS[h.cat].e} ${esc(h.name)}</span> <b>${fmtP(h.price)}</b></li>`).join('')}</ol></div>` +
    `<div class="card board"><h3>Nopeimmat juojat · kaikki pelit</h3>${list(fast, ([n, v]) => `<li><span class="nm">${esc(n)}</span> <b>${fi(v.f)} s</b></li>`, 'Ei vielä aikoja.')}<h3 style="margin-top:12px">Eniten juoneet · kaikki pelit</h3>${list(drinks, ([n, v]) => `<li><span class="nm">${esc(n)}</span> <b>${JomaNum.html(v.d, { vari: 'punainen', koko: '1.2em' })}</b></li>`, 'Ei vielä juomia.')}</div>`;
  let k = 0; clearInterval(spotT); const B = [...document.querySelectorAll('.board')]; const spot = () => B.forEach((b, i) => b.classList.toggle('spot', i === k % B.length)); spot();
  spotT = setInterval(() => { if (S.phase !== 'end') return clearInterval(spotT); k++; spot(); }, 9000); // taustakierto, jos peli jää auki
  const sc = P.filter(p => p.pts); window.JomaKooste?.valmis({ kanava: S.channel, // illan kooste -kortti
    voittaja: w && w.pts ? { n: w.name, v: `${w.pts} pistettä`, s: `${w.ok}/${S.hist.length} oikein` } : null, top: sc.slice(1, 3).map(p => ({ n: p.name, v: p.pts + ' p' })),
    palkinnot: aw.map(a => ({ ic: a[0], t: a[1], n: a[2], s: a[3] })),
    luvut: [[S.hist.length, 'tuotetta'], [P.filter(p => p.pts || p.ok || p.bad).length, 'pelaajaa'], [P.reduce((s, p) => s + (p.drinks || 0), 0), 'huikkaa'], [S.fastest.name ? fi(S.fastest.f) + ' s' : '', 'nopein kippis']] });
}

/* ---------- juontaja ---------- */
function advance() {
  clearTimeout(autoT);
  switch (S.phase) {
    case 'lobby': startGame(); break;
    case 'catvote': S.phase = 'catgrace'; $('ring').classList.add('off'); endCatVote(); break;
    case 'result': afterItem(); break;
    case 'bar': if (S.round >= ROUNDS - 1) toEnd(); else nextRound(); break;
    case 'end': toLobby(); break;
  }
}
$('next').onclick = advance;
let armed = ''; const arm = (k, l, ms) => { if (armed === k) return; nextBtn(l, ms); armed = k; };
setInterval(() => { // juomatauko jatkuu itsestään, kun kaikki ovat juoneet (tai juoma-aika on täynnä)
  if (S.phase !== 'bar') { armed = ''; return; }
  const L = S.drinkers || [], k = 'b' + S.barTok, lbl = S.round >= ROUNDS - 1 ? 'Tulokset' : 'Seuraava tuote';
  if (!S.drinkStart) return;
  if (L.every(d => d.done)) return arm(k + 'ok', lbl, 4000);
  if (performance.now() - S.drinkStart >= JomaBaari.AIKA * 1000 / SP) arm(k + 't', lbl, JomaBaari.jatko()); // aika täynnä: viimeiset kuittaukset ehtivät vielä striimin viiveellä
}, 500);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'range' || e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else advance(); return; }
  // juontaja vastaa näppäimillä 1–4 (myös 5–8 tai A–D); vastaus kirjautuu kanavan nimellä kuten chatista
  if (S.phase === 'catvote' && !e.repeat && S.channel) { // kategoriaääni näppäimillä 1–7
    const np = /^Numpad([1-9])$/.exec(e.code || ''), k = np ? np[1] : e.key, n = /^[1-9]$/.test(k) ? +k - 1 : -1;
    if (n < 0 || n >= S.cvOpts.length) return; e.preventDefault(); S.cv.set(S.channel, n); drawCatVote(); return;
  }
  if (S.phase === 'play' && !e.repeat && S.channel) {
    const np = /^Numpad([1-8])$/.exec(e.code || ''), k = np ? np[1] : e.key.toLowerCase(), n = /^[1-8]$/.test(k) ? (+k - 1) % 4 : k.length === 1 ? 'abcd'.indexOf(k) : -1;
    if (n < 0) return; e.preventDefault();

    answer(S.channel, S.seen.get(S.channel) || S.channel, n); hostKey();
  }
});
function hostKey() { const el = $('hostPick'); el.innerHTML = '✓ Juontajan vastaus lukittu'; el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop'); }
if (TEST) window.HV = { chat: (u, t, id) => onChat(u.toLowerCase(), u, t, id || ''), S, advance, connect, makeOptions, fmtP, DATA, allocate, parseCat };
if (window.JomaNav) {
  JomaNav.busy = () => !['connect', 'lobby', 'end'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (TEST && QS.get('kanava')) { $('channel').value = QS.get('kanava'); }
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect };

/* juontajan hiirivastaus (Ilari 2026-12-19): klikkaus = sama kirjain chattiin juontajan nimellä */
if (window.JomaHiiri) {
  JomaHiiri.on('#opts .opt[data-i]', el => 'abcd'[+el.dataset.i]);
  JomaHiiri.on('#catVote .c[data-i]', el => S.phase === 'catvote' || S.phase === 'catgrace' ? String(+el.dataset.i + 1) : null); // kategoriaääni numerona 1–7
}
