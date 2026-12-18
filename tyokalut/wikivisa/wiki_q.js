/* ---------- Wiki-visa: kysymysgeneraattori ----------
   Faktat haettu Wikidatasta (query.wikidata.org) valmiiksi pankkeihin (W). Peli rakentaa kysymykset joka pelissä uudelleen:
   kysymystyyppi, kohde ja väärät vaihtoehdot arvotaan, joten sama peli ei toistu. Väärät vaihtoehdot tulevat aina samasta
   joukosta (saman maanosan maat, saman aikakauden ohjaajat, lähellä olevat vuodet), jotta ne ovat uskottavia.
   Vaikeus: tunnettuus = monellako kielellä aiheesta on Wikipedia-artikkeli (sitelinks). */
const WQ = (() => {
  const W = globalThis.WIKI;
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nz = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9åäö]/g, '');
  const fmtN = n => Math.round(n).toLocaleString('fi-FI').replace(/\u00a0/g, ' ');
  const km2 = n => fmtN(n) + ' km²';
  let DIFF = 2; // 1 helppo, 2 normaali, 3 vaikea
  // pankin kärki vaikeuden mukaan: pankit on järjestetty tunnettuuden mukaan
  const top = (arr, min = 24) => { const f = [0, .3, .6, 1][DIFF]; return arr.slice(0, Math.max(min, Math.round(arr.length * f))); };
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
  function three(correct, pool) {
    const seen = new Set([nz(correct)]), cand = [];
    for (const x of shuf(pool)) { const k = nz(x); if (!x || seen.has(k)) continue; seen.add(k); cand.push(x); if (cand.length >= 160) break; }
    if (cand.length < 3) return null;
    const set = [correct], out = [];
    while (out.length < 3) {
      const left = cand.filter(x => !out.includes(x)); let x;
      if (Math.random() < .3) x = rnd(left); // satunnainen
      else { const ref = rnd(set); let sum = 0; const ws = left.map(c => (sum += (.3 + sim(c, ref)) ** 2)); const r = Math.random() * sum; x = left[ws.findIndex(v => v >= r)]; }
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
        if (alt.length) { const v = rnd(alt); const j = set.findIndex((w, i) => i > 0 && Math.sign(w - y) === Math.sign(v - y)); if (j > 0) set[j] = v; }
      }
      if (new Set(set).size < 4 || set.some(v => v > now) || Math.min(...set.map((v, i) => Math.min(...set.filter((_, j) => j !== i).map(w => Math.abs(w - v))))) < 2) continue;
      const opts = shuf(set);
      return { opts: opts.map(v => v < 0 ? Math.abs(v) + ' eaa.' : String(v)), correct: opts.indexOf(y), nums: opts };
    }
    return null;
  }
  const ys = y => y < 0 ? Math.abs(y) + ' eaa.' : String(y);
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
  const img = f => f ? 'https://commons.wikimedia.org/wiki/Special:FilePath/' + f + '?width=900' : '';
  const T = []; // kysymystyypit
  const add = (id, topics, w, make, kind = 'abc') => T.push({ id, topics, w, make, kind });

  /* ===== MAANTIEDE ===== */
  const maat = () => top(W.maat, 60);
  add('pääkaupunki', ['Maantiede'], 3, () => {
    const c = rnd(maat().filter(c => c[1] && !nz(c[1]).includes(nz(c[0]).slice(0, 5))));
    const r = three(c[1], W.maat.filter(x => x[2] === c[2] && x !== c).map(x => x[1])); if (!r) return null;
    return { text: `${c[0]} – mikä on maan pääkaupunki?`, ...r, ans: c[1], fact: `Maan ${c[0]} pääkaupunki on ${c[1]}.`, q: c[9], wiki: c[0], img2: img(c[5]) };
  });
  add('pääkaupunki2', ['Maantiede'], 3, () => {
    const c = rnd(maat().filter(c => c[1] && !nz(c[1]).includes(nz(c[0]).slice(0, 5)) && !nz(c[0]).includes(nz(c[1]).slice(0, 5))));
    const r = three(c[0], W.maat.filter(x => x[2] === c[2]).map(x => x[0])); if (!r) return null;
    return { text: `Minkä maan pääkaupunki on ${c[1]}?`, ...r, ans: c[0], fact: `${c[1]} on maan ${c[0]} pääkaupunki.`, q: c[9], wiki: c[1], img2: img(c[5]) };
  });
  add('lippu', ['Maantiede'], 3, () => {
    const c = rnd(maat().filter(c => c[5]));
    const r = three(c[0], W.maat.filter(x => x[2] === c[2] && x[5]).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä maan lippu kuvassa on?', ...r, ans: c[0], img: img(c[5]), flag: 1, fact: `Kuvassa on maan ${c[0]} lippu.`, q: c[9], wiki: c[0] };
  });
  add('valuutta', ['Maantiede'], 1.5, () => {
    const c = rnd(maat().filter(c => c[6] && !/euro/i.test(c[6])));
    const r = three(c[6], W.maat.filter(x => x[6] && x[6] !== c[6] && (x[2] === c[2] || Math.random() < .3)).map(x => x[6])); if (!r) return null;
    return { text: `Mikä valuutta on käytössä maassa ${c[0]}?`, ...r, ans: c[6], fact: `Maan ${c[0]} valuutta on ${c[6]}.`, q: c[9], wiki: c[6] };
  });
  add('korkein kohta', ['Maantiede'], 1, () => {
    const c = rnd(maat().filter(c => c[7] && c[3] > 2e6));
    const r = three(c[7], W.maat.filter(x => x[7] && x !== c && (x[2] === c[2])).map(x => x[7]).concat(W.vuoret.filter(v => v[2] !== c[0]).slice(0, 80).map(v => v[0]))); if (!r) return null;
    return { text: `Mikä on maan ${c[0]} korkein kohta?`, ...r, ans: c[7], fact: `Maan ${c[0]} korkein kohta on ${c[7]}.`, q: c[9], wiki: c[7] };
  });
  for (const [most, word] of [[1, 'eniten'], [0, 'vähiten']]) add('asukkaat ' + word, ['Maantiede'], 1.2, () => {
    const cont = rnd(['Eurooppa', 'Aasia', 'Afrikka', 'Pohjois-Amerikka', 'Etelä-Amerikka', 'Eurooppa']);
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
    const k = rnd(top(W.kaupungit, 80).filter(k => !W.maat.some(c => c[1] === k[0])));
    const c = W.maat.find(c => c[0] === k[1]); if (!c) return null;
    const r = three(k[1], W.maat.filter(x => x[2] === c[2] && x[3] > 4e6).map(x => x[0])); if (!r) return null;
    return { text: `Missä maassa sijaitsee kaupunki ${k[0]}?`, ...r, ans: k[1], fact: `${k[0]} sijaitsee maassa ${k[1]}.`, q: k[5], wiki: k[0], img2: img(k[4]) };
  });
  add('kaupunki asukkaat', ['Maantiede'], 1, () => {
    const p = compare(top(W.kaupungit, 120), k => k[2], 1.15); if (!p) return null;
    const best = p.slice().sort((a, b) => b[2] - a[2])[0], opts = p.map(k => k[0]);
    return { text: 'Missä näistä kaupungeista asuu eniten ihmisiä?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(k => [k[0], fmtN(k[2]) + ' asukasta']), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('vuori', ['Maantiede'], 1.5, () => {
    const p = compare(top(W.vuoret, 60), v => v[1], 1.06); if (!p) return null;
    const best = p.slice().sort((a, b) => b[1] - a[1])[0], opts = p.map(v => v[0]);
    return { text: 'Mikä näistä vuorista on korkein?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(v => [v[0], fmtN(v[1]) + ' m']), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('vuoren maa', ['Maantiede'], 1, () => {
    const v = rnd(top(W.vuoret, 50).filter(v => v[2]));
    const c = W.maat.find(c => c[0] === v[2]); if (!c) return null;
    const r = three(v[2], W.maat.filter(x => x[2] === c[2] && x[3] > 2e6).map(x => x[0])); if (!r) return null;
    return { text: `Missä maassa sijaitsee vuori ${v[0]}?`, ...r, ans: v[2], fact: `${v[0]} (${fmtN(v[1])} m) sijaitsee maassa ${v[2]}.`, q: v[5], wiki: v[0], img2: img(v[4]) };
  });
  for (const [most, word] of [[1, 'pisin'], [0, 'lyhyin']]) add('joki ' + word, ['Maantiede'], 1, () => {
    const p = compare(top(W.joet, 60), j => j[1], 1.15); if (!p) return null;
    const best = p.slice().sort((a, b) => most ? b[1] - a[1] : a[1] - b[1])[0], opts = p.map(j => j[0]);
    return { text: `Mikä näistä joista on ${word}?`, opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(j => [j[0], fmtN(j[1]) + ' km']), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('järvi', ['Maantiede'], 1, () => {
    const p = compare(top(W.jarvet, 50), j => j[1], 1.2); if (!p) return null;
    const best = p.slice().sort((a, b) => b[1] - a[1])[0], opts = p.map(j => j[0]);
    return { text: 'Mikä näistä järvistä on pinta-alaltaan suurin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(j => [j[0], km2(j[1])]), q: best[5], wiki: best[0], img2: img(best[4]) };
  });
  add('saari', ['Maantiede'], 1, () => {
    const p = compare(top(W.saaret, 60), j => j[1], 1.3); if (!p) return null;
    const best = p.slice().sort((a, b) => b[1] - a[1])[0], opts = p.map(j => j[0]);
    return { text: 'Mikä näistä saarista on pinta-alaltaan suurin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(j => [j[0], km2(j[1])]), q: best[4], wiki: best[0] };
  });
  add('nähtävyys', ['Maantiede', 'Historia'], 2, () => {
    const b = rnd(top(W.rakennukset, 50).filter(b => b[1] || b[2]));
    const where = b[1] || b[2], cont = (W.maat.find(c => c[0] === b[2]) || [])[2], pool = b[1] ? W.kaupungit.filter(k => k[0] !== b[1] && (k[1] === b[2] || Math.random() < .35)).slice(0, 150).map(k => k[0]) : W.maat.filter(c => c[2] === cont && c[3] > 5e6).map(c => c[0]);
    const r = three(where, pool); if (!r) return null;
    return { text: `Missä ${b[1] ? 'kaupungissa' : 'maassa'} sijaitsee ${b[0]}?`, ...r, ans: where, fact: `${b[0]} sijaitsee ${b[1] ? 'kaupungissa ' + b[1] + (b[2] ? ' (' + b[2] + ')' : '') : 'maassa ' + b[2]}.`, q: b[7], wiki: b[0], img2: img(b[4]) };
  });

  /* ===== SUOMI ===== */
  const MK = () => [...new Set(W.kunnat.map(k => k[1]).filter(Boolean))];
  add('maakunta', ['Suomi'], 2.5, () => {
    const k = rnd(W.kunnat.slice(0, [0, 60, 130, 250][DIFF]).filter(k => k[1]));
    const r = three(k[1], MK()); if (!r) return null;
    return { text: `Missä maakunnassa sijaitsee ${k[0]}?`, ...r, ans: k[1], fact: `${k[0]} kuuluu maakuntaan ${k[1]}. Asukkaita on noin ${fmtN(k[2])}.`, q: k[5], wiki: k[0] };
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
  const finP = () => top(W.ihmiset.filter(p => p[10] && p[6] === 'Suomi'), 60);
  add('suomalainen ammatti', ['Suomi'], 2.5, () => {
    const p = rnd(finP().filter(p => p[8].length)); const oc = p[8][0];
    const all = [...new Set(W.ihmiset.flatMap(x => x[8]))].filter(o => !p[8].includes(o) && !/^(muusikko|laulaja)$/.test(o) || !p[8].some(z => /muusikko|laulaja|säveltäjä|lauluntekijä/.test(z)));
    const r = three(oc, all.filter(o => !p[8].includes(o))); if (!r) return null;
    return { text: `Mikä ${p[2] ? 'oli' : 'on'} henkilön ${p[0]} ammatti?`, ...r, ans: oc, fact: cap(p[5] || oc), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('presidentti', ['Suomi', 'Historia'], 1.5, () => {
    const L = W.johtajat.filter(l => l[0] === 'Suomen tasavallan presidentti' && l[3]);
    const l = rnd(L), y = l[2] + Math.floor(Math.random() * Math.max(1, l[3] - l[2]));
    const now = W.johtajat.filter(x => x[0] === l[0] && x[2] <= y && (x[3] || 2100) > y);
    if (now.length !== 1) return null;
    const r = three(l[1], L.filter(x => Math.abs(x[2] - l[2]) < 45).map(x => x[1])); if (!r) return null;
    return { text: `Kuka oli Suomen presidentti vuonna ${y}?`, ...r, ans: l[1], fact: `${l[1]} oli Suomen presidentti ${l[2]}–${l[3]}.`, wiki: l[1] };
  });
  add('pääministeri', ['Suomi', 'Historia'], 1, () => {
    const L = W.johtajat.filter(l => l[0] === 'Suomen pääministeri' && l[3] && l[2] >= 1945 && l[3] - l[2] >= 1);
    const l = rnd(L), y = l[2] + Math.floor(Math.random() * (l[3] - l[2]));
    const now = W.johtajat.filter(x => x[0] === l[0] && x[2] <= y && (x[3] || 2100) > y);
    if (now.length !== 1 || now[0][1] !== l[1]) return null;
    const r = three(l[1], L.filter(x => Math.abs(x[2] - l[2]) < 30).map(x => x[1])); if (!r) return null;
    return { text: `Kuka oli Suomen pääministeri vuonna ${y}?`, ...r, ans: l[1], fact: `${l[1]} oli Suomen pääministeri ${l[2]}–${l[3]}.`, wiki: l[1] };
  });
  add('suomifilmi', ['Suomi', 'Elokuvat'], 1.5, () => {
    const f = rnd(W.selokuvat.slice(0, [0, 40, 80, 140][DIFF]).filter(f => f[2].length && !hasYearIn(f[0], f[1])));
    const r = three(f[2][0], W.selokuvat.flatMap(x => x[2]).filter(d => !f[2].includes(d))); if (!r) return null;
    return { text: `Kuka ohjasi elokuvan ${f[0]} (${f[1]})?`, ...r, ans: f[2][0], fact: `${f[0]} (${f[1]}), ohjaaja ${f[2][0]}.`, q: f[5], wiki: f[0] };
  });
  add('suomibändi vuosi', ['Suomi', 'Musiikki'], 1.2, () => {
    const b = rnd(W.sbandit.slice(0, [0, 40, 80, 151][DIFF]).filter(b => b[1] && b[1] > 1950));
    const r = years(b[1], 5); if (!r) return null;
    return { text: `Minä vuonna yhtye ${b[0]} perustettiin?`, ...r, ans: String(b[1]), y: b[1], fact: `${b[0]} perustettiin vuonna ${b[1]}.`, q: b[4], wiki: b[0], img2: img(b[3]) };
  });
  add('suomialbumi', ['Suomi', 'Musiikki'], 2, () => {
    const a = rnd(W.salbumit.slice(0, [0, 80, 200, 516][DIFF]).filter(a => nz(a[0]) !== nz(a[1])));
    const r = three(a[1], [...new Set(W.salbumit.map(x => x[1]))].filter(x => x !== a[1])); if (!r) return null;
    return { text: `Kenen albumi on ${a[0]}${a[2] ? ' (' + a[2] + ')' : ''}?`, ...r, ans: a[1], fact: `${a[0]} on artistin ${a[1]} albumi${a[2] ? ' vuodelta ' + a[2] : ''}.`, q: a[4], wiki: a[1] };
  });
  add('suomiyritys', ['Suomi'], 1.2, () => {
    const c = rnd(W.syritykset.slice(0, [0, 30, 60, 97][DIFF]).filter(c => !hasYearIn(c[0], c[1])));
    const r = years(c[1]); if (!r) return null;
    return { text: `Minä vuonna ${c[0]} perustettiin?`, ...r, ans: String(c[1]), y: c[1], fact: `${c[0]} perustettiin vuonna ${c[1]}.`, q: c[3], wiki: c[0] };
  });
  add('suomiurheilija', ['Suomi', 'Urheilu'], 2, () => {
    const p = rnd(finP().filter(p => p[7] && !/,/.test(p[7])));
    const r = three(p[7], [...new Set(W.ihmiset.map(x => x[7]).filter(Boolean))]); if (!r) return null;
    return { text: `Mitä urheilulajia ${p[0]} ${p[2] ? 'edusti' : 'edustaa'}?`, ...r, ans: p[7], fact: cap(p[5] || p[7]), q: p[11], wiki: p[0], img2: img(p[4]) };
  });

  /* ===== IHMISET (yleinen) ===== */
  const people = (f = () => true, min = 80) => top(W.ihmiset.filter(f), min);
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  add('syntymävuosi', ['Historia', 'Musiikki', 'Elokuvat', 'Kulttuuri'], 1.5, (topic) => {
    const f = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri|säveltäjä/.test(o)), Elokuvat: p => p[8].some(o => /näyttelijä|elokuvaohjaaja/.test(o)), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi|säveltäjä/.test(o)), Historia: p => p[8].some(o => /poliitikko|tutkimusmatkailija|filosofi|keksijä/.test(o)) }[topic] || (() => true);
    const p = rnd(people(f));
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
    const p = rnd(people(p => f(p) && p[6] && p[6] !== 'Suomi' && W.maat.some(c => c[0] === p[6]) && !nz(p[5]).includes(nz(p[6]).slice(0, 5))));
    if (!p) return null;
    const c = W.maat.find(c => c[0] === p[6]);
    const r = three(p[6], W.maat.filter(x => x[2] === c[2] || Math.random() < .15).slice(0, 90).map(x => x[0])); if (!r) return null;
    return { text: `Minkä maan kansalainen ${p[2] ? 'oli' : 'on'} ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('ammatti', ['Kulttuuri', 'Historia', 'Tiede'], 1.5, () => {
    const p = rnd(people(p => p[8].length && p[8].length <= 3 && p[6] !== 'Suomi', 80));
    const oc = p[8][0];
    const r = three(oc, [...new Set(W.ihmiset.flatMap(x => x[8]))].filter(o => !p[8].includes(o)).slice(0, 40)); if (!r) return null;
    return { text: `Millä alalla ${p[0]} ${p[2] ? 'tuli' : 'on tullut'} tunnetuksi?`, ...r, ans: oc, fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('laji', ['Urheilu'], 3, () => {
    const p = rnd(people(p => p[7] && !p[7].includes(' '), 60));
    const r = three(p[7], [...new Set(W.ihmiset.map(x => x[7]).filter(s => s && !s.includes(' ')))].filter(s => s !== p[7])); if (!r) return null;
    return { text: `Mitä urheilulajia ${p[0]} ${p[2] ? 'edusti' : 'edustaa'}?`, ...r, ans: p[7], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('kasvot', ['Musiikki', 'Elokuvat', 'Urheilu', 'Historia', 'Kulttuuri'], 1.2, (topic) => {
    const f = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri/.test(o)), Elokuvat: p => p[8].includes('näyttelijä'), Urheilu: p => !!p[7], Historia: p => p[8].includes('poliitikko'), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi/.test(o)) }[topic] || (() => true);
    const p = rnd(people(p => f(p) && p[4], 50));
    const r = three(p[0], W.ihmiset.filter(x => x !== p && x[3] === p[3] && f(x) && Math.abs(x[1] - p[1]) < 30).slice(0, 80).map(x => x[0])); if (!r) return null;
    return { text: 'Kuka kuvassa on?', ...r, ans: p[0], img: img(p[4]), fact: cap(p[5] || ''), q: p[11], wiki: p[0] };
  });

  /* ===== MUSIIKKI ===== */
  add('albumi', ['Musiikki'], 2.5, () => {
    const a = rnd(top(W.albumit, 60).filter(a => nz(a[0]) !== nz(a[1])));
    const r = three(a[1], [...new Set(W.albumit.map(x => x[1]))].filter(x => x !== a[1])); if (!r) return null;
    return { text: `Kenen albumi on ${a[0]}${a[2] ? ' (' + a[2] + ')' : ''}?`, ...r, ans: a[1], fact: `${a[0]} on artistin ${a[1]} albumi${a[2] ? ' vuodelta ' + a[2] : ''}.`, q: a[4], wiki: a[0] };
  });
  add('albumi vuosi', ['Musiikki'], 1, () => {
    const a = rnd(top(W.albumit, 60).filter(a => a[2] && !hasYearIn(a[0], a[2])));
    const r = years(a[2], 5); if (!r) return null;
    return { text: `Minä vuonna ilmestyi artistin ${a[1]} albumi ${a[0]}?`, ...r, ans: String(a[2]), y: a[2], fact: `${a[0]} ilmestyi vuonna ${a[2]}.`, q: a[4], wiki: a[0] };
  });
  add('bändi vuosi', ['Musiikki'], 1.5, () => {
    const b = rnd(top(W.bandit, 60).filter(b => b[1] && b[1] > 1940 && !hasYearIn(b[0], b[1])));
    const r = years(b[1], 6); if (!r) return null;
    return { text: `Minä vuonna yhtye ${b[0]} perustettiin?`, ...r, ans: String(b[1]), y: b[1], fact: `${b[0]} perustettiin vuonna ${b[1]}${b[2] ? ' (' + b[2] + ')' : ''}.`, q: b[5], wiki: b[0], img2: img(b[4]) };
  });
  add('bändi maa', ['Musiikki'], 1.5, () => {
    const b = rnd(top(W.bandit, 60).filter(b => b[2]));
    const r = three(b[2], ['Yhdysvallat', 'Iso-Britannia', 'Ruotsi', 'Saksa', 'Kanada', 'Australia', 'Irlanti', 'Norja', 'Ranska', 'Alankomaat', 'Suomi', 'Islanti', 'Tanska'].filter(x => x !== b[2])); if (!r) return null;
    return { text: `Mistä maasta yhtye ${b[0]} on kotoisin?`, ...r, ans: b[2], fact: `${b[0]} on kotoisin maasta ${b[2]}.`, q: b[5], wiki: b[0], img2: img(b[4]) };
  });
  add('euroviisut', ['Musiikki'], 2, () => {
    const e = rnd(W.euroviisut.filter(e => e[0] >= [0, 1990, 1970, 1956][DIFF]));
    const r = three(e[1], W.euroviisut.filter(x => x !== e && Math.abs(x[0] - e[0]) <= 12).map(x => x[1])); if (!r) return null;
    return { text: `Kuka voitti Euroviisut vuonna ${e[0]}?`, ...r, ans: e[1], fact: `${e[1]}${e[3] ? ' (' + e[3] + ')' : ''} voitti Euroviisut ${e[0]}${e[2] ? ' kappaleella ' + e[2] : ''}.`, wiki: e[1] };
  });
  add('euroviisumaa', ['Musiikki'], 1, () => {
    const e = rnd(W.euroviisut.filter(e => e[3] && e[0] >= [0, 1990, 1970, 1956][DIFF]));
    const r = three(e[3], [...new Set(W.euroviisut.map(x => x[3]).filter(Boolean))].concat(['Ruotsi', 'Norja', 'Italia', 'Saksa', 'Ukraina', 'Kreikka', 'Espanja'])); if (!r) return null;
    return { text: `Mikä maa voitti Euroviisut vuonna ${e[0]}?`, ...r, ans: e[3], fact: `${e[1]} voitti Euroviisut ${e[0]} maalle ${e[3]}${e[2] ? ' kappaleella ' + e[2] : ''}.`, wiki: e[1] };
  });

  /* ===== ELOKUVAT ===== */
  const films = () => top(W.elokuvat, 60);
  add('ohjaaja', ['Elokuvat'], 3, () => {
    const f = rnd(films().filter(f => f[2].length));
    const r = three(f[2][0], W.elokuvat.filter(x => Math.abs(x[1] - f[1]) <= 15 && !x[2].some(d => f[2].includes(d))).flatMap(x => x[2])); if (!r) return null;
    return { text: `Kuka ohjasi elokuvan ${f[0]} (${f[1]})?`, ...r, ans: f[2][0], fact: `${f[0]} (${f[1]}): ohjaus ${f[2].join(' ja ')}.`, q: f[5], wiki: f[0] };
  });
  add('elokuva vuosi', ['Elokuvat'], 2, () => {
    const f = rnd(films().filter(f => !hasYearIn(f[0], f[1]) && !digits(f[0])));
    const r = years(f[1], 5); if (!r) return null;
    return { text: `Minä vuonna elokuva ${f[0]} sai ensi-iltansa?`, ...r, ans: String(f[1]), y: f[1], fact: `${f[0]} sai ensi-iltansa vuonna ${f[1]}${f[2][0] ? ', ohjaajana ' + f[2][0] : ''}.`, q: f[5], wiki: f[0] };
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
    const f = rnd(films().filter(f => f[3] && f[3] !== 'Yhdysvallat'));
    const r = three(f[3], ['Yhdysvallat', 'Iso-Britannia', 'Ranska', 'Italia', 'Japani', 'Saksa', 'Espanja', 'Etelä-Korea', 'Kanada', 'Intia', 'Ruotsi', 'Meksiko'].filter(x => x !== f[3])); if (!r) return null;
    return { text: `Mistä maasta elokuva ${f[0]} (${f[1]}) on?`, ...r, ans: f[3], fact: `${f[0]} on elokuva maasta ${f[3]}.`, q: f[5], wiki: f[0] };
  });

  /* ===== URHEILU ===== */
  add('olympiakaupunki', ['Urheilu', 'Historia'], 2, () => {
    const o = rnd(W.olympialaiset.filter(o => o[0] >= [0, 1960, 1920, 1896][DIFF]));
    const r = three(o[2], W.olympialaiset.filter(x => x[1] === o[1] && x[2] !== o[2]).map(x => x[2])); if (!r) return null;
    const kind = o[1] === 'k' ? 'kesäolympialaiset' : 'talviolympialaiset';
    return { text: `Missä kaupungissa järjestettiin ${kind} vuonna ${o[0]}?`, ...r, ans: o[2], fact: `Vuoden ${o[0]} ${kind} pidettiin kaupungissa ${o[2]}${o[3] ? ' (' + o[3] + ')' : ''}.`, wiki: o[2] };
  });
  add('olympiavuosi', ['Urheilu'], 1, () => {
    const o = rnd(W.olympialaiset.filter(o => o[0] >= [0, 1952, 1920, 1896][DIFF] && W.olympialaiset.filter(x => x[2] === o[2] && x[1] === o[1]).length === 1));
    const same = W.olympialaiset.filter(x => x[1] === o[1] && x !== o).map(x => x[0]);
    const r = three(String(o[0]), shuf(same).filter(y => Math.abs(y - o[0]) <= 16).map(String)); if (!r) return null;
    const kind = o[1] === 'k' ? 'kesäolympialaiset' : 'talviolympialaiset';
    return { text: `Minä vuonna ${kind} järjestettiin kaupungissa ${o[2]}?`, ...r, ans: String(o[0]), fact: `${o[2]} isännöi ${kind} vuonna ${o[0]}.`, wiki: o[2] };
  });
  add('jalkapallo mm', ['Urheilu'], 1.5, () => {
    const e = rnd(W.jalkapallomm.filter(e => e[0] >= [0, 1970, 1950, 1930][DIFF]));
    const r = three(e[1], [...new Set(W.jalkapallomm.map(x => x[1]))].concat(['Alankomaat', 'Portugali', 'Belgia', 'Kroatia'])); if (!r) return null;
    return { text: `Mikä maa voitti jalkapallon MM-kisat vuonna ${e[0]}?`, ...r, ans: e[1], fact: `${e[1]} voitti jalkapallon MM-kisat ${e[0]}${e[2] ? '. Kisat pelattiin maassa ' + e[2] : ''}.`, wiki: 'Jalkapallon maailmanmestaruuskilpailut ' + e[0] };
  });
  add('jääkiekko mm', ['Urheilu', 'Suomi'], 1.5, () => {
    const e = rnd(W.jaakiekkomm.filter(e => e[0] >= [0, 1990, 1970, 1920][DIFF]));
    const r = three(e[1], ['Suomi', 'Ruotsi', 'Kanada', 'Venäjä', 'Tšekki', 'Slovakia', 'Yhdysvallat', 'Neuvostoliitto', 'Sveitsi', 'Saksa'].filter(x => x !== e[1] && !(e[0] > 1991 && x === 'Neuvostoliitto') && !(e[0] < 1992 && x === 'Venäjä'))); if (!r) return null;
    return { text: `Kuka voitti jääkiekon miesten MM-kullan vuonna ${e[0]}?`, ...r, ans: e[1], fact: `${e[1]} voitti jääkiekon MM-kullan ${e[0]}${e[2] ? '. Kisojen isäntä: ' + e[2] : ''}.`, wiki: 'Jääkiekon maailmanmestaruuskilpailut ' + e[0] };
  });
  add('seuran kaupunki', ['Urheilu'], 2, () => {
    const s = rnd(top(W.seurat, 80).filter(s => s[2] && !nz(s[0]).includes(nz(s[2]).slice(0, 4))));
    const r = three(s[2], W.seurat.filter(x => x[1] === s[1] && x[2] && x[2] !== s[2]).map(x => x[2])); if (!r) return null;
    return { text: `Missä kaupungissa seura ${s[0]} on kotoisin?`, ...r, ans: s[2], fact: `${s[0]} on kotoisin kaupungista ${s[2]} (${s[1]})${s[4] ? '. Sarja: ' + s[4] : ''}.`, q: s[6], wiki: s[0] };
  });
  add('seuran maa', ['Urheilu'], 1, () => {
    const s = rnd(top(W.seurat, 80).filter(s => !nz(s[0]).includes(nz(s[1]).slice(0, 4))));
    const r = three(s[1], ['Espanja', 'Italia', 'Saksa', 'Ranska', 'Iso-Britannia', 'Alankomaat', 'Portugali', 'Turkki', 'Yhdysvallat', 'Kanada', 'Venäjä', 'Brasilia', 'Argentiina', 'Kreikka', 'Skotlanti'].filter(x => x !== s[1])); if (!r) return null;
    return { text: `Mistä maasta seura ${s[0]} on?`, ...r, ans: s[1], fact: `${s[0]} on seura maasta ${s[1]}${s[2] ? ', kotikaupunki ' + s[2] : ''}.`, q: s[6], wiki: s[0] };
  });
  add('seura vuosi', ['Urheilu'], .8, () => {
    const s = rnd(top(W.seurat, 80).filter(s => s[3] && !hasYearIn(s[0], s[3])));
    const r = years(s[3], 10); if (!r) return null;
    return { text: `Minä vuonna seura ${s[0]} perustettiin?`, ...r, ans: String(s[3]), y: s[3], fact: `${s[0]} perustettiin vuonna ${s[3]}.`, q: s[6], wiki: s[0] };
  });

  /* ===== HISTORIA ===== */
  add('tapahtuma vuosi', ['Historia'], 3, () => {
    const t = rnd(top(W.tapahtumat, 50).filter(t => !digits(t[0])));
    const r = years(t[1]); if (!r) return null;
    return { text: `Minä vuonna alkoi ${t[0]}?`, ...r, ans: ys(t[1]), y: t[1], fact: `${t[0]}: ${ys(t[1])}${t[2] && t[2] !== t[1] ? '–' + ys(t[2]) : ''}.`, q: t[4], wiki: t[0] };
  });
  add('ensin tapahtui', ['Historia'], 1.5, () => {
    for (let k = 0; k < 40; k++) {
      const p = shuf(top(W.tapahtumat, 60).filter(t => !digits(t[0]))).slice(0, 3); const y = p.map(t => t[1]).sort((a, b) => a - b);
      if (y[1] - y[0] < 3 || y[2] - y[1] < 3 || y[2] - y[0] > 300) continue;
      const best = p.slice().sort((a, b) => a[1] - b[1])[0], opts = p.map(t => t[0]);
      return { text: 'Mikä näistä alkoi ensimmäisenä?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(t => [t[0], ys(t[1])]), q: best[4], wiki: best[0] };
    }
    return null;
  });
  add('johtaja', ['Historia'], 2.5, () => {
    const offs = ['Yhdysvaltain presidentti', 'Yhdistyneen kuningaskunnan pääministeri', 'Ranskan tasavallan presidentti', 'paavi', 'Venäjän presidentti', 'Saksan liittokansleri', 'Ruotsin pääministeri', 'Kanadan pääministeri', 'Neuvostoliiton kommunistisen puolueen pääsihteeri'];
    const off = rnd(DIFF === 1 ? offs.slice(0, 2) : offs);
    const L = W.johtajat.filter(l => l[0] === off && l[3] && l[3] - l[2] >= 1 && l[2] >= [0, 1940, 1900, 1800][DIFF]); if (!L.length) return null;
    const l = rnd(L), y = l[2] + Math.floor(Math.random() * (l[3] - l[2]));
    const now = W.johtajat.filter(x => x[0] === off && x[2] <= y && (x[3] || 2100) > y);
    if (now.length !== 1 || now[0][1] !== l[1]) return null;
    const r = three(l[1], L.filter(x => Math.abs(x[2] - l[2]) < 30).map(x => x[1])); if (!r) return null;
    const ttl = { 'paavi': 'paavi', 'Neuvostoliiton kommunistisen puolueen pääsihteeri': 'Neuvostoliiton johtaja (NKP:n pääsihteeri)' }[off] || off;
    return { text: `Kuka oli ${ttl} vuonna ${y}?`, ...r, ans: l[1], fact: `${l[1]}: ${off} ${l[2]}–${l[3]}.`, wiki: l[1] };
  });
  add('yritys vuosi', ['Historia', 'Tiede'], 1.5, () => {
    const c = rnd(top(W.yritykset, 60).filter(c => c[1] && !hasYearIn(c[0], c[1])));
    const r = years(c[1]); if (!r) return null;
    return { text: `Minä vuonna ${c[0]} perustettiin?`, ...r, ans: String(c[1]), y: c[1], fact: `${c[0]} perustettiin vuonna ${c[1]}${c[2] ? ' (' + c[2] + ')' : ''}${c[3] ? '. Perustaja: ' + c[3] : ''}.`, q: c[5], wiki: c[0] };
  });
  add('yritys maa', ['Tiede', 'Maantiede'], 1, () => {
    const c = rnd(top(W.yritykset, 80).filter(c => c[2] && !nz(c[0]).includes(nz(c[2]).slice(0, 4))));
    const r = three(c[2], ['Yhdysvallat', 'Japani', 'Saksa', 'Iso-Britannia', 'Ranska', 'Etelä-Korea', 'Kiina', 'Ruotsi', 'Italia', 'Sveitsi', 'Alankomaat', 'Suomi', 'Kanada'].filter(x => x !== c[2])); if (!r) return null;
    return { text: `Mistä maasta yritys ${c[0]} on lähtöisin?`, ...r, ans: c[2], fact: `${c[0]} on perustettu maassa ${c[2]}${c[1] ? ' vuonna ' + c[1] : ''}.`, q: c[5], wiki: c[0] };
  });

  /* ===== ELÄIMET ===== */
  const animals = () => top(W.elaimet, 60);
  add('eläinkuva', ['Eläimet'], 3.5, () => {
    const a = rnd(animals().filter(a => a[3]));
    const pool = W.elaimet.filter(x => x !== a && x[2] === a[2]);
    const r = three(a[0], (pool.filter(x => x[4] && x[4] === a[4]).length >= 2 && Math.random() < .6 ? pool.filter(x => x[4] === a[4]) : pool).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä eläin kuvassa on?', ...r, ans: a[0], img: img(a[3]), fact: `${cap(a[0])} (${a[1]}) on ${a[2]}${a[4] ? ', heimo/suku: ' + a[4] : ''}.`, q: a[6], wiki: a[0] };
  });
  add('eläinryhmä', ['Eläimet'], 2, () => {
    const a = rnd(animals());
    const r = three(cap(a[2]), ['Nisäkäs', 'Lintu', 'Matelija', 'Kala', 'Sammakkoeläin', 'Hyönteinen'].filter(x => x !== cap(a[2]))); if (!r) return null;
    return { text: `Mikä eläin on ${a[0]}?`, ...r, ans: cap(a[2]), fact: `${cap(a[0])} (${a[1]}) on ${a[2]}.`, q: a[6], wiki: a[0], img2: img(a[3]) };
  });
  add('tieteellinen nimi', ['Eläimet', 'Tiede'], 1.2, () => {
    const a = rnd(animals().filter(a => a[1] && a[1].includes(' ')));
    const g = a[1].split(' ')[0];
    const same = W.elaimet.filter(x => x !== a && x[1].startsWith(g + ' ')).map(x => x[1]);
    const r = three(a[1], (same.length >= 2 ? same : W.elaimet.filter(x => x[2] === a[2]).map(x => x[1])).filter(s => s !== a[1])); if (!r) return null;
    return { text: `Mikä on eläimen ${a[0]} tieteellinen nimi?`, ...r, ans: a[1], fact: `${cap(a[0])} = ${a[1]}.`, q: a[6], wiki: a[0], img2: img(a[3]) };
  });

  /* ===== TIEDE ===== */
  const ELS = () => W.alkuaineet.slice(0, [0, 36, 60, 118][DIFF]);
  add('kemiallinen merkki', ['Tiede'], 2.5, () => {
    const e = rnd(ELS().filter(e => nz(e[1]) !== nz(e[0]).slice(0, e[1].length)));
    const r = three(e[0], W.alkuaineet.filter(x => x !== e && (x[1][0] === e[1][0] || x[0][0] === e[1][0].toLowerCase())).map(x => x[0]).concat(ELS().map(x => x[0]))); if (!r) return null;
    return { text: `Minkä alkuaineen kemiallinen merkki on ${e[1]}?`, ...r, ans: e[0], fact: `${e[1]} = ${e[0]}, järjestysluku ${e[2]}.`, q: e[5], wiki: e[0] };
  });
  add('merkki', ['Tiede'], 1.5, () => {
    const e = rnd(ELS());
    const r = three(e[1], W.alkuaineet.filter(x => x !== e && (x[1][0] === e[1][0] || x[0][0] === e[0][0])).map(x => x[1]).concat([e[0].slice(0, 2).replace(/^./, c => c.toUpperCase()), e[0][0].toUpperCase() + e[0].slice(-1)])); if (!r) return null;
    return { text: `Mikä on alkuaineen ${e[0]} kemiallinen merkki?`, ...r, ans: e[1], fact: `${cap(e[0])}: ${e[1]}, järjestysluku ${e[2]}.`, q: e[5], wiki: e[0] };
  });
  add('järjestysluku', ['Tiede'], 1, () => {
    const p = shuf(ELS()).slice(0, 4); if (new Set(p.map(e => e[2])).size < 4) return null;
    const best = p.slice().sort((a, b) => a[2] - b[2])[0], opts = p.map(e => e[0]);
    return { text: 'Millä näistä alkuaineista on pienin järjestysluku (kevyin atomi)?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(e => [e[0], 'nro ' + e[2]]), q: best[5], wiki: best[0] };
  });
  add('keksijä', ['Tiede', 'Historia'], 2, () => {
    const k = rnd(top(W.keksinnot, 60));
    const r = three(k[1], W.keksinnot.filter(x => x[1] !== k[1] && (!k[2] || !x[2] || Math.abs(x[2] - k[2]) < 120)).map(x => x[1])); if (!r) return null;
    return { text: `${cap(k[0])} – kuka sen keksi tai löysi?`, ...r, ans: k[1], fact: `${cap(k[0])}: ${k[1]}${k[2] ? ', ' + ys(k[2]) : ''}.`, q: k[4], wiki: k[0] };
  });
  add('löytövuosi', ['Tiede'], .8, () => {
    const e = rnd(ELS().filter(e => e[4] && e[4] > 1600));
    const r = years(e[4], 25); if (!r) return null;
    return { text: `Minä vuonna alkuaine ${e[0]} löydettiin?`, ...r, ans: String(e[4]), y: e[4], fact: `${cap(e[0])} (${e[1]}) löydettiin ${e[4]}${e[3] ? ', löytäjä ' + e[3] : ''}.`, q: e[5], wiki: e[0] };
  });

  /* ===== KULTTUURI ===== */
  add('kirjailija', ['Kulttuuri'], 3, () => {
    const b = rnd(top(W.kirjat, 60));
    const r = three(b[1], W.kirjat.filter(x => x[1] !== b[1] && Math.abs(x[2] - b[2]) < 80).map(x => x[1])); if (!r) return null;
    return { text: `Kuka kirjoitti teoksen ${b[0]}?`, ...r, ans: b[1], fact: `${b[0]} (${ys(b[2])}), kirjoittaja ${b[1]}.`, q: b[4], wiki: b[0] };
  });
  add('kirja vuosi', ['Kulttuuri'], 1, () => {
    const b = rnd(top(W.kirjat, 60).filter(b => b[2] > 1500 && !hasYearIn(b[0], b[2]) && !digits(b[0])));
    const r = years(b[2], 12); if (!r) return null;
    return { text: `Minä vuonna ilmestyi ${b[1]}n teos ${b[0]}?`.replace(/sn teos/, 'sen teos'), ...r, ans: String(b[2]), y: b[2], fact: `${b[0]} ilmestyi ${b[2]}.`, q: b[4], wiki: b[0] };
  });
  add('maalaus', ['Kulttuuri'], 2.5, () => {
    if (!W.maalaukset.length) return null;
    const m = rnd(top(W.maalaukset, 40));
    const r = three(m[1], W.maalaukset.filter(x => x[1] !== m[1]).map(x => x[1])); if (!r) return null;
    return { text: 'Kuka maalasi tämän teoksen?', sub: m[0], ...r, ans: m[1], img: img(m[2]), fact: `${m[0]}, maalari ${m[1]}.`, q: m[4], wiki: m[0] };
  });
  add('säveltäjä', ['Kulttuuri', 'Musiikki'], .8, () => {
    const p = rnd(people(p => p[8].includes('säveltäjä') && p[1] < 1900, 40));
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
    const k = rnd(top(W.keksinnot.filter(k => k[2] > 1400 && !digits(k[0])), 60));
    const r = years(k[2], 20); if (!r) return null;
    return { text: `Minä vuonna ${k[0]} keksittiin?`, ...r, ans: String(k[2]), y: k[2], fact: `${cap(k[0])}: ${k[1]}, ${k[2]}.`, q: k[4], wiki: k[0] };
  });
  add('keksijän keksintö', ['Keksinnöt'], 2, () => {
    const k = rnd(top(W.keksinnot.filter(k => k[1]), 60));
    const r = three(k[0], W.keksinnot.filter(x => x[1] !== k[1]).map(x => x[0])); if (!r) return null;
    return { text: `Minkä keksinnön tai löydön takana on ${k[1]}?`, ...r, ans: k[0], fact: `${cap(k[0])}: ${k[1]}${k[2] ? ', ' + ys(k[2]) : ''}.`, q: k[4], wiki: k[0] };
  });
  add('keksijä maa', ['Keksinnöt'], 1, () => {
    const p = rnd(people(p => p[8].includes('keksijä') && p[6] && W.maat.some(c => c[0] === p[6]), 50)); if (!p) return null;
    const c = W.maat.find(c => c[0] === p[6]);
    const r = three(p[6], W.maat.filter(x => x[2] === c[2] || Math.random() < .2).slice(0, 90).map(x => x[0])); if (!r) return null;
    return { text: `Minkä maan kansalainen oli keksijä ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  // Avaruus
  const PLN = () => W.planeetat.filter(p => p[8] === 'p');
  add('avaruuslento vuosi', ['Avaruus'], 2, () => {
    const m = rnd(top(W.avaruuslennot.filter(m => !digits(m[0]) || /Apollo|Sojuz|Vostok/.test(m[0])), 50));
    const r = years(m[1], 6); if (!r) return null;
    return { text: `Minä vuonna avaruuslento ${m[0]} laukaistiin?`, ...r, ans: String(m[1]), y: m[1], fact: `${m[0]} laukaistiin ${m[1]}${m[2] ? ' (' + m[2] + ')' : ''}.`, q: m[4], wiki: m[0] };
  });
  add('avaruuslento kuka', ['Avaruus'], 1.2, () => {
    const m = rnd(top(W.avaruuslennot.filter(m => m[2]), 60));
    const r = three(m[2], [...new Set(W.avaruuslennot.map(x => x[2]).filter(Boolean))].filter(x => x !== m[2])); if (!r) return null;
    return { text: `Kuka lähetti avaruuteen lennon ${m[0]}?`, ...r, ans: m[2], fact: `${m[0]} (${m[1]}), ${m[2]}.`, q: m[4], wiki: m[0] };
  });
  add('astronautti', ['Avaruus'], 1.5, () => {
    const p = rnd(people(p => p[8].includes('astronautti') && p[6], 40)); if (!p) return null;
    const r = three(p[6], ['Yhdysvallat', 'Venäjä', 'Neuvostoliitto', 'Kiina', 'Saksa', 'Ranska', 'Japani', 'Kanada', 'Italia', 'Iso-Britannia', 'Ruotsi'].filter(x => x !== p[6])); if (!r) return null;
    return { text: `Minkä maan astronautti ${p[2] ? 'oli' : 'on'} ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('planeetta kuva', ['Avaruus'], 1.2, () => {
    const p = rnd(W.planeetat.filter(p => p[6] && p[0] !== 'Maa'));
    const r = three(p[0], W.planeetat.filter(x => x !== p).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä taivaankappale kuvassa on?', ...r, ans: p[0], img: img(p[6]), fact: `Kuvassa on ${p[0]}.`, q: p[9], wiki: p[0] };
  });
  add('planeetta järjestys', ['Avaruus'], 1.2, () => {
    const L = PLN().filter(p => p[2] > 0).sort((a, b) => a[2] - b[2]); const i = Math.floor(Math.random() * Math.min(8, L.length));
    const r = three(String(i + 1), ['1', '2', '3', '4', '5', '6', '7', '8'].filter(x => x !== String(i + 1) && Math.abs(+x - i - 1) <= 3)); if (!r) return null;
    return { text: `Monesko planeetta Auringosta laskettuna on ${L[i][0]}?`, ...r, ans: String(i + 1), fact: `${L[i][0]} on ${i + 1}. planeetta Auringosta.`, q: L[i][9], wiki: L[i][0], img2: img(L[i][6]) };
  });
  // Ruoka ja juoma
  add('ruoka maa', ['Ruoka ja juoma'], 3, () => {
    const f = rnd(top(W.ruoat.filter(f => W.maat.some(c => c[0] === f[1]) && !nz(f[0]).includes(nz(f[1]).slice(0, 4))), 50)); if (!f) return null;
    const c = W.maat.find(c => c[0] === f[1]);
    const r = three(f[1], W.maat.filter(x => x[2] === c[2] || Math.random() < .25).slice(0, 90).map(x => x[0])); if (!r) return null;
    return { text: `Mistä maasta ${f[0]} on kotoisin?`, ...r, ans: f[1], fact: `${cap(f[0])} on kotoisin maasta ${f[1]}.`, q: f[4], wiki: f[0], img2: img(f[3]) };
  });
  add('ruoka kuva', ['Ruoka ja juoma'], 1.5, () => {
    const f = rnd(top(W.ruoat.filter(f => f[3]), 50));
    const r = three(f[0], W.ruoat.filter(x => x !== f).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä ruoka kuvassa on?', ...r, ans: f[0], img: img(f[3]), fact: `Kuvassa on ${f[0]} (${f[1]}).`, q: f[4], wiki: f[0] };
  });
  add('juoma maa', ['Ruoka ja juoma'], 2, () => {
    const d = rnd(top(W.juomat.filter(d => d[2] && W.maat.some(c => c[0] === d[2])), 50)); if (!d) return null;
    const c = W.maat.find(c => c[0] === d[2]);
    const r = three(d[2], W.maat.filter(x => x[2] === c[2] || Math.random() < .3).slice(0, 90).map(x => x[0])); if (!r) return null;
    return { text: `Mistä maasta juoma ${d[0]} on kotoisin?`, ...r, ans: d[2], fact: `${cap(d[0])} (${d[1]}) on kotoisin maasta ${d[2]}.`, q: d[6], wiki: d[0], img2: img(d[5]) };
  });
  add('juoma laji', ['Ruoka ja juoma'], 1.5, () => {
    const d = rnd(top(W.juomat.filter(d => ['drinkki', 'viini', 'kahvi', 'olut', 'tee', 'likööri', 'viski'].includes(d[1])), 60)); if (!d) return null;
    const r = three(d[1], ['drinkki', 'viini', 'kahvi', 'olut', 'likööri', 'viski', 'tee'].filter(x => x !== d[1])); if (!r) return null;
    return { text: `Mikä ${d[0]} on?`, ...r, ans: d[1], fact: `${cap(d[0])} on ${d[1]}${d[2] ? ' maasta ' + d[2] : ''}.`, q: d[6], wiki: d[0], img2: img(d[5]) };
  });
  add('juoma kuva', ['Ruoka ja juoma'], 1, () => {
    const d = rnd(top(W.juomat.filter(d => d[5] && d[1] !== 'alkoholijuoma'), 50));
    const r = three(d[0], W.juomat.filter(x => x !== d && x[1] === d[1]).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä juoma kuvassa on?', ...r, ans: d[0], img: img(d[5]), fact: `Kuvassa on ${d[0]}.`, q: d[6], wiki: d[0] };
  });
  // Liput ja vaakunat
  add('vaakuna maa', ['Liput ja vaakunat', 'Maantiede'], 2, () => {
    const v = rnd(top(W.vaakunat.filter(v => v[2] === 'maa'), 60)); const c = W.maat.find(c => c[0] === v[0]); if (!c) return null;
    const r = three(v[0], W.maat.filter(x => x[2] === c[2]).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä maan vaakuna kuvassa on?', ...r, ans: v[0], img: img(v[1]), flag: 1, fact: `Kuvassa on maan ${v[0]} vaakuna.`, q: v[4], wiki: v[0] };
  });
  add('vaakuna kunta', ['Liput ja vaakunat', 'Suomen kunnat', 'Suomi'], 2, () => {
    const v = rnd(W.vaakunat.filter(v => v[2] === 'kunta').slice(0, [0, 60, 140, 320][DIFF])); const k = W.kunnat.find(k => k[0] === v[0]); if (!k) return null;
    const r = three(v[0], W.kunnat.filter(x => x !== k && (x[1] === k[1] || Math.random() < .3)).slice(0, 80).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä kunnan vaakuna kuvassa on?', ...r, ans: v[0], img: img(v[1]), flag: 1, fact: `Kuvassa on kunnan ${v[0]} vaakuna (${k[1]}).`, q: v[4], wiki: v[0] };
  });
  add('lippu toisin', ['Liput ja vaakunat'], 1.5, () => {
    const c = rnd(maat().filter(c => c[5]));
    const opts = shuf([c, ...shuf(W.maat.filter(x => x !== c && x[5] && x[2] === c[2])).slice(0, 3)]); if (opts.length < 4) return null;
    return { text: `Mikä näistä on maan ${c[0]} lippu?`, opts: opts.map(x => x[0]), optImgs: opts.map(x => img(x[5])), correct: opts.indexOf(c), ans: c[0], fact: `Maan ${c[0]} lippu.`, q: c[9], wiki: c[0], img2: img(c[5]) };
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
    ['Mikä elin varastoi sappinestettä?', 'sappirakko', ['haima', 'perna', 'mahalaukku']], ['Kuinka paljon verta aikuisessa on noin?', '5 litraa', ['2 litraa', '9 litraa', '12 litraa']],
    ['Mikä kivennäisaine on luuston ja hampaiden tärkein rakennusaine?', 'kalsium', ['rauta', 'natrium', 'kalium']], ['Mikä hormoni säätelee unta?', 'melatoniini', ['adrenaliini', 'insuliini', 'kortisoli']],
    ['Montako lokeroa ihmisen sydämessä on?', '4', ['2', '3', '6']], ['Missä elimessä ovat keuhkorakkulat?', 'keuhkoissa', ['munuaisissa', 'maksassa', 'sydämessä']],
    ['Mikä on aikuisen tavallinen leposyke?', '60–100 lyöntiä minuutissa', ['30–50 lyöntiä minuutissa', '110–150 lyöntiä minuutissa', '160–200 lyöntiä minuutissa']], ['Mikä on ihmisen normaali ruumiinlämpö?', 'noin 37 °C', ['noin 35 °C', 'noin 39 °C', 'noin 33 °C']],
    ['Missä kehon osassa on vasara, alasin ja jalustin?', 'korvassa', ['nenässä', 'kurkussa', 'polvessa']], ['Mikä on pisin hermo?', 'iskiashermo', ['kiertäjähermo', 'näköhermo', 'kasvohermo']],
    ['Mikä veriryhmä on yleisluovuttaja punasoluille?', 'O−', ['AB+', 'A−', 'B+']], ['Mikä elin poistaa vanhoja punasoluja verenkierrosta?', 'perna', ['haima', 'sappirakko', 'kilpirauhanen']],
    ['Kuinka monta luuta on ihmisen kädessä ranne mukaan lukien?', '27', ['19', '35', '42']], ['Mitä kudosta kynnet ovat pääosin?', 'keratiinia', ['kollageenia', 'kalsiumia', 'rustoa']],
    ['Mikä on suun ja mahalaukun välinen putki?', 'ruokatorvi', ['henkitorvi', 'ohutsuoli', 'kurkunpää']], ['Mikä elin tuottaa sappea?', 'maksa', ['sappirakko', 'haima', 'perna']],
    ['Missä lihaksessa on ihmisen pisin jänne yhteydessä, akillesjänne?', 'pohkeessa', ['reidessä', 'olkavarressa', 'selässä']], ['Mikä on ihmisen polven kansiluu toiselta nimeltään?', 'polvilumpio', ['polvitaive', 'sääriluu', 'polvinivel']],
  ];
  const KEHO_S = ["Aikuisella ihmisellä on % luuta.", "Ihmisen suurin elin on %.", "Ihmiskehon pisin luu on %.", "Ihmiskehon pienin luu on %.", "Insuliinia tuottaa %.", "Ihmisen suurin sisäelin on %.", "Aikuisella on viisaudenhampaat mukaan lukien % hammasta.", "Ihmisen solussa on normaalisti % kromosomia.", "Kehon suurin lihas on %.", "Kilpirauhanen sijaitsee %.", "Verta suodattavat ja virtsaa tuottavat %.", "Silmän värillinen osa on %.", "Kallon ainoa liikkuva luu on %.", "Ihmisellä on yleensä % kylkiluuparia.", "Ihmisen kaularangassa on % nikamaa.", "Happea kuljettavat veressä %.", "Tasapainosta ja liikkeiden koordinaatiosta vastaavat %.", "Iho muodostaa auringonvalossa %.", "Sappinestettä varastoi %.", "Aikuisessa on verta noin %.", "Luuston ja hampaiden tärkein rakennusaine on %.", "Unta säätelee hormoni %.", "Ihmisen sydämessä on % lokeroa.", "Keuhkorakkulat ovat %.", "Aikuisen tavallinen leposyke on %.", "Ihmisen normaali ruumiinlämpö on %.", "Vasara, alasin ja jalustin ovat %.", "Ihmisen pisin hermo on %.", "Punasolujen yleisluovuttajan veriryhmä on %.", "Vanhoja punasoluja verenkierrosta poistaa %.", "Ihmisen kädessä on ranne mukaan lukien % luuta.", "Kynnet ovat pääosin %.", "Suun ja mahalaukun välinen putki on %.", "Sappea tuottaa %.", "Akillesjänne on yhteydessä lihakseen, joka on %.", "Polven kansiluu on toiselta nimeltään %."];
  add('keho', ['Ihmiskeho'], 4, () => {
    const k = rnd(KEHO); const r = three(k[1], k[2]); if (!r) return null;
    return { text: k[0], ...r, ans: k[1], fact: `${k[0]} ${cap(k[1])}.`, wiki: '' };
  });
  // Kielet
  add('kieli maa', ['Kielet'], 2.5, () => {
    const pair = rnd(W.maakielet.filter(([c, l]) => W.maat.slice(0, 120).some(x => x[0] === c) && W.maakielet.filter(x => x[1] === l).length <= 3)); if (!pair) return null;
    const [c, l] = pair; const cc = W.maat.find(x => x[0] === c);
    const bad = new Set(W.maakielet.filter(x => x[1] === l).map(x => x[0]));
    const r = three(c, W.maat.filter(x => !bad.has(x[0]) && (x[2] === cc[2] || Math.random() < .2)).slice(0, 80).map(x => x[0])); if (!r) return null;
    return { text: `Missä maassa ${l} on virallinen kieli?`, ...r, ans: c, fact: `${cap(l)} on maan ${c} virallinen kieli.`, wiki: l };
  });
  add('maan kieli', ['Kielet', 'Maantiede'], 2, () => {
    const c = rnd(maat()); const own = W.maakielet.filter(x => x[0] === c[0]).map(x => x[1]); if (!own.length || own.length > 2) return null;
    const ans = own[0];
    const r = three(ans, [...new Set(W.maakielet.map(x => x[1]))].filter(l => !own.includes(l) && W.kielet.slice(0, 120).some(k => k[0] === l))); if (!r) return null;
    return { text: `Mikä on maan ${c[0]} virallinen kieli?`, ...r, ans, fact: `Maan ${c[0]} virallinen kieli: ${own.join(', ')}.`, q: c[9], wiki: ans };
  });
  add('kirjoitusjärjestelmä', ['Kielet'], 1.2, () => {
    const k = rnd(top(W.kielet.filter(k => k[3]), 80)); if (!k) return null;
    const r = three(k[3], [...new Set(W.kielet.map(x => x[3]).filter(Boolean))].filter(x => x !== k[3])); if (!r) return null;
    return { text: `Millä kirjoitusjärjestelmällä ${k[0]} kirjoitetaan?`, ...r, ans: k[3], fact: `${cap(k[0])}: ${k[3]}.`, q: k[5], wiki: k[0] };
  });
  add('kieliryhmä', ['Kielet'], 1.2, () => {
    const k = rnd(top(W.kielet.filter(k => k[2] && !nz(k[2]).includes(nz(k[0]).slice(0, 4))), 80)); if (!k) return null;
    const r = three(k[2], [...new Set(W.kielet.map(x => x[2]).filter(Boolean))].filter(x => x !== k[2])); if (!r) return null;
    return { text: `Mihin kieliryhmään ${k[0]} kuuluu?`, ...r, ans: k[2], fact: `${cap(k[0])} kuuluu ryhmään ${k[2]}.`, q: k[5], wiki: k[0] };
  });
  // Autot
  add('automerkki maa', ['Autot'], 2.5, () => {
    const b = rnd(W.automerkit.filter(b => b[1])); const r = three(b[1], [...new Set(W.automerkit.map(x => x[1]).filter(Boolean))].filter(x => x !== b[1])); if (!r) return null;
    return { text: `Mistä maasta automerkki ${b[0]} on kotoisin?`, ...r, ans: b[1], fact: `${b[0]} (${b[1]}${b[2] ? ', perustettu ' + b[2] : ''}).`, q: b[7], wiki: b[0] };
  });
  add('automerkki logo', ['Autot'], 2, () => {
    const b = rnd(W.automerkit.filter(b => b[5] && !/wordmark|text/i.test(b[5])));
    const r = three(b[0], W.automerkit.filter(x => x !== b && (x[1] === b[1] || Math.random() < .4)).map(x => x[0])); if (!r) return null;
    return { text: 'Minkä automerkin logo kuvassa on?', ...r, ans: b[0], img: img(b[5]), flag: 1, fact: `${b[0]} (${b[1]}).`, q: b[7], wiki: b[0] };
  });
  add('automerkki perustaja', ['Autot'], .5, () => {
    const b = rnd(W.automerkit.filter(b => b[3] && !nz(b[0]).includes(nz(b[3].split(' ').pop()).slice(0, 4))));
    const r = three(b[3], W.automerkit.filter(x => x[3] && x !== b).map(x => x[3])); if (!r) return null;
    return { text: `Kuka perusti automerkin ${b[0]}?`, ...r, ans: b[3], fact: `${b[0]}: perustaja ${b[3]}${b[2] ? ', ' + b[2] : ''}.`, q: b[7], wiki: b[0] };
  });
  add('automerkki omistaja', ['Autot'], 1, () => {
    const b = rnd(W.automerkit.filter(b => b[4]));
    const r = three(b[4], [...new Set(W.automerkit.map(x => x[4]).filter(Boolean))].filter(x => x !== b[4])); if (!r) return null;
    return { text: `Mikä yhtiö omistaa automerkin ${b[0]}?`, ...r, ans: b[4], fact: `${b[0]} kuuluu yhtiölle ${b[4]}.`, q: b[7], wiki: b[0] };
  });
  add('automalli valmistaja', ['Autot'], 2.5, () => {
    const mc = {}; W.automallit.forEach(x => mc[x[1]] = (mc[x[1]] || 0) + 1);
    const m = rnd(top(W.automallit.filter(m => mc[m[1]] >= 4 && !nz(m[0]).includes(nz(m[1]).slice(0, 4))), 80)); if (!m) return null;
    const r = three(m[1], [...new Set(W.automallit.map(x => x[1]))].filter(x => x !== m[1] && mc[x] >= 4)); if (!r) return null;
    return { text: `Kuka valmistaa tai valmisti auton ${m[0]}?`, ...r, ans: m[1], fact: `${m[0]}: ${m[1]}.`, q: m[6], wiki: m[0], img2: img(m[5]) };
  });
  add('auto kuva', ['Autot'], 1.5, () => {
    const m = rnd(top(W.automallit.filter(m => m[5]), 80));
    const r = three(m[0], W.automallit.filter(x => x !== m && x[1] !== m[1]).slice(0, 200).map(x => x[0])); if (!r) return null;
    return { text: 'Mikä auto kuvassa on?', ...r, ans: m[0], img: img(m[5]), fact: `Kuvassa on ${m[0]}.`, q: m[6], wiki: m[0] };
  });
  // Pelit
  add('peli kehittäjä', ['Pelit'], 2.5, () => {
    const g = rnd(W.videopelit.filter(g => g[1])); const r = three(g[1], [...new Set(W.videopelit.map(x => x[1]).filter(Boolean))].filter(x => x !== g[1])); if (!r) return null;
    return { text: `Kuka kehitti pelin ${g[0]}?`, ...r, ans: g[1], fact: `${g[0]}${g[2] ? ' (' + g[2] + ')' : ''}: ${g[1]}.`, q: g[5], wiki: g[0] };
  });
  add('peli vuosi', ['Pelit'], 2, () => {
    const g = rnd(W.videopelit.filter(g => g[2] && !hasYearIn(g[0], g[2]))); const r = years(g[2], 5); if (!r) return null;
    return { text: `Minä vuonna peli ${g[0]} julkaistiin?`, ...r, ans: String(g[2]), y: g[2], fact: `${g[0]} julkaistiin ${g[2]}.`, q: g[5], wiki: g[0] };
  });
  add('lautapeli vuosi', ['Pelit'], .8, () => {
    const g = rnd(W.lautapelit.filter(g => g[1] > 1800)); if (!g) return null; const r = years(g[1], 12); if (!r) return null;
    return { text: `Minä vuonna lautapeli ${g[0]} julkaistiin?`, ...r, ans: String(g[1]), y: g[1], fact: `${cap(g[0])} julkaistiin ${g[1]}.`, wiki: g[0] };
  });
  // Kirjat
  add('kirjailija maa', ['Kirjat'], 1.5, () => {
    const p = rnd(people(p => p[8].includes('kirjailija') && p[6] && p[6] !== 'Suomi' && W.maat.some(c => c[0] === p[6]), 60)); if (!p) return null;
    const c = W.maat.find(c => c[0] === p[6]);
    const r = three(p[6], W.maat.filter(x => x[2] === c[2] || Math.random() < .2).slice(0, 90).map(x => x[0])); if (!r) return null;
    return { text: `Minkä maan kirjailija ${p[2] ? 'oli' : 'on'} ${p[0]}?`, ...r, ans: p[6], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  add('kirjailijan teos', ['Kirjat'], 2, () => {
    const b = rnd(top(W.kirjat, 60));
    const r = three(b[0], W.kirjat.filter(x => x[1] !== b[1] && Math.abs(x[2] - b[2]) < 60).map(x => x[0])); if (!r) return null;
    return { text: `Minkä teoksen kirjoitti ${b[1]}?`, ...r, ans: b[0], fact: `${b[0]} (${ys(b[2])}), kirjoittaja ${b[1]}.`, q: b[4], wiki: b[0] };
  });
  add('kirjailija syntymä', ['Kirjat'], 1, () => {
    const p = rnd(people(p => p[8][0] === 'kirjailija' && p[1] > 1500, 60)); if (!p) return null;
    const r = years(p[1], 15); if (!r) return null;
    return { text: `Minä vuonna kirjailija ${p[0]} syntyi?`, ...r, ans: String(p[1]), y: p[1], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  // Euroviisut
  const EU = () => W.euroesiintyjat.filter(e => e[1]);
  add('euroviisu maa', ['Euroviisut'], 3, () => {
    const e = rnd(EU().filter(e => e[3] && e[3] <= [0, 3, 10, 30][DIFF])); if (!e) return null;
    const r = three(e[1], [...new Set(EU().map(x => x[1]))].filter(x => x !== e[1])); if (!r) return null;
    return { text: `Euroviisut ${e[2]}: minkä maan edustaja oli ${e[0]}?`, ...r, ans: e[1], fact: `${e[0]} edusti maata ${e[1]} vuonna ${e[2]}${e[3] ? ' ja sijoittui ' + e[3] + '.' : '.'}`, wiki: e[0] };
  });
  add('suomen euroviisu', ['Euroviisut', 'Suomi'], 2, () => {
    const L = EU().filter(e => e[1] === 'Suomi'); const e = rnd(L); if (!e) return null;
    const r = three(e[0], L.filter(x => x !== e && Math.abs(x[2] - e[2]) < 15).map(x => x[0])); if (!r) return null;
    return { text: `Kuka tai mikä esitys edusti Suomea Euroviisuissa vuonna ${e[2]}?`, ...r, ans: e[0], fact: `${e[0]} edusti Suomea vuonna ${e[2]}${e[3] ? ' ja sijoittui ' + e[3] + '.' : '.'}`, wiki: e[0] };
  });
  add('euroviisu vuosi', ['Euroviisut'], 1.5, () => {
    const e = rnd(EU().filter(e => e[3] && e[3] <= 5 && e[2] >= 1975)); if (!e) return null; const r = years(e[2], 5); if (!r) return null;
    return { text: `Minä vuonna ${e[0]} esiintyi Euroviisuissa maan ${e[1]} edustajana?`, ...r, ans: String(e[2]), y: e[2], fact: `${e[0]}, ${e[1]}, ${e[2]} (sija ${e[3]}).`, wiki: e[0] };
  });
  add('euroviisu sija', ['Euroviisut'], 1, () => {
    const e = rnd(EU().filter(e => e[3] && e[2] >= 1990 && W.euroesiintyjat.filter(x => x[2] === e[2] && x[3]).length >= 4)); if (!e) return null;
    const same = W.euroesiintyjat.filter(x => x[2] === e[2] && x[3] && x !== e);
    const p = shuf([e, ...shuf(same).slice(0, 3)]); if (p.length < 4 || new Set(p.map(x => x[3])).size < 4) return null;
    const best = p.slice().sort((a, b) => a[3] - b[3])[0], opts = p.map(x => x[0]);
    return { text: `Kuka näistä sijoittui parhaiten Euroviisuissa ${e[2]}?`, opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(x => [x[0], x[3] + '. sija']), wiki: best[0], cmp: 'eniten', cmpName: 'Paras sijoitus' };
  });
  // Kuninkaalliset ja presidentit
  add('hallitsija maa', ['Kuninkaalliset ja presidentit'], 2.5, () => {
    const k = rnd(top(W.kuninkaalliset.filter(k => k[3]), 80));
    const r = three(k[3], [...new Set(W.kuninkaalliset.map(x => x[3]).filter(Boolean))].filter(x => x !== k[3])); if (!r) return null;
    return { text: `Minkä maan hallitsija ${k[2] ? 'oli' : 'on'} ${k[0]}?`, ...r, ans: k[3], fact: `${k[0]} (${ys(k[1])}–${k[2] ? ys(k[2]) : ''}), ${k[3]}.`, q: k[6], wiki: k[0], img2: img(k[5]) };
  });
  add('hallitsija kuva', ['Kuninkaalliset ja presidentit'], 1.5, () => {
    const k = rnd(top(W.kuninkaalliset.filter(k => k[5]), 60));
    const r = three(k[0], W.kuninkaalliset.filter(x => x !== k && Math.abs(x[1] - k[1]) < 200).map(x => x[0])); if (!r) return null;
    return { text: 'Kuka hallitsija kuvassa on?', ...r, ans: k[0], img: img(k[5]), fact: `${k[0]}, ${k[3]}.`, q: k[6], wiki: k[0] };
  });
  add('hallitsija syntymä', ['Kuninkaalliset ja presidentit'], 1, () => {
    const k = rnd(top(W.kuninkaalliset.filter(k => k[1] > 1000), 60)); const r = years(k[1], 15); if (!r) return null;
    return { text: `Minä vuonna ${k[0]} syntyi?`, ...r, ans: String(k[1]), y: k[1], fact: `${k[0]} syntyi ${k[1]}.`, q: k[6], wiki: k[0], img2: img(k[5]) };
  });
  // Suomen kunnat
  add('kunnan asukasluku', ['Suomen kunnat'], 1.5, () => {
    const k = rnd(W.kunnat.slice(0, [0, 40, 100, 250][DIFF]).filter(k => k[2] > 1000)); if (!k) return null;
    const v = k[2], f = n => fmtN(Math.round(n / (v > 1e5 ? 1000 : v > 1e4 ? 100 : 10)) * (v > 1e5 ? 1000 : v > 1e4 ? 100 : 10));
    const m = rnd([[1, 1.5, 2.2, 3.2], [.65, 1, 1.5, 2.2], [.45, .65, 1, 1.5], [.3, .45, .65, 1]]); const opts = m.map(x => f(v * x)); if (new Set(opts).size < 4) return null;
    return { text: `Kuinka monta asukasta kunnassa ${k[0]} on noin?`, opts, correct: m.indexOf(1), ans: opts[m.indexOf(1)], fact: `Kunnassa ${k[0]} on ${fmtN(v)} asukasta (${k[1]}).`, q: k[5], wiki: k[0] };
  });
  add('kunnan naapuri', ['Suomen kunnat'], 1.2, () => {
    const mk = rnd([...new Set(W.kunnat.map(k => k[1]).filter(Boolean))]); const L = W.kunnat.filter(k => k[1] === mk); if (L.length < 3) return null;
    const k = rnd(L.slice(0, 15)); const r = three(k[0], W.kunnat.filter(x => x[1] !== mk).slice(0, 150).map(x => x[0])); if (!r) return null;
    return { text: `Mikä näistä kunnista kuuluu maakuntaan ${mk}?`, ...r, ans: k[0], fact: `${k[0]} kuuluu maakuntaan ${mk}.`, q: k[5], wiki: k[0] };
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
  // [id, kategoria, aiheet, pankki, arvo, nimi-indeksi, qid-indeksi, kuva-indeksi, muotoilu, ero, [isoin, pienin, isompi, pienempi], kolmen teksti, kahden teksti, vuosimittari?]
  const M = [
    ['joki', 'pisin', ['Maantiede'], () => top(W.joet, 60), j => j[1], 0, 5, 4, v => fmtN(v) + ' km', 1.15, ['pisin', 'lyhyin', 'pidempi', 'lyhyempi'], s => `Mikä näistä joista on ${s}?`, c => `Kumpi joki on ${c}?`],
    ['vuori', 'korkein', ['Maantiede'], () => top(W.vuoret, 60), v => v[1], 0, 5, 4, v => fmtN(v) + ' m', 1.06, ['korkein', 'matalin', 'korkeampi', 'matalampi'], s => `Mikä näistä vuorista on ${s}?`, c => `Kumpi vuori on ${c}?`],
    ['rakennus', 'korkein', ['Maantiede', 'Kulttuuri', 'Historia'], () => top(W.rakennukset.filter(b => b[3] > 15), 50), b => b[3], 0, 7, 4, v => fmtN(v) + ' m', 1.12, ['korkein', 'matalin', 'korkeampi', 'matalampi'], s => `Mikä näistä rakennuksista on ${s}?`, c => `Kumpi rakennus on ${c}?`],
    ['rakennus v', 'vanhin', ['Historia', 'Kulttuuri'], () => top(W.rakennukset.filter(b => b[5]), 50), b => b[5], 0, 7, 4, yrF, 15, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä rakennuksista on ${s}?`, c => `Kumpi on ${c}?`, 1],
    ['järvi', 'suurin', ['Maantiede'], () => top(W.jarvet, 50), j => j[1], 0, 5, 4, km2, 1.2, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä järvistä on pinta-alaltaan ${s}?`, c => `Kumpi järvi on pinta-alaltaan ${c}?`],
    ['saari', 'suurin', ['Maantiede'], () => top(W.saaret, 60), j => j[1], 0, 4, -1, km2, 1.3, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä saarista on pinta-alaltaan ${s}?`, c => `Kumpi saari on pinta-alaltaan ${c}?`],
    ['maa ala', 'suurin', ['Maantiede'], () => top(W.maat.filter(c => c[4] > 200), 60), c => c[4], 0, 9, -1, km2, 1.25, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä maista on pinta-alaltaan ${s}?`, c => `Kumpi maa on pinta-alaltaan ${c}?`],
    ['maa as', 'eniten', ['Maantiede'], () => top(W.maat.filter(c => c[3] > 2e5), 60), c => c[3], 0, 9, -1, v => fmtN(v) + ' asukasta', 1.2, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Missä näistä maista asuu ${s} ihmisiä?`, c => `Kummassa maassa asuu ${c} ihmisiä?`],
    ['kaupunki as', 'eniten', ['Maantiede'], () => top(W.kaupungit, 120), k => k[2], 0, 5, 4, v => fmtN(v) + ' asukasta', 1.15, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Missä näistä kaupungeista asuu ${s} ihmisiä?`, c => `Kummassa kaupungissa asuu ${c} ihmisiä?`],
    ['kunta as', 'eniten', ['Suomi', 'Suomen kunnat'], () => W.kunnat.slice(0, [0, 40, 90, 200][DIFF]), k => k[2], 0, 5, -1, v => fmtN(v) + ' asukasta', 1.12, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Missä näistä kunnista asuu ${s} ihmisiä?`, c => `Kummassa kunnassa asuu ${c} ihmisiä?`],
    ['kunta ala', 'suurin', ['Suomi', 'Suomen kunnat'], () => W.kunnat.slice(0, [0, 60, 120, 250][DIFF]).filter(k => k[3]), k => k[3], 0, 5, -1, km2, 1.25, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä kunnista on pinta-alaltaan ${s}?`, c => `Kumpi kunta on pinta-alaltaan ${c}?`],
    ['sjärvi', 'suurin', ['Suomi'], () => W.sjarvet.slice(0, [0, 25, 50, 110][DIFF]), j => j[1], 0, 3, -1, km2, 1.2, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä Suomen järvistä on ${s}?`, c => `Kumpi järvi on ${c}?`],
    ['eläin', 'painavin', ['Eläimet'], () => top(W.elaimet.filter(e => e[7] > 0), 60), e => e[7], 0, 6, 3, kg, 1.5, ['painavin', 'kevyin', 'painavampi', 'kevyempi'], s => `Mikä näistä eläimistä on ${s}?`, c => `Kumpi eläin on ${c}?`],
    ['ihminen', 'vanhin', ['Musiikki', 'Elokuvat', 'Urheilu', 'Historia', 'Kulttuuri'], (t) => people(PF[t] || (() => true), 60).filter(p => p[1] > 1000), p => p[1], 0, 11, 4, yrF, 3, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Kuka näistä on ${s}?`, c => `Kumpi on ${c}?`, 1],
    ['elinikä', 'pisin', ['Historia', 'Kulttuuri'], (t) => people(p => p[2] && p[1] > 1000 && p[2] - p[1] > 15 && (PF[t] || (() => true))(p), 60), p => p[2] - p[1], 0, 11, 4, v => v + ' vuotta', 1.12, ['pisimpään', 'lyhimmän ajan', 'pidempään', 'lyhyemmän ajan'], s => `Kuka näistä eli ${s}?`, c => `Kumpi eli ${c}?`],
    ['elokuva', 'vanhin', ['Elokuvat'], () => films(), f => f[1], 0, 5, -1, yrF, 2, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä elokuvista on ${s}?`, c => `Kumpi elokuva on ${c}?`, 1],
    ['suomifilmi', 'vanhin', ['Suomi', 'Elokuvat'], () => top(W.selokuvat, 40), f => f[1], 0, 5, -1, yrF, 3, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä kotimaisista elokuvista on ${s}?`, c => `Kumpi elokuva on ${c}?`, 1],
    ['bändi', 'vanhin', ['Musiikki'], () => top(W.bandit, 60), b => b[1], 0, 5, 4, yrF, 3, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä yhtyeistä on ${s}?`, c => `Kumpi yhtye on ${c}?`, 1],
    ['suomibändi', 'vanhin', ['Suomi', 'Musiikki'], () => top(W.sbandit, 50), b => b[1], 0, 4, 3, yrF, 3, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä yhtyeistä on ${s}?`, c => `Kumpi yhtye on ${c}?`, 1],
    ['albumi', 'vanhin', ['Musiikki'], () => top(W.albumit, 60), a => a[2], 0, 4, -1, yrF, 3, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä albumeista on ${s}?`, c => `Kumpi albumi on ${c}?`, 1],
    ['yritys', 'vanhin', ['Tiede', 'Historia'], () => top(W.yritykset.filter(y => y[1]), 60), y => y[1], 0, 5, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä yrityksistä on ${s}?`, c => `Kumpi yritys on ${c}?`, 1],
    ['suomiyritys', 'vanhin', ['Suomi'], () => top(W.syritykset.filter(y => y[1]), 40), y => y[1], 0, 3, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä suomalaisista yrityksistä on ${s}?`, c => `Kumpi yritys on ${c}?`, 1],
    ['seura', 'vanhin', ['Urheilu'], () => top(W.seurat.filter(s => s[3]), 80), s => s[3], 0, 6, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä seuroista on ${s}?`, c => `Kumpi seura on ${c}?`, 1],
    ['kirja', 'vanhin', ['Kulttuuri', 'Kirjat'], () => top(W.kirjat, 60), k => k[2], 0, 4, -1, yrF, 8, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä kirjoista on ${s}?`, c => `Kumpi kirja on ${c}?`, 1],
    ['keksintö', 'vanhin', ['Tiede', 'Historia', 'Keksinnöt'], () => top(W.keksinnot.filter(k => k[2]), 60), k => k[2], 0, 4, -1, yrF, 8, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä keksittiin ${s}?`, c => `Kumpi keksittiin ${c}?`, 1],
    ['alkuaine', 'vanhin', ['Tiede'], () => W.alkuaineet.filter(a => a[4] > 1500), a => a[4], 0, 5, -1, yrF, 8, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä alkuaineista löydettiin ${s}?`, c => `Kumpi alkuaine löydettiin ${c}?`, 1],
    ['tapahtuma', 'vanhin', ['Historia'], () => top(W.tapahtumat.filter(t => !digits(t[0])), 60), t => t[1], 0, 4, -1, yrF, 3, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä alkoi ${s}?`, c => `Kumpi alkoi ${c}?`, 1],
    ['planeetta massa', 'painavin', ['Avaruus'], () => W.planeetat.filter(p => p[1] > 0), p => p[1], 0, 9, 6, v => sci(v) + ' kg', 2, ['massiivisin', 'kevyin', 'massiivisempi', 'kevyempi'], s => `Mikä näistä taivaankappaleista on ${s}?`, c => `Kumpi on ${c}?`],
    ['planeetta etäisyys', 'kauimpana', ['Avaruus'], () => W.planeetat.filter(p => p[8] === 'p' && p[2] > 0), p => p[2], 0, 9, 6, v => fmtN(v / 1e9) + ' milj. km', 1.3, ['kauimpana Auringosta', 'lähimpänä Aurinkoa', 'kauempana Auringosta', 'lähempänä Aurinkoa'], s => `Mikä näistä on ${s}?`, c => `Kumpi on ${c}?`],
    ['planeetta koko', 'suurin', ['Avaruus'], () => W.planeetat.filter(p => p[3] > 0), p => p[3], 0, 9, 6, v => fmtN(v / 500) + ' km (halkaisija)', 1.3, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä taivaankappaleista on halkaisijaltaan ${s}?`, c => `Kumpi on halkaisijaltaan ${c}?`],
    ['planeetta lämpö', 'kuumin', ['Avaruus'], () => W.planeetat.filter(p => p[4] > 0), p => p[4], 0, 9, 6, v => fmtN(v - 273.15) + ' °C', 1.25, ['kuumin', 'kylmin', 'kuumempi', 'kylmempi'], s => `Mikä näistä on pinnaltaan ${s}?`, c => `Kumpi on pinnaltaan ${c}?`],
    ['järvi syvyys', 'syvin', ['Maantiede'], () => top(W.jarvet.filter(j => j[6] > 0), 40), j => j[6], 0, 5, 4, v => fmtN(v) + ' m', 1.3, ['syvin', 'matalin', 'syvempi', 'matalampi'], s => `Mikä näistä järvistä on ${s}?`, c => `Kumpi järvi on ${c}?`],
    ['sjärvi syvyys', 'syvin', ['Suomi', 'Suomen kunnat'], () => W.sjarvet.filter(j => j[4] > 0), j => j[4], 0, 3, -1, v => fmtN(v) + ' m', 1.25, ['syvin', 'matalin', 'syvempi', 'matalampi'], s => `Mikä näistä Suomen järvistä on ${s}?`, c => `Kumpi järvi on ${c}?`],
    ['meri syvyys', 'syvin', ['Maantiede'], () => W.meret.filter(m => m[2] > 0), m => m[2], 0, 4, -1, v => fmtN(v) + ' m', 1.3, ['syvin', 'matalin', 'syvempi', 'matalampi'], s => `Mikä näistä meristä on ${s}?`, c => `Kumpi meri on ${c}?`],
    ['meri ala', 'suurin', ['Maantiede'], () => W.meret.filter(m => m[1] > 0), m => m[1], 0, 4, -1, km2, 1.3, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä meristä on pinta-alaltaan ${s}?`, c => `Kumpi meri on pinta-alaltaan ${c}?`],
    ['lipputulot', 'lipputulot', ['Elokuvat'], () => top(W.elokuvat.filter(f => f[6] > 0), 60), f => f[6], 0, 5, -1, v => money(v), 1.3, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Mikä näistä elokuvista tuotti ${s} lipputuloja?`, c => `Kumpi elokuva tuotti ${c} lipputuloja?`],
    ['budjetti', 'kallein', ['Elokuvat'], () => top(W.elokuvat.filter(f => f[7] > 0), 60), f => f[7], 0, 5, -1, v => money(v), 1.3, ['kallein', 'halvin', 'kalliimpi', 'halvempi'], s => `Mikä näistä elokuvista oli ${s} tehdä?`, c => `Kumpi elokuva oli ${c} tehdä?`],
    ['auto nopeus', 'nopein', ['Autot'], () => W.automallit.filter(a => a[3] > 60), a => a[3], 0, 6, 5, v => v + ' km/h', 1.08, ['nopein', 'hitain', 'nopeampi', 'hitaampi'], s => `Mikä näistä autoista on huippunopeudeltaan ${s}?`, c => `Kumpi auto on huippunopeudeltaan ${c}?`],
    ['etäisyys', 'kauimpana', ['Maantiede'], () => top(W.kaupungit.filter(k => k[6]?.length && k[0] !== 'Helsinki'), 120), k => hki(k[6]), 0, 5, 4, v => fmtN(v) + ' km Helsingistä', 1.25, ['kauimpana Helsingistä', 'lähimpänä Helsinkiä', 'kauempana Helsingistä', 'lähempänä Helsinkiä'], s => `Mikä näistä kaupungeista on ${s}?`, c => `Kumpi kaupunki on ${c}?`],
    ['sulamispiste', 'kuumin', ['Tiede'], () => W.alkuaineet.filter(a => a[6] > 0), a => a[6], 0, 5, -1, v => fmtN(v - 273.15) + ' °C', 1.25, ['korkein sulamispiste', 'matalin sulamispiste', 'korkeampi sulamispiste', 'matalampi sulamispiste'], s => `Millä näistä alkuaineista on ${s}?`, c => `Kummalla on ${c}?`],
    ['kieli puhujat', 'eniten', ['Kielet'], () => W.kielet.filter(k => k[1] > 1e5), k => k[1], 0, 5, -1, v => fmtN(v) + ' puhujaa', 1.4, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Mitä näistä kielistä puhuu ${s} ihmisiä?`, c => `Kumpaa kieltä puhuu ${c} ihmisiä?`],
    ['automerkki', 'vanhin', ['Autot'], () => W.automerkit.filter(a => a[2]), a => a[2], 0, 7, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä automerkeistä on ${s}?`, c => `Kumpi automerkki on ${c}?`, 1],
    ['videopeli', 'vanhin', ['Pelit'], () => W.videopelit.filter(g => g[2]), g => g[2], 0, 5, -1, yrF, 2, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä peleistä on ${s}?`, c => `Kumpi peli on ${c}?`, 1],
    ['lautapeli', 'vanhin', ['Pelit'], () => W.lautapelit.filter(g => g[1] > 1500), g => g[1], 0, -1, -1, yrF, 15, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä peleistä on ${s}?`, c => `Kumpi peli on ${c}?`, 1],
    ['hallitsija', 'vanhin', ['Kuninkaalliset ja presidentit'], () => top(W.kuninkaalliset.filter(k => k[1] > 0), 80), k => k[1], 0, 6, 5, yrF, 5, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Kuka näistä hallitsijoista syntyi ${s}?`, c => `Kumpi syntyi ${c}?`, 1],
    ['hallitsija elinikä', 'pisin', ['Kuninkaalliset ja presidentit'], () => top(W.kuninkaalliset.filter(k => k[1] > 0 && k[2] && k[2] - k[1] > 15), 80), k => k[2] - k[1], 0, 6, 5, v => v + ' vuotta', 1.12, ['pisimpään', 'lyhimmän ajan', 'pidempään', 'lyhyemmän ajan'], s => `Kuka näistä hallitsijoista eli ${s}?`, c => `Kumpi eli ${c}?`],
    ['avaruuslento', 'vanhin', ['Avaruus'], () => top(W.avaruuslennot, 60), m => m[1], 0, 4, -1, yrF, 3, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä avaruuslennoista laukaistiin ${s}?`, c => `Kumpi laukaistiin ${c}?`, 1],
  ];
  const sci = v => { const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(1).replace('.', ',') + ' × 10^' + e; };
  const money = v => v >= 1e9 ? (v / 1e9).toFixed(1).replace('.', ',') + ' mrd. $' : fmtN(v / 1e6) + ' milj. $';
  const hki = ([la, lo]) => { const R = 6371, r = x => x * Math.PI / 180, a = r(60.17), b = r(la), dl = r(lo - 24.94); return Math.round(R * Math.acos(Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dl)))); };
  const PF = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri|säveltäjä/.test(o)), Elokuvat: p => p[8].some(o => /näyttelijä|elokuvaohjaaja/.test(o)), Urheilu: p => !!p[7], Historia: p => p[8].some(o => /poliitikko|tutkimusmatkailija|filosofi|keksijä/.test(o)), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi|säveltäjä/.test(o)) };
  function pickCmp(pool, val, n, gap, isYear) {
    for (let k = 0; k < 80; k++) {
      const p = shuf(pool).slice(0, n);
      if (p.length < n || p.some(x => !val(x))) continue;
      const v = p.map(val).sort((a, b) => a - b);
      let ok = true;
      for (let i = 1; i < n; i++) if (isYear ? v[i] - v[i - 1] < gap : v[i] / v[i - 1] < gap) ok = false;
      if (isYear && v[n - 1] - v[0] > Math.max(60, gap * 16)) ok = false; // vuodet lähekkäin, ettei vastaus ole ilmiselvä
      if (!ok || new Set(p.map(x => nz(x[0]))).size < n) continue;
      return p;
    }
    return null;
  }
  for (const m of M) {
    const [id, cat, topics, pool, val, ni, qi, ii, fmt, gap, w, t3, t2, isYear] = m;
    for (const n of [4]) add('vrt ' + id, topics, 1, (topic) => { // aina neljä (Ilari 2026-12-18), Kumpi?-muoto pois
      const p = pickCmp(pool(topic), val, n, gap, isYear); if (!p) return null;
      const big = Math.random() < .5; // kysytäänkö isointa vai pienintä
      const best = p.slice().sort((a, b) => big ? val(b) - val(a) : val(a) - val(b))[0], opts = p.map(x => x[ni]);
      const word = n >= 3 ? w[big ? 0 : 1] : w[big ? 2 : 3];
      return { cmp: cat, cmpName: CMP[cat], text: n >= 3 ? t3(word) : t2(word), sub: n === 2 ? `${opts[0]} vai ${opts[1]}?` : '', opts, correct: opts.indexOf(best[ni]), ans: best[ni],
        facts: p.map(x => [x[ni], fmt(val(x))]), q: best[qi], wiki: best[ni], img2: ii >= 0 ? img(best[ii]) : '' };
    });
  }
  // vanhat yhden suunnan vertailut korvautuvat yllä olevilla
  for (const t of T) if (['asukkaat eniten', 'asukkaat vähiten', 'pinta-ala suurin', 'pinta-ala pienin', 'kaupunki asukkaat', 'vuori', 'joki pisin', 'joki lyhyin', 'järvi', 'saari', 'kunta asukkaat', 'kunta pinta-ala', 'suomen järvi', 'kuka vanhin', 'vanhin elokuva', 'ensin tapahtui'].includes(t.id)) t.w = 0;

  tagNow();

  /* ===== ERIKOISKIERROKSET ===== */
  // Suosiotaisto: mistä on kirjoitettu eniten eri kielillä (Wikipedian kieliversiot)
  const POPS = [['kunnat', 0, 4, 5, 'kunnista'], ['planeetat', 0, 7, 9, 'taivaankappaleista'], ['ruoat', 0, 2, 4, 'ruoista'], ['automerkit', 0, 6, 7, 'automerkeistä'], ['videopelit', 0, 4, 5, 'peleistä'], ['kielet', 0, 4, 5, 'kielistä'], ['kuninkaalliset', 0, 4, 6, 'hallitsijoista'], ['kirjat', 0, 3, 4, 'kirjoista'], ['keksinnot', 0, 3, 4, 'keksinnöistä'], ['maat', 0, 8, 9, 'maista'], ['kaupungit', 0, 3, 5, 'kaupungeista'], ['ihmiset', 0, 9, 11, 'henkilöistä'], ['elokuvat', 0, 4, 5, 'elokuvista'], ['bandit', 0, 3, 5, 'yhtyeistä'], ['elaimet', 0, 5, 6, 'eläimistä'], ['seurat', 0, 5, 6, 'seuroista'], ['yritykset', 0, 4, 5, 'yrityksistä'], ['vuoret', 0, 3, 5, 'vuorista']];
  add('suosio', ['Sekalainen'], 0, (topic) => {
    const fit = { Maantiede: ['maat', 'kaupungit', 'vuoret'], Musiikki: ['bandit', 'ihmiset'], Elokuvat: ['elokuvat'], Urheilu: ['seurat'], Eläimet: ['elaimet'], Historia: ['ihmiset'], Tiede: ['yritykset'], Kulttuuri: ['ihmiset'], Suomi: ['ihmiset'], Avaruus: ['planeetat'], 'Ruoka ja juoma': ['ruoat'], Autot: ['automerkit'], Pelit: ['videopelit'], Kielet: ['kielet'], 'Kuninkaalliset ja presidentit': ['kuninkaalliset'], Kirjat: ['kirjat'], Keksinnöt: ['keksinnot'], 'Liput ja vaakunat': ['maat'], 'Suomen kunnat': ['kunnat'] }[topic];
    const def = rnd(fit ? POPS.filter(p => fit.includes(p[0])) : POPS);
    let pool = top(W[def[0]], 60);
    if (def[0] === 'ihmiset') pool = pool.filter(p => topic === 'Suomi' ? p[10] : topic === 'Musiikki' ? p[8].some(o => /laulaja|muusikko/.test(o)) : true);
    const p = compare(pool, x => x[def[2]], 1.18); if (!p) return null;
    const best = p.slice().sort((a, b) => b[def[2]] - a[def[2]])[0], opts = p.map(x => x[0]);
    return { special: 'suosio', text: `Mistä näistä ${def[4]} on kirjoitettu Wikipediaan useimmalla kielellä?`, sub: 'Suosiotaisto: mikä on maailmalla tunnetuin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(x => [x[0], x[def[2]] + ' kieltä']), q: best[def[3]], wiki: best[0] };
  });
  // Kuka olen? Vihjeet paljastuvat yksi kerrallaan äänestyksen aikana
  add('kuka olen', ['Sekalainen'], 0, (topic) => {
    const f = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri/.test(o)), Elokuvat: p => p[8].some(o => /näyttelijä|ohjaaja/.test(o)), Urheilu: p => !!p[7], Historia: p => p[8].some(o => /poliitikko|tutkimusmatkailija/.test(o)), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi|säveltäjä/.test(o)), Tiede: p => p[8].some(o => /fyysikko|kemisti|matemaatikko|keksijä|astronautti/.test(o)), Suomi: p => p[10] && p[6] === 'Suomi', Maantiede: p => p[8].some(o => /tutkimusmatkailija|astronautti|poliitikko/.test(o)) }[topic] || (() => true);
    const p = rnd(people(p => f(p) && p[6] && p[8].length && p[1] > 0, 60));
    if (!p) return null;
    const he = p[3] === 'f' ? 'Olen nainen' : p[3] === 'm' ? 'Olen mies' : 'Olen ihminen';
    const decade = Math.floor(p[1] / 10) * 10;
    const clues = [`${he}, ja synnyin ${p[1] < 1800 ? 'vuosisadalla ' + (Math.floor(p[1] / 100) + 1) + '.' : decade + '-luvulla'}.`, `Kansalaisuuteni: ${p[6]}.`, `Ammattini: ${p[8].slice(0, 2).join(', ')}${p[7] ? ' (' + p[7] + ')' : ''}.`, p[2] ? `Kuolin vuonna ${p[2]}.` : 'Olen yhä elossa.'];
    const same = W.ihmiset.filter(x => x !== p && f(x) && x[3] === p[3] && Math.abs(x[1] - p[1]) < 30 && x[8].some(o => p[8].includes(o)));
    const r = three(p[0], (same.length >= 4 ? same : W.ihmiset.filter(x => x !== p && f(x) && x[3] === p[3] && Math.abs(x[1] - p[1]) < 25)).slice(0, 80).map(x => x[0])); if (!r) return null;
    return { special: 'kuka', text: 'Kuka olen?', sub: 'Vihjeet paljastuvat yksi kerrallaan. Mitä aiemmin vastaat, sitä enemmän pisteitä.', clues, ...r, ans: p[0], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  // Vuosilukuarvaus: chat kirjoittaa vuoden, lähin voittaa
  add('vuosiluku', ['Sekalainen'], 0, (topic) => {
    const src = [];
    const T2 = topic && topic !== 'Sekalainen' ? topic : null;
    const want = t => !T2 || t === T2;
    if (want('Historia')) top(W.tapahtumat, 50).filter(t => !digits(t[0]) && t[1] > 1000).forEach(t => src.push([`Minä vuonna alkoi ${t[0]}?`, t[1], t[0], t[4], `${t[0]}: ${ys(t[1])}${t[2] && t[2] !== t[1] ? '–' + ys(t[2]) : ''}.`]));
    if (want('Elokuvat')) films().filter(f => !digits(f[0])).forEach(f => src.push([`Minä vuonna elokuva ${f[0]} sai ensi-iltansa?`, f[1], f[0], f[5], `${f[0]}: ${f[1]}.`]));
    if (want('Musiikki')) top(W.bandit, 60).filter(b => b[1] > 1940).forEach(b => src.push([`Minä vuonna yhtye ${b[0]} perustettiin?`, b[1], b[0], b[5], `${b[0]} perustettiin ${b[1]}.`]));
    if (want('Tiede') || want('Historia')) top(W.yritykset, 60).filter(c => c[1] && c[1] > 1700 && !hasYearIn(c[0], c[1])).forEach(c => src.push([`Minä vuonna ${c[0]} perustettiin?`, c[1], c[0], c[5], `${c[0]} perustettiin ${c[1]}.`]));
    if (want('Suomi')) W.syritykset.slice(0, 50).filter(c => !hasYearIn(c[0], c[1])).forEach(c => src.push([`Minä vuonna ${c[0]} perustettiin?`, c[1], c[0], c[3], `${c[0]} perustettiin ${c[1]}.`]));
    if (want('Urheilu')) W.olympialaiset.filter(o => W.olympialaiset.filter(x => x[2] === o[2] && x[1] === o[1]).length === 1).forEach(o => src.push([`Minä vuonna ${o[2]} isännöi ${o[1] === 'k' ? 'kesäolympialaisia' : 'talviolympialaisia'}?`, o[0], o[2], '', `${o[2]}: ${o[0]}.`]));
    if (want('Tiede')) ELS().filter(e => e[4] > 1600).forEach(e => src.push([`Minä vuonna alkuaine ${e[0]} löydettiin?`, e[4], e[0], e[5], `${cap(e[0])} löydettiin ${e[4]}.`]));
    if (want('Kulttuuri')) top(W.kirjat, 60).filter(b => b[2] > 1500 && !digits(b[0])).forEach(b => src.push([`Minä vuonna ilmestyi teos ${b[0]} (${b[1]})?`, b[2], b[0], b[4], `${b[0]} ilmestyi ${b[2]}.`]));
    if (want('Avaruus')) top(W.avaruuslennot, 60).forEach(m => src.push([`Minä vuonna avaruuslento ${m[0]} laukaistiin?`, m[1], m[0], m[4], `${m[0]} laukaistiin ${m[1]}.`]));
    if (want('Keksinnöt')) top(W.keksinnot.filter(k => k[2] > 1400 && !digits(k[0])), 60).forEach(k => src.push([`Minä vuonna ${k[0]} keksittiin?`, k[2], k[0], k[4], `${cap(k[0])}: ${k[1]}, ${k[2]}.`]));
    if (want('Pelit')) W.videopelit.filter(g => g[2] && !hasYearIn(g[0], g[2])).forEach(g => src.push([`Minä vuonna peli ${g[0]} julkaistiin?`, g[2], g[0], g[5], `${g[0]} julkaistiin ${g[2]}.`]));
    if (want('Kirjat')) top(W.kirjat, 60).filter(b => b[2] > 1500 && !digits(b[0])).forEach(b => src.push([`Minä vuonna ilmestyi teos ${b[0]} (${b[1]})?`, b[2], b[0], b[4], `${b[0]} ilmestyi ${b[2]}.`]));
    if (want('Euroviisut')) W.euroviisut.filter(e => e[0] >= 1960).forEach(e => src.push([`Minä vuonna ${e[1]} voitti Euroviisut?`, e[0], e[1], '', `${e[1]} voitti Euroviisut ${e[0]} (${e[3]}).`]));
    if (want('Kuninkaalliset ja presidentit')) top(W.kuninkaalliset.filter(k => k[1] > 1000), 60).forEach(k => src.push([`Minä vuonna ${k[0]} syntyi?`, k[1], k[0], k[6], `${k[0]} syntyi ${k[1]}.`]));
    if (want('Autot')) W.automerkit.filter(a => a[2] && !hasYearIn(a[0], a[2])).forEach(a => src.push([`Minä vuonna automerkki ${a[0]} perustettiin?`, a[2], a[0], a[7], `${a[0]} perustettiin ${a[2]}.`]));
    if (!src.length || T2 === 'Maantiede' || T2 === 'Eläimet') top(W.tapahtumat, 50).filter(t => !digits(t[0]) && t[1] > 1500).forEach(t => src.push([`Minä vuonna alkoi ${t[0]}?`, t[1], t[0], t[4], `${t[0]}: ${t[1]}.`]));
    const s = rnd(src); if (!s) return null;
    const tol = s[1] >= 1900 ? 3 : s[1] >= 1700 ? 10 : 25;
    return { special: 'vuosi', text: s[0], sub: `Kirjoita vuosiluku chattiin. Lähin voittaa, yli ${tol} vuotta pieleen mennyt juo.`, opts: [], correct: -1, y: s[1], tol, ans: String(s[1]), fact: s[4], q: s[3], wiki: s[2] };
  }, 'year');
  // Mihin artikkeliin lause kuuluu? Lause haetaan pelin aikana Wikipediasta (vaatii verkon)
  add('lause', ['Sekalainen'], 0, (topic) => {
    const fit = { Maantiede: 'maat', Musiikki: 'bandit', Elokuvat: 'elokuvat', Urheilu: 'seurat', Eläimet: 'elaimet', Tiede: 'alkuaineet', Kulttuuri: 'kirjat', Suomi: 'kunnat', Historia: 'tapahtumat', Avaruus: 'planeetat', 'Ruoka ja juoma': 'ruoat', Autot: 'automerkit', Pelit: 'videopelit', Kirjat: 'kirjat', Kielet: 'kielet', 'Kuninkaalliset ja presidentit': 'kuninkaalliset', 'Suomen kunnat': 'kunnat', Keksinnöt: 'keksinnot', 'Liput ja vaakunat': 'maat', Euroviisut: 'bandit' }[topic] || rnd(['maat', 'elokuvat', 'bandit', 'elaimet', 'tapahtumat']);
    const pool = top(W[fit], 40); const a = rnd(pool);
    const r = three(a[0], pool.filter(x => x !== a).map(x => x[0])); if (!r) return null;
    return { special: 'lause', text: 'Mihin artikkeliin tämä Wikipedia-lause kuuluu?', ...r, ans: a[0], wiki: a[0], needLause: 1 };
  });

  const TOPICS = ['Sekalainen', 'Maantiede', 'Suomi', 'Musiikki', 'Elokuvat', 'Urheilu', 'Historia', 'Eläimet', 'Tiede', 'Kulttuuri', 'Keksinnöt', 'Avaruus', 'Ruoka ja juoma', 'Liput ja vaakunat', 'Ihmiskeho', 'Kielet', 'Autot', 'Pelit', 'Kirjat', 'Euroviisut', 'Kuninkaalliset ja presidentit', 'Suomen kunnat'];
  /* ===== UUDET ERIKOISKIERROKSET (Ilari 2026-12-18) ===== */
  // Järjestä: neljä asiaa vanhimmasta uusimpaan, chat vastaa esim. "bdac"
  add('järjestä', ['Sekalainen'], 0, (topic) => {
    const rows = M.filter(m => m[13] && (topic === 'Sekalainen' || !topic || m[2].includes(topic)));
    for (let k = 0; k < 30; k++) {
      const m = rnd(rows.length ? rows : M.filter(m => m[13])); const [id, , , pool, val, ni, qi, , fmt, gap] = m;
      const p = pickCmp(pool(topic), val, 4, Math.max(2, gap), 1); if (!p) continue;
      const items = p.map(x => x[ni]); const order = p.map((x, i) => [val(x), 'abcd'[i]]).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
      return { special: 'jarjesta', text: 'Järjestä vanhimmasta uusimpaan', sub: 'Kirjoita chattiin neljä kirjainta, esim. bdac. Ensimmäinen on vanhin.', items, order, ans: order.toUpperCase(), opts: [], correct: -1,
        facts: p.slice().sort((a, b) => val(a) - val(b)).map(x => [x[ni], fmt(val(x))]), q: p[0][qi], wiki: p[0][ni] };
    }
    return null;
  }, 'order');
  // Valhe joukossa: kolme väitettä, joista yksi on keksitty
  const CLAIMS = [
    () => { const c = rnd(maat().filter(c => c[1])); const f = rnd(W.maat.filter(x => x[2] === c[2] && x[1] && x !== c)); return f && [`Maan ${c[0]} pääkaupunki on ${c[1]}.`, `Maan ${c[0]} pääkaupunki on ${f[1]}.`]; },
    () => { const f = rnd(films().filter(f => f[2]?.length)); const o = rnd(films().filter(x => x[2]?.length && x[2][0] !== f[2][0] && Math.abs(x[1] - f[1]) < 20)); return o && [`Elokuvan ${f[0]} ohjasi ${f[2][0]}.`, `Elokuvan ${f[0]} ohjasi ${o[2][0]}.`]; },
    () => { const b = rnd(top(W.kirjat, 60)); const o = rnd(W.kirjat.filter(x => x[1] !== b[1] && Math.abs(x[2] - b[2]) < 60)); return o && [`Teoksen ${b[0]} kirjoitti ${b[1]}.`, `Teoksen ${b[0]} kirjoitti ${o[1]}.`]; },
    () => { const e = rnd(ELS()); const o = rnd(W.alkuaineet.slice(0, 60).filter(x => x !== e && x[1][0] === e[1][0])) || rnd(W.alkuaineet.slice(0, 60).filter(x => x !== e)); return [`Alkuaineen ${e[0]} kemiallinen merkki on ${e[1]}.`, `Alkuaineen ${e[0]} kemiallinen merkki on ${o[1]}.`]; },
    () => { const b = rnd(top(W.bandit, 60).filter(b => b[1] > 1950)); const d = rnd([-1, 1]) * (3 + Math.floor(Math.random() * 6)); return [`Yhtye ${b[0]} perustettiin vuonna ${b[1]}.`, `Yhtye ${b[0]} perustettiin vuonna ${b[1] + d}.`]; },
    () => { const v = rnd(top(W.vuoret, 50).filter(v => v[2])); const o = rnd(W.maat.filter(c => c[0] !== v[2] && c[3] > 5e6)); return [`Vuori ${v[0]} sijaitsee maassa ${v[2]}.`, `Vuori ${v[0]} sijaitsee maassa ${o[0]}.`]; },
    () => { const k = rnd(top(W.keksinnot, 60)); const o = rnd(W.keksinnot.filter(x => x[1] !== k[1])); return [`${cap(k[0])}: keksijä tai löytäjä on ${k[1]}.`, `${cap(k[0])}: keksijä tai löytäjä on ${o[1]}.`]; },
    () => { const p = rnd(people(p => p[1] > 1800, 80)); const d = rnd([-1, 1]) * (4 + Math.floor(Math.random() * 9)); return [`${p[0]} syntyi vuonna ${p[1]}.`, `${p[0]} syntyi vuonna ${p[1] + d}.`]; },
    () => { const e = rnd(W.euroviisut); const o = rnd(W.euroviisut.filter(x => x[3] !== e[3])); return o && [`${e[1]} voitti Euroviisut vuonna ${e[0]} maalle ${e[3]}.`, `${e[1]} voitti Euroviisut vuonna ${e[0]} maalle ${o[3]}.`]; },
    () => { const k = rnd(W.kunnat.slice(0, 120).filter(k => k[1])); const o = rnd([...new Set(W.kunnat.map(x => x[1]))].filter(x => x && x !== k[1])); return [`${k[0]} kuuluu maakuntaan ${k[1]}.`, `${k[0]} kuuluu maakuntaan ${o}.`]; },
    () => { const b = rnd(W.automerkit.filter(b => b[1])); const o = rnd([...new Set(W.automerkit.map(x => x[1]).filter(x => x && x !== b[1]))]); return [`Automerkki ${b[0]} on kotoisin maasta ${b[1]}.`, `Automerkki ${b[0]} on kotoisin maasta ${o}.`]; },
    () => { const i = Math.floor(Math.random() * KEHO.length), k = KEHO[i], f = KEHO_S[i]; if (!f) return null; return [f.replace('%', k[1]), f.replace('%', rnd(k[2]))]; },
  ];
  add('valhe', ['Sekalainen'], 0, () => {
    const gens = shuf(CLAIMS).slice(0, 4); const pairs = gens.map(g => { try { return g(); } catch { return null; } });
    if (pairs.some(p => !p || p[0] === p[1])) return null;
    const lie = Math.floor(Math.random() * 4);
    const opts = pairs.map((p, i) => i === lie ? p[1] : p[0]);
    return { special: 'valhe', text: 'Mikä näistä väitteistä on valhe?', sub: 'Kolme väitettä on totta, yksi on keksitty.', opts, correct: lie, ans: opts[lie], fact: 'Totuus: ' + pairs[lie][0], wiki: '' };
  });
  // Kartta-arvaus: kaupunki merkitty maailmankartalle
  const dist = (a, b) => { const r = x => x * Math.PI / 180; return 6371 * Math.acos(Math.min(1, Math.sin(r(a[0])) * Math.sin(r(b[0])) + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.cos(r(b[1] - a[1])))); };
  add('kartta', ['Sekalainen'], 0, () => {
    const L = top(W.kaupungit.filter(k => k[6]?.length), 120); const k = rnd(L);
    const c = W.maat.find(c => c[0] === k[1]); const near = W.kaupungit.filter(x => x !== k && x[6]?.length && dist(x[6], k[6]) > 900 && (c ? W.maat.find(m => m[0] === x[1])?.[2] === c[2] : true));
    const r = three(k[0], (near.length >= 3 ? near : W.kaupungit.filter(x => x !== k && x[6]?.length && dist(x[6], k[6]) > 900)).slice(0, 120).map(x => x[0])); if (!r) return null;
    return { special: 'kartta', text: 'Mikä kaupunki on merkitty kartalle?', ...r, ans: k[0], map: k[6], fact: `${k[0]} (${k[1]}), ${fmtN(k[2])} asukasta.`, q: k[5], wiki: k[0], img2: img(k[4]) };
  });
  // Kuvan zoomaus: kuva tarkentuu ja loitontuu pikkuhiljaa
  const ZOOMT = ['eläinkuva', 'lippu', 'kasvot', 'maalaus', 'vaakuna maa', 'auto kuva', 'ruoka kuva', 'hallitsija kuva', 'planeetta kuva', 'automerkki logo', 'juoma kuva'];
  add('zoom', ['Sekalainen'], 0, (topic) => {
    const c = T.filter(t => ZOOMT.includes(t.id) && (topic === 'Sekalainen' || t.topics.includes(topic)));
    for (let k = 0; k < 8; k++) { const t = rnd(c.length ? c : T.filter(t => ZOOMT.includes(t.id))); const q = t.make(topic); if (q?.img) return Object.assign(q, { special: 'zoom', zoom: [20 + Math.random() * 60, 20 + Math.random() * 60], sub: 'Kuva loitontuu pikkuhiljaa. Mitä aiemmin vastaat, sitä enemmän pisteitä.' }); }
    return null;
  });
  // Lähimmäs: chat arvaa luvun, kauimpana olleet juovat
  add('lahimmas', ['Sekalainen'], 0, (topic) => {
    const src = [
      () => { const b = rnd(top(W.rakennukset.filter(b => b[3] > 20), 50)); return [`Kuinka korkea on ${b[0]} (metreinä)?`, b[3], 'm', b[0], b[7], img(b[4])]; },
      () => { const v = rnd(top(W.vuoret, 50)); return [`Kuinka korkea on ${v[0]} (metreinä)?`, v[1], 'm', v[0], v[5], img(v[4])]; },
      () => { const j = rnd(top(W.joet, 50)); return [`Kuinka pitkä on ${j[0]} (kilometreinä)?`, j[1], 'km', j[0], j[5], img(j[4])]; },
      () => { const k = rnd(W.kunnat.slice(0, 60)); return [`Kuinka monta asukasta on kunnassa ${k[0]}?`, k[2], 'asukasta', k[0], k[5], '']; },
      () => { const c = rnd(maat().filter(c => c[3] > 1e6)); return [`Kuinka monta asukasta maassa ${c[0]} on (miljoonina)?`, Math.round(c[3] / 1e5) / 10, 'milj.', c[0], c[9], img(c[5])]; },
      () => { const j = rnd(W.jarvet.filter(j => j[6] > 0)); return [`Kuinka syvä on ${j[0]} syvimmästä kohdastaan (metreinä)?`, j[6], 'm', j[0], j[5], img(j[4])]; },
      () => { const a = rnd(W.automallit.filter(a => a[3] > 100)); return [`Mikä on auton ${a[0]} huippunopeus (km/h)?`, a[3], 'km/h', a[0], a[6], img(a[5])]; },
      () => { const e = rnd(W.alkuaineet.filter(e => e[2] <= 92)); return [`Mikä on alkuaineen ${e[0]} järjestysluku?`, e[2], '', e[0], e[5], '']; },
      () => { const p = rnd(W.planeetat.filter(p => p[8] === 'p' && p[3])); return [`Mikä on taivaankappaleen ${p[0]} halkaisija (kilometreinä)?`, Math.round(p[3] / 500), 'km', p[0], p[9], img(p[6])]; },
    ];
    const s = rnd(src)(); if (!s || !s[1]) return null;
    const v = s[1], tol = Math.max(v < 50 ? 2 : 0, v * .15);
    return { special: 'lahimmas', num: 1, unit: s[2], text: s[0], sub: `Kirjoita luku chattiin. Lähin voittaa, yli 15 % pieleen mennyt juo.`, opts: [], correct: -1, y: v, tol, ans: fmtN(v) + (s[2] ? ' ' + s[2] : ''), fact: `${s[3]}: ${String(v).replace('.', ',')} ${s[2]}.`, q: s[4], wiki: s[3], img2: s[5] };
  }, 'year');
  // Yhteinen nimittäjä: mikä yhdistää nämä kolme?
  const GROUPS = [
    () => { const by = {}; top(W.kaupungit, 200).forEach(k => (by[k[1]] ??= []).push(k[0])); return ['maa', by, x => `Ne ovat maassa ${x}`]; },
    () => { const by = {}; W.elokuvat.forEach(f => f[2]?.[0] && (by[f[2][0]] ??= []).push(f[0])); return ['ohjaaja', by, x => `Ohjaaja on ${x}`]; },
    () => { const by = {}; W.kirjat.forEach(b => (by[b[1]] ??= []).push(b[0])); return ['kirjailija', by, x => `Kirjoittaja on ${x}`]; },
    () => { const by = {}; W.albumit.concat(W.salbumit).forEach(a => (by[a[1]] ??= []).push(a[0])); return ['artisti', by, x => `Ne ovat artistin ${x} albumeja`]; },
    () => { const by = {}; W.kunnat.forEach(k => k[1] && (by[k[1]] ??= []).push(k[0])); return ['maakunta', by, x => `Ne ovat maakunnassa ${x}`]; },
    () => { const by = {}; people(p => p[7], 300).forEach(p => (by[p[7]] ??= []).push(p[0])); return ['laji', by, x => `Laji: ${x}`]; },
    () => { const by = {}; W.ruoat.forEach(f => (by[f[1]] ??= []).push(f[0])); return ['ruoka', by, x => `Ne ovat kotoisin maasta ${x}`]; },
    () => { const by = {}; W.automallit.forEach(a => (by[a[1]] ??= []).push(a[0])); return ['auto', by, x => `Valmistaja on ${x}`]; },
    () => { const by = {}; W.elaimet.forEach(e => e[4] && (by[e[4]] ??= []).push(e[0])); return ['eläin', by, x => `Ne kuuluvat ryhmään ${x}`]; },
  ];
  add('nimittaja', ['Sekalainen'], 0, () => {
    const [, by, fmt] = rnd(GROUPS)(); const keys = Object.keys(by).filter(k => k && by[k].length >= 3); if (keys.length < 4) return null;
    const key = rnd(keys); const items = shuf(by[key]).slice(0, 3); const r = three(key, keys.filter(k => k !== key)); if (!r) return null;
    return { special: 'nimittaja', text: 'Mikä yhdistää nämä kolme?', sub: items.join(' · '), clues: items, ...r, opts: r.opts.map(fmt), ans: fmt(key), fact: `${items.join(', ')}. ${fmt(key)}.`, wiki: key };
  });
  // Arvaa artikkeli: johdanto paljastuu lause kerrallaan (Wikipediasta pelin aikana; ilman verkkoa vihjeet Wikidatasta)
  add('arvaa', ['Sekalainen'], 0, (topic) => {
    const pick = rnd([
      () => { const p = rnd(people(p => p[6] && p[8].length, 40)); return p && [p[0], [p[0].split(' ').pop()], [`Henkilö, ${p[2] ? 'eli ' + ys(p[1]) + '–' + ys(p[2]) : 'syntynyt ' + ys(p[1])}.`, `Kansalaisuus: ${p[6]}.`, `Ammatti: ${p[8].slice(0, 2).join(', ')}${p[7] ? ' (' + p[7] + ')' : ''}.`, cap(p[5] || '')], p[11], img(p[4])]; },
      () => { const c = rnd(maat()); return [c[0], [], [`Valtio maanosassa ${c[2]}.`, `Asukkaita noin ${fmtN(c[3] / 1e6)} miljoonaa.`, `Valuutta: ${c[6] || 'tuntematon'}.`, `Pääkaupunki: ${c[1]}.`], c[9], img(c[5])]; },
      () => { const f = rnd(films()); return [f[0], [], [`Elokuva vuodelta ${f[1]}.`, `Tuotantomaa: ${f[3] || 'tuntematon'}.`, `Ohjaaja: ${(f[2] || []).join(', ')}.`], f[5], '']; },
      () => { const b = rnd(top(W.bandit, 60)); return [b[0], [], [`Yhtye, perustettu ${b[1]}.`, `Kotimaa: ${b[2] || 'tuntematon'}.`, W.albumit.find(a => a[1] === b[0]) ? `Kuuluisa albumi: ${W.albumit.find(a => a[1] === b[0])[0]}.` : ''], b[5], img(b[4])]; },
      () => { const k = rnd(top(W.kaupungit, 80)); return [k[0], [], [`Kaupunki, jossa asuu noin ${fmtN(Math.round(k[2] / 1e5) / 10)} miljoonaa ihmistä.`, `Maa: ${k[1]}.`], k[5], img(k[4])]; },
    ])();
    if (!pick) return null;
    const [ans, alts, clues, q, im] = pick;
    return { special: 'arvaa', text: 'Arvaa artikkeli', sub: 'Wikipedia-artikkelin johdanto paljastuu lause kerrallaan. Ei vaihtoehtoja a–d: kirjoita artikkelin nimi chattiin. Jos chat ehtii ennen juontajaa, juontaja juo.', ans, alts: [ans, ...alts].filter(a => a && a.length >= 3), clues: clues.filter(Boolean), opts: [], correct: -1, q, wiki: ans, img2: im, needIntro: 1 };
  }, 'free');
  // Wiki-kilpajuoksu: peli hoitaa kulun (linkit haetaan Wikipediasta)
  const HUBS = ['Suomi', 'Yhdysvallat', 'Toinen maailmansota', 'Eurooppa', 'Jalkapallo', 'Olympialaiset', 'Kuu', 'Rooman valtakunta', 'Elokuva', 'Rock', 'Kristinusko', 'Japani', 'Napoleon I', 'Internet', 'Aurinko', 'Saksa', 'Ranska', 'Venäjä', 'Kiina', 'Englannin kieli'];
  add('kilpa', ['Sekalainen'], 0, () => {
    const pool = rnd([() => top(W.elaimet, 80), () => top(W.keksinnot, 60), () => top(W.elokuvat, 80), () => people(p => p[10], 80), () => top(W.ruoat, 50), () => top(W.kaupungit, 120)])();
    const a = rnd(pool); const target = rnd(HUBS);
    if (!a || nz(a[0]) === nz(target)) return null;
    return { special: 'kilpa', text: `Wiki-kilpajuoksu: ${cap(a[0])} → ${target}`, start: cap(a[0]), target, ans: target, opts: [], correct: -1, wiki: target };
  }, 'race');

  const byTopic = t => T.filter(x => x.w > 0 && (t === 'Sekalainen' || x.topics.includes(t)));
  const lastTypes = [];
  function make(topic, special) {
    for (let k = 0; k < 80; k++) {
      let ty;
      if (special) ty = T.find(x => x.id === special);
      else {
        const all = byTopic(topic), back = Math.min(3, all.length - 2);
        const list = all.filter(x => back < 1 || !lastTypes.slice(-back).includes(x.id)); // sama tyyppi ei heti uudestaan
        let sum = 0; const ws = list.map(x => (sum += x.w)); const r = Math.random() * sum; ty = list[ws.findIndex(v => v >= r)];
      }
      if (!ty) return null;
      const tp = topic === 'Sekalainen' && !special ? rnd(ty.topics) : topic;
      let q = null; try { q = ty.make(tp); } catch (e) { q = null; }
      if (!q || (!['year', 'order', 'free', 'race'].includes(ty.kind) && (!q.opts || q.opts.length !== 4 || q.correct < 0))) continue;
      const key = q.text + '|' + q.ans;
      if (used.has(key) || used.has('a|' + nz(q.ans) + '|' + ty.id)) continue;
      used.add(key); used.add('a|' + nz(q.ans) + '|' + ty.id);
      lastTypes.push(ty.id);
      return Object.assign({ type: ty.id, kind: ty.kind, topic: tp }, q);
    }
    return null;
  }
  const used = new Set();
  return { make, TOPICS, types: T, setDiff: d => { DIFF = d; }, reset: () => { used.clear(); lastTypes.length = 0; }, nz };
})();
