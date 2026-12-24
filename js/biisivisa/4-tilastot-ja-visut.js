/* Biisivisa: 4-tilastot-ja-visut.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- taustakierto: jos peli jää pyörimään, näytetään kaikkien aikojen listoja ---------- */
const LP = { t: null, i: 0 };
let loopN = 1;
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if (Bar.isPreview()) { if (e.key === 'Escape' || e.code === 'Space') { e.preventDefault(); Bar.hide(); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') Bar.step(e.key === 'ArrowLeft' ? -1 : 1); return; }
  if (document.querySelector('dialog[open]')) return;
  if (S.phase === 'loop') { e.preventDefault(); leaveLoop(); return; }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const d = e.key === 'ArrowLeft' ? -1 : 1; if (Bar.visible()) { e.preventDefault(); Bar.step(d); } else if (S.phase === 'setup' && !$('setup').classList.contains('hidden')) { e.preventDefault(); stepGenre(d); } return; }
  if (e.code === 'Space' || e.key === 'Enter') { if (S.phase === 'gdone' && e.repeat || JomaAani.paina()) return e.preventDefault(); } // äänestys: kiinni, sitten tulos
  if (e.code === 'Space') { e.preventDefault(); if (S.phase === 'listen') stop(false); else go(); }
  else if (e.key === 's' || e.key === 'S') skip();
  else if ((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey) longer();
  else if (e.key === 'p' || e.key === 'P') togglePause();
  else if ((e.key === 'j' || e.key === 'J') && S.dk?.get('__host') && ['drinking', 'drinkdone'].includes(S.phase)) drinkChat(S.channel || '__h', hostName(), 'kippis');
  else if (['1', '2', '3', '4'].includes(e.key)) hostLock(+e.key - 1);
});
let tt;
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


