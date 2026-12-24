'use strict';
/* Hinta oikein: 2-kierros.js — tuotteen valinta, neljä hintaa, speksien paljastus, vastausten keruu ja oikean hinnan paljastus. */

/* ---------- hinnan muotoilu ja harhautushinnat ---------- */
const fmtP = (v, int) => (Number.isInteger(v) && (v >= 20 || int) ? // int: kaikki vaihtoehdot tasalukuja → kaikki ilman senttejä
  v.toLocaleString('fi-FI').replace(/\u00a0/g, ' ') : v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')) + ' €';
/* Kaikki neljä hintaa ovat saman kategorian oikeita hintoja, ja jokainen on yhtä todennäköisesti se oikea: pelkistä hinnoista
   (loppuosa, pyöreys, yleisyys, sija, etäisyydet) ei voi päätellä vastausta. Siksi neljikko arvotaan painoilla w, jotka on
   sovitettu niin, että hinta esiintyy neljikoissa täsmälleen niin usein kuin tuotteissa (w·M = määrä). Neljikko on ketju
   halvimmasta kalleimpaan, ja vali() kertoo sopivan etäisyyden naapuriin. Tarkistus: node tyokalut/hinta/vaihtoehdot_testi.cjs */
const vali = (a, b) => { const k = b / a, lo = a < 3 ? 1.2 : 1.15; return k < lo ? 0 : k <= 1.65 ? 1 : k < 9 ? .3 * Math.exp(-7 * (k - 1.65)) : 0; }; // yli 1,65 vain siellä, missä hintoja on harvassa
const HINNAT = {};
function hinnat(cat) { // kategorian hinnat ja painot, lasketaan kerran
  if (HINNAT[cat]) return HINNAT[cat];
  const lkm = new Map(); for (const x of DATA[cat] || []) lkm.set(x[1], (lkm.get(x[1]) || 0) + 1);
  const v = [...lkm.keys()].sort((a, b) => a - b), n = v.length, c = v.map(x => lkm.get(x)), w = new Float64Array(n).fill(1 / n), h = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) h[i * n + j] = vali(v[j], v[i]);
  const T = [0, 1, 2, 3].map(() => new Float64Array(n)), Y = [0, 1, 2, 3].map(() => new Float64Array(n)); T[0].fill(1); Y[0].fill(1); // ketjujen määrä: k hintaa alle / yli
  const ketjut = () => { for (let k = 1; k < 4; k++) { const A = T[k], A0 = T[k - 1], B = Y[k], B0 = Y[k - 1]; A.fill(0); B.fill(0);
    for (let i = 0; i < n; i++) { const o = i * n, wb = w[i] * B0[i]; let s = 0; for (let j = 0; j < i; j++) { const x = h[o + j]; if (x) { s += x * w[j] * A0[j]; B[j] += x * wb; } } A[i] = s; } } };
  for (let t = 0; t < 60; t++) { ketjut(); for (let i = 0; i < n; i++) { const M = T[0][i] * Y[3][i] + T[1][i] * Y[2][i] + T[2][i] * Y[1][i] + T[3][i] * Y[0][i]; if (M > 0) w[i] *= Math.pow(c[i] / (w[i] * M), .25); } }
  ketjut(); return HINNAT[cat] = { v, n, w, h, T, Y, i: new Map(v.map((x, i) => [x, i])) };
}
const arvo = W => { let s = 0; for (const x of W) s += x; if (!(s > 0)) return -1; let r = rnd() * s, e = -1; for (let i = 0; i < W.length; i++) if (W[i] > 0) { e = i; if ((r -= W[i]) < 0) break; } return e; };
function makeOptions(p, cat) {
  const H = hinnat(cat), { v, n, w, h, T, Y } = H, i = H.i.get(p) ?? -1, r = i < 0 ? -1 : arvo([0, 1, 2, 3].map(k => T[k][i] * Y[3 - k][i]));
  if (r >= 0) {
    const o = [p];
    for (let k = r, x = i; k > 0; k--) { x = arvo(v.map((_, j) => j < x ? h[x * n + j] * w[j] * T[k - 1][j] : 0)); o.unshift(v[x]); }
    for (let k = 3 - r, x = i; k > 0; k--) { x = arvo(v.map((_, j) => j > x ? h[j * n + x] * w[j] * Y[k - 1][j] : 0)); o.push(v[x]); }
    return { opts: o, correct: r };
  }
  const q = Math.floor(rnd() * 4), F = [1 / 3.2, 1 / 2.2, 1 / 1.5, 1, 1.6, 2.4, 3.5]; // varalla, jos kategoriassa on liian vähän hintoja
  return { opts: [0, 1, 2, 3].map(k => k === q ? p : +(p * F[3 + k - q]).toFixed(2)), correct: q };
}

