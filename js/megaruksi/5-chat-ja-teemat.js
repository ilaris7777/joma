'use strict';
/* Megaruksi: 5-chat-ja-teemat.js (ladataan viimeisenä). Matsin teema (karttatyyppi), chatin äänestämät tapahtumat ja !tsemppaa-mittari.
   Tapahtumaäänestys on laudan alla pelin käydessä: se ei pysäytä peliä. */

/* ---------- matsin teema ---------- */
const PERUS = { Is: 7, Ha: 6, Ar: 5, Po: 3, Ba: 3, Ku: 3, Mg: 5, Py: 3, Si: 4, Ap: 3 }; // keskikokoiset ruudut, paria
const TEEMAT = [
  { k: 'klassikko', n: 'Klassikko', d: 'Kaikkia ruutuja sopivasti.' },
  { k: 'kivikko', n: 'Kivikko', d: 'Kiviä on yli tuplasti.', kivet: 14 },
  { k: 'aarresaari', n: 'Aarresaari', d: 'Arkkuja on tuplasti.', med: { Ar: 10 } },
  { k: 'ruuti', n: 'Ruutitehdas', d: 'Pommeja ja räjähdyksiä on tavallista enemmän.', med: { Ap: 6, Is: 8 }, big: ['Rä', 'Rä', 'Rä', 'Rä', 'Rä', 'Rä', 'Kä', 'Li', 'Ja'] },
  { k: 'portaalit', n: 'Portaalien yö', d: 'Portaaleja on yli tuplasti.', med: { Po: 7 } },
  { k: 'kasvihuone', n: 'Kasvihuone', d: 'Siemeniä on yli tuplasti.', med: { Si: 11 } },
  { k: 'myrsky', n: 'Myrsky', d: 'Pyörteitä ja magneetteja on tuplasti.', med: { Py: 6, Mg: 10 } },
  { k: 'pikkulauta', n: 'Pikkulauta', d: 'Reunat ovat kiveä: pelialue on 16×16.', reuna: 2 },
  { k: 'kultamatsi', n: 'Kultamatsi', d: 'Pienistä ruuduista saa yhden XP:n enemmän.', kulta: 1 }
];
function arvoTeema() { // ensimmäinen matsi on perusmuoto, sen jälkeen kaikki teemat käydään läpi ennen toistoa
  if (S.matchNo === 1) S.teemat = [];
  if (S.matchNo > 1 && !S.teemat?.length) S.teemat = shuffle(TEEMAT.slice(1).filter(t => t !== S.teema));
  S.teema = S.matchNo > 1 ? S.teemat.pop() : TEEMAT[0];
  $('betRound').innerHTML = `Matsi ${S.matchNo} · ${S.teema.n}`; $('betTeema').textContent = S.matchNo > 1 ? S.teema.d : '';
}
function ruutujako() {
  const m = { ...PERUS, ...S.teema?.med };
  return { med: Object.entries(m).flatMap(([k, n]) => Array(n).fill(k)), big: [...(S.teema?.big || ['Rä', 'Rä', 'Rä', 'Kä', 'Kä', 'Li', 'Li', 'Ja'])] };
}
function teemaReunat() { const r = S.teema?.reuna; if (r) for (const p of S.pieces) if (p.kind === 'one' && Math.min(p.cells[0] % N, Math.floor(p.cells[0] / N), N - 1 - p.cells[0] % N, N - 1 - Math.floor(p.cells[0] / N)) < r) { p.kind = 'rock'; p.e = null; p.portal = null; } }

