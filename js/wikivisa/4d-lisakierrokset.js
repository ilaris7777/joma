/* Wiki-visa: 4d-lisakierrokset.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- Pikakierros ja Aikajana sekä apurit: Lämpenee-vihje ja kartan lähennys (joulukuu 2026) ----------
   Uudet kierrokset syntyvät valmiista kysymyksistä (WQ.make: valhe ja järjestä), joten omaa dataa ei tarvita. */
SPECIALS_ALL.push('pika', 'aikajana');
Object.assign(SPN, { pika: 'Totta vai valhe', aikajana: 'Aikajana' });
Object.assign(SPD, { pika: 'Kolme väitettä, vastaa kaikkiin yhdellä viestillä', aikajana: 'Mihin väliin tämä kuuluu?' });
Object.assign(SIMG, { pika: ['valhe', 'kysymys'], aikajana: ['jarjesta', 'tiimalasi'] });
const OMAT = {
  // Pikakierros: kolme väitettä, chat vastaa yhdellä viestillä (tvt = totta, valhe, totta). Vähintään yksi valhe ja yksi tosi.
  pika() {
    const v = [];
    for (let k = 0; k < 12 && v.length < 3; k++) {
      const q = WQ.make(MIX, 'valhe'); if (!q) break; const valhe = v.length < 2 ? Math.random() < .5 : v.every(x => x.ok) || (v.some(x => x.ok) && Math.random() < .5);
      const i = valhe ? q.correct : shuffle([0, 1, 2, 3].filter(x => x !== q.correct))[0], t = q.opts[i];
      if (t.length > 95 || v.some(x => x.t.slice(0, 9) === t.slice(0, 9))) continue; // ei kahta samanlaista väitettä
      v.push({ t, ok: !valhe, tosi: valhe ? String(q.fact || '').replace(/^Totuus:\s*/, '') : '' });
    }
    if (v.length < 3) return null; const s = shuffle(v), order = s.map(x => x.ok ? 't' : 'v').join('');
    return { type: 'pika', kind: 'pika', topic: MIX, special: 'pika', text: 'Totta vai valhe?', sub: '', items: s.map(x => x.t), vaitteet: s, order, ans: s.map((x, i) => `${i + 1} ${x.ok ? 'totta' : 'valhe'}`).join(' · '), opts: [], correct: -1, wiki: '' };
  },
  // Aikajana: kolme tapausta janalla, mihin väliin neljäs kuuluu (A–D, kuten tavallinen kysymys)
  aikajana(aihe) {
    for (let k = 0; k < 8; k++) {
      const q = WQ.make(aihe, 'järjestä'); if (!q?.facts || q.facts.length !== 4) continue;
      const i = Math.floor(Math.random() * 4), [nimi, vuosi] = q.facts[i], muut = q.facts.filter((_, x) => x !== i); if (q.facts.some(f => /\d{3}/.test(f[0]))) continue;
      const y = muut.map(f => f[1]), opts = [`Ennen vuotta ${y[0]}`, `${y[0]} – ${y[1]}`, `${y[1]} – ${y[2]}`, `Vuoden ${y[2]} jälkeen`], laji = vuosiLaji(q.facts.map(f => f[0]));
      return { type: 'aikajana', kind: 'abc', topic: q.topic, special: 'aikajana', text: `Mihin väliin kuuluu ${nimi}?`, sub: laji ? `Janalla on ${laji}.` : '', jana: muut, opts, correct: i, ans: `${nimi}, ${vuosi}`, facts: q.facts.map((f, x) => x === i ? [`${nimi}, ${vuosi}`, '◀'] : f), wiki: nimi };
    }
    return null;
  },
};
const LAJIT = { ihmiset: 'syntymävuosi', kuninkaalliset: 'syntymävuosi', elokuvat: 'ensi-iltavuosi', selokuvat: 'ensi-iltavuosi', bandit: 'perustamisvuosi', sbandit: 'perustamisvuosi', albumit: 'julkaisuvuosi', yritykset: 'perustamisvuosi', syritykset: 'perustamisvuosi', seurat: 'perustamisvuosi', automerkit: 'perustamisvuosi', kirjat: 'ilmestymisvuosi', keksinnot: 'keksimisvuosi', alkuaineet: 'löytämisvuosi', tapahtumat: 'alkamisvuosi', avaruuslennot: 'laukaisuvuosi', rakennukset: 'valmistumisvuosi', videopelit: 'julkaisuvuosi', lautapelit: 'julkaisuvuosi' };
function vuosiLaji(n) { for (const [p, l] of Object.entries(LAJIT)) { const b = WIKI[p]; if (b && n.every(x => b.some(r => r[0] === x))) return l; } return ''; }
const teeKysymys = (aihe, sp) => sp && OMAT[sp] ? OMAT[sp](aihe) : WQ.make(aihe, sp);
const janaHtml = q => `<div class="jana">${q.jana.map((f, i) => `<div class="jv"><b>${'ABCD'[i]}</b></div><div class="ja"><em>${esc(f[1])}</em><span>${esc(f[0])}</span></div>`).join('')}<div class="jv"><b>D</b></div></div>`;

