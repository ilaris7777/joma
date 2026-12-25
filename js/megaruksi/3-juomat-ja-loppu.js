'use strict';
/* Megaruksi: 3-juomat-ja-loppu.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- juomat ---------- */
function addDrink(u, why) {
  S.matchDrinks.push({ id: u, name: pname(u), why });
  ilmoPaikka(Math.max(0, teamOf(u))); const pop = $('drinkPop'), dk = JomaBaari.drink(S.juomat.get(u) || ''), own = !!S.juomat.get(u); pop.innerHTML = `${own ? `<img src="baari/${encodeURI(dk.file)}.webp" alt="">` : '🍺 '}<b>${esc(pname(u))}</b> juo huikan${own ? ` (${esc(dk.name)})` : ''}! <small style="font-weight:700;color:var(--mute)">(${esc(why)})</small><br><span class="cd" style="font-size:.6em">Juominen alkaa: <b>${JomaBaari.VALMIS}</b></span>`;
  clearInterval(addDrink.c); let k = JomaBaari.VALMIS; addDrink.c = setInterval(() => { const c = pop.querySelector('.cd'); if (!c) return clearInterval(addDrink.c); k--;
    if (k > 0) { c.innerHTML = `Juominen alkaa: <b>${k}</b>`; } else { c.innerHTML = '<b style="color:var(--gold)">JUO NYT!</b> Kirjoita <code>!juotu</code>, kun olet juonut'; clearInterval(addDrink.c); } }, 1000);
  pop.classList.remove('hidden'); pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '';
  clearTimeout(addDrink.t); addDrink.t = setTimeout(() => pop.classList.add('hidden'), JomaBaari.VALMIS * 1000 + 4000);
  S.drinkers.push({ id: u, name: pname(u), why, done: false, m: S.matchNo, t0: performance.now() + JomaBaari.VALMIS * 1000 }); // juominen alkaa ilmoituksen lähtölaskennan jälkeen
  S.drinks[pname(u)] = (S.drinks[pname(u)] || 0) + 1; record([{ name: pname(u), p: 0, d: 1, a: 0 }]);
}
const fi = v => v.toFixed(1).replace('.', ','), kpl = (n, yksi, monta) => n + ' ' + (n === 1 ? yksi : monta);
const fastest = { name: '', f: Infinity };
function drank(user, name) {
  const mine = S.drinkers.filter(x => x.id === user && !x.done); if (!mine.length) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');
  const alkoi = mine.filter(x => performance.now() - x.t0 >= 2000), d = alkoi[alkoi.length - 1]; if (!d) { const p = mine.find(x => !x.pend); if (!p) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua'); mine.forEach(x => { x.pend = true; }); JOK('kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa'); return toast(`⏳ ${esc(name || user)}: kuittaus kirjattu, merkitään juoduksi, kun juominen alkaa`, 3000); } // kuittaus odottaa: ei hukata // kuittaus vasta juomisen alettua (t0 = lähtölaskennan loppu): alle 2 s on kirjoitettu ennen
  // yksi !juotu kuittaa kaikki omat juomat (pöydässä yksi pelaaja ×3), aika lasketaan viimeisimmästä
  const f = Math.round((performance.now() - d.t0) / 100) / 10; alkoi.forEach(x => { x.done = true; x.f = f; }); JOK('juomakuittaus ✓ aika ' + d.f + ' s');
  const rec = recordKip(d.name, f);
  if (f < fastest.f) { fastest.f = f; fastest.name = d.name; }
  toast(`${rec ? '🏆 Uusi ennätys! ' : '🍻 '}${esc(d.name)} joi ${fi(f)} s:ssa`);
  if (S.phase === 'result') drawDrinkers();
}

/* ---------- matsin loppu ---------- */
function finish(wt, how) {
  kello.seis(); S.ended = true; S.turnId++; S.choice = null; S.choiceQ = []; S.afterChoices = null; $('choice').classList.add('hidden');
  drawAll();
  $('banner').innerHTML = `<span class="t${wt}">${MARK[wt]} ${TEAM[wt]}</span> voitti (${esc(how)})!`;
  later(() => toResult(wt, how), 3500);
}
function toResult(wt, how) {
  S.phase = 'result'; show('result'); nextBtn('Seuraava matsi');
  const win = [...new Set(S.teams[wt])], lose = [...new Set(S.teams[wt ^ 1])];
  $('winner').innerHTML = `<small>Matsin voittaja · ${esc(how)}</small>${MARK[wt]} ${TEAM[wt]}: ${win.map(u => esc(pname(u))).join(' & ')}`;
  win.forEach(u => recordWin(pname(u))); lose.forEach(u => kirjaaLp(pname(u), 2));
  const rows = [];
  const startIdx = S.drinkers.length;
  lose.forEach(u => addDrinkQuiet(u, 'hävisi matsin'));
  const right = [], wrong = [];
  S.bets.forEach((b, u) => { const ok = b.pick === wt; (ok ? right : wrong).push(b.name); const st = S.betStats.get(u) ?? { name: b.name, a: 0, c: 0 }; st.a++; st.c += ok; S.betStats.set(u, st); rows.push({ name: b.name, p: ok ? 1 : 0, d: 0, a: 1, c: ok ? 1 : 0, lp: ok ? 4 : 1 }); if (!ok && $('setBetDrink').checked) addDrinkQuiet(u, 'veikkasi väärin'); });
  record(rows);
  if (S.bets.size >= 3 && !right.length) window.JomaKooste?.hetki({ key: 'ylla-' + S.matchNo, ic: '💥', t: 'Yllätysvoitto', n: win.map(pname).join(' & '), s: `yksikään ${S.bets.size} veikkaajasta ei uskonut`, w: 70 + S.bets.size });
  S.resultDrinkers = S.drinkers.slice(startIdx).concat(S.drinkers.slice(0, startIdx).filter(d => !d.done && d.m === S.matchNo)); // vain tämän matsin juomat: muuten pöytä kasvaisi matsi matsilta
  S.drinkStart = 0; (S.resultDrinkers || []).forEach(d => { if (!d.done) d.t0 = Infinity; }); // juominen alkaa pöytäesittelyn ja lähtölaskennan jälkeen
  $('rInfo').innerHTML = (S.bets.size ? `Oikein veikkasi <b>${right.length}/${S.bets.size}</b>. ` : '') + `Hahmot: ${S.T.map((T, i) => `${TEAM[i]} taso ${T.lvl}${T.cls ? ' ' + CLASSES[T.cls].n : ''}`).join(', ')}. Voittajat jatkavat, häviäjät jonon perälle.`;
  drawDrinkers(true);
  // voittajat jäävät, häviäjät jonon perälle ja jonosta uudet
  const lt = wt ^ 1; const out = S.teams[lt]; S.teams[lt] = []; fillFromQueue(true); S.queue[lt].push(...out); fillFromQueue(); // ensin jonottajat (myös toisen tiimin jonosta), häviäjät vasta heidän jälkeensä
}
// tulos ohitettiin ennen KIPPISTÄ: juominen alkaa heti, jotta !juotu kelpaa myös aulassa
function vapautaJuomat() { const t = performance.now(); S.drinkers.forEach(d => { if (d.t0 === Infinity) d.t0 = t; }); }
function addDrinkQuiet(u, why) { S.drinkers.push({ id: u, name: pname(u), why, done: false, m: S.matchNo, t0: Infinity }); /* t0 asetetaan, kun pöydän lähtölaskenta loppuu */ S.drinks[pname(u)] = (S.drinks[pname(u)] || 0) + 1; record([{ name: pname(u), p: 0, d: 1, a: 0 }]); }
/* kuvallinen baaripöytä (js/yhteiset/baaripoyta.js): sama kuin Biisivisassa, omat !juoma-juomat lasissa */
let pub = null;
function pubPeople(list) {
  const P = S.juomat.all();
  return list.map(d => { const host = !!S.channel && d.id === S.channel;
    return { id: d.id, name: d.name, why: d.why, done: d.done, f: d.f, host, token: host ? '★' : /veikka/.test(d.why) ? '?' : '✗', tokBg: /veikka/.test(d.why) ? '' : 'linear-gradient(130deg,#ff9aa8,#ff3b5c)',
      drink: S.juomat.get(d.id) || (host ? P.__host?.d || '' : '') }; });
}
function drawDrinkers(anim) {
  const list = S.resultDrinkers || [];
  pub ??= JomaBaari.create($('pubHost'), { line: 'Megaruksi · matsi ' + S.matchNo, title: 'Juomaan!', sub: '' });
  const people = pubPeople(list), on = !!S.drinkStart;
  pub.text({ line: 'Megaruksi · matsi ' + S.matchNo, title: !people.length ? 'Kukaan ei juo' : on ? 'Juokaa!' : 'Juomaan!',
    sub: !people.length ? 'Tällä kertaa kaikki selvisivät kuivin suin.' : on ? 'Kirjoita <code>!juotu</code> chattiin, kun lasi on tyhjä' : 'Juojat esitellään · juominen alkaa lähtölaskennan jälkeen' });
  if (!anim) return pub.update(people);
  const tok = S.resTok = (S.resTok || 0) + 1;
  pub.set(people, { round: S.matchNo, onShown: () => { if (S.phase !== 'result' || S.resTok !== tok || !people.length) return;
    pub.countdown(() => { if (S.phase !== 'result' || S.resTok !== tok) return; S.drinkStart = performance.now(); (S.resultDrinkers || []).forEach(d => { if (!d.done) d.t0 = S.drinkStart; }); drawDrinkers(); }); } });
}
setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s lähtölaskennan jälkeen (ei aikaa, ei ennätystä)
  const now = performance.now(), due = (S.drinkers || []).filter(d => d.pend && !d.done && now - d.t0 >= 2000); if (!due.length) return;
  const kerran = new Set();
  due.forEach(d => { d.pend = false; d.done = true; d.f = null; if (kerran.has(d.id)) return; kerran.add(d.id); recordKip(d.name, null); toast(`🍻 ${esc(d.name)}: etuajassa tullut kuittaus merkitty juoduksi`, 2500); }); if (S.phase === 'result') drawDrinkers();
}, 400);