/* ---------- tuotteen valinta (ei samoja tuotteita peräkkäisissä peleissä) ---------- */
const USED = 'joma_hinta_kaytetyt';
const usedSet = () => { try { return new Set(JSON.parse(localStorage.getItem(USED)) || []); } catch { return new Set(); } };
function markUsed(k) { try { const a = JSON.parse(localStorage.getItem(USED)) || []; a.push(k); localStorage.setItem(USED, JSON.stringify(a.slice(-1500))); } catch {} }
function pickItem(cat, skip) {
  const L = DATA[cat] || [], used = usedSet(); let pool = L.filter(x => !used.has(cat + ':' + x[0]) && !skip.has(x[0]));
  if (pool.length < 5) pool = L.filter(x => !skip.has(x[0]));
  return pick(pool);
}
// sekoitus jaetaan pakasta, jossa on joka kategoria kerran, joten kaikki tulevat mukaan yhtä usein; ei samaa kahdesti peräkkäin
function mixCat(last = S.hist.length ? S.hist[S.hist.length - 1].cat : '') {
  if (!S.pakka?.length) S.pakka = shuffle(catKeys());
  let i = S.pakka.findIndex(k => k !== last); if (i < 0) { S.pakka.push(...shuffle(catKeys())); i = Math.max(0, S.pakka.findIndex(k => k !== last)); }
  return S.pakka.splice(i, 1)[0];
}

/* ---------- kierroksen kulku ---------- */
function startGame() {
  clearTimers(); S.round = -1; S.players = new Map(); S.game = Object.create(null); S.owe = new Map(); S.hist = []; S.fastest = { name: '', f: Infinity }; window.JomaKooste?.nollaa();
  if (!catKeys().length) return toast('Tuotedataa ei löytynyt (data/hinta).', 6000);
  if (!S.mode) return toast('Valitse ensin tuotteet.', 3000);
  JomaLataa.poyta(); nollaaValta(); S.plan = null; if (S.mode === 'chat') { tyhjennaTuotteet(); return startCatVote(); }
  if (S.arvottu !== S.mode) tyhjennaTuotteet(); S.arvottu = '';
  nextRound();
}
function nextRound() {
  clearTimers(); S.round++; uusiSabo();
  if (S.round >= ROUNDS) return toEnd();
  $('roundTag').textContent = `Tuote ${S.round + 1}/${ROUNDS}`;
  show('play'); nextBtn(null); clearProduct();
  otaTuote();
}
function clearProduct() {
  piilotaErik();
  $('pimg').innerHTML = '<span class="src" id="psrc"></span>'; $('pname').textContent = ''; $('specs').innerHTML = ''; $('hintNo').textContent = ''; $('opts').innerHTML = '';
  $('vTitle').textContent = 'Vastanneet'; $('vCount').textContent = '0'; $('vlist').innerHTML = ''; nimilista.n = 0; $('vlist').classList.remove('hidden');
  $('groups').classList.add('hidden'); $('groups').innerHTML = ''; $('fast').innerHTML = ''; $('verdict').classList.add('hidden'); $('hostPick').classList.add('hidden');
  $('ring').classList.add('off'); setRing(TIME); document.getElementById('bigPrice')?.remove(); $('play').classList.remove('closed');
}
/* chat äänestää kategoriat kerran alussa: jokainen äänestää omaa suosikkiaan (myös Sekoitus),
   ja 10 tuotetta jaetaan äänten suhteessa (10 % äänistä = 1 tuote, jäljelle jäävät paikat suurimmille
   jakojäännöksille, tasatilanteessa arvotaan). 20 s + striimin viive. */