/* ---------- pikakierros ---------- */
const pikaP = t => { const s = String(t).toLowerCase().replace(/totta|tosi/g, 't').replace(/valhetta|valhe|tarua|taru/g, 'v').replace(/[^\p{L}\p{N}]+/gu, ''); return /^[tv]{3}$/.test(s) ? s : null; };
const pikaOsui = o => o ? [...o].filter((c, i) => c === S.q.order[i]).length : 0;
const pikaPts = n => [0, 20, 80, 150][n];
function pikaRivit() { // väitteet numeroina 1–3, juontaja voi klikata T tai V
  JomaVaihto.nayta($('opts'), S.q.items); $('opts').classList.add('pika');
  [...$('opts').children].forEach((el, i) => { el.querySelector('.l').textContent = i + 1; el.querySelector('.pct').innerHTML = '<span class="pk"><i data-v="t">T</i><i data-v="v">V</i></span>'; });
}
const PK = { q: null, v: [] };
function pikaKlik(rivi, v) { // valinta ei korostu ruudulla, ettei juontajan vastaus paljastu
  if (S.host !== null || !['read', 'vote'].includes(S.phase)) return null; if (laskuKesken()) return v; if (PK.q !== S.q) { PK.q = S.q; PK.v = []; }
  PK.v[rivi] = v; const n = PK.v.filter(Boolean).length; if (n === 3) return PK.v.join(''); $('lock').textContent = `Juontajan väitteet: ${n}/3 valittu`; return true;
}
function showTallyPika() {
  S.phase = 'counting'; $('afmt').classList.add('hidden'); const q = S.q;
  const all = [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t); if (S.host) all.unshift(['__host', { name: hostName(), o: S.host, host: 1 }]);
  showOv('tally ptally', `<div class="thead"><div><div class="kick">Totta vai valhe</div><h2 id="ph">Chatin vastaukset</h2><div class="sub" id="tsub"></div></div></div>
    <div class="oitems pitems">${q.items.map((it, i) => `<div class="oitem" data-i="${i}"><b>${i + 1}</b><span>${esc(it)}<small></small></span><em></em></div>`).join('')}</div><div class="ychips" id="ychips"></div>`);
  const step = all.length ? Math.max(60, Math.min(220, 3000 / all.length)) : 0; let t = 400;
  all.forEach(([u, v]) => later(() => rajaaLaput($('ychips'), `<span class="chip ${v.host ? 'host' : ''}" data-u="${esc(u)}">${v.host ? '🎙 ' : ''}${esc(v.name)} <small>${v.o.toUpperCase()}</small></span>`), t += step));
  later(() => { setP('Laskenta', null, 'Vastaukset laskettu!'); wait(1.5, revealPika, 'Paljasta väitteet'); }, t + 300);
}
function rajaaLaput(box, html) { // vapaat nimilaput: loput "+N muuta", ettei lista valu juontajan palkin alle
  const m = box.querySelector('.chip.more'); if (m) { m.dataset.n = +m.dataset.n + 1; m.textContent = `+${m.dataset.n} muuta`; return; }
  box.insertAdjacentHTML('beforeend', html); if (box.lastElementChild.getBoundingClientRect().bottom <= innerHeight - 180) return;
  let k = 1; box.lastElementChild.remove(); if (box.children.length > 1) { box.lastElementChild.remove(); k++; } box.insertAdjacentHTML('beforeend', `<span class="chip more" data-n="${k}">+${k} muuta</span>`);
}
function revealPika() {
  S.phase = 'reveal'; const q = S.q, final = viimeinen(), rows = [], wrong = [], V = [...S.votes.values()];
  S.votes.forEach((v, u) => { const n = pikaOsui(v.o); rows.push({ name: v.name, p: pikaPts(n), d: 0, a: 1, c: n === 3 ? 1 : 0 }); if (n < 2) wrong.push({ u, name: v.name }); });
  const hn = pikaOsui(S.host), hostOk = hn >= 2; rows.push({ name: hostName(), p: pikaPts(hn), d: 0, a: S.host === null ? 0 : 1, c: hn === 3 ? 1 : 0 });
  const chat = V.length ? [0, 1, 2].filter(i => window.JomaVastakkain?.enemmisto(V.map(v => v.o[i])) === q.order[i]).length : null; // chatin enemmistön vastaus joka väitteeseen
  record(rows); bank(rows); S.drinkers = kerays({ wrong, host: !hostOk, hostNone: S.host === null, bonus: null, final }); setP('Paljastus', null, 'Totta vai valhe?');
  q.vaitteet.forEach((x, i) => later(() => { const el = document.querySelector(`.pitems .oitem[data-i="${i}"]`); if (!el) return; const ok = V.filter(v => v.o[i] === q.order[i]).length;
    el.classList.add(x.ok ? 'on' : 'vale'); el.querySelector('em').innerHTML = `<b>${x.ok ? 'TOTTA' : 'VALHE'}</b>${V.length ? Math.round(100 * ok / V.length) + ' % tiesi' : ''}`; if (x.tosi) el.querySelector('small').textContent = 'Oikeasti: ' + x.tosi; }, 900 + i * 1500));
  later(() => {
    Nirmo.result(); otteluPisteet(chat, S.host === null ? null : hn, 2);
    document.querySelectorAll('#ychips .chip[data-u]').forEach(el => { const u = el.dataset.u, n = pikaOsui(u === '__host' ? S.host : S.votes.get(u)?.o); el.classList.add(n >= 2 ? 'okc' : 'badc'); el.querySelector('small').textContent = n + '/3'; });
    const taydet = V.filter(v => v.o === q.order).map(v => v.name); $('ph').innerHTML = `<span id="tsong">${taydet.length ? 'Kaikki oikein: ' + nimet(taydet) : 'Kukaan ei saanut kaikkia oikein'}</span>`;
    $('opts').classList.remove('pika'); $('opts').innerHTML = q.vaitteet.map((x, i) => `<div class="opt ${x.ok ? 'right' : 'wrong'}"><div class="l">${i + 1}</div><span>${esc(x.t)}</span><span class="pct">${x.ok ? 'totta' : 'valhe'}</span></div>`).join('');
    setP('Oikea vastaus', q.ans, ''); $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : `Juontaja: ${hn}/3 oikein`; $('lock').classList.toggle('on', hostOk);
    afterReveal('Kaikki selvisivät!');
  }, 900 + 3 * 1500);
}