/* ---------- loppu ---------- */
function toEnd() {
  vapautaJuomat(); S.phase = 'end'; show('end'); nextBtn('Uusi ilta'); $('next').disabled = false; // aulan vajaa tiimi ei saa lukita Uusi ilta -nappia
  const bets = [...S.betStats.values()].filter(b => b.c).sort((a, b) => b.c - a.c || a.a - b.a).slice(0, 5);
  const drinks = Object.entries(S.drinks).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const c = db()[chKey()] || {}, wins = Object.entries(c.games?.[GAME_ID]?.wins || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const fast = Object.entries(c.all || {}).filter(([, v]) => v.f).sort((a, b) => a[1].f - b[1].f).slice(0, 5);
  const tonight = Object.entries(S.wins).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const list = (arr, f, empty) => arr.length ? `<ol>${arr.map(f).join('')}</ol>` : `<div class="empty">${empty}</div>`;
  $('endGrid').innerHTML =
    `<div class="card"><h3>Illan voittajat</h3>${list(tonight, ([n, v], i) => `<li>${esc(n)} <b>${JomaNum.html(v, { vari: 'kulta', koko: '1.3em', efekti: i ? 'pomppu' : 'pomppu hehku' })}</b></li>`, '–')}<h3 style="margin-top:14px">Paras veikkaaja</h3>${list(bets, b => `<li>${esc(b.name)} <b>${JomaNum.html(b.c + '/' + b.a, { koko: '1.3em', efekti: 'pomppu' })}</b></li>`, 'Kukaan ei veikannut oikein.')}</div>` +
    `<div class="card"><h3>Illan juojat</h3>${list(drinks, ([n, v]) => `<li>${esc(n)} <b>${JomaNum.html(v, { vari: 'punainen', koko: '1.3em', efekti: 'pomppu' })}</b></li>`, 'Ei juomia.')}${fastest.name ? `<p style="margin:10px 0 0">Nopein juoja: <b style="color:var(--gold)">${esc(fastest.name)}</b> ${fi(fastest.f)} s</p>` : ''}</div>` +
    `<div class="card"><h3>Kaikkien aikojen voitot</h3>${list(wins, ([n, v], i) => `<li>${esc(n)} <b>${JomaNum.html(v, { vari: 'kulta', koko: '1.3em', efekti: i ? '' : 'hehku' })}</b></li>`, '–')}${fast.length ? `<h3 style="margin-top:14px">Nopeimmat juojat</h3>${list(fast, ([n, v]) => `<li>${esc(n)} <b>${fi(v.f)} s</b></li>`, '')}` : ''}</div>`;
  if (window.JomaKooste) { const pal = [], th = drinks[0], b = bets[0], w = tonight[0], juotuja = Object.values(S.drinks).reduce((s, v) => s + v, 0); // illan kooste -kortti
    if (b) pal.push({ ic: '🔮', t: 'Paras veikkaaja', n: b.name, s: `${b.c}/${b.a} veikkausta oikein` });
    if (th) pal.push({ ic: '🍺', t: 'Illan janoisin', n: th[0], s: kpl(th[1], 'juoma', 'juomaa') });
    if (fastest.name) pal.push({ ic: '⚡', t: 'Nopein juoja', n: fastest.name, s: `kippis ${fi(fastest.f)} sekunnissa` });
    JomaKooste.valmis({ kanava: S.channel, voittaja: w ? { n: w[0], v: kpl(w[1], 'voitto', 'voittoa'), s: 'eniten matsivoittoja' } : null, top: tonight.slice(1, 3).map(([n, v]) => ({ n, v: kpl(v, 'voitto', 'voittoa') })), palkinnot: pal,
      luvut: [[S.matchNo, S.matchNo === 1 ? 'matsi' : 'matsia'], [juotuja, juotuja === 1 ? 'juoma' : 'juomaa'], [fastest.name ? fi(fastest.f) + ' s' : '', 'nopein kippis']] }); }
}
function resetNight() { window.JomaKooste?.nollaa(); clearTimers(); S.teams = [[], []]; S.queue = [[], []]; S.matchNo = 0; S.drinks = Object.create(null); S.betStats = new Map(); S.game = Object.create(null); S.wins = Object.create(null); S.drinkers = []; S.warn = new Map(); fastest.name = ''; fastest.f = Infinity; toLobby(); }

/* ---------- juontaja ---------- */
function advance() {
  switch (S.phase) {
    case 'lobby': fillFromQueue(true); if (S.teams[0].length && S.teams[1].length) toBet(); break;
    case 'result': toLobby(); break;
    case 'end': resetNight(); break;
  }
}
// juontajan painallus: tuplapainallus ei saa ohittaa juuri vaihtunutta vaihetta eikä pyyhkiä lopputuloksia
function painallus() { if (performance.now() - S.vaiheT > (S.phase === 'end' ? 3000 : 600)) advance(); }
$('next').onclick = painallus;
setInterval(() => { // JOUHEVA: tulos → aula → seuraava matsi etenevät itsestään (ensimmäinen matsi aloitetaan napilla)
  if (S.phase === 'result') { const L = S.resultDrinkers || [], k = 'r' + S.resTok;
    if (!L.length) return arm(k, 'Seuraava matsi', 8000);
    if (!S.drinkStart) return;
    if (L.every(d => d.done)) return arm(k + 'ok', 'Seuraava matsi', 4000);
    if (performance.now() - S.drinkStart >= JomaBaari.AIKA * 1000) arm(k + 't', 'Seuraava matsi', JomaBaari.jatko());
    return; }
  if (S.phase === 'lobby' && S.matchNo) { const k = 'l' + S.matchNo, ok = S.teams[0].length && S.teams[1].length && !document.activeElement?.closest('.aika'); // matsi ei ala kesken ajan kirjoittamisen
    if (ok) arm(k, 'Seuraava matsi', 15000); else if (armed === k) nextBtn('Seuraava matsi'); }
}, 500);
/* kesken jäänyt matsi: pieni nappi laudan alla, toinen painallus 4 s:n sisällä vahvistaa */
let stopT = 0;
function stopPois() { clearTimeout(stopT); $('stopMatch').classList.remove('varma'); $('stopMatch').textContent = 'Lopeta matsi'; }
$('stopMatch').onclick = () => { const b = $('stopMatch'); b.blur();
  if (b.classList.contains('varma')) { stopPois(); return keskeyta('Juontaja lopetti matsin'); }
  b.classList.add('varma'); b.textContent = 'Vahvista: lopeta matsi'; clearTimeout(stopT); stopT = setTimeout(stopPois, 4000); };
$('endNight').onclick = () => { if (['lobby', 'result'].includes(S.phase) && S.matchNo) toEnd(); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.closest?.('.aika') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (S.phase === 'connect' && e.target.closest?.('button,a')) return; // näppäimistöllä valittu nappi tekee oman työnsä
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.phase === 'connect') connect(); else painallus(); }
  if ((e.key === 'l' || e.key === 'L') && ['lobby', 'result'].includes(S.phase) && S.matchNo) toEnd();
});
// kaksintaistelu odottaa vuoroja, veikkausta ja juomista: ne eivät saa jäädä sen alle kellon käydessä
if (window.JomaDuel) JomaDuel.esta = () => ['bet', 'play'].includes(S.phase) || S.phase === 'result' && (S.resultDrinkers || []).some(d => !d.done) && !(S.drinkStart && performance.now() - S.drinkStart > JomaBaari.AIKA * 1000);
if (TEST) window.MR = { chat: (u, t) => onChat(u.toLowerCase(), u, t), S, advance, connect, P, cname, curPlayer, curTeam, FX, closeChoice, toEnd, toResult, addDrink };
/* Valikkonappi (Ilari 2026-12-18): kesken olevasta pelistä varmistus, viimeksi käytetty kanava valmiiksi kenttään */
if (window.JomaNav) {
  JomaNav.busy = () => S.phase === 'lobby' ? [...S.teams, ...S.queue].some(a => a.length) : ['play', 'bet', 'result'].includes(S.phase);
  if (!$('channel').value && !TEST) $('channel').value = JomaNav.channel();
}
if (/[?&]debug\b/.test(location.search)) window.__peli = { S, connect }; // vain ?debug: chat-lokin testit

