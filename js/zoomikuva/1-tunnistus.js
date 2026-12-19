/* Zoomikuva: vastauksen tarkistus (Ilari 2026-12-19: "nimi pitää kirjoittaa oikein suomeksi, peli hyväksyy jos on esim.
   eiffel-torni ja kirjoittaa eiffeltorni tai eifeltorni").
   Säännöt:
   1. Isot/pienet kirjaimet, välilyönnit, väliviivat, pisteet ja muut välimerkit eivät merkitse: "Eiffel-torni" = "eiffel torni" = "eiffeltorni".
   2. Ääkköset ja tarkkeet saa jättää pois: "karpassieni" = "kärpässieni", "dali" = "Dalí".
   3. Pienet kirjoitusvirheet sallitaan nimen pituuden mukaan (puuttuva, ylimääräinen, väärä tai kahden kirjaimen vaihtunut paikka):
      1–4 merkkiä: ei virheitä · 5–7: yksi · 8–12: kaksi · 13+: kolme.
   4. Kelpaa myös vakiintunut muu suomenkielinen nimi (esim. "norsu" / "elefantti"), henkilöillä sukunimi.
   5. Jos arvaus on täsmälleen jonkin toisen pelin kohteen nimi (esim. "merikotka" kun oikea on "maakotka"), sitä ei hyväksytä.
   6. Alun täytesanat ("onko se", "veikkaan", "se on") ja loppuun lisätyt sanat ohitetaan, jos viesti on lyhyt.
   7. Lipuissa riittää maan nimi; "Suomen lippu" kelpaa myös. */
const ZMatch = (() => {
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '');
  const allow = n => n <= 4 ? 0 : n <= 7 ? 1 : n <= 12 ? 2 : 3;
  function dist(a, b, max) { // Damerau-Levenshtein (vierekkäisten vaihto = 1), katkaistaan kun ylittää rajan
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const m = a.length, n = b.length; let p2 = null, p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const c = [i]; let best = i;
      for (let j = 1; j <= n; j++) {
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c.push(v); if (v < best) best = v;
      }
      if (best > max) return max + 1;
      p2 = p; p = c;
    }
    return p[n];
  }
  const FILL = new Set(['onko', 'onks', 'onkse', 'onkos', 'se', 'sen', 'on', 'o', 'oo', 'ehka', 'ehkä', 'vastaus', 'arvaus', 'arvaan', 'veikkaan', 'veikkaus', 'veikkais', 'taitaa', 'olla', 'olis', 'ois', 'eiks', 'eiko', 'eikö', 'taa', 'tää', 'tama', 'tämä', 'toi', 'tuo', 'kai', 'mun', 'mielesta', 'mielestä', 'siis', 'no', 'nyt', 'joo', 'eli', 'aa', 'ah', 'hm', 'hmm', 'hmmm', 'ihan', 'varmaan', 'varmasti', 'pakko', 'olla']);
  const words = s => String(s || '').toLowerCase().split(/[\s,.;:!?"“”()]+/).filter(Boolean);

  let INDEX = new Map(); // normalisoitu nimi → kohteiden indeksit (toisen kohteen nimeä ei hyväksytä)
  function setAll(items) { INDEX = new Map(); items.forEach((it, i) => it.alts.forEach(a => { const k = norm(a); if (!INDEX.has(k)) INDEX.set(k, new Set()); INDEX.get(k).add(i); })); }

  // palauttaa { ok, d (virheiden määrä), why }
  function check(guess, item, idx) {
    const w0 = words(guess); let w = w0.slice();
    while (w.length > 1 && FILL.has(w[0])) w.shift();
    let flagBonus = 0;
    if (item.cat === 'liput' && w.length > 1 && /^lippu/.test(w[w.length - 1])) { w.pop(); flagBonus = 2; } // "suomen lippu"
    if (!w.length) return { ok: false, why: 'tyhjä' };
    const whole = norm(w.join(''));
    if (whole.length < 2) return { ok: false, why: 'liian lyhyt' };
    // toisen kohteen täsmällinen nimi: ei kelpaa
    const other = INDEX.get(whole); if (other && idx != null && !other.has(idx)) return { ok: false, why: 'toisen kohteen nimi' };
    let best = { ok: false, d: 99, why: 'ei osunut' };
    for (const alt of item.alts) {
      const a = norm(alt), aw = words(alt).length, lim = allow(a.length) + (flagBonus && aw === 1 ? flagBonus : 0);
      const cands = [[whole, null]];
      if (w.length > aw && w.length <= aw + 2) for (let k = Math.max(1, aw - 1); k <= aw + 1; k++) for (let s = 0; s + k <= w.length; s++) cands.push([norm(w.slice(s, s + k).join('')), [s, k]]);
      for (const [c, win] of cands) { if (!c) continue; const d = dist(c, a, lim); if (d <= lim && d < best.d) best = { ok: true, d, alt, win, why: d ? d + ' kirjoitusvirhe' + (d > 1 ? 'ttä' : '') + ' sallittu' : 'täsmälleen' }; }
    }
    if (best.ok && best.win && idx != null) { // monta arvausta samassa viestissä ("koira kissa hevonen"): muut sanat eivät saa olla toisen kohteen nimiä
      const rest = w.filter((_, j) => j < best.win[0] || j >= best.win[0] + best.win[1]).filter(r => !FILL.has(r)).map(norm).filter(r => r.length >= 2);
      for (const r of [...rest, rest.join('')]) for (const [k, set] of INDEX) { if (set.has(idx) || Math.abs(k.length - r.length) > allow(k.length)) continue; if (dist(r, k, allow(k.length)) <= allow(k.length)) return { ok: false, why: 'monta arvausta yhdessä viestissä' }; }
    }
    if (best.ok && best.d > 0 && idx != null) { // lähempänä jotain toista kohdetta? (esim. "maakotka" ↔ "merikotka")
      for (const [k, set] of INDEX) { if (set.has(idx) || Math.abs(k.length - whole.length) > best.d) continue; if (dist(whole, k, best.d - 1) < best.d) return { ok: false, why: 'lähempänä toista kohdetta' }; }
    }
    return best;
  }
  return { norm, dist, allow, check, setAll, words };
})();
if (typeof module !== 'undefined') module.exports = ZMatch;
