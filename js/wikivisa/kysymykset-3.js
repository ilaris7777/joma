/* Wiki-visa: kysymysgeneraattori, kysymykset-3.js. Faktat: data/wiki/*.js. */
  // Ruoka ja juoma
  add('ruoka maa', ['Ruoka ja juoma'], 3, () => {
    const f = wqRnd(wqTop(W.ruoat.filter(f => W.maat.some(c => c[0] === f[1]) && !nz(f[0]).includes(nz(f[1]).slice(0, 4))), 50)); if (!f) return null;
    const c = W.maat.find(c => c[0] === f[1]);
    const r = three(f[1], W.maat.filter(x => x[2] === c[2] || Math.random() < .25).slice(0, 90).map(x => x[0])); if (!r) return null;
    return { text: `Mistä maasta ${f[0]} on kotoisin?`, ...r, ans: f[1], fact: `${cap(f[0])}: ${f[1]}.`, q: f[4], wiki: f[0], img2: img(f[3]) };
  });
  const JUOTAVA = /^(ayran|lassi)$/; // juomia ruokien pankissa
  add('ruoka kuva', ['Ruoka ja juoma'], 1.5, () => {
    const f = wqRnd(wqTop(W.ruoat.filter(f => f[3] && !JUOTAVA.test(f[0])), 50));
    const r = three(f[0], W.ruoat.filter(x => x[1] !== f[1] && !JUOTAVA.test(x[0])).map(x => x[0])); if (!r) return null; // saman maan ruoat voivat näyttää samalta
    return { text: 'Mikä ruoka kuvassa on?', ...r, ans: f[0], img: img(f[3]), fact: `Kuvassa on ${f[0]} (${f[1]}).`, q: f[4], wiki: f[0] };
  });
  add('juoma maa', ['Ruoka ja juoma'], 2, () => {
    const d = wqRnd(wqTop(W.juomat.filter(d => d[2] && W.maat.some(c => c[0] === d[2])), 50)); if (!d) return null;
    const c = W.maat.find(c => c[0] === d[2]);
    const r = three(d[2], W.maat.filter(x => x[2] === c[2] || Math.random() < .3).slice(0, 90).map(x => x[0])); if (!r) return null;
    return { text: `Mistä maasta juoma ${d[0]} on kotoisin?`, ...r, ans: d[2], fact: `${cap(d[0])}: ${d[1] ? d[1] + ', ' : ''}${d[2]}.`, q: d[6], wiki: d[0], img2: img(d[5]) };
  });
  const LAJIT = ['drinkki', 'viini', 'kahvi', 'olut', 'likööri', 'viski', 'tee', 'väkevä viina', 'virvoitusjuoma'];
  add('juoma laji', ['Ruoka ja juoma'], 1.5, () => {
    const d = wqRnd(wqTop(W.juomat.filter(d => LAJIT.includes(d[1])), 60)); if (!d) return null;
    const r = three(d[1], LAJIT, d[1] === 'viski' ? ['väkevä viina'] : []); if (!r) return null;
    return { text: `Mikä ${d[0]} on?`, ...r, ans: d[1], fact: `${cap(d[0])}: ${d[1]}${d[2] ? ', ' + d[2] : ''}.`, q: d[6], wiki: d[0], img2: img(d[5]) };
  });
  add('juoma kuva', ['Ruoka ja juoma'], 1, () => {
    const d = wqRnd(wqTop(W.juomat.filter(d => d[5] && d[1]), 50));
    const kaytetyt = new Set(), r = three(d[0], shuf(W.juomat).filter(x => x[1] && x[1] !== d[1] && !kaytetyt.has(x[1]) && kaytetyt.add(x[1])).map(x => x[0])); if (!r) return null; // jokainen vaihtoehto eri juomalajista: lasillinen Chiantia ja Baroloa näyttää samalta
    return { text: 'Mikä juoma kuvassa on?', ...r, ans: d[0], img: img(d[5]), fact: `Kuvassa on ${d[0]}.`, q: d[6], wiki: d[0] };
  });
  // Liput ja vaakunat
  add('vaakuna maa', ['Liput ja vaakunat', 'Maantiede'], 2, () => {
    const v = wqRnd(wqTop(W.vaakunat.filter(v => v[2] === 'maa'), 60)); const c = W.maat.find(c => c[0] === v[0]); if (!c) return null;
    const r = three(v[0], W.maat.filter(x => x[2] === c[2]).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä maan vaakuna kuvassa on?', ...r, ans: v[0], img: img(v[1]), flag: 1, fact: `Kuvassa on ${c[10]} vaakuna.`, q: v[4], wiki: v[0] };
  });
  add('vaakuna kunta', ['Liput ja vaakunat', 'Suomen kunnat', 'Suomi'], 2, () => {
    const v = wqRnd(W.vaakunat.filter(v => v[2] === 'kunta').slice(0, [0, 60, 140, 320][DIFF])); const k = W.kunnat.find(k => k[0] === v[0]); if (!k) return null;
    const r = three(v[0], W.kunnat.filter(x => x !== k && (x[1] === k[1] || Math.random() < .3)).slice(0, 80).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä kunnan vaakuna kuvassa on?', ...r, ans: v[0], img: img(v[1]), flag: 1, fact: `Kuvassa on ${k[6]} vaakuna (${k[1]}).`, q: v[4], wiki: v[0] };
  });
  add('lippu toisin', ['Liput ja vaakunat'], 1.5, () => {
    const c = wqRnd(maat().filter(c => c[5]));
    const opts = shuf([c, ...shuf(W.maat.filter(x => x !== c && x[5] && x[2] === c[2])).slice(0, 3)]); if (opts.length < 4) return null;
    return { text: `Mikä näistä on ${c[10]} lippu?`, opts: opts.map(x => x[0]), optImgs: opts.map(x => img(x[5])), correct: opts.indexOf(c), ans: c[0], fact: `${c[10]} lippu.`, q: c[9], wiki: c[0], img2: img(c[5]) };
  });
  // Ihmiskeho: koottu perustiedoista (Wikipedia: ihmisen anatomia)
  const KEHO = [
    ['Kuinka monta luuta aikuisella ihmisellä on?', '206', ['186', '226', '250']], ['Mikä on ihmisen suurin elin?', 'iho', ['maksa', 'keuhkot', 'aivot']],
    ['Mikä on ihmiskehon pisin luu?', 'reisiluu', ['sääriluu', 'olkaluu', 'kyynärluu']], ['Mikä on ihmiskehon pienin luu?', 'jalustin', ['vasara', 'alasin', 'kantaluu']],
    ['Mikä elin tuottaa insuliinia?', 'haima', ['maksa', 'perna', 'kilpirauhanen']], ['Mikä on ihmisen suurin sisäelin?', 'maksa', ['keuhkot', 'aivot', 'munuainen']],
    ['Montako hammasta aikuisella on viisaudenhampaat mukaan lukien?', '32', ['28', '36', '30']], ['Kuinka monta kromosomia ihmisen solussa normaalisti on?', '46', ['44', '48', '23']],
    ['Mikä on kehon suurin lihas?', 'iso pakaralihas', ['nelipäinen reisilihas', 'leveä selkälihas', 'iso rintalihas']], ['Missä kilpirauhanen sijaitsee?', 'kaulassa', ['vatsaontelossa', 'kallossa', 'rintakehässä']],
    ['Mikä elin suodattaa verta ja tuottaa virtsaa?', 'munuaiset', ['maksa', 'perna', 'haima']], ['Mikä on silmän värillinen osa?', 'värikalvo', ['pupilli', 'verkkokalvo', 'sarveiskalvo']],
    ['Mikä on kallon ainoa liikkuva luu?', 'alaleukaluu', ['yläleukaluu', 'otsaluu', 'ohimoluu']], ['Kuinka monta kylkiluuparia ihmisellä yleensä on?', '12', ['10', '14', '11']],
    ['Montako nikamaa ihmisen kaularangassa on?', '7', ['5', '12', '9']], ['Mitkä veren solut kuljettavat happea?', 'punasolut', ['valkosolut', 'verihiutaleet', 'plasmasolut']],
    ['Mikä aivojen osa vastaa tasapainosta ja liikkeiden koordinaatiosta?', 'pikkuaivot', ['aivorunko', 'otsalohko', 'aivokurkiainen']], ['Mitä vitamiinia iho muodostaa auringonvalossa?', 'D-vitamiinia', ['C-vitamiinia', 'A-vitamiinia', 'K-vitamiinia']],
    ['Mikä elin varastoi sappinestettä?', 'sappirakko', ['haima', 'perna', 'mahalaukku']], ['Kuinka paljon verta aikuisessa on suunnilleen?', '5 litraa', ['2 litraa', '9 litraa', '12 litraa']],
    ['Mikä kivennäisaine on luuston ja hampaiden tärkein rakennusaine?', 'kalsium', ['rauta', 'natrium', 'kalium']], ['Mikä hormoni säätelee unta?', 'melatoniini', ['adrenaliini', 'insuliini', 'kortisoli']],
    ['Montako lokeroa ihmisen sydämessä on?', '4', ['2', '3', '6']], ['Missä elimessä ovat keuhkorakkulat?', 'keuhkoissa', ['munuaisissa', 'maksassa', 'sydämessä']],
    ['Mikä on aikuisen tavallinen leposyke?', '60–100 lyöntiä minuutissa', ['30–50 lyöntiä minuutissa', '110–150 lyöntiä minuutissa', '160–200 lyöntiä minuutissa']], ['Mikä on ihmisen normaali ruumiinlämpö?', 'noin 37 °C', ['noin 35 °C', 'noin 39 °C', 'noin 33 °C']],
    ['Missä kehon osassa on vasara, alasin ja jalustin?', 'korvassa', ['nenässä', 'kurkussa', 'polvessa']], ['Mikä on pisin hermo?', 'iskiashermo', ['kiertäjähermo', 'näköhermo', 'kasvohermo']],
    ['Mikä veriryhmä on yleisluovuttaja punasoluille?', 'O−', ['AB+', 'A−', 'B+']], ['Mikä elin poistaa vanhoja punasoluja verenkierrosta?', 'perna', ['haima', 'sappirakko', 'kilpirauhanen']],
    ['Kuinka monta luuta on ihmisen kädessä ranne mukaan lukien?', '27', ['19', '35', '42']], ['Mitä ainetta kynnet ovat pääosin?', 'keratiinia', ['kollageenia', 'kalsiumia', 'rustoa']],
    ['Mikä on suun ja mahalaukun välinen putki?', 'ruokatorvi', ['henkitorvi', 'ohutsuoli', 'kurkunpää']], ['Mikä elin tuottaa sappea?', 'maksa', ['sappirakko', 'haima', 'perna']],
    ['Missä sijaitsee lihas, joka kiinnittyy kantaluuhun akillesjänteellä?', 'pohkeessa', ['reidessä', 'olkavarressa', 'selässä']], ['Mikä on polven edessä olevan luun nimi?', 'polvilumpio', ['pohjeluu', 'sääriluu', 'kantaluu']],
  ];
  const KEHO_S = ["Aikuisella ihmisellä on % luuta.", "Ihmisen suurin elin on %.", "Ihmiskehon pisin luu on %.", "Ihmiskehon pienin luu on %.", "Insuliinia tuottaa %.", "Ihmisen suurin sisäelin on %.", "Aikuisella on viisaudenhampaat mukaan lukien % hammasta.", "Ihmisen solussa on normaalisti % kromosomia.", "Kehon suurin lihas on %.", "Kilpirauhanen sijaitsee %.", "Verta suodattavat ja virtsaa tuottavat %.", "Silmän värillinen osa on %.", "Kallon ainoa liikkuva luu on %.", "Ihmisellä on yleensä % kylkiluuparia.", "Ihmisen kaularangassa on % nikamaa.", "Happea kuljettavat veressä %.", "Tasapainosta ja liikkeiden koordinaatiosta vastaavat %.", "Iho muodostaa auringonvalossa %.", "Sappinestettä varastoi %.", "Aikuisessa on verta noin %.", "Luuston ja hampaiden tärkein rakennusaine on %.", "Unta säätelee hormoni %.", "Ihmisen sydämessä on % lokeroa.", "Keuhkorakkulat ovat %.", "Aikuisen tavallinen leposyke on %.", "Ihmisen normaali ruumiinlämpö on %.", "Vasara, alasin ja jalustin ovat %.", "Ihmisen pisin hermo on %.", "Punasolujen yleisluovuttajan veriryhmä on %.", "Vanhoja punasoluja verenkierrosta poistaa %.", "Ihmisen kädessä on ranne mukaan lukien % luuta.", "Kynnet ovat pääosin %.", "Suun ja mahalaukun välinen putki on %.", "Sappea tuottaa %.", "Lihas, joka kiinnittyy kantaluuhun akillesjänteellä, on %.", "Polven edessä oleva luu on %."];
  for (const [q, a, v, s] of W.keho2 || []) { KEHO.push([q, a, v]); KEHO_S.push(s || null); } // data/wiki/uusi-keho.js
  add('keho', ['Ihmiskeho'], 4, () => {
    const k = wqRnd(KEHO); const r = three(k[1], k[2]); if (!r) return null;
    return { text: k[0], ...r, ans: k[1], fact: `${k[0]} ${cap(k[1])}.`, wiki: '' };
  });
  // Kielet
  const KIELIMAAT = () => new Set(W.maakielet.map(x => x[0])); // vaihtoehtoina vain maat, joiden viralliset kielet tunnetaan
  // kielen nimi näkyy maan nimessä (Etelä-Korea – korea, Laos – lao)
  const samaNimi = (l, c) => nz(l).slice(0, 3) === nz(c).slice(0, 3) || nz(c).includes(nz(l).slice(0, 5));
  add('kieli maa', ['Kielet'], 2.5, () => {
    const pair = wqRnd(W.maakielet.filter(([c, l]) => !samaNimi(l, c) && W.maakielet.filter(x => x[1] === l).length <= 3)); if (!pair) return null; // laon kieli ja Laos: nimi paljastaisi
    const [c, l] = pair; const cc = W.maat.find(x => x[0] === c);
    const bad = new Set(W.maakielet.filter(x => x[1] === l).map(x => x[0]));
    const r = three(c, W.maat.filter(x => !bad.has(x[0]) && KIELIMAAT().has(x[0]) && (x[2] === cc[2] || Math.random() < .2)).slice(0, 80).map(x => x[0])); if (!r) return null;
    return { text: `Missä maassa ${l} on virallinen kieli?`, ...r, ans: c, fact: `${cap(l)} on ${cc[10]} virallinen kieli.`, wiki: l };
  });
  add('maan kieli', ['Kielet', 'Maantiede'], 2, () => {
    const c = wqRnd(maat()); const own = W.maakielet.filter(x => x[0] === c[0]).map(x => x[1]); if (!own.length || own.length > 2) return null;
    const ans = own.find(l => !samaNimi(l, c[0])); if (!ans || own.some(l => samaNimi(l, c[0]))) return null; // Suomi: suomi ei ole kysymys
    const r = three(ans, [...new Set(W.maakielet.map(x => x[1]))].filter(l => !own.includes(l) && W.kielet.slice(0, 120).some(k => k[0] === l))); if (!r) return null;
    return { text: `Mikä näistä on ${c[10]} virallinen kieli?`, ...r, ans, fact: `${c[10]} virallinen kieli: ${own.join(', ')}.`, q: c[9], wiki: ans };
  });
  add('kirjoitusjärjestelmä', ['Kielet'], 1.2, () => {
    const k = wqRnd(wqTop(W.kielet.filter(k => k[3] && !nz(k[3]).includes(nz(k[0]).slice(0, 4))), 80)); if (!k) return null;
    const r = three(k[3], [...new Set(W.kielet.map(x => x[3]).filter(Boolean))].filter(x => x !== k[3])); if (!r) return null;
    return { text: `Millä kirjoituksella ${k[0]} kirjoitetaan?`, ...r, ans: k[3], fact: `${cap(k[0])}: ${k[3]}.`, q: k[5], wiki: k[0] };
  });
  add('kieliryhmä', ['Kielet'], 1.2, () => {
    const k = wqRnd(wqTop(W.kielet.filter(k => k[2] && !nz(k[2]).includes(nz(k[0]).slice(0, 4))), 80)); if (!k) return null;
    const r = three(k[2], [...new Set(W.kielet.map(x => x[2]).filter(Boolean))].filter(x => x !== k[2])); if (!r) return null;
    return { text: `Mihin kieliryhmään ${k[0]} kuuluu?`, ...r, ans: k[2], fact: `${cap(k[0])}: ${k[2]}.`, q: k[5], wiki: k[0] };
  });
  // Autot
  add('automerkki maa', ['Autot'], 2.5, () => {
    const b = wqRnd(W.automerkit); const r = three(b[1], [...new Set(W.automerkit.map(x => x[1]))]); if (!r) return null;
    return { text: `Mistä maasta automerkki ${b[0]} on kotoisin?`, ...r, ans: b[1], fact: `${b[0]} (${b[1]}${b[2] ? ', perustettu ' + b[2] : ''}).`, q: b[7], wiki: b[0] };
  });
  add('automerkki logo', ['Autot'], 2, () => {
    const b = wqRnd(W.automerkit.filter(b => b[5] && !/wordmark|text/i.test(b[5])));
    const r = three(b[0], W.automerkit.filter(x => x !== b && (x[1] === b[1] || Math.random() < .4)).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä automerkin logo kuvassa on?', ...r, ans: b[0], img: img(b[5]), flag: 1, fact: `${b[0]} (${b[1]}).`, q: b[7], wiki: b[0] };
  });
  add('automerkki perustaja', ['Autot'], .5, () => {
    const b = wqRnd(W.automerkit.filter(b => b[3] && !b[3].split(' ').some(o => o.length > 3 && nz(b[0]).includes(nz(o).slice(0, 4)))));
    const r = three(b[3], W.automerkit.filter(x => x[3] && x !== b).map(x => x[3])); if (!r) return null;
    return { text: `Kuka perusti automerkin ${b[0]}?`, ...r, ans: b[3], fact: `${b[0]}: perustaja ${b[3]}${b[2] ? ', ' + b[2] : ''}.`, q: b[7], wiki: b[0] };
  });
  add('automerkki omistaja', ['Autot'], 1, () => {
    const b = wqRnd(W.automerkit.filter(b => b[4]));
    const r = three(b[4], [...new Set(W.automerkit.map(x => x[4]).filter(Boolean))].filter(x => x !== b[4])); if (!r) return null;
    return { text: `Mihin autokonserniin merkki ${b[0]} kuuluu?`, ...r, ans: b[4], fact: `${b[0]}, konserni ${b[4]}.`, q: b[7], wiki: b[0] };
  });
  add('automalli valmistaja', ['Autot'], 2.5, () => {
    const mc = {}; W.automallit.forEach(x => mc[x[1]] = (mc[x[1]] || 0) + 1);
    const m = wqRnd(wqTop(W.automallit.filter(m => mc[m[1]] >= 3 && /[a-zåäö]{3}/i.test(m[7])), 80)); if (!m) return null; // pelkkä numero (500, 911) voi olla usean merkin malli
    const r = three(m[1], [...new Set(W.automallit.map(x => x[1]))].filter(x => mc[x] >= 3), W.automallit.filter(x => nz(x[7]).startsWith(nz(m[7]).slice(0, 5))).map(x => x[1])); if (!r) return null;
    return { text: `Minkä automerkin malli on ${m[7]}?`, ...r, ans: m[1], fact: `${m[0]}.`, q: m[6], wiki: m[0], img2: img(m[5]) };
  });
  add('auto kuva', ['Autot'], 1.5, () => {
    const m = wqRnd(wqTop(W.automallit.filter(m => m[5]), 80));
    const r = three(m[0], W.automallit.filter(x => x !== m && x[1] !== m[1]).slice(0, 200).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä auto kuvassa on?', ...r, ans: m[0], img: img(m[5]), fact: `Kuvassa on ${m[0]}.`, q: m[6], wiki: m[0] };
  });
  // Pelit
  add('peli kehittäjä', ['Pelit'], 2.5, () => {
    const g = wqRnd(W.videopelit.filter(g => g[1])); const r = three(g[1], [...new Set(W.videopelit.map(x => x[1]).filter(Boolean))]); if (!r) return null;
    return { text: `Kuka kehitti pelin ${g[0]}?`, ...r, ans: g[1], fact: `${g[0]}${g[2] ? ' (' + g[2] + ')' : ''}: ${g[1]}.`, q: g[5], wiki: g[0] };
  });
  add('peli vuosi', ['Pelit'], 2, () => {
    const g = wqRnd(W.videopelit.filter(g => g[2] && !hasYearIn(g[0], g[2]))); const r = years(g[2], 5); if (!r) return null;
    return { text: `Minä vuonna peli ${g[0]} julkaistiin?`, ...r, ans: String(g[2]), y: g[2], fact: `${g[0]} julkaistiin ${g[2]}.`, q: g[5], wiki: g[0] };
  });
  add('lautapeli vuosi', ['Pelit'], .8, () => {
    const g = wqRnd(W.lautapelit.filter(g => g[1] > 1800)); if (!g) return null; const r = years(g[1], 12); if (!r) return null;
    return { text: `Minä vuonna lautapeli ${g[0]} julkaistiin?`, ...r, ans: String(g[1]), y: g[1], fact: `${cap(g[0])} julkaistiin ${g[1]}.`, wiki: g[0] };
  });
  // Kirjat
  add('kirjailija maa', ['Kirjat'], 1.5, () => {
    const p = wqRnd(people(p => onAmm(p, 'kirjailija') && p[6] && p[6] !== 'Suomi' && W.maat.some(c => c[0] === p[6]), 60)); if (!p) return null;
    const c = W.maat.find(c => c[0] === p[6]);
    const r = three(p[6], W.maat.filter(x => x[2] === c[2] || Math.random() < .2).slice(0, 90).map(x => x[0]), p[13]); if (!r) return null;
    return { text: `Minkä maan kirjailija ${p[2] ? 'oli' : 'on'} ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('kirjailijan teos', ['Kirjat'], 2, () => {
    const b = wqRnd(wqTop(W.kirjat, 60));
    const r = three(b[0], W.kirjat.filter(x => x[1] !== b[1] && Math.abs(x[2] - b[2]) < 60).map(x => x[0])); if (!r) return null;
    return { text: `Minkä teoksen kirjoitti ${b[1]}?`, ...r, ans: b[0], fact: `${b[0]} (${ys(b[2])}), kirjoittaja ${b[1]}.`, q: b[4], wiki: b[0] };
  });
  add('kirjailija syntymä', ['Kirjat'], 1, () => {
    const p = wqRnd(people(p => p[8][0] === 'kirjailija' && p[12] && p[1] > 1500 && varmaSynty(p), 60)); if (!p) return null;
    const r = years(p[1], 15); if (!r) return null;
    return { text: `Minä vuonna kirjailija ${p[0]} syntyi?`, ...r, ans: String(p[1]), y: p[1], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  // Euroviisut
  const EU = () => W.euroesiintyjat.filter(e => e[1]);
  const euroFakta = e => `${e[0]}: ${e[4]} (${e[1]} ${e[2]}), ${e[3] ? 'sija ' + e[3] : 'ei finaaliin'}.`;
  add('euroviisu maa', ['Euroviisut'], 3, () => {
    const e = wqRnd(EU().filter(e => e[2] >= [0, 2000, 1975, 1956][DIFF])); if (!e) return null;
    const r = three(e[1], [...new Set(EU().map(x => x[1]))]); if (!r) return null;
    return { text: `Euroviisut ${e[2]}: minkä maan edustaja oli ${e[0]}?`, ...r, ans: e[1], fact: euroFakta(e), wiki: e[0] };
  });
  add('suomen euroviisu', ['Euroviisut', 'Suomi'], 2, () => {
    const L = EU().filter(e => e[1] === 'Suomi'); const e = wqRnd(L); if (!e) return null;
    const r = three(e[0], L.filter(x => x !== e && Math.abs(x[2] - e[2]) < 15).map(x => x[0])); if (!r) return null;
    return { text: `Kuka edusti Suomea Euroviisuissa vuonna ${e[2]}?`, ...r, ans: e[0], fact: euroFakta(e), wiki: e[0] };
  });
  add('euroviisu vuosi', ['Euroviisut'], 1.5, () => {
    const e = wqRnd(EU().filter(e => (e[3] && e[3] <= 5 || e[1] === 'Suomi') && e[2] >= [0, 1998, 1975, 1956][DIFF])); if (!e) return null; const r = years(e[2], 5); if (!r) return null;
    return { text: `Minä vuonna Euroviisuissa kuultiin ${e[4]} (${e[0]}, ${e[1]})?`, ...r, ans: String(e[2]), y: e[2], fact: euroFakta(e), wiki: e[0] };
  });
  add('euroviisu sija', ['Euroviisut'], 1, () => {
    const e = wqRnd(EU().filter(e => e[3] && e[2] >= 1990 && W.euroesiintyjat.filter(x => x[2] === e[2] && x[3]).length >= 4)); if (!e) return null;
    const same = W.euroesiintyjat.filter(x => x[2] === e[2] && x[3] && x !== e);
    const p = shuf([e, ...shuf(same).slice(0, 3)]); if (p.length < 4 || new Set(p.map(x => x[3])).size < 4) return null;
    const best = p.slice().sort((a, b) => a[3] - b[3])[0], opts = p.map(x => x[0]);
    return { text: `Kuka näistä sijoittui parhaiten Euroviisuissa ${e[2]}?`, opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(x => [x[0], x[3] + '. sija']), wiki: best[0], cmp: 'eniten', cmpName: 'Paras sijoitus' };
  });
  // Kuninkaalliset ja presidentit
  add('hallitsija maa', ['Kuninkaalliset ja presidentit'], 2.5, () => {
    const k = wqRnd(wqTop(W.kuninkaalliset.filter(k => k[3]), 80));
    const r = three(k[3], [...new Set(W.kuninkaalliset.map(x => x[3]).filter(Boolean))]); if (!r) return null;
    return { text: `Minkä maan tai valtakunnan hallitsija ${k[2] ? 'oli' : 'on ollut'} ${k[0]}?`, ...r, ans: k[3], fact: `${k[0]} (${k[1] ? ys(k[1]) : ''}–${k[2] ? ys(k[2]) : ''}): ${k[3]}.`, q: k[6], wiki: k[0], img2: img(k[5]) };
  });
  add('hallitsija kuva', ['Kuninkaalliset ja presidentit'], 1.5, () => {
    const k = wqRnd(wqTop(W.kuninkaalliset.filter(k => k[5]), 60));
    const r = three(k[0], W.kuninkaalliset.filter(x => x !== k && Math.abs(x[1] - k[1]) < 200).map(x => x[0])); if (!r) return null;
    return { text: 'Kuka hallitsija kuvassa on?', ...r, ans: k[0], img: img(k[5]), fact: `${k[0]}: ${k[3]}.`, q: k[6], wiki: k[0] };
  });
  add('hallitsija syntymä', ['Kuninkaalliset ja presidentit'], 1, () => {
    const k = wqRnd(wqTop(W.kuninkaalliset.filter(k => k[1] > 1000), 60)); const r = years(k[1], 15); if (!r) return null;
    return { text: `Minä vuonna ${k[0]} syntyi?`, ...r, ans: String(k[1]), y: k[1], fact: `${k[0]} syntyi ${k[1]}.`, q: k[6], wiki: k[0], img2: img(k[5]) };
  });
  // Suomen kunnat
  add('kunnan asukasluku', ['Suomen kunnat'], 1.5, () => {
    const k = wqRnd(W.kunnat.slice(0, [0, 40, 100, 250][DIFF]).filter(k => k[2] > 1000)); if (!k) return null;
    const v = k[2], f = n => fmtN(Math.round(n / (v > 1e5 ? 1000 : v > 1e4 ? 100 : 10)) * (v > 1e5 ? 1000 : v > 1e4 ? 100 : 10));
    const m = wqRnd([[1, 1.5, 2.2, 3.2], [.65, 1, 1.5, 2.2], [.45, .65, 1, 1.5], [.3, .45, .65, 1]]); const opts = m.map(x => f(v * x)); if (new Set(opts).size < 4) return null;
    return { text: `Paljonko on ${k[6]} asukasluku suunnilleen?`, opts, correct: m.indexOf(1), ans: opts[m.indexOf(1)], fact: `${k[0]} (${k[1]}): ${fmtN(v)} asukasta.`, q: k[5], wiki: k[0] };
  });
  add('kunnan naapuri', ['Suomen kunnat'], 1.2, () => {
    const mk = wqRnd([...new Set(W.kunnat.map(k => k[1]).filter(Boolean))]); const L = W.kunnat.filter(k => k[1] === mk); if (L.length < 3) return null;
    const k = wqRnd(L.slice(0, 15)); const r = three(k[0], W.kunnat.filter(x => x[1] !== mk).slice(0, 150).map(x => x[0])); if (!r) return null;
    return { text: `Mikä näistä kunnista on tässä maakunnassa: ${mk}?`, ...r, ans: k[0], fact: `${k[0]}, maakunta: ${mk}.`, q: k[5], wiki: k[0] };
  });
  tagNow();

  /* ===== VERTAILUT (Pisin vai lyhyin, Korkein vai matalin, Vanhin vai nuorin, Suurin vai pienin, Eniten vai vähiten) =====
     Jokaisesta mittarista neljän vaihtoehdon "Mikä näistä on pisin?" (kahden vaihtoehdon Kumpi?-muoto poistettu 2026-12-18: aina neljä vaihtoehtoa).
     Kysytään satunnaisesti kumpaan suuntaan tahansa. Arvojen pitää erota selvästi (suhde tai vuosiero). */
  const CMP = {
    pisin: 'Pisin vai lyhyin', korkein: 'Korkein vai matalin', vanhin: 'Vanhin vai nuorin', suurin: 'Suurin vai pienin', eniten: 'Eniten vai vähiten',
    nopein: 'Nopein vai hitain', painavin: 'Painavin vai kevyin', kuumin: 'Kuumin vai kylmin', syvin: 'Syvin vai matalin', lipputulot: 'Lipputulot', kauimpana: 'Kauimpana vai lähimpänä', kallein: 'Kallein vai halvin',
  };
  const kg = v => v >= 1000 ? fmtN(v / 1000) + ' t' : v >= 1 ? fmtN(v) + ' kg' : fmtN(v * 1000) + ' g';
  const yrF = v => ys(v);
