/* Biisivisa: 10-huikat.js – kerätyt huikat, yhteiset juomatauot, vastausputket ja Chat vastaan juontaja (Ilari 2026-12-24).
   Väärästä vastauksesta kertyy huikka (finaalissa kaksi), ja ne juodaan yhdessä puolivälissä ja lopussa.
   Yhden kerätyn huikan saa pois kahdella tavalla: kolme oikein putkeen tai oikea vastaus erikoiskierroksella.
   Pois saadut kattavat ottelun lisähuikan, joten juomia ei tule katsojaa kohti enempää kuin ennen taukoja (simuloitu 10 biisin pelille, kun chat vastaa oikein 30–60 %).
   S.owe: tunnus → { u, id, name, n, host }   S.putki: tunnus → { name, n, best, id, host } (kaikki pelissä vastanneet) */
const PUTKI = 3;
const puolivali = () => S.total > 3 ? Math.ceil(S.total / 2) : 0;
const otteluJuo = () => { const h = JomaVastakkain.havisi(); return h === 'juontaja' || h === 'chat' && [...S.putki.values()].some(p => !p.host && p.n > 0); }; // onko ottelun häviäjässä juojia, vaikka muita huikkoja ei olisi
const onTauko = () => S.qi + 1 >= S.total ? S.owe.size > 0 || otteluJuo() : S.qi + 1 === puolivali() && S.owe.size > 0;
function huikatTyhjaksi() { S.owe = new Map(); S.putki = new Map(); S.edell = new Set(); S.bonusArpa = null; S.ottelu = ''; }
huikatTyhjaksi();
function huikatAlku() {
  huikatTyhjaksi();
  JomaVastakkain.alku(S.channel || 'Juontaja');
}
function keraa(u, name, n, o = {}) { const x = S.owe.get(u) || { u, id: o.id || u, n: 0, host: !!o.host }; x.n += n; x.name = name; S.owe.set(u, x); }

