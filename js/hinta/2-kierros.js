'use strict';
/* Hinta oikein: 2-kierros.js — tuotteen valinta, neljä hintaa, speksien paljastus, vastausten keruu ja oikean hinnan paljastus. */

/* ---------- hinnan muotoilu ja harhautushinnat ---------- */
const fmtP = v => (Number.isInteger(v) && v >= 20 ? v.toLocaleString('fi-FI').replace(/\u00a0/g, ' ') : v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')) + ' €';
function rounder(p) {
  const cents = Math.round(p * 100) % 100;
  if (cents === 0) { // tasahinnat: sama pyöristystarkkuus kuin oikeassa hinnassa (esim. Tori 250 €, IKEA 499 €)
    if (p >= 20 && p % 10 === 9) return v => Math.max(9, Math.round((v + 1) / 10) * 10 - 1);
    let g = 1; for (const x of [5, 10, 50, 100, 500, 1000, 5000]) if (p % x === 0 && x <= p / 4) g = x;
    if (p >= 20 && p % 10 === 0 && g < 10) g = 10;
    return v => Math.max(g, Math.round(v / g) * g);
  }
  const ends = [cents, cents, 99, 95, 49, 90, 89, 79, 98, 69, 59, 29, 19, 39, 50, 45, 25];
  return v => { const e = rnd() < .25 ? Math.floor(rnd() * 100) : pick(ends); const w = Math.floor(v) + e / 100; return Math.max(.05, +(w > 0 ? w : e / 100).toFixed(2)); };
}
function makeOptions(p) {
  const R = rounder(p), r = Math.floor(rnd() * 4); // oikean hinnan sija 0–3 halvimmasta kalleimpaan
  for (let t = 0; t < 60; t++) {
    const s = (p < 3 ? 1.28 : 1.22) + rnd() * (.34 + t * .01), o = [];
    for (let i = 0; i < 4; i++) o.push(i === r ? p : R(p * Math.pow(s, i - r) * (.93 + rnd() * .14)));
    const ok = o.every((v, i) => !i || v > o[i - 1] * 1.06) && o.every((v, i) => i === r || Math.abs(v - p) / p > .07) && o[0] > 0;
    if (ok) return { opts: o, correct: r };
  }
  const o = [p / 2.2, p / 1.5, p, p * 1.6].map((v, i) => i === 2 ? p : +v.toFixed(p < 20 ? 2 : 0)); return { opts: o, correct: 2 };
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
function mixCat() { const ks = catKeys(), last = S.hist.length ? S.hist[S.hist.length - 1].cat : ''; const c = ks.filter(k => k !== last); return pick(c.length ? c : ks); }

/* ---------- kierroksen kulku ---------- */
function startGame() {
  clearTimers(); S.round = -1; S.players = new Map(); S.game = {}; S.owe = new Map(); S.hist = []; S.fastest = { name: '', f: Infinity };
  if (!catKeys().length) return toast('Tuotedataa ei löytynyt (data/hinta).', 6000);
  nextRound();
}
function nextRound() {
  clearTimers(); S.round++; $('nextIn').classList.add('hidden');
  if (S.round >= ROUNDS) return toEnd();
  $('roundTag').textContent = `Tuote ${S.round + 1}/${ROUNDS}`;
  show('play'); nextBtn(null); clearProduct();
  if (S.mode === 'chat') return startCatVote();
  loadItem(CATS[S.mode] && DATA[S.mode]?.length ? S.mode : mixCat());
}
function clearProduct() {
  $('pimg').innerHTML = '<span class="src" id="psrc"></span>'; $('pname').textContent = ''; $('specs').innerHTML = ''; $('hintNo').textContent = ''; $('opts').innerHTML = '';
  $('vTitle').textContent = 'Vastanneet'; $('vCount').textContent = '0'; $('vlist').innerHTML = ''; $('vlist').classList.remove('hidden');
  $('groups').classList.add('hidden'); $('groups').innerHTML = ''; $('fast').innerHTML = ''; $('verdict').classList.add('hidden'); $('hostPick').classList.add('hidden');
  $('ring').classList.add('off'); setRing(TIME); document.getElementById('bigPrice')?.remove();
}
/* chat äänestää kategorian: neljä vaihtoehtoa A–D, 12 s + striimin viive */
const CV_TIME = 12;
function startCatVote() {
  const ks = shuffle(catKeys().slice()).slice(0, 4); S.cvOpts = ks; S.cv = new Map(); S.phase = 'catvote';
  const nb = numBase();
  $('kick').textContent = `Tuote ${S.round + 1}/${ROUNDS} · Chat äänestää`; $('question').textContent = 'Mistä seuraava tuote?'; $('rule').innerHTML = 'Äänestä kategoriaa kirjaimella <b>a–d</b>. Eniten ääniä saanut voittaa.';
  $('keys').innerHTML = ks.map((k, i) => `<div class="o${i}">${LET[i]}<small>tai ${nb + i}</small></div>`).join('');
  $('fmtNote').textContent = 'Ääni kategorialle. Tasapelissä arvotaan.';
  const el = $('catVote'); el.classList.remove('hidden'); drawCatVote();
  S.t0 = performance.now(); $('ring').classList.remove('off'); sfx.intro();
  const loop = () => { if (S.phase !== 'catvote') return; const left = CV_TIME - (performance.now() - S.t0) / 1000 * SP; setRing(left, CV_TIME); if (left <= 0) { S.phase = 'catgrace'; $('ring').classList.add('off'); const d = streamDelay(); el.querySelector('p').textContent = d ? 'Viimeiset äänet…' : ''; return later(endCatVote, d * 1000); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
function drawCatVote() {
  const n = [0, 0, 0, 0]; S.cv.forEach(p => { if (p < (S.cvOpts || []).length) n[p]++; });
  $('catVote').innerHTML = `<h2>Chat valitsee kategorian</h2><div class="row">${(S.cvOpts || []).map((k, i) => `<div class="c" style="--c:${OPT[i]}" data-i="${i}"><span class="L">${LET[i]}</span><div class="e">${CATS[k].e}</div><b>${esc(CATS[k].n)}</b><i>${n[i]}</i></div>`).join('')}</div><p>${S.cv.size} ääntä</p>`;
}
function endCatVote() {
  const n = [0, 0, 0, 0]; S.cv.forEach(p => { if (p < S.cvOpts.length) n[p]++; });
  const mx = Math.max(...n), best = S.cvOpts.map((k, i) => i).filter(i => n[i] === mx && i < S.cvOpts.length), w = pick(best);
  drawCatVote(); $('catVote').querySelectorAll('.c').forEach(c => c.classList.add(+c.dataset.i === w ? 'win' : 'lose')); sfx.cash();
  $('catVote').querySelector('p').textContent = mx ? `Voittaja: ${CATS[S.cvOpts[w]].n}` : 'Ei ääniä, arvottiin';
  S.phase = 'loading'; later(() => { $('catVote').classList.add('hidden'); loadItem(S.cvOpts[w]); }, 1800);
}
const imgUrl = (cat, u) => u && u[0] === '~' ? (globalThis.HINTA_IMG?.[cat] || '') + u.slice(1) : u;
function loadItem(cat, tries = 0) {
  S.phase = 'loading'; const skip = new Set(S.hist.map(h => h.name)), it = pickItem(cat, skip);
  if (!it) return toast('Kategoriassa ei ole tuotteita', 4000);
  const im = new Image(); let done = false;
  const fail = () => { if (done) return; done = true; skip.add(it[0]); if (tries < 6) loadItem(tries > 3 ? mixCat() : cat, tries + 1); else beginItem(cat, it, null); };
  im.onload = () => { if (done) return; if (im.naturalWidth < 40) return fail(); done = true; beginItem(cat, it, im); };
  im.onerror = fail; later(fail, 6000); im.referrerPolicy = 'no-referrer'; im.src = imgUrl(cat, it[2]);
}
function beginItem(cat, it, im) {
  clearTimers(); const [name, price, , specs] = it, o = makeOptions(price), c = CATS[cat];
  S.item = { cat, name, price, specs: specs || [], opts: o.opts, correct: o.correct, shown: 0 }; S.ans = new Map();
  S.hist.push({ cat, name, price }); markUsed(cat + ':' + name);
  $('kick').textContent = `Tuote ${S.round + 1}/${ROUNDS} · ${c.n}${BREAKS.includes(S.round) ? ' · juomatauko tämän jälkeen' : ''}`;
  $('question').textContent = 'Mikä on oikea hinta?';
  $('rule').innerHTML = cat === 'steam' ? 'Pelin <b>normaalihinta</b> Steamissa ilman alennusta.' : cat === 'tori' ? 'Myyjän <b>pyytämä hinta</b> ilmoituksessa.' : cat === 'alko' ? 'Hinta <b>Alkon</b> hinnastossa.' : 'Kaupan <b>normaalihinta</b> keruuhetkellä.';
  const pi = $('pimg'); pi.className = c.dark ? 'dark' : ''; pi.innerHTML = `<span class="src">${c.e} ${esc(c.src)}</span>`; if (im) { im.alt = ''; pi.prepend(im); } else pi.insertAdjacentHTML('afterbegin', `<div style="font-size:120px">${c.e}</div>`);
  $('pname').textContent = name;
  $('opts').innerHTML = o.opts.map((v, i) => `<div class="opt" style="--c:${OPT[i]}" data-i="${i}"><span class="L">${LET[i]}</span><span class="pr">${fmtP(v)}</span><span class="n"></span></div>`).join('');
  const nb = numBase();
  $('keys').innerHTML = [0, 1, 2, 3].map(i => `<div class="o${i}">${LET[i]}<small>tai ${nb + i}</small></div>`).join('');
  $('fmtNote').textContent = 'Pelkkä kirjain tai numero riittää. Vastausta saa vaihtaa; viimeisin jää voimaan ja sen aika ratkaisee nopeusbonuksen. Juontaja voi vastata myös näppäimillä 1–4.';
  drawSpecs(); flash(`Tuote ${S.round + 1}/${ROUNDS} · ${c.e} ${c.n}`, 'cy', 1600); sfx.go();
  S.phase = 'play'; S.t0 = performance.now(); S.lastSec = TIME + 1; $('ring').classList.remove('off'); requestAnimationFrame(tick);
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
  $('vlist').innerHTML = a.map(v => `<span class="${v.host ? 'host' : ''}">${v.host ? '👑 ' : ''}${esc(v.name)}</span>`).join('');
}
function tick(now) {
  if (S.phase !== 'play') return;
  const el = (now - S.t0) / 1000 * SP, left = TIME - el, I = S.item; setRing(left);
  while (I.shown < I.specs.length && el >= specAt(I.shown)) { I.shown++; drawSpecs(); sfx.spec(); }
  const sec = Math.ceil(left); if (sec !== S.lastSec) { S.lastSec = sec; if (sec <= 5 && sec > 0) sfx.tick(sec); }
  if (left <= 0) { // aika loppui: odotetaan striimin viiveen verran myöhässä tulevia vastauksia
    I.shown = I.specs.length; drawSpecs();
    const d = streamDelay(); if (!d) return closeVotes();
    S.phase = 'grace'; setRing(0); $('ring').classList.add('off'); sfx.end(); flash('⏱️ Aika loppui! Viimeiset vastaukset…', '', d * 1000 / SP); later(closeVotes, d * 1000); return;
  }
  requestAnimationFrame(tick);
}
function closeVotes() {
  const wasGrace = S.phase === 'grace'; S.phase = 'tally'; setRing(0); $('ring').classList.add('off'); if (!wasGrace) sfx.end();
  const A = [...S.ans.values()].sort((a, b) => a.t - b.t);
  $('vTitle').textContent = 'Kuka arvasi mitä?'; $('vlist').classList.add('hidden');
  const g = $('groups'); g.classList.remove('hidden');
  g.innerHTML = [0, 1, 2, 3].map(i => `<div class="grp" data-i="${i}"><div class="L" style="background:${OPT[i]}">${LET[i]}</div><div class="names"></div></div>`).join('');
  let t = 200;
  for (let i = 0; i < 4; i++) {
    const el = g.querySelector(`[data-i="${i}"]`), names = A.filter(a => a.pick === i);
    later(() => { el.classList.add('on'); if (!names.length) el.querySelector('.names').innerHTML = '<i>ei ketään</i>'; $('opts').querySelector(`[data-i="${i}"] .n`).textContent = names.length ? names.length + ' 👤' : ''; }, t); t += 220;
    const step = clamp(700 / (names.length || 1), 35, 140);
    names.forEach(a => { later(() => { const s = document.createElement('span'); if (a.host) s.className = 'host'; s.textContent = (a.host ? '👑 ' : '') + a.name; el.querySelector('.names').append(s); sfx.pop(); }, t); t += step; });
    t += 100;
  }
  later(reveal, t + 700);
}
function reveal() {
  S.phase = 'reveal'; const I = S.item, p = I.price;
  const box = document.createElement('div'); box.id = 'bigPrice'; box.innerHTML = `<small>Oikea hinta</small><b>${fmtP(0)}</b><span>${esc(CATS[I.cat].src)}</span>`; $('prodWrap').append(box);
  const b = box.querySelector('b'), t0 = performance.now(), dur = 1300 / SP;
  const roll = now => { const k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3); const v = k >= 1 ? p : (Number.isInteger(p) && p >= 20 ? Math.round(p * e) : Math.round(p * e * 100) / 100); b.textContent = fmtP(v); if (k < 1) { if (rnd() < .5) sfx.roll(); requestAnimationFrame(roll); } else { sfx.cash(); verdict(); } };
  requestAnimationFrame(roll);
}