/* ---------- chatin tapahtumat: katsojat äänestävät laudan alla, peli jatkuu koko ajan ---------- */
const TAP_EKA = 3, TAP_VALI = 8, TAP_S = 22; // ensimmäinen äänestys 3. vuoron jälkeen, sitten joka 8. vuoro
const NUOLI = ['oikealle', 'alas', 'vasemmalle', 'ylös'];
const yksiVapaa = () => S.pieces.filter(vapaa1);
const merkillaP = () => S.pieces.filter(p => p.kind === 'one' && p.owner);
const TAPAHTUMAT = [
  { l: 'Meteori', d: 'räjähtää merkkien päällä', f: () => {
    const m = S.pieces.filter(p => p.owner), k = m.length ? m[rnd(m.length)].cells[0] : rnd(N * N), pois = [];
    for (const q of area3(k)) if (!isEmpty(q) && q.kind !== 'rock' && !protectedP(q, 'event', q.kind === 'split' ? q.q.find(o => o) : 0)) { if (q.kind === 'split') q.q = [0, 0, 0, 0]; else q.owner = 0; flash(q, 'boom'); pois.push(q); }
    return ['meteori iski kohtaan ' + cname(k), pois]; } },
  { l: 'Arkkusade', d: '4 uutta arkkua', f: () => { const e = lahella(4, p => p.e !== 'Ar' && !p.uport && p.portal == null); e.forEach(p => { p.e = 'Ar'; flash(p, 'fx'); }); return ['arkkusade merkkien ympärille', e]; } },
  { l: 'Sumu', d: 'lauta pimenee hetkeksi', f: () => { S.fog = S.turnNo + 2; return ['sumu laskeutuu 2 vuoroksi', []]; } },
  { l: 'Kultakuume', d: '+1 XP pikkuruuduista', f: () => { S.effects.gold = S.turnNo + 4; return ['kultakuume, pienistä ruuduista +1 XP', []]; } },
  { l: 'Maanjäristys', d: s => 'merkit liukuvat ' + NUOLI[s], f: s => {
    const [dx, dy] = DIRS[s], pr = p => (p.cells[0] % N) * dx + Math.floor(p.cells[0] / N) * dy, uudet = [];
    for (const p of merkillaP().filter(p => !protectedP(p, 'event')).sort((a, b) => pr(b) - pr(a))) { const t = pieceAt(p.cells[0] % N + dx, Math.floor(p.cells[0] / N) + dy); if (t && vapaa1(t)) { siirraMerkki(p, t); uudet.push(t); } }
    return ['maanjäristys siirsi merkit ' + NUOLI[s], uudet]; } },
  { l: 'Kivivyöry', d: '5 uutta kiveä', f: () => { const e = lahella(5, () => true); e.forEach(p => { p.portal = null; makeRock(p); }); return ['kivivyöry, 5 uutta kiveä', e]; } },
  { l: 'Aarre', d: 'vallaaja nousee tason', f: () => { const p = lahella(1, q => !varattu(q, 0) && !varattu(q, 1))[0]; if (p) { p.aarre = 1; flash(p, 'fx'); } return [p ? 'aarre ilmestyi ruutuun ' + cname(p.cells[0]) : 'aarre jäi löytymättä', p ? [p] : []]; } },
  { l: 'Kelaus', d: 'viime merkit katoavat', f: () => {
    const pois = []; for (const t of [0, 1]) for (const { id, q } of [...S.siirrot[t]].reverse()) { const p = S.pieces[id]; if (p.kind === 'split' ? p.q[q] !== t + 1 : p.owner !== t + 1) continue; if (protectedP(p, 'event', t + 1)) continue; if (p.kind === 'split') p.q[q] = 0; else p.owner = 0; flash(p, 'boom'); pois.push(p); break; }
    return ['kelaus' + (pois.length ? ' vei merkit ' + pois.map(p => cname(p.cells[0])).join(' ja ') : ', mitään ei kadonnut'), pois]; } }
];
function lahella(n, ok) { // tyhjiä ruutuja merkkien lähellä (enintään 2 päässä), muuten mistä vain
  const l = merkillaP(), v = shuffle(yksiVapaa().filter(ok)), on = v.filter(p => l.some(m => matka(p, m) < 2.9));
  return on.concat(v.filter(p => !on.includes(p))).slice(0, n);
}
function tapahtumaAuki() { // vuoron alussa
  if (S.tap || S.turnNo < S.tapSeur) return;
  S.tapSeur = S.turnNo + TAP_VALI; S.tapFlip ^= 1; const base = S.tapFlip ? 5 : 1; // veikkaus on 1/2 tai 3/4, joten matsin ensimmäinen äänestys on 5–7
  const opts = shuffle([...TAPAHTUMAT]).filter(t => t !== S.tapEd).slice(0, 3).map((t, i) => { const s = rnd(4); return { t, s, n: base + i, d: typeof t.d === 'function' ? t.d(s) : t.d }; });
  S.tap = { opts, votes: new Map(), end: performance.now() + TAP_S * 1000 }; piirraChatti();
}
function tapahtumaAani(user, n) {
  const c = S.tap; if (!c || inMatch(user) || S.phase !== 'play' || S.ended) return false;
  const i = c.opts.findIndex(o => o.n === n), t = performance.now(); if (i < 0 || t > c.end + (onJuontaja(user) ? 0 : viiveVara() * 1000)) return false;
  c.votes.set(user, i); piirraChatti(); return true;
}
function tapahtumaRatkeaa() {
  const c = S.tap; if (!c || performance.now() < c.end + viiveVara() * 1000) return null;
  return () => {
    const n = c.opts.map((_, i) => [...c.votes.values()].filter(v => v === i).length), max = Math.max(...n), voitti = shuffle(c.opts.filter((_, i) => n[i] === max))[0];
    S.tap = null; S.tapEd = voitti.t; const [txt, cells] = voitti.t.f(voitti.s); vaikutus('chat', null, (max ? 'päätti: ' : 'ei äänestänyt: ') + txt, cells);
  };
}

