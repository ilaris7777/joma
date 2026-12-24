/* Biisivisa: 3-baari.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
// ---------- baaripöytä (Baari-70): väärin vastanneet tämän kierroksen hyväksytyistä äänistä ----------
// Äänet aikajärjestyksessä -> omat juomat (drinkChoices.attach) -> BiisiSeats.wrong -> juontaja omaksi paikakseen, jos juo
function seatPeople() {
  const D = S.drinkers;
  const votes = [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).map(([u, v]) => ({ id: v.id || u, u, name: v.name, answer: 'ABCD'[v.i] }));
  const people = BiisiSeats.wrong(PREFS.own ? drinkChoices.attach(votes) : votes, 'ABCD'[S.correct]);
  if (D.host) { const hp = S.picks?.get('__host') /* juontaja valitsee omansa asetuksista tai chatissa */; people.unshift(Object.assign({ id: '__host', u: '__host', name: hostName(), answer: S.host === null ? '–' : 'ABCD'[S.host], host: 1 }, hp ? { drinkName: hp.d } : {})); }
  { const seen = new Set(), ch = String(S.channel || '').toLowerCase(); // juontaja vain kerran: oma paikka, ei toista paikkaa katsojana
    return people.filter(p => { if (!p.host && ch && (String(p.u || '').toLowerCase() === ch || String(p.id || '').toLowerCase() === ch)) return false;
      const k = p.host ? '__host' : String(p.id || p.u); if (seen.has(k)) return false; seen.add(k); return true; }); }
}
// Baari: liitetään kerran, näyttää vain aktiivisen pöydän. Tila (juotu, myöhässä, bonus, maininta) on S.dk:ssa, ei DOMissa.
const omaHost = window.Omaquu?.create();
// Baarinäkymä: yhteinen JomaPoyta-pöytä + Biisivisan/Wiki-visan oma kehys (js/visa/baari.js)
const Bar = visaBaari('Biisivisa', omaHost);
function toTable() {
  S.phase = 'drinkers'; const D = S.drinkers, fin = D.final;
  fade(player?.getVolume?.() ?? 70, 35, 2); // oikea biisi jää soimaan hiljempaa taustalle
  const from = new Map(); document.querySelectorAll('#ov .chip[data-u]').forEach(el => from.set(el.dataset.u, el.getBoundingClientRect()));
  const people = seatPeople();
  S.dk = new Map(people.map(p => [p.u, { done: false, late: false, bonus: false, said: false }]));
  S.dkAt = new Map(); S.dkFirst = false; S.sayFor = new Map();
  Bar.show(people, { round: S.qi, final: fin, from, onPage: () => { showSay(); Nirmo.table(); }, info: `${people.length} juo${fin ? ' tuplasti' : ''} · juontaja antaa merkin` });
  later(hideOv, 650); later(() => tvTo($('barTv')), 500);
  D.wrong.forEach(w => kipRow(w.u, w.name).owed++);
  const ready = () => { later(planSays, 900); const nt = Bar.pages(), tour = nt > 1 ? Math.round((nt - 1) * (Math.max(3, PREFS.tSecs) + .9) + Math.max(3, PREFS.tSecs)) : 0;
    Bar.info(`${people.length} juo${fin ? ' tuplasti' : ''}${nt > 1 ? ` · ${Bar.tables().length} pöytää, kierretään kaikki` : ''} · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>`); wait(Math.max(10, tour + 2), drinkWarn, 'Juokaa!'); };
  const seated = Bar.settleMs(Bar.current().length);
  if (D.bonus) later(() => roulette(D.wrong.map(w => w.name), D.bonus, ready), seated + 300);
  else later(ready, seated);
}