/* juontajan hiirivastaus (Ilari 2026-12-19): klikkaus = sama teksti chattiin juontajan nimellä.
   Ruutu = siirto (jaetussa ruudussa klikattu neljännes a–d). Esine tai kyky: klikkaa sitä repusta/kyvyistä ja sitten
   kohderuudut; komento lähtee, kun ruutuja on tarpeeksi. Sama esine/kyky uudelleen tai Esc peruu. */
if (window.JomaHiiri) {
  const ARM = { w: '', u: '', need: 0, cells: [], el: null, tid: 0 };
  const disarm = () => { ARM.el?.classList.remove('jhArm'); ARM.w = ''; ARM.u = ''; ARM.cells = []; ARM.el = null; };
  // tiimikortti piirretään uudelleen (drawTeam): valittu esine/kyky pysyy korostettuna
  window.mrArmMark = card => { if (!ARM.w) return; if (ARM.tid !== S.turnId) return disarm(); if (ARM.el?.isConnected) return; const x = [...card.querySelectorAll('.bag span, .abil > div')].find(d => d.querySelector('code')?.textContent.trim() === ARM.u); if (x) { ARM.el = x; x.classList.add('jhArm'); } };
  const st = document.createElement('style'); st.textContent = '.jhArm{outline:3px solid var(--gold,#ffc94a);outline-offset:2px;border-radius:8px}'; document.head.append(st);
  addEventListener('keydown', e => { if (e.key === 'Escape' && ARM.w) disarm(); });
  JomaHiiri.on('#lobby .card.team', el => '!pelaa ' + (el.classList.contains('t1') ? 2 : 1));
  JomaHiiri.on('#choice .opt', el => { const c = S.choice, i = JomaHiiri.idx(el); return c && c.nums[i] != null ? String(c.nums[i]) : null; });
  JomaHiiri.on('#bet .card.side', el => S.phase === 'bet' ? String(S.betNums[el.classList.contains('t1') ? 1 : 0]) : null);
  JomaHiiri.on('.bag span:not(.empty), .abil > div.rdy', el => {
    const u = el.querySelector('code')?.textContent.trim(); if (!u || S.phase !== 'play') return null;
    const [w, ...rest] = u.split(/\s+/);
    if (ARM.w && ARM.u === u && ARM.tid === S.turnId) { disarm(); toast('Peruttu'); return true; }
    disarm(); const need = rest.filter(x => /^[a-t]\d{1,2}$/.test(x)).length;
    if (!need) return w;
    Object.assign(ARM, { w, u, need, cells: [], el, tid: S.turnId }); el.classList.add('jhArm');
    toast(`Klikkaa ${need === 1 ? 'kohderuutu' : need + ' kohderuutua'}: <b>${esc(u)}</b> (Esc peruu)`); return true;
  });
  JomaHiiri.on('#board .c', (el, e) => {
    if (S.phase !== 'play') return null;
    const k = +el.id.slice(1); if (!(k >= 0)) return null;
    let cell = COLS[k % N] + (Math.floor(k / N) + 1);
    if (ARM.w && ARM.tid !== S.turnId) disarm(); // vuoro vaihtui: valinta ei siirry seuraavaan vuoroon
    if (ARM.w) { ARM.cells.push(cell); if (ARM.cells.length < ARM.need) return true; const t = ARM.w + ' ' + ARM.cells.join(' '); disarm(); return t; }
    const q = e.target.closest('.q'); if (q && el.classList.contains('split')) cell += 'abcd'[JomaHiiri.idx(q)];
    return cell;
  });
}