/* ---------- !tsemppaa: täysi mittari = chatin merkki, joka jatkaa oman tiimin kahden suoran kolmeksi ---------- */
const TSEMPPI_VALI = 4, chatMax = () => 2 + Math.floor(S.turnNo / 14); // pitkässä matsissa chat saa lisää merkkejä, jotta se ratkeaa
const tsemppiRaja = () => S.tsemppiRaja || 4;
function cheer(user, t) {
  if (S.phase !== 'play' || S.ended) return JNO('tsemppi toimii matsin aikana');
  if (inMatch(user)) return JNO('pelaaja ei tsemppaa');
  const ed = S.cheers.get(user); if (ed != null && S.turnNo - ed < TSEMPPI_VALI) return JNO('tsemppi lasketaan joka ' + TSEMPPI_VALI + '. vuoro');
  const T = S.T[t]; if (T.chatValmis || T.chatMerkit >= chatMax()) return JNO('mittari on jo täynnä');
  S.cheers.set(user, S.turnNo); T.cheer += T.xp < S.T[t ^ 1].xp ? 2 : 1; // altavastaajan tsemppi on tuplana
  if (T.cheer >= tsemppiRaja()) { T.cheer = 0; T.chatValmis = 1; }
  piirraChatti();
}
function jatkopaikat(o) { // tyhjät ruudut, joista tulee kolmen suora ja viidelle on vielä tilaa; valmista neljää tai viittä chat ei tee
  const l = [];
  for (const p of yksiVapaa()) {
    const k = p.cells[0], x = k % N, y = Math.floor(k / N); if (varattu(p, o - 1) || lineLenAt(k, o) !== 3) continue;
    const vapaa = (X, Y) => { if (X < 0 || Y < 0 || X >= N || Y >= N) return false; const q = P(Y * N + X), w = ownerCell(Y * N + X); return q.kind !== 'rock' && (w === 0 || w === o); };
    let paras = 0;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 1, tila = 1; for (const s of [1, -1]) { let oma = true; for (let i = 1; i < 5; i++) { const X = x + dx * s * i, Y = y + dy * s * i; if (!vapaa(X, Y)) break; tila++; if (oma && ownerCell(Y * N + X) === o) n++; else oma = false; } } if (n === 3 && tila >= 5) paras = Math.max(paras, tila); }
    if (paras) l.push([p, paras]);
  }
  return l.sort((a, b) => b[1] - a[1]);
}
function chatinMerkki() { // odottaa, kunnes tiimillä on kaksi vierekkäin: silloin merkistä on aina hyötyä
  for (const T of S.T) {
    if (!T.chatValmis) continue; const l = jatkopaikat(T.t + 1); if (!l.length) continue;
    const p = l[rnd(l.filter(x => x[1] === l[0][1]).length)][0];
    return () => { T.chatValmis = 0; T.chatMerkit++; p.owner = T.t + 1; flash(p, 'fx'); vaikutus('chat', null, `lisäsi ${T.t ? 'Nollille' : 'Risteille'} merkin ruutuun ${cname(p.cells[0])}`, [p]); };
  }
  return null;
}

/* ---------- chatin rivi laudan alla: äänestys tai tsemppimittarit ---------- */
function piirraChatti() {
  const el = $('chatti'); if (!el || !S.T) return;
  if (S.ended || S.phase !== 'play') return void (el.innerHTML = '');
  const c = S.tap;
  if (c) {
    const n = c.opts.map((_, i) => [...c.votes.values()].filter(v => v === i).length), yht = Math.max(1, c.votes.size);
    el.innerHTML = `<div class="kysy">Chat<br>äänestää<br><b id="tapAika"></b></div>` + c.opts.map((o, i) => `<div class="tap" data-n="${o.n}"><i style="width:${n[i] / yht * 100}%"></i><b>${o.n}</b><span><em>${o.t.l}</em>${esc(o.d)}</span><u>${n[i] || ''}</u></div>`).join('');
    tapAika();
  } else el.innerHTML = [0, 1].map(t => { const T = S.T[t], ok = T.chatValmis, loppu = !ok && T.chatMerkit >= chatMax();
    return `<div class="tse t${t}${ok ? ' ok' : ''}"><code>!tsemppaa ${t + 1}</code><div class="mit"><i style="width:${ok || loppu ? 100 : T.cheer / tsemppiRaja() * 100}%"></i><span>${ok ? 'Chatin merkki tulossa' : loppu ? 'Merkit käytetty' : `${T.cheer}/${tsemppiRaja()} chatin merkkiin`}</span></div></div>`; }).join('');
}
function tapAika() { const el = $('tapAika'); if (el && S.tap) { const s = Math.ceil((S.tap.end - performance.now()) / 1000); el.textContent = s > 0 ? s + ' s' : 'Pian!'; } }
setInterval(tapAika, 300);
window.JomaHiiri?.on('#chatti .tap', el => el.dataset.n);

/* ---------- matsin alku ---------- */
function matsinAlku() {
  S.vaik = null; S.tap = null; S.tapSeur = TAP_EKA; S.tapFlip = 0; S.tapEd = null; S.odottaa = null; S.valissa = 0; S.siirrot = [[], []];
  S.tsemppiRaja = Math.max(3, Math.min(12, Math.round(S.bets.size * .6))); // 20 veikkaajaa → 12 tsemppiä
  S.T.forEach(T => { T.chatValmis = 0; T.chatMerkit = 0; });
  const toinen = S.T[curTeam() ^ 1]; toinen.chatValmis = 1; toinen.chatMerkit = -1; toinen.xp = 2; // toisena aloittava saa chatin merkin valmiiksi ja 2 XP: aloittaja voitti muuten 57 % simuloiduista matseista
}
