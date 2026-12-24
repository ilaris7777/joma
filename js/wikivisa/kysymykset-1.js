/* Wiki-visa: kysymysgeneraattori, kysymykset-1.js. Faktat: data/wiki/*.js. */
  const W = globalThis.WIKI;
  const wqRnd = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nz = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9åäö]/g, '');
  const fmtN = n => Math.round(n).toLocaleString('fi-FI').replace(/\u00a0/g, ' ');
  const km2 = n => fmtN(n) + ' km²';
  let DIFF = 2; // 1 helppo, 2 normaali, 3 vaikea
  // pankin kärki vaikeuden mukaan: pankit on järjestetty tunnettuuden mukaan
  const wqTop = (arr, min = 24) => { const f = [0, .3, .6, 1][DIFF], a = arr.slice(0, Math.max(min, Math.round(arr.length * f)));
    if (DIFF > 1) return a; const t = a.filter(tunnettu); return t.length >= 12 ? t : a; };
  // Helpolla tasolla kysytään vain tunnetuista kohteista. Mittari on Wikipedian kieliversioiden määrä, raja pankeittain: [indeksi, qid-indeksi, raja]
  const SUOSIO = { seurat: [5, 6, 55], kielet: [4, 5, 100], avaruuslennot: [3, 4, 32], keksinnot: [3, 4, 70], yritykset: [4, 5, 60], kirjat: [3, 4, 50], elokuvat: [4, 5, 65], bandit: [3, 5, 60], ihmiset: [9, 11, 75], elaimet: [5, 6, 85], joet: [3, 5, 60], vuoret: [3, 5, 55], jarvet: [3, 5, 55], saaret: [3, 4, 75], tapahtumat: [3, 4, 65], kuninkaalliset: [4, 6, 90], automallit: [4, 6, 28], syritykset: [2, 3, 15], salbumit: [3, 4, 8], sbandit: [2, 4, 14], albumit: [3, 4, 25], pelit2: [4, 3, 40] };
  let vieraat = null; // tuntemattomat rivit ja niiden qid:t
  function vierasLista() {
    if (vieraat) return vieraat; vieraat = new Set();
    for (const [k, [si, qi, raja]] of Object.entries(SUOSIO)) for (const r of W[k] || []) { const suomi = k === 'ihmiset' && r[10]; if ((r[si] || 0) < (suomi ? 25 : raja)) { vieraat.add(r); if (r[qi]) vieraat.add(r[qi]); } }
    return vieraat;
  }
  const tunnettu = r => !vierasLista().has(r);
  const hasYearIn = (name, y) => y && String(name).includes(String(Math.abs(y)));
  const digits = s => /\d{3,4}/.test(s);
  // neljä vaihtoehtoa (Ilari 2026-12-18): oikea + kolme harhautusta. Ovelat harhautukset: suositaan näköisiä
  // (sama alkukirjain, yhteinen sana, sama pituus ja muoto), mutta näköisyys lasketaan koko joukkoon eikä vain oikeaan,
  // ettei oikea ole aina "keskimmäinen", jota kaikki muut muistuttavat. Osa harhautuksista on täysin satunnaisia.
  const words = s => String(s).toLowerCase().split(/[^a-zåäöü0-9]+/).filter(w => w.length >= 3);
  function sim(a, b) {
    const A = String(a), B = String(b); let v = 0;
    if (nz(A)[0] === nz(B)[0]) v += 1;
    if (nz(A).slice(0, 3) === nz(B).slice(0, 3)) v += 1;
    const wa = words(A), wb = new Set(words(B)); if (wa.some(w => wb.has(w))) v += 2;
    const la = A.length, lb = B.length; if (Math.abs(la - lb) <= Math.max(2, la * .2)) v += .7;
    if (/\d/.test(A) === /\d/.test(B)) v += .3; if ((A.split(' ').length > 1) === (B.split(' ').length > 1)) v += .5;
    if (A.slice(-2).toLowerCase() === B.slice(-2).toLowerCase()) v += .6;
    return v;
  }
  // samaa tarkoittavat valtiot: perheestä otetaan vaihtoehtoihin vain yksi, muuten kaksi vastausta kävisi (Englanti / Iso-Britannia)
  const PERHE = [['Iso-Britannia', 'Englanti', 'Skotlanti', 'Wales'], ['Saksa', 'Länsi-Saksa', 'Preussi', 'Pyhä saksalais-roomalainen keisarikunta', 'Itävalta', 'Baijeri'], ['Venäjä', 'Neuvostoliitto'], ['Tšekki', 'Slovakia', 'Tšekkoslovakia'], ['Serbia', 'Montenegro', 'Jugoslavia', 'Kroatia', 'Bosnia ja Hertsegovina'], ['Italia', 'Rooman valtakunta'], ['Turkki', 'Osmanien valtakunta'], ['Belgia', 'Alankomaat', 'Espanjan Alankomaat'], ['Kiina', 'Taiwan'], ['Etelä-Korea', 'Pohjois-Korea'], ['Israel', 'Palestiina'], ['Intia', 'Suurmogulien valtakunta'], ['Iran', 'Persia']];
  const PERHE_ = {}; PERHE.forEach((p, i) => p.forEach(x => (PERHE_[nz(x)] ??= []).push(i)));
  // ei: vaihtoehdot, jotka olisivat myös oikeita (esim. maan toinen kieli tai henkilön toinen kansalaisuus)
  function three(correct, pool, ei = []) {
    const seen = new Set([correct, ...ei].map(nz)), cand = [], ok = PERHE_[nz(correct)];
    if (ok) PERHE.forEach((p, i) => { if (ok.includes(i)) p.forEach(x => seen.add(nz(x))); });
    for (const x of shuf(pool)) { const k = nz(x); if (!x || seen.has(k)) continue; seen.add(k); cand.push(x); if (cand.length >= 160) break; }
    if (cand.length < 3) return null;
    const set = [correct], out = [];
    while (out.length < 3) {
      const left = cand.filter(x => !out.includes(x)); let x;
      if (Math.random() < .3) x = wqRnd(left); // satunnainen
      else { const ref = wqRnd(set); let sum = 0; const ws = left.map(c => (sum += (.3 + sim(c, ref)) ** 2)); const r = Math.random() * sum; x = left[ws.findIndex(v => v >= r)]; }
      out.push(x); set.push(x);
    }
    const opts = shuf([correct, ...out]);
    return { opts, correct: opts.indexOf(correct) };
  }
  // vuosivaihtoehdot: neljä vuotta, oikean paikka järjestyksessä (1.–4.) arvotaan tasaisesti, joten "keskimmäinen"
  // tai "ääripää" ei paljasta mitään. Joskus mukana ovela numeroiden vaihto (1987 -> 1978) tai pyöreä vuosi.
  function years(y, spread) {
    const now = 2026, s = spread || (y > 1900 ? 7 : y > 1500 ? 25 : 120);
    for (let k = 0; k < 80; k++) {
      const r = Math.floor(Math.random() * 4), gap = () => Math.max(2, Math.round(s * (.25 + Math.random() * .75)));
      const set = [y]; let lo = y, hi = y;
      for (let i = 0; i < r; i++) set.push(lo -= gap());
      for (let i = r; i < 3; i++) set.push(hi += gap());
      if (Math.random() < .35 && y > 999) { // ovela vaihto: numeroiden vaihto tai pyöreä vuosi samalta suunnalta
        const sw = +String(y).replace(/(\d)(\d)$/, '$2$1'), rd = Math.round(y / 10) * 10, alt = [sw, rd].filter(v => v !== y && Math.abs(v - y) >= 2 && Math.abs(v - y) <= s * 1.6 && !set.includes(v));
        if (alt.length) { const v = wqRnd(alt); const j = set.findIndex((w, i) => i > 0 && Math.sign(w - y) === Math.sign(v - y)); if (j > 0) set[j] = v; }
      }
      if (new Set(set).size < 4 || set.some(v => v > now) || Math.min(...set.map((v, i) => Math.min(...set.filter((_, j) => j !== i).map(w => Math.abs(w - v))))) < 2) continue;
      const opts = shuf(set);
      return { opts: opts.map(ys), correct: opts.indexOf(y), nums: opts };
    }
    return null;
  }
  const ys = y => y < 0 ? Math.abs(y) + ' eaa.' : String(y); // pankeissa -490 = 490 eaa. (Wikidatan vuosi 0 korjataan jo pankkia koottaessa)
  const piste = s => String(s).replace(/\.\.+$/, '.'); // "41,2 milj." tai "490 eaa." virkkeen lopussa: ei kahta pistettä
  // vertailu: neljä kohdetta, joiden arvot eroavat toisistaan selvästi (vähintään 12 %)
  function compare(pool, val, gap = 1.12) {
    for (let k = 0; k < 120; k++) {
      const p = shuf(pool).slice(0, 4);
      if (p.length < 4 || p.some(x => !val(x))) continue;
      const v = p.map(val).sort((a, b) => a - b);
      if (v[1] / v[0] < gap || v[2] / v[1] < gap || v[3] / v[2] < gap) continue;
      if (new Set(p.map(x => nz(x[0]))).size < 4) continue;
      return p;
    }
    return null;
  }
  const img = f => f ? 'commons:' + f : ''; // osoite ratkaistaan kuvaa ladattaessa (lataaWiki, 2-kierros.js)
  const T = []; // kysymystyypit
  const add = (id, topics, w, make, kind = 'abc') => T.push({ id, topics, w, make, kind });

  // "vuori Halti" ja "joki Niger" (Niger on myös maa), mutta ei "vuori Arafat-vuori" eikä "joki Kemijoki"
  const vuori = n => /vuor|huippu|^mount|^mont|peak/i.test(n) ? n : 'vuori ' + n, joki = n => /joki|river/i.test(n) ? n : 'joki ' + n;
  /* ===== MAANTIEDE ===== */
  const maat = () => wqTop(W.maat, 60);
  add('pääkaupunki', ['Maantiede'], 3, () => {
    const c = wqRnd(maat().filter(c => c[1] && !nz(c[1]).includes(nz(c[0]).slice(0, 5))));
    const r = three(c[1], W.maat.filter(x => x[2] === c[2] && x !== c).map(x => x[1])); if (!r) return null;
    return { text: `Mikä on ${c[10]} pääkaupunki?`, ...r, ans: c[1], fact: `${c[10]} pääkaupunki on ${c[1]}.`, q: c[9], wiki: c[0], img2: img(c[5]) };
  });
  add('pääkaupunki2', ['Maantiede'], 3, () => {
    const c = wqRnd(maat().filter(c => c[1] && !nz(c[1]).includes(nz(c[0]).slice(0, 5)) && !nz(c[0]).includes(nz(c[1]).slice(0, 5))));
    const r = three(c[0], W.maat.filter(x => x[2] === c[2]).map(x => x[0])); if (!r) return null;
    return { text: `Minkä maan pääkaupunki on ${c[1]}?`, ...r, ans: c[0], fact: `${c[1]} on ${c[10]} pääkaupunki.`, q: c[9], wiki: c[1], img2: img(c[5]) };
  });
  add('lippu', ['Maantiede'], 3, () => {
    const c = wqRnd(maat().filter(c => c[5]));
    const r = three(c[0], W.maat.filter(x => x[2] === c[2] && x[5]).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä maan lippu kuvassa on?', ...r, ans: c[0], img: img(c[5]), flag: 1, fact: `Kuvassa on ${c[10]} lippu.`, q: c[9], wiki: c[0] };
  });
  add('valuutta', ['Maantiede'], 1.5, () => {
    const c = wqRnd(maat().filter(c => c[6] && c[6] !== 'euro'));
    const r = three(c[6], W.maat.filter(x => x[6] && x[6] !== c[6] && (x[2] === c[2] || Math.random() < .3)).map(x => x[6]), W.maat.map(x => x[6]).filter(v => v && v !== c[6] && (nz(v).endsWith(nz(c[6])) || nz(c[6]).endsWith(nz(v))))); if (!r) return null;
    return { text: `Mikä on ${c[10]} valuutta?`, ...r, ans: c[6], fact: `${c[10]} valuutta on ${c[6]}.`, q: c[9], wiki: c[0] };
  });
  add('korkein kohta', ['Maantiede'], 1, () => {
    const c = wqRnd(maat().filter(c => c[7] && c[3] > 2e6));
    const r = three(c[7], W.maat.filter(x => x[7] && x !== c && (x[2] === c[2])).map(x => x[7]).concat(W.vuoret.filter(v => !v[6].includes(c[0])).slice(0, 80).map(v => v[0]))); if (!r) return null;
    return { text: `Mikä on ${c[10]} korkein kohta?`, ...r, ans: c[7], fact: `${c[10]} korkein kohta on ${c[7]}.`, q: c[9], wiki: c[7] };
  });
  for (const [most, word] of [[1, 'eniten'], [0, 'vähiten']]) add('asukkaat ' + word, ['Maantiede'], 1.2, () => {
    const cont = wqRnd(['Eurooppa', 'Aasia', 'Afrikka', 'Pohjois-Amerikka', 'Etelä-Amerikka', 'Eurooppa']);
    const p = compare(maat().filter(c => c[2] === cont && c[3] > 2e5), c => c[3]); if (!p) return null;
    const best = p.slice().sort((a, b) => most ? b[3] - a[3] : a[3] - b[3])[0];
    const opts = p.map(c => c[0]);
    return { text: `Missä näistä maista asuu ${word} ihmisiä?`, opts, correct: opts.indexOf(best[0]), ans: best[0], fact: p.map(c => `${c[0]} ${fmtN(c[3] / 1e6 < 1 ? c[3] : c[3])} as.`).join(' · '), facts: p.map(c => [c[0], fmtN(c[3]) + ' asukasta']), q: best[9], wiki: best[0] };
  });
  for (const [most, word] of [[1, 'suurin'], [0, 'pienin']]) add('pinta-ala ' + word, ['Maantiede'], 1, () => {
    const p = compare(maat().filter(c => c[4] > 200), c => c[4], 1.25); if (!p) return null;
    const best = p.slice().sort((a, b) => most ? b[4] - a[4] : a[4] - b[4])[0];
    const opts = p.map(c => c[0]);
    return { text: `Mikä näistä maista on pinta-alaltaan ${word}?`, opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(c => [c[0], km2(c[4])]), q: best[9], wiki: best[0] };
  });
  add('kaupungin maa', ['Maantiede'], 2.5, () => {
    const k = wqRnd(wqTop(W.kaupungit, 80).filter(k => !W.maat.some(c => c[1] === k[0])));
    const c = W.maat.find(c => c[0] === k[1]); if (!c) return null;
    const r = three(k[1], W.maat.filter(x => x[2] === c[2] && x[3] > 4e6).map(x => x[0])); if (!r) return null;
    return { text: `Missä maassa sijaitsee kaupunki ${k[0]}?`, ...r, ans: k[1], fact: `${k[0]}: ${k[1]}.`, q: k[5], wiki: k[0], img2: img(k[4]) };
  });
  add('kaupunki asukkaat', ['Maantiede'], 1, () => {
    const p = compare(wqTop(W.kaupungit, 120), k => k[2], 1.15); if (!p) return null;
    const best = p.slice().sort((a, b) => b[2] - a[2])[0], opts = p.map(k => k[0]);
    return { text: 'Missä näistä kaupungeista asuu eniten ihmisiä?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(k => [k[0], fmtN(k[2]) + ' asukasta']), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('vuori', ['Maantiede'], 1.5, () => {
    const p = compare(wqTop(W.vuoret, 60), v => v[1], 1.06); if (!p) return null;
    const best = p.slice().sort((a, b) => b[1] - a[1])[0], opts = p.map(v => v[0]);
    return { text: 'Mikä näistä vuorista on korkein?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(v => [v[0], fmtN(v[1]) + ' m']), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('vuoren maa', ['Maantiede'], 1, () => {
    const v = wqRnd(wqTop(W.vuoret, 50).filter(v => v[6].length === 1)); // rajavuorista (Everest, Mont Blanc) ei kysytä yhtä maata
    const c = W.maat.find(c => c[0] === v[2]); if (!c) return null;
    const r = three(v[2], W.maat.filter(x => x[2] === c[2] && x[3] > 2e6).map(x => x[0])); if (!r) return null;
    return { text: `Missä maassa sijaitsee ${vuori(v[0])}?`, ...r, ans: v[2], fact: `${v[0]} (${fmtN(v[1])} m): ${v[2]}.`, q: v[5], wiki: v[0], img2: img(v[4]) };
  });
  for (const [most, word] of [[1, 'pisin'], [0, 'lyhyin']]) add('joki ' + word, ['Maantiede'], 1, () => {
    const p = compare(wqTop(W.joet, 60), j => j[1], 1.15); if (!p) return null;
    const best = p.slice().sort((a, b) => most ? b[1] - a[1] : a[1] - b[1])[0], opts = p.map(j => j[0]);
    return { text: `Mikä näistä joista on ${word}?`, opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(j => [j[0], fmtN(j[1]) + ' km']), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('järvi', ['Maantiede'], 1, () => {
    const p = compare(wqTop(W.jarvet, 50), j => j[1], 1.2); if (!p) return null;
    const best = p.slice().sort((a, b) => b[1] - a[1])[0], opts = p.map(j => j[0]);
    return { text: 'Mikä näistä järvistä on pinta-alaltaan suurin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(j => [j[0], km2(j[1])]), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('saari', ['Maantiede'], 1, () => {
    const p = compare(wqTop(W.saaret, 60), j => j[1], 1.3); if (!p) return null;
    const best = p.slice().sort((a, b) => b[1] - a[1])[0], opts = p.map(j => j[0]);
    return { text: 'Mikä näistä saarista on pinta-alaltaan suurin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(j => [j[0], km2(j[1])]), q: best[4], wiki: best[0] };
  });
  add('nähtävyys', ['Maantiede', 'Historia'], 2, () => {
    const b = wqRnd(wqTop(W.rakennukset, 50).filter(b => b[1] || b[2]));
    const where = b[1] || b[2], cont = (W.maat.find(c => c[0] === b[2]) || [])[2], pool = b[1] ? W.kaupungit.filter(k => k[0] !== b[1] && (k[1] === b[2] || Math.random() < .35)).slice(0, 150).map(k => k[0]) : W.maat.filter(c => c[2] === cont && c[3] > 5e6).map(c => c[0]);
    const r = three(where, pool); if (!r) return null;
    return { text: `Missä ${b[1] ? 'kaupungissa' : 'maassa'} sijaitsee ${b[0]}?`, ...r, ans: where, fact: `${b[0]} sijaitsee ${b[1] ? 'kaupungissa ' + b[1] + (b[2] ? ' (' + b[2] + ')' : '') : 'maassa ' + b[2]}.`, q: b[7], wiki: b[0], img2: img(b[4]) };
  });

  /* ===== SUOMI ===== */
  const MK = () => [...new Set(W.kunnat.map(k => k[1]).filter(Boolean))];
  add('maakunta', ['Suomi'], 2.5, () => {
    const k = wqRnd(W.kunnat.slice(0, [0, 60, 130, 250][DIFF]).filter(k => k[1]));
    const r = three(k[1], MK()); if (!r) return null;
    return { text: `Missä maakunnassa sijaitsee ${k[0]}?`, ...r, ans: k[1], fact: `${k[0]}, maakunta: ${k[1]}. Asukkaita on ${fmtN(k[2])}.`, q: k[5], wiki: k[0] };
  });
  add('kunta asukkaat', ['Suomi'], 1.5, () => {
    const p = compare(W.kunnat.slice(0, [0, 40, 90, 200][DIFF]), k => k[2], 1.12); if (!p) return null;
    const best = p.slice().sort((a, b) => b[2] - a[2])[0], opts = p.map(k => k[0]);
    return { text: 'Missä näistä kunnista asuu eniten ihmisiä?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(k => [k[0], fmtN(k[2]) + ' asukasta']), q: best[5], wiki: best[0] };
  });
  add('kunta pinta-ala', ['Suomi'], 1, () => {
    const p = compare(W.kunnat.slice(0, [0, 60, 120, 250][DIFF]).filter(k => k[3]), k => k[3], 1.25); if (!p) return null;
    const best = p.slice().sort((a, b) => b[3] - a[3])[0], opts = p.map(k => k[0]);
    return { text: 'Mikä näistä kunnista on pinta-alaltaan suurin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(k => [k[0], km2(k[3])]), q: best[5], wiki: best[0] };
  });
  add('suomen järvi', ['Suomi'], 1, () => {
    const p = compare(W.sjarvet.slice(0, [0, 25, 50, 110][DIFF]), j => j[1], 1.2); if (!p) return null;
    const best = p.slice().sort((a, b) => b[1] - a[1])[0], opts = p.map(j => j[0]);
    return { text: 'Mikä näistä järvistä on pinta-alaltaan suurin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(j => [j[0], km2(j[1])]), q: best[3], wiki: best[0] };
  });
  // toisiaan lähellä olevat ammatit eivät ole keskenään vaihtoehtoja
  const ALA = [['laulaja', 'muusikko', 'säveltäjä', 'lauluntekijä', 'räppäri', 'kapellimestari'], ['poliitikko', 'hallitsija', 'sotilas', 'aktivisti'], ['näyttelijä', 'elokuvaohjaaja', 'malli'], ['fyysikko', 'kemisti', 'matemaatikko', 'filosofi', 'tähtitieteilijä', 'keksijä', 'liikemies', 'lääkäri'], ['taidemaalari', 'kuvanveistäjä', 'arkkitehti'], ['kirjailija', 'filosofi'], ['yleisurheilija', 'maastohiihtäjä', 'mäkihyppääjä', 'ampumahiihtäjä', 'alppihiihtäjä'], ['F1-kuljettaja', 'rallikuljettaja'], ['tutkimusmatkailija', 'astronautti', 'sotilas']];
  const onAmm = (p, a) => { const i = p[8].indexOf(a); return i >= 0 && i < p[12]; }; // ammatti mainitaan myös kuvauksessa: Margaret Atwood ei ole visassa "keksijä"
  const ammatit = p => { const pois = new Set(p[8]); ALA.forEach(a => { if (p[8].some(o => a.includes(o))) a.forEach(o => pois.add(o)); }); return [...new Set(W.ihmiset.flatMap(x => x[8]))].filter(o => !pois.has(o)); };
  const finP = () => wqTop(W.ihmiset.filter(p => p[10] && p[6] === 'Suomi'), 60);
  add('suomalainen ammatti', ['Suomi'], 2.5, () => {
    const p = wqRnd(finP().filter(p => p[12])); const oc = p[8][0]; // ammatti on kuvaustekstin ensimmäinen, ei Wikidatan listan
    const r = three(oc, ammatit(p)); if (!r) return null;
    return { text: `Mistä ${p[0]} ${p[2] ? 'tuli' : 'on tullut'} tunnetuksi? Hän ${p[2] ? 'oli' : 'on'}…`, ...r, ans: oc, fact: cap(p[5] || oc), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  // Kuka oli virassa vuonna y: y on vuosi, jonka sama henkilö oli virassa alusta loppuun. Näin edeltäjä tai seuraaja ei käy samaan vuoteen.
  function virassa(virka, alku, ero) {
    const K = W.johtajat.filter(x => x[0] === virka), L = K.filter(l => l[2] >= alku && (l[3] || 2026) - l[2] >= 2); if (!L.length) return null;
    const l = wqRnd(L), y = l[2] + 1 + Math.floor(Math.random() * ((l[3] || 2026) - l[2] - 1));
    const now = K.filter(x => x[2] <= y && (x[3] || 2100) >= y); if (new Set(now.map(x => x[1])).size !== 1) return null;
    const r = three(l[1], K.filter(x => x[2] >= alku - 20 && Math.abs(x[2] - l[2]) < ero).map(x => x[1])); if (!r) return null;
    return { l, y, r };
  }
  const kausi = l => l[3] ? `${l[2]}–${l[3]}` : `vuodesta ${l[2]}`;
  add('presidentti', ['Suomi', 'Historia'], 1.5, () => {
    const v = virassa('Suomen tasavallan presidentti', 1900, 45); if (!v) return null; const { l, y, r } = v;
    return { text: `Kuka oli Suomen presidentti vuonna ${y}?`, ...r, ans: l[1], fact: `${l[1]}: Suomen presidentti ${kausi(l)}.`, wiki: l[1] };
  });
  add('pääministeri', ['Suomi', 'Historia'], 1, () => {
    const v = virassa('Suomen pääministeri', 1945, 30); if (!v) return null; const { l, y, r } = v;
    return { text: `Kuka oli Suomen pääministeri vuonna ${y}?`, ...r, ans: l[1], fact: `${l[1]}: Suomen pääministeri ${kausi(l)}.`, wiki: l[1] };
  });
  add('suomifilmi', ['Suomi', 'Elokuvat'], 1.5, () => {
    const f = wqRnd(W.selokuvat.slice(0, [0, 40, 80, 170][DIFF]).filter(f => f[2].length === 1 && !hasYearIn(f[0], f[1])));
    const r = three(f[2][0], W.selokuvat.flatMap(x => x[2]), f[2]); if (!r) return null;
    return { text: `Kuka ohjasi elokuvan ${f[0]} (${f[1]})?`, ...r, ans: f[2][0], fact: `${f[0]} (${f[1]}), ohjaaja ${f[2][0]}.`, q: f[5], wiki: f[0] };
  });
  add('suomibändi vuosi', ['Suomi', 'Musiikki'], 1.2, () => {
    const b = wqRnd(W.sbandit.slice(0, [0, 40, 80, 151][DIFF]).filter(b => b[1] && b[1] > 1950));
    const r = years(b[1], 5); if (!r) return null;
    return { text: `Minä vuonna yhtye ${b[0]} perustettiin?`, ...r, ans: String(b[1]), y: b[1], fact: `${b[0]} perustettiin vuonna ${b[1]}.`, q: b[4], wiki: b[0], img2: img(b[3]) };
  });
  add('suomialbumi', ['Suomi', 'Musiikki'], 2, () => {
    const a = wqRnd(W.salbumit.slice(0, [0, 80, 200, 516][DIFF]).filter(a => nz(a[0]) !== nz(a[1])));
    const r = three(a[1], [...new Set(W.salbumit.map(x => x[1]))].filter(x => x !== a[1])); if (!r) return null;
    return { text: `Kenen albumi on ${a[0]}${a[2] ? ' (' + a[2] + ')' : ''}?`, ...r, ans: a[1], fact: `${a[0]} on artistin ${a[1]} albumi${a[2] ? ' vuodelta ' + a[2] : ''}.`, q: a[4], wiki: a[1] };
  });
  add('suomiyritys', ['Suomi'], 1.2, () => {
    const c = wqRnd(W.syritykset.slice(0, [0, 30, 60, 97][DIFF]).filter(c => !hasYearIn(c[0], c[1])));
    const r = years(c[1]); if (!r) return null;
    return { text: `Minä vuonna ${c[0]} perustettiin?`, ...r, ans: String(c[1]), y: c[1], fact: `${c[0]} perustettiin vuonna ${c[1]}.`, q: c[3], wiki: c[0] };
  });
  // kuvauksessa mainittu toinen laji (ampuma- ja maastohiihtäjä) kävisi myös vastaukseksi
  const muutLajit = p => [...new Set(W.ihmiset.map(x => x[7]).filter(Boolean))].filter(l => l !== p[7] && nz(p[5]).includes(nz(l).slice(0, 6)));
  add('suomiurheilija', ['Suomi', 'Urheilu'], 2, () => {
    const p = wqRnd(finP().filter(p => p[7]));
    const r = three(p[7], [...new Set(W.ihmiset.map(x => x[7]).filter(Boolean))], muutLajit(p)); if (!r) return null;
    return { text: `Mistä urheilulajista ${p[0]} tunnetaan?`, ...r, ans: p[7], fact: cap(p[5] || p[7]), q: p[11], wiki: p[0], img2: img(p[4]) };
  });

  /* ===== IHMISET (yleinen) ===== */
  const people = (f = () => true, min = 80) => wqTop(W.ihmiset.filter(f), min);
  // syntymävuosi on kiistanalainen, jos kuvauksen elinvuodet ovat toiset kuin pankin: silloin vuotta ei kysytä
  const varmaSynty = p => { const m = /\(n?\.? ?(\d{3,4})–(\d{3,4})\)$/.exec(p[5] || ''); return !m || +m[2] !== p[2] || +m[1] === p[1]; };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  add('syntymävuosi', ['Historia', 'Musiikki', 'Elokuvat', 'Kulttuuri'], 1.5, (topic) => {
    const f = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri|säveltäjä/.test(o)), Elokuvat: p => p[8].some(o => /näyttelijä|elokuvaohjaaja/.test(o)), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi|säveltäjä/.test(o)), Historia: p => p[8].some(o => /poliitikko|tutkimusmatkailija|filosofi|keksijä/.test(o)) }[topic] || (() => true);
    const p = wqRnd(people(p => f(p) && varmaSynty(p)));
    const r = years(p[1]); if (!r) return null;
    return { text: `Minä vuonna ${p[0]} syntyi?`, ...r, ans: ys(p[1]), y: p[1], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('kuka vanhin', ['Musiikki', 'Elokuvat', 'Urheilu', 'Historia'], 1, (topic) => {
    const f = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri/.test(o)), Elokuvat: p => p[8].includes('näyttelijä'), Urheilu: p => !!p[7], Historia: p => p[8].includes('poliitikko') }[topic] || (() => true);
    const pool = people(p => f(p) && p[1] > 1000, 60);
    for (let k = 0; k < 40; k++) {
      const p = shuf(pool).slice(0, 3); const b = p.map(x => x[1]).sort((a, c) => a - c);
      if (b[1] - b[0] < 3 || b[2] - b[1] < 3 || b[2] - b[0] > (topic === 'Historia' ? 200 : 40)) continue;
      const best = p.slice().sort((a, c) => a[1] - c[1])[0], opts = p.map(x => x[0]);
      return { text: 'Kuka näistä on syntynyt ensimmäisenä?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(x => [x[0], 's. ' + ys(x[1])]), q: best[11], wiki: best[0], img2: img(best[4]) };
    }
    return null;
  });
  add('maa henkilö', ['Musiikki', 'Elokuvat', 'Urheilu', 'Kulttuuri'], 1.5, (topic) => {
    const f = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri/.test(o)), Elokuvat: p => p[8].some(o => /näyttelijä|elokuvaohjaaja/.test(o)), Urheilu: p => !!p[7], Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|säveltäjä/.test(o)) }[topic] || (() => true);
    const p = wqRnd(people(p => f(p) && p[6] && p[6] !== 'Suomi' && W.maat.some(c => c[0] === p[6])));
    if (!p) return null;
    const c = W.maat.find(c => c[0] === p[6]);
    const r = three(p[6], W.maat.filter(x => x[2] === c[2] || Math.random() < .15).slice(0, 90).map(x => x[0]), p[13]); if (!r) return null; // toinen kansalaisuus ei ole väärä vaihtoehto
    return { text: `Minkä maan kansalainen ${p[2] ? 'oli' : 'on'} ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('ammatti', ['Kulttuuri', 'Historia', 'Tiede'], 1.5, () => {
    const p = wqRnd(people(p => p[12] && p[6] !== 'Suomi' && p[8][0] !== 'paavi', 80));
    const oc = p[8][0];
    const r = three(oc, ammatit(p)); if (!r) return null;
    return { text: `Mistä ${p[0]} ${p[2] ? 'tuli' : 'on tullut'} tunnetuksi? Hän ${p[2] ? 'oli' : 'on'}…`, ...r, ans: oc, fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('laji', ['Urheilu'], 3, () => {
    const p = wqRnd(people(p => p[7], 60));
    const r = three(p[7], [...new Set(W.ihmiset.map(x => x[7]).filter(Boolean))], muutLajit(p)); if (!r) return null;
    return { text: `Mistä urheilulajista ${p[0]} tunnetaan?`, ...r, ans: p[7], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('kasvot', ['Musiikki', 'Elokuvat', 'Urheilu', 'Historia', 'Kulttuuri'], 1.2, (topic) => {
    const f = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri/.test(o)), Elokuvat: p => p[8].includes('näyttelijä'), Urheilu: p => !!p[7], Historia: p => p[8].includes('poliitikko'), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi/.test(o)) }[topic] || (() => true);
    const p = wqRnd(people(p => f(p) && p[4], 50));
    const r = three(p[0], W.ihmiset.filter(x => x !== p && x[3] === p[3] && f(x) && Math.abs(x[1] - p[1]) < 30).slice(0, 80).map(x => x[0])); if (!r) return null;
    return { text: 'Kuka kuvassa on?', ...r, ans: p[0], img: img(p[4]), fact: cap(p[5] || ''), q: p[11], wiki: p[0] };
  });
