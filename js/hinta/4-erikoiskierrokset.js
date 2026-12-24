'use strict';
/* Hinta oikein: 4-erikoiskierrokset.js — Ostoskori, Mikä on kallein, Mikä ei kuulu hintaluokkaan ja Hintaketju (kolme pelissä, ks. arvoErikoiset).
   Tuotteet tulevat samasta datasta. Paikka S.paikat[r] saa kentän er (tyyppi) ja kohdat (tuotteet, hintahaarukat ja kuvat);
   muu kierros (äänet, pisteet, huikat, tauot) kulkee tavallista reittiä 2-kierros.js:ssä ja 3-tulos-ja-juomat.js:ssä. */

const ERIK = {
  kori: { n: 'Ostoskori', q: 'Mitä kori maksaa yhteensä?', r: 'Laske kaikki <b>kolme tuotetta</b> yhteen.' },
  kallein: { n: 'Kallein', q: 'Mikä näistä on kallein?', r: 'Yksi on <b>selvästi kallein</b>.' },
  outo: { n: 'Hintaluokka', q: 'Mikä ei kuulu hintaluokkaan?', r: '' }, // sääntö kertoo hintaluokan (beginErik)
  ketju: { n: 'Hintaketju', q: 'Kalliimpi vai halvempi?', r: 'Vertaa aina <b>edelliseen tuotteeseen</b>.' }
};
const KETJU = [[1, 1], [1, 0], [0, 1], [0, 0]], KETJU_T = ['Kalliimpi, kalliimpi', 'Kalliimpi, halvempi', 'Halvempi, kalliimpi', 'Halvempi, halvempi'];

/* Noin joka kolmas tuote: ei ensimmäinen, ei kahta peräkkäin eikä samaa tyyppiä kahdesti. Kori ja kallein joka pelissä, kolmas vuorottelee. */
function arvoErikoiset() {
  S.kolmas = S.kolmas === 'outo' ? 'ketju' : S.kolmas === 'ketju' ? 'outo' : pick(['outo', 'ketju']);
  const t = shuffle(['kori', 'kallein', S.kolmas]), e = Array(ROUNDS).fill('');
  [1 + Math.floor(rnd() * 2), 4 + Math.floor(rnd() * 2), 7 + Math.floor(rnd() * 2)].forEach((r, i) => { e[r] = t[i]; });
  const pakko = TEST && QS.get('erikois'); if (pakko && ERIK[pakko]) e.fill(pakko, 1); // testeissä ?erikois=kori: joka tuote
  return e;
}

