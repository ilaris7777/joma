/* Wiki-visa: 2-kierros.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- pelin kulku ---------- */
const VOTE_BASE = () => +($('voteS')?.value || 20);
const SPECIALS = ['vuosiluku', 'kuka olen', 'suosio', 'lause'];
function genreVote(after) {
  $('lock').textContent = ''; $('lock').classList.remove('on'); $('hint').textContent = ''; // edellisen kysymyksen juontajarivi pois
  S.phase = 'gvote'; S.gvotes = new Map(); S.gopts = [...shuffle(TOPICS.filter(t => t !== MIX && t !== S.playGenre)).slice(0, 2), MIX]; // Sekalainen on aina tarjolla
  let left = 10 + streamDelay(); drawGVote(left); bots('gvote'); Beat.play(96, .45);
  clearInterval(S.gIv); const iv = S.gIv = setInterval(() => { left--; const el = $('gtime'); if (el) el.textContent = Math.max(0, left); if (left <= 0) { clearInterval(iv);
    const c = [0, 0, 0]; S.gvotes.forEach(v => c[v]++); const max = Math.max(...c); const win = shuffle([0, 1, 2].filter(i => c[i] === max))[0];
    S.phase = 'gdone'; Beat.stop();
    [...document.querySelectorAll('.gopts .opt')].forEach((el, i) => el.classList.add(i === win ? 'right' : 'wrong'));
    $('gsub').textContent = 'Chat valitsi: ' + S.gopts[win]; S.playGenre = S.gopts[win]; setScene(S.playGenre);
    wait(3, after, S.qi < 0 ? 'Aloita peli' : 'Seuraava kysymys'); } }, 1000);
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
  if (q.kind === 'year' && q.num) { ex = k('25', '1500'); how = `Pelkkä luku numeroina${q.unit ? ' (' + esc(q.unit) + ')' : ''}. Lähin voittaa. Vain ensimmäinen viesti lasketaan.`; }
  else if (q.kind === 'year') { ex = k('1987'); how = 'Pelkkä vuosiluku numeroina, esim. 1987. Ennen ajanlaskun alkua: 500 eaa. Vain ensimmäinen viesti lasketaan.'; }
  else if (q.kind === 'order') { ex = k('bdac'); how = `Neljä kirjainta peräkkäin järjestyksessä ${esc(q.text.replace(/^Järjestä\s*/i, ''))}. Mitä useampi pari on oikein päin, sitä enemmän pisteitä. 4/6 pelastaa.`; }
  else if (q.kind === 'pika') { ex = k('tvt'); how = 'Kolme kirjainta: t = totta, v = valhe, väitteiden järjestyksessä. Kaksi oikein pelastaa.'; }
  else if (q.kind === 'free') { ex = '<code class="wide">artikkelin nimi</code><i>esim.</i><code class="wide">Suomi</code>'; how = 'Kirjoitusvirheet sallitaan. Nopein oikea voittaa.'; }
  else if (q.kind === 'race') { ex = k('!1', '!2', '!3'); how = 'Äänestä joka askeleella, mihin linkkiin mennään.'; }
  return `<div class="af-h">Vastaa chattiin${q.kind === 'year' || q.kind === 'free' ? ' · ei a–d' : ''}</div><div class="af-ex">${ex}</div><div class="af-t">${how}</div>`;
}
const abcOhje = q => `Vastaa chattiin ${q.opts.length > 3 ? 'a, b, c tai d' : q.opts.length > 2 ? 'a, b tai c' : 'a tai b'}.`;
/* Seuraava kysymys valmistellaan jo edellisen aikana: Wikipedian tekstit, kilpajuoksun linkit ja kuvat (js/yhteiset/lataaja.js).
   Mikä ei ehdi tai onnistu, vaihtuu kysymykseen, joka ei tarvitse latausta, joten peli ei jää odottamaan. */
