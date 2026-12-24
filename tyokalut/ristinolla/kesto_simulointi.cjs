/* Ottelun ja turnauksen keston simulointi ilman selainta: node tyokalut/ristinolla/kesto_simulointi.cjs [otteluita]
   Pelaajat ovat eritasoisia botteja, ja siirtoon kuluu striimin viive + miettiminen. Tällä valittiin 1-saannot.js:n RAJAT. */
const R = require('../../js/ristinolla/1-saannot.js'), { N } = R, VIIVE = 8, VARA = 2, SIIRTO = 25, KPL = +process.argv[2] || 400;
const norm = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const PISTE = [0, 1, 8, 60, 600, 1e5];
function siirto(b, v, taito) { // taito 0–1: osuus uhkista, jotka botti huomaa
  let best = -1, bs = -1;
  for (let k = 0; k < N * N; k++) { if (b[k]) continue; const x = k % N, y = Math.floor(k / N); let lahi = false;
    for (let dy = -2; dy <= 2 && !lahi; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && b[Y * N + X]) { lahi = true; break; } }
    if (!lahi) continue; let p = Math.random() * 6;
    for (const [w, c] of [[v, 1.1], [3 - v, .9]]) { b[k] = w; if (w === v || Math.random() < taito) for (let d = 0; d < 4; d++) { const s = R.suora(b, k, d); if (s.cells.length >= 5) p += 1e5 * c; else if (s.auki) p += PISTE[s.cells.length] * (s.auki === 2 ? 2.5 : 1) * c; } b[k] = 0; }
    if (p > bs) { bs = p; best = k; } }
  return best < 0 ? 190 + Math.floor(Math.random() * 20) : best;
}
function ottelu(laji, taidot = [0, 1].map(() => .55 + .43 * Math.random()), rajat = R.RAJAT[laji]) {
  let b = new Int8Array(N * N), t = 0, vuoro = 0, n = 0, kiri = false, viime = -1; const juontaja = Math.random() < .08 ? Math.floor(Math.random() * 2) : -1;
  for (;;) {
    if (!vuoro) { if (t >= rajat.kiri) kiri = true; if (viime < 0 && t >= rajat.loppu) viime = R.VIIME * 2; }
    if (viime === 0) return { t: t + 3.2, n, how: R.ratkaise(b).w == null ? 'arpa' : 'pisin' };
    const raja = (kiri ? Math.min(SIIRTO, R.KIRI_AIKA) : SIIRTO), h = vuoro === juontaja, ika = h ? 0 : VIIVE + .7 + Math.random(), miete = Math.exp(Math.log(kiri ? 4 : 5) + .5 * norm()) + 1.2, tt = Math.random() < .02 ? 99 : ika + miete;
    if (viime > 0) viime--;
    if (tt > raja + (h ? 0 : VIIVE + VARA)) { t += raja + (h ? 0 : VIIVE + VARA); vuoro ^= 1; continue; }
    t += tt; const k = siirto(b, vuoro + 1, taidot[vuoro]); b[k] = vuoro + 1; n++; if (R.voittorivi(b, k)) return { t: t + 3.2, n, how: 'viisi' }; vuoro ^= 1;
  }
}
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))];
const TAUOT = 9 + 22 + 2.5  + 5 + 10 + 8; // kaavio, veikkaus (loppuu etuajassa kun kaikki ovat veikanneet), pöydän esittely, lähtölaskenta, juominen, viive
function turnaus(n) {
  let size = 1; while (size < n) size *= 2; let m = n - size / 2, tot = 0, vast = size / 2; // m = 1. kierroksen ottelut
  const kierrokset = [m]; for (let k = size / 4; k >= 1; k /= 2) kierrokset.push(k);
  kierrokset.forEach((c, i) => { const jalj = kierrokset.length - i; if (jalj === 1) { let a = 0, bb = 0; while (a < 2 && bb < 2) { tot += ottelu('sarja').t; Math.random() < .5 ? a++ : bb++; } tot += TAUOT; return; }
    if (jalj === 2) { for (let k = 0; k < c; k++) tot += TAUOT + 9 + ottelu(Math.random() < .33 ? 'pika' : 'tavallinen').t; return; }
    const pari = n >= R.PARI_ALKAEN; for (let k = 0; k < c; k += pari ? 2 : 1) { const kaksi = pari && k + 1 < c; tot += TAUOT + (kaksi ? Math.max(ottelu('pari').t, ottelu('pari').t) : ottelu('tavallinen').t); }; });
  return tot / 60;
}
if (require.main === module) {
  const laj = process.argv[3] ? JSON.parse(process.argv[3]) : null; if (laj) Object.assign(R.RAJAT, laj);
  for (const l of ['tavallinen', 'pari', 'sarja', 'pika']) { const o = Array.from({ length: KPL }, () => ottelu(l)), t = o.map(x => x.t / 60), h = {}; o.forEach(x => h[x.how] = (h[x.how] || 0) + 1);
    console.log(l.padEnd(11), 'min: 10 %', q(t, .1).toFixed(1), 'mediaani', q(t, .5).toFixed(1), '90 %', q(t, .9).toFixed(1), 'pisin', Math.max(...t).toFixed(1), '· siirtoja', q(o.map(x => x.n), .5), JSON.stringify(h)); }
  for (const n of [2, 4, 8, 12, 13, 16, 20, 32, 40]) { const t = Array.from({ length: Math.min(60, KPL / 4) }, () => turnaus(n)); console.log(String(n).padStart(2), 'pelaajaa: mediaani', q(t, .5).toFixed(0), 'min, 90 %', q(t, .9).toFixed(0)); }
}
module.exports = { ottelu, turnaus, siirto };