const CV_TIME = 20;
const cvOpts = () => [...catKeys(), 'mix'];
const CV_SHORT = { alko: 'Alko', ruoka: 'Ruoka', elektro: 'Elektro', ikea: 'IKEA', steam: 'Pelit', tori: 'Tori', mix: 'Sekoitus' };
const cvInfo = k => k === 'mix' ? MODES.mix : CATS[k];
const CV_WORDS = { alko: 'alko', ruoka: 'ruoka ruokakauppa ruokaa s-kaupat skaupat kauppa', elektro: 'elektro elektroniikka verkkokauppa vk', ikea: 'ikea huonekalut huonekalu', steam: 'steam pelit peli', tori: 'tori tori.fi käytetyt kirppis', mix: 'sekoitus mix random randomizer kaikki' };
function parseCat(raw) { // numero 1–7 tai kategorian nimi
  const t = raw.trim().toLowerCase().replace(/^!/, ''), o = cvOpts();
  const m = /^([1-9])\b/.exec(t); if (m) return +m[1] <= o.length ? +m[1] - 1 : -1;
  const w = t.split(/\s+/)[0]; return o.findIndex(k => (CV_WORDS[k] || k).split(' ').includes(w));
}
function allocate(votes, n = ROUNDS) { // suurimman jakojäännöksen menetelmä
  const tot = votes.reduce((a, b) => a + b, 0), o = cvOpts();
  if (!tot) return o.map(k => k === 'mix' ? n : 0);
  const q = votes.map(v => v * n / tot), c = q.map(Math.floor); let left = n - c.reduce((a, b) => a + b, 0);
  const order = shuffle(o.map((k, i) => i).filter(i => votes[i] > 0)).sort((x, y) => (q[y] - c[y]) - (q[x] - c[x]));
  for (const i of order) { if (left <= 0) break; c[i]++; left--; }
  return c;
}
function startCatVote() {
  S.cvOpts = cvOpts(); S.cv = new Map(); S.phase = 'catvote'; S.plan = null;
  $('roundTag').textContent = 'Kategoriaäänestys'; show('play'); nextBtn(null); clearProduct();
  $('vTitle').textContent = 'Äänestäneet'; $('kick').textContent = '10 tuotetta'; $('question').textContent = 'Mistä tuotteet tulevat?';
  $('rule').innerHTML = `Äänestä numerolla <b>1–${S.cvOpts.length}</b> tai nimellä (esim. <b>alko</b>, <b>ikea</b>, <b>sekoitus</b>). 10\u00a0%\u00a0äänistä = 1\u00a0tuote.`;
  const el = $('catVote'); el.classList.remove('hidden'); drawCatVote();
  S.t0 = performance.now(); $('ring').classList.remove('off');
  const loop = () => { if (S.phase === 'catvote') { catTick(); requestAnimationFrame(loop); } }; requestAnimationFrame(loop);
}
function catTick() { const left = CV_TIME - (performance.now() - S.t0) / 1000 * SP; setRing(left, CV_TIME); if (left <= 0) catLoppui(); }
function catLoppui() { // myös juontajan välilyönnistä: viiveellä katsovien äänet ehtivät mukaan, toinen painallus ohittaa odotuksen
  S.phase = 'catgrace'; setRing(0, CV_TIME); $('ring').classList.add('off'); const d = streamDelay(); drawCatVote(); later(endCatVote, d * 1000);
}
function cvVotes() { const n = S.cvOpts.map(() => 0); S.cv.forEach(p => { if (p < n.length) n[p]++; }); return n; }
function drawCatVote(alloc) {
  const n = cvVotes(), tot = S.cv.size, a = alloc;
  $('catVote').innerHTML = `<div class="row seven">${S.cvOpts.map((k, i) => `<div class="c${alloc ? (a[i] ? ' win' : ' lose') : ''}" style="--c:${OPT[i % 4]}" data-i="${i}"><span class="L">${i + 1}</span><div class="e">${ico(k)}</div><b>${esc(cvInfo(k).n)}</b><i>${n[i]}</i><u>${tot ? Math.round(100 * n[i] / tot) + ' %' : '&nbsp;'}</u>${a ? `<em>${a[i]} ${a[i] === 1 ? 'tuote' : 'tuotetta'}</em>` : ''}</div>`).join('')}</div><p>${S.phase === 'catgrace' && !a && streamDelay() ? 'Viimeiset äänet… ' : ''}${tot} ${tot === 1 ? 'ääni' : 'ääntä'}</p>`; // tuotemäärät vasta tuloksessa: tasatilanteen arvonta vaihtelisi joka äänellä
  $('vCount').textContent = tot; nimilista([...S.cv.keys()].map(u => [S.seen.get(u) || u, isHost(u)])); // äänestäneet
}
function endCatVote() {
  const a = allocate(cvVotes()); S.plan = shuffle(S.cvOpts.flatMap((k, i) => Array(a[i]).fill(k)));
  drawCatVote(a); varaaTuotteet(); // kuvat latautuvat, kun chat katsoo tulosta
  $('catVote').querySelector('p').textContent = S.cv.size ? S.cvOpts.map((k, i) => a[i] ? `${cvInfo(k).n} ${a[i]}` : '').filter(Boolean).join(' · ') : 'Ei ääniä, kaikki tuotteet sekoituksesta';
  S.phase = 'loading'; later(() => { $('catVote').classList.add('hidden'); nextRound(); }, 4500);
}
const imgUrl = (cat, u) => u && u[0] === '~' ? (globalThis.HINTA_IMG?.[cat] || '') + u.slice(1) : u;
/* Tuotteet valitaan ja kuvat ladataan valmiiksi EDELLA kierrosta etukäteen (js/yhteiset/lataaja.js). Jos kuva ei lataudu, tilalle
   valitaan taustalla toinen tuote. Jos vuorossa oleva on yhä kesken, otetaan seuraava valmis, joten peli ei jää odottamaan. */
