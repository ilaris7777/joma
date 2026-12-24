/* Biisivisa: 2-kierros.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- pelin kulku ---------- */
function genreVote() {
  S.phase = 'gvote'; S.gvotes = new Map(); S.gopts = shuffle([...GENRES, MIX]).slice(0, 3);
  let left = 20 + streamDelay(); drawGVote(left); bots('gvote');
  const iv = setInterval(() => { if (S.phase !== 'gvote') return clearInterval(iv); left--; const el = $('gtime'); if (el) el.textContent = Math.max(0, left); if (left <= 0) { clearInterval(iv);
    const c = [0, 0, 0]; S.gvotes.forEach(v => c[v]++); const max = Math.max(...c); const win = shuffle([0, 1, 2].filter(i => c[i] === max))[0];
    S.phase = 'gdone';
    [...document.querySelectorAll('.gopts .opt')].forEach((el, i) => el.classList.add(i === win ? 'right' : 'wrong'));
    $('gsub').textContent = (S.gvotes.size ? 'Chat valitsi: ' : 'Ei ääniä, arpa valitsi: ') + S.gopts[win];
    wait(5, () => begin(S.gopts[win]), 'Aloita peli'); } }, 1000); S.timers.push(iv); // lopetus (Genret) pysäyttää
}
function drawGVote(left) {
  const c = [0, 0, 0]; S.gvotes.forEach(v => c[v]++);
  const t = left ?? $('gtime')?.textContent ?? '';
  if (!document.querySelector('.gopts')) showOv('gvote', `<h2 style="font-size:clamp(40px,6vw,90px)">Chat valitsee genren</h2><div class="sub" id="gsub">Kirjoita chattiin !1, !2 tai !3 · <span id="gtime">${t}</span> s</div>
    <div class="gopts" style="width:min(900px,100%)">${S.gopts.map((g, i) => `<div class="opt" style="animation-delay:${.3 + i * .35}s"><div class="thumb" style="background-image:url('${img(g, 1)}')"></div><div class="fill"></div><div class="l">${i + 1}</div><span>${esc(g)}</span><span class="pct">0</span></div>`).join('')}</div>`);
  [...document.querySelectorAll('.gopts .opt')].forEach((el, i) => { el.querySelector('.pct').textContent = c[i]; el.querySelector('.fill').style.width = (S.gvotes.size ? 100 * c[i] / S.gvotes.size : 0) + '%'; });
}
function begin(genre) {
  S.playGenre = genre; virheet = []; hairiot = 0;
  const genressa = g => SONGS.filter(s => g === 'Suomi' ? s.fi : s.g === g); (genre === MIX ? COMMON : [genre]).forEach(g => elvyta(genressa(g)));
  const d = db(); const played = new Set(d[chKey()]?.played || []);
  const order = list => { list = list.filter(s => !BAD.has(s.id)); return [...shuffle(list.filter(s => !played.has(s.id))), ...shuffle(list.filter(s => played.has(s.id)))]; };
  if (genre === MIX) { // tasainen sekoitus yleisistä genreistä: joka kierros eri genre
    const lists = COMMON.map(g => order(genressa(g))).filter(l => l.length);
    S.queue = [];
    while (lists.some(l => l.length)) for (const l of shuffle(lists)) if (l.length) S.queue.push(l.shift());
    S.queue = [...new Map(S.queue.map(s => [s.id, s])).values()];
  } else if (genre === FILM) S.queue = filmQueue(SONGS.filter(isFilm), played, S.total);
  else S.queue = order(genressa(genre));
  S.queue = [...new Map(S.queue.map(s => [s.id, s])).values()]; // sama video kahdessa genressä vain kerran
  if (S.prevId) S.queue = [...S.queue.filter(s => s.id !== S.prevId), ...S.queue.filter(s => s.id === S.prevId)]; // esikuunneltu biisi ei tule heti kysymykseksi
  S.total = Math.min(S.total, S.queue.length);
  JomaEsittaja.uusiPeli(); if (MODE === 'esittaja' && genre !== FILM) S.queue = artistQueue(S.queue, S.total); // sama esittäjä vain kerran pelissä
  eriAlku(); S.qi++; loadSong();
}
function loadSong() {
  cancelWait(); clearLater();
  const s = S.queue.shift(); if (!s) return end();
  if (S.qi > 0 && S.qi % 4 === 0) setTimeout(freeTip, 2500); // välillä vapaa hetki: muistutus
  S.ask = null; S.song = s; S.phase = 'intro'; drawLong(); setScene(S.playGenre === MIX ? s.g : S.playGenre); S.listened = 0; S.lastCt = 0; S.durOk = false; S.odotti = 0; S.votes = new Map(); S.host = null;
  soittonopeus(1); S.valmiit = false; eriValitse(s); // erikoiskierros (9-erikoiset.js)
  const eri = eriVaihtoehdot(s); if (!eri && ['vuosi', 'toinen'].includes(S.eri?.k)) S.eri = null;
  if (eri && MODE === 'esittaja') JomaEsittaja.merkitse([mainA(s.a)]); // sama esittäjä ei tule myöhemmin vaihtoehdoksi
  const right = eri ? eri[0] : isArt() ? mainA(s.a) : disp(s); const opts = eri ? eri[1] : shuffle([right, ...(isFilm(s) ? filmDecoys(s) : isArt() ? artistDecoys(s) : pickDecoys(s))]); S.opts = opts; S.correct = opts.indexOf(right); S.shown = 0; S.voteStart = null; S.hostT = null;
  const d = db(); const c = chanDb(d); c.played = [...new Set([...c.played, s.id])].slice(-3000); dbSave(d);
  const final = S.qi + 1 === S.total;
  const p2 = n => String(n).padStart(2, '0');
  $('qnum').textContent = (final ? 'Finaali · ' : '') + 'Kysymys ' + p2(S.qi + 1) + ' / ' + p2(S.total);
  $('qbar').innerHTML = Array.from({ length: S.total }, (_, i) => `<i class="${i <= S.qi ? (i === S.total - 1 ? 'on fin' : 'on') : ''}"></i>`).join('');
  $('gname').textContent = S.playGenre === MIX ? MIX + ' · ' + s.g : S.playGenre;
  tvOff(); showVideo(false); $('vinyl').src = 'kuvat/vinyyli.webp'; JomaVaihto.lukitut($('opts')); $('timer').textContent = ''; $('vtimer').className = 'hidden';
  if (isFilm(s) || S.eri) setP('Kuuntele', kysymys('Tunnistatko biisin?'), '');
  else setP('Kuuntele', kysymys('Tunnistatko biisin?'), 'Vaihtoehdot tulevat esiin biisin aikana. Vastaa heti kun tiedät: nopeampi oikea vastaus = enemmän pisteitä.');
  $('vcount').textContent = ''; $('voters').innerHTML = ''; $('lock').textContent = ''; $('lock').classList.remove('on');
  $('heard').innerHTML = '0:00<br>kuunneltu'; $('ring').style.setProperty('--ring', 0); $('ring').classList.remove('ready'); $('pos').textContent = ''; $('wave').style.setProperty('--prog', '0%'); drawWave(s);
  $('skipBtn').classList.add('invis'); $('stopBtn').classList.add('hidden'); $('hint').textContent = ''; $('idleBtn').textContent = 'Odota…';
  showOv('intro', `<img class="hp" src="kuvat/kuulokkeet.webp" alt=""><div class="kick">${S.eri ? `Erikoiskierros · ${S.qi + 1} / ${S.total}` : esc($('gname').textContent)}${isArt() && !eri ? ' · Arvaa esittäjä' : ''}</div><h2 class="${final ? 'fin' : ''}">${S.eri ? esc(S.eri.nimi) : final ? 'Finaali!' : 'Kysymys ' + (S.qi + 1)}</h2><div class="sub">${S.eri ? esc(S.eri.saanto) + ' Oikea vastaus vie yhden huikan pois.' : final ? 'Väärästä vastauksesta kaksi huikkaa' : (S.qi + 1) + ' / ' + S.total}</div>${S.qi === 0 && PREFS.own ? '<div class="tip">Valitse oma juomasi chatissa kirjoittamalla <b>!juoma</b> ja juoman nimi. Esim. <b>!juoma lonkero</b></div>' : ''}`);
  visSong(s); V.bpm *= S.eri?.nopeus || 1; play(s.id); // latautuu taustalla äänettömänä
  wait(6, aloita, 'Aloita biisi');
}
function aloita() { // biisi ei ole vielä alkanut soida: intro jatkuu hetken, jottei laskentaa seuraa hiljaisuus. Napin painallus ohittaa odotuksen.
  if (A.left <= 0 && !soiko() && S.odotti < INTRO_LISA) { S.odotti++; return wait(1, aloita, 'Aloita biisi'); }
  countdown();
}
function countdown() {
  S.phase = 'countdown'; let n = 3;
  const show = () => { showOv('count', `<div class="num" key="${n}">${n}</div><div class="sub">Kuuntele tarkkaan</div>`); };
  if (Mainos.on()) $('idleBtn').textContent = 'Mainos…'; else show();
  clearInterval(S.cdIv); const iv = S.cdIv = setInterval(() => { if (S.phase !== 'countdown') return clearInterval(iv); if (Mainos.on()) { n = 4; $('idleBtn').textContent = 'Mainos…'; return; } /* mainos loppuun, sitten 3-2-1 */ n--; $('idleBtn').textContent = 'Odota…'; if (n > 0) return show(); clearInterval(iv); hideOv();
    S.phase = 'listen'; S.lastCt = 0; S.listened = 0; S.stopAt = AUTO_STOP; drawLong();
    try { player.setVolume(0); player.unMute?.(); player.seekTo(eriAlkukohta(), true); player.playVideo(); } catch {}
    soittonopeus(S.eri?.nopeus || 1);
    fade(0, 100, nousu()); $('skipBtn').classList.toggle('invis', onLyhyt()); }, 1000);
}
function showOpts() { // kaikki vaihtoehdot näkyviin yhtä aikaa; tästä alkaa vastausaika ja nopeuslaskenta
  if (S.shown) return;
  S.voteStart = performance.now(); bots('vote');
  $('lock').textContent = 'Juontaja: vastaa chattiin a–d (tai näppäimet 1–4)'; $('lock').classList.remove('on');
  if (S.phase === 'listen') setP('Vastaa nyt', kysymys('Mikä biisi soi?'), 'Vastaa chattiin a, b, c tai d heti kun tiedät. Mitä nopeammin oikein, sitä enemmän pisteitä!');
  S.shown = S.opts.length;
  JomaVaihto.nayta($('opts'), S.opts, { kesto: S.phase === 'listen' ? REVEAL_S : 0 }); // biisin aikana hidas paljastus, STOPin jälkeen heti
  drawVoters();
}
function stop(ended) {
  if (S.phase !== 'listen') return;
  if (!ended && S.listened < MIN_LISTEN) return;
  S.phase = 'fade'; drawLong(); $('stopBtn').classList.add('hidden'); $('skipBtn').classList.add('invis'); $('hint').textContent = ''; $('idleBtn').textContent = 'Odota…';
  $('heard').innerHTML = fmt(S.listened) + '<br>kuunneltu'; // ei jää vanhaa "STOP itsestään" -laskuria
  setP('Stop', 'Musiikki hiljenee taustalle…', ''); $('vinyl').classList.remove('spin');
  const after = () => { if (S.phase === 'fade') vote(); }; // vaihtoehdot ja aika alkavat heti häivytyksen jälkeen
  if (ended) { player.setVolume?.(BG_VOL); filmLoop(); return after(); }
  fade(player.getVolume?.() ?? 100, BG_VOL, FADE_S, after); // ei pysäytystä: jää soimaan hiljaa
}
$('stopBtn').onclick = () => stop(false);
function vote(aika = VOTE_S, ohje = 'Viimeiset hetket vastata: a, b, c tai d.') {
  S.phase = 'vote'; showOpts();
  setP('Äänestys käynnissä', kysymys('Tunnistitko biisin?', 'Kuka esitti?'), ohje);
  drawVoters();
  const loppuu = performance.now() + aika * 1000; let left = aika; const vt = () => { $('timer').textContent = Math.max(0, left); $('vtArc').style.strokeDashoffset = 100 - 100 * Math.max(0, left) / aika; $('vtimer').classList.toggle('low', left <= 5); };
  $('vtimer').className = ''; vt();
  const iv = setInterval(() => { if (S.phase !== 'vote') return clearInterval(iv); if (kaikkiVastanneet()) { clearInterval(iv); return kaikkiValmiit(); } left = Math.round((loppuu - performance.now()) / 1000); vt(); // kellosta, ei askelista
    if (left > 0) return; clearInterval(iv);
    S.phase = 'grace'; $('vtimer').className = 'hidden'; setP('Striimiviive', 'Viimeiset vastaukset…', 'Odotetaan, että viiveellä tulevat vastaukset ehtivät mukaan.');
    later(() => { if (S.valmiit || S.phase !== 'grace') return; setP('Laskenta', 'Lasketaan ääniä…', ''); showTally(); }, JomaPisteet.vara(streamDelay()) * 1000);
    const gv = setInterval(() => { if (S.phase !== 'grace' || S.valmiit) return clearInterval(gv); if (kaikkiVastanneet()) { clearInterval(gv); kaikkiValmiit(); } }, 500); S.timers.push(gv);
  }, 1000); S.timers.push(iv);
}
function hostLock(i) {
  if (!canVote() || S.phase === 'grace' || S.host !== null || i >= S.shown) return;
  S.host = i; S.hostT = (performance.now() - S.voteStart) / 1000;
  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on'); drawVoters();
}
// juontaja vastaa chattiin kuten muut: lasketaan juontajan vastaukseksi (näppäimet 1–4 toimivat edelleen)
function hostChat(raw) {
  const i = JomaChat.kirjain(raw);
  if (!canVote()) return JNO('juontaja: ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'countdown', 'intro'].includes(S.phase) ? ', vaihtoehdot tulevat ' + OPEN_AT + ' s kohdalla' : ''));
  if (i < 0) return JNO('juontaja: ei A–D-vastaus');
  if (S.phase === 'grace') return JNO('juontajan aika loppui (viivevara on vain katsojille)');
  if (S.host !== null) return JNO('juontaja on jo vastannut (' + 'ABCD'[S.host] + ')');
  if (i >= S.opts.length) return JNO('juontaja: vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');
  if (i >= S.shown) return JNO('juontaja: vaihtoehto ' + 'ABCD'[i] + ' ei ole vielä näkyvissä');
  S.host = i; S.hostT = (performance.now() - S.voteStart) / 1000;
  $('lock').textContent = '✓ Juontajan vastaus lukittu (chat)'; $('lock').classList.add('on'); drawVoters(); JOK('JUONTAJAN vastaus ' + 'ABCD'[i]);
}

const omaAika = (t, host) => JomaPisteet.aika(t, host, streamDelay()); // vastaajan oma kello: viive vähennetään vain katsojilta
const pts = (t, host) => JomaPisteet.laske({ t, host, viive: streamDelay(), ikkuna: SPEED_S, perus: 200, lisa: SPEED_MAX });
const fmtT = t => (Math.round(t * 10) / 10).toFixed(1).replace('.', ',') + ' s';
const PIC = { 'Vastaa nyt': 'chat', 'Kuuntele': 'headphones', 'Stop': 'stop', 'Valmistaudu': 'i-timer', 'Äänestys käynnissä': 'chat', 'Striimiviive': 'i-timer', 'Laskenta': 'results', 'Paljastus': 'eye', 'Oikea vastaus': 'music' };
function setP(label, head, sub) {
  if (label != null) $('plabel').innerHTML = label ? `${ic(PIC[label] || 'i-wave')}${esc(label)}` : '';
  if (head != null && $('prompt').textContent !== head) { $('prompt').textContent = head; try { $('prompt').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch {} }
  if (sub != null) $('answer').textContent = sub;
}
function drawWave(s) { // aaltomuoto: sama biisi näyttää aina samalta
  let h = 7; for (const ch of s.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296, N = 72;
  const html = Array.from({ length: N }, (_, i) => `<i style="height:${Math.round(12 + 88 * (.35 + .65 * Math.sin(Math.PI * (i + .5) / N) ** .6) * (.3 + .7 * rnd()))}%"></i>`).join('');
  $('wave').querySelectorAll('.w').forEach(w => w.innerHTML = html);
}
$('quitBtn').onclick = () => {
  const b = $('quitBtn'), tx = b.querySelector('span');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); tx.textContent = 'Paina uudelleen: lopeta peli'; clearTimeout(b._t); return b._t = setTimeout(() => { b.classList.remove('sure'); tx.textContent = 'Genret'; }, 3000); }
  clearTimeout(b._t); b.classList.remove('sure'); tx.textContent = 'Genret';
  fade(player?.getVolume?.() ?? 50, 0, 1, () => { try { player.pauseVideo(); } catch {} }); S.queue = []; newGame();
};
function showTally() {
  S.phase = 'counting';
  const cols = S.opts.map(() => []);
  [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).forEach(([u, v]) => cols[v.i].push({ u, name: v.name, t: omaAika(v.t) }));
  if (S.host !== null) cols[S.host].unshift({ u: '__host', name: hostName(), host: 1, t: S.hostT });
  showOv('tally', `<div class="thead"><div><div class="kick">Äänten laskenta</div><h2>Kuka vastasi mitä?</h2><div class="sub" id="tsub">Nimet tulevat yksi kerrallaan…</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="tcols c${S.opts.length}" style="--tc:${S.opts.length}">${S.opts.map((o, i) => `<div class="tcol" data-i="${i}"><div class="th"><div class="l">${'ABCD'[i]}</div><span>${esc(o)}</span><span class="n">0</span></div><div class="stamp">OIKEIN ✓</div><div class="chips"></div></div>`).join('')}</div>`);
  const total = cols.reduce((n, c) => n + c.length, 0);
  const step = total ? Math.max(80, Math.min(400, 5000 / total)) : 0;
  let t = 900;
  cols.forEach((c, i) => {
    later(() => document.querySelectorAll('.tcol').forEach((el, k) => el.classList.toggle('on', k === i)), t); t += 350;
    if (!c.length) { later(() => colEl(i).querySelector('.chips').insertAdjacentHTML('beforeend', '<span class="chip none">ei ääniä</span>'), t); t += 400; }
    let n = 0;
    c.forEach(p => { const k = p.host ? n : ++n; later(() => { addChip(i, `<span class="chip ${p.host ? 'host' : ''}" data-u="${esc(p.u)}">${p.host ? '🎙 ' : ''}${esc(p.name)}${p.t != null ? ` <small class="ct">${fmtT(p.t)}</small>` : ''}</span>`); colEl(i).querySelector('.n').textContent = k; }, t); t += step; });
    t += 500;
  });
  later(() => { document.querySelectorAll('.tcol').forEach(el => el.classList.remove('on')); $('tsub').textContent = `Äänet laskettu! ${S.votes.size} vastasi chatissa.`; setP('Laskenta', 'Äänet laskettu!', ''); later(revealTally, 1800); }, t + 200);
}
// pisteet ja juomat lasketaan ja tallennetaan
function results() {
  const final = S.qi + 1 === S.total, mult = final ? 2 : 1;
  const counts = S.opts.map(() => 0); S.votes.forEach(v => counts[v.i]++);
  const n = S.votes.size, right = counts[S.correct];
  const rows = [], wrong = [];
  S.votes.forEach((v, u) => { const ok = v.i === S.correct; rows.push({ name: v.name, p: ok ? pts(v.t) : 0, d: 0, a: 1, c: ok ? 1 : 0 }); if (!ok) wrong.push({ u, name: v.name }); }); // huikat kerätään ja kirjataan juomatauolla (10-huikat.js)
  const hostOk = S.host === S.correct;
  rows.push({ name: hostName(), p: hostOk ? pts(S.hostT, true) : 0, d: 0, a: S.host === null ? 0 : 1, c: hostOk ? 1 : 0 });
  if (hostOk && n > 0 && right / n < .2 && wrong.length) S.bonusArpa = wrong.map(w => w.u); // bonushuikka arvotaan pöydässä
  record(rows);
  const fast = [...S.votes.values()].filter(v => v.i === S.correct).map(v => ({ name: v.name, t: omaAika(v.t), p: pts(v.t), raaka: v.t }));
  if (hostOk && S.hostT != null) fast.push({ name: hostName(), t: S.hostT, p: pts(S.hostT, true), raaka: S.hostT });
  fast.sort((a, b) => a.t - b.t || a.raaka - b.raaka); S.fast = fast.slice(0, 3);
  S.drinkers = { wrong, host: !hostOk, hostNone: S.host === null, bonus: null, final };
  const pois = kirjaaHuikat([...[...S.votes.entries()].map(([u, v]) => ({ u, id: v.id, name: v.name, ok: v.i === S.correct })), { u: '__host', name: hostName(), ok: hostOk, host: true }], mult); eriKuluu();
  return { counts, n, hostOk, mult, pois };
}
function revealTally() {
  S.phase = 'reveal'; const R = results();
  $('tsub').textContent = 'Ja oikea vastaus on…'; setP('Paljastus', 'Ja oikea vastaus on…', '');
  const wrongIdx = shuffle(S.opts.map((_, i) => i).filter(i => i !== S.correct));
  wrongIdx.forEach((i, j) => later(() => { colEl(i).classList.add('wrong'); }, 2200 + j * 1200));
  later(() => {
    colEl(S.correct).classList.add('right'); Nirmo.result();
    S.opts.forEach((_, i) => { const p = R.n ? Math.round(100 * R.counts[i] / R.n) : 0; colEl(i).querySelector('.n').innerHTML = `${R.counts[i]} <span class="pc">${p} %</span>`; });
    $('tsub').closest('.thead').classList.add('paljas'); // laskennan otsikko pois: tulosrivit mahtuvat sen tilalle eivätkä sarakkeet siirry alas
    $('tsub').innerHTML = S.eri?.k === 'toinen' ? `<span id="tsong">${esc(mainA(S.song.a) + ' – ' + S.eri.toinen.t)}</span><div class="filmsong">Soi: ${esc(disp(S.song))}${S.song.y ? ' (' + S.song.y + ')' : ''}</div>` // vihreällä oikea vastaus, ei soinut biisi
      : `<span id="tsong">${esc(disp(S.song))}${S.song.y ? ' (' + S.song.y + ')' : ''}</span>${isFilm(S.song) ? `<div class="filmsong">${esc(filmSong(S.song))}</div>` : ''}`;
    if (S.fast?.length) $('tsub').insertAdjacentHTML('beforeend', `<div class="fastest">⚡ ${S.fast.length > 1 ? 'Nopeimmat' : 'Nopein'} oikein: ${S.fast.map((f, k) => `<span class="nop"><b>${esc(f.name)}</b> ${fmtT(f.t)} <span>${JomaNum.html('+' + f.p, { koko: '1.5em', efekti: 'pomppu', viive: .2 + k * .25 })} p</span></span>`).join(' ')}</div>`);
    if (S.fast?.length) JomaNum.lenna('+' + S.fast[0].p, ...lentoPaikka()); // nopeimman pisteet lentävät ruudulle
    $('tsub').insertAdjacentHTML('beforeend', putkiRivi(R.pois) + huikkaRivi(S.drinkers, R.mult));
    revealStage(R); otteluKierros(R.hostOk); later(() => tvTo($('tvSlot')), 300);
    const tauko = onTauko(); wait(tauko ? 10 : 8, tauko ? toTable : () => next(), tauko ? 'Juomatauko' : nextLbl());
  }, 2200 + wrongIdx.length * 1200 + 700);
}
function lentoPaikka() { // lentävä luku ei saa peittää biisin nimeä eikä nimilappuja: oikean sarakkeen alle tai, jos sarake on pitkä, tyhjään tilaan juontajan palkin viereen
  const r = colEl(S.correct).getBoundingClientRect(), h = Math.max(48, Math.min(110, innerWidth * .07)), y = r.bottom + h * 1.3;
  return y + h * .6 < $('host').getBoundingClientRect().top ? [{ x: r.left + r.width / 2, y }, { vari: 'kulta' }] : [{ x: innerWidth * .42, y: innerHeight - h * .6 }, { vari: 'kulta', koko: Math.round(h * .6) + 'px' }];
}
function revealStage(R) {
  const els = [...$('opts').children];
  els.forEach((el, i) => { el.classList.add(i === S.correct ? 'right' : 'wrong'); const p = R.n ? Math.round(100 * R.counts[i] / R.n) : 0; el.querySelector('.pct').textContent = p + ' %'; el.querySelector('.fill').style.width = p + '%';
    if (S.host === i) el.querySelector('.wt').insertAdjacentHTML('beforeend', '<span class="tag">JUONTAJA</span>'); });
  const eri = eriPaljastus(); soittonopeus(1);
  if (eri) setP('Oikea vastaus', eri[0], eri[1] + ' · oikea vastaus oli ' + 'ABCD'[S.correct] + '.');
  else if (isFilm(S.song)) setP('Oikea vastaus', S.song.n + ' (' + S.song.y + ')', filmSong(S.song));
  else setP('Oikea vastaus', isArt() ? S.song.a.split(' ft. ')[0] : S.song.t, (isArt() ? S.song.t : S.song.a.split(' ft. ')[0]) + (S.song.y ? ' · ' + S.song.y : '') + ' · oikea vastaus oli ' + 'ABCD'[S.correct] + '.');
  $('vinyl').src = 'kuvat/vastauslevy.webp'; showVideo(true); try { player.unMute?.(); player.playVideo(); } catch {} fade(Math.min(player?.getVolume?.() ?? 0, 70), 70, 3);
  $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : R.hostOk ? 'Juontaja oikein' : 'Juontaja väärin'; $('lock').classList.toggle('on', R.hostOk);
}
function showVideo(on) { $('cover').classList.toggle('gone', on); $('media').classList.toggle('vid', on); }
function tvTo(slot) {
  const b = $('ytBox'); if (!slot || !$('media').classList.contains('vid')) return tvOff();
  const r = slot.getBoundingClientRect(); Object.assign(b.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); b.classList.add('tv'); S.tvSlot = slot;
}
function tvOff() { const b = $('ytBox'); b.classList.remove('tv'); b.removeAttribute('style'); S.tvSlot = null; }
addEventListener('resize', () => { if (S.tvSlot && document.contains(S.tvSlot)) tvTo(S.tvSlot); });
addEventListener('scroll', () => { if (S.tvSlot && document.contains(S.tvSlot)) tvTo(S.tvSlot); }, true); // 2 × 2 -laskennassa kapea näkymä voi vierittyä: video seuraa paikkaansa
// juomapöytä: väärin vastanneet siirtyvät baaripöytään, kukin oman juomansa ääreen
const nextLbl = () => S.qi + 1 >= S.total ? 'Pelin päätös' : 'Seuraava biisi';
