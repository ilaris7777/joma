/* ---------- ei soitinta: Wiki-visassa ei ole YouTubea. Taustabiitti tehdään Web Audiolla (asetus) ---------- */
let player = null;
let fadeIv;
function fade(from, to, secs, done) { clearInterval(fadeIv); done && setTimeout(done, secs * 1000); }
const Beat = (() => { // hillitty syntetisoitu taustabiitti äänestykseen ja juomiseen, voimakkuus asetuksista
  let ctx = null, gain = null, iv = null, bpm = 100, step = 0, next = 0, level = 0;
  function tick() {
    const t0 = ctx.currentTime;
    while (next < t0 + .2) {
      const s = step % 8, t = next;
      if (s === 0 || s === 4 || (level > .7 && s === 6)) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); g.gain.setValueAtTime(.9 * level, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(gain); o.start(t); o.stop(t + .24); }
      if (s % 2 === 1 && level > .3) { const b = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); b.buffer = noise(); f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(.18 * level, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); b.connect(f); f.connect(g); g.connect(gain); b.start(t); b.stop(t + .06); }
      next += 60 / bpm / 2; step++;
    }
  }
  let nb = null; const noise = () => { if (nb) return nb; nb = ctx.createBuffer(1, ctx.sampleRate * .1, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; };
  function play(b, lv) {
    bpm = b; level = lv; V.bpm = b; V.t0 = performance.now(); V.on = lv;
    if (!PREFS.beat) return stop();
    try { ctx ??= new AudioContext(); if (!gain) { gain = ctx.createGain(); gain.connect(ctx.destination); } gain.gain.value = (PREFS.beatVol ?? 35) / 100 * .5; ctx.resume?.(); } catch { return; }
    if (!iv) { next = ctx.currentTime + .05; step = 0; iv = setInterval(tick, 50); }
  }
  function stop() { clearInterval(iv); iv = null; V.on = 0; }
  return { play, stop };
})();

/* ---------- rauhallinen eteneminen: ajastin, jonka juontaja voi pysäyttää ---------- */
// wait(sekuntia, seuraava vaihe, teksti): etenee itsestään, välilyönti jatkaa heti, P pysäyttää (tilaa puhua)
const A = { fn: null, left: 0, total: 0, label: '', paused: false, hold: false };
function wait(sec, fn, label, hold) {
  A.fn = fn; A.left = A.total = sec; A.label = label; A.hold = !!hold; A.paused = hold || !$('auto').checked; drawAuto();
}
function go() { if (!A.fn) return false; const f = A.fn; A.fn = null; drawAuto(); f(); return true; }
function cancelWait() { A.fn = null; drawAuto(); }
function togglePause() { if (!A.fn || A.hold) return; A.paused = !A.paused; drawAuto(); }
setInterval(() => { if (!A.fn || A.paused) return; A.left -= .1; if (A.left <= 0) go(); else drawAuto(); }, 100);
function drawAuto() {
  const on = !!A.fn;
  $('autoBox').classList.toggle('hidden', !on);
  $('nextBtn').classList.toggle('hidden', !on);
  $('idleBtn').classList.toggle('hidden', on);
  if (!on) { $('pauseBtn').classList.add('invis'); return; }
  const auto = $('auto').checked && !A.hold;
  $('nextLbl').textContent = A.label;
  $('autoLbl').textContent = !auto ? 'Odottaa juontajaa' : A.paused ? 'Tauko, P jatkaa ajastinta' : 'Itsestään ' + Math.ceil(A.left) + ' s kuluttua';
  $('autoTrack').classList.toggle('hidden', !auto);
  $('pauseBtn').classList.toggle('invis', !auto);
  $('autoBar').style.width = (100 * (1 - A.left / A.total)) + '%';
  $('pauseBtn').textContent = A.paused ? 'Jatka ajastinta' : 'Tauko ⏸';
}
$('pauseBtn').onclick = togglePause;
$('nextBtn').onclick = go;
const streamDelay = () => +$('delay').value;

