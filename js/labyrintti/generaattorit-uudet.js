/* Labyrintti: uudet kierrostyypit (12/2026). Puhdas logiikka ilman DOMia kuten generaattorit.js:ssä, ladataan heti sen jälkeen.
   laser = peilit kääntävät säteitä, ice = liu'utaan esteeseen asti, memory = reitit katoavat, guard = partioivat vartijat, final = kaikki esteet yhtä aikaa.
   Oikea kirjain arvotaan aina erikseen ja väärät täyttävät samat ehdot kuin oikea, joten ulkonäöstä ei voi päätellä vastausta. */
(function (scope) {
'use strict';
const L = scope.LabGen, { GEN, treeRound, round, offPath, arvo, ri, pick, shuffle, range } = L._;
const SUUNTA = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // oikea, alas, vasen, ylös
const kaukana = (a, minD) => a.every((p, i) => a.every((q, j) => j >= i || Math.hypot(p[0] - q[0], p[1] - q[1]) >= minD));

/* ---------- 13. Lasersäteet: neljä sädettä reunoilta, peilit kääntävät, yksi osuu kohteeseen ---------- */
const LASER = [[11, 6, .2, 2], [15, 8, .2, 4], [18, 10, .21, 6]]; // sarakkeet, rivit, peilien tiheys, peilejä vähintään jokaisen säteen matkalla
function sade(W, H, peilit, maali, x, y, d) { // kulkee ruudusta toiseen; palauttaa murtoviivan ja osuiko
  const pts = [[x + .5 - SUUNTA[d][0] * 1.25, y + .5 - SUUNTA[d][1] * 1.25]]; let n = 0, matka = 0;
  while (x >= 0 && y >= 0 && x < W && y < H) {
    if (x === maali[0] && y === maali[1]) { pts.push([x + .5, y + .5]); return { pts, n, matka, osui: true }; }
    const m = peilit[y * W + x]; if (m) { pts.push([x + .5, y + .5]); n++; d = m === 1 ? [3, 2, 1, 0][d] : [1, 0, 3, 2][d]; } // 1 = /, 2 = \
    x += SUUNTA[d][0]; y += SUUNTA[d][1]; matka++;
  }
  pts.push([x + .5 - SUUNTA[d][0] * .2, y + .5 - SUUNTA[d][1] * .2]); return { pts, n, matka, osui: false, ulos: x + ',' + y };
}
function genLaser(o) {
  const [W, H, tih, K] = LASER[o.tier], reuna = [];
  for (let x = 0; x < W; x++) reuna.push([x, 0, 1], [x, H - 1, 3]); for (let y = 0; y < H; y++) reuna.push([0, y, 0], [W - 1, y, 2]);
  for (let t = 0; t < 4000; t++) {
    const maali = [2 + ri(W - 4), 1 + ri(H - 2)], peilit = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (arvo() < tih) peilit[i] = 1 + ri(2);
    peilit[maali[1] * W + maali[0]] = 0;
    const S = reuna.map(r => ({ r, s: sade(W, H, peilit, maali, ...r) })).filter(a => a.s.n >= K && a.s.matka >= W * .8), osuu = S.filter(a => a.s.osui), ohi = S.filter(a => !a.s.osui);
    if (!osuu.length || ohi.length < 3) continue;
    for (let u = 0; u < 25; u++) {
      const v = [pick(osuu), ...shuffle(ohi.slice()).slice(0, 3)], alku = v.map(a => a.s.pts[0]);
      if (!kaukana(alku, W * .22)) continue;
      const ovi = v.map(({ r: [x, y, d] }) => (x - SUUNTA[d][0]) + ',' + (y - SUUNTA[d][1])); if (v.some(a => ovi.includes(a.s.ulos))) continue; // säde ei saa tulla ulos toisen kirjaimen kohdalta: ne olisivat sama säde kahteen suuntaan, ja yhdellä seuraamisella karsiutuisi kaksi vaihtoehtoa
      const jarj = v.slice().sort((a, b) => a.s.pts[0][0] - b.s.pts[0][0] || a.s.pts[0][1] - b.s.pts[0][1]), c = jarj.indexOf(v[0]); // kirjaimet vasemmalta oikealle kuten muissakin
      return { kind: 'laser', mode: 'laser', tier: o.tier, W, H, maali, peilit: [...peilit].map((m, i) => ({ x: i % W, y: Math.floor(i / W), m })).filter(p => p.m), lahdot: jarj.map(a => a.r), correct: c, anim: 'seq',
        routes: jarj.map((a, i) => ({ pts: a.s.pts, ok: i === c })) };
    }
  }
  return null;
}

/* ---------- 14. Liukas jää: neljä ohjesarjaa, yksi vie maaliin ---------- */
const JAA = [[9, 7, 3], [11, 8, 4], [13, 9, 6]]; // sarakkeet, rivit, siirtoja sarjassa
function liu(W, H, kivi, x, y, d) { let n = 0; for (;;) { const a = x + SUUNTA[d][0], b = y + SUUNTA[d][1]; if (a < 0 || b < 0 || a >= W || b >= H || kivi[b * W + a]) return [x, y, n]; x = a; y = b; n++; } }
function genIce(o) {
  const [W, H, K] = JAA[o.tier];
  for (let t = 0; t < 600; t++) {
    const kivi = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) if (arvo() < .17) kivi[i] = 1;
    const vapaa = range(W * H).filter(i => !kivi[i]), a0 = pick(vapaa), alku = [a0 % W, Math.floor(a0 / W)], sarjat = [];
    (function hae(x, y, s, pts) { // kaikki sarjat, joissa jokainen siirto liikuttaa ja kääntyy
      if (s.length === K) return void sarjat.push({ s, pts });
      for (let d = 0; d < 4; d++) { if (s.length && (d - s[s.length - 1]) % 2 === 0) continue; const [a, b, n] = liu(W, H, kivi, x, y, d); if (n) hae(a, b, [...s, d], [...pts, [a, b]]); }
    })(alku[0], alku[1], [], [alku]);
    if (sarjat.length < 6) continue;
    const ruudut = q => { const r = new Set(); for (let k = 1; k < q.pts.length; k++) { let [x, y] = q.pts[k - 1]; const d = SUUNTA[q.s[k - 1]]; r.add(x + ',' + y); while (x !== q.pts[k][0] || y !== q.pts[k][1]) { x += d[0]; y += d[1]; if (k < q.pts.length - 1 || x !== q.pts[k][0] || y !== q.pts[k][1]) r.add(x + ',' + y); } } return r; }; // kaikki ruudut ennen viimeistä pysähdystä
    for (let u = 0; u < 12; u++) {
      const v = shuffle(sarjat.slice()).slice(0, 4), c = ri(4), loppu = v.map(q => q.pts[K].join()), m = v[c].pts[K];
      if (new Set(loppu).size < 4 || new Set(v.map(q => q.s[0])).size < 2) continue;
      if (Math.abs(m[0] - alku[0]) + Math.abs(m[1] - alku[1]) < 3 || v.some(q => ruudut(q).has(loppu[c]))) continue; // kukaan ei saa liukua maalin yli
      // nuolten laskeminen ei saa riittää: jos oikea sarja osoittaa eniten maalin suuntaan, kartta kelpaa vain harvoin
      const net = v.map(q => q.s.reduce((n, d) => n + SUUNTA[d][0] * Math.sign(m[0] - alku[0]) + SUUNTA[d][1] * Math.sign(m[1] - alku[1]), 0)); if (net.every((n, i) => i === c || n < net[c]) && arvo() < (o.tier ? .75 : .92)) continue;
      return { kind: 'ice', mode: 'ice', tier: o.tier, W, H, kivet: range(W * H).filter(i => kivi[i]).map(i => [i % W, Math.floor(i / W)]), alku, maali: m, ohjeet: v.map(q => q.s), correct: c, anim: 'seq',
        routes: v.map((q, i) => ({ pts: q.pts.map(p => [p[0] + .5, p[1] + .5]), ok: i === c })) };
    }
  }
  return null;
}

/* ---------- 15. Muisti: neljä väriä kulkee kuvien kautta, reitit katoavat ja sitten kysytään yhtä kuvaa ---------- */
const MUISTI = [[13, 7, [2, 2, 2, 2], 1, 9], [17, 9, [2, 3, 3, 3], 1, 8], [18, 9, [3, 3, 3, 4], 2, 8]]; // sarakkeet, rivit, kuvia per reitti, ylimääräiset kuvat, näkyvissä (s)
const KUVIA = 20; // peli piirtää kuvat numeroilla 0–19 (MUISTIKUVAT)
function genMemory(o) {
  const [W, H, maara, muut, nakyy] = MUISTI[o.tier], maarat = shuffle(maara.slice());
  uusi: for (let t = 0; t < 500; t++) {
    const paikat = []; for (let u = 0; u < 400 && paikat.length < maarat.reduce((a, b) => a + b, muut); u++) { const p = [2 + ri(W - 4), ri(H)]; if (paikat.every(q => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 2)) paikat.push(p); }
    if (paikat.length < maarat.reduce((a, b) => a + b, muut)) continue;
    const kuva = shuffle(range(KUVIA)), kohteet = paikat.map((p, i) => ({ x: p[0], y: p[1], k: kuva[i], r: -1 })); let j = 0;
    maarat.forEach((n, r) => { for (let k = 0; k < n; k++) kohteet[j++].r = r; });
    const rivit = shuffle(range(H)).slice(0, 4).sort((a, b) => a - b), loput = shuffle(range(H)).slice(0, 4), kaytto = new Uint8Array(W * H); // 1 vaaka, 2 pysty, 3 täynnä
    kohteet.forEach(q => kaytto[q.y * W + q.x] = 3); rivit.forEach(r => kaytto[r * W] = 3); loput.forEach(r => kaytto[r * W + W - 1] = 3);
    const routes = [];
    for (let r = 0; r < 4; r++) {
      const oma = kohteet.filter(q => q.r === r).sort((a, b) => a.x - b.x || a.y - b.y), stop = [...oma.map(q => [q.x, q.y]), [W - 1, loput[r]]]; let pos = [0, rivit[r]], d0 = 0; const pts = [[0, rivit[r]]];
      for (const s of stop) { const p = veto(W, H, kaytto, pos, d0, s); if (!p) continue uusi; pts.push(...p.pts.slice(1)); pos = s; d0 = p.d; }
      routes.push(pts.map(p => [p[0] + .5, p[1] + .5]));
    }
    const c = ri(4), kysytty = pick(kohteet.filter(q => q.r === c));
    return { kind: 'memory', mode: 'memory', tier: o.tier, W, H, kohteet: kohteet.map(q => ({ x: q.x, y: q.y, k: q.k })), kysytty: { x: kysytty.x, y: kysytty.y, k: kysytty.k }, nakyy, correct: c, anim: 'seq', routes: routes.map((pts, i) => ({ pts, ok: i === c })) };
  }
  return null;
}
// Halvin veto pisteestä toiseen; risteää muita vain suoraan ja kohtisuoraan. Merkitsee kuljetut ruudut varatuiksi.
function veto(W, H, kaytto, a, d0, b) {
  const id = (x, y, d) => (y * W + x) * 4 + d, dist = new Map(), par = new Map(), jono = [[0, a[0], a[1], d0]], paino = range(W * H).map(() => .6 + arvo() * 1.6); dist.set(id(a[0], a[1], d0), 0);
  while (jono.length) {
    let bi = 0; for (let i = 1; i < jono.length; i++) if (jono[i][0] < jono[bi][0]) bi = i;
    const [m, x, y, d] = jono.splice(bi, 1)[0]; if (m > dist.get(id(x, y, d))) continue;
    if (x === b[0] && y === b[1]) { const pts = []; let k = id(x, y, d); while (k != null) { const c = k >> 2; pts.unshift([c % W, Math.floor(c / W), k & 3]); k = par.get(k); }
      for (let i = 1; i < pts.length - 1; i++) { const q = pts[i][1] * W + pts[i][0]; kaytto[q] = pts[i][2] !== pts[i + 1][2] ? 3 : kaytto[q] ? 3 : pts[i][2] % 2 ? 2 : 1; } return { pts: pts.map(p => [p[0], p[1]]), d }; }
    const tassa = kaytto[y * W + x], alussa = x === a[0] && y === a[1];
    for (let e = 0; e < 4; e++) {
      if (e === (d + 2) % 4 || (!alussa && e !== d && tassa)) continue; // risteyksessä vain suoraan
      const nx = x + SUUNTA[e][0], ny = y + SUUNTA[e][1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const k2 = kaytto[ny * W + nx], perilla = nx === b[0] && ny === b[1]; if (!perilla && k2 && k2 !== (e % 2 ? 1 : 2)) continue;
      const uusi = m + paino[ny * W + nx] + (e !== d ? .35 : 0), k = id(nx, ny, e); if (uusi < (dist.get(k) ?? Infinity)) { dist.set(k, uusi); par.set(k, id(x, y, d)); jono.push([uusi, nx, ny, e]); }
    }
  }
  return null;
}

/* ---------- 16. Vartijat: partioalue näkyy vain vartijan liikkeestä ---------- */
// Partio = yhtenäinen pätkä avointa käytävää. ei: ruudut, joihin partio ei saa osua; mukana: ruutu, jonka kautta sen pitää kulkea.
function partio(B, mukana, ei, pituus) {
  let p = [mukana]; const on = new Set(p);
  for (let paa = 0, juuttui = 0; p.length < pituus && juuttui < 2;) {
    const k = paa ? p[p.length - 1] : p[0], n = B.G.nb[k].filter(e => B.open[e.s] && !ei.has(e.c) && !on.has(e.c));
    if (!n.length) { juuttui++; paa ^= 1; continue; }
    const c = pick(n).c; on.add(c); paa ? p.push(c) : p.unshift(c); if (arvo() < .5) paa ^= 1; juuttui = 0;
  }
  return p.length >= 3 ? p : null;
}
const VARTIJOITA = [5, 7, 9];
function lisaaPartiot(B, P, c, vaarat, own, yht) {
  const ei = new Set([...P[c], B.goal, ...P.map(p => p[0]), ...P.map(p => p[1])]), partiot = [], ota = p => { if (!p) return false; p.forEach(x => ei.add(x)); partiot.push(p); return true; };
  for (const i of vaarat) { const omat = P[i].slice(2, own[i]).filter(x => !ei.has(x)); let ok = false; for (let u = 0; u < 12 && !ok && omat.length; u++) ok = ota(partio(B, pick(omat), ei, 4 + ri(3))); if (!ok) return null; }
  // harhautukset: osa aivan oikean reitin vieressä, loput muualla; väärille reiteille ei lisätä uusia
  P.flat().forEach(x => ei.add(x)); const oikea = new Set(P[c]), vapaa = shuffle(offPath(B, P)), vier = vapaa.filter(x => B.G.nb[x].some(e => oikea.has(e.c)));
  for (const x of [...vier.slice(0, 6), ...vapaa]) { if (partiot.length >= yht) break; if (!ei.has(x)) ota(partio(B, x, ei, 4 + ri(3))); }
  return partiot;
}
const vartijat = partiot => partiot.map(cells => ({ cells, vaihe: arvo() }));
function genGuard(o) {
  return treeRound(o, 6, (B, s, P, c, own) => {
    const partiot = lisaaPartiot(B, P, c, range(4).filter(i => i !== c), own, VARTIJOITA[o.tier]); if (!partiot) return null;
    const v = new Set(partiot.flat()), routes = P.map(p => { const j = p.findIndex(x => v.has(x)); return j < 0 ? { cells: p, ok: true } : { cells: p.slice(0, j + 1), ok: false, fail: { t: 'guard', cell: p[j] } }; });
    if (routes.filter(r => r.ok).length !== 1 || !routes[c].ok) return null;
    return round('guard', o, B, s, c, { routes, vartijat: vartijat(partiot) });
  });
}

/* ---------- 17. Suuri finaali: ansat, vartijat ja nuolet yhtä aikaa; jokainen väärä reitti kaatuu eri esteeseen ---------- */
function genFinal(o) {
  return treeRound(o, 6, (B, s, P, c, own) => {
    const G = B.G, vaarat = shuffle(range(4).filter(i => i !== c)), [iA, iV, iN] = vaarat;
    const partiot = lisaaPartiot(B, P, c, [iV], own, [3, 4, 5][o.tier]); if (!partiot) return null;
    const varattu = new Set(partiot.flat()), nuolet = new Map(), pane = (a, b) => { const sd = L.sideOf(G, a, b); if (!nuolet.has(sd)) nuolet.set(sd, { s: sd, from: a, to: b }); };
    const omat = P[iA].slice(2, own[iA]); if (!omat.length) return null; const ansat = new Set([pick(omat)]);
    const j0 = 1 + ri(own[iN] - 1); pane(P[iN][j0 + 1], P[iN][j0]); // vastaan tuleva nuoli
    P.forEach((p, i) => { for (let k = 0, n = i === c ? 3 : 1 + ri(2); k < n; k++) { const j = ri(p.length - 1); pane(p[j], p[j + 1]); } });
    const oikea = new Set(P[c]), vapaa = shuffle(offPath(B, P).filter(x => !varattu.has(x))), vier = vapaa.filter(x => G.nb[x].some(e => oikea.has(e.c)));
    for (const x of [...vier.slice(0, 3), ...vapaa]) { if (ansat.size >= Math.round(G.n * .025)) break; ansat.add(x); }
    const tiella = new Set(); P.forEach(p => p.forEach((x, j) => j && tiella.add(L.sideOf(G, p[j - 1], x))));
    for (const i of shuffle(range(G.sides.length).filter(i => B.open[i] && !tiella.has(i) && G.sides[i].b >= 0 && !varattu.has(G.sides[i].a) && !varattu.has(G.sides[i].b))).slice(0, Math.round(G.n * .02))) { const sd = G.sides[i]; arvo() < .5 ? nuolet.set(i, { s: i, from: sd.a, to: sd.b }) : nuolet.set(i, { s: i, from: sd.b, to: sd.a }); }
    const routes = P.map(p => { for (let j = 0; j < p.length; j++) {
      if (ansat.has(p[j])) return { cells: p.slice(0, j + 1), ok: false, fail: { t: 'trap', cell: p[j] } }; if (varattu.has(p[j])) return { cells: p.slice(0, j + 1), ok: false, fail: { t: 'guard', cell: p[j] } };
      const a = j + 1 < p.length && nuolet.get(L.sideOf(G, p[j], p[j + 1])); if (a && a.from !== p[j]) return { cells: p.slice(0, j + 1), ok: false, fail: { t: 'arrow', s: a.s } }; } return { cells: p, ok: true }; });
    if (routes.filter(r => r.ok).length !== 1 || !routes[c].ok || routes.some(r => r.fail?.t === 'arrow' && [G.sides[r.fail.s].a, G.sides[r.fail.s].b].includes(B.goal))) return null; // ratkaiseva nuoli ei saa jäädä maalin kuvan alle
    return round('final', o, B, s, c, { routes, vartijat: vartijat(partiot), icons: [...ansat].map(cell => ({ cell, t: 'trap' })), arrows: [...nuolet.values()] });
  });
}

/* Peilikartta (!peili): sama kartta vasen oikealla. Muuttaa kierroksen koordinaatit paikallaan, logiikka ei muutu. */
function peilaa(R) {
  if (R.mode === 'maze') { const G = R.G; for (let i = 0; i < G.n; i++) G.cx[i] = G.W - G.cx[i]; G.sides.forEach(s => s.pts.forEach(p => p[0] = G.W - p[0])); }
  else if (R.mode === 'wires') { R.wires.forEach(w => w.pts = w.pts.map(p => [R.W - p[0], p[1]])); R.sockets.forEach(s => s.x = R.W - s.x); R.routes.forEach((r, i) => r.pts = R.wires.find(w => w.label === i).pts); }
  else if (R.mode === 'laser') { R.maali[0] = R.W - 1 - R.maali[0]; R.peilit.forEach(p => { p.x = R.W - 1 - p.x; p.m = 3 - p.m; }); R.lahdot = R.lahdot.map(([x, y, d]) => [R.W - 1 - x, y, d % 2 ? d : 2 - d]); R.routes.forEach(r => r.pts = r.pts.map(p => [R.W - p[0], p[1]])); }
}
// Kirjaimet tasan ja linnuntie pois vihjeistä: oikea kirjain arvotaan etukäteen, ja lähin lähtö saa olla oikea vain noin joka neljännellä kartalla.
const tasan = gen => o => {
  const c = ri(4); let r = null;
  for (let t = 0; t < 60; t++) { const q = gen({ ...o, oikea: c }); if (!q) continue; r = q; if (q.correct !== c) continue;
    if (q.mode === 'maze' && q.geo !== 'circle') { const d = q.starts.map(s => Math.hypot(q.G.cx[s] - q.G.cx[q.goal], q.G.cy[s] - q.G.cy[q.goal])); if (d[c] === Math.min(...d) && arvo() < .15) continue; }
    return q; }
  return r;
};
Object.assign(GEN, { laser: tasan(genLaser), ice: genIce, memory: genMemory, guard: tasan(genGuard), final: tasan(genFinal) });
L.peilaa = peilaa;
})(typeof globalThis !== 'undefined' ? globalThis : this);
