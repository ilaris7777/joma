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
   7. Lipuissa riittää maan nimi; "Suomen lippu" kelpaa myös. Samoin "Niken logo".
   Zoomikuva antaa setAll:lle lisäksi harhat (data/zoomikuva/harhat.js), ja silloin tarkistus on tiukempi (TARKKA; Humalazoomissa ei käytössä):
   8. Toinen oikea nimi tai arkisana ei ole kirjoitusvirhe: "Slovenia" ei ole Slovakia, "myyrä" ei ole mäyrä, "missä" ei ole kissa.
   9. Numerot täsmälleen: Boeing 737 ei ole 747. Monisanaisessa nimessä jokaisen sanan pitää osua: "Turun rautatieasema" ei ole Helsingin.
   10. Julkkiksissa väärä etunimi hylkää sukunimiosuman: "Janet Jackson" ei ole Michael Jackson. */
const ZMatch = (() => {
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '').replace(/([a-z])\1{2,}/g, '$1$1'); // "kissaaaa" = "kissaa"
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
  const FILL = new Set(['onko', 'onks', 'onkse', 'onkos', 'se', 'sen', 'on', 'o', 'oo', 'ehka', 'ehkä', 'vastaus', 'arvaus', 'arvaan', 'veikkaan', 'veikkaus', 'veikkais', 'taitaa', 'olla', 'olis', 'ois', 'eiks', 'eiko', 'eikö', 'taa', 'tää', 'tama', 'tämä', 'toi', 'tuo', 'kai', 'mun', 'mielesta', 'mielestä', 'siis', 'no', 'nyt', 'joo', 'eli', 'aa', 'ah', 'hm', 'hmm', 'hmmm', 'ihan', 'varmaan', 'varmasti', 'pakko']);
  const FILL2 = new Set(['mä', 'mää', 'ma', 'minä', 'että', 'et', 'joku', 'jokin', 'olisko', 'oliskohan', 'oisko', 'oiskohan', 'vois', 'voisko', 'voisi', 'en', 'emt', 'tiedä', 'tiiä', 'vai',
    'kyl', 'kyllä', 'niin', 'nii', 'lol', 'lmao', 'xd', 'xdd', 'hehe', 'haha', 'hahaha', 'hah', 'heh', 'jotain', 'luulen', 'luulisin', 'sanon', 'sanoisin']);
  const words = s => String(s || '').toLowerCase().split(/[\s,.;:!?"“”()]+/).filter(Boolean);

  const tayte = x => FILL.has(x) || TARKKA && FILL2.has(x); // Humalazoomissa vain vanhat täytesanat ja vain viestin alusta
  // täytesanat pois alusta ja lopusta: "mä veikkaan että se on kissa lol" → kissa. Yksi sana jää aina.
  function ydin(s) { const w = words(s); while (w.length > 1 && tayte(w[0])) w.shift(); while (TARKKA && w.length > 1 && tayte(w[w.length - 1])) w.pop();
    for (let p = 1; p <= w.length / 2; p++) if (w.length % p === 0 && w.every((x, i) => x === w[i % p])) return w.slice(0, p); // sama nimi toistettuna: "boeing 747 boeing 747"
    return w; }

  // vain koko viestinä kelpaavat yleisnimet: "kallion kirkko" tai "formula e" ei saa osua näihin
  const KOKO = new Set(['tuomiokirkko', 'rautatieasema', 'paarautatieasema', 'junaasema', 'formula', 'pyramidi', 'pyramidit']);
  // oikean nimen vieressä sallitut tarkenteet, vaikka ovat myös toisen kohteen nimiä: "concorde lentokone"
  const TARKENNE = new Set(['lentokone', 'auto', 'laiva', 'juna', 'tietokone']);
  const TITTELI = new Set(['presidentti', 'presidentin', 'expresidentti', 'kuningas', 'kuningatar', 'marsalkka', 'keisari', 'pääministeri', 'laulaja', 'räppäri', 'näyttelijä', 'kuski', 'formulakuski', 'f1', 'pelaaja', 'jalkapalloilija',
    'futari', 'juoksija', 'nyrkkeilijä', 'säveltäjä', 'maalari', 'taiteilija', 'tiedemies', 'fyysikko', 'herra', 'mr', 'mister', 'sir', 'dr', 'tohtori', 'the', 'vanha', 'nuori', 'joulupukki', 'itse', 'legenda', 'suomen', 'usan', 'venäjän', 'jääkiekkoilija', 'tyyppi'].map(norm));

  let TARKKA = false, AIHE = [], SANAT = new Set(); // SANAT: arkisanat, jotka eivät ole kenenkään kirjoitusvirhe
  let INDEX = new Map(); // normalisoitu nimi → kohteiden indeksit (toisen kohteen nimeä ei hyväksytä)
  function setAll(items, harhat) {
    TARKKA = !!harhat; AIHE = items.map(it => it.cat); SANAT = new Set((harhat?.sanat || []).map(norm)); INDEX = new Map(); items.forEach((it, i) => it.alts.forEach(a => { const k = norm(a); if (!INDEX.has(k)) INDEX.set(k, new Set()); INDEX.get(k).add(i); }));
    (harhat?.nimet || []).forEach(n => { const k = norm(n); if (!INDEX.has(k)) INDEX.set(k, new Set()); }); // tyhjä joukko: oikea nimi, mutta ei minkään kohteen
  }
  const sanaOk = (a, b, nimi) => { const m = Math.max(nimi && b.length > 5 ? 2 : 1, allow(b.length)); // nimi: "mikael" = Michael
    return dist(a, b, m) <= m; };
  const nrot = s => (s.match(/\d+/g) || []).join();
  // "mikael" ja "m" kelpaavat Michael Jacksonin etunimeksi, "leo" Leonardon, "janet" ei
  function etunimiOk(edella, item) {
    const e = edella.filter(x => !tayte(x)).map(norm).filter(x => x && !TITTELI.has(x)); if (!e.length) return true;
    const omat = item.alts.flatMap(a => a.split(/[\s.-]+/)).map(norm).filter(Boolean);
    return e.some(x => omat.some(o => x.length === 1 || x.length > 2 && x.length < 5 && o.length > 6 ? o.startsWith(x) : sanaOk(x, o, true)));
  }

  // palauttaa { ok, d (virheiden määrä), why }
  function check(guess, item, idx) {
    const w0 = words(guess), koko = norm(w0.join('')); let w = ydin(guess);
    const tasan = k => k && item.alts.find(a => norm(a) === k), osui = alt => ({ ok: true, d: 0, alt, win: null, why: 'täsmälleen' });
    const oma0 = tasan(koko) || tasan(norm(w.join(''))); if (oma0) return osui(oma0); // oma nimi ensin: "google chrome" ei ole kaksi arvausta
    let flagBonus = 0;
    if (item.cat === 'liput' && w.length > 1 && /^lippu/.test(w[w.length - 1])) { w.pop(); if (!TARKKA) flagBonus = 2; } // "suomen lippu"; Zoomikuvan datassa genetiivit ovat valmiina
    if (TARKKA && item.cat === 'logot' && w.length > 1 && /^(?:logo|merkki|tunnus)/.test(w[w.length - 1])) { // "niken logo", "fordin logo", "kfc:n logo"
      w.pop(); const g = norm(w.join('')), k = [/n$/, /in$/, /en$/].map(x => x.test(g) && tasan(g.replace(x, ''))).find(Boolean); if (k) return osui(k);
    }
    if (!w.length) return { ok: false, why: 'tyhjä' };
    const whole = norm(w.join('')), oma = tasan(whole); if (oma) return osui(oma);
    if (whole.length < 2) return { ok: false, why: 'liian lyhyt' };
    // toisen kohteen täsmällinen nimi: ei kelpaa
    const vieras = k => { const o = INDEX.get(k); return !!o && idx != null && !o.has(idx); };
    if (vieras(whole)) return { ok: false, why: 'toisen kohteen nimi' };
    if (SANAT.has(whole)) return { ok: false, why: 'tavallinen sana' };
    let best = { ok: false, d: 99, why: 'ei osunut' };
    for (const alt of item.alts) {
      const a = norm(alt), as = words(alt), aw = as.length, lim = allow(a.length) + (flagBonus && aw === 1 ? flagBonus : 0);
      const cands = [[whole, null, w]];
      if (w.length > aw && w.length <= aw + 2 && !(TARKKA && KOKO.has(a))) for (let k = Math.max(1, aw - 1); k <= aw + 1; k++) for (let s = 0; s + k <= w.length; s++) { const p = w.slice(s, s + k); cands.push([norm(p.join('')), [s, k], p]); }
      for (const [c, win, p] of cands) {
        if (!c) continue; const d = dist(c, a, lim); if (d > lim || d >= best.d) continue;
        if (TARKKA) {
          if (nrot(c) !== nrot(a)) continue;
          if (d && (SANAT.has(c) || vieras(c))) continue;
          if (d && aw > 1 && p.length === aw && !p.every((x, i) => sanaOk(norm(x), norm(as[i]), item.cat === 'julkkikset'))) continue;
          if (win && item.cat === 'julkkikset' && a !== norm(item.alts[0]) && !etunimiOk(w.slice(0, win[0]), item)) continue;
        }
        best = { ok: true, d, alt, win, why: d ? d + ' kirjoitusvirhe' + (d > 1 ? 'ttä' : '') + ' sallittu' : 'täsmälleen' };
      }
    }
    if (best.ok && best.win && idx != null) { // monta arvausta samassa viestissä ("koira kissa hevonen"): muut sanat eivät saa olla toisen kohteen nimiä
      const rest = w.filter((_, j) => j < best.win[0] || j >= best.win[0] + best.win[1]).filter(r => !tayte(r)).map(norm).filter(r => r.length >= 2), altK = norm(best.alt);
      for (const r of [...rest, rest.join('')]) {
        if (TARKKA) { // vain saman aiheen täsmällinen nimi: aihe näkyy ruudulla, joten "kimi räikkönen f1" ja "egyptin sfinksi" eivät ole kaksi arvausta
          const o = INDEX.get(r); if (o && !o.has(idx) && [...o].some(i => AIHE[i] === item.cat) && !(TARKENNE.has(r) && !TARKENNE.has(altK))) return { ok: false, why: 'monta arvausta yhdessä viestissä' };
        } else for (const [k, set] of INDEX) { if (set.has(idx) || Math.abs(k.length - r.length) > allow(k.length)) continue; if (dist(r, k, allow(k.length)) <= allow(k.length)) return { ok: false, why: 'monta arvausta yhdessä viestissä' }; }
      }
    }
    if (best.ok && best.d > 0 && idx != null) { // lähempänä jotain toista kohdetta? (esim. "maakotka" ↔ "merikotka")
      for (const [k, set] of INDEX) { if (set.has(idx) || Math.abs(k.length - whole.length) > best.d) continue; if (dist(whole, k, best.d - 1) < best.d) return { ok: false, why: 'lähempänä toista kohdetta' }; }
    }
    return best;
  }

  /* Onko viesti ylipäätään arvaus? Päätös tehdään pelkästä viestistä ja aiheesta, ei koskaan oikeasta vastauksesta: muuten "Arvanneet"-lista paljastaisi,
     kuka osui. Arvauksia eivät ole tervehdykset, naurut, emojit, linkit, pelkkä puhe ("mikä toi on") eivätkä pitkät lauseet (yli 4 sanaa täytesanojen lisäksi). */
  const PUHE = new Set(('moi moii moikka moikkelis moro morjes morjens terve tervehdys tere hei heippa heissan hello hi hey yo tsau tsup iltaa huomenta huomenia päivää öitä kiitos kiitti kiitoksia kiva hyvä hyvää hyvin huono hieno hienoa kaunis siisti hauska mahtava loistava ' +
    'gg wp ggwp gl glhf rip lol lul lulw kekw kek omegalul lmao rofl xd pog poggers pogchamp kappa sadge copium monkas pepega ez f w l joo juu jep jees jes jess jeps juuh ok okei oke okey kyllä ei eii eikä en enkä nice wuhuu jippii hurraa ' +
    'vittu vitun paska saatana perkele helvetti hitto hemmetti jumalauta voi mikä mitä mitäh missä miksi milloin kuka kenen hä häh hää vaikea vaikee vaikeaa helppo helppoo helppoa hankala mahdoton liian niin noin näin aika tosi todella aivan ' +
    'tää tuo toi tämä noi nää ne ton tän tuon kuva kuvassa kuvan kuvaa kuvat peli pelin peliä apua olen oon oot olet ollaan ollu ollut oli olla on sulla mulla sinä sä te me he minä sitten sit taas vielä jo eka vika kun ku jos kans ' +
    'tietoo tietoa tietoakaan tajuu tajua hajuakaan hajua aavistusta pienintäkään mitään mikään kukaan kerro sano vihje vihjettä vinkki vinkkiä pliis plz please oikein väärin väärä juon juo juoma kippis skip next aha ahaa oho ohhoh wau vau wow huh hups hmm hm ' +
    'kaikki kaikille kaikkia porukka jengi tyypit kamut kaverit näy näe näkee nään näytä äh argh yes no yep nope thx thanks lets go letsgo').split(/\s+/).map(norm));
  function arvausko(raw, cat) {
    const s = String(raw || ''); if (/^\s*!/.test(s) || /https?:|www\.|\w\.(?:com|fi|net|tv|gg|org)\b/i.test(s)) return false;
    const w = ydin(s).filter(x => norm(x)), tunnettu = k => { const o = INDEX.get(k); return !!o && [...o].some(i => AIHE[i] === cat); };
    if (!w.length) return false;
    if (/^(?:moi+|moikka|moro|morjens?|morjes|terve|tere|hei+|heippa|iltaa|huomenta|tsau)$/i.test(w[0]) && w.length > 1 && !tunnettu(norm(ydin(w.slice(1).join(' ')).join('')))) return false; // "moi ilari"
    const k = norm(w.join('')); if (tunnettu(k) || tunnettu(norm(s))) return true; // "x", "hm" ja "hai" ovat arvauksia vain, kun aiheessa on sen niminen kohde
    for (const n of [3, 4]) for (let i = 0; w.length <= n + 2 && i + n <= w.length; i++) if (tunnettu(norm(w.slice(i, i + n).join('')))) return true; // pitkä nimi ja huudahdus: "Empire State Building lets go"
    if (k.length < 2 || /^\d+$/.test(k) || /^(?:(?:ha|he|hi|ja){2,}h?|x+d+|lo+l+)$/.test(k) || w.length > (words(s).length > 6 ? 3 : 4)) return false;
    return !w.every(x => { const n = norm(x); return tayte(x) || PUHE.has(n); });
  }
  return { norm, dist, allow, check, setAll, words, arvausko };
})();
if (typeof module !== 'undefined') module.exports = ZMatch;