// juomisen ajaksi biisin paras kohta (kertosäe noin 55 % kohdalla), tiukka feidaus sisään ja ulos
function bestPart() {
  if (!player?.seekTo) return;
  const dur = player.getDuration?.() || 0, id = S.song?.id;
  let t = S.song?.hp ?? (dur ? Math.round(dur * .55) : 60);
  if (dur) t = Math.max(20, Math.min(t, dur - 40));
  fade(player.getVolume?.() ?? 35, 0, .35, () => {
    try { player.seekTo(t, true); player.playVideo(); } catch {}
    const a = performance.now(); const iv = setInterval(() => {
      const ok = player.getPlayerState?.() === 1 && Math.abs((player.getCurrentTime?.() || 0) - t) < 3;
      if (ok || performance.now() - a > 3000) { clearInterval(iv); if (S.song?.id === id && ['drinkwarn', 'drinking'].includes(S.phase)) { V.t0 = performance.now(); fade(0, 100, .6); } }
    }, 50); S.timers.push(iv);
  });
}
function partOut() { fade(player?.getVolume?.() ?? 100, 0, .8, () => { try { player.pauseVideo(); } catch {} }); }
const R = {
  cheer: ['Kippis, {n}!', 'Hyvin juotu, {n}!', '{n} hoiti homman!', 'Skål, {n}!', '{n} on tänään vauhdissa!', 'Lasi tyhjä, {n}. Kunnioitusta.'],
  no: ['Ei selityksiä, {n}. Juoma alas!', '{n}, säännöt ovat säännöt.', 'Valitus kirjattu, {n}. Juoma silti.'],
  q: ['{n}, kysymykset vasta juoman jälkeen!', 'Hyvä kysymys, {n}. Juo ensin.'],
  other: ['{n}, puhetta riittää, mutta onko lasi jo tyhjä?', 'Kirjoitettu, {n}. Kirjoita !juotu, kun olet juonut.', '{n} yrittää vaihtaa puheenaihetta…'],
  early: ['{n}, malta hetki! Juominen ei ole vielä alkanut. Kirjoita !juotu vasta, kun ajastin käy.', 'Liian aikaisin, {n}. Odota ajastinta ja kuittaa sitten !juotu.', '{n}, ei vielä! Kuittaus lasketaan vasta, kun juomisen aika alkaa.'],
  watcher: ['{n} selvisi tästä kierroksesta ja kannustaa.', '{n} katsoo vierestä selvin päin.', '{n} on tällä kertaa turvassa.'],
};
setInterval(() => { // etuajassa kuitatut merkitään juoduiksi, kun juomisen ajastin on käynyt KIP_EARLY s (ei aikaa, ei ennätystä)
  if (!['drinking', 'drinkdone'].includes(S.phase) || !S.dk) return; const now = performance.now();
  S.dk.forEach((c, u) => { const at = S.dkAt?.get(u); if (!c.pend || c.done || !at || now - at < KIP_EARLY * 1000) return;
    c.pend = false; c.done = true; c.late = false; c.t = null; Bar.repaint(u); // ei sijaa: ajalla juoneet ovat aina edellä
    if (u !== '__host') { const w = S.drinkers?.wrong?.find(x => x.u === u), nm = w?.name || u, r = kipRow(u, nm); r.n++; r.streak++; r.maxStreak = Math.max(r.maxStreak, r.streak); recordKip(nm, null); feed(nm, '!juotu', `✓ ${nm}: etuajassa tullut kuittaus merkitty juoduksi`); } });
}, 400);
const KIP_EARLY = 2; // s: ajastimen alusta, tätä nopeampi kuittaus on ehditty kirjoittaa ennen kuin juominen alkoi
function next() {
  clearLater(); tvOff(); Bar.hide();
  if ((S.qi + 1) % 5 === 0 && S.qi + 1 < S.total && S.phase !== 'board') { showBoard('game', true); return wait(15, next2, 'Seuraava biisi'); }
  next2();
}
function next2() {
  if (S.qi + 1 >= S.total) return end();
  const v = player?.getVolume?.() ?? 0, on = player?.getPlayerState?.() === 1 && v > 0 && !player?.isMuted?.();
  const go2 = () => { try { player.pauseVideo(); } catch {} S.qi++; loadSong(); };
  if (on) { S.phase = 'out'; fade(v, 0, .9, go2); } else { clearInterval(fadeIv); go2(); } // vanha biisi hiljenee ensin, vasta sitten uusi latautuu mykistettynä
}
const SC = { game: 'Tämä peli', night: 'Tämä ilta', all: 'Kaikki ajat' };
$('ov').onclick = e => { if (e.target.id !== 'againBtn' && leaveLoop()) return; const b = e.target.closest('[data-sc]'); if (!b) return; if (S.phase === 'end') return drawEnd(b.dataset.sc); showBoard(b.dataset.sc, S.phase === 'board'); };
function end() {
  cancelWait(); clearLater(); Nirmo.finishGame(); tvOff(); Bar.hide(); $('lock').textContent = ''; $('lock').classList.remove('on'); fade(player?.getVolume?.() ?? 30, 0, 2, () => { try { player.pauseVideo(); } catch {} }); // lock tyhjäksi: viimeisen kierroksen "Juontaja oikein" ei jää loppuruutuihin
  S.ment = mentions();
  koosteVisa();
  if (S.ment.list.length || S.ment.honor.length) { showMentions(S.ment, true); wait(25, () => drawEnd('game'), 'Lopputulokset'); }
  else drawEnd('game');
}
function drawEnd(sc, fromLoop) {
  S.phase = 'end';
  const g = Object.entries(S.game);
  const by = (f, k) => { const c = k ? g.filter(([, v]) => v[k] > 0) : g; return c.length ? c.slice().sort(f)[0][0] : '–'; }; // janoisin vain jos joku joi, tietäjä vain jos joku sai pisteitä
  const thirsty = by((a, b) => b[1].d - a[1].d, 'd'), wise = by((a, b) => b[1].p - a[1].p, 'p'), sober = by((a, b) => a[1].d - b[1].d || b[1].a - a[1].a);
  const wp = S.game[wise]?.p || 0, td = S.game[thirsty]?.d || 0, sd = S.game[sober]?.d ?? 0, onSelvin = sd < td; // kaikki yhtä paljon juoneet: kukaan ei ole selvin
  // pistenumerot: tietäjän pisteet kultaisina, janoisimman juomat punaisina
  showOv('end', `<img class="trophy" src="kuvat/pokaali.webp" alt=""><h2 style="font-size:clamp(44px,6.5vw,96px)">Peli päättyi</h2>
   <div class="titles"><div class="ttl" style="animation-delay:.6s"><small>Illan janoisin</small><div>${esc(thirsty)}</div>${td ? `<div class="ttp">${JomaNum.html(td, { vari: 'punainen', koko: '.8em', efekti: 'litsa', viive: .9 })}<small> ${td === 1 ? 'juoma' : 'juomaa'}</small></div>` : ''}</div><div class="ttl" style="animation-delay:1.6s"><small>Tietäjä</small><div>${esc(wise)}</div>${wp ? `<div class="ttp">${JomaNum.html(wp, { vari: 'kulta', koko: '.9em', efekti: 'litsa hehku', viive: 1.9 })}<small> ${wp === 1 ? 'piste' : 'pistettä'}</small></div>` : ''}</div><div class="ttl" style="animation-delay:2.6s"><small>Selvin</small><div>${onSelvin ? esc(sober) : '–'}</div>${onSelvin ? `<div class="ttp">${JomaNum.html(sd, { koko: '.8em', efekti: 'litsa', viive: 2.9 })}<small> ${sd === 1 ? 'juoma' : 'juomaa'}</small></div>` : ''}</div></div>
   ${scopeBtns(sc)}${boardHtml(sc)}`); // Uusi peli: pelin oma toimintonappi oikeassa alakulmassa (ei toista nappia)
  wait(0, newGame, 'Uusi peli', true);
  if (fromLoop) S.phase = 'loop'; else startLoop();
}
function newGame() { window.JomaKooste?.piilota(); stopLoop(); cancelWait(); clearLater(); clearInterval(S.cdIv); tvOff(); Bar.hide(true); hideOv(); $('game').classList.add('hidden'); $('setup').classList.remove('hidden'); S.phase = 'setup'; S.genre = ''; drawGenres(); }
