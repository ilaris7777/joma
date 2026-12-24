'use strict';
/* Labyrintti: 1b-kaari.js. Pelin kaari (15 kierroksen suunnitelma), chatin sabotaasit, putket ja Chat vastaan juontaja. */

/* ---------- kaari: kolme osaa juomataukojen välissä ja Suuri finaali ----------
   Osa 1 (1–5): helpot säännöt, yksi uusi tyyppi. Osa 2 (6–10): esteet ja muisti. Osa 3 (11–14): vaikeimmat. Kierros 15: kaikki esteet yhtä aikaa.
   Sama tyyppi ei toistu pelin aikana, eikä kahta samantapaista (RYHMA) tule peräkkäin. */
const RYHMA = { reach: 'umpi', fog: 'umpi', shift: 'umpi', shortest: 'lasku', race: 'lasku', coins: 'lasku', traps: 'este', guard: 'este', oneway: 'este', keys: 'este', final: 'este', wires: 'viiva', laser: 'viiva', portals: 'viiva', mirror: 'mieli', memory: 'mieli', ice: 'mieli' };
const TASO = i => i < 4 ? 0 : i < 10 ? 1 : 2;
function makePlan() {
  const kaytetty = new Set(), ota = (lista, n) => { const v = shuffle(lista.filter(k => !kaytetty.has(k))).slice(0, n); v.forEach(k => kaytetty.add(k)); return v; };
  const [u1, u2] = shuffle(['laser', 'ice']), [m1, m2] = shuffle(['guard', 'memory']); let kinds = null;
  for (let t = 0; t < 2000 && !kinds; t++) {
    kaytetty.clear(); const alku = ota(['reach', 'shortest', 'traps'], 1), viime = ota(['portals', 'shift', 'keys', 'race'], 1);
    const o1 = shuffle([u1, ...ota(['reach', 'shortest', 'traps', 'coins', 'wires'], 3)]), o2 = shuffle([u2, m1, ...ota(['oneway', 'race', 'fog', 'mirror', 'coins', 'keys'], 3)]), o3 = shuffle([m2, ...ota(['portals', 'shift', 'keys', 'race', 'wires', 'oneway', 'mirror', 'fog'], 2)]);
    const k = [...alku, ...o1, ...o2, ...o3, ...viime, 'final'];
    if (k.length === ROUNDS && (t > 1900 || k.every((x, i) => !i || RYHMA[x] !== RYHMA[k[i - 1]]))) kinds = k;
  }
  const order = shuffle(Object.keys(THEMES)); // teema vaihtuu kahden kierroksen välein, kaikki kahdeksan ehtivät mukaan
  return kinds.map((kind, i) => ({ kind, tier: TASO(i), theme: order[(i >> 1) % order.length], final: i === ROUNDS - 1 }));
}

/* ---------- sabotaasit: tarjolla yksi kerrallaan, vaihtuu juomataukojen kohdalla ----------
   Sama kartta näkyy juontajalle ja katsojille, joten sabotaasi on kaikille yhtä vaikea. Jos seuraava kierros ei sovi sabotaasiin, se odottaa sopivaa. */
