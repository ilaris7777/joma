/* Wiki-visa: kysymysgeneraattori, kysymykset-2.js. Faktat: data/wiki/*.js. */
  /* ===== MUSIIKKI ===== */
  // samannimisen albumin muut tekijät (Greatest Hits, Live) eivät ole vääriä vaihtoehtoja
  const muutTekijat = (P, a, i = 1) => P.filter(x => nz(x[0]) === nz(a[0])).map(x => x[i]);
  add('albumi', ['Musiikki'], 2.5, () => {
    const a = wqRnd(wqTop(W.albumit, 60).filter(a => nz(a[0]) !== nz(a[1])));
    const r = three(a[1], [...new Set(W.albumit.map(x => x[1]))], muutTekijat(W.albumit, a)); if (!r) return null;
    return { text: `Kenen albumi on ${a[0]}${a[2] ? ' (' + a[2] + ')' : ''}?`, ...r, ans: a[1], fact: `${a[0]} on artistin ${a[1]} albumi${a[2] ? ' vuodelta ' + a[2] : ''}.`, q: a[4], wiki: a[0] };
  });
  add('albumi vuosi', ['Musiikki'], 1, () => {
    const a = wqRnd(wqTop(W.albumit, 60).filter(a => a[2] && !hasYearIn(a[0], a[2])));
    const r = years(a[2], 5); if (!r) return null;
    return { text: `Minä vuonna ilmestyi artistin ${a[1]} albumi ${a[0]}?`, ...r, ans: String(a[2]), y: a[2], fact: `${a[0]} ilmestyi vuonna ${a[2]}.`, q: a[4], wiki: a[0] };
  });
  add('bändi vuosi', ['Musiikki'], 1.5, () => {
    const b = wqRnd(wqTop(W.bandit, 60).filter(b => b[1] && b[1] > 1940 && !hasYearIn(b[0], b[1])));
    const r = years(b[1], 6); if (!r) return null;
    return { text: `Minä vuonna yhtye ${b[0]} perustettiin?`, ...r, ans: String(b[1]), y: b[1], fact: `${b[0]} perustettiin vuonna ${b[1]}${b[2] ? ' (' + b[2] + ')' : ''}.`, q: b[5], wiki: b[0], img2: img(b[4]) };
  });
  add('bändi maa', ['Musiikki'], 1.5, () => {
    const b = wqRnd(wqTop(W.bandit, 60).filter(b => b[2]));
    const r = three(b[2], ['Yhdysvallat', 'Iso-Britannia', 'Ruotsi', 'Saksa', 'Kanada', 'Australia', 'Irlanti', 'Norja', 'Ranska', 'Alankomaat', 'Suomi', 'Islanti', 'Tanska'].filter(x => x !== b[2])); if (!r) return null;
    return { text: `Mistä maasta yhtye ${b[0]} on kotoisin?`, ...r, ans: b[2], fact: `${b[0]}, kotimaa ${b[2]}.`, q: b[5], wiki: b[0], img2: img(b[4]) };
  });
  add('euroviisut', ['Musiikki'], 2, () => {
    const e = wqRnd(W.euroviisut.filter(e => e[0] >= [0, 1998, 1975, 1956][DIFF]));
    const r = three(e[1], W.euroviisut.filter(x => x !== e && Math.abs(x[0] - e[0]) <= 12).map(x => x[1])); if (!r) return null;
    return { text: `Kuka voitti Euroviisut vuonna ${e[0]}?`, ...r, ans: e[1], fact: `${e[1]}${e[3] ? ' (' + e[3] + ')' : ''} voitti Euroviisut ${e[0]}${e[2] ? ' kappaleella ' + e[2] : ''}.`, wiki: e[1] };
  });
  add('euroviisumaa', ['Musiikki'], 1, () => {
    const e = wqRnd(W.euroviisut.filter(e => e[3] && e[0] >= [0, 1998, 1975, 1956][DIFF]));
    const r = three(e[3], [...new Set(W.euroviisut.map(x => x[3]).filter(Boolean))].concat(['Ruotsi', 'Norja', 'Italia', 'Saksa', 'Ukraina', 'Kreikka', 'Espanja'])); if (!r) return null;
    return { text: `Mikä maa voitti Euroviisut vuonna ${e[0]}?`, ...r, ans: e[3], fact: `${e[1]} (${e[3]}) voitti Euroviisut ${e[0]}${e[2] ? ' kappaleella ' + e[2] : ''}.`, wiki: e[1] };
  });

  /* ===== ELOKUVAT ===== */
  const films = () => wqTop(W.elokuvat, 60);
  add('ohjaaja', ['Elokuvat'], 3, () => {
    const f = wqRnd(films().filter(f => f[2].length));
    const r = three(f[2][0], W.elokuvat.filter(x => Math.abs(x[1] - f[1]) <= 15).flatMap(x => x[2]), f[2].concat(muutTekijat(W.elokuvat, f, 2).flat())); if (!r) return null; // myös saman nimisen elokuvan toinen ohjaaja pois
    return { text: `Kuka ohjasi elokuvan ${f[0]} (${f[1]})?`, ...r, ans: f[2][0], fact: `${f[0]} (${f[1]}): ohjaus ${f[2].join(' ja ')}.`, q: f[5], wiki: f[0] };
  });
  // samanniminen uusi tai vanha versio on olemassa: ohjaaja kertoo, kumpaa kysytään
  const VERSIOT = new Set(['Titanic', 'Leijonakuningas', 'Dumbo', 'Aladdin', 'Tuhkimo', 'Kaunotar ja hirviö', 'Kaunotar ja Kulkuri', 'Pinocchio', 'Viidakkokirja', 'Mulan', 'Ben-Hur', 'Muumio', 'Dyyni', 'Nosferatu', 'Se', 'King Kong', 'RoboCop', 'West Side Story', 'Prinsessa Ruusunen']);
  const elokuva = f => f[0] + (VERSIOT.has(f[0]) && f[2][0] ? ` (ohjaus ${f[2][0]})` : '');
  add('elokuva vuosi', ['Elokuvat'], 2, () => {
    const f = wqRnd(films().filter(f => !hasYearIn(f[0], f[1]) && !digits(f[0])));
    const r = years(f[1], 5); if (!r) return null;
    return { text: `Minä vuonna elokuva ${elokuva(f)} sai ensi-iltansa?`, ...r, ans: String(f[1]), y: f[1], fact: `${f[0]} sai ensi-iltansa vuonna ${f[1]}${f[2][0] ? ', ohjaajana ' + f[2][0] : ''}.`, q: f[5], wiki: f[0] };
  });
  add('vanhin elokuva', ['Elokuvat'], 1.2, () => {
    for (let k = 0; k < 40; k++) {
      const p = shuf(films()).slice(0, 3); const y = p.map(f => f[1]).sort((a, b) => a - b);
      if (y[1] - y[0] < 2 || y[2] - y[1] < 2 || y[2] - y[0] > 25) continue;
      const best = p.slice().sort((a, b) => a[1] - b[1])[0], opts = p.map(f => f[0]);
      return { text: 'Mikä näistä elokuvista on vanhin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(f => [f[0], String(f[1])]), q: best[5], wiki: best[0] };
    }
    return null;
  });
  add('elokuvan maa', ['Elokuvat'], .8, () => {
    const f = wqRnd(films().filter(f => f[3] && f[3] !== 'Yhdysvallat'));
    const r = three(f[3], ['Yhdysvallat', 'Iso-Britannia', 'Ranska', 'Italia', 'Japani', 'Saksa', 'Espanja', 'Etelä-Korea', 'Kanada', 'Intia', 'Ruotsi', 'Meksiko']); if (!r) return null;
    return { text: `Minkä maan tuotantoa elokuva ${f[0]} (${f[1]}) on?`, ...r, ans: f[3], fact: `${f[0]} (${f[1]}), tuotantomaa ${f[3]}.`, q: f[5], wiki: f[0] };
  });

  /* ===== URHEILU ===== */
  add('olympiakaupunki', ['Urheilu', 'Historia'], 2, () => {
    const o = wqRnd(W.olympialaiset.filter(o => o[0] >= [0, 1960, 1920, 1896][DIFF]));
    const r = three(o[2], W.olympialaiset.filter(x => x[1] === o[1] && x[2] !== o[2]).map(x => x[2])); if (!r) return null;
    const kind = o[1] === 'k' ? 'kesäolympialaiset' : 'talviolympialaiset';
    return { text: `Missä kaupungissa pidettiin ${kind} vuonna ${o[0]}?`, ...r, ans: o[2], fact: `${cap(kind)} ${o[0]}: ${o[2]}${o[3] ? ' (' + o[3] + ')' : ''}.`, wiki: o[2] };
  });
  add('olympiavuosi', ['Urheilu'], 1, () => {
    const o = wqRnd(W.olympialaiset.filter(o => o[0] >= [0, 1952, 1920, 1896][DIFF] && W.olympialaiset.filter(x => x[2] === o[2] && x[1] === o[1]).length === 1));
    const same = W.olympialaiset.filter(x => x[1] === o[1] && x !== o).map(x => x[0]);
    const r = three(String(o[0]), shuf(same).filter(y => Math.abs(y - o[0]) <= 16).map(String)); if (!r) return null;
    const kind = o[1] === 'k' ? 'kesäolympialaisia' : 'talviolympialaisia';
    return { text: `Minä vuonna ${o[2]} isännöi ${kind}?`, ...r, ans: String(o[0]), fact: `${o[2]} isännöi ${kind} vuonna ${o[0]}.`, wiki: o[2] };
  });
  add('jalkapallo mm', ['Urheilu'], 1.5, () => {
    const e = wqRnd(W.jalkapallomm.filter(e => e[0] >= [0, 1970, 1950, 1930][DIFF]));
    const r = three(e[1], [...new Set(W.jalkapallomm.map(x => x[1]))].concat(['Alankomaat', 'Portugali', 'Belgia', 'Kroatia']).filter(x => x !== (e[0] >= 1950 && e[0] <= 1990 ? 'Saksa' : 'Länsi-Saksa') && !(e[0] < 1994 && x === 'Kroatia'))); if (!r) return null;
    return { text: `Mikä maa voitti jalkapallon miesten MM-kisat vuonna ${e[0]}?`, ...r, ans: e[1], fact: `${e[1]} voitti jalkapallon MM-kisat ${e[0]}${e[2] ? '. Isäntä: ' + e[2] : ''}.`, wiki: 'Jalkapallon maailmanmestaruuskilpailut ' + e[0] };
  });
  add('jääkiekko mm', ['Urheilu', 'Suomi'], 1.5, () => {
    const e = wqRnd(W.jaakiekkomm.filter(e => e[0] >= [0, 1990, 1970, 1920][DIFF]));
    const r = three(e[1], ['Suomi', 'Ruotsi', 'Kanada', 'Yhdysvallat', 'Sveitsi', ...(e[0] > 1992 ? ['Venäjä', 'Tšekki', 'Slovakia', 'Saksa'] : ['Neuvostoliitto', 'Tšekkoslovakia', 'Länsi-Saksa', 'Itä-Saksa'])].filter(x => x !== e[1])); if (!r) return null;
    return { text: `Mikä maa voitti jääkiekon miesten MM-kullan vuonna ${e[0]}?`, ...r, ans: e[1], fact: `${e[1]} voitti jääkiekon MM-kullan ${e[0]}${e[2] ? '. Kisojen isäntä: ' + e[2] : ''}.`, wiki: 'Jääkiekon maailmanmestaruuskilpailut ' + e[0] };
  });
  add('seuran kaupunki', ['Urheilu'], 2, () => {
    const s = wqRnd(wqTop(W.seurat, 80).filter(s => s[2] && !nz(s[0]).includes(nz(s[2]).slice(0, 4))));
    const r = three(s[2], W.seurat.filter(x => x[1] === s[1] && x[2] && x[2] !== s[2]).map(x => x[2])); if (!r) return null;
    return { text: `Missä kaupungissa seura ${s[0]} on kotoisin?`, ...r, ans: s[2], fact: `${s[0]}: ${s[2]} (${s[1]}).`, q: s[6], wiki: s[0] };
  });
  add('seuran maa', ['Urheilu'], 1, () => {
    const s = wqRnd(wqTop(W.seurat, 80).filter(s => !nz(s[0]).includes(nz(s[1]).slice(0, 4))));
    const r = three(s[1], ['Espanja', 'Italia', 'Saksa', 'Ranska', 'Iso-Britannia', 'Alankomaat', 'Portugali', 'Turkki', 'Yhdysvallat', 'Kanada', 'Venäjä', 'Brasilia', 'Argentiina', 'Kreikka']); if (!r) return null;
    return { text: `Mistä maasta seura ${s[0]} on?`, ...r, ans: s[1], fact: `${s[0]}: ${s[2] ? s[2] + ', ' : ''}${s[1]}.`, q: s[6], wiki: s[0] };
  });
  add('seura vuosi', ['Urheilu'], .8, () => {
    const s = wqRnd(wqTop(W.seurat, 80).filter(s => s[3] && !hasYearIn(s[0], s[3])));
    const r = years(s[3], 10); if (!r) return null;
    return { text: `Minä vuonna seura ${s[0]} perustettiin?`, ...r, ans: String(s[3]), y: s[3], fact: `${s[0]} perustettiin vuonna ${s[3]}.`, q: s[6], wiki: s[0] };
  });

  /* ===== HISTORIA ===== */
  add('tapahtuma vuosi', ['Historia'], 3, () => {
    const t = wqRnd(wqTop(W.tapahtumat, 50).filter(t => !digits(t[0])));
    const r = years(t[1]); if (!r) return null;
    return { text: `Minä vuonna tämä alkoi: ${t[0]}?`, ...r, ans: ys(t[1]), y: t[1], fact: piste(`${t[0]}: ${ys(t[1])}${t[2] && t[2] !== t[1] ? '–' + ys(t[2]) : ''}.`), q: t[4], wiki: t[0] };
  });
  add('ensin tapahtui', ['Historia'], 1.5, () => {
    for (let k = 0; k < 40; k++) {
      const p = shuf(wqTop(W.tapahtumat, 60).filter(t => !digits(t[0]))).slice(0, 3); const y = p.map(t => t[1]).sort((a, b) => a - b);
      if (y[1] - y[0] < 3 || y[2] - y[1] < 3 || y[2] - y[0] > 300) continue;
      const best = p.slice().sort((a, b) => a[1] - b[1])[0], opts = p.map(t => t[0]);
      return { text: 'Mikä näistä alkoi ensimmäisenä?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(t => [t[0], ys(t[1])]), q: best[4], wiki: best[0] };
    }
    return null;
  });
  add('johtaja', ['Historia'], 2.5, () => {
    const offs = ['Yhdysvaltain presidentti', 'Yhdistyneen kuningaskunnan pääministeri', 'Ranskan tasavallan presidentti', 'paavi', 'Venäjän presidentti', 'Saksan liittokansleri', 'Ruotsin pääministeri', 'Kanadan pääministeri'];
    const off = wqRnd(DIFF === 1 ? offs.slice(0, 2) : offs);
    const v = virassa(off, [0, 1960, 1930, 1800][DIFF], 35); if (!v) return null; const { l, y, r } = v;
    const ttl = { 'Yhdistyneen kuningaskunnan pääministeri': 'Ison-Britannian pääministeri', 'Ranskan tasavallan presidentti': 'Ranskan presidentti' }[off] || off;
    return { text: `Kuka oli ${ttl} vuonna ${y}?`, ...r, ans: l[1], fact: `${l[1]}: ${ttl} ${kausi(l)}.`, wiki: l[1] };
  });
  add('yritys vuosi', ['Historia', 'Tiede'], 1.5, () => {
    const c = wqRnd(wqTop(W.yritykset, 60).filter(c => c[1] && !hasYearIn(c[0], c[1])));
    const r = years(c[1]); if (!r) return null;
    return { text: `Minä vuonna ${c[0]} perustettiin?`, ...r, ans: String(c[1]), y: c[1], fact: `${c[0]} perustettiin vuonna ${c[1]}${c[2] ? ' (' + c[2] + ')' : ''}${c[3] ? '. Perustaja: ' + c[3] : ''}.`, q: c[5], wiki: c[0] };
  });
  add('yritys maa', ['Tiede', 'Maantiede'], 1, () => {
    const c = wqRnd(wqTop(W.yritykset, 80).filter(c => c[2] && !nz(c[0]).includes(nz(c[2]).slice(0, 4))));
    const r = three(c[2], ['Yhdysvallat', 'Japani', 'Saksa', 'Iso-Britannia', 'Ranska', 'Etelä-Korea', 'Kiina', 'Ruotsi', 'Italia', 'Sveitsi', 'Alankomaat', 'Suomi', 'Kanada'].filter(x => x !== c[2])); if (!r) return null;
    return { text: `Mistä maasta yritys ${c[0]} on lähtöisin?`, ...r, ans: c[2], fact: `${c[0]}: ${c[2]}${c[1] ? ', perustettu ' + c[1] : ''}.`, q: c[5], wiki: c[0] };
  });

  /* ===== ELÄIMET ===== */
  const animals = () => wqTop(W.elaimet, 60);
  add('eläinkuva', ['Eläimet'], 3.5, () => {
    const a = wqRnd(animals().filter(a => a[3]));
    const pool = W.elaimet.filter(x => x !== a && x[2] === a[2]);
    const r = three(a[0], (pool.filter(x => x[4] && x[4] === a[4]).length >= 2 && Math.random() < .6 ? pool.filter(x => x[4] === a[4]) : pool).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä eläin kuvassa on?', ...r, ans: a[0], img: img(a[3]), fact: `${cap(a[0])} (${a[1]}) on ${a[2]}.`, q: a[6], wiki: a[0] };
  });
  add('eläinryhmä', ['Eläimet'], 2, () => {
    const a = wqRnd(animals());
    const r = three(cap(a[2]), ['Nisäkäs', 'Lintu', 'Matelija', 'Kala', 'Sammakkoeläin', 'Hyönteinen'].filter(x => x !== cap(a[2]))); if (!r) return null;
    return { text: `Mihin ryhmään ${a[0]} kuuluu?`, ...r, ans: cap(a[2]), fact: `${cap(a[0])} (${a[1]}) on ${a[2]}.`, q: a[6], wiki: a[0], img2: img(a[3]) };
  });
  add('tieteellinen nimi', ['Eläimet', 'Tiede'], 1.2, () => {
    const a = wqRnd(animals().filter(a => a[1] && a[1].includes(' ')));
    const g = a[1].split(' ')[0];
    const same = W.elaimet.filter(x => x !== a && x[1].startsWith(g + ' ')).map(x => x[1]);
    const r = three(a[1], (same.length >= 2 ? same : W.elaimet.filter(x => x[2] === a[2]).map(x => x[1])).filter(s => s !== a[1])); if (!r) return null;
    return { text: `Mikä näistä on ${a[0]} tieteelliseltä nimeltään?`, ...r, ans: a[1], fact: `${cap(a[0])} = ${a[1]}.`, q: a[6], wiki: a[0], img2: img(a[3]) };
  });

  /* ===== TIEDE ===== */
  const ELS = () => W.alkuaineet.slice(0, [0, 36, 60, 118][DIFF]);
  add('kemiallinen merkki', ['Tiede'], 2.5, () => {
    const e = wqRnd(ELS().filter(e => nz(e[1]) !== nz(e[0]).slice(0, e[1].length)));
    const r = three(e[0], W.alkuaineet.filter(x => x !== e && (x[1][0] === e[1][0] || x[0][0] === e[1][0].toLowerCase())).map(x => x[0]).concat(ELS().map(x => x[0]))); if (!r) return null;
    return { text: `Minkä alkuaineen kemiallinen merkki on ${e[1]}?`, ...r, ans: e[0], fact: `${e[1]} = ${e[0]}, järjestysluku ${e[2]}.`, q: e[5], wiki: e[0] };
  });
  add('merkki', ['Tiede'], 1.5, () => {
    const e = wqRnd(ELS());
    const r = three(e[1], W.alkuaineet.filter(x => x !== e && (x[1][0] === e[1][0] || x[0][0] === e[0][0])).map(x => x[1]).concat([e[0].slice(0, 2).replace(/^./, c => c.toUpperCase()), e[0][0].toUpperCase() + e[0].slice(-1)])); if (!r) return null;
    return { text: `Mikä on alkuaineen ${e[0]} kemiallinen merkki?`, ...r, ans: e[1], fact: `${cap(e[0])}: ${e[1]}, järjestysluku ${e[2]}.`, q: e[5], wiki: e[0] };
  });
  add('järjestysluku', ['Tiede'], 1, () => {
    const p = shuf(ELS()).slice(0, 4); if (new Set(p.map(e => e[2])).size < 4) return null;
    const best = p.slice().sort((a, b) => a[2] - b[2])[0], opts = p.map(e => e[0]);
    return { text: 'Millä näistä alkuaineista on pienin järjestysluku (kevyin atomi)?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(e => [e[0], 'nro ' + e[2]]), q: best[5], wiki: best[0] };
  });
  add('keksijä', ['Tiede', 'Historia'], 2, () => {
    const k = wqRnd(wqTop(W.keksinnot, 60));
    const r = three(k[1], W.keksinnot.filter(x => x[1] !== k[1] && (!k[2] || !x[2] || Math.abs(x[2] - k[2]) < 120)).map(x => x[1])); if (!r) return null;
    return { text: `${cap(k[0])}: kuka on keksijä tai löytäjä?`, ...r, ans: k[1], fact: `${cap(k[0])}: ${k[1]}${k[2] ? ', ' + ys(k[2]) : ''}.`, q: k[4], wiki: k[0] };
  });
  add('löytövuosi', ['Tiede'], .8, () => {
    const e = wqRnd(ELS().filter(e => e[4] && e[4] > 1600));
    const r = years(e[4], 25); if (!r) return null;
    return { text: `Minä vuonna alkuaine ${e[0]} löydettiin?`, ...r, ans: String(e[4]), y: e[4], fact: `${cap(e[0])} (${e[1]}) löydettiin ${e[4]}${e[3] ? ', löytäjä ' + e[3] : ''}.`, q: e[5], wiki: e[0] };
  });

  /* ===== KULTTUURI ===== */
  add('kirjailija', ['Kulttuuri'], 3, () => {
    const b = wqRnd(wqTop(W.kirjat, 60));
    const r = three(b[1], W.kirjat.filter(x => x[1] !== b[1] && Math.abs(x[2] - b[2]) < 80).map(x => x[1]), muutTekijat(W.kirjat, b)); if (!r) return null;
    return { text: `Kuka kirjoitti teoksen ${b[0]}?`, ...r, ans: b[1], fact: `${b[0]} (${ys(b[2])}), kirjoittaja ${b[1]}.`, q: b[4], wiki: b[0] };
  });
  add('kirja vuosi', ['Kulttuuri'], 1, () => {
    const b = wqRnd(wqTop(W.kirjat, 60).filter(b => b[2] > 1500 && !hasYearIn(b[0], b[2]) && !digits(b[0])));
    const r = years(b[2], 12); if (!r) return null;
    return { text: `Minä vuonna ilmestyi teos ${b[0]} (${b[1]})?`, ...r, ans: String(b[2]), y: b[2], fact: `${b[0]} ilmestyi ${b[2]}.`, q: b[4], wiki: b[0] };
  });
  add('maalaus', ['Kulttuuri'], 2.5, () => {
    if (!W.maalaukset.length) return null;
    const m = wqRnd(wqTop(W.maalaukset, 40).filter(m => !nz(m[0]).includes(nz(m[1].split(' ').pop())))); // Rembrandt: Omakuva
    const r = three(m[1], W.maalaukset.filter(x => x[1] !== m[1]).map(x => x[1])); if (!r) return null;
    return { text: 'Kuka maalasi tämän teoksen?', sub: m[0], ...r, ans: m[1], img: img(m[2]), fact: `${m[0]}, maalari ${m[1]}.`, q: m[4], wiki: m[0] };
  });
  add('säveltäjä', ['Kulttuuri', 'Musiikki'], .8, () => {
    const p = wqRnd(people(p => onAmm(p, 'säveltäjä') && p[1] < 1900 && varmaSynty(p), 40));
    const r = years(p[1], 30); if (!r) return null;
    return { text: `Minä vuonna säveltäjä ${p[0]} syntyi?`, ...r, ans: String(p[1]), y: p[1], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });

  /* ===== UUDET AIHEET (Ilari 2026-12-18) ===== */
  // olemassa olevat tyypit myös uusiin aiheisiin
  const TAG = { 'keksijä': ['Keksinnöt'], 'vrt keksintö': ['Keksinnöt'], 'kumpi keksintö': ['Keksinnöt'], 'lippu': ['Liput ja vaakunat'], 'kirjailija': ['Kirjat'], 'kirja vuosi': ['Kirjat'],
    'euroviisut': ['Euroviisut'], 'euroviisumaa': ['Euroviisut'], 'johtaja': ['Kuninkaalliset ja presidentit'], 'presidentti': ['Kuninkaalliset ja presidentit'], 'pääministeri': ['Kuninkaalliset ja presidentit'], 'maakunta': ['Suomen kunnat'],
    'löytövuosi': ['Keksinnöt'], 'vrt alkuaine': ['Keksinnöt'], 'kumpi alkuaine': ['Keksinnöt'] };
  const tagNow = () => { for (const t of T) if (TAG[t.id]) for (const x of TAG[t.id]) if (!t.topics.includes(x)) t.topics.push(x); };
  // Keksinnöt
  add('keksintö vuosi', ['Keksinnöt'], 2, () => {
    const k = wqRnd(wqTop(W.keksinnot.filter(k => k[2] > 1400 && !digits(k[0])), 60));
    const r = years(k[2], 20); if (!r) return null;
    return { text: `Minä vuonna keksittiin tai löydettiin: ${k[0]}?`, ...r, ans: String(k[2]), y: k[2], fact: `${cap(k[0])}: ${k[1]}, ${k[2]}.`, q: k[4], wiki: k[0] };
  });
  add('keksijän keksintö', ['Keksinnöt'], 2, () => {
    const k = wqRnd(wqTop(W.keksinnot.filter(k => k[1] && !words(k[1]).some(w => w.length > 3 && nz(k[0]).includes(nz(w)))), 60));
    const r = three(k[0], W.keksinnot.filter(x => x[1] !== k[1]).map(x => x[0])); if (!r) return null;
    return { text: `Minkä keksinnön tai löydön takana ${/ ja |veljekset/.test(k[1]) ? 'ovat' : 'on'} ${k[1]}?`, ...r, ans: k[0], fact: `${cap(k[0])}: ${k[1]}${k[2] ? ', ' + ys(k[2]) : ''}.`, q: k[4], wiki: k[0] };
  });
  add('keksijä maa', ['Keksinnöt'], 1, () => {
    const p = wqRnd(people(p => onAmm(p, 'keksijä') && p[6] && W.maat.some(c => c[0] === p[6]), 50)); if (!p) return null;
    const c = W.maat.find(c => c[0] === p[6]);
    const r = three(p[6], W.maat.filter(x => x[2] === c[2] || Math.random() < .2).slice(0, 90).map(x => x[0]), p[13]); if (!r) return null;
    return { text: `Minkä maan kansalainen ${p[2] ? 'oli' : 'on'} keksijä ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  // Avaruus
  const PLN = () => W.planeetat.filter(p => p[8] === 'p');
  add('avaruuslento vuosi', ['Avaruus'], 2, () => {
    const m = wqRnd(wqTop(W.avaruuslennot.filter(m => !digits(m[0]) || /Apollo|Sojuz|Vostok/.test(m[0])), 50));
    const r = years(m[1], 6); if (!r) return null;
    return { text: `Minä vuonna avaruuslento ${m[0]} laukaistiin?`, ...r, ans: String(m[1]), y: m[1], fact: `${m[0]} laukaistiin ${m[1]}${m[2] ? ' (' + m[2] + ')' : ''}.`, q: m[4], wiki: m[0] };
  });
  add('avaruuslento kuka', ['Avaruus'], 1.2, () => {
    const m = wqRnd(wqTop(W.avaruuslennot.filter(m => m[2]), 60));
    const r = three(m[2], [...new Set(W.avaruuslennot.map(x => x[2]).filter(Boolean))].filter(x => x !== m[2])); if (!r) return null;
    return { text: `Kenen avaruusohjelmaan lento ${m[0]} kuului?`, ...r, ans: m[2], fact: `${m[0]} (${m[1]}), ${m[2]}.`, q: m[4], wiki: m[0] };
  });
  add('astronautti', ['Avaruus'], 1.5, () => {
    const p = wqRnd(people(p => onAmm(p, 'astronautti') && p[6], 40)); if (!p) return null;
    const r = three(p[6], ['Yhdysvallat', 'Venäjä', 'Neuvostoliitto', 'Kiina', 'Saksa', 'Ranska', 'Japani', 'Kanada', 'Italia', 'Iso-Britannia', 'Ruotsi'], p[13]); if (!r) return null;
    return { text: `Minkä maan astronautti ${p[2] ? 'oli' : 'on'} ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('planeetta kuva', ['Avaruus'], 1.2, () => {
    const p = wqRnd(W.planeetat.filter(p => p[6] && p[0] !== 'Maa'));
    const r = three(p[0], W.planeetat.filter(x => x !== p).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä taivaankappale kuvassa on?', ...r, ans: p[0], img: img(p[6]), fact: `Kuvassa on ${p[0]}.`, q: p[9], wiki: p[0] };
  });
  add('planeetta järjestys', ['Avaruus'], 1.2, () => {
    const L = PLN().filter(p => p[2] > 0).sort((a, b) => a[2] - b[2]); const i = Math.floor(Math.random() * Math.min(8, L.length));
    const r = three(String(i + 1), ['1', '2', '3', '4', '5', '6', '7', '8'].filter(x => x !== String(i + 1) && Math.abs(+x - i - 1) <= 3)); if (!r) return null;
    return { text: `Monesko planeetta Auringosta laskettuna on ${L[i][0]}?`, ...r, ans: String(i + 1), fact: `${L[i][0]} on ${i + 1}. planeetta Auringosta.`, q: L[i][9], wiki: L[i][0], img2: img(L[i][6]) };
  });