/* ---------- pelin kulku ---------- */
const VOTE_BASE = () => +($('voteS')?.value || 20);
const SPECIALS = ['vuosiluku', 'kuka olen', 'suosio', 'lause'];
function start() {
  if (!isTest() && !S.channel) { $('startMsg').textContent = 'Yhdistä ensin Twitch-kanava.'; return; }
  S.total = +$('count').value; S.game = {}; S.kip = new Map(); S.qi = -1; S.said = new Set(); S.qUsed = new Set(); S.cuse = {}; S.lastCodes = null; S.lastAsk = -9; S.answers = []; S.ask = null; stopLoop(); bots('pick');
  S.tipSeen = new Set(); S.newbies = []; clearTimeout(S.tipT); S.tipT = null; S.lastTip = 0; setTimeout(() => drinkTip('Valitse oma juomasi', TIP_TXT, 13000), 3500); Nirmo.gameStart(); // pelin alku
  WQ.reset(); WQ.setDiff(+PREFS.diff || 2); S.specials = shuffle(SPECIALS_ALL); S.bank = 0; S.saboNext = null; S.sabo = null; S.saboVotes = {}; setTimeout(drawBank, 50); S.voteTopic = S.genre === CHATVOTE;
  scrollTo(0, 0); $('setup').classList.add('hidden'); $('game').classList.remove('hidden'); $('chTagT').textContent = S.channel ? '#' + S.channel : 'testitila';
  ['01-Savubaari', '02-Tammipöytä', '13-Savu', '14-Shottirivi'].forEach(f => prefetch('baari/' + f + '.webp'));
  setTimeout(() => BiisiSeats.drinks.forEach((d, k) => setTimeout(() => prefetch('baari/' + d[0] + '.webp'), k * 80)), 4000);
  if (S.voteTopic) genreVote(() => { S.qi++; loadQuestion(); }); else begin(S.genre);
}
function genreVote(after) {
  S.phase = 'gvote'; S.gvotes = new Map(); S.gopts = [...shuffle(TOPICS.filter(t => t !== MIX && t !== S.playGenre)).slice(0, 2), MIX]; // Sekalainen on aina tarjolla
  let left = 15 + streamDelay(); drawGVote(left); bots('gvote'); Beat.play(96, .45);
  clearInterval(S.gIv); const iv = S.gIv = setInterval(() => { left--; const el = $('gtime'); if (el) el.textContent = Math.max(0, left); if (left <= 0) { clearInterval(iv);
    const c = [0, 0, 0]; S.gvotes.forEach(v => c[v]++); const max = Math.max(...c); const win = shuffle([0, 1, 2].filter(i => c[i] === max))[0];
    S.phase = 'gdone'; Beat.stop();
    [...document.querySelectorAll('.gopts .opt')].forEach((el, i) => el.classList.add(i === win ? 'right' : 'wrong'));
    $('gsub').textContent = 'Chat valitsi: ' + S.gopts[win]; sfx('ok'); S.playGenre = S.gopts[win]; setScene(S.playGenre);
    wait(5, after, S.qi < 0 ? 'Aloita peli' : 'Seuraava kysymys'); } }, 1000);
}
function drawGVote(left) {
  const c = [0, 0, 0]; S.gvotes.forEach(v => c[v]++);
  const t = left ?? $('gtime')?.textContent ?? '';
  if (!document.querySelector('.gopts')) showOv('gvote', `<h2 style="font-size:clamp(40px,6vw,90px)">Chat valitsee aiheen</h2><div class="sub" id="gsub">Kirjoita chattiin !1, !2 tai !3 · <span id="gtime">${t}</span> s</div>
    <div class="gopts" style="width:min(900px,100%)">${S.gopts.map((g, i) => `<div class="opt" style="animation-delay:${.3 + i * .35}s"><div class="thumb ticon" style="--ta:${th(g).a};--tl:${th(g).l}">${ic(th(g).i)}</div><div class="fill"></div><div class="l">${i + 1}</div><span>${esc(g)}</span><span class="pct">0</span></div>`).join('')}</div>`);
  [...document.querySelectorAll('.gopts .opt')].forEach((el, i) => { el.querySelector('.pct').textContent = c[i]; el.querySelector('.fill').style.width = (S.gvotes.size ? 100 * c[i] / S.gvotes.size : 0) + '%'; });
}
function begin(topic) { S.playGenre = topic; S.qi++; loadQuestion(); }
// erikoiskierrokset: noin joka neljäs kysymys, ei finaalissa
const SPF = () => +PREFS.spFreq || 4;
const isSpecial = i => PREFS.special !== false && S.total >= 2 * SPF() && (i + 1) % SPF() === 0 && i + 1 < S.total;
// selvä vastausmuoto jokaiseen kysymykseen (Ilari 2026-12-18): mitä chattiin kirjoitetaan, esimerkin kanssa
function afmt(q) {
  const k = (...c) => c.map(x => `<code>${esc(x)}</code>`).join('<i>tai</i>');
  let ex, how;
  if (q.kind === 'year' && q.num) { ex = k('25', '1500'); how = `Pelkkä luku numeroina${q.unit ? ' (' + esc(q.unit) + ')' : ''}. Lähimmät voittavat, kauimpana olleet juovat. Vain ensimmäinen viesti lasketaan.`; }
  else if (q.kind === 'year') { ex = k('1987'); how = 'Pelkkä vuosiluku numeroina, esim. 1987. Ennen ajanlaskun alkua: 500 eaa. Vain ensimmäinen viesti lasketaan.'; }
  else if (q.kind === 'order') { ex = k('bdac'); how = `Neljä kirjainta peräkkäin järjestyksessä ${esc(q.text.replace(/^Järjestä\s*/i, ''))}. Vähintään 2 oikeaa paikkaa pelastaa.`; }
  else if (q.kind === 'free') { ex = '<code class="wide">artikkelin nimi</code><i>esim.</i><code class="wide">Suomi</code>'; how = 'Tässä EI ole vaihtoehtoja a–d. Kirjoita chattiin sen Wikipedia-artikkelin nimi, jonka johdantoa luetaan (henkilö, maa, kaupunki, elokuva tai yhtye). Kirjoitusvirheet sallitaan. Saat arvata monta kertaa, nopein oikea voittaa.'; }
  else if (q.kind === 'race') { ex = k('!1', '!2', '!3'); how = 'Äänestä joka askeleella, mihin linkkiin mennään.'; }
  else { const n = q.opts?.length || 3; ex = k(...'abcd'.slice(0, n)); how = `Yksi kirjain chattiin. Vain ensimmäinen vastaus lasketaan${S.sabo?.piilota ? '' : ''}.`; }
  return `<div class="af-h">Vastaa chattiin${q.kind === 'year' || q.kind === 'free' ? ' · ei a–d' : ''}</div><div class="af-ex">${ex}</div><div class="af-t">${how}</div>`;
}
async function loadQuestion() {
  cancelWait(); clearLater(); Beat.stop();
  if (S.qi >= S.total) return end();
  if (S.qi > 0 && S.qi % 4 === 0) setTimeout(freeTip, 2500); // välillä vapaa hetki: muistutus
  const sp = isSpecial(S.qi) ? S.specials[(Math.floor((S.qi + 1) / SPF()) - 1) % S.specials.length] : null;
  S.ask = null; S.phase = 'intro'; S.votes = new Map(); S.host = null; S.hostY = ''; S.sum = null; S.factHtml = ''; S.firstOk = null; S.hostOk = null; S.hostChatOk = false; S.readAt = 0; S.race = null;
  S.sabo = S.saboNext; S.saboNext = null; drawBank();
  let q = WQ.make(S.playGenre, sp) || WQ.make(S.playGenre) || WQ.make(MIX);
  if (!q) { toast('Kysymyksiä ei saatu luotua'); return end(); }
  const final = S.qi + 1 === S.total;
  setScene(S.playGenre); hideMediaBits();
  const rimg = roundImg(q, final);
  const sabTxt = S.sabo ? `<div class="tip sab">Chatin sabotaasi: ${Object.keys(S.sabo).map(k => esc(SABO[k][1])).join(' · ')}</div>` : '';
  showOv('intro', `<div class="iemb${rimg ? ' img' : ''}" style="--ta:${th(S.playGenre).a};--tl:${th(S.playGenre).l}">${rimg || ic(th(S.playGenre).i)}</div><div class="kick">${esc(S.playGenre === MIX ? MIX + ' · ' + q.topic : S.playGenre)}${q.cmpName && !sp ? ' · ' + esc(q.cmpName) : ''}</div><h2 class="${final ? 'fin' : ''}">${final ? 'Finaali!' : sp ? SPN[sp] : 'Kysymys ' + (S.qi + 1)}</h2><div class="sub">${final ? 'Väärin vastanneet juovat tuplasti' : sp ? SPD[sp] : (S.qi + 1) + ' / ' + S.total}</div>${sabTxt}${S.qi === 0 && PREFS.own ? '<div class="tip">Valitse oma juomasi chatissa kirjoittamalla <b>!juoma</b> ja juoman nimi. Esim. <b>!juoma lonkero</b></div>' : ''}`);
  if (q.needLause) { // lause haetaan Wikipediasta; jos ei onnistu, tilalle tavallinen kysymys
    const s = await wikiSummary(q).catch(() => null);
    const l = s && maskLause(s.extract, q.ans);
    if (l) { q.lause = l; S.sum = s; } else q = WQ.make(S.playGenre, 'suosio') || WQ.make(S.playGenre);
  }
  if (q.needIntro) { const s = await wikiSummary(q).catch(() => null); const c = s && introClues(s.extract, q.ans); if (c) { q.clues = c; q.clueSrc = 'wiki'; S.sum = s; } }
  if (q.kind === 'race' && !(await raceStart(q))) { q = WQ.make(S.playGenre, 'kartta') || WQ.make(S.playGenre); S.race = null; }
  S.q = q; S.opts = q.opts; S.correct = q.correct;
  $('afmt').innerHTML = afmt(q); $('afmt').classList.toggle('hidden', q.kind === 'race');
  if (q.img) { preload(q.img); }
  if (!S.sum) wikiSummary(q).then(s => { if (S.q === q) S.sum = s; }).catch(() => {});
  const p2 = n => String(n).padStart(2, '0');
  $('qnum').textContent = (final ? 'Finaali · ' : '') + 'Kysymys ' + p2(S.qi + 1) + ' / ' + p2(S.total);
  $('qbar').innerHTML = Array.from({ length: S.total }, (_, i) => `<i class="${i <= S.qi ? (i === S.total - 1 ? 'on fin' : 'on') : ''} ${isSpecial(i) ? 'sp' : ''}"></i>`).join('');
  $('gname').textContent = S.playGenre === MIX ? MIX + ' · ' + q.topic : S.playGenre;
  $('qtype').textContent = spName(q) || q.cmpName || (q.img ? 'Kuvakysymys' : '');
  const eimg = roundImg(q, final); $('emblem').innerHTML = eimg || ic(th(q.topic).i); $('emblem').classList.toggle('img', !!eimg); $('emblem').style.cssText = `--ta:${th(q.topic).a};--tl:${th(q.topic).l}`;
  $('opts').innerHTML = q.kind === 'year' || q.kind === 'free' || q.kind === 'race' ? `<div class="yearbox locked"><span>${q.kind === 'free' ? 'Artikkelin nimi chattiin' : q.kind === 'race' ? 'Chat ohjaa' : q.num ? 'Luku chattiin' : 'Vuosiluku chattiin'}</span><b>????</b></div>` : [39, 48, 32, 41].slice(0, q.kind === 'order' ? 4 : q.opts.length).map((w, i) => `<div class="opt locked"><div class="l">${'ABCD'[i]}</div><span class="mask" style="width:${w}%"></span>${ic('lock')}</div>`).join(''); $('timer').textContent = '';
  setP('Kysymys', 'Kysymys tulee…', ''); $('vcount').textContent = ''; $('voters').innerHTML = ''; $('lock').textContent = ''; $('lock').classList.remove('on');
  $('hint').textContent = ''; $('idleBtn').textContent = 'Odota…';
  if (q.kind === 'race') { setP('Erikoiskierros', q.text, 'Chat äänestää joka askeleella, mihin linkkiin mennään. Jos maaliin ei päästä ' + S.race.max + ' askeleessa, juontaja juo.'); return wait(6, () => { hideOv(); raceStep(); }, 'Aloita kilpajuoksu'); }
  wait(5, readQ, 'Näytä kysymys');
}
const SPN = { 'vuosiluku': 'Vuosilukuarvaus', 'kuka olen': 'Kuka olen?', 'suosio': 'Suosiotaisto', 'lause': 'Mihin lause kuuluu?' };
const SPD = { 'vuosiluku': 'Kirjoita vuosiluku chattiin. Lähin voittaa', 'kuka olen': 'Vihjeet paljastuvat yksi kerrallaan', 'suosio': 'Mistä on kirjoitettu useimmalla kielellä?', 'lause': 'Lause on poimittu Wikipediasta' };
function hideMediaBits() { ['qpic', 'clues', 'lause', 'fact', 'qmap'].forEach(id => $(id)?.classList.add('hidden')); $('qimg').style.cssText = ''; $('qpic').classList.remove('zoom'); $('disc').classList.remove('hidden'); $('cover').classList.remove('img'); }
// kysymys näkyviin: juontaja lukee sen ääneen, vaihtoehdot tulevat yksi kerrallaan
function readQ() {
  hideOv(); const q = S.q; S.phase = 'read'; S.readAt = performance.now();
  setP(q.special ? 'Erikoiskierros' : 'Kysymys', q.text, q.sub || '');
  if (q.zoom) { $('qpic').classList.add('zoom'); $('qimg').style.cssText = `transform-origin:${q.zoom[0]}% ${q.zoom[1]}%;transform:scale(7);filter:blur(2px)`; }
  if (q.map) { $('qmap').innerHTML = mapSvg(q.map); $('qmap').classList.remove('hidden'); $('disc').classList.add('hidden'); }
  if (q.img) { $('qimg').src = q.img; $('qimg').alt = ''; $('qpic').classList.remove('hidden'); $('qpic').classList.toggle('flag', !!q.flag); $('disc').classList.add('hidden'); $('cover').classList.add('img'); }
  if (q.lause) { $('lause').innerHTML = `<small>Wikipedia</small><p>”${esc(q.lause)}”</p>`; $('lause').classList.remove('hidden'); $('disc').classList.add('hidden'); }
  const allClues = q.special === 'nimittaja';
  if (q.clues) { $('clues').innerHTML = q.clues.map((c, i) => `<div class="clue${allClues ? ' on' : ''}" data-i="${i}"><b>${i + 1}</b><span>${i && !allClues ? (q.kind === 'free' ? 'Lause ' : 'Vihje ') + (i + 1) + ' paljastuu äänestyksen aikana' : esc(c)}</span></div>`).join(''); $('clues').classList.remove('hidden'); $('clues').children[0].classList.add('on'); $('clues').classList.toggle('intro', q.kind === 'free'); $('disc').classList.add('hidden'); }
  if (q.kind === 'year' || q.kind === 'free') { $('opts').innerHTML = `<div class="yearbox"><span>${q.kind === 'free' ? 'Kirjoita artikkelin nimi chattiin (ei a–d)' : q.num ? 'Luku chattiin' + (q.unit ? ' (' + esc(q.unit) + ')' : '') : 'Vuosiluku chattiin'}</span><b>????</b></div>`; }
  else if (q.kind === 'order') $('opts').innerHTML = q.items.map((o, i) => `<div class="opt" style="animation-delay:${.5 + i * .6}s"><div class="fill"></div><div class="l">${'ABCD'[i]}</div><span>${esc(o)}</span><span class="pct"></span></div>`).join('');
  else $('opts').innerHTML = q.opts.map((o, i) => `<div class="opt${q.optImgs ? ' oimg' : ''}" style="animation-delay:${.5 + i * .7}s"><div class="fill"></div><div class="l">${'ABCD'[i]}</div>${q.optImgs ? `<img src="${esc(q.optImgs[i])}" alt="">` : ''}<span>${esc(o)}</span><span class="pct"></span></div>`).join('');
  if (q.kind === 'abc' || q.kind === 'order') (q.items || q.opts).forEach((_, i) => later(() => sfx('tick'), 500 + i * 700));
  if (S.sabo?.piilota && q.kind === 'abc') { S.hidden = Math.floor(Math.random() * q.opts.length); $('opts').children[S.hidden]?.classList.add('sabhide'); }
  $('lock').textContent = q.kind === 'year' ? `Juontaja: näppäile ${q.num ? 'luku' : 'vuosi'} ja paina Enter (voit lukita jo nyt)` : q.kind === 'order' ? 'Juontaja: näppäile järjestys numeroilla 1–4, vanhin ensin' : q.kind === 'free' ? 'Juontaja: sano vastauksesi ääneen ja paina heti Enter' : `Juontaja: lukitse vastaus näppäimellä 1${q.opts.length > 2 ? ', 2 tai 3' : ' tai 2'} (voit lukita jo nyt)`;
  if (S.sabo?.kiire && q.kind !== 'free') { $('lock').textContent += ' · KIIRE: 6 s aikaa!'; later(() => { if (S.host === null) { $('lock').textContent = 'Aika loppui! Chatin sabotaasi: juontaja ei ehtinyt vastata'; $('lock').classList.remove('on'); sfx('buzz'); } }, 6000); }
  wait(q.kind === 'year' ? 5 : q.kind === 'order' ? 8 : 7, vote, 'Avaa äänestys');
}
function vote() {
  const q = S.q; S.phase = 'vote'; S.voteStart = performance.now(); S.voteS = q.special === 'kuka' ? Math.max(28, VOTE_BASE() + 8) : q.kind === 'free' ? Math.max(40, VOTE_BASE() + 20) : q.kind === 'order' ? VOTE_BASE() + 10 : q.zoom ? VOTE_BASE() + 4 : q.kind === 'year' ? VOTE_BASE() + 5 : VOTE_BASE();
  setP('Äänestys käynnissä', null, q.kind === 'year' ? (q.num ? 'Kirjoita luku chattiin. Vain ensimmäinen luku lasketaan.' : 'Kirjoita vuosiluku chattiin, esim. 1987. Vain ensimmäinen viesti lasketaan.') : q.kind === 'order' ? 'Kirjoita chattiin järjestys neljällä kirjaimella, vanhin ensin (esim. bdac).' : q.kind === 'free' ? 'Ei a–d! Kirjoita chattiin artikkelin nimi, esim. Suomi. Voit arvata monta kertaa.' : `Vastaa chattiin ${q.opts.length > 3 ? 'a, b, c tai d' : q.opts.length > 2 ? 'a, b tai c' : 'a tai b'}.`);
  if (S.host === null && !rushOver()) $('lock').textContent = q.kind === 'year' ? `Juontaja: näppäile ${q.num ? 'luku' : 'vuosi'} ja paina Enter` : q.kind === 'order' ? 'Juontaja: näppäile järjestys 1–4' : q.kind === 'free' ? 'Juontaja: sano vastaus ääneen ja paina Enter' : 'Juontaja: lukitse vastaus näppäimellä 1' + (q.opts.length > 2 ? ', 2 tai 3' : ' tai 2');
  if (q.kind === 'year' || q.kind === 'free') $('opts').querySelector('.yearbox')?.classList.add('open');
  if (S.hidden != null) { $('opts').children[S.hidden]?.classList.remove('sabhide'); S.hidden = null; }
  if (q.zoom) requestAnimationFrame(() => { $('qimg').style.transition = `transform ${S.voteS * .85}s cubic-bezier(.3,0,.4,1), filter 4s`; $('qimg').style.transform = 'scale(1)'; $('qimg').style.filter = 'none'; });
  drawVoters(); bots('vote'); Beat.play(q.special === 'kuka' ? 92 : 104, .55);
  let left = S.voteS; $('timer').textContent = left;
  if (q.clues && q.special !== 'nimittaja') q.clues.forEach((c, i) => { if (i) later(() => { const el = $('clues').children[i]; el.querySelector('span').textContent = c; el.classList.add('on', 'new'); sfx('ok'); }, i * (S.voteS - 4) / q.clues.length * 1000); });
  clearInterval(S.vIv); const iv = S.vIv = setInterval(() => { left--; $('timer').textContent = Math.max(0, left); if (left <= 5 && left > 0) sfx('tick');
    if (left > 0) return; clearInterval(iv);
    S.phase = 'grace'; $('timer').textContent = ''; setP('Striimiviive', null, 'Odotetaan, että viiveellä tulevat vastaukset ehtivät mukaan.');
    later(() => { Beat.stop(); setP('Laskenta', null, ''); q.kind === 'year' ? showTallyYear() : q.kind === 'order' ? showTallyOrder() : q.kind === 'free' ? showTallyFree() : showTally(); }, streamDelay() * 1000);
  }, 1000);
}
function drawVoters() { // juontaja lasketaan mukaan, kun hän on lukinnut vastauksensa (näppäimillä tai chattiin)
  const h = S.host !== null && S.host !== undefined;
  $('vcount').textContent = (S.votes.size + (h ? 1 : 0)) + ' vastannut';
  $('voters').innerHTML = (h ? `<span class="hostv">${esc(hostName())}</span>` : '') + [...S.votes.values()].slice(-40).map(v => `<span>${esc(v.name)}</span>`).join('');
}
function hostLock(i) {
  if (!['read', 'vote'].includes(S.phase) || S.host !== null || S.q?.kind !== 'abc' || i >= S.q.opts.length || rushOver()) return;
  S.host = i; S.hostT = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000;
  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on'); drawVoters();
}
// juontaja vastaa chattiin kuten muut: kaikki vastausmuodot lasketaan juontajan vastaukseksi (näppäimet toimivat edelleen)
function hostChat(raw) {
  const q = S.q, t = raw.trim(), lt = t.toLowerCase();
  if (!q || !['read', 'vote', 'grace'].includes(S.phase) || S.host !== null || rushOver()) return;
  const now = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000;
  const lock = (v, txt) => { S.host = v; S.hostT = now; $('lock').textContent = '✓ ' + txt + ' (chat)'; $('lock').classList.add('on'); drawVoters(); };
  if (q.kind === 'abc') { const m = lt.match(/^!?([abcd1234])(?![\w])/); if (!m) return; const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i < q.opts.length) lock(i, 'Juontajan vastaus lukittu'); return; }
  if (q.kind === 'year') {
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return; }
    else { const ym = t.match(/(?:^|[^\d])(\d{1,4})(?!\d)\s*(eaa|ekr|bc|eKr)?/i); if (!ym || (!ym[2] && ym[1].length < 3)) return; y = +ym[1] * (ym[2] ? -1 : 1); }
    S.hostY = String(y); lock(y, `Juontajan ${q.num ? 'luku' : 'vuosi'} lukittu (piilossa)`); return;
  }
  if (q.kind === 'order') { const m = lt.replace(/[\s,\-]/g, '').match(/^!?([abcd]{4})$/); if (!m || new Set(m[1]).size < 4) return; S.hostY = m[1]; lock(m[1], 'Juontajan järjestys lukittu (piilossa)'); return; }
  if (q.kind === 'free') { if (q.alts.some(a => fuzzy(t.replace(/^!/, ''), a))) { S.hostOk = true; S.hostChatOk = true; lock(1, `Juontaja arvasi oikein chatissa (${now.toFixed(1)} s)`); sfx('ok'); } return; }
}