const spAt = i => isSpecial(i) ? S.specials[(Math.floor((i + 1) / SPF()) - 1) % S.specials.length] : null;
const lataaWiki = (u, prio) => JomaLataa.kuva(u.startsWith('commons:') ? JomaLataa.wiki(decodeURIComponent(u.slice(8)), 960) : [u], { prio, aika: 9000, yritykset: 2 });
function valmistele(qi) {
  const g = S.playGenre, sp = spAt(qi), P = { avain: qi + '|' + g, sp, q: teeKysymys(g, sp) || WQ.make(g) || WQ.make(MIX), sum: null, race: null, recs: [] };
  let loppu; const aika = new Promise(r => { loppu = () => r(null); }); P.kiirehdi = () => setTimeout(loppu, 5000); // odotetaan enintään näin kauan, kun kysymyksen vuoro on tullut
  P.valmis = P.q ? taydenna(P, g, aika).catch(e => console.error(e)) : Promise.resolve();
  return P;
}
async function taydenna(P, g, aika) {
  let q = P.q; const haku = p => Promise.race([p.catch(() => null), aika]);
  const helppo = () => { for (let k = 0; k < 200; k++) { const n = WQ.make(k < 40 ? g : MIX); if (n && !hasImg(n) && !n.needLause && !n.needIntro && n.kind !== 'race') return n; } return q; };
  if (q.needLause) { const s = await haku(wikiSummary(q)), l = s && maskLause(s.extract, q.ans); if (l) { q.lause = l; P.sum = s; } else q = WQ.make(g, 'suosio') || helppo(); }
  if (q.needIntro) { const s = await haku(wikiSummary(q)), c = s && introClues(s.extract, q.ans); if (c) { q.clues = c; q.clueSrc = 'wiki'; P.sum = s; } }
  if (q.kind === 'race' && !(P.race = await haku(raceStart(q)))) q = WQ.make(g, 'kartta') || helppo();
  if (hasImg(q)) { // kuvakysymys ilman kuvaa on mahdoton: jos jokin kuva ei lataudu, tilalle kysymys ilman kuvaa
    const R = [q.img, ...(q.optImgs || [])].filter(Boolean).map(u => lataaWiki(u, 1));
    if (await haku(Promise.all(R.map(r => r.valmis))) && R.every(r => r.ok)) { P.recs.push(...R); let k = 0; if (q.img) q.img = R[k++].src; if (q.optImgs) q.optImgs = q.optImgs.map(u => u && R[k++].src); }
    else { R.forEach(JomaLataa.vapauta); q = helppo(); }
  }
  if (q.img2) { const r = lataaWiki(q.img2, 6); q.img2 = ''; P.recs.push(r); r.valmis.then(() => { if (r.ok) q.img2 = r.src; }); } // paljastuksen kuva: ei odoteta
  P.q = q; wikiSummary(q).then(s => { if (P.q !== q || !s) return; P.sum = s; if (S.q === q) S.sum = s; if (s.img) JomaLataa.taustalla([s.img]); }).catch(() => {});
}
async function loadQuestion() {
  cancelWait(); clearLater(); Beat.stop();
  if (S.qi >= S.total) return end();
  if (S.qi > 0 && S.qi % 4 === 0) setTimeout(freeTip, 2500); // välillä vapaa hetki: muistutus
  const P = S.seur?.avain === S.qi + '|' + S.playGenre ? S.seur : valmistele(S.qi), sp = P.sp;
  S.vanhat?.forEach(JomaLataa.vapauta); S.vanhat = S.nyk?.recs; S.nyk = P; S.seur = null; // edellisen kysymyksen kuvat voivat näkyä vielä taustalla
  S.ask = null; S.phase = 'intro'; S.votes = new Map(); S.host = null; S.hostY = ''; S.sum = null; S.factHtml = ''; S.firstOk = null; S.hostOk = null; S.hostChatOk = false; S.hostGuess = 0; S.readAt = 0; S.race = null; S.voteStart = 0;
  S.sabo = S.saboNext; S.saboNext = null; S.lasku = S.avain = null; S.kaikki = false; $('sabobox').className = 'hidden'; $('opts').classList.remove('pika'); drawBank();
  let q = P.q; jaaSabotaasit(q);
  if (!q) { toast('Kysymyksiä ei saatu luotua'); return end(); }
  const final = S.qi + 1 === S.total;
  setScene(S.playGenre); hideMediaBits();
  const rimg = roundImg(q, final);
  const sabTxt = S.sabo ? `<div class="tip sab">Chatin sabotaasi: ${Object.keys(S.sabo).map(k => esc(SABO[k][1])).join(' · ')}</div>` : '';
  showOv('intro', `<div class="iemb${rimg ? ' img' : ''}" style="--ta:${th(S.playGenre).a};--tl:${th(S.playGenre).l}">${rimg || ic(th(S.playGenre).i)}</div><div class="kick">${esc(S.playGenre === MIX ? MIX + ' · ' + q.topic : S.playGenre)}${q.cmpName && !sp ? ' · ' + esc(q.cmpName) : ''}</div><h2 class="${final ? 'fin' : ''}">${final ? 'Finaali!' : sp ? SPN[sp] : 'Kysymys ' + (S.qi + 1)}</h2><div class="sub">${final ? 'Väärästä vastauksesta kaksi huikkaa' : sp ? SPD[sp] : (S.qi + 1) + ' / ' + S.total}</div>${sabTxt}${S.qi === 0 && PREFS.own ? '<div class="tip">Valitse oma juomasi chatissa kirjoittamalla <b>!juoma</b> ja juoman nimi. Esim. <b>!juoma lonkero</b></div>' : ''}`);
  const tok = S.lq = {}, stale = () => S.lq !== tok || S.phase !== 'intro'; // peli lopetettu tai vaihtunut haun aikana
  P.kiirehdi(); await P.valmis;
  if (stale()) return;
  q = P.q; S.sum = P.sum; S.race = P.race;
  if (sp && !final && spKey(q) !== sp) { const h = $('ov').querySelector('h2'), d = $('ov').querySelector('.sub'), k2 = spKey(q); if (h) h.textContent = SPN[k2] || 'Kysymys ' + (S.qi + 1); if (d) d.textContent = SPD[k2] || (S.qi + 1) + ' / ' + S.total; } // erikoiskierros vaihtui varakysymykseen
  jaaSabotaasit(q); S.q = q; S.opts = q.opts; S.correct = q.correct;
  $('afmt').innerHTML = afmt(q); $('afmt').classList.toggle('hidden', q.kind === 'race' || q.kind === 'abc'); // A–D: ohje lukee kysymyksen alla, vaihtoehdot heti sen jälkeen (kuten Biisivisassa)
  const p2 = n => String(n).padStart(2, '0');
  $('qnum').textContent = (final ? 'Finaali · ' : '') + 'Kysymys ' + p2(S.qi + 1) + ' / ' + p2(S.total);
  $('qbar').innerHTML = Array.from({ length: S.total }, (_, i) => `<i class="${i <= S.qi ? (i === S.total - 1 ? 'on fin' : 'on') : ''} ${isSpecial(i) ? 'sp' : ''}"></i>`).join('');
  $('gname').textContent = S.playGenre === MIX ? MIX + ' · ' + q.topic : S.playGenre;
  $('qtype').textContent = spName(q) || q.cmpName || (q.img ? 'Kuvakysymys' : '');
  const eimg = roundImg(q, final); $('emblem').innerHTML = eimg || ic(th(q.topic).i); $('emblem').classList.toggle('img', !!eimg); $('emblem').style.cssText = `--ta:${th(q.topic).a};--tl:${th(q.topic).l}`;
  $('opts').style.cssText = q.optImgs ? 'display:grid;grid-template-columns:1fr 1fr' : ''; // kuvavaihtoehdot 2×2, muuten neljäs ei mahdu ruudulle
  $('opts').innerHTML = q.kind === 'year' || q.kind === 'free' || q.kind === 'race' ? `<div class="yearbox locked"><span>${q.kind === 'free' ? 'Artikkelin nimi chattiin' : q.kind === 'race' ? 'Chat ohjaa' : q.num ? 'Luku chattiin' : 'Vuosiluku chattiin'}</span><b>????</b></div>` : ''; if (['abc', 'order', 'pika'].includes(q.kind)) JomaVaihto.lukitut($('opts'), q.items?.length || q.opts.length); $('timer').textContent = ''; $('vtimer').className = 'hidden';
  if (S.qi + 1 < S.total) S.seur = valmistele(S.qi + 1); // seuraava kysymys latautuu tämän aikana
  setP('Kysymys', 'Kysymys tulee…', ''); $('vcount').textContent = ''; $('voters').innerHTML = ''; $('lock').textContent = ''; $('lock').classList.remove('on');
  $('hint').textContent = ''; $('idleBtn').textContent = 'Odota…';
  if (q.kind === 'race') { setP('Erikoiskierros', q.text, 'Chat äänestää joka askeleella, mihin linkkiin mennään. Jos maali löytyy ' + S.race.max + ' askeleessa, juontaja kerää huikan.'); return wait(5, () => { hideOv(); raceStep(); }, 'Aloita kilpajuoksu'); }
  wait(S.qi === 0 ? 5 : sp || final || S.sabo ? 4 : 2.5, readQ, 'Näytä kysymys');
}
const hasImg = q => !!(q.img || q.optImgs);
const spKey = q => q?.special ? { vuosi: 'vuosiluku', kuka: 'kuka olen', jarjesta: 'järjestä' }[q.special] || q.special : null;
const SPN = { 'vuosiluku': 'Vuosilukuarvaus', 'kuka olen': 'Kuka olen?', 'suosio': 'Suosiotaisto', 'lause': 'Mihin lause kuuluu?' };
const SPD = { 'vuosiluku': 'Kirjoita vuosiluku chattiin. Lähin voittaa', 'kuka olen': 'Vihjeet paljastuvat yksi kerrallaan', 'suosio': 'Mistä on kirjoitettu useimmalla kielellä?', 'lause': 'Lause on poimittu Wikipediasta' };
function hideMediaBits() { ['qpic', 'clues', 'lause', 'fact', 'qmap'].forEach(id => $(id)?.classList.add('hidden')); $('qimg').style.cssText = ''; $('qpic').classList.remove('zoom'); $('disc').classList.remove('hidden'); $('cover').classList.remove('img'); }
// kysymys näkyviin: juontaja lukee sen ääneen, vaihtoehdot tulevat yksi kerrallaan
function readQ() {
  hideOv(); const q = S.q; S.phase = 'read'; S.readAt = S.voteStart = performance.now();
  setP(q.special ? 'Erikoiskierros' : 'Kysymys', q.text, q.kind === 'abc' ? [q.sub, abcOhje(q)].filter(Boolean).join(' ') : q.sub || '');
  if (q.zoom) { $('qpic').classList.add('zoom'); $('qimg').style.cssText = `transform-origin:${q.zoom[0]}% ${q.zoom[1]}%;transform:scale(7);filter:blur(2px)`; }
  if (q.map) { $('qmap').innerHTML = mapSvg(q.map); $('qmap').classList.remove('hidden'); $('disc').classList.add('hidden'); }
  if (q.img) { $('qimg').src = q.img; $('qimg').alt = ''; $('qpic').classList.remove('hidden'); $('qpic').classList.toggle('flag', !!q.flag); $('disc').classList.add('hidden'); $('cover').classList.add('img'); }
  if (q.lause) { $('lause').innerHTML = `<small>Wikipedia</small><p>”${esc(q.lause)}”</p>`; $('lause').classList.remove('hidden'); $('disc').classList.add('hidden'); }
  const allClues = q.special === 'nimittaja';
  if (q.jana) { $('clues').innerHTML = janaHtml(q); $('clues').className = 'janalla'; $('disc').classList.add('hidden'); }
  if (q.clues) { $('clues').className = '';  $('clues').innerHTML = q.clues.map((c, i) => `<div class="clue${allClues ? ' on' : ''}" data-i="${i}"><b>${i + 1}</b><span>${i && !allClues ? (q.kind === 'free' ? 'Lause ' : 'Vihje ') + (i + 1) + ' paljastuu äänestyksen aikana' : esc(c)}</span></div>`).join(''); $('clues').classList.remove('hidden'); $('clues').children[0].classList.add('on'); $('clues').classList.toggle('intro', q.kind === 'free'); $('disc').classList.add('hidden'); }
  if (q.kind === 'year' || q.kind === 'free') { $('opts').innerHTML = `<div class="yearbox"><span>${q.kind === 'free' ? 'Kirjoita artikkelin nimi chattiin (ei a–d)' : q.num ? 'Luku chattiin' + (q.unit ? ' (' + esc(q.unit) + ')' : '') : 'Vuosiluku chattiin'}</span><b>????</b></div>`; }
  else if (q.kind === 'pika') pikaRivit();
  else JomaVaihto.nayta($('opts'), q.kind === 'order' ? q.items : q.opts, { kuvat: q.optImgs }); // kaikki yhtä aikaa, teksti paljastuu hitaasti
  if (S.sabo?.piilota && q.kind === 'abc') { S.hidden = Math.floor(Math.random() * q.opts.length); $('opts').children[S.hidden]?.classList.add('sabhide'); }
  aloitaSabotaasi();
  $('lock').textContent = q.kind === 'pika' ? 'Juontaja: klikkaa T tai V joka väitteeseen tai kirjoita chattiin (esim. tvt)' : q.kind === 'year' ? `Juontaja: kirjoita ${q.num ? 'luku' : 'vuosi'} chattiin kuten muut (voit vastata jo nyt)` : q.kind === 'order' ? 'Juontaja: kirjoita järjestys chattiin kuten muut (esim. bdac)' : q.kind === 'free' ? 'Juontaja: kirjoita artikkelin nimi chattiin kuten muut (ei a–d)' : `Juontaja: vastaa chattiin kuten muut (tai näppäimet 1–${q.opts.length})`;
  if (S.sabo?.kiire && q.kind !== 'free') { $('lock').textContent += ' · KIIRE: 6 s aikaa' + (q.kind === 'year' ? '!' : ' paljastuksen jälkeen!'); later(() => { if (S.host === null) { $('lock').textContent = 'Aika loppui! Chatin sabotaasi: juontaja ei ehtinyt vastata'; $('lock').classList.remove('on'); } }, rushMs()); }
  wait(q.kind === 'year' ? 5 : q.kind === 'free' ? 7 : JomaVaihto.KESTO + 1, vote, 'Avaa äänestys');
}
function vote() {
  const q = S.q; S.phase = 'vote'; S.voteStart = performance.now(); S.voteS = q.special === 'kuka' ? Math.max(28, VOTE_BASE() + 8) : q.kind === 'free' ? Math.max(40, VOTE_BASE() + 20) : q.kind === 'order' ? VOTE_BASE() + 10 : q.zoom ? VOTE_BASE() + 4 : q.kind === 'year' ? VOTE_BASE() + 5 : VOTE_BASE();
  setP('Äänestys käynnissä', null, q.kind === 'year' ? (q.num ? 'Kirjoita luku chattiin. Vain ensimmäinen luku lasketaan.' : 'Kirjoita vuosiluku chattiin, esim. 1987. Vain ensimmäinen viesti lasketaan.') : q.kind === 'pika' ? q.sub : q.kind === 'order' ? 'Kirjoita chattiin järjestys neljällä kirjaimella, vanhin ensin (esim. bdac).' : q.kind === 'free' ? 'Ei a–d! Kirjoita chattiin artikkelin nimi, esim. Suomi. Voit arvata monta kertaa.' : [q.sub, abcOhje(q)].filter(Boolean).join(' '));
  if (S.host === null && !rushOver() && !laskuKesken()) $('lock').textContent = q.kind === 'pika' ? 'Juontaja: klikkaa T tai V joka väitteeseen tai kirjoita chattiin (esim. tvt)' : q.kind === 'year' ? `Juontaja: kirjoita ${q.num ? 'luku' : 'vuosi'} chattiin` : q.kind === 'order' ? 'Juontaja: kirjoita järjestys chattiin' : q.kind === 'free' ? 'Juontaja: kirjoita artikkelin nimi chattiin (ei a–d)' : 'Juontaja: vastaa chattiin kuten muut (tai näppäimet 1–' + q.opts.length + ')';
  if (q.kind === 'year' || q.kind === 'free') $('opts').querySelector('.yearbox')?.classList.add('open');
  if (S.hidden != null) { $('opts').children[S.hidden]?.classList.remove('sabhide'); S.hidden = null; }
  if (q.zoom) requestAnimationFrame(() => { $('qimg').style.transition = `transform ${S.voteS * .85}s cubic-bezier(.3,0,.4,1), filter 4s`; $('qimg').style.transform = 'scale(1)'; $('qimg').style.filter = 'none'; });
  drawVoters(); bots('vote'); Beat.play(q.special === 'kuka' ? 92 : 104, .55);
  let left = S.voteS; const vt = () => { $('timer').textContent = Math.max(0, left); $('vtArc').style.strokeDashoffset = 100 - 100 * Math.max(0, left) / S.voteS; $('vtimer').classList.toggle('low', left <= 5); };
  $('vtimer').className = ''; vt();
  if (q.clues && q.special !== 'nimittaja') q.clues.forEach((c, i) => { if (i) later(() => { const el = $('clues').children[i]; el.querySelector('span').textContent = c; el.classList.add('on', 'new'); }, i * (S.voteS - 4) / q.clues.length * 1000); });
  clearInterval(S.vIv); const iv = S.vIv = setInterval(() => { left--;
    if (left > KAIKKI_S && kaikkiVastanneet()) { left = KAIKKI_S; S.kaikki = true; cancelWait(); setP(null, null, 'Kaikki ovat vastanneet!'); }
    else if (!S.kaikki && !A.fn && left > 1 && S.voteS - left >= SULJE_S && hostValmis()) wait(1, () => { left = 1; }, 'Sulje äänestys', true); // juontaja voi sulkea ajoissa, viiveen verran vastauksia otetaan silti vastaan
    vt(); if (left > 0) return; clearInterval(iv); cancelWait(); $('vtimer').className = 'hidden';
    const laske = () => { Beat.stop(); kirjaaMukana(); setP('Laskenta', null, ''); ({ year: showTallyYear, order: showTallyOrder, free: showTallyFree, pika: showTallyPika }[q.kind] || showTally)(); };
    if (S.kaikki) return laske(); // myöhästyneitä ei ole, joten viivettä ei odoteta
    S.phase = 'grace'; setP('Striimiviive', null, 'Odotetaan, että viiveellä tulevat vastaukset ehtivät mukaan.');
    later(laske, JomaPisteet.vara(streamDelay()) * 1000);
  }, 1000);
}
function hostLock(i) {
  if (!['read', 'vote'].includes(S.phase) || S.host !== null || S.q?.kind !== 'abc' || i >= S.q.opts.length || rushOver() || laskuKesken()) return;
  S.host = hostKirjain(i); S.hostT = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000;
  $('lock').textContent = '✓ Juontajan vastaus lukittu'; $('lock').classList.add('on'); drawVoters();
}
// juontaja vastaa chattiin kuten muut: kaikki vastausmuodot lasketaan juontajan vastaukseksi (näppäimet toimivat edelleen)
function hostChat(raw) {
  const q = S.q, t = raw.trim(), lt = t.toLowerCase();
  if (!q) return JNO('juontaja: ei kysymystä käynnissä (' + (S.phase || '–') + ')');
  if (S.phase === 'grace') return JNO('juontajan aika loppui (viivevara on vain katsojille)');
  if (!['read', 'vote'].includes(S.phase)) return JNO('juontaja: ei vastausaikaa nyt (' + S.phase + ')');
  if (S.host !== null && q.kind !== 'free') return JNO('juontaja on jo vastannut tähän kysymykseen');
  if (rushOver()) return JNO('juontaja: KIIRE-sabotaasi, 6 s aika loppui');
  if (laskuChat(t)) return;
  const now = S.phase === 'read' || !S.voteStart || S.voteStart < S.readAt ? 0 : (performance.now() - S.voteStart) / 1000;
  const lock = (v, txt) => { S.host = v; S.hostT = now; $('lock').textContent = '✓ ' + txt + ' (chat)'; $('lock').classList.add('on'); drawVoters(); JOK('JUONTAJAN vastaus: ' + txt); };
  if (q.kind === 'abc') { const m = lt.match(/^!?([abcd1234])(?![\w])/); if (!m) return JNO('juontaja: ei A–D-vastaus'); const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i < q.opts.length) lock(hostKirjain(i), 'Juontajan vastaus lukittu'); else JNO('juontaja: vaihtoehtoa ' + 'ABCD'[i] + ' ei ole'); return; }
  if (q.kind === 'year') {
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return JNO('juontaja: viestissä ei ole lukua'); }
    else { const ym = t.match(/(?:^|[^\d])(\d{1,4})(?!\d)\s*(eaa|ekr|bc|eKr)?/i); if (!ym || (!ym[2] && ym[1].length < 3)) return JNO('juontaja: viestissä ei ole vuosilukua'); y = +ym[1] * (ym[2] ? -1 : 1); }
    S.hostY = String(y); lock(y, `Juontajan ${q.num ? 'luku' : 'vuosi'} lukittu (piilossa)`); return;
  }
  if (q.kind === 'pika') { const o = pikaP(lt); if (!o) return JNO('juontaja: kolme kirjainta t tai v'); lock(o, 'Juontajan vastaukset lukittu (piilossa)'); return; }
  if (q.kind === 'order') { const o = ordP(lt); if (!o) return JNO('juontaja: järjestys pitää olla neljä eri kirjainta a–d tai numeroa 1–4'); S.hostY = o; lock(o, 'Juontajan järjestys lukittu (piilossa)'); return; }
  if (q.kind === 'free') {
    if (S.hostChatOk) return JNO('juontaja arvasi jo oikein');
    if (q.alts.some(a => fuzzy(t.replace(/^!/, ''), a))) { S.hostOk = true; S.hostChatOk = true; lock(1, `Juontaja arvasi oikein chatissa (${now.toFixed(1)} s)`); return; }
    S.hostGuess = (S.hostGuess || 0) + 1; if (S.host === null) $('lock').textContent = `Juontajan arvaus ${S.hostGuess}: ”${t.slice(0, 30)}” ei osunut, arvaa uudelleen`; lampene(S.channel || 'Juontaja', t);
    return JOK('JUONTAJAN arvaus kirjattu, ei osunut');
  }
  JNO('juontaja: tämän kierroksen vastausta ei voi antaa chatissa');
}

