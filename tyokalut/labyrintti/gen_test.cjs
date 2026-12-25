// Riippumaton tarkistus: ratkaistaan jokainen kierros uudelleen omalla ratkaisijalla.
// node gen_test.cjs [karttoja per tyyppi, taso ja muoto] [tyypit pilkulla]; esim. gen_test.cjs 2000 laser,ice,memory,guard,final
require('../../js/labyrintti/generaattorit.js'); require('../../js/labyrintti/generaattorit-uudet.js'); const L = globalThis.LabGen;
const geos = ['square', 'hex', 'circle']; let bad = 0; const stat = {};
// Uudet tyypit ratkaistaan vain siitä, mitä ruudulla näkyy (peilit, kivet, viivat, vartijoiden ruudut), ei generaattorin omista tuloksista.
const VIE = { '1,0': 0, '0,1': 1, '-1,0': 2, '0,-1': 3 }, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
function solveUusi(R) {
  if (R.mode === 'laser') { // vektorilla: / vaihtaa (dx,dy) → (-dy,-dx), \ vaihtaa (dy,dx)
    const m = new Map(R.peilit.map(p => [p.x + ',' + p.y, p.m]));
    return R.lahdot.map(([x, y, d]) => { let dx = DX[d], dy = DY[d]; for (let g = 0; g < 5000 && x >= 0 && y >= 0 && x < R.W && y < R.H; g++) { if (x === R.maali[0] && y === R.maali[1]) return true; const k = m.get(x + ',' + y); if (k === 1) [dx, dy] = [-dy, -dx]; else if (k === 2) [dx, dy] = [dy, dx]; x += dx; y += dy; } return false; });
  }
  if (R.mode === 'ice') { // askel kerrallaan; maali pysäyttää, muut eivät saa edes liukua sen yli
    const k = new Set(R.kivet.map(String)); return R.ohjeet.map(s => { let [x, y] = R.alku; for (const d of s) for (;;) { const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= R.W || b >= R.H || k.has(a + ',' + b)) break; x = a; y = b; if (x === R.maali[0] && y === R.maali[1]) return true; } return false; });
  }
  if (R.mode === 'memory') { // viivojen geometriasta: mikä kulkee kysytyn kuvan yli; samalla reitit eivät saa kulkea päällekkäin eikä saman kuvan kautta
    const kuvat = R.kohteet.map(q => R.routes.map(r => r.pts.some(p => Math.hypot(p[0] - q.x - .5, p[1] - q.y - .5) < .3))), osat = new Set(); if (kuvat.some(k => k.filter(Boolean).length > 1)) return [];
    if (new Set(R.kohteet.map(q => q.k)).size !== R.kohteet.length) return [];
    for (const r of R.routes) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; if (Math.abs(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) - 1) > 1e-9) return []; const k = [String(a), String(b)].sort().join('|'); if (osat.has(k)) return []; osat.add(k); }
    return kuvat[R.kohteet.findIndex(q => q.x === R.kysytty.x && q.y === R.kysytty.y && q.k === R.kysytty.k)];
  }
  // Vartijat ja Suuri finaali: suunnattu haku, jossa vartijan ruudut ja ansat ovat kiinni ja nuolta vastaan ei pääse
  const kiinni = new Set(R.vartijat.flatMap(v => v.cells).concat(R.icons.filter(i => i.t === 'trap').map(i => i.cell)));
  for (const v of R.vartijat) for (let i = 1; i < v.cells.length; i++) if (!R.open[L.sideOf(R.G, v.cells[i - 1], v.cells[i])]) return []; // partio pysyy käytävällä
  return R.starts.map(s => { if (kiinni.has(s)) return false; const seen = new Set([s]), q = [s]; while (q.length) { const a = q.pop(); if (a === R.goal) return true; for (const e of R.G.nb[a]) { if (!R.open[e.s] || seen.has(e.c) || kiinni.has(e.c)) continue; const n = R.arrows.find(x => x.s === e.s); if (n && n.from !== a) continue; seen.add(e.c); q.push(e.c); } } return false; });
}
function vihje(R) { // yksinkertaiset arvausvinkit: kuinka usein pelkkä ulkonäkö osuisi (sattuma 25 %)
  const p = R.starts ? R.starts.map(c => [R.G.cx[c], R.G.cy[c]]) : R.mode === 'laser' ? R.routes.map(r => r.pts[0]) : null, g = R.starts ? [R.G.cx[R.goal], R.G.cy[R.goal]] : R.mode === 'laser' ? [R.maali[0] + .5, R.maali[1] + .5] : null, out = {};
  if (p) { const d = p.map(q => Math.hypot(q[0] - g[0], q[1] - g[1])); out.lahin = d.indexOf(Math.min(...d)); out.kaukaisin = d.indexOf(Math.max(...d)); }
  if (R.mode === 'ice') { const suos = R.ohjeet.map(s => R.ohjeet.reduce((n, t) => n + t.filter((d, i) => d === s[i]).length, 0)); out.tavallisin = suos.indexOf(Math.max(...suos)); out.harvinaisin = suos.indexOf(Math.min(...suos));
    const net = R.ohjeet.map(s => { const v = [0, 0]; s.forEach(d => { v[0] += DX[d]; v[1] += DY[d]; }); return v[0] * Math.sign(R.maali[0] - R.alku[0]) + v[1] * Math.sign(R.maali[1] - R.alku[1]); }); out.suunta = net.indexOf(Math.max(...net)); }
  if (R.mode === 'memory') { const d = R.routes.map(r => Math.abs(r.pts[0][1] - R.kysytty.y - .5)); out.lahinRivi = d.indexOf(Math.min(...d)); }
  return out;
}
function solve(R) {
  if (R.vartijat || ['laser', 'ice', 'memory'].includes(R.mode)) return solveUusi(R);
  const G = R.G;
  if (R.mode === 'wires') { // lankojen pitää olla yksiselitteisiä: kaksi lankaa on lähekkäin vain kohtisuorassa risteyksessä
    const cs = R.cs, S = [], grid = new Map(), key = (x, y) => Math.floor(x / cs) * 1000 + Math.floor(y / cs);
    R.wires.forEach((w, wi) => { let acc = 0; for (let k = 1; k < w.pts.length; k++) { const a = w.pts[k - 1], b = w.pts[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue; for (let u = 0; u < d; u += cs / 5) { const f = u / d; S.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, tx: (b[0] - a[0]) / d, ty: (b[1] - a[1]) / d, w: wi, s: acc + u }); } acc += d; } });
    S.forEach(p => { const k = key(p.x, p.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); });
    for (const p of S) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const q of grid.get(key(p.x + dx * cs, p.y + dy * cs)) || []) {
      if (q.w === p.w && Math.abs(q.s - p.s) < cs * 1.2) continue;
      if (Math.hypot(q.x - p.x, q.y - p.y) < cs * .4 && Math.abs(p.tx * q.tx + p.ty * q.ty) > .2) return [false, false, false, false]; // vierekkäin tai päällekkäin kulkevat langat
    }
    if (new Set(R.wires.map(w => w.end)).size !== R.wires.length || R.sockets.filter(s => s.lit).length !== 1) return [false, false, false, false];
  }
  if (R.mode === 'wires') return [0, 1, 2, 3].map(i => { const w = R.wires.filter(w => w.label === i); if (w.length !== 1) return false; const e = w[0].pts[w[0].pts.length - 1]; const s = R.sockets.slice().sort((a, b) => Math.abs(a.x - e[0]) - Math.abs(b.x - e[0]))[0]; return !!s.lamp; }); // langan pää geometriasta: lähin pistorasia
  if (R.mode === 'mirror') { const k = L.canon(R.ref); return R.opts.map(p => L.canon(p) === k); }
  const T = L.bfs(G, R.open, R.goal >= 0 ? R.goal : 0);
  const P = R.starts ? R.starts.map(s => L.pathTo(T, s)) : null;
  switch (R.kind) {
    case 'reach': case 'fog': return R.starts.map(s => T.par[s] !== -2);
    case 'shortest': { const d = R.starts.map(s => T.dist[s]), m = Math.min(...d); return d.map(x => x === m); }
    case 'race': { const d = R.starts.map((s, i) => T.dist[s] / L.SPEEDS[R.speeds[i]]), m = Math.min(...d); return d.map(x => x === m); }
    case 'traps': { const t = new Set(R.icons.map(i => i.cell)); return P.map(p => !p.some(x => t.has(x))); }
    case 'coins': { const t = new Set(R.icons.map(i => i.cell)); const n = P.map(p => p.filter(x => t.has(x)).length), m = Math.max(...n); return n.map(x => x === m); }
    case 'oneway': { // suunnattu haku
      return R.starts.map(s => { const seen = new Set([s]), q = [s]; while (q.length) { const a = q.pop(); if (a === R.goal) return true; for (const e of G.nb[a]) { if (!R.open[e.s] || seen.has(e.c)) continue; const ar = R.arrows.find(x => x.s === e.s); if (ar && ar.from !== a) continue; seen.add(e.c); q.push(e.c); } } return false; }); }
    case 'shift': { const bl = new Set(R.gates.filter(g => g.st[2]).map(g => g.s)); const T2 = L.bfs(G, R.open, R.goal, bl); return R.starts.map(s => T2.par[s] !== -2); }
    case 'keys': return R.starts.map(s => { // sulkeuma: kerätään avaimia kunnes mikään ei muutu
      const have = new Set(); for (let it = 0; it < 6; it++) { const bl = new Set(R.bars.filter(b => !have.has(b.color)).map(b => b.s)); const T2 = L.bfs(G, R.open, s, bl); if (T2.par[R.goal] !== -2) return true; R.icons.forEach(k => { if (k.t === 'key' && T2.par[k.cell] !== -2) have.add(k.color); }); } return false; });
    case 'portals': { let pos = R.hero, from = -1; const jump = c => R.icons.find(i => i.t === 'portal' && i.cell !== c && i.color === R.icons.find(j => j.cell === c).color).cell;
      for (let g = 0; g < 12; g++) { const T2 = L.bfs(G, R.open, pos); const tg = R.icons.filter(i => i.t === 'portal' && i.cell !== from && T2.par[i.cell] !== -2).map(i => i.cell).concat(R.goals.filter(x => T2.par[x] !== -2));
        if (tg.length !== 1) return [false, false, false, false]; if (R.goals.includes(tg[0])) return R.goals.map(x => x === tg[0]); pos = jump(tg[0]); from = pos; } return [false, false, false, false]; }
  }
}
const N = +process.argv[2] || 40; const t0 = Date.now(); let worst = 0; const TYYPIT = process.argv[3] ? process.argv[3].split(',') : L.kinds;
for (const kind of TYYPIT) for (let tier = 0; tier < 3; tier++) for (const geo of geos) {
  if (['wires', 'mirror', 'laser', 'ice', 'memory'].includes(kind) && geo !== 'square') continue;
  const key = kind + ' t' + tier + ' ' + geo; stat[key] = { ok: 0, nul: 0, c: [0, 0, 0, 0], ms: 0, pisin: 0, v: {} };
  for (let i = 0; i < N; i++) {
    L.seed(i * 7919 + tier * 31 + kind.length * 1000 + geo.length); const t1 = Date.now(); const R = L.make(kind, { tier, geo }); const dt = Date.now() - t1; stat[key].ms += dt; worst = Math.max(worst, dt); stat[key].pisin = Math.max(stat[key].pisin, dt);
    if (!R) { stat[key].nul++; continue; }
    const s = solve(R); if (s.filter(Boolean).length !== 1 || !s[R.correct]) { bad++; console.log('VIRHE', key, i, s, R.correct); continue; }
    if (R.routes.filter(r => r.ok).length !== 1 && R.kind !== 'portals') { bad++; console.log('REITTIVIRHE', key); }
    // kaksi kirjainta ei saa olla sama säde eri suuntiin, eikä ratkaiseva nuoli jäädä maalin kuvan alle
    if (R.mode === 'laser') { const m = R.routes.map(r => r.pts.slice(1, -1)); if (m.some((a, i) => m.some((b, j) => i < j && a.join() === b.slice().reverse().join()))) { bad++; console.log('SAMA SÄDE', key, i); } }
    if (R.routes.some(r => r.fail?.t === 'arrow' && [R.G.sides[r.fail.s].a, R.G.sides[r.fail.s].b].includes(R.goal))) { bad++; console.log('NUOLI MAALIN ALLA', key, i); }
    stat[key].ok++; stat[key].c[R.correct]++;
    for (const [n, x] of Object.entries(vihje(R))) stat[key].v[n] = (stat[key].v[n] || 0) + (x === R.correct);
    if (R.mode !== 'mirror' && R.mode !== 'ice' && R.mode !== 'memory' && R.mode !== 'maze') { L.peilaa(R); const p = solve(R); if (p.filter(Boolean).length !== 1 || !p[R.correct]) { bad++; console.log('PEILIVIRHE', key, i); } } // !peili ei saa muuttaa vastausta
  }
}
for (const [k, v] of Object.entries(stat)) console.log(k.padEnd(26), 'ok', v.ok, 'null', v.nul, 'jakauma', v.c.join('/'), 'ms/kpl', (v.ms / N).toFixed(1), 'pisin', v.pisin, Object.entries(v.v).map(([n, x]) => `${n} ${Math.round(x / v.ok * 100)} %`).join(' '));
console.log('virheitä', bad, 'pisin', worst, 'ms, yhteensä', Date.now() - t0, 'ms');
if (bad) process.exitCode = 1;
