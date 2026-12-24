// Esittäjämoodi (Ilari 2026-12-19, vaikeutettu 2026-12-24): arvataan vain esittäjä. Neljä oikeaa esittäjää A–D, kolme harhautusta.
// ESITTAJAT antaa jokaiselle esittäjälle enintään 14 harhautusta, vaikein ensin: sama skene, aikakausi, äänityyppi ja tunnettuus
// (data/esittajat.js, koottu tyokalut/esittajat/rakenna.cjs:llä). Ei keksittyjä eikä melkein samoja nimiä.
// Sama artisti ei ole kahdesti samassa kysymyksessä (ei myöskään eri kirjoitusasuna, yhteiskappaleena tai yhtyeen jäsenenä)
// eikä kahdesti samassa pelissä niin kauan kuin genressä riittää esittäjiä.
const JomaEsittaja = globalThis.JomaEsittaja = (() => {
  const KIRJ = { 'p!nk': 'pink', 'ke$ha': 'kesha', 'koяn': 'korn', 'alice dj': 'alice deejay' };
  const sanat = a => { a = String(a).toLowerCase(); return (KIRJ[a] || a).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\((?:uk|br|brazil|ua|pt|unmd|us|nl|de)\)/g, '').replace(/[.'’]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean); };
  const muisti = new Map();
  const tiedot = a => { let t = muisti.get(a); if (!t) {
    let w = sanat(a); const alku = w.length; while (w.length > 1 && /^(the|dj)$/.test(w[0])) w = w.slice(1);
    const k = w.join('') || String(a).toLowerCase();
    t = { k, w, osat: osat(a), alku }; muisti.set(a, t); } return t; };
  const avain = a => tiedot(a).k;
  // Yhteiskappaleen tekijät erikseen; "Earth, Wind & Fire" -tyyppiset yhtyeet eivät haittaa, koska osat verrataan vain kokonaisina.
  function osat(a) { return String(a).split(/\s*(?:&|\/\\|Λ|,|\+| and | ja | ft\.? | feat(?:\.|uring)? | with | meets? | pres(?:ent)?s?\.? | aka | x | vs\.? )\s*/i).map(x => { let w = sanat(x); while (w.length > 1 && /^(the|dj)$/.test(w[0])) w = w.slice(1); return w.join(''); }).filter(x => x.length > 1); }
  function ero(a, b) { // kirjoitusvirheiden määrä, enintään 3
    if (Math.abs(a.length - b.length) > 2) return 3;
    let d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const e = [i]; for (let j = 1; j <= b.length; j++) e[j] = Math.min(d[j] + 1, e[j - 1] + 1, d[j - 1] + (a[i - 1] !== b[j - 1])); d = e; }
    return d[b.length]; }
  const sisaltyy = (a, b) => a.length < b.length && a.join('').length > 2 && a.every(x => b.includes(x)); // "Juice Leskinen" / "Juice Leskinen Grand Slam"
  function sama(a, b) { // näyttäisikö katsojasta samalta artistilta
    const x = tiedot(a), y = tiedot(b);
    if (x.k === y.k || sisaltyy(x.w, y.w) || sisaltyy(y.w, x.w)) return true;
    if (x.osat.some(o => y.osat.includes(o))) return true;
    const p = Math.min(x.k.length, y.k.length); if (p >= 5 && ero(x.k, y.k) <= (p >= 9 ? 2 : 1)) return true;
    return !!parit?.has(x.k < y.k ? x.k + '|' + y.k : y.k + '|' + x.k); }
  const parit = globalThis.ESITTAJA_PARIT ? new Set(globalThis.ESITTAJA_PARIT) : null;
  let kaytetyt = []; // tässä pelissä jo näkyneet esittäjät
  const KONE = new Set(['Trance', 'Hardstyle', 'Hardcore', '303', 'Dubstep', 'Synthwave', 'EDM']);
  return { avain, sama, kone: g => KONE.has(g), uusiPeli() { kaytetyt = []; }, merkitse(l) { kaytetyt.push(...l); }, nahty: a => kaytetyt.some(k => sama(k, a)) };
})();

// Biisijono: sama esittäjä (myös yhteiskappaleessa) vain kerran, kunnes muut on käytetty.
function artistQueue(q, total) {
  const eka = [], loput = [];
  for (const s of q) (eka.length < total && !eka.some(o => JomaEsittaja.sama(s.a, o.a)) ? eka : loput).push(s);
  // Varalla olevista ensin ne, joiden esittäjää ei vielä ole: rikkinäisen biisin tilalle ei tule toistoa.
  return [...eka, ...loput.filter(s => !eka.some(o => JomaEsittaja.sama(s.a, o.a))), ...loput.filter(s => eka.some(o => JomaEsittaja.sama(s.a, o.a)))];
}

function artistDecoys(s) {
  const { sama, nahty, merkitse } = JomaEsittaja, oikea = mainA(s.a), lista = (globalThis.ESITTAJAT?.[oikea] || []).map(i => ESITTAJA_NIMET[i]);
  // Biisillä mukana olevat eivät kelpaa vääriksi vastauksiksi, eivät myöskään saman nimisen biisin toiset esittäjät.
  const kielletyt = [s.a, oikea, ...(globalThis.ESITTAJA_MUKANA?.[s.id] || []), ...(s.t.match(/\((?:feat|ft|with)\.? ([^)]+)\)/i)?.slice(1) || []), ...SONGS.filter(o => !o.n && o.id !== s.id && nz(o.t) === nz(s.t)).map(o => o.a)];
  const tulossa = (S.queue || []).slice(0, Math.max(0, S.total - S.qi - 1)).map(o => o.a);
  const vuodet = artistDecoys.vuodet ||= SONGS.reduce((m, o) => { if (!o.n && o.y) { const k = mainA(o.a), v = m.get(k); if (v) { v[0] = Math.min(v[0], o.y); v[1] = Math.max(v[1], o.y); } else m.set(k, [o.y, o.y]); } return m; }, new Map());
  const aika = a => { const v = vuodet.get(a); return !v || !s.y ? 1 : Math.exp(-Math.max(0, v[0] - s.y, s.y - v[1]) / 10); };
  const out = [], on = onBy(s), ok = a => !onSong(a, on) && !kielletyt.some(k => sama(k, a)) && !out.some(o => sama(o, a));
  // ehdokkaat funktiona: laajat listat kootaan vain, jos edellinen ei riittänyt (muuten Trance-kierroksen alku pysäytti sivun sekunniksi)
  const ota = (tee, paino) => { if (out.length >= 3) return; const ehd = tee(); while (out.length < 3) { const a = wpick(ehd, x => ok(x) ? paino(x) : 0); if (!a) break; out.push(a); } };
  const vapaa = a => !nahty(a) && !tulossa.some(t => sama(t, a));
  const genre = () => [...new Set(SONGS.filter(o => !o.n && o.g === s.g && !!o.fi === !!s.fi).map(o => mainA(o.a)))];
  // Laulajan ääni ei saa paljastaa vastausta: varalla olevistakin ensin samanlainen ääni.
  const naiset = artistDecoys.naiset ||= new Set(globalThis.ESITTAJA_NAISET || []), aani = a => naiset.has(a) === naiset.has(oikea);
  const samat = () => [...new Set(SONGS.filter(o => !o.n && !!o.fi === !!s.fi && JomaEsittaja.kone(o.g) === JomaEsittaja.kone(s.g)).map(o => mainA(o.a)))];
  ota(() => lista.filter(vapaa), a => .82 ** lista.indexOf(a) * aika(a));       // vaikeimmat, joita ei ole vielä nähty
  ota(() => genre().filter(a => aani(a) && aika(a) > .5 && vapaa(a)), aika); // sama genre, aikakausi ja ääni
  ota(() => samat().filter(a => aani(a) && aika(a) > .5 && vapaa(a)), aika); // sama ääni ja aikakausi muista genreistä
  ota(() => lista, a => .82 ** lista.indexOf(a) * aika(a));                     // vasta nyt toisto, vaikein ensin
  ota(genre, a => aani(a) ? 1 : .2);
  ota(samat, () => 1);
  merkitse([oikea, ...out]);
  return out;
}