/* ---------- tuotteet erikoiskierroksille ---------- */
const KPL = /\d\s*(?:kpl|kappaletta|pkt|ps|pcs|pack|pari)|\d\s*x\s*\d/i, KOKO = /\d\s*(?:l|cl|ml|litraa)\b/i;
const EI_TORI = /vuokra|varattu|\bmyyty\b|catawiki|ovh|kpl|kappale|\/\s*(?:kk|vrk|m)\b|\bper\b|hinta/i; // kuvaus ei näy, joten epäselvästi hinnoitellut pois
// koko pitää näkyä nimessä, koska erikoiskierroksessa speksejä ei näytetä
const erNimi = (cat, it) => { const k = cat === 'alko' && !KOKO.test(it[0]) && (it[3] || []).find(s => s[0] === 'Pakkauskoko'); return k ? `${it[0]}, ${k[1]}` : it[0]; };
function erKelpaa(cat, it) {
  const [n, p, u, sp = []] = it; if (!u || !(p >= .5) || n.length > 58 || /\.gif$/i.test(u)) return false;
  if (cat === 'alko') return KOKO.test(erNimi(cat, it));
  if (cat === 'tori') return !EI_TORI.test(n.replace(KPL, '') + ' ' + sp.filter(s => !s[0]).map(s => s[1]).join(' '));
  return KPL.test(n) || !sp.some(s => /\d\s*(?:kpl|kappaletta|pack)\b/i.test(s[1]) && !/^1\s*kpl/i.test(s[1])); // pakkauksen määrä vain spekseissä: ei kelpaa
}
const ER_L = {};
const erLista = cat => ER_L[cat] ??= (DATA[cat] || []).filter(it => erKelpaa(cat, it));
const erEtsi = (cat, lo, hi, ohita, used) => { const L = erLista(cat).filter(x => x[1] >= lo && x[1] <= hi && !ohita.has(x[0])), u = L.filter(x => !used.has(cat + ':' + x[0])); return pick(u.length ? u : L); };
/* Joka tyypille tavoitehinnat kiinteinä haarukoina, joten yhden tuotteen vaihto (kuva ei lataudu) ei riko kierrosta. */
function erHaarukat(er, m) {
  const h = (a, b) => ({ lo: m * a, hi: m * b });
  if (er === 'kori') return { h: [h(.7, 1.4), h(.35, 1.6), h(.25, 2.2)] };
  if (er === 'kallein') { const w = Math.floor(rnd() * 4), v = shuffle([h(.62, .84), h(.45, .8), h(.35, .7)]); v.splice(w, 0, h(1, 1.2)); return { h: v, correct: w }; }
  if (er === 'outo') { const w = Math.floor(rnd() * 4), v = [h(.82, 1.2), h(.82, 1.2), h(.82, 1.2)]; v.splice(w, 0, rnd() < .5 ? h(2, 3.4) : h(.24, .46)); return { h: v, correct: w }; }
  const w = Math.floor(rnd() * 4), k = [1]; for (const ylos of KETJU[w]) { const s = 1.45 + rnd() * .75; k.push(k[k.length - 1] * (ylos ? s : 1 / s)); }
  return { h: k.map(x => h(x * .91, x * 1.09)), correct: w };
}
function erRyhma(p, ohita) { // kohdat, tai null jos sopivia ei löydy
  const used = usedSet(), ks = catKeys();
  for (let t = 0; t < 80; t++) {
    const n = p.er === 'kori' || p.er === 'ketju' ? 3 : 4, sek = p.seka && p.er !== 'kori', cats = sek ? shuffle(ks.slice()).slice(0, n) : Array(n).fill(p.cat);
    while (cats.length < n) cats.push(pick(ks));
    const ank = pick(erLista(cats[0])); if (!ank || ank[1] < (p.er === 'outo' ? 5 : p.er === 'kori' ? 1 : 3)) continue;
    const { h, correct } = erHaarukat(p.er, ank[1]), o = new Set(ohita), out = [];
    for (let i = 0; i < n; i++) { const it = erEtsi(cats[i], h[i].lo, h[i].hi, o, used); if (!it) break; o.add(it[0]); out.push({ cat: cats[i], ...h[i], it }); }
    if (out.length === n) { p.m = ank[1]; p.correct = correct; return out; }
  }
  return null;
}
const erNimet = p => p?.er ? (p.kohdat || []).map(k => k.it[0]) : p?.it ? [p.it[0]] : [];
const erValmis = p => !!p.kohdat && p.kohdat.every(k => k.rec?.ok && k.rec.img?.naturalWidth >= 40);
const erPeru = p => (p.kohdat || []).forEach(k => JomaLataa.peru(k.rec));
function haeErik(p, prio) {
  const ohita = () => new Set([...S.hist.flatMap(h => h.nimet || [h.name]), ...S.paikat.flatMap(erNimet), ...(S.bad ??= new Set())]);
  p.kohdat = erRyhma(p, ohita()); if (!p.kohdat) { p.er = ''; return haeTuote(p, prio); } // ei sopivia: tavallinen tuote
  const lataa = k => {
    const rec = k.rec = JomaLataa.kuva([imgUrl(k.cat, k.it[2])], { prio, aika: 8000, yritykset: 1 });
    rec.valmis.then(() => {
      if (k.rec !== rec || p.pois || rec.ok && rec.img.naturalWidth >= 40) return;
      rec.ok = false; S.bad.add(k.it[0]); const uusi = ++p.n < 9 && erEtsi(k.cat, k.lo, k.hi, ohita(), usedSet());
      if (uusi) { k.it = uusi; lataa(k); } else p.loppu = true;
    });
  };
  p.kohdat.forEach(lataa);
}

