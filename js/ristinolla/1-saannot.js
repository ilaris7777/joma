/* Ristinollaturnaus: ottelun säännöt ilman ruutua (RistiSaannot). Sama tiedosto toimii selaimessa ja Nodessa (tyokalut/ristinolla/kesto_simulointi.cjs).
   Lauta 20×20 ja viisi suoraan (Ilari 2026-12-18) eivät muutu. Ottelulla on kesto: loppukiri lyhentää siirtoajan, ja
   viimeisten siirtojen jälkeen pisin suora ratkaisee. Rajat on valittu simuloimalla, ks. README "Turnaus". */
(root => {
  'use strict';
  const N = 20, WIN = 5, COLS = 'abcdefghijklmnopqrst', SUUNNAT = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const KIRI_AIKA = 10, VIIME = 3; // siirtoaika loppukirissä (s), viimeisiä siirtoja kummallekin
  /* kiri = loppukiri alkaa, loppu = viimeiset siirrot alkavat (s ottelun alusta). pari = kaksi ottelua rinnakkain, sarja = yksi finaalin erä, pika = pikaottelu */
  const RAJAT = { tavallinen: { kiri: 150, loppu: 225 }, pari: { kiri: 120, loppu: 195 }, sarja: { kiri: 90, loppu: 165 }, pika: { kiri: 0, loppu: 110 } };
  const PARI_ALKAEN = 11; // näin monesta pelaajasta alkukierrosten ottelut pelataan kaksi kerrallaan

  const ala = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const ruutu = k => COLS[k % N].toUpperCase() + (Math.floor(k / N) + 1);
  // ruudun k läpi kulkeva suora suuntaan d: ruudut ja montako päätä on auki
  function suora(b, k, d, v = b[k]) {
    const [dx, dy] = SUUNNAT[d], x = k % N, y = Math.floor(k / N), cells = [k]; let auki = 0;
    for (const s of [1, -1]) { let cx = x + dx * s, cy = y + dy * s; while (ala(cx, cy) && b[cy * N + cx] === v) { cells.push(cy * N + cx); cx += dx * s; cy += dy * s; } if (ala(cx, cy) && !b[cy * N + cx]) auki++; }
    return { cells, auki };
  }
  function voittorivi(b, k) { for (let d = 0; d < 4; d++) { const s = suora(b, k, d); if (s.cells.length >= WIN) return s.cells; } return null; }
  // pelaajan v kaikki suorat (vähintään 2) pisimmästä alkaen
  function suorat(b, v) {
    const out = [];
    for (let k = 0; k < N * N; k++) if (b[k] === v) for (let d = 0; d < 4; d++) {
      const [dx, dy] = SUUNNAT[d], x = k % N - dx, y = Math.floor(k / N) - dy;
      if (ala(x, y) && b[y * N + x] === v) continue; // lasketaan vain suoran alusta
      const s = suora(b, k, d); if (s.cells.length > 1) out.push(s);
    }
    return out.sort((p, q) => q.cells.length - p.cells.length);
  }
  const pisin = (b, v) => suorat(b, v)[0]?.cells.length || (b.includes(v) ? 1 : 0);
  /* Pisin suora ratkaisee. Tasan → kummalla on niitä enemmän, sitten seuraavaksi pisimmät. Palauttaa { w: 0 | 1 | null, cells, how } */
  function ratkaise(b) {
    const s = [suorat(b, 1), suorat(b, 2)], n = s.map(l => { const a = [0, 0, 0, 0, 0, 0]; for (const x of l) a[Math.min(5, x.cells.length)]++; return a; });
    const pit = b.includes(1) || b.includes(2) ? [pisin(b, 1), pisin(b, 2)] : [0, 0];
    if (pit[0] !== pit[1]) { const w = pit[0] > pit[1] ? 0 : 1; return { w, cells: s[w][0]?.cells || [], how: `pisin suora ${pit[w]}–${pit[w ^ 1]}` }; }
    for (let L = 4; L >= 2; L--) if (n[0][L] !== n[1][L]) { const w = n[0][L] > n[1][L] ? 0 : 1; return { w, cells: s[w].filter(x => x.cells.length === L).flatMap(x => x.cells), how: `${['', '', 'kahden', 'kolmen', 'neljän'][L]} suoria ${n[w][L]}–${n[w ^ 1][L]}` }; }
    return { w: null, cells: [], how: 'aivan tasan, arpa ratkaisi' };
  }
  /* Mitä siirto teki: selostus syntyy vasta siirron jälkeen, eikä se kerro mihin ruutuun pitäisi vastata. */
  function arvioi(b, k) {
    const v = b[k], muu = 3 - v, tila = d => { const [dx, dy] = SUUNNAT[d], x = k % N, y = Math.floor(k / N); let n = 1; for (const s of [1, -1]) { let cx = x + dx * s, cy = y + dy * s; while (ala(cx, cy) && b[cy * N + cx] !== muu && n < 9) { n++; cx += dx * s; cy += dy * s; } } return n; };
    let nelja = 0, neljaAuki = 0, kolme = 0;
    for (let d = 0; d < 4; d++) { const s = suora(b, k, d); if (tila(d) < WIN) continue; if (s.cells.length === 4 && s.auki) { nelja++; if (s.auki === 2) neljaAuki++; } else if (s.cells.length === 3 && s.auki === 2) kolme++; }
    if (neljaAuki) return { t: 'Neljä suorassa, molemmat päät auki!', w: 5 };
    if (nelja + kolme >= 2) return { t: 'Tuplauhka!', w: 4 };
    if (nelja) return { t: 'Neljä suorassa!', w: 3 };
    let torju = 0; // katkaisiko siirto vastustajan suoran
    b[k] = muu; for (let d = 0; d < 4; d++) { const s = suora(b, k, d); if (s.cells.length >= 5) torju = Math.max(torju, 5); else if (s.cells.length === 4 && s.auki && tila(d) >= WIN) torju = Math.max(torju, 4); } b[k] = v;
    if (torju === 5) return { t: 'Torjunta viime hetkellä!', w: 3 };
    if (kolme) return { t: 'Kolmen suora auki', w: 2 };
    if (torju === 4) return { t: 'Hyvä torjunta', w: 1 };
    return null;
  }
  /* Valmis alku: kummallekin 3 merkkiä keskelle, pistepeilattuna, joten asema on sama molemmille */
  function valmisAlku(rnd = Math.random) {
    for (;;) {
      const b = new Int8Array(N * N), a = new Set(); while (a.size < 3) a.add((5 + Math.floor(rnd() * 10)) * N + 5 + Math.floor(rnd() * 10));
      if ([...a].some(k => a.has(N * N - 1 - k))) continue;
      a.forEach(k => { b[k] = 1; b[N * N - 1 - k] = 2; });
      if (pisin(b, 1) < 2 && pisin(b, 2) < 2) return b;
    }
  }
  const S = { N, WIN, COLS, KIRI_AIKA, VIIME, RAJAT, PARI_ALKAEN, ruutu, suora, voittorivi, suorat, pisin, ratkaise, arvioi, valmisAlku };
  if (typeof module !== 'undefined' && module.exports) module.exports = S; else root.RistiSaannot = S;
})(typeof window === 'undefined' ? globalThis : window);