const EDELLA = 4;
function varaaTuotteet() {
  S.paikat ??= []; if (!S.erik) S.erik = arvoErikoiset();
  for (let r = Math.max(0, S.round); r < Math.min(ROUNDS, Math.max(0, S.round) + EDELLA); r++) if (!S.paikat[r]) {
    const k = S.mode === 'chat' ? S.plan?.[r] : S.mode, ed = S.paikat[r - 1]?.cat;
    const seka = !(k && k !== 'mix' && DATA[k]?.length), er = S.erik[r]; // seka: kategorioita saa yhdistellä (erikoiskierrokset)
    S.paikat[r] = { cat: !seka ? k : er && er !== 'kori' ? pick(catKeys()) : mixCat(ed), n: 0, er, seka }; haeTuote(S.paikat[r], r - Math.max(0, S.round)); setTimeout(hinnat, 0, S.paikat[r].cat); // hintojen painot valmiiksi ennen tuotetta
  }
}
function haeTuote(p, prio) {
  if (p.er) return haeErik(p, prio);
  const skip = new Set([...S.hist.flatMap(h => h.nimet || [h.name]), ...S.paikat.flatMap(erNimet), ...(S.bad ??= new Set())]); // S.bad: kuva ei latautunut
  if (p.n > 3) p.cat = mixCat(p.cat);
  p.it = pickItem(p.cat, skip); if (!p.it) return;
  const rec = p.rec = JomaLataa.kuva([imgUrl(p.cat, p.it[2])], { prio, aika: 8000, yritykset: 1 });
  rec.valmis.then(() => { if (p.rec !== rec || p.pois || rec.ok && rec.img.naturalWidth >= 40) return; rec.ok = false; S.bad.add(p.it[0]); if (++p.n < 7) haeTuote(p, prio); else p.loppu = true; });
}
function tyhjennaTuotteet() { for (const p of S.paikat || []) if (p) { p.pois = true; JomaLataa.peru(p.rec); erPeru(p); } S.paikat = []; S.erik = null; S.pakka = null; }
function valitseTuotteet() { // kuvien lataus alkaa jo aulassa, kun juontaja valitsee tuotteet
  if (S.phase !== 'lobby' || S.arvottu === S.mode) return;
  tyhjennaTuotteet(); S.round = -1; S.hist = []; S.arvottu = S.mode; if (S.mode !== 'chat') varaaTuotteet();
}
function otaTuote() {
  S.phase = 'loading'; varaaTuotteet(); const r = S.round, P = S.paikat, t0 = performance.now(), valmis = p => p?.er ? erValmis(p) : p?.rec?.ok && p.rec.img?.naturalWidth >= 40;
  const koe = () => {
    if (S.phase !== 'loading' || S.round !== r || S.paikat !== P) return;
    if (!valmis(P[r])) { const k = P.findIndex((p, i) => i > r && valmis(p) && !(p.er && (!r || S.hist[r - 1]?.er))); if (k > 0) [P[r], P[k]] = [P[k], P[r]]; }
    if (P[r].er && (valmis(P[r]) || P[r].loppu || performance.now() - t0 > 6000)) { P[r].pois = true; return beginErik(P[r]); } // puuttuvan kuvan tilalla kategorian kuvake
    if (valmis(P[r])) return beginItem(P[r].cat, P[r].it, P[r].rec.img);
    if ((P[r].loppu || performance.now() - t0 > 6000) && P[r].it) { P[r].pois = true; return beginItem(P[r].cat, P[r].it, null); } // verkko poikki: tuote ilman kuvaa, peli jatkuu
    setTimeout(koe, 100);
  };
  koe();
}
function beginItem(cat, it, im) {
  clearTimers(); const [name, price, , specs] = it, o = makeOptions(price, cat), c = CATS[cat];
  S.item = { cat, name, price, img: im?.src || '', specs: specs || [], opts: o.opts, correct: o.correct, shown: 0, int: o.opts.every(Number.isInteger) }; S.ans = new Map();
  S.hist.push({ cat, name, price, int: S.item.int }); markUsed(cat + ':' + name);
  $('kick').textContent = `Tuote ${S.round + 1}/${ROUNDS} · ${c.n}${BREAKS.includes(S.round) ? ' · juomatauko tämän jälkeen' : ''}`;
  $('question').textContent = 'Mikä on oikea hinta?';
  $('rule').innerHTML = cat === 'steam' ? 'Pelin <b>normaalihinta</b> Steamissa ilman alennusta.' : cat === 'tori' ? 'Myyjän <b>pyytämä hinta</b> ilmoituksessa.' : cat === 'alko' ? 'Hinta <b>Alkon</b> hinnastossa.' : `Hinta kaupassa <b>${globalThis.HINTA_PVM || 'keruuhetkellä'}</b>.`;
  $('rule').innerHTML += ` Vastaa chattiin <b>a–d</b> tai <b>1–4</b>.`;
  const pi = $('pimg'); pi.className = c.dark ? 'dark' : ''; pi.innerHTML = `<span class="src">${ico(cat)}${esc(c.src)}</span>`; if (im) { im.alt = ''; pi.prepend(im); } else pi.insertAdjacentHTML('afterbegin', ico(cat, 'ph'));
  $('pname').textContent = name;
  JomaVaihto.nayta($('opts'), o.opts.map(v => fmtP(v, S.item.int)), { nopeus: SP }); // kaikki hinnat yhtä aikaa, luvut paljastuvat hitaasti
  drawSpecs(); flash(`Tuote ${S.round + 1}/${ROUNDS} · ${c.e} ${c.n}`, 'cy', 1600);
  S.phase = 'play'; S.t0 = performance.now(); $('ring').classList.remove('off'); requestAnimationFrame(tick); varaaTuotteet();
}
// speksit paljastuvat tasaisesti: ensimmäinen heti, viimeinen noin 4/5 ajasta
const specAt = k => { const n = S.item.specs.length; return k === 0 ? 1 : 1 + k * (TIME * .8 - 1) / Math.max(1, n - 1); };
function drawSpecs() {
  const I = S.item, n = I.specs.length;
  $('hintNo').textContent = n ? `Vihjeet ${I.shown}/${n}` : '';
  const li = I.specs.slice(0, I.shown).map(([l, v], k) => `<li class="${l ? '' : 'desc'}" style="${k < I.shown - 1 ? 'animation:none' : ''}">${l ? `<b>${esc(l)}:</b>` : ''}${esc(v)}</li>`).join('');
  $('specs').innerHTML = li + (I.shown < n ? '<li class="wait">Lisää tietoa paljastuu pian…</li>' : '');
}
function drawVotes() {
  const a = [...S.ans.values()]; $('vCount').textContent = a.length;
  nimilista(a.map(v => [v.name, v.host]));
}
function nimilista(L) { // uusin ensin ja vain se ponnahtaa: ennen koko lista häivytettiin uudelleen joka viestillä ja pysyi vilkkaassa chatissa näkymättömänä
  const uusi = L.length > (nimilista.n || 0); nimilista.n = L.length;
  $('vlist').innerHTML = L.reverse().map(([n, host], i) => `<span class="${host ? 'host' : ''}${uusi && !i ? ' uusi' : ''}">${host ? '👑 ' : ''}${esc(n)}</span>`).join('');
}
setInterval(() => { if (S.phase === 'play') aikaKuluu(performance.now()); else if (S.phase === 'catvote') catTick(); }, 250); // aika kulkee, vaikka selain ei piirtäisi (toinen välilehti päällä)
function tick(now) { if (S.phase !== 'play') return; aikaKuluu(now); requestAnimationFrame(tick); }
function aikaKuluu(now) {
  const el = (now - S.t0) / 1000 * SP, left = TIME - el, I = S.item; setRing(left); kiireKello(el);
  if (kaikkiValmiina(el, left)) { I.shown = I.specs.length; drawSpecs(); return closeVotes(); }
  while (I.shown < I.specs.length && el >= specAt(I.shown)) { I.shown++; drawSpecs(); }
  if (left <= 0) { // aika loppui: odotetaan striimin viiveen verran myöhässä tulevia vastauksia
    I.shown = I.specs.length; drawSpecs();
    const d = JomaPisteet.vara(streamDelay()); if (!d) return closeVotes();
    S.phase = 'grace'; setRing(0); $('ring').classList.add('off'); flash('⏱️ Aika loppui! Viimeiset vastaukset…', '', d * 1000 / SP); later(closeVotes, d * 1000);
  }
}
function closeVotes() {
  S.phase = 'tally'; clearTimeout(flash.t); $('flash').className = ''; /* "Viimeiset vastaukset" pois, vaikka viivevara loppui etuajassa */ merkitseVali(); drawKassa(); setRing(0); $('ring').classList.add('off');
  const A = [...S.ans.values()].sort((a, b) => a.t - b.t);
  $('vTitle').textContent = 'Kuka arvasi mitä?'; $('vlist').classList.add('hidden'); $('play').classList.add('closed'); // vastausohje pois, ryhmille tilaa
  const g = $('groups'); g.classList.remove('hidden');
  const RYH = [0, 1, 2, 3].map(i => A.filter(a => a.pick === i));
  g.innerHTML = RYH.map((all, i) => `<div class="grp" data-i="${i}"><div class="L">${LET[i]}</div><div class="names">${all.map(a => `<span class="odota${a.host ? ' host' : ''}">${a.host ? '👑 ' : ''}${esc(a.name)}</span>`).join('') || '<i>ei ketään</i>'}</div></div>`).join('');
  fitGroups(innerHeight <= 820 ? 185 : 215); // tila tulosriville ja nopeimmille varataan heti, ettei nimiä katoa kesken katselun
  let t = 200;
  for (let i = 0; i < 4; i++) {
    const el = g.querySelector(`[data-i="${i}"]`), names = [...el.querySelectorAll('.odota')];
    later(() => { el.classList.add('on'); const o = $('opts').children[i], p = A.length ? Math.round(100 * RYH[i].length / A.length) : 0; o.querySelector('.pct').textContent = p + ' %'; o.querySelector('.fill').style.width = p + '%'; }, t); t += 220;
    const step = clamp(700 / (names.length || 1), 35, 140);
    names.forEach(s => { later(() => s.classList.remove('odota'), t); t += step; });
    t += 100;
  }
  later(reveal, t + 700);
}
function fitGroups(vara = 0) { // nimiä karsitaan "+N muuta" -merkinnäksi vain sen verran, että A–D-ryhmät ja nopeimmat mahtuvat; vara = tila, joka jätetään vielä tulossa oleville riveille
  const v = $('votes'), G = [...document.querySelectorAll('#groups .grp')], F = $('fast').children;
  const over = () => $('fast').getBoundingClientRect().bottom + vara > v.getBoundingClientRect().bottom - 4; // layoutin mitta (animaatioiden siirrot eivät vaikuta)
  const trim = () => { // vain monirivisistä ryhmistä
    const g = G.map(x => [x, x.querySelectorAll('.names span')]).filter(([x, l]) => l.length && x.querySelector('.names').offsetHeight > x.querySelector('.L').offsetHeight + 4).sort((a, b) => b[1].length - a[1].length)[0]; if (!g) return false;
    const nm = g[0].querySelector('.names'), m = nm.querySelector('i.more') || Object.assign(document.createElement('i'), { className: 'more' }), n = (+m.dataset.n || 0) + 1;
    g[1][g[1].length - 1].remove(); m.dataset.n = n; m.textContent = g[1].length > 1 ? `+${n} muuta` : `${n} ${n === 1 ? 'vastaaja' : 'vastaajaa'}`; nm.append(m); return true;
  };
  while (over() && F.length > 3) F[F.length - 1].remove(); // 1) kaksi nopeinta riittää, nimet ovat tärkeämpiä
  for (let k = 0; k < 300 && over() && trim(); k++); // 2) ryhmät lyhyemmiksi
  while (over() && F.length > 2) F[F.length - 1].remove(); // 3) vain nopein
  if (over()) $('fast').innerHTML = ''; // 4) ei tilaa: nopein lukee myös tulosrivillä (yksirivisten ryhmien nimien karsinta ei toisi tilaa)
}
function reveal() {
  if (S.item.er) return revealErik();
  S.phase = 'reveal'; const I = S.item, p = I.price;
  const box = document.createElement('div'); box.id = 'bigPrice'; box.innerHTML = `${ico('hintalappu', 'tag')}<small>Oikea hinta</small><b>${fmtP(0, I.int)}</b><span>${esc(CATS[I.cat].src)}${globalThis.HINTA_PVM ? ' · ' + HINTA_PVM : ''}</span>`; $('prodWrap').append(box);
  const b = box.querySelector('b'), t0 = performance.now(), dur = 1300 / SP; let ohi = false;
  const valmis = () => { if (ohi || S.phase !== 'reveal') return; ohi = true; b.textContent = fmtP(p, I.int); verdict(); };
  const roll = now => { const k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3); const v = k >= 1 ? p : (Number.isInteger(p) && (p >= 20 || I.int) ? Math.round(p * e) : Math.round(p * e * 100) / 100); b.textContent = fmtP(v, I.int); if (k < 1) requestAnimationFrame(roll); else valmis(); };
  requestAnimationFrame(roll); later(valmis, 1500); // ajastin varmistaa: piilossa oleva välilehti ei piirrä, ja peli jäisi paljastukseen
}
