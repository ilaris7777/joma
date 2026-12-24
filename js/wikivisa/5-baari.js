/* Wiki-visa: 5-baari.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
// ---------- baaripöytä (Baari-70): yhteinen juomatauko, jokainen ottaa keräämänsä huikat (4b-tauot.js) ----------
// kerätyt huikat -> omat juomat (drinkChoices.attach) -> juontaja omaksi paikakseen, jos juo
function seatPeople() {
  const D = S.drinkers;
  const people = (w => PREFS.own ? drinkChoices.attach(w) : w)(D.wrong.map(w => ({ id: w.id || w.u, u: w.u, name: w.name, answer: '', n: w.n })));
  if (D.host) { const hp = S.picks?.get('__host') /* juontaja valitsee omansa asetuksista tai chatissa */; people.unshift(Object.assign({ id: '__host', u: '__host', name: hostName(), answer: '', host: 1, n: D.hostN }, hp ? { drinkName: hp.d } : {})); }
  { const seen = new Set(), ch = String(S.channel || '').toLowerCase(); // juontaja vain kerran: oma paikka, ei toista paikkaa katsojana
    return people.filter(p => { if (!p.host && ch && (String(p.u || '').toLowerCase() === ch || String(p.id || '').toLowerCase() === ch)) return false;
      const k = p.host ? '__host' : String(p.id || p.u); if (seen.has(k)) return false; seen.add(k); return true; }); }
}
// Baari: liitetään kerran, näyttää vain aktiivisen pöydän. Tila (juotu, myöhässä, bonus, maininta) on S.dk:ssa, ei DOMissa.
const omaHost = window.Omaquu?.create();
// Baarinäkymä: yhteinen JomaPoyta-pöytä + Biisivisan/Wiki-visan oma kehys (js/visa/baari.js)
const Bar = visaBaari('Wiki-visa', omaHost), barOtsikko = document.querySelector('#bar .pub-title h2');
function toTable() {
  S.phase = 'drinkers'; if (!taukoJuojat().length) return next(); const D = S.drinkers;
  const people = seatPeople(); $('lock').textContent = '';
  S.dk = new Map(people.map(p => [p.u, { done: false, late: false, bonus: false, said: false }]));
  S.dkAt = new Map(); S.dkFirst = false; S.sayFor = new Map();
  setLvl(1);
  Bar.show(people, { round: S.qi, kierto: 20, onPage: () => { showSay(); Nirmo.table(); }, info: esc(S.lisa || 'Jokainen ottaa keräämänsä huikat') });
  $('pubLine').textContent = viimeinen() ? 'Viimeinen juomatauko' : `Juomatauko · ${S.qi + 1} / ${S.total}`; barOtsikko.textContent = 'Kerätyt huikat';
  later(hideOv, 650);
  D.wrong.forEach(w => kipRow(w.u, w.name).owed++);
  const ready = () => { later(planSays, 900); const nt = Bar.pages(), tour = nt > 1 ? Math.round((nt - 1) * (Bar.sivuS() + .9) + Bar.sivuS()) : 0;
    Bar.info(`${esc(S.lisa || people.length + ' juo')}${nt > 1 ? ` · ${Bar.tables().length} pöytää, kierretään kaikki` : ''} · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>`); wait(Math.max(S.lisa ? 8 : 6, tour + 1), drinkWarn, 'Juokaa!'); };
  const seated = Bar.settleMs(Bar.current().length);
  later(() => bonusArvonnat(ready), seated + (S.bonukset.length ? 300 : 0));
}

// juomisen ajaksi biisin paras kohta (kertosäe noin 55 % kohdalla), tiukka feidaus sisään ja ulos
function bestPart() { Beat.play(128, 1); } // juomisen ajaksi taustabiitti kovemmalle
function partOut() { Beat.stop(); }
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
  clearLater(); tvOff(); Bar.hide(); Beat.stop();
  if (onTauko() && S.qi + 1 < S.total && S.phase !== 'board') { showBoard('game', true); return wait(10, S.voteTopic ? () => genreVote(next2) : next2, S.voteTopic ? 'Aiheäänestys' : 'Seuraava kysymys'); }
  next2();
}
function next2() {
  if (S.qi + 1 >= S.total) return end();
  S.qi++; loadQuestion();
}
const SC = { game: 'Tämä peli', night: 'Tämä ilta', all: 'Kaikki ajat' };
$('ov').onclick = e => { if (e.target.id !== 'againBtn' && leaveLoop()) return; const b = e.target.closest('[data-sc]'); if (!b) return; if (S.phase === 'end') return drawEnd(b.dataset.sc); showBoard(b.dataset.sc, S.phase === 'board'); };
function end() {
  $('lock').textContent = ''; $('lock').classList.remove('on'); $('hint').textContent = ''; 
  cancelWait(); clearLater(); Nirmo.finishGame(); JomaVastakkain.piiloon(); tvOff(); Bar.hide(); Beat.stop(); clearInterval(S.vIv);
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
  showOv('end', `<img class="trophy" src="kuvat/wiki/pokaali.webp" alt=""><h2 style="font-size:clamp(44px,6.5vw,96px)">Peli päättyi</h2>
   <div class="titles"><div class="ttl" style="animation-delay:.6s"><small>Illan janoisin</small><div>${esc(thirsty)}</div>${td ? `<div class="ttp">${JomaNum.html(td, { vari: 'punainen', koko: '.8em', efekti: 'litsa', viive: .9 })}<small> ${td === 1 ? 'juoma' : 'juomaa'}</small></div>` : ''}</div><div class="ttl" style="animation-delay:1.6s"><small>Tietäjä</small><div>${esc(wise)}</div>${wp ? `<div class="ttp">${JomaNum.html(wp, { vari: 'kulta', koko: '.9em', efekti: 'litsa hehku', viive: 1.9 })}<small> ${wp === 1 ? 'piste' : 'pistettä'}</small></div>` : ''}</div><div class="ttl" style="animation-delay:2.6s"><small>Selvin</small><div>${onSelvin ? esc(sober) : '–'}</div>${onSelvin ? `<div class="ttp">${JomaNum.html(sd, { koko: '.8em', efekti: 'litsa', viive: 2.9 })}<small> ${sd === 1 ? 'juoma' : 'juomaa'}</small></div>` : ''}</div></div>
   ${otteluRivi()}${scopeBtns(sc)}${boardHtml(sc)}`); // Uusi peli: pelin oma toimintonappi oikeassa alakulmassa (ei toista nappia)
  wait(0, newGame, 'Uusi peli', true);
  if (fromLoop) S.phase = 'loop'; else startLoop();
}
function newGame() { JomaVastakkain.piiloon(); S.lasku = S.avain = null; window.JomaKooste?.piilota(); stopLoop(); cancelWait(); clearLater(); tvOff(); Bar.hide(true); hideOv(); Beat.stop(); clearInterval(S.vIv); clearInterval(S.gIv); $('game').classList.add('hidden'); $('setup').classList.remove('hidden'); S.phase = 'setup'; S.genre = ''; drawGenres(); }