/* ---------- vastausvaihtoehdot ---------- */
/* Korin harhautukset: sentit otetaan kolmen oikean tuotteen summasta, jotta loppuosa ei paljasta oikeaa vastausta. */
function koriHinnat(sum, cat) {
  const L = erLista(cat), kok = Number.isInteger(sum), sentit = () => Math.round((pick(L)[1] + pick(L)[1] + pick(L)[1]) * 100) % 100 / 100;
  for (let t = 0; t < 200; t++) {
    const r = Math.floor(rnd() * 4), s = 1.24 + rnd() * .3, o = [0, 1, 2, 3].map(i => { if (i === r) return sum; const g = sum * Math.pow(s, i - r) * (.95 + rnd() * .1), c = kok ? 0 : sentit(); return +(Math.max(0, Math.round(g - c)) + c).toFixed(2); });
    if (o.every((v, i) => v > 0 && (!i || v > o[i - 1] * 1.08))) return { opts: o, correct: r };
  }
  return makeOptions(sum, cat);
}
const erPyorista = (v, f) => { const g = v < 20 ? 1 : v < 200 ? 5 : 10; return f(v / g) * g; };

/* ---------- kierros ---------- */
function beginErik(p) {
  clearTimers(); const er = p.er, E = ERIK[er], K = p.kohdat, H = K.map(k => k.it[1]), sum = +H.reduce((a, b) => a + b, 0).toFixed(2);
  const kori = er === 'kori', o = kori ? koriHinnat(sum, p.cat) : { opts: [], correct: p.correct }, voi = kori ? K[0] : er === 'ketju' ? K[2] : K[o.correct]; // voi: tuote, josta kierros muistetaan
  const I = S.item = { er, cat: kori ? p.cat : voi.cat, name: kori ? 'Ostoskori' : erNimi(voi.cat, voi.it), price: kori ? sum : voi.it[1], specs: [], opts: o.opts, correct: o.correct, shown: 0, int: (kori ? [...o.opts, ...H] : H).every(Number.isInteger), hinnat: H, img: voi.rec?.ok ? voi.rec.src : '' };
  I.teksti = kori ? null : i => er === 'ketju' ? KETJU_T[i] : erNimi(K[i].cat, K[i].it);
  // kuka kerää huikan: korissa kauimmas arvannut, kalleimmassa halvimman valinnut, ketjussa vain molemmat väärin arvannut, hintaluokassa ei kukaan
  if (er === 'kallein') { I.dist = i => -H[i]; I.farT = f => `Halvin valinta ${f.map(i => LET[i]).join(' ja ')}`; I.farTag = 'HALVIN VALINTA'; }
  if (er === 'ketju') { I.dist = i => i === 3 - o.correct ? 1 : -1; I.farT = f => `Molemmat väärin (${LET[f[0]]})`; I.farTag = 'MOLEMMAT VÄÄRIN'; }
  if (er === 'outo') I.dist = () => -1; else if (er === 'kallein') { const min = I.dist; I.dist = i => 1e9 + min(i); }
  S.ans = new Map(); S.hist.push({ er, cat: I.cat, name: I.name, price: I.price, int: I.int, nimet: K.map(k => k.it[0]) }); K.forEach(k => markUsed(k.cat + ':' + k.it[0]));
  $('kick').textContent = `Tuote ${S.round + 1}/${ROUNDS} · ${E.n}${BREAKS.includes(S.round) ? ' · juomatauko tämän jälkeen' : ''}`;
  $('question').textContent = E.q;
  let r = E.r; if (er === 'outo') { const m = H.filter((_, i) => i !== o.correct); const lo = erPyorista(Math.min(...m), Math.floor), hi = erPyorista(Math.max(...m), Math.ceil); r = `Kolme maksaa <b>${lo < hi ? lo + '–' : ''}${hi} €</b>, yksi jotain aivan muuta.`; }
  $('rule').innerHTML = `${r} Vastaa <b>a–d</b> tai <b>1–4</b>.`;
  piirraErik(er, K, H, I);
  JomaVaihto.nayta($('opts'), kori ? o.opts.map(v => fmtP(v, I.int)) : [0, 1, 2, 3].map(I.teksti), { nopeus: SP, kesto: kori ? 8 : 2 });
  $('opts').classList.toggle('nimet', !kori); flash(E.n, 'cy', 1600);
  S.phase = 'play'; S.t0 = performance.now(); $('ring').classList.remove('off'); requestAnimationFrame(tick); varaaTuotteet();
}
function piirraErik(er, K, H, I) {
  const el = $('erik'), kirj = er === 'kallein' || er === 'outo'; $('prod').classList.add('hidden'); el.className = er;
  el.innerHTML = K.map((k, i) => `${er === 'ketju' && i ? '<div class="eknuoli">?</div>' : er === 'kori' && i ? '<div class="eknuoli">+</div>' : ''}<div class="ek${CATS[k.cat].dark ? ' dark' : ''}" data-i="${i}"${kirj ? ' data-v' : ''}><div class="ekk">${kirj ? `<span class="ekl">${LET[i]}</span>` : ''}<b class="ekp${er === 'ketju' && !i ? ' on' : ''}">${er === 'ketju' && !i ? fmtP(H[0], I.int) : ''}</b></div><div class="ekn">${esc(erNimi(k.cat, k.it))}</div></div>`).join('');
  [...el.querySelectorAll('.ekk')].forEach((x, i) => { const r = K[i].rec, im = r?.ok && r.img; if (im) { im.alt = ''; x.prepend(im); } else x.insertAdjacentHTML('afterbegin', ico(K[i].cat, 'ph')); });
}
/* Hinnat paljastuvat yksitellen, ratkaiseva viimeisenä, sitten tulos */
function revealErik() {
  S.phase = 'reveal'; const I = S.item, er = I.er, el = $('erik'), C = [...el.querySelectorAll('.ek')], VALI = 950;
  const jarj = er === 'kallein' ? [0, 1, 2, 3].sort((a, b) => I.hinnat[a] - I.hinnat[b]) : er === 'outo' ? [...[0, 1, 2, 3].filter(i => i !== I.correct), I.correct] : er === 'ketju' ? [1, 2] : [0, 1, 2];
  jarj.forEach((i, k) => later(() => {
    const p = C[i].querySelector('.ekp'); p.textContent = fmtP(I.hinnat[i], I.int); p.classList.add('on');
    if (er === 'ketju') { const n = el.querySelectorAll('.eknuoli')[i - 1], ylos = I.hinnat[i] > I.hinnat[i - 1]; n.textContent = ylos ? '▲' : '▼'; n.classList.add(ylos ? 'ylos' : 'alas'); }
    if ((er === 'kallein' || er === 'outo') && i === I.correct) C[i].classList.add('oikea');
  }, 200 + k * VALI));
  later(() => {
    if (er !== 'kori') return verdict();
    const box = document.createElement('div'); box.id = 'bigPrice'; box.className = 'summa'; box.innerHTML = `<small>Kori yhteensä</small><b>${fmtP(I.price, I.int)}</b>`; $('prodWrap').append(box); later(verdict, 500);
  }, 200 + jarj.length * VALI);
}
function piilotaErik() { drawKassa(); $('erik').className = 'hidden'; $('erik').innerHTML = ''; $('prod').classList.remove('hidden'); $('opts').classList.remove('nimet'); }

if (window.JomaHiiri) JomaHiiri.on('#erik .ek[data-v]', el => S.phase === 'play' ? 'abcd'[+el.dataset.i] : null); // tuotekuvan klikkaus = sama kirjain
