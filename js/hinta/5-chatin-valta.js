'use strict';
/* Hinta oikein: 5-chatin-valta.js — chatin yhteinen kassa ja sabotaasit juontajaa vastaan, kierroksen lopetus kun kaikki ovat vastanneet,
   chat vastaan juontaja (js/yhteiset/vastakkain.js) ja illan yllättävin hinta. */

/* ---------- kassa ja sabotaasit ----------
   Jokainen katsojan oikea vastaus tuo chatin kassaan euron. Kun rahaa on tarpeeksi ja 1–3 katsojaa pyytää samaa komentoa,
   sabotaasi osuu juontajaan seuraavassa tuotteessa. Katsojien aikaan, tuotteisiin ja pisteisiin se ei vaikuta. */
const SABOT = {
  kiire: { n: 'Kiire', k: 1.2, min: 3, t: () => `juontajalla vain ${kiireAika()} s` },
  lasku: { n: 'Lasku', k: 1.7, min: 4, t: () => 'juontaja juo, jos ei osu' }
};
const kiireAika = () => Math.min(TIME, Math.max(10, Math.round(TIME / 2))); // hinnat ovat näkyvissä 8 s:n kohdalla, joten juontaja ehtii juuri vastata
const juontajanNimi = () => S.seen.get(S.channel) || S.channel || 'Juontaja';
const katsojat = () => [...S.players.values()].filter(p => !p.host && (p.miss || 0) < 2);
function nollaaValta() {
  S.kassa = 0; S.pyynto = { kiire: new Set(), lasku: new Set() }; S.sabo = ''; S.saboEns = ''; S.hinnasto = null; S.kaikkiT = 0; S.yll = null;
  window.JomaVastakkain?.alku(juontajanNimi());
}
const tarvitaan = () => { const n = katsojat().length; return n < 2 ? 1 : n < 6 ? 2 : 3; };
const saboHinta = k => S.hinnasto?.[k] ?? SABOT[k].min;
const kauppaAuki = () => S.round >= 0 && S.round < ROUNDS - 1 && !S.saboEns && !S.sabo; // ei kahta sabotaasia peräkkäin eikä viimeisen tuotteen jälkeen
function pyydaSabo(user, name, k) {
  if (!S.pyynto || ['connect', 'lobby', 'end', 'catvote', 'catgrace'].includes(S.phase) || S.round >= ROUNDS - 1) return JNO('sabotaasi ei käy nyt');
  if (isHost(user)) return JNO('juontaja ei voi sabotoida itseään');
  S.pyynto[k].add(user); JOK('!' + k); ostaSabo(); drawKassa();
}
function ostaSabo() {
  if (!kauppaAuki()) return;
  const k = Object.keys(SABOT).filter(x => S.kassa >= saboHinta(x) && S.pyynto[x].size >= tarvitaan()).sort((a, b) => S.pyynto[b].size - S.pyynto[a].size)[0]; if (!k) return;
  S.kassa -= saboHinta(k); S.saboEns = k; S.saboKet = [...S.pyynto[k]].slice(0, 3).map(u => esc(S.seen.get(u) || u)).join(', '); S.pyynto[k].clear();
}
function uusiSabo() { S.sabo = S.round < ROUNDS ? S.saboEns : ''; S.saboEns = ''; S.kaikkiT = 0; S.kiireS = -1; drawKassa(); } // nextRound
const juontajaMyohassa = t => S.sabo === 'kiire' && t > kiireAika();
function drawKassa() {
  const el = $('kassa'), nimi = esc(juontajanNimi()); if (!S.pyynto || S.phase === 'catvote') return el.classList.add('hidden');
  let h = '', c = '';
  if (S.sabo && ['loading', 'play', 'grace', 'tally', 'reveal'].includes(S.phase)) {
    c = 'sabo'; const jalj = Math.max(0, S.kiireS);
    h = S.sabo === 'kiire' ? `<span><b>Kiire!</b> ${nimi}: <u>${S.phase === 'play' && jalj ? jalj + ' s' : S.phase === 'loading' ? kiireAika() + ' s' : 'aika loppui'}</u></span>` : `<span><b>Lasku!</b> ${nimi} juo, jos ei osu</span>`;
  } else if (S.saboEns) { c = 'sabo'; h = `<span><b>${SABOT[S.saboEns].n}</b> seuraavassa: ${SABOT[S.saboEns].t()}</span><span class="vih">${S.saboKet}</span>`; }
  else if (S.round < ROUNDS - 1) {
    const auki = Object.keys(SABOT).filter(k => S.kassa >= saboHinta(k)), n = tarvitaan(), seur = Math.min(...Object.keys(SABOT).map(saboHinta));
    h = `<span>Chatin kassa <b>${S.kassa} €</b></span>` + (auki.length && kauppaAuki() ? auki.map(k => `<span class="os"><code>!${k}</code> ${SABOT[k].t()} <i>${Math.min(S.pyynto[k].size, n)}/${n}</i></span>`).join('') : `<span class="vih">Oikea vastaus = 1 €${S.hinnasto ? `, sabotaasi ${seur} €` : ''}</span>`);
  }
  el.className = c + (h ? '' : ' hidden'); if (el.innerHTML !== h) el.innerHTML = h;
}
function kiireKello(el) { // tick: juontajan oma aika näkyviin
  if (S.sabo !== 'kiire') return; const s = Math.max(0, Math.ceil(kiireAika() - el)); if (s !== S.kiireS) { S.kiireS = s; drawKassa(); }
}