const SABOT = {
  sumu: { t: 'seuraava kartta peittyy sumuun', nyt: 'kartta on sumussa', ei: ['fog', 'memory', 'ice', 'guard', 'final'] },
  peili: { t: 'seuraava kartta kääntyy kesken kierroksen', nyt: 'kartta kääntyy peilikuvaksi kesken kierroksen', ei: ['fog', 'memory', 'ice', 'mirror', 'shift', 'final'] },
  pimeys: { t: 'seuraavalta kartalta sammuvat valot', nyt: 'valot sammuivat, kaksi valokeilaa kiertää', ei: ['fog', 'memory', 'ice', 'guard', 'final'] }
};
const SAB_RE = /^!(?:sumu|peili|pimeys)\b/i;
const sabNyt = () => S.sabJarj[S.sabOsa % S.sabJarj.length], sabTarve = () => S.players.size < 6 ? 2 : 3;
const sabSopii = (kind, s) => !SABOT[s].ei.includes(kind);
const sabTulossa = s => S.plan.slice(S.round + 1).some(p => sabSopii(p.kind, s)); // onko jäljellä kierrosta, johon sabotaasi sopii
function sabAlku() { S.sabJarj = shuffle(Object.keys(SABOT)); S.sabOsa = 0; S.sab = new Set(); S.sabUsed = false; S.sabNext = ''; }
function sabOsa(osa) { if (osa === S.sabOsa) return; S.sabOsa = osa; S.sab = new Set(); S.sabUsed = false; }
function sabotage(user, name) {
  const s = sabNyt(); if (S.sabUsed || S.sabNext || ['connect', 'lobby', 'end'].includes(S.phase) || !sabTulossa(s)) return JNO('sabotaasi ei ole tarjolla nyt');
  if (S.sab.has(user)) return JNO('on jo mukana sabotaasissa');
  S.sab.add(user); JOK('sabotaasi !' + s); const need = sabTarve();
  if (S.sab.size >= need) { S.sabUsed = true; S.sabNext = s; toast(`<b>Sabotaasi!</b> ${SABOT[s].t.charAt(0).toUpperCase() + SABOT[s].t.slice(1)} (${[...S.sab].map(u => esc(S.seen.get(u) || u)).join(', ')})`, 5000); }
  else toast(`${esc(name)} haluaa sabotoida: <b>!${s}</b> ${S.sab.size}/${need}`);
  drawSabo();
}
function drawSabo() {
  const el = $('sabo'), s = sabNyt(); el.classList.toggle('hidden', !S.sabNext && (S.sabUsed || !sabTulossa(s)));
  el.innerHTML = S.sabNext ? `Sabotaasi onnistui: ${SABOT[S.sabNext].t}` : `Sabotaasi: kirjoita <code>!${s}</code>, niin ${SABOT[s].t} (${S.sab.size}/${sabTarve()})`;
}
function sabKierrokseen(R) { // kutsutaan, kun kierros on luotu
  const s = S.sabNext; if (!s || !sabSopii(R.kind, s)) return; S.sabNext = '';
  R.sab = s; R.sabotaged = true; if (s === 'sumu') R.fog = true;
}

/* ---------- putki: kaksi oikein peräkkäin pyyhkii yhden kerätyn huikan (tasaa ottelun lisähuikan, joten juomia ei tule lisää) ---------- */
function putket(A) {
  const pois = [];
  for (const a of A) { const p = S.players.get(a.user), o = S.owe.get(a.user); if (!p?.streak || p.streak % 2 || !o) continue; if (--o.n <= 0) S.owe.delete(a.user); pois.push(a.name); }
  return pois.length ? `<div class="bonus">Kaksi putkeen, huikka pois: ${esc(pois.slice(0, 3).join(', '))}${pois.length > 3 ? ` +${pois.length - 3}` : ''}</div>` : '';
}

/* ---------- Chat vastaan juontaja: chatin yhteinen vastaus vastaan juontajan vastaus ---------- */
const vsNimi = () => S.seen.get(S.channel) || S.channel || 'Juontaja';
function vsKierros(A, c) { // paljastuksessa; viimeisellä kierroksella häviäjä saa huikan viimeiselle juomatauolle
  const katsojat = A.filter(a => !a.host), h = A.find(a => a.host);
  JomaVastakkain.kierros({ chat: katsojat.length ? JomaVastakkain.enemmisto(katsojat.map(a => a.pick)) === c : null, juontaja: h ? h.pick === c : null });
  if (S.round < ROUNDS - 1) return '';
  const T = JomaVastakkain.tilanne(), kuka = JomaVastakkain.havisi(), lisaa = p => { const o = S.owe.get(p.user) || { user: p.user, n: 0 }; o.n++; o.name = p.name; o.host = p.host; S.owe.set(p.user, o); };
  if (!kuka) return T.chat ? `<div class="bonus">Chat ja ${esc(vsNimi())} tasan ${T.chat}–${T.juontaja}</div>` : '';
  if (kuka === 'juontaja') { lisaa({ user: S.channel, name: vsNimi(), host: true }); return `<div class="bonus">Chat voitti ${T.chat}–${T.juontaja}, juontajalle huikka</div>`; }
  for (const p of S.players.values()) if (!p.host && p.miss < 2) lisaa(p);
  return `<div class="bonus">${esc(vsNimi())} voitti ${T.juontaja}–${T.chat}, chatille huikka</div>`;
}
function vsLoppu() { // yksi rivi loppuruudulle
  JomaVastakkain.piiloon(); const T = JomaVastakkain.tilanne(), el = $('vsEnd'); el.classList.toggle('hidden', !T.chat && !T.juontaja);
  el.innerHTML = `Chat <b>${T.chat}</b> – <b>${T.juontaja}</b> ${esc(T.nimi)}<span>${T.chat === T.juontaja ? 'Tasapeli' : T.chat > T.juontaja ? 'Chat voitti juontajan' : 'Juontaja voitti chatin'}</span>`;
}