function hostYearKey(k) { // vuosilukuarvaus: numerot, askelpalautin ja Enter
  if (!['read', 'vote'].includes(S.phase) || S.q?.kind !== 'year' || S.host !== null || rushOver()) return false;
  if (/^[0-9]$/.test(k) && S.hostY.length < (S.q.num ? 9 : 4)) S.hostY += k;
  else if (k === 'Backspace') S.hostY = S.hostY.slice(0, -1);
  else if (k === 'Enter' && S.hostY) { S.host = +S.hostY; S.hostT = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000; $('lock').textContent = `✓ Juontajan ${S.q.num ? 'luku' : 'vuosi'} lukittu (piilossa)`; $('lock').classList.add('on'); return true; }
  else return false;
  $('lock').textContent = `Juontajan ${S.q.num ? 'luku' : 'vuosi'}: ` + (S.hostY || '_') + ' · Enter lukitsee'; return true;
}
const omaAika = (t, host) => JomaPisteet.aika(t, host, streamDelay()); // vastaajan oma kello: viive vähennetään vain katsojilta
const pts = (t, host) => JomaPisteet.laske({ t, host, viive: streamDelay(), ikkuna: S.voteS || VOTE_BASE(), perus: 100, lisa: 50 }); // jokaisessa kierrostyypissä enintään 150
const PIC = { 'Kysymys': 'wiki', 'Erikoiskierros': 'star', 'Valmistaudu': 'i-timer', 'Äänestys käynnissä': 'chat', 'Striimiviive': 'i-timer', 'Laskenta': 'results', 'Paljastus': 'eye', 'Oikea vastaus': 'check' };
function setP(label, head, sub) {
  if (label != null) $('plabel').innerHTML = label ? `${ic(PIC[label] || 'wave')}${esc(label)}` : '';
  if (head != null && $('prompt').textContent !== head) { $('prompt').textContent = head; $('prompt').classList.toggle('long', head.length > 70); try { $('prompt').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch {} }
  if (sub != null) $('answer').textContent = sub;
}
$('quitBtn').onclick = () => {
  const b = $('quitBtn'), tx = b.querySelector('span');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); tx.textContent = 'Paina uudelleen: lopeta peli'; clearTimeout(b._t); return b._t = setTimeout(() => { b.classList.remove('sure'); tx.textContent = 'Aiheet'; }, 3000); }
  clearTimeout(b._t); b.classList.remove('sure'); tx.textContent = 'Aiheet'; Beat.stop(); clearInterval(S.vIv); clearInterval(S.gIv);
  S.total = 0; newGame();
};
