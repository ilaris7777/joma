/* Wiki-visa: kysymysgeneraattori, kysymykset-6.js: suomalainen arki, pelit ja striimit, Uudet Euroviisut, Suomen historia
   sekä erikoiskierrosten aihemerkinnät. Faktat: data/wiki/uusi-*.js. Ladataan kysymykset-5.js:n jälkeen (add, M, T, CLAIMS ym. sieltä). */
{
  const ARKI = 'Suomalainen arki', PELIT = 'Pelit ja striimit', VIISUT = 'Uudet Euroviisut', HIST = 'Suomen historia';
  const tieto = (id, topics, w, bank) => add(id, topics, w, () => { // [kysymys, vastaus, harhautukset, tieto?]
    const k = wqRnd(bank); const r = three(k[1], k[2]); if (!r) return null;
    return { text: k[0], ...r, ans: k[1], fact: k[3] || `${k[0]} ${cap(k[1]).replace(/\.$/, '')}.`, wiki: '' };
  });
  // vuosikysymys: vuosien väli kasvaa, mitä vanhempi asia on
  const vuosi = (text, y, fact, wiki, q) => { const r = years(y, y > 1990 ? 5 : y > 1900 ? 8 : 25); return r && { text, ...r, ans: String(y), y, fact, wiki, q }; };
  const valinta = (text, ans, pool, fact, wiki, q) => { const r = three(ans, pool); return r && { text, ...r, ans, fact, wiki, q }; };

  /* ===== SUOMALAINEN ARKI ===== */
  tieto('arkitieto', [ARKI, 'Suomi'], 4, W.tietoArki);
  add('sanonta', [ARKI, 'Suomi'], 3.5, () => {
    const s = wqRnd(W.sanonnat); const r = three(s[1], s[2]); if (!r) return null;
    return { text: `Miten sanonta jatkuu: ”${s[0]} …”`, ...r, ans: s[1], fact: `${s[0]} ${s[1]}.`, wiki: '' };
  });
  add('tv-kanava', [ARKI, 'Suomi'], 1.5, () => {
    const o = wqRnd(W.tvohjelmat.filter(o => o[2])), opts = shuf(['TV1', 'TV2', 'MTV3', 'Nelonen']);
    return { text: `Millä kanavalla ohjelma ${o[0]} alkoi?`, opts, correct: opts.indexOf(o[2]), ans: o[2], fact: `${o[0]} alkoi kanavalla ${o[2]}${o[1] ? ' vuonna ' + o[1] : ''}.`, wiki: o[0] };
  });
  add('tv-vuosi', [ARKI], 1.2, () => { const o = wqRnd(W.tvohjelmat.filter(o => o[1])); return vuosi(`Minä vuonna ohjelma ${o[0]} alkoi televisiossa?`, o[1], `${o[0]} alkoi vuonna ${o[1]}.`, o[0]); });
  // samalta alalta oleva tuote ei kelpaa harhautukseksi (esimerkiksi Hartwall ja olut)
  const ALAT = [['olut', 'virvoitusjuomat', 'maitotuotteet'], ['K-kaupat', 'hypermarketit', 'ruokakaupat', 'tavaratalot', 'kioskit', 'ruokalähetit'], ['astiat', 'lasiesineet', 'sakset', 'kodintekstiilit', 'Unikko-kuosi'], ['mobiilipelit', 'Angry Birds'], ['kompassit', 'sykemittarit', 'säämittarit']];
  add('merkin tuote', [ARKI], 1.6, () => {
    const m = wqRnd(W.merkit.filter(m => m[2])); return valinta(`Mistä suomalainen merkki ${m[0]} tunnetaan?`, m[2], W.merkit.filter(x => x[2] !== m[2] && !ALAT.some(a => a.includes(m[2]) && a.includes(x[2]))).map(x => x[2]), `${m[0]}: ${m[2]}. Perustettu vuonna ${m[1]}.`, m[0]);
  });
  add('merkin perustaja', [ARKI], 1.2, () => {
    const m = wqRnd(W.merkit.filter(m => m[3])); return valinta(`Kuka perusti yrityksen ${m[0]}?`, m[3], W.merkit.map(x => x[3]).filter(x => x && x !== m[3]), `${m[0]} on vuodelta ${m[1]}. Perustaja on ${m[3]}.`, m[0]);
  });
  add('merkin vuosi', [ARKI], 1.2, () => { const m = wqRnd(W.merkit); return vuosi(`Minä vuonna ${m[0]} perustettiin?`, m[1], `${m[0]} perustettiin vuonna ${m[1]}.`, m[0]); });

  /* ===== PELIT JA STRIIMIT ===== */
  const pelit2 = (min = 60) => wqTop(W.pelit2, min);
  const juuri = s => nz(String(s).split(' ')[0]);
  const HAHMOT = W.pelihahmot.filter(h => !nz(h[0]).includes(nz(h[1])) && !nz(h[1]).includes(nz(h[0])));
  // samat hahmot esiintyvät molemmissa sarjoissa: toinen ei kelpaa harhautukseksi
  const PARIT = [['Super Mario', 'Donkey Kong'], ['Final Fantasy', 'Kingdom Hearts'], ['Halo', 'Gears of War']];
  const eriSarjat = s => W.pelihahmot.filter(x => x[1] !== s && !PARIT.some(p => p.includes(s) && p.includes(x[1])));
  tieto('pelitieto', [PELIT, 'Pelit'], 4, W.tietoPelit);
  add('pelin tekijä', [PELIT, 'Pelit'], 2.5, () => {
    const g = wqRnd(pelit2()); return valinta(`Kuka kehitti pelin ${g[0]}?`, g[1], W.pelit2.filter(x => juuri(x[1]) !== juuri(g[1])).map(x => x[1]), `${g[0]}: ${g[1]}${g[2] ? ', ' + g[2] : ''}.`, g[0], g[3]);
  });
  add('tekijän peli', [PELIT, 'Pelit'], 2, () => {
    const g = wqRnd(pelit2()); return valinta(`Minkä näistä peleistä kehitti ${g[1]}?`, g[0], pelit2().filter(x => juuri(x[1]) !== juuri(g[1])).map(x => x[0]), `${g[0]}: ${g[1]}${g[2] ? ', ' + g[2] : ''}.`, g[0], g[3]);
  });
  add('pelin vuosi', [PELIT, 'Pelit'], 1.6, () => { const g = wqRnd(pelit2().filter(g => g[2] && !hasYearIn(g[0], g[2]))); return vuosi(`Minä vuonna peli ${g[0]} julkaistiin?`, g[2], `${g[0]} (${g[1]}) julkaistiin vuonna ${g[2]}.`, g[0], g[3]); });
  add('pelihahmo', [PELIT, 'Pelit'], 2.5, () => {
    const h = wqRnd(HAHMOT);
    return valinta(`Mistä pelisarjasta hahmo ${h[0]} on tuttu?`, h[1], eriSarjat(h[1]).map(x => x[1]), `${h[0]} on hahmo pelisarjassa ${h[1]}.`, h[0]);
  });
  add('sarjan hahmo', [PELIT, 'Pelit'], 1.5, () => {
    const h = wqRnd(HAHMOT);
    return valinta(`Kuka näistä on hahmo pelisarjassa ${h[1]}?`, h[0], eriSarjat(h[1]).map(x => x[0]), `${h[0]} on hahmo pelisarjassa ${h[1]}.`, h[0]);
  });
  add('konsolin vuosi', [PELIT, 'Pelit'], 1.2, () => { const k = wqRnd(W.konsolit); return vuosi(`Minä vuonna ${k[0]} tuli ensi kertaa myyntiin?`, k[2], `${k[0]} (${k[1]}) julkaistiin vuonna ${k[2]}.`, k[0]); });
  add('studion maa', [PELIT, 'Pelit'], 1.4, () => {
    const s = wqRnd(W.studiot); return valinta(`Mistä maasta pelitalo ${s[0]} on kotoisin?`, s[1], W.studiot.map(x => x[1]).filter(x => x !== s[1]).concat(['Etelä-Korea', 'Italia', 'Norja']), `${s[0]}: ${s[1]}.`, s[0]);
  });

  /* ===== UUDET EUROVIISUT ===== */
  // helpolla kärkisijat ja Suomi, vaikealla kaikki
  const esc = () => W.esc2000.filter(e => e[2] === 'Suomi' || e[1] <= [0, 2, 5, 25][DIFF]);
  const sijaT = e => `${e[3]}: ${e[4]} (${e[2]}, ${e[0]}), sija ${e[1]}.`;
  add('viisun maa', [VIISUT, 'Euroviisut'], 3, () => {
    const e = wqRnd(esc()); return valinta(`Mitä maata ${e[3]} edusti Euroviisuissa ${e[0]} kappaleella ${e[4]}?`, e[2], W.esc2000.filter(x => x[2] !== e[2]).map(x => x[2]), sijaT(e), e[3]);
  });
  add('viisun esittäjä', [VIISUT, 'Euroviisut'], 3, () => {
    const e = wqRnd(esc()), oma = new Set(W.esc2000.filter(x => x[4] === e[4]).map(x => x[3]));
    return valinta(`Kuka esitti Euroviisuissa kappaleen ${e[4]}?`, e[3], W.esc2000.filter(x => !oma.has(x[3]) && Math.abs(x[0] - e[0]) < 9).map(x => x[3]), sijaT(e), e[3]);
  });
  add('viisukappale', [VIISUT, 'Euroviisut'], 2.5, () => {
    const e = wqRnd(esc()); return valinta(`Mikä oli esittäjän ${e[3]} Euroviisukappale vuonna ${e[0]}?`, e[4], W.esc2000.filter(x => x[3] !== e[3] && x[4] !== e[4]).map(x => x[4]), sijaT(e), e[3]);
  });
  add('viisuvoittaja', [VIISUT, 'Euroviisut'], 2, () => {
    const e = wqRnd(W.esc2000.filter(e => e[1] === 1)); return valinta(`Kuka voitti Euroviisut vuonna ${e[0]}?`, e[3], W.esc2000.filter(x => x[3] !== e[3] && Math.abs(x[0] - e[0]) < 5).map(x => x[3]), sijaT(e), e[3]);
  });
  add('viisujen paras', [VIISUT, 'Euroviisut'], 2, () => {
    const y = wqRnd([...new Set(W.esc2000.map(e => e[0]))]), p = shuf(W.esc2000.filter(e => e[0] === y)).slice(0, 4), best = p.slice().sort((a, b) => a[1] - b[1])[0], opts = p.map(e => `${e[3]} (${e[2]})`);
    return { text: `Kuka näistä sijoittui parhaiten Euroviisuissa ${y}?`, opts, correct: p.indexOf(best), ans: opts[p.indexOf(best)], facts: p.slice().sort((a, b) => a[1] - b[1]).map(e => [e[3], `sija ${e[1]}`]), wiki: best[3] };
  });
  add('viisukaupunki', [VIISUT, 'Euroviisut'], 1.5, () => {
    const k = wqRnd(W.escKaupungit); return valinta(`Missä kaupungissa Euroviisut pidettiin vuonna ${k[0]}?`, k[1], W.escKaupungit.map(x => x[1]).filter(x => x !== k[1]), `Euroviisut ${k[0]}: ${k[1]}.`, k[1]);
  });
  const sSija = s => s[3] ? `sija ${s[3]} finaalissa` : 'jäi semifinaaliin';
  add('suomen viisu', [VIISUT, 'Euroviisut', 'Suomi'], 2, () => {
    const s = wqRnd(W.escSuomi); return valinta(`Kuka edusti Suomea Euroviisuissa vuonna ${s[0]}?`, s[1], W.escSuomi.filter(x => x[1] !== s[1]).map(x => x[1]), `${s[1]}: ${s[2]}, ${sSija(s)}.`, s[1]);
  });
  add('suomen viisukappale', [VIISUT, 'Euroviisut', 'Suomi'], 1.8, () => {
    const s = wqRnd(W.escSuomi); return valinta(`Kuka edusti Suomea Euroviisuissa kappaleella ${s[2]}?`, s[1], W.escSuomi.filter(x => x[1] !== s[1]).map(x => x[1]), `${s[1]} (${s[0]}), ${sSija(s)}.`, s[1]);
  });
  add('suomen sija', [VIISUT, 'Euroviisut'], 1, () => {
    const s = wqRnd(W.escSuomi.filter(s => s[3])); return valinta(`Monenneksi ${s[1]} sijoittui Euroviisujen finaalissa ${s[0]}?`, `${s[3]}.`, [1, 2, 4, 6, 8, 11, 14, 17, 19, 21, 23, 25].filter(n => n !== s[3]).map(n => n + '.'), `${s[1]}: ${s[2]}, sija ${s[3]}.`, s[1]);
  });

  /* ===== SUOMEN HISTORIA ===== */
  tieto('historiatieto', [HIST, 'Suomi', 'Historia'], 4, W.tietoHist);
  add('suomihistorian vuosi', [HIST, 'Historia'], 3, () => { const h = wqRnd(W.histvuodet); return vuosi(`Minä vuonna ${h[2]}?`, h[1], `${h[0]}: ${h[1]}.`, h[0]); });
  add('presidentin seuraaja', [HIST], 1, () => {
    const i = Math.floor(Math.random() * (W.presidentit.length - 1)), p = W.presidentit[i], n = W.presidentit[i + 1];
    return valinta(`Kuka oli seuraava Suomen presidentti, kun ${p[0]} jätti tehtävän?`, n[0], W.presidentit.filter(x => x !== p && x !== n).map(x => x[0]), `${n[0]} aloitti presidenttinä vuonna ${n[1]}.`, n[0]);
  });
  add('presidentti vuonna', [HIST], 1.5, () => { // vaihtovuosia ei kysytä: silloin presidenttejä oli kaksi
    const p = wqRnd(W.presidentit.filter(p => p[2] - p[1] >= 2)), y = p[1] + 1 + Math.floor(Math.random() * (p[2] - p[1] - 1));
    return valinta(`Kuka oli Suomen presidentti vuonna ${y}?`, p[0], W.presidentit.filter(x => x !== p).map(x => x[0]), `${p[0]} oli presidenttinä vuosina ${p[1]}–${p[2]}.`, p[0]);
  });
  add('kaupungin vuosi', [HIST, 'Suomen kunnat'], 1.4, () => { const k = wqRnd(W.kaupunkivuodet); return vuosi(`Minä vuonna kaupunki ${k[0]} perustettiin?`, k[1], `${k[0]} perustettiin vuonna ${k[1]}.`, k[0]); });
  add('suurmiehen paikka', [HIST], 1.4, () => {
    const h = wqRnd(W.suurmiehet.filter(h => h[2])); return valinta(`Missä ${h[3]} ${h[0]} syntyi?`, h[2], W.suurmiehet.map(x => x[2]).filter(x => x && x !== h[2]).concat(['Rauma', 'Kajaani', 'Lahti']), `${h[0]} (s. ${h[1]}), syntymäpaikka ${h[2]}.`, h[0], h[4]);
  });
  add('suurmiehen ala', [HIST], 1, () => {
    const h = wqRnd(W.suurmiehet.filter(h => !/koko/.test(h[3]))), A = ['kirjailija', 'säveltäjä', 'arkkitehti', 'juoksija', 'taidemaalari', 'kemisti', 'ministeri', 'laulaja', 'painija'];
    return valinta(`Mistä ${h[0]} tunnetaan parhaiten?`, h[3], A.filter(a => a !== h[3] && !(h[3] === 'runoilija' && a === 'kirjailija')), `${h[0]} (s. ${h[1]}): ${h[3]}.`, h[0], h[4]);
  });

  /* ===== VERTAILUT (myös Järjestä-kierrokseen) ===== */
  const uudetM = [
    ['tv-ohjelma', 'vanhin', [ARKI], () => W.tvohjelmat.filter(o => o[1]), o => o[1], 0, -1, -1, yrF, 4, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä ohjelmista alkoi ${s}?`, c => `Kumpi alkoi ${c}?`, 1],
    ['makeinen', 'vanhin', [ARKI], () => W.makeiset, o => o[1], 0, -1, -1, yrF, 6, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä Fazerin makeisista tuli myyntiin ${s}?`, c => `Kumpi tuli myyntiin ${c}?`, 1],
    ['merkki', 'vanhin', [ARKI], () => W.merkit, o => o[1], 0, -1, -1, yrF, 8, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä suomalaisista merkeistä on ${s}?`, c => `Kumpi on ${c}?`, 1],
    ['peli2', 'vanhin', [PELIT, 'Pelit'], () => pelit2().filter(g => g[2]), g => g[2], 0, 3, -1, yrF, 2, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä videopeleistä on ${s}?`, c => `Kumpi peli on ${c}?`, 1],
    ['konsoli', 'vanhin', [PELIT, 'Pelit'], () => W.konsolit, k => k[2], 0, -1, -1, yrF, 2, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä pelilaitteista on ${s}?`, c => `Kumpi on ${c}?`, 1],
    ['viisuvuosi', 'vanhin', [VIISUT, 'Euroviisut'], () => esc().filter(e => e[1] <= 3 || e[2] === 'Suomi').map(e => [`${e[4]} (${e[3]})`, e[0], e[3]]), e => e[1], 0, -1, -1, yrF, 2, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä Euroviisukappaleista on ${s}?`, c => `Kumpi on ${c}?`, 1],
    ['suomihistoria', 'vanhin', [HIST, 'Suomi'], () => { const y = wqRnd(W.histvuodet)[1]; return W.histvuodet.filter(h => Math.abs(h[1] - y) <= 45); }, h => h[1], 0, -1, -1, yrF, 5, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä tapahtui ${s}?`, c => `Kumpi tapahtui ${c}?`, 1],
    ['kaupunki-ikä', 'vanhin', [HIST, 'Suomen kunnat'], () => W.kaupunkivuodet, k => k[1], 0, -1, -1, yrF, 8, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä kaupungeista perustettiin ${s}?`, c => `Kumpi perustettiin ${c}?`, 1],
  ];
  M.push(...uudetM); uudetM.forEach(lisaaVrt);

  // Vuosilukuarvaukset uusiin aiheisiin: [kysymys, vuosi, artikkeli, qid, tieto]
  LISAVUODET.push(
    [ARKI, () => [...W.tvohjelmat.filter(o => o[1]).map(o => [`Minä vuonna ohjelma ${o[0]} alkoi televisiossa?`, o[1], o[0], '', `${o[0]} alkoi vuonna ${o[1]}.`]), ...W.merkit.map(m => [`Minä vuonna ${m[0]} perustettiin?`, m[1], m[0], '', `${m[0]} perustettiin ${m[1]}.`])]],
    [PELIT, () => [...pelit2().filter(g => g[2] && !hasYearIn(g[0], g[2])).map(g => [`Minä vuonna peli ${g[0]} julkaistiin?`, g[2], g[0], g[3], `${g[0]} julkaistiin ${g[2]}.`]), ...W.konsolit.map(k => [`Minä vuonna ${k[0]} tuli ensi kertaa myyntiin?`, k[2], k[0], '', `${k[0]} julkaistiin ${k[2]}.`])]],
    [VIISUT, () => [...W.esc2000.filter(e => e[1] === 1).map(e => [`Minä vuonna ${e[3]} voitti Euroviisut kappaleella ${e[4]}?`, e[0], e[3], '', sijaT(e)]), ...W.escSuomi.map(s => [`Minä vuonna ${s[1]} edusti Suomea Euroviisuissa?`, s[0], s[1], '', `${s[1]}: ${s[2]}, ${s[0]}.`])]],
    [HIST, () => W.histvuodet.map(h => [`Minä vuonna ${h[2]}?`, h[1], h[0], '', `${h[0]}: ${h[1]}.`])]);

  /* ===== ERIKOISKIERROKSET SEURAAVAT AIHETTA ===== */
  const merkitse = (L, aiheet) => aiheet.forEach((t, i) => { if (L[i]) L[i].t = t; });
  const lisaa = (L, t, f) => { f.t = t; L.push(f); };
  merkitse(CLAIMS, [['Maantiede', 'Liput ja vaakunat'], ['Elokuvat'], ['Kirjat', 'Kulttuuri'], ['Tiede'], ['Musiikki'], ['Maantiede'], ['Keksinnöt', 'Tiede'], ['Historia', 'Kulttuuri'], ['Euroviisut', 'Musiikki'], ['Suomi', 'Suomen kunnat'], ['Autot'], ['Ihmiskeho']]);
  // väite ja sen valheellinen versio: oikea kohde ja saman pankin toisen rivin arvo
  const pari = (rivi, muut, kohta, lause) => { const o = rivi && wqRnd(muut.filter(x => x[kohta] && x[kohta] !== rivi[kohta])); return o && [lause(rivi, rivi[kohta]), lause(rivi, o[kohta])]; };
  const vuosiPari = (y, lause) => { let v = y + wqRnd([-1, 1]) * (3 + Math.floor(Math.random() * 6)); if (v > 2026) v = y - 5; return [lause(y), lause(v)]; };
  lisaa(CLAIMS, [ARKI, 'Suomi'], () => { const s = wqRnd(W.sanonnat); return [`Sanonta kuuluu: ${s[0]} ${s[1]}.`, `Sanonta kuuluu: ${s[0]} ${wqRnd(s[2])}.`]; });
  lisaa(CLAIMS, [ARKI, 'Suomi'], () => pari(wqRnd(W.tvohjelmat.filter(o => o[2])), W.tvohjelmat, 2, (o, v) => `${o[0]} alkoi kanavalla ${v}.`));
  lisaa(CLAIMS, [ARKI], () => pari(wqRnd(W.merkit.filter(m => m[3])), W.merkit, 3, (m, v) => `Yrityksen ${m[0]} perusti ${v}.`));
  lisaa(CLAIMS, [PELIT, 'Pelit'], () => { const g = wqRnd(pelit2()); return pari(g, W.pelit2.filter(x => juuri(x[1]) !== juuri(g[1])), 1, (x, v) => `Pelin ${x[0]} kehitti ${v}.`); });
  lisaa(CLAIMS, [PELIT, 'Pelit'], () => { const s = wqRnd(HAHMOT); return pari(s, eriSarjat(s[1]), 1, (h, v) => `Hahmo ${h[0]} on pelisarjasta ${v}.`); });
  lisaa(CLAIMS, [PELIT, 'Pelit'], () => { const k = wqRnd(W.konsolit); return vuosiPari(k[2], v => `${k[0]} tuli myyntiin vuonna ${v}.`); });
  lisaa(CLAIMS, [VIISUT, 'Euroviisut'], () => pari(wqRnd(esc()), W.esc2000, 2, (e, v) => `${e[3]} edusti vuonna ${e[0]} maata ${v}.`));
  lisaa(CLAIMS, [VIISUT, 'Euroviisut'], () => pari(wqRnd(W.escKaupungit), W.escKaupungit, 1, (k, v) => `Vuoden ${k[0]} Euroviisukaupunki oli ${v}.`));
  lisaa(CLAIMS, [HIST, 'Historia', 'Suomi'], () => { const h = wqRnd(W.histvuodet); return vuosiPari(h[1], v => `Vuonna ${v} ${h[2]}.`); });
  lisaa(CLAIMS, [HIST], () => { const p = wqRnd(W.suurmiehet.filter(h => h[2])); return pari(p, W.suurmiehet, 2, (h, v) => `Syntymäpaikka: ${h[0]}, ${v}.`); });
  lisaa(CLAIMS, ['Urheilu'], () => { const s = wqRnd(wqTop(W.seurat, 80).filter(s => s[2] && !nz(s[0]).includes(nz(s[2]).slice(0, 4)))); return pari(s, wqTop(W.seurat, 80), 1, (x, v) => `Seuran ${x[0]} kotimaa on ${v}.`); });
  lisaa(CLAIMS, ['Eläimet'], () => pari(wqRnd(wqTop(W.elaimet, 80).filter(e => e[2])), W.elaimet, 2, (e, v) => `${cap(e[0])} on ${v}.`));
  lisaa(CLAIMS, ['Ruoka ja juoma'], () => pari(wqRnd(W.ruoat.filter(r => r[1] && !JUOTAVA.test(r[0]))), W.ruoat, 1, (r, v) => `Ruoan ${r[0]} kotimaa on ${v}.`));
  lisaa(CLAIMS, ['Avaruus'], () => { const m = wqRnd(wqTop(W.avaruuslennot, 60).filter(m => !digits(m[0]))); return vuosiPari(m[1], v => `Avaruuslento ${m[0]} laukaistiin vuonna ${v}.`); });
  lisaa(CLAIMS, ['Kuninkaalliset ja presidentit'], () => { const k = wqRnd(wqTop(W.kuninkaalliset.filter(k => k[1] > 1500), 60)); return vuosiPari(k[1], v => `${k[0]} syntyi vuonna ${v}.`); });

  merkitse(GROUPS, [['Maantiede'], ['Elokuvat'], ['Kirjat', 'Kulttuuri'], ['Musiikki'], ['Suomi', 'Suomen kunnat'], ['Urheilu'], ['Ruoka ja juoma'], ['Autot'], ['Eläimet']]);
  const ryhmat = (rivit, avain, nimi) => { const by = {}; rivit.forEach(r => { const L = (by[r[avain]] ??= []); if (!L.includes(r[nimi])) L.push(r[nimi]); }); return by; };
  lisaa(GROUPS, [PELIT, 'Pelit'], () => ['studio', ryhmat(W.pelit2, 1, 0), x => `Kehittäjä on ${x}`]);
  lisaa(GROUPS, [PELIT, 'Pelit'], () => ['pelisarja', ryhmat(W.pelihahmot, 1, 0), x => `Hahmot ovat pelisarjasta ${x}`]);
  lisaa(GROUPS, [VIISUT, 'Euroviisut'], () => ['viisumaa', ryhmat(W.esc2000, 2, 3), x => `Euroviisuissa edustettu maa on ${x}`]);
  lisaa(GROUPS, [ARKI], () => ['kanava', ryhmat(W.tvohjelmat.filter(o => o[2]), 2, 0), x => `Ohjelmat alkoivat kanavalla ${x}`]);

  merkitse(LUVUT, [['Kulttuuri', 'Historia', 'Maantiede'], ['Maantiede'], ['Maantiede'], ['Suomi', 'Suomen kunnat'], ['Maantiede', 'Liput ja vaakunat'], ['Maantiede'], ['Autot'], ['Tiede'], ['Avaruus']]);
  lisaa(LUVUT, ['Ihmiskeho'], () => { const k = wqRnd(W.kehonumerot); return [k[0], k[1], k[2], k[3], '', '']; });
  lisaa(LUVUT, ['Kielet'], () => { const k = wqRnd(wqTop(W.kielet.filter(k => k[1] > 2), 30)); return [`Kuinka monta miljoonaa puhujaa on kielellä ${k[0]}?`, k[1] < 10 ? k[1] : Math.round(k[1]), 'milj.', k[0], k[5], '']; });

  merkitse(ARTIKKELIT, [Object.keys(KUKA).filter(t => t !== 'Elokuvat' && t !== 'Maantiede'), ['Maantiede', 'Liput ja vaakunat'], ['Elokuvat'], ['Musiikki'], ['Maantiede']]);
  lisaa(ARTIKKELIT, [PELIT, 'Pelit'], () => { const g = wqRnd(W.pelit2.filter(g => g[4] >= 45)); return [g[0], [], [`Videopeli${g[2] ? ' vuodelta ' + g[2] : ''}.`, `Kehittäjä: ${g[1]}.`], g[3], '']; });

  merkitse(LAHDOT, [['Eläimet'], ['Keksinnöt', 'Tiede'], ['Elokuvat'], ['Suomi', HIST], ['Ruoka ja juoma'], ['Maantiede']]);
  for (const [t, f] of [[['Musiikki', 'Euroviisut'], () => wqTop(W.bandit, 60)], [['Kirjat', 'Kulttuuri'], () => wqTop(W.kirjat, 60)], [['Autot'], () => W.automerkit], [['Kielet'], () => wqTop(W.kielet, 40)], [['Suomen kunnat'], () => W.kunnat.slice(0, 80)], [['Avaruus'], () => wqTop(W.avaruuslennot, 40)], [['Kuninkaalliset ja presidentit'], () => wqTop(W.kuninkaalliset, 60)], [['Urheilu', 'Historia'], t => people(KUKA[t], 60)], [[PELIT, 'Pelit'], () => W.pelit2.filter(g => g[4] >= 45)], [[ARKI], () => W.syritykset.slice(0, 40)]]) lisaa(LAHDOT, t, f);
}
