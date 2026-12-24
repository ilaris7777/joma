/* Humalazoomin erikoiskuvat (HumalaErikois): noin joka kolmas kuva katsotaan tavallista oudommin.
   Kuvina käytetään nykyistä kuvapankkia, ja tehosteen piirtää 1-humala.js samalle kankaalle (o.era).
     kaksois  kaksi eri aiheen kuvaa limittäin, kysytään toista (vuorotellen toinen vahvempana)
     silmat   silmät ovat kiinni ja aukeavat hetkeksi kerrallaan, aina pidempään
     nurin    kuva on ylösalaisin ja kääntyy oikein päin lopussa
     peili    toinen puolikas on peilikuva, peili väistyy välillä kokonaan
     tuoppi   tarkkaa näkee vain liikkuvan tuopin pohjan läpi
   Jokaisessa on selkeitä hetkiä, ja viimeisellä viidenneksellä tehoste katoaa (fade 1 → 0), jotta kuvan tunnistaa ajoissa.
   Tyyppi valitaan vasta, kun kierroksen kuva on varma: lataaja voi vaihtaa kuvan paikkaa (js/yhteiset/lataaja.js). */
window.HumalaErikois = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const ELAIN = ['elaimet', 'linnut', 'koirat'], KASVI = ['sienet', 'puut'];
  // aiheet, joihin tehoste sopii: ylösalaisin tai peilattuna lippu olisi toisen maan lippu
  const T = {
    silmat: { nimi: 'Silmät kiinni', ohje: 'Silmät aukeavat vain hetkeksi kerrallaan.' },
    tuoppi: { nimi: 'Tuopin pohja', ohje: 'Tarkkaa näkee vain tuopin läpi.' },
    nurin: { nimi: 'Väärin päin', ohje: 'Kuva on ylösalaisin.', vain: [...ELAIN, ...KASVI, 'maalaukset', 'retro'] },
    peili: { nimi: 'Baarin peili', ohje: 'Toinen puoli on pelkkä peilikuva.', vain: [...ELAIN, 'sienet', 'maalaukset', 'retro', 'hedelmat', 'juomat'] },
    kaksois: { nimi: 'Kaksoiskuva', ohje: 'Kaksi kuvaa päällekkäin.' }
  };
  // kaksoiskuva: mitä kysytään ja minkä aiheiden kuvat käyvät pariksi (pari ei saa sopia kysymykseen)
  const PARI = {
    elaimet: ['eläin', ['retro', 'hedelmat']], linnut: ['lintu', ['retro', 'hedelmat']], koirat: ['koirarotu', ['retro', 'hedelmat']],
    liput: ['lippu', ['elaimet', 'retro', 'hedelmat']], retro: ['laite', ['elaimet', 'linnut', 'hedelmat']], hedelmat: ['hedelmä', ['elaimet', 'linnut', 'retro']],
    maalaukset: ['maalaus', ['retro', 'hedelmat']]
  };
  const KYSY = { liput: 'Minkä maan lippu kuvassa on?', maalaukset: 'Mikä maalaus kuvassa on?', hedelmat: 'Mikä hedelmä tai marja?' };
  // paikat: jokaisesta kolmen kuvan ryhmästä yksi (ei ensimmäinen eikä viimeinen kuva, ei koskaan kahta peräkkäin)
  function paikat(n) { const P = new Set(); for (let b = 0; b < n; b += 3) { const i = b + 1 + Math.floor(Math.random() * 2); if (i < n - 1) P.add(i); } return P; }
  const sopii = (t, it) => !T[t].vain || T[t].vain.includes(it.cat);
  // tyyppi kuvalle: tässä sarjassa vähiten käytetty, tasatilanteessa arvotaan
  function valitse(it, kaytetyt) {
    const n = t => kaytetyt.filter(x => x === t).length, c = Object.keys(T).filter(t => t !== 'kaksois' && t !== kaytetyt[kaytetyt.length - 1] && sopii(t, it));
    return c.map(t => [n(t) + Math.random() * .9, t]).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  }
  // parin arvonta kaksoiskuvaan: eri aihe eikä sama kuva kuin sarjassa
  function pari(it, kohteet, varatut) {
    const a = PARI[it.cat]?.[1]; if (!a) return null; const cat = a[Math.floor(Math.random() * a.length)];
    const v = kohteet.filter(x => x.cat === cat && !x.oma && !varatut.includes(x)); return v[Math.floor(Math.random() * v.length)] || null;
  }
  const kysymys = it => KYSY[it.cat] || `Mikä ${PARI[it.cat][0]} kuvassa on?`;
  /* Tehosteen tila hetkellä t (s): lid 0–1 silmäluomet, kierto rad, akseli 0,5–1 peilin paikka ja puoli, pari 0–1 toisen kuvan vahvuus, tuoppi { x, y, r } osuuksina */
  function tila(t, sek, p, fade) {
    const f = smooth(fade);
    if (t === 'silmat') { const J = 2.7, x = (sek + J - .5) % J, auki = .95 + 1.1 * p; return { lid: (1 - smooth(x / .2) * (1 - smooth((x - auki) / .22))) * f }; }
    if (t === 'nurin') return { kierto: Math.PI * f };
    if (t === 'peili') { const J = 5.4, x = sek % J, b = smooth((x - 3) / .5) * (1 - smooth((x - 4.8) / .5)); return { akseli: .5 + .5 * Math.max(b, 1 - f), puoli: Math.floor((sek + J - 4) / J) % 2 }; }
    if (t === 'kaksois') return { pari: (.5 + .28 * Math.sin(sek * 1.05 + .5)) * f };
    if (t === 'tuoppi') return { tuoppi: { x: .5 + .23 * Math.sin(sek * .85) * f, y: .5 + .13 * Math.sin(sek * 1.3 + 1) * f, r: .3 + .1 * p + 1.1 * (1 - f) } };
    return {};
  }
  return { T, PARI, paikat, valitse, pari, sopii, kysymys, tila };
})();
