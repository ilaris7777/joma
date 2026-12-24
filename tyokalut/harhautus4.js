// väärät vaihtoehdot (Ilari 2026-12-18): aina neljä vaihtoehtoa, kolme harhautusta. Noin 30 harhautustapaa:
// biisikohtaiset (x: [tapa, artisti, nimi]) + tietokannasta lasketut (gd/bp/wd/xg/mx/da/dy/tp/sw2).
// Tärkeintä: vaihtoehtojen RAKENNE ei saa paljastaa oikeaa. Siksi kysymykselle arvotaan ensin muoto
// (kuinka monta vaihtoehtoa jakaa saman artistin tai nimen) ja oikean vastauksen paikka muodossa niin,
// että jokainen paikka on yhtä todennäköinen. Esim. kun kaksi vaihtoehtoa on samalta artistilta, oikea on
// puolet kerroista se yksinäinen, eikä "kaksi samaa artistia = toinen niistä" -päättely toimi.
const mainA = a => a.split(' ft. ')[0];
const nz = x => String(x).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
// Kuka biisillä on: pääartisti, " ft. " -vieraat, m-kentän artistit (videon otsikosta) ja saman tekijän muut nimet (ARTISTI_ALIAS).
// Kukaan heistä ei saa olla harhautuksena, koska vastaus olisi oikein. Ke$ha = Kesha, "DJ X" = X, "The X" = X.
const artSplit = a => String(a).split(/\s*(?:&|\/\\|,| and | ja | ft\. | feat\. | x | vs\.? )\s*/i).filter(Boolean);
const aKey = a => { const t = String(a).replace(/\$/g, 's'); return nz(t.replace(/^(?:dj|the)\s+/i, '')) || nz(t); };
let ALX = null; const ASET = new Map();
function aSet(a) {
  let r = ASET.get(a); if (r) return r;
  if (!ALX) { ALX = new Map(); for (const l of globalThis.ARTISTI_ALIAS || []) { const k = l.map(aKey); for (const x of k) ALX.set(x, [...(ALX.get(x) || []), ...k]); } }
  r = new Set([a, ...artSplit(a)].map(aKey).filter(Boolean)); for (const k of [...r]) for (const x of ALX.get(k) || []) r.add(x);
  ASET.set(a, r); return r;
}
const onBy = s => new Set([mainA(s.a), ...artSplit(s.a), ...(s.m || [])].flatMap(a => [...aSet(a)]));
const onSong = (a, on) => [a, ...artSplit(a)].some(x => on.has(aKey(x)));
const DW = { an: .3, pl: .5, ri: .6, tr: .6, ly: 1, sa: .8, da: .7, yr: .9, ra: .9, mx: .7, ty: .9, gd: .6, bp: .6, wd: .7, xg: .4, dy: .9, sw2: .6 }; // muut 1.25 (ovelat)
const VAR = new Set(['an', 'pl', 'ri', 'tr']); // oikean nimen muunnelmat: vain yksi per kysymys
const TSAME = new Set(['sw', 'hm']);           // tavat, joissa nimi on sama kuin oikean ('ft' = biisin vieras, siis oikea vastaus: ei käytetä)
// 32 = kovat genret omana perheenään: niitä on yli 70 % biiseistä, joten yhteisessä perheessä ne valtaisivat muiden genrejen harhautukset
const GFAM = g => ({ 'EDM': 1, 'Hardstyle': 32, 'Hardcore': 32, 'Trance': 32, '303': 32, 'Dubstep': 1, "90's dance": 1 | 8, "80's disco": 8, 'Synthwave': 8, 'Pop': 4 | 8, '2000-luvun hitit': 4, 'Hip hop': 4, 'R&B': 4, 'Rock': 2, 'Metal': 2, 'Heavy': 2, 'Suomirock 80–90': 2 | 16, 'Suomalainen iskelmä': 16, 'Suomi': 2 | 4 | 16 })[g] || 0;
// muodot: [nimi, paino]. Paino on valittu niin, että oikean paikka on tasan arvottu (in:out = paikkojen suhde).
const SHAPES = [['diff', .45], ['same', .11], ['31in', .09], ['31out', .03], ['211in', .14], ['211out', .14], ['22', .12]];
// artistihakemisto: kaikki tunnetut (artisti, nimi)-parit biiseistä ja kaikkien biisien harhautuksista
let DIX = null;
function dix() {
  if (DIX) return DIX; DIX = new Map();
  const put = (a, t, s) => { if (!a || !t) return; const k = nz(a); if (!k) return; let e = DIX.get(k);
    if (!e) DIX.set(k, e = { a, fi: !!s.fi, gm: 0, ts: new Map() }); e.gm |= GFAM(s.g); const tk = nz(t); if (tk && !e.ts.has(tk)) e.ts.set(tk, t); };
  for (const s of SONGS) { if (s.n) continue; put(mainA(s.a), s.t, s); for (const [, a, t] of s.x || []) put(a, t, s); }
  return DIX;
}
const nearT = (t, T) => { const a = nz(t); return !a || a === T || (a.length >= 4 && T.length >= 4 && (a.includes(T) || T.includes(a))); };
function dbDecoys(s) {
  const A = nz(mainA(s.a)), out = [], other = SONGS.filter(o => !o.n && o.id !== s.id && nz(mainA(o.a)) !== A && !!o.fi === !!s.fi);
  const take = (arr, code, f, n = 1) => { for (const o of shuffle(arr).slice(0, n)) out.push(f ? f(o) : [code, mainA(o.a), o.t]); };
  take(other.filter(o => o.g === s.g && (!s.y || !o.y || Math.abs(o.y - s.y) <= 8)), 'gd', 0, 2);
  const era = o => !s.y || !o.y || Math.abs(o.y - s.y) <= 12;
  take(other.filter(o => o.g === s.g && era(o) && o.bpm && s.bpm && Math.abs(o.bpm - s.bpm) <= 3), 'bp');
  const words = s.t.toLowerCase().split(/[^a-zåäö0-9]+/).filter(w => w.length >= 4);
  take(other.filter(o => GFAM(o.g) & GFAM(s.g) && era(o) && words.some(w => o.t.toLowerCase().split(/[^a-zåäö0-9]+/).includes(w))), 'wd', 0, 2);
  take(other.filter(o => o.g !== s.g && GFAM(o.g) & GFAM(s.g) && o.y && s.y && Math.abs(o.y - s.y) <= 1), 'xg');
  take(other.filter(o => o.g === s.g), 'mx', o => ['mx', mainA(s.a), o.t]);
  return out;
}
function wpick(arr, w) { let sum = 0; const ws = arr.map(x => (sum += Math.max(0, w(x)))); if (!sum) return null; const r = Math.random() * sum; return arr[ws.findIndex(v => v >= r)]; }
function pickDecoys(s) {
  const Ad = mainA(s.a), A = nz(Ad), T = nz(s.t), D = dix(), on = onBy(s);
  S.cuse ??= {};
  const w = ([c]) => (DW[c] ?? 1.25) / (1 + (S.cuse[c] || 0) * .4) * (S.lastCodes?.includes(c) ? .3 : 1);
  const own = (s.x || []).map(d => [...d]);
  if (!own.length && s.d) s.d.forEach(x => { const [a, t] = x.split(' – '); own.push([nz(a) === A ? 'sa' : nz(t) === T ? 'sw' : 'ra', a, t]); });
  const seen = new Set([A + '|' + T]);
  const uniq = d => { const k = nz(d[1]) + '|' + nz(d[2]); if (!d[1] || !d[2] || seen.has(k)) return false; seen.add(k); return true; };
  const all = [...own, ...dbDecoys(s)].filter(d => nz(d[1]) === A || !onSong(d[1], on)).filter(uniq);
  // R = oikean artistin harhautukset, O = muiden artistien (nimi eri), TS = muu artisti + oikea nimi
  const R = all.filter(d => nz(d[1]) === A && !nearT(d[2], T) || nz(d[1]) === A && VAR.has(d[0]) && nz(d[2]) !== T).map(d => [d[0], Ad, d[2]]);
  for (const [tk, t] of D.get(A)?.ts || []) if (!nearT(t, T) && uniq([0, Ad, t])) R.push(['da', Ad, t]);
  const O = all.filter(d => nz(d[1]) !== A && !nearT(d[2], T) && !nz(s.a).includes(nz(d[1])));
  const TS = all.filter(d => nz(d[1]) !== A && nz(d[2]) === T && TSAME.has(d[0]));
  // artistit, joilla on monta nimeä (Y-ryhmät): uskottavimmat ensin (tämän biisin harhautusartistit, sitten saman genreperheen)
  const yTitles = k => [...(D.get(k)?.ts || [])].filter(([, t]) => !nearT(t, T)).map(([, t]) => t);
  const yCand = n => { const ks = new Map();
    O.forEach(d => ks.set(nz(d[1]), 3));
    // muut artistit vain samalta aikakaudelta (±10 v), ettei vuosikymmen paljasta oikeaa
    for (const o of SONGS) { const k = nz(mainA(o.a)); if (!ks.has(k) && k !== A && !!o.fi === !!s.fi && (o.g === s.g || GFAM(o.g) & GFAM(s.g)) && (!s.y || o.y && Math.abs(o.y - s.y) <= 10)) ks.set(k, o.g === s.g ? 1.2 : .5); }
    return [...ks].filter(([k]) => k !== A && !nz(s.a).includes(k) && yTitles(k).length >= n && !onSong(D.get(k).a, on)); };
  const used = new Set();
  const pickFrom = (pool, ok = () => true) => { const p = pool.filter(d => !used.has(d) && ok(d)); const d = wpick(p, w); if (d) used.add(d); return d; };
  const varOk = list => list.filter(d => VAR.has(d[0])).length <= 1;
  const artOf = d => nz(d[1]);
  const tryShape = sh => {
    used.clear(); const out = [];
    const oneO = (avoid) => pickFrom(O, d => !avoid.has(artOf(d)));
    const yGroup = (n, avoid) => { const c = yCand(n).filter(([k]) => !avoid.has(k)); const yk = wpick(c, x => x[1]); if (!yk) return null;
      const disp = D.get(yk[0]).a, ts = shuffle(yTitles(yk[0])); const fromO = O.filter(d => artOf(d) === yk[0]);
      const g = fromO.slice(0, n).map(d => [d[0], disp, d[2]]); for (const t of ts) { if (g.length >= n) break; if (!g.some(x => nz(x[2]) === nz(t))) g.push(['dy', disp, t]); }
      return g.length >= n ? g.slice(0, n) : null; };
    if (sh === 'diff') { const av = new Set([A]); for (let i = 0; i < 3; i++) { const d = oneO(av); if (!d) return null; av.add(artOf(d)); out.push(d); } }
    else if (sh === 'same') { for (let i = 0; i < 3; i++) { const d = pickFrom(R, x => varOk([...out, x])); if (!d) return null; out.push(d); } }
    else if (sh === '31in') { for (let i = 0; i < 2; i++) { const d = pickFrom(R, x => varOk([...out, x])); if (!d) return null; out.push(d); } const o = oneO(new Set([A])); if (!o) return null; out.push(o); }
    else if (sh === '31out') { const g = yGroup(3, new Set([A])); if (!g) return null; out.push(...g); }
    else if (sh === '211in') { const r = pickFrom(R); if (!r) return null; out.push(r); const av = new Set([A]); for (let i = 0; i < 2; i++) { const d = oneO(av); if (!d) return null; av.add(artOf(d)); out.push(d); } }
    else if (sh === '211out') { const g = yGroup(2, new Set([A])); if (!g) return null; out.push(...g); const o = oneO(new Set([A, nz(g[0][1])])); if (!o) return null; out.push(o); }
    else if (sh === '22') { const r = pickFrom(R); if (!r) return null; out.push(r); const g = yGroup(2, new Set([A])); if (!g) return null; out.push(...g); }
    return out;
  };
  // nimipari (noin joka neljäs kysymys): joko oikea nimi toisella artistilla tai kahdella harhautuksella sama vieras nimi, puoliksi kumpikin
  const titleTwist = out => {
    if (Math.random() > .28) return out;
    const cnt = k => out.filter(d => artOf(d) === k).length;
    const singles = out.map((d, i) => i).filter(i => artOf(out[i]) !== A && cnt(artOf(out[i])) === 1);
    if (!singles.length) return out;
    const arts = new Set([A, ...out.map(artOf)]);
    if (Math.random() < .5 && !out.some(d => artOf(d) === A)) { // oikea nimi toiselle artistille (vain kun oikea on artistinsa ainoa: muuten oikea olisi "keskimmäinen") (sw/hm/ft tai saman genren artisti)
      const i = rnd(singles); let d = wpick(TS.filter(x => !arts.has(artOf(x)) || artOf(x) === artOf(out[i])), w);
      if (!d) { const z = rnd(yCand(1).filter(([k]) => !arts.has(k))); if (z) d = ['sw2', D.get(z[0]).a, s.t]; }
      if (d) out[i] = d;
    } else if (singles.length >= 2) { // kaksi harhautusta jakaa saman (väärän) nimen
      const [i, j] = shuffle(singles); const t = out[i][2];
      if (!out.some(d => nz(d[2]) === nz(t) && d !== out[i])) out[j] = ['tp', out[j][1], t];
    }
    return out;
  };
  // tarkistus: ei identtisiä, ei oikean kopiota, nimi T vain nimiparissa, enintään yksi nimimuunnelma, enintään yksi nimipari
  const valid = out => {
    if (!out || out.length !== 3) return false;
    const keys = new Set([A + '|' + T]); for (const d of out) { const k = artOf(d) + '|' + nz(d[2]); if (keys.has(k)) return false; keys.add(k); }
    if (!varOk(out)) return false;
    const tc = new Map(); [[0, Ad, s.t], ...out].forEach(d => tc.set(nz(d[2]), (tc.get(nz(d[2])) || 0) + 1));
    if ([...tc.values()].filter(n => n > 1).length > 1 || [...tc.values()].some(n => n > 2)) return false;
    return true;
  };
  let best = null;
  for (let k = 0; k < 40 && !best; k++) { const sh = wpick(SHAPES, x => x[1])[0]; const o = tryShape(sh); const t = o && titleTwist(o); if (valid(t)) { best = t; S.dshape = sh; } }
  if (!best) { // varalla: kolme eri biisiä samasta genrestä
    best = shuffle(SONGS.filter(o => o.id !== s.id && o.g === s.g && !onSong(mainA(o.a), on) && !nearT(o.t, T))).filter((o, i, a) => a.findIndex(p => nz(mainA(p.a)) === nz(mainA(o.a))) === i).slice(0, 3).map(o => ['gd', mainA(o.a), o.t]); S.dshape = 'vara';
  }
  best.forEach(([c]) => { S.cuse[c] = (S.cuse[c] || 0) + 1; }); S.lastCodes = best.map(d => d[0]);
  S.dcodes = S.lastCodes; // testeille
  return best.map(([, a, t]) => a + ' – ' + t);
}