/* ---------- Arvaa artikkeli: Lämpenee-vihje. Kertoo vain, kenen arvaus oli lähellä, ei miksi. ----------
   2 = polttaa (sama ohjaaja, kaupunki ja sen maa, sama ammatti ja kotimaa, yhteinen sana), 1 = lämpenee (sama laji, maanosa tai aikakausi) */
const LK = {}; const lampoPankki = p => LK[p] ??= new Map((WIKI[p] || []).map(r => [WQ.nz(r[0]), r]));
function lampo(arvaus, q) {
  const g = WQ.nz(arvaus), a = WQ.nz(q.ans); if (g.length < 3) return 0; const on = (p, n) => lampoPankki(p).get(n);
  const sanat = s => String(s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4 && !/^(the|and|ja)$/.test(w)), sa = sanat(q.ans); if (sanat(arvaus).some(w => sa.includes(w))) return 2;
  const yht = (x, y) => (x || []).some(o => (y || []).includes(o)), osa = maa => on('maat', WQ.nz(maa))?.[2];
  let A, G;
  if ((A = on('ihmiset', a)) && q.q === A[11]) { if (G = on('ihmiset', g)) return yht(A[8], G[8]) ? (A[6] && A[6] === G[6] ? 2 : 1) : A[6] && A[6] === G[6] ? 1 : 0; return A[6] && WQ.nz(A[6]) === g ? 1 : 0; }
  if ((A = on('maat', a)) && q.q === A[9]) { if (G = on('maat', g)) return G[2] === A[2] ? 1 : 0; if (G = on('kaupungit', g)) return G[1] === A[0] ? 2 : osa(G[1]) === A[2] ? 1 : 0; return WQ.nz(A[2]) === g ? 1 : 0; }
  if ((A = on('kaupungit', a)) && q.q === A[5]) { if (G = on('kaupungit', g)) return G[1] === A[1] ? 2 : osa(A[1]) && osa(G[1]) === osa(A[1]) ? 1 : 0; if (G = on('maat', g)) return G[0] === A[1] ? 2 : G[2] === osa(A[1]) ? 1 : 0; return 0; }
  if ((A = on('elokuvat', a)) && q.q === A[5]) { if (A[2]?.some(o => WQ.nz(o) === g)) return 2; if (G = on('elokuvat', g)) return yht(A[2], G[2]) ? 2 : Math.abs(A[1] - G[1]) <= 5 ? 1 : 0; return 0; }
  if ((A = on('bandit', a)) && q.q === A[5]) { if ((G = on('albumit', g)) && G[1] === A[0]) return 2; if (G = on('bandit', g)) return A[2] && A[2] === G[2] ? (Math.abs(A[1] - G[1]) <= 5 ? 2 : 1) : 0; return 0; }
  return 0;
}
function lampene(name, arvaus) { // palauttaa asteen ja näyttää viimeisimmät lähellä olleet
  const n = lampo(arvaus, S.q); if (!n) return 0; if (S.lampoQ !== S.q) { S.lampoQ = S.q; S.lampoL = []; }
  S.lampoL = [{ name, n }, ...S.lampoL.filter(x => x.name !== name)].slice(0, 4); const box = $('opts').querySelector('.yearbox'); if (!box) return n;
  let el = box.querySelector('.lampo'); if (!el) { el = document.createElement('div'); el.className = 'lampo'; box.append(el); }
  el.innerHTML = S.lampoL.map((x, i) => `<span class="${x.n > 1 ? 'kuuma' : ''}${i ? '' : ' uusi'}">${x.n > 1 ? 'Polttaa' : 'Lämpenee'}: <b>${esc(x.name)}</b></span>`).join(''); return n;
}

