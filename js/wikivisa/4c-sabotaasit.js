/* Wiki-visa: 4c-sabotaasit.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- chatin sabotaasit, jotka osuvat vain juontajaan ----------
   Katsojat näkevät saman ruudun, joten sabotaasi ei piilota mitään: se vaikeuttaa juontajan vastaamista.
   !laske   = juontajan vastaus kelpaa vasta, kun hän on laskenut ruudulla näkyvän laskun (numerot näppäimillä tai chattiin)
   !sekoita = juontajan kirjaimet A–D tarkoittavat eri vaihtoehtoja (avain näkyy ruudulla). Katsojien kirjaimet toimivat kuten aina.
   Perustiedot (SABO, saboCmd, pankki) ovat tiedostossa 4-erikoiskierrokset.js. */
Object.assign(SABO, {
  laske: [4, 'Laskupähkinä: juontajan pitää laskea lasku ennen vastaamista'],
  sekoita: [5, 'Kirjaimet sekaisin: juontajan A, B, C ja D tarkoittavat eri vaihtoehtoja'],
});
// mihin kysymyksiin sabotaasi sopii; sopimaton siirtyy seuraavaan kysymykseen eikä mene hukkaan
const SABO_KAY = { tuplaa: () => S.qi + 1 < S.total, piilota: q => q.kind === 'abc', kiire: q => !['free', 'race'].includes(q.kind), laske: q => ['abc', 'order', 'pika'].includes(q.kind), sekoita: q => q.kind === 'abc' };
function jaaSabotaasit(q) {
  if (!S.sabo || !q) return; const nyt = {}, sitten = {}; for (const k in S.sabo) (SABO_KAY[k](q) ? nyt : sitten)[k] = 1;
  S.sabo = Object.keys(nyt).length ? nyt : null; if (Object.keys(sitten).length) S.saboNext = Object.assign(sitten, S.saboNext); drawBank();
}
const arvo = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function aloitaSabotaasi() { // kysymys tulee näkyviin: lasku ja kirjainten sekoitus arvotaan
  S.lasku = S.avain = null; const el = $('sabobox'); el.className = 'hidden'; el.innerHTML = ''; if (!S.sabo) return;
  if (S.sabo.laske) { const k = arvo(0, 2), a = k ? arvo(17, 68) : arvo(6, 9), b = k ? arvo(14, 29) : arvo(12, 16); S.lasku = { q: k === 2 ? `${a + b} − ${b}` : k ? `${a} + ${b}` : `${a} × ${b}`, v: k === 2 ? a : k ? a + b : a * b, y: '', ok: false }; }
  if (S.sabo.sekoita) { const n = S.q.opts.length; let p; do p = shuffle([...Array(n).keys()]); while (p.some((x, i) => x === i)); S.avain = p; }
  piirraSabotaasi();
}
function piirraSabotaasi() {
  const L = S.lasku, K = S.avain, el = $('sabobox'), nimi = esc(S.channel || 'Juontaja'); el.className = L || K ? '' : 'hidden';
  el.innerHTML = (L ? `<div class="sb${L.ok ? ' ok' : ''}"><small>${nimi} laskee ensin</small><b>${L.q} = ${L.ok ? L.v + ' ✓' : L.y || '?'}</b></div>` : '')
    + (K ? `<div class="sb"><small>Vain juontajan (${nimi}) kirjaimet</small><b class="av">${K.map((x, i) => `<span>${'ABCD'[i]}<i>→</i>${'ABCD'[x]}</span>`).join('')}</b></div>` : '');
}
const laskuKesken = () => !!S.lasku && !S.lasku.ok && ['read', 'vote'].includes(S.phase) && S.host === null;
function laskuVastaus(n) { const L = S.lasku; if (n === L.v) { L.ok = true; $('lock').textContent = 'Lasku oikein, nyt saa vastata'; } else { L.y = ''; $('lock').textContent = `${n} ei ole oikein, laske uudelleen`; } piirraSabotaasi(); }
function laskuChat(t) { // juontajan viesti (tai hiiren klikkaus), kun lasku on kesken: true = käsitelty
  if (!laskuKesken()) return false; const m = t.match(/^!?(\d{1,4})\s*[.!]*$/);
  if (m) { laskuVastaus(+m[1]); JOK('juontajan lasku'); } else { $('lock').textContent = 'Laske ensin: ' + S.lasku.q; JNO('juontaja: laske-sabotaasi, lasku kesken'); } return true;
}
function laskuKey(k) {
  if (!laskuKesken() || !/^([0-9]|Backspace|Enter)$/.test(k)) return false; const L = S.lasku;
  if (k === 'Backspace') L.y = L.y.slice(0, -1); else if (k !== 'Enter') L.y += k;
  if (L.y && (k === 'Enter' || L.y.length >= String(L.v).length)) laskuVastaus(+L.y); else piirraSabotaasi(); return true;
}
const hostKirjain = i => S.avain ? S.avain[i] ?? i : i; // juontajan kirjain → vaihtoehto, jota se nyt tarkoittaa
// pankin siru kertoo vuorotellen, mihin chatin pisteet riittävät
let saboVinkki = 0;
setInterval(() => { saboVinkki++; if (S.total && PREFS.sabo !== false && !$('game').classList.contains('hidden')) drawBank(); }, 5000);
function saboTarjous() { if (S.saboNext || !(S.qi + 1 < S.total)) return ''; const a = Object.keys(SABO).filter(k => (S.bank || 0) >= SABO[k][0]); return a.length ? '!' + a[saboVinkki % a.length] : ''; }