/* ---------- kaikki vastanneet: aikaa ei istuta loppuun ----------
   Mukana = viimeisillä kahdella tuotteella vastanneet, myös juontaja. Ensimmäisellä tuotteella ei vielä tiedetä, ketkä pelaavat. Vastausta ehtii vaihtaa 3 s. */
const KAIKKI_MIN = 8, KAIKKI_S = 3;
function kaikkiVastanneet(el, min = KAIKKI_MIN + streamDelay()) {
  if (S.round < 1 || el < min) return false;
  const m = [...S.players.values()].filter(p => (p.miss || 0) < 2 && !(p.host && juontajaMyohassa(el)));
  return m.some(p => !p.host) && m.every(p => S.ans.has(p.user));
}
function kaikkiValmiina(el, left) { // true = kierros suljetaan nyt
  if (!S.kaikkiT && left > KAIKKI_S && kaikkiVastanneet(el)) { S.kaikkiT = el; flash('Kaikki ovat vastanneet!', 'cy', KAIKKI_S * 1000 / SP); }
  return S.kaikkiT > 0 && el >= S.kaikkiT + KAIKKI_S;
}
function graceValmis() { // viivevaran aikana viimeinenkin vastasi (juontajan aika on jo ohi)
  const m = [...S.players.values()].filter(p => !p.host && (p.miss || 0) < 2);
  if (S.phase !== 'grace' || S.kaikkiT || S.round < 1 || !m.length || !m.every(p => S.ans.has(p.user))) return;
  S.kaikkiT = 1; clearTimers(); later(closeVotes, 1500);
}
const merkitseVali = () => { for (const p of S.players.values()) p.miss = S.ans.has(p.user) ? 0 : (p.miss || 0) + 1; }; // closeVotes

/* ---------- tulos: kassa, lasku, ottelu ja yllättävin hinta (verdict kutsuu, kun pisteet ja huikat on jaettu) ---------- */
function lisaaHuikka(user, name, host) { const o = S.owe.get(user) || { user, name, host, n: 0, pick: -1 }; o.n++; S.owe.set(user, o); }
function valtaTulos(A, right) {
  const I = S.item, c = I.correct, V = A.filter(a => !a.host), H = A.find(a => a.host), oik = V.filter(a => a.pick === c).length, rivit = [];
  S.kassa += oik; const n = katsojat().length; S.hinnasto = Object.fromEntries(Object.entries(SABOT).map(([k, x]) => [k, Math.max(x.min, Math.ceil(n * x.k))]));
  if (S.sabo === 'lasku' && H?.pick !== c) { if (!(H && S.kauimpana?.has(S.channel))) lisaaHuikka(S.channel, juontajanNimi(), true); rivit.push(`Lasku meni perille: <b>${esc(juontajanNimi())}</b> juo huikan`); }
  const e = V.length ? JomaVastakkain.enemmisto(V.map(a => a.pick)) : null;
  JomaVastakkain.kierros({ chat: e == null ? null : e === c, juontaja: H ? H.pick === c : null });
  // yllättävin = harvin osui, tasatilanteessa kauemmas arvattu; vain kierrokset, joissa arvattiin hintaa
  if (A.length && I.opts.length) {
    const os = right.length / A.length, ero = A.reduce((s, a) => s + Math.abs(Math.log(I.opts[a.pick] / I.price)), 0) / A.length;
    if (!S.yll || os < S.yll.os || os === S.yll.os && ero > S.yll.ero) S.yll = { os, ero, name: I.name, price: I.price, int: I.int, ok: right.length, n: A.length, cat: I.cat, img: I.img };
  }
  if (S.round === ROUNDS - 1) { // viimeinen tauko: ottelun hävinnyt puoli juo
    S.havisi = JomaVastakkain.havisi();
    if (S.havisi === 'juontaja') lisaaHuikka(S.channel, juontajanNimi(), true);
    if (S.havisi === 'chat') for (const p of katsojat()) if (!S.owe.has(p.user)) lisaaHuikka(p.user, p.name, false); // jo huikan kerännyt ei saa toista, joten pelin juomat eivät kasva
  }
  ostaSabo(); drawKassa(); return rivit.map(r => `<div>${r}</div>`).join('');
}
function otteluTeksti() {
  const T = JomaVastakkain.tilanne(), n = juontajanNimi(); if (!T.chat && !T.juontaja) return '';
  return T.chat === T.juontaja ? `Chat ja ${n} tasan ${T.chat}–${T.juontaja}` : T.chat > T.juontaja ? `Chat voitti: ${n} hävisi ${T.juontaja}–${T.chat}` : `${n} voitti chatin ${T.juontaja}–${T.chat}`;
}
function otteluTulos() { // viimeinen tuote: ottelun tulos ja kuka siitä juo
  const t = otteluTeksti(); if (!t) return 'Kukaan ei kerää huikkaa.';
  return t + (S.havisi === 'juontaja' ? ' ja juo huikan' : S.havisi === 'chat' ? '. Katsojat, joilla ei vielä ole huikkaa, juovat yhden' : ', kukaan ei juo tästä') + '.';
}
function yllatysKortti() {
  const y = S.yll; if (!y) return '';
  return `<div id="yllatys">${y.img ? `<img src="${esc(y.img)}" alt="" referrerpolicy="no-referrer">` : ico(y.cat)}<div><small>Illan yllättävin hinta</small><b>${fmtP(y.price, y.int)}</b><em>${esc(y.name)}</em><span>${y.ok ? `${y.os < .5 ? 'Vain ' : ''}${y.ok}/${y.n} osui` : 'Kukaan ei osunut'}</span></div></div>`;
}
if (TEST) Object.assign(window.HV, { koriHinnat, erRyhma, arvoErikoiset, erLista, kiireAika, saboHinta, katsojat });