/* ---------- !drink: oma juoma juomapöytään, juomamaininnat ja harvinaiset kysymykset ---------- */
// [tunnistus, -, maininnat, kysymys, vaihtoehdot ('num' = numero 1–10)]. Tarkemmat ensin, koska ensimmäinen osuma voittaa.
const DK = [
  [/kossuvissy|vodka ?vissy|votka ?vissy|vissykossu/, 0, ['Kossuvissy – kesäterassin klassikko 🫧', '{d}: kirkas ja kupliva kuin kesäyö 🫧'], 'Sitruunaviipale mukaan vai ei?', ['kyllä', 'ei']],
  [/jallu ?kola|jallu ?coca|jallupepsi/, 0, ['Jallukola – mökkisaunan virallinen juoma 🧖', '{d}, mökkiklassikko! 🌲'], 'Sauna ennen vai jälkeen pelin?', ['ennen', 'jälkeen']],
  [/espresso ?martini/, 0, ['Espresso Martini – kofeiinia ja tyyliä ☕🍸'], 'Mikä on paras cocktail ikinä?'],
  [/minttukaakao|kaakao/, 0, ['{d} – laskettelukeskuksen lämmin halaus ⛷️'], 'Kermavaahtoa päälle?', ['kyllä', 'ei']],
  [/lakka|hilla|cloudberry/, 0, ['Lakkalikööri – Lapin kultaa lasissa 🟠'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/valkovenäläinen|valkovenalainen|white russian/, 0, ['Valkovenäläinen – The Dude hyväksyy 🎳'], 'Mikä on paras elokuvajuoma?'],
  [/negroni/, 0, ['Negroni – Firenzestä vuodesta 1919 🍊'], 'Mikä on paras cocktail ikinä?'],
  [/cuba ?libre/, 0, ['Cuba Libre – vapauden drinkki 🇨🇺'], 'Lime mukaan vai ei?', ['kyllä', 'ei']],
  [/tequila ?sunrise/, 0, ['Tequila Sunrise – auringonnousu lasissa 🌅'], 'Aamu- vai iltaihminen?', ['aamu', 'ilta']],
  [/whiske?y ?sour|viski ?sour/, 0, ['Whiskey Sour – hapanta ja tyylikästä 🍋'], 'Munanvalkuainen mukaan vai ei?', ['kyllä', 'ei']],
  [/margarita/, 0, ['Margarita – suolareunus kunniassa 🍋'], 'Suolareunus vai ilman?', ['suola', 'ilman']],
  [/spritz|aperol/, 0, ['Aperol Spritz – kesäterassi talven keskellä 🍊'], 'Mikä on paras cocktail ikinä?'],
  [/kilju/, 0, ['Kilju – kotimaista käsityötä, rohkea valinta 🫙', '{d}! Peli nostaa hattua rohkeudelle 🫙'], 'Irvistys asteikolla 1–10?', 'num'],
  [/\bsima\b/, 0, ['Sima – vappu tuli tänä vuonna aikaisin 🎈'], 'Rusinat pulloon vai ei?', ['kyllä', 'ei']],
  [/neipa|new england/, 0, ['NEIPA – samea kuin sumuinen syysaamu 🌫️'], 'IPA vai lager, kumpi voittaa?', ['ipa', 'lager']],
  [/\bd ?ipa\b|double ipa|\bt ?ipa\b|triple ipa/, 0, ['{d} – humalaa tuplasti, ehkä triplasti 🌿'], 'Irvistys asteikolla 1–10?', 'num'],
  [/west ?coast/, 0, ['West Coast IPA – katkeraa kuin Kalifornian aurinko 🌴'], 'IPA vai lager, kumpi voittaa?', ['ipa', 'lager']],
  [/smoothie|smoothi/, 0, ['{d} – vitamiinit hoidossa 🍓'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/\btee\b|\btea\b|chai|rooibos/, 0, ['Tee – rauhallinen mieli, terävä korva 🍵'], 'Musta vai vihreä?', ['must', 'vihre']],
  [/(kossu|koskenkorva|koskis|vodka|votka|viski|whisk|rommi|\brum\b|\bgini?\b|konjak|cognac|tequila|jallu).{0,14}(kola|cola|coca|pepsi|fanta|sprite|limu|jaffa|pomeranssi)|(kola|cola|fanta|sprite|pepsi).{0,8}(kossu|viski|rommi|gini?\b|konjak|tequila|vodka)/, 0, ['{d} – sekoitus, jossa on luonnetta 🥃🥤', '{d}: tasapainoa viinan ja limun välillä ⚖️'], 'Enemmän limua vai enemmän viinaa?', ['limu', 'viina']],
  [/alkoholiton|0[,.]0|nolla|\bzero\b/, 0, ['{d}, pitkän pelin pelaaja! 🧠', '{d} – huominen kiittää 💪'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/\bvesi\b|vett|vissy|kivennäis|water/, 0, ['Vesi – illan viisain valinta 💧', 'Vettä! Nesteytys kunniassa 💧'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/kahvi|espresso|latte|cappu|coffee/, 0, ['Kahvi – suomalaiset juovat sitä eniten maailmassa ☕'], 'Musta vai maidolla?', ['must', 'maito']],
  [/maito|maitoa|milk/, 0, ['Maitoa! Suomi on maidonjuonnin kärkimaita 🥛'], 'Rasvaton vai täysmaito?', ['rasvat', 'täys']],
  [/energia|energy|battery|red ?bull|monster/, 0, ['{d} – virtaa finaaliin asti ⚡'], 'Montako tuntia vielä jaksat?', 'num'],
  [/limu|kokis|cola|kola|pepsi|jaffa|fanta|sprite|mehu|juice|limonadi/, 0, ['{d}, selvin päin ja silti mukana! 🥤'], 'Mikä on paras limu ikinä?'],
  [/lonkero|lonkku|long ?drink|greippi/, 0, ['Lonkero – vuodesta 1952! 🍋', 'Lonkero, klassikko! 🍋', 'Lonkero – keksitty Helsingin olympialaisiin 1952 🍋'], 'Greippi vai karpalo?', ['greip', 'karpalo']],
  [/\bgini?\b|g ?& ?t|\bgt\b|tonic/, 0, ['Gin tonic – alun perin lääkettä malariaan 🍸', '{d}, raikas ja tyylikäs 🍸'], 'Kurkku vai sitruuna?', ['kurk', 'sitru']],
  [/siideri|sidukka|siidu|cider|golden cap|somersby|crowmoor/, 0, ['{d}, makea kuin 80-luvun disco 🍏'], 'Päärynä vai omena?', ['päärynä', 'omena']],
  [/glögi|glogi/, 0, ['Glögi – joulun virallinen juoma 🎄'], 'Rusinat ja mantelit mukaan?', ['kyllä', 'ei']],
  [/kuohu|skumppa|samppanja|shampanja|cava|prosecco|champagne/, 0, ['Kuplia! Juhla alkoi jo 🥂'], 'Mitä juhlitaan tänään?'],
  [/viini|wine|rosé|\brose\b/, 0, ['{d}, tyylikäs valinta 🍷'], 'Puna vai valko?', ['puna', 'valko']],
  [/mojito/, 0, ['Mojito – Hemingwayn suosikki, kuulemma 🍹'], 'Mikä on paras cocktail ikinä?'],
  [/cocktail|drinkki|sangria|colada|cosmo|daiquiri|martini|caipi|sex on|long island|russian|venäläinen/, 0, ['{d} – cocktailbaari olohuoneessa 🍹'], 'Mikä on paras cocktail ikinä?'],
  [/guinness/, 0, ['Guinness – Dublinista vuodesta 1759 🍺'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/sahti/, 0, ['Sahti – suomalaista olutta satojen vuosien takaa 🍺'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/tumma|stout|porter|dark|bock/, 0, ['{d}, tummaa kuin heavy-balladi 🤘'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/vehnä|vehna|weiss|weizen|wheat|hefe|blanche|witbier|hoegaarden/, 0, ['{d} – iso tuoppi, iso ilta 🍺'], 'Sitruunaviipale lasiin vai ei?', ['kyllä', 'ei']],
  [/\bipa\b|\bapa\b|pale ale|craft|pienpanimo/, 0, ['IPA – keksitty kestämään laivamatka Intiaan ⛵'], 'IPA vai lager, kumpi voittaa?', ['ipa', 'lager']],
  [/karhu/, 0, ['Karhu – vahva kuin nimensä 🐻'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/lapin kulta/, 0, ['Lapin Kulta, pohjoisen kultaa 🍺'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/olut|kalja|bisse|keppana|lager|pils|beer|keskari|kolmonen|nelonen|koff|olvi|sandels|karjala|heineken|carlsberg|corona|tuoppi|tölkki|tolkki|🍺|🍻/, 0, ['{d}, klassikko! 🍺', 'Olut – ihmiskunta on pannut sitä yli 5000 vuotta 🍺'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/jallu|jaloviina/, 0, ['Jallu – suomalainen klassikko vuodesta 1932 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/viski|whisk|bourbon|scotch/, 0, ['{d}, herrasmiehen valinta 🥃', 'Viski – gaeliksi "elämän vesi" 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/konjak|cognac|brandy|rommi|\brum\b|calvados|armagnac/, 0, ['{d}, jalo valinta 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/salmari|salmiak/, 0, ['Salmari – 90-luvun legenda 🖤', 'Salmari, rohkea valinta! 🖤'], 'Irvistys asteikolla 1–10?', 'num'],
  [/fisu|fisherman/, 0, ['Fisu – kurkku kiittää myöhemmin 🐟'], 'Irvistys asteikolla 1–10?', 'num'],
  [/jäger|jager/, 0, ['Jägermeister – 56 yrttiä, yksi kulaus 🦌'], 'Irvistys asteikolla 1–10?', 'num'],
  [/minttu|mint|pepe|vihreä|vihrea|absint/, 0, ['{d} – raikas henkäys juomapöytään 🌿'], 'Minttu vai salmari?', ['mint', 'salm']],
  [/sininen|blue|curacao|curaçao/, 0, ['{d} – puhdasta eurodancea 💙'], 'Mikä on paras 90-luvun dance-biisi?'],
  [/kerros|b-?52|layer/, 0, ['{d} – taidetta lasissa 🎨'], 'Mikä on paras 90-luvun dance-biisi?'],
  [/kossu|koskenkorva|koskis/, 0, ['Kossu – Koskenkorvan kylästä vuodesta 1953 🌾'], 'Irvistys asteikolla 1–10?', 'num'],
  [/vodka|votka/, 0, ['Vodka – venäjäksi "pikku vesi" 💧'], 'Irvistys asteikolla 1–10?', 'num'],
  [/tequila|mezcal/, 0, ['Tequila – suola, lime ja rohkeus 🍋'], 'Suola ja lime, vai suoraan?', ['suola', 'suoraan']],
  [/viina|lime|limetti|sitruuna|kirkas/, 0, ['{d}, suomalainen sisu kädessä 💪'], 'Irvistys asteikolla 1–10?', 'num'],
  [/shot|shotti|huikka|paukku|ryyppy|snapsi|likööri|likoori|marja|mansikka|vadelma|karpalo|puolukka|kirsikka/, 0, ['{d} – lyhyt ja ytimekäs ⚡', '{d}, vitamiineja, melkein 🍓'], 'Irvistys asteikolla 1–10?', 'num'],
];
const GENQ = [['Kenelle omistat tämän kulauksen?'], ['Mikä on illan paras biisi tähän mennessä?'], ['Kuka chatissa juo seuraavaksi?'], ['Arvosana tälle biisille 1–10?', 'num'], ['Tiesitkö biisin, mutta vastasit silti väärin?', ['kyl', 'en']], ['Mikä biisi pitää soittaa seuraavaksi?']];
const PICK_T = new Map(); // roskapostisuoja: sama katsoja enintään kerran 1,5 sekunnissa
const TIP_TXT = 'kirjoita chattiin !juoma ja juoman nimi, esim. !juoma lonkero';

/* ---------- visualisointi biisin tempon (BPM) mukaan ---------- */
const GBPM = { 'Pop': 115, 'Rock': 120, 'Hip hop': 92, 'R&B': 96, 'EDM': 128, 'Metal': 120, 'Heavy': 130, '2000-luvun hitit': 112, 'Hardstyle': 150, 'Hardcore': 170, 'Trance': 138, '303': 128, 'Dubstep': 140, "90's dance": 130, 'Suomalainen iskelmä': 112, 'Suomirock 80–90': 124, 'Synthwave': 108, "80's disco": 120, 'Elokuvat ja Sarjat': 108 };
// taajuusprofiili: [basso, keskiäänet, diskantti]
const GPROF = { 'Hardstyle': [1.3, .6, .7], 'Hardcore': [1.3, .7, .8], 'Trance': [1.1, .8, 1], '303': [1.2, 1, .8], 'Dubstep': [1.4, .9, .5], 'EDM': [1.1, .7, .8], 'Hip hop': [1.2, .6, .5], 'R&B': [1, .7, .5], 'Metal': [.9, 1.1, .9], 'Heavy': [.8, 1.1, .9], 'Rock': [.8, 1, .8], 'Synthwave': [.9, .8, 1], "80's disco": [.9, .8, 1], "90's dance": [1, .8, .9] };
const V = { bpm: 120, prof: [1, .8, .8], t0: performance.now(), lvl: 0, ed: 0, bars: new Float32Array(64) };
function visSong(s) { V.bpm = s.bpm || GBPM[s.g] || 118; V.prof = GPROF[s.g] || [1, .85, .8]; V.t0 = performance.now() + Math.random() * 400; $('vinyl').style.setProperty('--spin', (60 / V.bpm * 8).toFixed(2) + 's'); }
function visFrame(now) {
  requestAnimationFrame(visFrame); if (now - V.ed < VIS_MS) return; V.ed = now;
  const playing = player?.getPlayerState?.() === 1;
  const vol = playing ? (player.getVolume?.() ?? 100) / 100 : 0;
  V.lvl += (vol - V.lvl) * .08;
  const beatLen = 60000 / V.bpm, ph = (((now - V.t0) / beatLen) % 1 + 1) % 1, bar4 = ((Math.floor((now - V.t0) / beatLen) % 4) + 4) % 4;
  const kick = Math.exp(-ph * 7) * (bar4 === 0 ? 1.15 : 1), hat = Math.exp(-((ph + .5) % 1) * 14), snare = (bar4 % 2) ? Math.exp(-ph * 9) : 0;
  if (!syke((kick * V.lvl).toFixed(2), (playing ? kick : 0).toFixed(2))) { TC.a = [...TC.c1]; TC.b = [...TC.c2]; return; } // piilossa: teeman värit valmiiksi
  const c = $('vis'); if (!c || c.offsetParent === null) return;
  const w = c.clientWidth, h = c.clientHeight, dpr = devicePixelRatio || 1;
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const N = V.bars.length, t = now / 1000, [pb, pm, ph2] = V.prof;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1);
    const n1 = .5 + .5 * Math.sin(t * (1.3 + f * 3.1) + i * 1.7), n2 = .5 + .5 * Math.sin(t * (2.2 + f * 1.3) + i * .6);
    let v = pb * Math.exp(-f * 5) * (.35 + kick) + pm * Math.sin(Math.PI * Math.min(1, f * 1.4)) * (.25 + .45 * n1 + .35 * snare) + ph2 * f * (.15 + .6 * hat * n2);
    v = Math.min(1, v * .62) * V.lvl;
    V.bars[i] += (v - V.bars[i]) * (v > V.bars[i] ? .55 : .12);
  }
  // vinyylin ympärillä säteittäiset taajuuspalkit (syaani → violetti)
  const cx = w / 2, cy = h / 2, R = w * .2414 + 4, M = Math.min(w, h);
  TC.a = TC.a.map((v, i) => v + (TC.c1[i] - v) * .06); TC.b = TC.b.map((v, i) => v + (TC.c2[i] - v) * .06);
  const glow = g.createRadialGradient(cx, cy, R * .6, cx, cy, R * 1.9);
  glow.addColorStop(0, `rgba(${TC.a.map(Math.round)},${.16 * V.lvl + .04})`); glow.addColorStop(1, `rgba(${TC.b.map(Math.round)},0)`);
  g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.9, 0, 7); g.fill();
  const NB = N * 2; g.lineCap = 'round'; g.lineWidth = Math.max(2, (Math.PI * 2 * R) / NB * .5);
  for (let i = 0; i < NB; i++) {
    const v = V.bars[i < N ? i : 2 * N - 1 - i], a = i / NB * Math.PI * 2 - Math.PI / 2;
    const len = 5 + v * M * .19, k = .5 + .5 * Math.cos(a + Math.PI / 2), cc = TC.a.map((x, j) => Math.round(x * k + TC.b[j] * (1 - k)));
    g.strokeStyle = `rgba(${cc},${.55 + v * .45})`;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + len), cy + Math.sin(a) * (R + len)); g.stroke();
  }
}
requestAnimationFrame(visFrame);