/* kierroksen tulos: vastaajat = [{ u, id, name, ok, host }], poissa = tässä pelissä aiemmin vastanneet, jotka eivät nyt vastanneet */
function kirjaaHuikat(vastaajat, mult) {
  const mukana = new Set(vastaajat.map(v => v.u)), pois = [], eri = [], vahenna = u => { const o = S.owe.get(u); if (!o) return false; if (--o.n < 1) S.owe.delete(u); return true; };
  S.putki.forEach((p, u) => { if (!mukana.has(u)) p.n = 0; });
  for (const v of vastaajat) {
    const p = S.putki.get(v.u) || { n: 0, best: 0, id: v.id, host: !!v.host }; p.name = v.name; S.putki.set(v.u, p);
    if (!v.ok) { p.n = 0; keraa(v.u, v.name, mult, v); continue; }
    p.n++; p.best = Math.max(p.best, p.n);
    if (p.n % PUTKI === 0 && vahenna(v.u)) pois.push(v.u);
    if (S.eri && vahenna(v.u)) eri.push(v.name);
  }
  S.edell = new Set(vastaajat.filter(v => !v.host).map(v => v.u));
  return { putki: pois, eri };
}
function nimilista(l, tila = 58) { // yhdelle riville mahtuvat nimet, loput lukuna
  let k = 0, m = 0; while (k < Math.min(l.length, 5) && (m += l[k].length + 2) <= tila) k++;
  k = Math.max(1, k); return l.slice(0, k).map(esc).join(', ') + (l.length > k ? ` ja ${l.length - k} muuta` : '');
}
/* paljastuksen lyhyet rivit: putket ja kuka keräsi huikan */
function putkiRivi({ putki: pois, eri }) {
  const l = [...S.putki.entries()].filter(([, p]) => p.n >= PUTKI).sort((a, b) => b[1].n - a[1].n || pois.includes(b[0]) - pois.includes(a[0]));
  if (!l.length && !eri.length) return '';
  let nayta = 0, m = eri.length ? nimilista(eri, 30).length + 14 : 0; // yhdelle riville mahtuvat
  while (nayta < Math.min(l.length, 3) && (m += l[nayta][1].name.length + 24) <= 88) nayta++;
  return `<div class="putket">${eri.length ? `<span class="eripois">Huikka pois: <b>${nimilista(eri, 30)}</b></span>` : ''}${l.slice(0, nayta).map(([u, p]) => `<span><b>${esc(p.name)}</b> ${p.n} oikein putkeen${pois.includes(u) ? ', huikka pois' : ''}</span>`).join('')}${nayta && l.length > nayta ? `<span>+${l.length - nayta} muuta</span>` : ''}</div>`;
}
function huikkaRivi(D, mult) {
  const l = [...(D.host ? [hostName()] : []), ...D.wrong.map(w => w.name)];
  if (!l.length) return `<div class="huikat hyva">${S.votes.size ? 'Kaikki osasivat, kukaan' : 'Kukaan'} ei kerää huikkaa!</div>`;
  return `<div class="huikat">${mult > 1 ? 'Kaksi huikkaa' : 'Huikan'} ${l.length > 1 ? 'keräävät' : 'kerää'} <b>${nimilista(l)}</b></div>`;
}
function otteluKierros(hostOk) {
  if (![...S.putki.values()].some(p => !p.host)) return; // kukaan chatista ei ole vielä vastannut: ei ottelua
  const v = [...S.votes.values()].map(x => x.i);
  JomaVastakkain.kierros({ chat: v.length ? JomaVastakkain.enemmisto(v) === S.correct : null, juontaja: S.host === null ? null : hostOk });
}
function otteluTeksti() {
  const t = JomaVastakkain.tilanne(); if (!t.chat && !t.juontaja) return '';
  return t.chat === t.juontaja ? `Chat ja juontaja tasan ${t.chat}–${t.juontaja}` : t.chat > t.juontaja ? `Chat voitti juontajan ${t.chat}–${t.juontaja}` : `Juontaja voitti chatin ${t.juontaja}–${t.chat}`;
}
function otteluHuikat() { // ennen viimeistä juomataukoa. Finaalissa väärin vastanneet juovat jo kaksi, joten chatin tappio lisää huikan vain finaalin osanneille
  S.ottelu = ''; if (S.qi + 1 < S.total) return;
  const h = JomaVastakkain.havisi(); if (!h) return;
  if (h === 'juontaja') keraa('__host', hostName(), 1, { host: true });
  let osasi = 0; if (h !== 'juontaja') S.putki.forEach((p, u) => { if (!p.host && p.n > 0) { osasi++; keraa(u, p.name, 1, p); } });
  S.ottelu = otteluTeksti() + (h === 'juontaja' ? ': juontajalle yksi lisää' : osasi ? ': finaalin osanneetkin juovat yhden' : '');
}
/* tauon juojat pöytään: eniten keränneet ensin, juontaja omalla paikallaan. Juomat kirjataan tilastoihin vasta tässä. */
function taukoVaki() {
  otteluHuikat();
  const vaki = [...S.owe.values()].sort((a, b) => b.host - a.host || b.n - a.n), host = vaki.find(o => o.host); S.owe = new Map();
  const arpa = (S.bonusArpa || []).filter(u => vaki.some(o => o.u === u)); S.bonusArpa = null;
  const bonus = arpa.length ? vaki.find(o => o.u === rnd(arpa)) : null;
  record(vaki.map(o => ({ name: o.name, p: 0, d: o.n + (o === bonus ? 1 : 0), a: 0 })));
  S.drinkers = { wrong: vaki.filter(o => !o.host).map(o => ({ u: o.u, name: o.name })), host: !!host, hostNone: false, bonus: bonus?.name || null, bonusU: bonus?.u, final: (host?.n || 0) > 1 };
  return vaki;
}

/* Kun kaikki viime kierroksella vastanneet ja juontaja ovat vastanneet, loppuaikaa ja viivettä ei odoteta (malli: Labyrintti).
   Vaihtoehdot ovat silloin olleet katsojien ruudulla vähintään 7 s. Viivevaiheessa juontaja ei enää voi vastata, joten häntä ei odoteta. */
function kaikkiVastanneet() {
  if (S.voteStart == null || !S.edell?.size || (performance.now() - S.voteStart) / 1000 < streamDelay() + 7) return false;
  return (S.host !== null || S.phase === 'grace') && [...S.edell].every(u => S.votes.has(u));
}
function kaikkiValmiit() {
  S.phase = 'grace'; S.valmiit = true; $('vtimer').className = 'hidden'; setP('Laskenta', 'Kaikki ovat vastanneet!', '');
  later(() => { if (S.phase === 'grace') showTally(); }, 1800);
}
function pisinPutki(ment) { // erityismaininta: pelin pisin oikeiden vastausten putki
  const p = [...S.putki.values()].sort((a, b) => b.best - a.best)[0];
  if (p?.best >= PUTKI) ment.list.splice(1, 0, { n: p.name, ic: '🔥', t: 'Pisin putki', s: `${p.best} oikein putkeen` });
}