/* ---------- kartta: lähennys maanosan tarkkuuteen ja paljastuksen kartta, jossa näkyvät kaikki vaihtoehdot ---------- */
const kxy = ll => [ll[1] + 180, 90 - ll[0]];
function rajaus(pisteet, minW) { // viewBox 3:2, johon pisteet mahtuvat reunoineen
  const P = pisteet.map(kxy), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
  const w = Math.min(330, Math.max(minW, (x1 - x0) * 1.35, (y1 - y0) * 1.5 * 1.45)), h = w / 1.5; return [Math.max(-10, Math.min(370 - w, (x0 + x1) / 2 - w / 2)), Math.max(-20, Math.min(200 - h, (y0 + y1) / 2 - h / 2)), w, h].map(n => +n.toFixed(1));
}
const karttaPohja = (vb, liike, sisus) => `<svg class="wmap" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid slice">${liike}<rect x="-60" y="-80" width="480" height="340" class="sea"/><path d="${WORLD}" class="land"/>${sisus}</svg>`;
function mapSvg(ll) { // koko maailma ensin, sitten lähennys pisteen ympärille
  const [x, y] = kxy(ll), vb = rajaus([ll], 78);
  return karttaPohja(vb, matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : `<animate attributeName="viewBox" from="0 -30 360 240" to="${vb.join(' ')}" begin="0s" dur="3s" calcMode="spline" keyTimes="0;1" keySplines=".5 0 .2 1" fill="freeze"/>`, `<circle class="pulse" cx="${x}" cy="${y}" r="1.8"/><circle class="pin" cx="${x}" cy="${y}" r=".8"/>`);
}
function karttaPalj(q) { // kaikki neljä kaupunkia kartalle, oikea vihreänä
  const P = q.opts.map(o => [o, o === q.ans ? q.map : WIKI.kaupungit.find(k => k[0] === o)?.[6]]).filter(p => p[1]?.length), vb = rajaus(P.map(p => p[1]), 40), f = vb[2] / 24, ny = []; P.sort((a, b) => b[1][0] - a[1][0]);
  return karttaPohja(vb, '', P.map(([n, ll]) => { const [x, y] = kxy(ll), oik = x > vb[0] + vb[2] * .62; let ty = y + f * .35; while (ny.some(v => Math.abs(v - ty) < f)) ty += f * .5; ny.push(ty);
    return `<g class="${n === q.ans ? 'oikea' : 'muu'}"><circle cx="${x}" cy="${y}" r="${(f * .32).toFixed(2)}"/><text x="${(x + (oik ? -f * .6 : f * .6)).toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${oik ? 'end' : 'start'}" font-size="${f.toFixed(2)}">${esc(n)}</text></g>`; }).join(''));
}
// hiiri: väitteissä T/V-napit, ja sekaisin olevat kirjaimet pakottavat vastaamaan kirjaimella (muuten hiiri kiertäisi sabotaasin)
$('opts').addEventListener('click', e => {
  if (!['read', 'vote'].includes(S.phase)) return;
  if (S.q?.kind === 'pika') { e.stopPropagation(); const b = e.target.closest('.pk i'), r = b && pikaKlik(JomaHiiri.idx(b.closest('.opt')), b.dataset.v); if (typeof r === 'string') JomaHiiri.send(r); }
  else if (S.avain && S.host === null && !laskuKesken()) { e.stopPropagation(); $('lock').textContent = 'Kirjaimet sekaisin: vastaa kirjaimella, hiiri ei käy'; }
});