function hostYearKey(k) { // vuosilukuarvaus: numerot, askelpalautin ja Enter
  if (!['read', 'vote'].includes(S.phase) || S.q?.kind !== 'year' || S.host !== null || rushOver()) return false;
  if (/^[0-9]$/.test(k) && S.hostY.length < (S.q.num ? 9 : 4)) S.hostY += k;
  else if (k === 'Backspace') S.hostY = S.hostY.slice(0, -1);
  else if (k === 'Enter' && S.hostY) { S.host = +S.hostY; S.hostT = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000; $('lock').textContent = `✓ Juontajan ${S.q.num ? 'luku' : 'vuosi'} lukittu (piilossa)`; $('lock').classList.add('on'); return true; }
  else return false;
  $('lock').textContent = `Juontajan ${S.q.num ? 'luku' : 'vuosi'}: ` + (S.hostY || '_') + ' · Enter lukitsee'; return true;
}
const pts = t => S.q?.special === 'kuka' ? 100 + Math.round(100 * Math.max(0, 1 - t / S.voteS)) : 100 + Math.round(50 * Math.max(0, 1 - t / (S.voteS || VOTE_BASE())));
const PIC = { 'Kysymys': 'wiki', 'Erikoiskierros': 'star', 'Valmistaudu': 'timer', 'Äänestys käynnissä': 'chat', 'Striimiviive': 'timer', 'Laskenta': 'results', 'Paljastus': 'eye', 'Oikea vastaus': 'check' };
function setP(label, head, sub) {
  if (label != null) $('plabel').innerHTML = label ? `${ic(PIC[label] || 'wave')}${esc(label)}` : '';
  if (head != null && $('prompt').textContent !== head) { $('prompt').textContent = head; $('prompt').classList.toggle('long', head.length > 70); try { $('prompt').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch {} }
  if (sub != null) $('answer').textContent = sub;
}
$('quitBtn').onclick = () => {
  const b = $('quitBtn'), tx = b.querySelector('span');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); tx.textContent = 'Paina uudelleen: lopeta peli'; return setTimeout(() => { b.classList.remove('sure'); tx.textContent = 'Aiheet'; }, 3000); }
  b.classList.remove('sure'); tx.textContent = 'Aiheet'; Beat.stop(); clearInterval(S.vIv); clearInterval(S.gIv);
  S.total = 0; newGame();
};

