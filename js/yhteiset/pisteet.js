/* Yhteinen pistesääntö kaikille peleille (Ilari 2026-12-24: "pisteet on reiluja kaikille vastauksille", juontajan viive-etu huomioon).
   1. Aika lasketaan vastaajan omasta kellosta: juontaja näkee kuvan heti, katsoja vasta striimin viiveen jälkeen, joten viive vähennetään vain katsojilta.
   2. Oikea vastaus ratkaisee, nopeus on lisä: visoissa ja labyrintissä nopeuden osuus on enintään kolmannes, kuvapeleissä 40 %.
   3. Ensimmäiset HETI s ovat kaikille täydet. Se tasaa kirjoittamista ja sitä, että katsojien todelliset viiveet eroavat. Sen jälkeen lisä pienenee tasaisesti nollaan.
   4. Ajan loputtua odotetaan katsojia viive + VARA s (kirjoitus ja chatin kulku). Juontajan aika loppuu ajastimeen. */
window.JomaPisteet = (() => {
  const HETI = 3, VARA = 2;
  const aika = (t, host, viive) => Math.max(0, host ? t : t - viive);
  const nopeus = (te, ikkuna) => te <= HETI ? 1 : ikkuna <= HETI ? 0 : Math.max(0, 1 - (te - HETI) / (ikkuna - HETI)); // 1 → 0
  const laske = ({ t, host, viive, ikkuna, perus, lisa }) => perus + Math.round(lisa * nopeus(aika(t, host, viive), ikkuna));
  const vara = viive => viive > 0 ? viive + VARA : 0;
  // peleille, joissa ei ole omaa viiveasetusta (Ristinolla, Megaruksi, kaksintaistelu)
  const viive = () => {
    const q = new URLSearchParams(location.search); if (q.has('testi')) return +(q.get('viive') ?? 0) || 0;
    try { const v = localStorage.getItem('joma_viive'); return v == null || !(+v >= 0) ? 8 : Math.min(20, +v); } catch { return 8; }
  };
  /* Kirjoitettavat nimet näkyvät chatissa: ensimmäisen oikean jälkeen nopeuslisä pysyy ennallaan 5 s ja pienenee sitten puoleen, ei koskaan alle.
     Peli ei erota kopioijaa myöhemmin itse keksineestä, joten vähennys on pieni. Juontajan jälkeen katsojien laskenta alkaa viiveen kuluttua. */
  const kopio = (t, host, viive, eka) => !eka ? 1 : Math.max(.5, Math.pow(.5, Math.max(0, t - eka.at - (eka.host && !host ? viive : 0) - 5) / 5));
  // katsojan aika ei voi olla parempi kuin juontajan jo chatissa näkyvän oikean nimen; alle 1,5 s:ssa ei ehdi kopioida
  const rajaa = (te, t, host, eka) => eka?.host && !host && t - eka.at > 1.5 ? Math.max(te, eka.t) : te;
  return { HETI, VARA, aika, nopeus, laske, vara, viive, kopio, rajaa };
})();