/* ---------- Wikipedia: tiivistelmä paljastukseen ja lausekysymykseen (haetaan pelin aikana, toimii ilman avaimia) ---------- */
const SUMC = new Map();
async function wikiSummary(q) {
  const key = q.q || q.wiki; if (!key) return null;
  if (SUMC.has(key)) return SUMC.get(key);
  const p = (async () => {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 6000);
    try {
      let title = q.wiki;
      if (q.q) {
        const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(q.q)}&props=sitelinks&sitefilter=fiwiki&format=json&origin=*`, { signal: ctl.signal }).then(r => r.json());
        title = r?.entities?.[q.q]?.sitelinks?.fiwiki?.title || title;
      }
      const s = await fetch('https://fi.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(String(title).replace(/ /g, '_')), { signal: ctl.signal }).then(r => r.ok ? r.json() : null);
      if (!s || s.type === 'disambiguation' || !s.extract) return null;
      return { title: s.title, extract: s.extract, img: s.thumbnail?.source || '', url: s.content_urls?.desktop?.page || '' };
    } finally { clearTimeout(tm); }
  })().catch(() => null);
  SUMC.set(key, p); return p;
}
function maskLause(text, ans) {
  if (!text) return null;
  let t = text.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const sents = t.match(/[^.!?]+[.!?]+/g) || [t];
  t = sents.slice(0, 2).join(' ').trim(); if (t.length > 260) t = sents[0].trim();
  if (t.length < 40 || t.length > 300) return null;
  const words = String(ans).split(/[\s\-–,:]+/).filter(w => w.length >= 3);
  for (const w of words) { const stem = w.slice(0, Math.max(3, w.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); t = t.replace(new RegExp(stem + '[\\p{L}]*', 'giu'), '▇▇▇'); }
  if (!t.includes('▇▇▇')) return null;
  return t;
}
function factHtml(q, sum) {
  const im = sum?.img || q.img2 || q.img || '';
  const list = q.facts ? `<ul class="flist">${q.facts.map(([n, v]) => `<li class="${n === q.ans ? 'ok' : ''}"><span>${esc(n)}</span><b>${esc(v)}</b></li>`).join('')}</ul>` : '';
  let txt = sum?.extract || q.fact || '';
  if (txt.length > 330) txt = txt.slice(0, 330).replace(/\s+\S*$/, '') + '…';
  return `<div class="fcard">${im ? `<div class="fimg${q.flag ? ' flag' : ''}"><img src="${esc(im)}" alt=""></div>` : ''}<div class="ftxt"><small>${sum ? 'Wikipedia · ' + esc(sum.title) : 'Wikidata'}</small>${list}<p>${esc(txt)}</p></div></div>`;
}

// äänten laskenta: nimet tulevat vaihtoehdoittain yksi kerrallaan
const colEl = i => document.querySelector(`.tcol[data-i="${i}"]`);
function showTally() {
  S.phase = 'counting'; $('afmt').classList.add('hidden');
  const cols = S.opts.map(() => []);
  [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).forEach(([u, v]) => cols[v.i].push({ u, name: v.name }));
  if (S.host !== null) cols[S.host].unshift({ u: '__host', name: hostName(), host: 1 });
  showOv('tally', `<div class="thead"><div><div class="kick">Äänten laskenta</div><h2>${esc(S.q.text)}</h2><div class="sub" id="tsub">Nimet tulevat yksi kerrallaan…</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="tcols c${S.opts.length}" style="--tc:${S.opts.length}">${S.opts.map((o, i) => `<div class="tcol" data-i="${i}"><div class="th"><div class="l">${'ABCD'[i]}</div><span>${esc(o)}</span><span class="n">0</span></div><div class="stamp">OIKEIN ✓</div><div class="chips"></div></div>`).join('')}</div>`);
  const total = cols.reduce((n, c) => n + c.length, 0);
  const step = total ? Math.max(170, Math.min(450, 8000 / total)) : 0;
  let t = 900;
  cols.forEach((c, i) => {
    later(() => document.querySelectorAll('.tcol').forEach((el, k) => el.classList.toggle('on', k === i)), t); t += 350;
    if (!c.length) { later(() => colEl(i).querySelector('.chips').insertAdjacentHTML('beforeend', '<span class="chip none">ei ääniä</span>'), t); t += 400; }
    let n = 0;
    c.forEach(p => { const k = p.host ? n : ++n; later(() => { colEl(i).querySelector('.chips').insertAdjacentHTML('beforeend', `<span class="chip ${p.host ? 'host' : ''}" data-u="${esc(p.u)}">${p.host ? '🎙 ' : ''}${esc(p.name)}</span>`); colEl(i).querySelector('.n').textContent = k; sfx('tick'); }, t); t += step; });
    t += 500;
  });
  later(() => { document.querySelectorAll('.tcol').forEach(el => el.classList.remove('on')); $('tsub').textContent = `Äänet laskettu! ${S.votes.size} vastasi chatissa.`; setP('Laskenta', null, 'Äänet laskettu!'); wait(4, revealTally, 'Paljasta oikea vastaus'); }, t + 200);
}
// vuosilukuarvaus: arvaukset aikajanalle, lähin voittaa
function showTallyYear() {
  S.phase = 'counting'; $('afmt').classList.add('hidden'); const q = S.q;
  const gs = [...S.votes.entries()].map(([u, v]) => ({ u, name: v.name, y: v.y, t: v.t }));
  if (S.host !== null) gs.push({ u: '__host', name: hostName(), y: S.host, host: 1 });
  const ys2 = gs.map(g => g.y).concat([q.y]); let lo = Math.min(...ys2), hi = Math.max(...ys2);
  const lg = q.num && lo > 0 && hi / lo > 30; const f = v => lg ? Math.log10(Math.max(v, lo / 2)) : v; // suurille luvuille logaritminen asteikko
  const pad = Math.max(q.num ? (f(hi) - f(lo)) * .06 || 1 : 3, (f(hi) - f(lo)) * .08);
  S.yr = { lo: f(lo) - pad, hi: f(hi) + pad, lg };
  const pos = y => (100 * (f(y) - S.yr.lo) / (S.yr.hi - S.yr.lo)).toFixed(2) + '%';
  const axl = v => q.num ? fmtNum(lg ? 10 ** v : v) : Math.round(v);
  showOv('tally ytally', `<div class="thead"><div><div class="kick">${q.num ? 'Lähimmäs' : 'Vuosilukuarvaus'}</div><h2>${esc(q.text)}</h2><div class="sub" id="tsub">Arvaukset aikajanalle…</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="yline"><div class="yaxis"><span>${axl(S.yr.lo)}</span><span>${axl(S.yr.hi)}</span></div><div class="ypins" id="ypins"></div><div class="ytrue hidden" id="ytrue" style="left:${pos(q.y)}"><b>${esc(q.ans)}</b></div></div>
    <div class="ychips" id="ychips"></div>`);
  const sorted = gs.slice().sort((a, b) => a.y - b.y);
  const step = sorted.length ? Math.max(150, Math.min(420, 7000 / sorted.length)) : 0; let t = 700;
  sorted.forEach((g, k) => later(() => { $('ypins').insertAdjacentHTML('beforeend', `<i class="${g.host ? 'host' : ''}" data-u="${esc(g.u)}" style="left:${pos(g.y)};--row:${k % 4}"><em>${esc(g.name)} ${yfmt(g.y)}</em></i>`); sfx('tick'); }, t += step));
  const cg = gs.filter(g => !g.host).map(g => g.y).sort((a, b) => a - b);
  const avg = !cg.length ? null : q.num ? cg[Math.floor(cg.length / 2)] : Math.round(cg.reduce((s, y) => s + y, 0) / cg.length); // luvuissa mediaani (yksi villi arvaus ei vie keskiarvoa)
  S.yAvg = avg;
  later(() => { if (avg != null) $('ypins').insertAdjacentHTML('beforeend', `<i class="avg" style="left:${pos(avg)}"><em>Chatin ${q.num ? 'mediaani' : 'keskiarvo'} ${yfmt(avg)}</em></i>`); $('tsub').textContent = `${S.votes.size} arvausta. ${avg != null ? 'Chatin ' + (q.num ? 'mediaani' : 'keskiarvo') + ': ' + yfmt(avg) + '.' : ''}`; setP('Laskenta', null, 'Arvaukset laskettu!'); wait(4, revealYear, q.num ? 'Paljasta oikea luku' : 'Paljasta oikea vuosi'); }, t + 600);
}
// pisteet ja juomat lasketaan ja tallennetaan
function results() {
  const final = S.qi + 1 === S.total, mult = mul(final);
  const counts = S.opts.map(() => 0); S.votes.forEach(v => counts[v.i]++);
  const n = S.votes.size, right = counts[S.correct];
  const rows = [], wrong = [];
  S.votes.forEach((v, u) => { const ok = v.i === S.correct; rows.push({ name: v.name, p: ok ? pts(v.t) : 0, d: ok ? 0 : mult, a: 1, c: ok ? 1 : 0 }); if (!ok) wrong.push({ u, name: v.name }); });
  const hostOk = S.host === S.correct;
  rows.push({ name: hostName(), p: hostOk ? pts(S.hostT) : 0, d: hostOk ? 0 : mult, a: 1, c: hostOk ? 1 : 0 });
  let bonus = null;
  if (hostOk && n > 0 && right / n < .2 && wrong.length) { bonus = shuffle(wrong)[0].name; rows.push({ name: bonus, p: 0, d: 1, a: 0 }); }
  record(rows); bank(rows);
  S.drinkers = { wrong, host: !hostOk, hostNone: S.host === null, bonus, final };
  return { counts, n, hostOk };
}
function resultsYear() {
  const q = S.q, final = S.qi + 1 === S.total, mult = mul(final), rows = [], wrong = [];
  let best = Infinity; S.votes.forEach(v => { best = Math.min(best, Math.abs(v.y - q.y)); });
  let within = 0;
  S.votes.forEach((v, u) => { const d = Math.abs(v.y - q.y), ok = d <= q.tol; if (ok) within++;
    rows.push({ name: v.name, p: (ok ? 100 + Math.round(50 * (1 - d / (q.tol + 1))) : 0) + (d === best ? 50 : 0), d: ok ? 0 : mult, a: 1, c: ok ? 1 : 0 }); if (!ok) wrong.push({ u, name: v.name, d }); });
  const hd = S.host === null ? Infinity : Math.abs(S.host - q.y);
  const hostOk = S.host !== null && (S.yAvg != null ? hd <= Math.abs(S.yAvg - q.y) : hd <= q.tol);
  rows.push({ name: hostName(), p: hd <= q.tol ? 100 + Math.round(50 * (1 - hd / (q.tol + 1))) : 0, d: hostOk ? 0 : mult, a: 1, c: hd <= q.tol ? 1 : 0 });
  let bonus = null;
  if (hostOk && hd <= q.tol && S.votes.size > 0 && within / S.votes.size < .2 && wrong.length) { bonus = shuffle(wrong)[0].name; rows.push({ name: bonus, p: 0, d: 1, a: 0 }); }
  record(rows); bank(rows);
  const winners = [...S.votes.values()].filter(v => Math.abs(v.y - q.y) === best).map(v => v.name);
  S.drinkers = { wrong, host: !hostOk, hostNone: S.host === null, bonus, final };
  return { hostOk, winners, best, within, hd };
}
function revealTally() {
  S.phase = 'reveal'; const R = results();
  $('tsub').textContent = 'Ja oikea vastaus on…'; setP('Paljastus', null, 'Ja oikea vastaus on…');
  let k = 0; const drum = setInterval(() => { sfx('tick'); if (++k >= 12) clearInterval(drum); }, 160); S.timers.push(drum);
  const wrongIdx = shuffle(S.opts.map((_, i) => i).filter(i => i !== S.correct));
  wrongIdx.forEach((i, j) => later(() => { colEl(i).classList.add('wrong'); sfx('tick'); }, 2200 + j * 1200));
  later(() => {
    colEl(S.correct).classList.add('right'); sfx('ok'); Nirmo.result();
    S.opts.forEach((_, i) => { const p = R.n ? Math.round(100 * R.counts[i] / R.n) : 0; colEl(i).querySelector('.n').innerHTML = `${R.counts[i]} <span class="pc">${p} %</span>`; });
    $('tsub').innerHTML = `<span id="tsong">${esc(S.q.ans)}</span>`;
    revealStage(R); later(() => tvTo($('tvSlot')), 300);
    const D = S.drinkers, nd = D.wrong.length + (D.host ? 1 : 0);
    if (!nd) $('tsub').insertAdjacentHTML('beforeend', '<div style="color:var(--ok);font-weight:800;margin-top:6px">Kaikki osasivat! Kukaan ei juo tällä kierroksella.</div>');
    wait(10, nd ? toTable : () => next(), nd ? 'Juojat pöytään' : nextLbl());
  }, 2200 + wrongIdx.length * 1200 + 700);
}
function revealYear() {
  S.phase = 'reveal'; const q = S.q, R = resultsYear();
  $('tsub').textContent = q.num ? 'Ja oikea luku on…' : 'Ja oikea vuosi on…'; setP('Paljastus', null, q.num ? 'Ja oikea luku on…' : 'Ja oikea vuosi on…');
  let k = 0; const drum = setInterval(() => { sfx('tick'); if (++k >= 14) clearInterval(drum); }, 150); S.timers.push(drum);
  later(() => {
    $('ytrue').classList.remove('hidden'); sfx('ok'); Nirmo.result();
    document.querySelectorAll('#ypins i[data-u]').forEach(el => { const u = el.dataset.u, v = u === '__host' ? { y: S.host } : S.votes.get(u); if (!v) return; const d = Math.abs(v.y - q.y); el.classList.add(d <= q.tol ? 'ok' : 'bad'); if (u !== '__host' && d === R.best) el.classList.add('best'); });
    const tops = R.winners.length ? `Lähimpänä: <b>${esc(joinNames(R.winners.slice(0, 4)))}</b> (${R.best ? '±' + yfmt(R.best) : 'täsmälleen oikein!'})` : 'Kukaan ei arvannut.';
    $('tsub').innerHTML = `<span id="tsong">${esc(q.ans)}</span><div>${tops} · ${q.num ? 'yli 15 % pieleen juo' : `yli ±${q.tol} v pieleen juo`}${S.yAvg != null && S.host !== null ? ` · juontaja ${R.hostOk ? 'voitti' : 'hävisi'} chatin ${q.num ? 'mediaanin' : 'keskiarvon'}` : ''}</div>`;
    $('ychips').innerHTML = [...S.votes.entries()].map(([u, v]) => ({ u, v, d: Math.abs(v.y - q.y) })).sort((a, b) => a.d - b.d).slice(0, 40).map(x => `<span class="chip ${x.d <= q.tol ? 'okc' : ''}" data-u="${esc(x.u)}">${esc(x.v.name)} <small>${yfmt(x.v.y)}</small></span>`).join('');
    $('opts').innerHTML = `<div class="yearbox right"><span>${q.num ? 'Oikea luku' : 'Oikea vuosi'}</span><b${q.num ? ' class="txt"' : ''}>${esc(q.ans)}</b></div>`;
    setP('Oikea vastaus', q.ans, q.fact || '');
    $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : `Juontaja: ${yfmt(S.host)} (${R.hostOk ? 'voitti chatin' : 'chat oli lähempänä'})`; $('lock').classList.toggle('on', R.hostOk);
    showFact(); later(() => tvTo($('tvSlot')), 300);
    const D = S.drinkers, nd = D.wrong.length + (D.host ? 1 : 0);
    if (!nd) $('tsub').insertAdjacentHTML('beforeend', '<div style="color:var(--ok);font-weight:800;margin-top:6px">Kaikki osuivat lähelle! Kukaan ei juo.</div>');
    wait(10, nd ? toTable : () => next(), nd ? 'Juojat pöytään' : nextLbl());
  }, 2300);
}
function revealStage(R) {
  const els = [...$('opts').children];
  els.forEach((el, i) => { el.classList.add(i === S.correct ? 'right' : 'wrong'); const p = R.n ? Math.round(100 * R.counts[i] / R.n) : 0; el.querySelector('.pct').textContent = p + ' %'; el.querySelector('.fill').style.width = p + '%';
    if (S.host === i) el.querySelector('span').insertAdjacentHTML('beforeend', '<span class="tag">JUONTAJA</span>'); });
  setP('Oikea vastaus', S.q.ans, 'Oikea vastaus oli ' + 'ABCD'[S.correct] + '.');
  showFact();
  $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : R.hostOk ? 'Juontaja oikein' : 'Juontaja väärin'; $('lock').classList.toggle('on', R.hostOk);
}
// paljastuksessa mediaruutuun Wikipedia-kortti: kuva + tiivistelmä (tai Wikidatan fakta, jos verkko ei vastaa)
function showFact() {
  const q = S.q;
  const draw = sum => { S.factHtml = factHtml(q, sum); $('fact').innerHTML = S.factHtml; $('fact').classList.remove('hidden'); ['qpic', 'clues', 'lause'].forEach(id => $(id).classList.add('hidden')); $('disc').classList.add('hidden'); $('cover').classList.remove('img');
    const im = sum?.img || q.img2; if (im) document.documentElement.style.setProperty('--scene', `url("${im}")`);
    if (S.tvSlot && document.contains(S.tvSlot)) S.tvSlot.innerHTML = S.factHtml; };
  draw(S.sum);
  if (!S.sum) Promise.race([wikiSummary(q), new Promise(r => setTimeout(r, 2500))]).then(s => { if (s && S.q === q) { S.sum = s; draw(s); } });
}
function showVideo() {}
function tvTo(slot) { if (!slot) return; S.tvSlot = slot; slot.innerHTML = S.factHtml || ''; slot.classList.toggle('filled', !!S.factHtml); }
function tvOff() { S.tvSlot = null; }

/* ---------- uudet kierrokset (Ilari 2026-12-18): Järjestä, Arvaa artikkeli, Lähimmäs, kartta, zoomaus, Wiki-kilpajuoksu, chatin sabotaasi ---------- */
const SIMG = { 'vuosiluku': ['tiimalasi', 'tiimalasi'], 'vuosi': ['tiimalasi', 'tiimalasi'], 'kuka olen': ['suurennuslasi', 'suurennuslasi'], 'kuka': ['suurennuslasi', 'suurennuslasi'], 'suosio': ['suosiotaisto', 'maapallo'], 'lause': ['lause', 'kysymys'],
  'jarjesta': ['jarjesta', 'kysymys'], 'valhe': ['valhe', 'kysymys'], 'kartta': ['kartta', 'maapallo'], 'zoom': ['zoomaus', 'suurennuslasi'], 'lahimmas': ['lahimmas', 'tiimalasi'], 'nimittaja': ['nimittaja', 'kysymys'], 'arvaa': ['arvaa', 'tietokirja'], 'kilpa': ['kilpajuoksu', 'maapallo'],
  'finaali': ['finaali', 'pokaali'] };
// kuvat: ensin kierroksen oma kuva (kuvat/wiki/kierrokset), muuten yleinen esine (kuvat/wiki)
function roundImg(q, final) {
  const k = final ? 'finaali' : q?.special || (q?.cmp ? 'cmp' : '');
  if (k === 'cmp') return `<img src="kuvat/wiki/kierrokset/${q.cmp}.webp" alt="" data-fb="kuvat/wiki/kysymys.webp">`;
  const s = SIMG[k]; return s ? `<img src="kuvat/wiki/kierrokset/${s[0]}.webp" alt="" data-fb="kuvat/wiki/${s[1]}.webp">` : '';
}
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.fb && t.src.indexOf(t.dataset.fb) < 0) { t.src = t.dataset.fb; t.removeAttribute('data-fb'); } }, true);
const SPECIALS_ALL = ['vuosiluku', 'kuka olen', 'suosio', 'lause', 'järjestä', 'valhe', 'kartta', 'zoom', 'lahimmas', 'nimittaja', 'arvaa', 'kilpa'];
const SPN2 = { 'järjestä': 'Järjestä', 'jarjesta': 'Järjestä', 'valhe': 'Valhe joukossa', 'kartta': 'Kartta-arvaus', 'zoom': 'Kuvan zoomaus', 'lahimmas': 'Lähimmäs', 'nimittaja': 'Yhteinen nimittäjä', 'arvaa': 'Arvaa artikkeli', 'kilpa': 'Wiki-kilpajuoksu' };
const SPD2 = { 'järjestä': 'Neljä asiaa oikeaan järjestykseen', 'valhe': 'Kolme väitettä on totta, yksi keksitty', 'kartta': 'Mikä kaupunki on kartalla?', 'zoom': 'Kuva loitontuu pikkuhiljaa', 'lahimmas': 'Arvaa luku. Kauimpana olleet juovat', 'nimittaja': 'Mikä yhdistää nämä kolme?', 'arvaa': 'Ei a–d: kirjoita chattiin artikkelin nimi, kun johdanto paljastuu', 'kilpa': 'Chat ohjaa linkistä toiseen. Pääseekö maaliin?' };
Object.assign(SPN, SPN2); Object.assign(SPD, SPD2);
const spName = q => q?.special ? (SPN[{ vuosi: 'vuosiluku', kuka: 'kuka olen', jarjesta: 'järjestä' }[q.special] || q.special] || '') : '';
// maailmankartta (Natural Earth 110m, public domain) ja nasta
function mapSvg(ll) {
  const x = ll[1] + 180, y = 90 - ll[0];
  return `<svg class="wmap" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid meet"><rect width="360" height="180" class="sea"/><path d="${WORLD}" class="land"/><g class="grid">${[-60, -30, 0, 30, 60].map(l => `<line x1="0" x2="360" y1="${90 - l}" y2="${90 - l}"/>`).join('')}${[-120, -60, 0, 60, 120].map(l => `<line y1="0" y2="180" x1="${l + 180}" x2="${l + 180}"/>`).join('')}</g><circle class="pulse" cx="${x}" cy="${y}" r="6"/><circle class="pin" cx="${x}" cy="${y}" r="2.6"/></svg>`;
}
// luvut: suomalainen muoto
const fmtNum = n => { const r = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10; return String(r).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
const yfmt = v => S.q?.num ? fmtNum(v) : String(v);
// chat: luvut, järjestys ja vapaat arvaukset
function parseNum(t) { const m = t.replace(/(\d)[\s\u00a0](?=\d{3}\b)/g, '$1').match(/-?\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : null; }
const fuzzy = (a, b) => { a = WQ.nz(a); b = WQ.nz(b); if (!a || !b) return false; if (a === b) return true; if (Math.abs(a.length - b.length) > 2) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length] <= (a.length > 7 ? 2 : 1); };
function wikiChat(user, name, t, uid) {
  const q = S.q; if (!q) return false; const now = (performance.now() - S.voteStart) / 1000;
  if (q.kind === 'year') {
    if (S.votes.has(user)) return true;
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return true; }
    else { const ym = t.match(/(?:^|[^\d])(\d{1,4})(?!\d)\s*(eaa|ekr|bc|eKr)?/i); if (!ym) return true; y = +ym[1] * (ym[2] ? -1 : 1); if (!ym[2] && ym[1].length < 3) return true; }
    S.votes.set(user, { name, y, t: now, id: uid || user }); drawVoters(); return true;
  }
  if (q.kind === 'order') {
    if (S.votes.has(user)) return true; const m = t.replace(/[\s,\-]/g, '').match(/^!?([abcd]{4})$/); if (!m || new Set(m[1]).size < 4) return true;
    S.votes.set(user, { name, o: m[1], t: now, id: uid || user }); drawVoters(); return true;
  }
  if (q.kind === 'free') {
    const v = S.votes.get(user) || { name, n: 0, ok: false, t: now, id: uid || user, g: '' };
    if (v.ok) return true; v.n++; v.g = t.slice(0, 40);
    if (q.alts.some(a => fuzzy(t.replace(/^!/, ''), a))) { v.ok = true; v.t = now; if (!S.firstOk) { S.firstOk = { name, t: now }; sfx('ok'); $('hint').textContent = `${name} tiesi ensimmäisenä!`; } }
    S.votes.set(user, v); drawVoters(); return true;
  }
  return false;
}
// juontaja: järjestys numeroilla 1–4, vapaa arvaus Enterillä ("tiedän"), vastauksen arvio 1/2
function hostWikiKey(k) {
  const q = S.q; if (!q) return false;
  if (S.phase === 'judge') { if (k === '1' || k === '2') { S.hostOk = k === '1'; const f = S.judgeFn; S.judgeFn = null; f && f(); return true; } return false; }
  if (!['read', 'vote'].includes(S.phase) || S.host !== null) return false;
  if (rushOver()) return false;
  if (q.kind === 'order') {
    if (/^[1-4]$/.test(k) && !S.hostY.includes('abcd'[+k - 1])) S.hostY += 'abcd'[+k - 1];
    else if (k === 'Backspace') S.hostY = S.hostY.slice(0, -1); else return false;
    if (S.hostY.length === 4) { S.host = S.hostY; S.hostT = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000; $('lock').textContent = '✓ Juontajan järjestys lukittu (piilossa)'; $('lock').classList.add('on'); }
    else $('lock').textContent = 'Juontajan järjestys: ' + (S.hostY.toUpperCase() || '_') + ' · näppäile 1–4';
    return true;
  }
  if (q.kind === 'free') { if (k !== 'Enter') return false; S.host = 1; S.hostT = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000; $('lock').textContent = '✓ Juontaja sanoi vastauksensa ääneen (' + S.hostT.toFixed(1) + ' s)'; $('lock').classList.add('on'); sfx('ok'); return true; }
  return false;
}
const orderScore = o => o ? [...o].filter((c, i) => c === S.q.order[i]).length : 0;
function showTallyOrder() {
  S.phase = 'counting'; $('afmt').classList.add('hidden'); const q = S.q;
  const all = [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t);
  showOv('tally', `<div class="thead"><div><div class="kick">Järjestä</div><h2>${esc(q.text)}</h2><div class="sub" id="tsub">Chatin järjestykset…</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="oitems">${q.items.map((it, i) => `<div class="oitem" data-c="${'abcd'[i]}"><b>${'ABCD'[i]}</b><span>${esc(it)}</span><em></em></div>`).join('')}</div>
    <div class="ychips" id="ychips"></div>`);
  const step = all.length ? Math.max(120, Math.min(380, 6000 / all.length)) : 0; let t = 700;
  if (S.host) all.unshift(['__host', { name: hostName(), o: S.host, host: 1 }]);
  all.forEach(([u, v]) => later(() => { $('ychips').insertAdjacentHTML('beforeend', `<span class="chip ${v.host ? 'host' : ''}" data-u="${esc(u)}">${v.host ? '🎙 ' : ''}${esc(v.name)} <small>${v.o.toUpperCase()}</small></span>`); sfx('tick'); }, t += step));
  later(() => { $('tsub').textContent = `${S.votes.size} vastausta.`; setP('Laskenta', null, 'Vastaukset laskettu!'); wait(4, revealOrder, 'Paljasta oikea järjestys'); }, t + 600);
}
function resultsOrder() {
  const final = S.qi + 1 === S.total, mult = mul(final), rows = [], wrong = [];
  S.votes.forEach((v, u) => { const s = orderScore(v.o), ok = s >= 2; rows.push({ name: v.name, p: s === 4 ? 150 : s === 2 ? 60 : 0, d: ok ? 0 : mult, a: 1, c: s === 4 ? 1 : 0 }); if (!ok) wrong.push({ u, name: v.name }); });
  const hs = orderScore(S.host), hostOk = hs >= 2;
  rows.push({ name: hostName(), p: hs === 4 ? 150 : hs === 2 ? 60 : 0, d: hostOk ? 0 : mult, a: 1, c: hs === 4 ? 1 : 0 });
  record(rows); bank(rows);
  S.drinkers = { wrong, host: !hostOk, hostNone: S.host === null, bonus: null, final };
  return { hostOk, hs, perfect: [...S.votes.values()].filter(v => v.o === S.q.order).map(v => v.name) };
}
function revealOrder() {
  S.phase = 'reveal'; const q = S.q, R = resultsOrder();
  $('tsub').textContent = 'Oikea järjestys on…'; setP('Paljastus', null, 'Oikea järjestys on…');
  [...q.order].forEach((c, k) => later(() => { const el = document.querySelector(`.oitem[data-c="${c}"]`); if (!el) return; el.style.order = k; el.classList.add('on'); el.querySelector('em').textContent = (k + 1) + '. · ' + (q.facts[k]?.[1] || ''); sfx('tick'); }, 900 + k * 900));
  later(() => {
    sfx('ok'); Nirmo.result();
    document.querySelectorAll('#ychips .chip[data-u]').forEach(el => { const u = el.dataset.u, v = u === '__host' ? { o: S.host } : S.votes.get(u); const s = orderScore(v?.o); el.classList.add(s >= 2 ? 'okc' : 'badc'); el.insertAdjacentHTML('beforeend', ` <small>${s}/4</small>`); });
    $('tsub').innerHTML = `<span id="tsong">${esc(q.ans)}</span><div>${R.perfect.length ? 'Täysin oikein: <b>' + esc(joinNames(R.perfect.slice(0, 5))) + '</b>' : 'Kukaan ei saanut täysin oikein.'} · vähintään 2 oikeaa paikkaa pelastaa</div>`;
    $('opts').innerHTML = q.order.split('').map((c, k) => `<div class="opt right"><div class="l">${k + 1}</div><span>${esc(q.items['abcd'.indexOf(c)])}</span><span class="pct">${esc(q.facts[k]?.[1] || '')}</span></div>`).join('');
    setP('Oikea vastaus', q.ans, ''); $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : `Juontaja: ${R.hs}/4 oikein`; $('lock').classList.toggle('on', R.hostOk);
    showFact(); later(() => tvTo($('tvSlot')), 300); afterReveal('Kaikki selvisivät!');
  }, 900 + 4 * 900 + 600);
}
// Arvaa artikkeli: johdanto lause kerrallaan, ensimmäiset oikeat chatissa ja juontajan aika
function introClues(text, ans) {
  if (!text) return null; const t = text.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const sents = (t.match(/[^.!?]+[.!?]+/g) || [t]).map(s => s.trim()).filter(s => s.length > 20).slice(0, 5); if (sents.length < 2) return null;
  const words = String(ans).split(/[\s\-–,:]+/).filter(w => w.length >= 3);
  return sents.map(s => { for (const w of words) { const stem = w.slice(0, Math.max(3, w.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); s = s.replace(new RegExp(stem + '[\\p{L}]*', 'giu'), '▇▇▇'); } return s; });
}
function showTallyFree() {
  S.phase = 'counting'; $('afmt').classList.add('hidden'); const q = S.q;
  const ok = [...S.votes.entries()].filter(([, v]) => v.ok).sort((a, b) => a[1].t - b[1].t), bad = [...S.votes.entries()].filter(([, v]) => !v.ok);
  showOv('tally', `<div class="thead"><div><div class="kick">Arvaa artikkeli</div><h2>Kuka tai mikä oli oikea vastaus?</h2><div class="sub" id="tsub">${ok.length} arvasi oikein, ${bad.length} arvasi väärin.</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="tcols two"><div class="tcol"><div class="th"><span>Oikein (nopein ensin)</span><span class="n">${ok.length}</span></div><div class="chips" id="okc"></div></div><div class="tcol"><div class="th"><span>Väärin</span><span class="n">${bad.length}</span></div><div class="chips" id="badc"></div></div></div>`);
  let t = 600; const step = Math.max(120, Math.min(380, 6000 / Math.max(1, ok.length + bad.length)));
  ok.forEach(([u, v]) => later(() => { $('okc').insertAdjacentHTML('beforeend', `<span class="chip" data-u="${esc(u)}">${esc(v.name)} <small>${v.t.toFixed(1)} s</small></span>`); sfx('tick'); }, t += step));
  bad.forEach(([u, v]) => later(() => { $('badc').insertAdjacentHTML('beforeend', `<span class="chip" data-u="${esc(u)}">${esc(v.name)} <small>${esc(v.g)}</small></span>`); sfx('tick'); }, t += step));
  later(() => { if (S.host !== null && !S.hostChatOk) { S.phase = 'judge'; $('tsub').innerHTML = `Juontaja vastasi ääneen ${S.hostT.toFixed(1)} s kohdalla. <b>Oliko juontajan vastaus oikein?</b> Paina 1 = oikein, 2 = väärin.`; S.judgeFn = revealFree; setP('Laskenta', null, 'Juontaja: 1 = vastasin oikein, 2 = väärin'); }
    else wait(4, revealFree, 'Paljasta vastaus'); }, t + 500);
}
function revealFree() {
  S.phase = 'reveal'; const q = S.q, final = S.qi + 1 === S.total, mult = mul(final), rows = [], wrong = [];
  const first = S.firstOk; const hostWin = S.host !== null && S.hostOk && (!first || S.hostT <= first.t);
  S.votes.forEach((v, u) => { rows.push({ name: v.name, p: v.ok ? 100 + Math.round(50 * Math.max(0, 1 - v.t / S.voteS)) : 0, d: v.ok ? 0 : mult, a: 1, c: v.ok ? 1 : 0 }); if (!v.ok) wrong.push({ u, name: v.name }); });
  rows.push({ name: hostName(), p: hostWin ? 150 : S.hostOk ? 60 : 0, d: hostWin ? 0 : mult, a: 1, c: S.hostOk ? 1 : 0 });
  record(rows); bank(rows);
  S.drinkers = { wrong, host: !hostWin, hostNone: S.host === null, bonus: null, final };
  sfx('ok'); Nirmo.result();
  $('tsub').innerHTML = `<span id="tsong">${esc(q.ans)}</span><div>${first ? `Chatista nopein: <b>${esc(first.name)}</b> (${first.t.toFixed(1)} s)` : 'Kukaan chatissa ei arvannut.'} · ${hostWin ? 'juontaja ehti ensin!' : S.host === null ? 'juontaja ei vastannut' : !S.hostOk ? 'juontaja vastasi väärin' : 'chat ehti ennen juontajaa'}</div>`;
  $('opts').innerHTML = `<div class="yearbox right"><span>Oikea vastaus</span><b class="txt">${esc(q.ans)}</b></div>`;
  setP('Oikea vastaus', q.ans, ''); $('lock').textContent = hostWin ? 'Juontaja voitti chatin' : 'Juontaja juo'; $('lock').classList.toggle('on', hostWin);
  showFact(); later(() => tvTo($('tvSlot')), 300); afterReveal('Kaikki arvasivat!');
}
function afterReveal(allOk) {
  const D = S.drinkers, nd = D.wrong.length + (D.host ? 1 : 0);
  if (!nd) $('tsub').insertAdjacentHTML('beforeend', `<div style="color:var(--ok);font-weight:800;margin-top:6px">${allOk} Kukaan ei juo.</div>`);
  wait(10, nd ? toTable : () => next(), nd ? 'Juojat pöytään' : nextLbl());
}
// chatin sabotaasi: oikeat vastaukset kartuttavat yhteistä pankkia, komennoilla voi kiusata juontajaa
const SABO = { tuplaa: [6, 'Tuplapanos: seuraavassa kysymyksessä väärin vastanneet juovat tuplasti'], piilota: [4, 'Piilotus: juontaja ei näe yhtä vaihtoehtoa ennen äänestystä'], kiire: [3, 'Kiire: juontajalla on 6 sekuntia aikaa lukita vastaus'] };
function bank(rows) { if (PREFS.sabo === false) return; const n = rows.filter(r => r.c && r.name !== hostName()).length; S.bank = Math.min(30, (S.bank || 0) + n); drawBank(); }
function drawBank() { const el = $('sabo'); if (!el) return; el.classList.toggle('hidden', PREFS.sabo === false || !S.total); el.innerHTML = `${ic('star')}<b>${S.bank || 0}</b><span>chatin pankki</span>${S.saboNext ? `<em>${esc(Object.keys(S.saboNext).map(k => '!' + k).join(' '))} tulossa</em>` : ''}`; }
function saboCmd(user, name, raw) {
  const m = raw.toLowerCase().match(/^!(tuplaa|piilota|kiire)\b/); if (!m || PREFS.sabo === false || !S.total) return false;
  const k = m[1], [cost, desc] = SABO[k]; S.saboVotes ??= {}; const set = S.saboVotes[k] ??= new Set(); set.add(user);
  const need = Math.max(2, Math.ceil(.15 * Math.max(1, S.votes?.size || 0)));
  if ((S.saboNext || {})[k]) return true;
  if ((S.bank || 0) < cost) { toast(`Chatin pankissa ${S.bank || 0} pistettä, !${k} maksaa ${cost}`); return true; }
  if (set.size < need) { toast(`!${k}: ${set.size}/${need} katsojaa mukana`); return true; }
  S.bank -= cost; (S.saboNext ??= {})[k] = 1; S.saboVotes[k] = new Set(); sfx('buzz'); toast('Sabotaasi! ' + desc); drawBank(); return true;
}
const mul = final => (final ? 2 : 1) * (S.sabo?.tuplaa && !final ? 2 : 1);
const rushOver = () => S.sabo?.kiire && S.readAt && performance.now() - S.readAt > 6000;
// Wiki-kilpajuoksu: linkit haetaan suomenkielisestä Wikipediasta, chat äänestää !1/!2/!3
const WAPI = p => fetch('https://fi.wikipedia.org/w/api.php?' + new URLSearchParams(Object.assign({ format: 'json', origin: '*', formatversion: 2 }, p))).then(r => r.json());
async function wikiLinks(title) {
  const r = await WAPI({ action: 'query', prop: 'links', titles: title, plnamespace: 0, pllimit: 'max', redirects: 1 });
  const pg = r?.query?.pages?.[0]; return { title: pg?.title || title, links: (pg?.links || []).map(l => l.title).filter(t => !/^\d|\d{3,}|luettelo|^Luokka/i.test(t)) };
}
async function raceStart(q) {
  try {
    const [a, back] = await Promise.all([wikiLinks(q.start), WAPI({ action: 'query', list: 'backlinks', bltitle: q.target, blnamespace: 0, bllimit: 'max', blfilterredir: 'nonredirects' })]);
    if (!a.links.length) throw 0;
    S.race = { at: a.title, links: a.links, near: new Set((back?.query?.backlinks || []).map(b => b.title)), path: [a.title], step: 0, max: 6, voters: new Set() };
  } catch { return false; }
  return true;
}
function raceOpts() {
  const R = S.race, q = S.q; const L = R.links.filter(t => !R.path.includes(t));
  const pick = []; if (L.includes(q.target)) pick.push(q.target);
  const near = shuffle(L.filter(t => R.near.has(t))); if (pick.length < 1 && near.length) pick.push(near[0]);
  for (const t of shuffle(L)) { if (pick.length >= 3) break; if (!pick.includes(t)) pick.push(t); }
  return shuffle(pick);
}
function raceStep() {
  const R = S.race, q = S.q; R.opts = raceOpts(); S.phase = 'rvote'; S.rv = new Map();
  if (R.opts.length < 2) return raceEnd(false);
  let left = 15 + streamDelay();
  const draw = () => { const c = R.opts.map((_, i) => [...S.rv.values()].filter(v => v === i).length);
    showOv('race', `<div class="kick">Wiki-kilpajuoksu · askel ${R.step + 1} / ${R.max}</div><h2>${esc(R.at)} <span class="arrow">→</span> <span class="tgt">${esc(q.target)}</span></h2>
      <div class="rpath">${R.path.map(p => `<span>${esc(p)}</span>`).join('<i>›</i>')}</div>
      <div class="sub">Mihin artikkeliin mennään? Kirjoita chattiin !1, !2 tai !3 · <b id="rtime">${left}</b> s</div>
      <div class="gopts" style="width:min(900px,100%)">${R.opts.map((o, i) => `<div class="opt"><div class="fill" style="width:${S.rv.size ? 100 * c[i] / S.rv.size : 0}%"></div><div class="l">${i + 1}</div><span>${esc(o)}</span><span class="pct">${c[i]}</span></div>`).join('')}</div>`); };
  S.raceDraw = draw; draw(); bots('rvote'); Beat.play(100, .5);
  clearInterval(S.gIv); const iv = S.gIv = setInterval(() => { left--; const el = $('rtime'); if (el) el.textContent = Math.max(0, left); if (left > 0) return; clearInterval(iv); Beat.stop();
    const c = R.opts.map((_, i) => [...S.rv.values()].filter(v => v === i).length); const max = Math.max(...c); const win = shuffle(R.opts.map((_, i) => i).filter(i => c[i] === max))[0];
    S.rv.forEach((_, u) => R.voters.add(u));
    [...document.querySelectorAll('#ov .gopts .opt')].forEach((el, i) => el.classList.add(i === win ? 'right' : 'wrong')); sfx('ok');
    const go = R.opts[win]; R.path.push(go); R.step++;
    if (go === q.target) return later(() => raceEnd(true), 1600);
    if (R.step >= R.max) return later(() => raceEnd(false), 1600);
    wikiLinks(go).then(r => { R.at = r.title; R.links = r.links; wait(4, raceStep, 'Seuraava askel'); }).catch(() => later(() => raceEnd(false), 800));
  }, 1000);
}
function raceVote(user, t) { const m = t.match(/^!?([123])(?![\w])/); if (!m || S.rv.has(user) || +m[1] > S.race.opts.length) return; S.rv.set(user, +m[1] - 1); S.raceDraw?.(); }
function raceEnd(ok) {
  const R = S.race, q = S.q, final = S.qi + 1 === S.total;
  const rows = [...R.voters].map(u => ({ name: u.replace(/^[bt]_/, ''), p: ok ? 80 : 0, d: 0, a: 1, c: ok ? 1 : 0 }));
  rows.push({ name: hostName(), p: 0, d: ok ? 0 : mul(final), a: 1, c: 0 }); record(rows);
  S.votes = new Map(); S.drinkers = { wrong: [], host: !ok, hostNone: false, bonus: null, final }; S.phase = 'reveal';
  showOv('race', `<div class="kick">Wiki-kilpajuoksu</div><h2 class="${ok ? 'okt' : 'badt'}">${ok ? 'Maalissa!' : 'Ei päästy maaliin'}</h2><div class="rpath big">${R.path.map(p => `<span>${esc(p)}</span>`).join('<i>›</i>')}</div>
    <div class="sub">${ok ? `Chat pääsi kohteeseen ${esc(q.target)} ${R.step} askeleella. Juontaja selvisi.` : `${R.max} askelta ei riittänyt. Juontaja juo.`}</div>`);
  sfx(ok ? 'ok' : 'buzz'); Nirmo.result();
  wait(8, ok ? () => next() : toTable, ok ? nextLbl() : 'Juontaja pöytään');
}
