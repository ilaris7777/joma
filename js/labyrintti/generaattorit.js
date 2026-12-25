/* Labyrintti: generaattorit (Ilari 2026-12-18). Puhdas logiikka ilman DOMia, jotta saman koodin voi testata Nodessa.
   Jokainen generaattori rakentaa ensin oikean vastauksen ja sitten harhautukset, ja tarkistaa lopuksi itse,
   että täsmälleen yksi vaihtoehto A–D on oikea. Epäonnistunut yritys palauttaa null ja peli arpoo uuden. */
(function (scope) {
'use strict';
let rnd = Math.random;
function seed(a) { a >>>= 0; rnd = function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ri = n => Math.floor(rnd() * n);
const pick = a => a[ri(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const range = n => Array.from({ length: n }, (_, i) => i);
const between = (a, b) => a + rnd() * (b - a);

/* ---------- geometriat: solut, naapurit ja seinäviivat ---------- */
function finish(G) {
  G.nb = range(G.n).map(() => []); G.border = range(G.n).map(() => []);
  G.sides.forEach((s, i) => { if (s.b < 0) G.border[s.a].push(i); else { G.nb[s.a].push({ c: s.b, s: i }); G.nb[s.b].push({ c: s.a, s: i }); } });
  G.edge = range(G.n).filter(c => G.border[c].length);
  return G;
}
function geoSquare(cols, rows) {
  const G = { kind: 'square', n: cols * rows, cx: [], cy: [], sides: [], W: cols, H: rows, cols, rows };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c; G.cx[i] = c + .5; G.cy[i] = r + .5;
    G.sides.push({ a: i, b: c + 1 < cols ? i + 1 : -1, pts: [[c + 1, r], [c + 1, r + 1]] });
    G.sides.push({ a: i, b: r + 1 < rows ? i + cols : -1, pts: [[c, r + 1], [c + 1, r + 1]] });
    if (!c) G.sides.push({ a: i, b: -1, pts: [[0, r], [0, r + 1]] });
    if (!r) G.sides.push({ a: i, b: -1, pts: [[c, 0], [c + 1, 0]] });
  }
  return finish(G);
}
function geoHex(cols, rows) {
  const s = 1 / Math.sqrt(3), G = { kind: 'hex', n: cols * rows, cx: [], cy: [], sides: [], W: cols + .5, H: (rows - 1) * 1.5 * s + 2 * s, cols, rows };
  const id = (c, r) => c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = id(c, r); G.cx[i] = c + (r & 1 ? 1 : .5); G.cy[i] = s + r * 1.5 * s; }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = id(c, r), o = r & 1;
    const nbs = [id(c + 1, r), id(c + o, r + 1), id(c - 1 + o, r + 1), id(c - 1, r), id(c - 1 + o, r - 1), id(c + o, r - 1)];
    nbs.forEach((b, k) => {
      if (b >= 0 && b < i) return;
      const a = k * Math.PI / 3, dx = Math.cos(a), dy = Math.sin(a), mx = G.cx[i] + dx / 2, my = G.cy[i] + dy / 2;
      G.sides.push({ a: i, b, pts: [[mx + dy * s / 2, my - dx * s / 2], [mx - dy * s / 2, my + dx * s / 2]] });
    });
  }
  return finish(G);
}
function geoCircle(R) {
  const G = { kind: 'circle', n: 0, cx: [], cy: [], sides: [], W: 2 * R + 2, H: 2 * R + 2, rings: R }, O = R + 1;
  const cnt = [1], first = [0]; let n = 6;
  for (let k = 1; k <= R; k++) { if (2 * Math.PI * (k + .5) / n > 2) n *= 2; cnt[k] = n; first[k] = first[k - 1] + cnt[k - 1]; }
  G.n = first[R] + cnt[R]; G.cx[0] = O; G.cy[0] = O;
  const arc = (r, a0, a1) => { const m = Math.max(2, Math.ceil((a1 - a0) * r / .35)), p = []; for (let i = 0; i <= m; i++) { const a = a0 + (a1 - a0) * i / m; p.push([O + r * Math.cos(a), O + r * Math.sin(a)]); } return p; };
  for (let k = 1; k <= R; k++) {
    const m = cnt[k], da = 2 * Math.PI / m;
    for (let j = 0; j < m; j++) {
      const i = first[k] + j, a0 = j * da, a1 = a0 + da, am = a0 + da / 2;
      G.cx[i] = O + (k + .5) * Math.cos(am); G.cy[i] = O + (k + .5) * Math.sin(am);
      G.sides.push({ a: i, b: k === 1 ? 0 : first[k - 1] + (cnt[k - 1] === m ? j : j >> 1), pts: arc(k, a0, a1) });
      G.sides.push({ a: i, b: first[k] + (j + 1) % m, pts: [[O + k * Math.cos(a1), O + k * Math.sin(a1)], [O + (k + 1) * Math.cos(a1), O + (k + 1) * Math.sin(a1)]] });
      if (k === R) G.sides.push({ a: i, b: -1, pts: arc(R + 1, a0, a1) });
    }
  }
  return finish(G);
}
const SIZES = { square: [[20, 12], [27, 16], [34, 20]], hex: [[17, 12], [23, 16], [29, 20]], circle: [[6], [8], [11]] };
function makeGeo(kind, tier) { const s = SIZES[kind][tier]; return kind === 'square' ? geoSquare(s[0], s[1]) : kind === 'hex' ? geoHex(s[0], s[1]) : geoCircle(s[0]); }
const hyp = (G, a, b) => Math.hypot(G.cx[a] - G.cx[b], G.cy[a] - G.cy[b]);

/* ---------- puut ja polut ---------- */
// Growing tree: mix 1 = pitkät kiemurat, mix 0 = lyhyet haarat. ok(a,b) rajaa alueen.
function carve(G, roots, mix, ok) {
  const open = new Uint8Array(G.sides.length), seen = new Uint8Array(G.n);
  for (const root of roots) {
    if (seen[root]) continue; const act = [root]; seen[root] = 1;
    while (act.length) {
      const k = rnd() < mix ? act.length - 1 : ri(act.length), a = act[k];
      const opts = G.nb[a].filter(e => !seen[e.c] && (!ok || ok(a, e.c)));
      if (!opts.length) { act[k] = act[act.length - 1]; act.pop(); continue; }
      const e = pick(opts); open[e.s] = 1; seen[e.c] = 1; act.push(e.c);
    }
  }
  return open;
}
// Leveyshaku avoimia reunoja pitkin. blocked: sivut, joista ei pääse läpi.
function bfs(G, open, root, blocked) {
  const par = new Int32Array(G.n).fill(-2), ps = new Int32Array(G.n).fill(-1), dist = new Float64Array(G.n), hops = new Int32Array(G.n), q = [root];
  par[root] = -1;
  for (let h = 0; h < q.length; h++) { const a = q[h]; for (const e of G.nb[a]) if (open[e.s] && par[e.c] === -2 && !(blocked && blocked.has(e.s))) { par[e.c] = a; ps[e.c] = e.s; dist[e.c] = dist[a] + hyp(G, a, e.c); hops[e.c] = hops[a] + 1; q.push(e.c); } }
  return { par, ps, dist, hops, order: q };
}
const pathTo = (T, a) => { const p = []; for (let x = a; x >= 0; x = T.par[x]) p.push(x); return p; }; // a → juuri
const sideOf = (G, a, b) => { const e = G.nb[a].find(e => e.c === b); return e ? e.s : -1; };
const degree = (G, open, a) => G.nb[a].reduce((n, e) => n + open[e.s], 0);

// Neljä lähtöä reunalta: riittävän kaukana toisistaan. Kirjaimet aina vasemmalta oikealle (A vasemmalla, D oikealla).
function clockwise(G, cells) { return cells.slice().sort((a, b) => G.cx[a] - G.cx[b] || G.cy[a] - G.cy[b]); }
function spread(G, cells, minD) { for (let i = 0; i < cells.length; i++) for (let j = 0; j < i; j++) if (hyp(G, cells[i], cells[j]) < minD) return false; return true; }
function pickStarts(G, cand, minD) {
  for (let t = 0; t < 40; t++) { const s = []; while (s.length < 4) { const c = pick(cand); if (!s.includes(c)) s.push(c); } if (spread(G, s, minD)) return s; }
  return null;
}
function pickGoal(G, central) {
  if (G.kind === 'circle') return 0;
  const f = central ? .18 : .3, ok = range(G.n).filter(c => !G.border[c].length && Math.abs(G.cx[c] / G.W - .5) < f && Math.abs(G.cy[c] / G.H - .5) < f);
  return pick(ok);
}
function base(o) {
  const G = makeGeo(o.geo, o.tier), goal = pickGoal(G, o.central);
  const mix = o.tier ? between(.55, .97) : between(.3, .7);
  const open = carve(G, [pick(range(G.n))], mix), T = bfs(G, open, goal);
  return { G, goal, open, T, cand: G.edge.filter(c => c !== goal && T.hops[c] >= 6), minD: Math.min(G.W, G.H) * .42 };
}
function round(kind, o, B, starts, correct, extra) {
  return Object.assign({ kind, mode: 'maze', tier: o.tier, geo: o.geo, G: B.G, open: B.open, goal: B.goal, starts, correct, icons: [], bars: [], arrows: [], anim: 'seq' }, extra);
}
// Yhteinen runko puutyypeille: arvotaan lähdöt, oikea vastaus ja väärien omat osuudet (ennen yhtymistä oikeaan reittiin).
function treeRound(o, minOwn, build) {
  for (let t = 0; t < 14; t++) {
    const B = base(o);
    for (let u = 0; u < 60; u++) {
      let s = pickStarts(B.G, B.cand, B.minD); if (!s) continue; s = clockwise(B.G, s);
      const P = s.map(c => pathTo(B.T, c)), c = o.oikea ?? ri(4), onC = new Set(P[c]);
      const own = P.map((p, i) => i === c ? p.length : p.findIndex(x => onC.has(x)));
      if (own.some((m, i) => i !== c && (m < minOwn || m < P[i].length * .3))) continue;
      const r = build(B, s, P, c, own); if (r) return r;
    }
  }
  return null;
}
const fmt = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '');

/* ---------- 1. Umpikuja: vain yksi reitti pääsee maaliin ---------- */
function genReach(o) {
  return treeRound(o, 4, (B, s, P, c, own) => {
    const routes = P.map((p, i) => {
      if (i === c) return { cells: p, ok: true };
      const m = own[i], j = o.tier ? Math.max(1, m - 1 - ri(Math.min(5, m - 1))) : 1 + ri(m - 1);
      return { cells: p.slice(0, j + 1), ok: false, fail: { t: 'wall', s: sideOf(B.G, p[j], p[j + 1]) } };
    });
    routes.forEach(r => { if (!r.ok) B.open[r.fail.s] = 0; });
    return round('reach', o, B, s, c, { routes });
  });
}
/* ---------- 2. Nopein reitti: kaikki pääsevät, lyhin voittaa ---------- */
const GAP = [[.12, .3], [.06, .13], [.03, .08]];
function genShortest(o) {
  for (let t = 0; t < 20; t++) {
    const B = base(Object.assign({}, o, { central: rnd() < .5 }));
    for (let u = 0; u < 300; u++) {
      let s = pickStarts(B.G, B.cand, B.minD); if (!s) continue; s = clockwise(B.G, s);
      const L = s.map(c => B.T.dist[c]), ord = range(4).sort((a, b) => L[a] - L[b]), c = ord[0], g = (L[ord[1]] - L[c]) / L[c];
      if (g < GAP[o.tier][0] || g > GAP[o.tier][1] || L[ord[1]] - L[c] < 1.9 || L[ord[3]] > L[c] * 1.7 || L[c] < 14) continue;
      const air = s.map(x => hyp(B.G, x, B.goal)); if (air.every(a => a >= air[c]) && rnd() < .7) continue; // linnuntietä lähin ei saa aina voittaa
      return round('shortest', o, B, s, c, { anim: 'race', routes: s.map((x, i) => ({ cells: pathTo(B.T, x), ok: i === c, speed: 1, val: fmt(L[i]) })) });
    }
  }
  return null;
}
/* ---------- 3. Kilpajuoksu: eri nopeudet, ensimmäinen maalissa voittaa ---------- */
const SPEEDS = [1, 1.5, 2, 3];
function genRace(o) {
  // Voittajan nopeus arvotaan ensin ja muut sijoitetaan sen taakse. Jos lähdöt arvottaisiin vapaasti, auto voittaisi noin joka toisen kisan ja karttaa ei tarvitsisi katsoa.
  const want = ri(4), lo = 1 + GAP[o.tier][0] * .8, hi = 1 + GAP[o.tier][1];
  for (let t = 0; t < 60; t++) {
    const B = base(Object.assign({}, o, { central: rnd() < .4 })), aika = (x, k) => B.T.dist[x] / SPEEDS[k], ekat = B.cand.filter(x => aika(x, want) >= 10);
    if (!ekat.length) continue;
    for (let u = 0; u < 60; u++) {
      const s = [], T0 = aika(s[want] = pick(ekat), want), muut = shuffle([0, 1, 2, 3].filter(k => k !== want));
      if (!muut.every((k, j) => { // toinen tulee tason mukaisen eron päähän, loput enintään puolitoistakertaisessa ajassa
        const c = B.cand.filter(x => { const r = aika(x, k) / T0; return r > lo && r < (j ? 1.5 : hi) && !s.includes(x); }); if (c.length) s[k] = pick(c); return c.length; })) continue;
      if (!spread(B.G, s, B.minD * .8)) continue;
      const st = clockwise(B.G, s), sp = st.map(x => s.indexOf(x)), T = st.map((x, i) => aika(x, sp[i])), c = sp.indexOf(want);
      return round('race', o, B, st, c, { anim: 'race', speeds: sp, routes: st.map((x, i) => ({ cells: pathTo(B.T, x), ok: i === c, speed: SPEEDS[sp[i]], val: fmt(T[i]) + ' s' })) });
    }
  }
  return null;
}
/* ---------- 4. Ansat: väärillä reiteillä on ansa, oikealla ei ---------- */
function offPath(B, P) { const on = new Set(P.flat()); on.add(B.goal); return range(B.G.n).filter(c => !on.has(c)); }
function genTraps(o) {
  return treeRound(o, 4, (B, s, P, c, own) => {
    const traps = new Set(), onC = new Set(P[c]);
    P.forEach((p, i) => { if (i === c) return; const n = rnd() < .35 ? 2 : 1; for (let k = 0; k < n; k++) traps.add(p[1 + ri(own[i] - 1)]); });
    const free = offPath(B, P), near = shuffle(free.filter(x => B.G.nb[x].some(e => B.open[e.s] && onC.has(e.c))));
    near.slice(0, 3 + o.tier * 2).forEach(x => traps.add(x));
    const want = Math.round(B.G.n * (.03 + .008 * o.tier)); for (const x of shuffle(free)) { if (traps.size >= want) break; traps.add(x); }
    const routes = P.map((p, i) => { const j = p.findIndex(x => traps.has(x)); return j < 0 ? { cells: p, ok: true } : { cells: p.slice(0, j + 1), ok: false, fail: { t: 'trap', cell: p[j] } }; });
    if (routes.filter(r => r.ok).length !== 1 || !routes[c].ok) return null;
    return round('traps', o, B, s, c, { routes, icons: [...traps].map(cell => ({ cell, t: 'trap' })) });
  });
}
/* ---------- 5. Keräily: mikä reitti kerää eniten ---------- */
function genCoins(o) {
  return treeRound(o, 3, (B, s, P, c) => {
    const top = 6 + ri(5), gap = o.tier ? 1 : 2, target = P.map((p, i) => i === c ? top : top - gap - (rnd() < .5 ? 0 : ri(3)));
    if (!target.some((v, i) => i !== c && v === top - gap)) target[(c + 1 + ri(3)) % 4] = top - gap;
    for (let t = 0; t < 40; t++) {
      const cnt = [0, 0, 0, 0], coins = new Set(), who = new Map();
      P.forEach((p, i) => p.forEach(x => { if (x !== B.goal) (who.get(x) || who.set(x, []).get(x)).push(i); }));
      for (const [x, w] of shuffle([...who])) if (w.every(i => cnt[i] < target[i]) && rnd() < .6) { coins.add(x); w.forEach(i => cnt[i]++); }
      if (cnt.some((v, i) => v !== target[i])) continue;
      const free = shuffle(offPath(B, P)), extra = Math.round(B.G.n * .07); free.slice(0, extra).forEach(x => coins.add(x));
      return round('coins', o, B, s, c, { routes: P.map((p, i) => ({ cells: p, ok: i === c, val: String(cnt[i]), count: p.map(x => coins.has(x)) })), icons: [...coins].map(cell => ({ cell, t: 'coin' })) });
    }
    return null;
  });
}
/* ---------- 6. Yksisuuntaiset: nuolta vastaan ei pääse ---------- */
function genOneway(o) {
  return treeRound(o, 4, (B, s, P, c, own) => {
    const G = B.G, arr = new Map(); // sivu → {from,to}
    const put = (a, b) => { const sd = sideOf(G, a, b); if (!arr.has(sd)) arr.set(sd, { s: sd, from: a, to: b }); return sd; };
    const blockAt = P.map((p, i) => i === c ? -1 : (o.tier ? Math.max(0, own[i] - 1 - ri(Math.min(6, own[i]))) : ri(own[i])));
    P.forEach((p, i) => { if (i !== c) put(p[blockAt[i] + 1], p[blockAt[i]]); });
    P.forEach((p, i) => { const n = i === c ? 2 + ri(2) : 1 + ri(2); for (let k = 0; k < n; k++) { const j = ri(p.length - 1); put(p[j], p[j + 1]); } });
    const on = new Set(); P.forEach(p => p.forEach((x, j) => j && on.add(sideOf(G, p[j - 1], x))));
    const free = shuffle(range(G.sides.length).filter(i => B.open[i] && !on.has(i) && G.sides[i].b >= 0)), want = Math.round(G.n * (.025 + .008 * o.tier));
    for (const i of free.slice(0, want)) { const sd = G.sides[i]; rnd() < .5 ? arr.set(i, { s: i, from: sd.a, to: sd.b }) : arr.set(i, { s: i, from: sd.b, to: sd.a }); }
    const routes = P.map(p => { for (let j = 0; j + 1 < p.length; j++) { const a = arr.get(sideOf(G, p[j], p[j + 1])); if (a && a.from !== p[j]) return { cells: p.slice(0, j + 1), ok: false, fail: { t: 'arrow', s: a.s } }; } return { cells: p, ok: true }; });
    if (routes.filter(r => r.ok).length !== 1 || !routes[c].ok || routes.some(r => r.fail && [G.sides[r.fail.s].a, G.sides[r.fail.s].b].includes(B.goal))) return null; // ratkaiseva nuoli ei saa jäädä maalin kuvan alle
    return round('oneway', o, B, s, c, { routes, arrows: [...arr.values()] });
  });
}
/* ---------- 7. Siirtyvät seinät: portit vaihtuvat kahdesti, viimeinen asento ratkaisee ---------- */
function genShift(o) {
  return treeRound(o, 4, (B, s, P, c, own) => {
    const G = B.G, gates = new Map(), add = (a, b, grp) => { const sd = sideOf(G, a, b); if (gates.has(sd)) return null; const g = { s: sd, grp, st: [false, false, false] }; gates.set(sd, g); return g; };
    const onC = []; for (let k = 0, n = 1 + ri(2); k < n; k++) { const j = ri(P[c].length - 1), g = add(P[c][j], P[c][j + 1], c); if (g) onC.push(g); }
    const wrong = P.map((p, i) => { if (i === c) return []; const r = []; for (let k = 0, n = 1 + (rnd() < .4); k < n; k++) { const j = ri(own[i]), g = add(p[j], p[j + 1], i); if (g) r.push(g); } return r; });
    if (!onC.length || wrong.some((w, i) => i !== c && !w.length)) return null;
    const on = new Set(); P.forEach(p => p.forEach((x, j) => j && on.add(sideOf(G, p[j - 1], x))));
    const free = shuffle(range(G.sides.length).filter(i => B.open[i] && !on.has(i) && G.sides[i].b >= 0));
    free.slice(0, 2 + o.tier).forEach(i => gates.set(i, { s: i, grp: -1, st: [rnd() < .5, rnd() < .5, rnd() < .5] }));
    for (let ph = 0; ph < 2; ph++) { onC.forEach(g => g.st[ph] = rnd() < .5); if (!onC.some(g => g.st[ph])) pick(onC).st[ph] = true; wrong.flat().forEach(g => g.st[ph] = rnd() < .45); }
    wrong.forEach(w => { if (!w.length) return; w.forEach(g => g.st[2] = rnd() < .5); if (!w.some(g => g.st[2])) pick(w).st[2] = true; });
    for (const g of gates.values()) if (g.st[0] === g.st[1] && g.st[1] === g.st[2]) g.st[ri(2)] = !g.st[2]; // jokainen portti liikkuu ainakin kerran
    if (!onC.some(g => g.st[0]) || !onC.some(g => g.st[1])) return null;
    const routes = P.map(p => { for (let j = 0; j + 1 < p.length; j++) { const g = gates.get(sideOf(G, p[j], p[j + 1])); if (g && g.st[2]) return { cells: p.slice(0, j + 1), ok: false, fail: { t: 'gate', s: g.s } }; } return { cells: p, ok: true }; });
    if (routes.filter(r => r.ok).length !== 1 || !routes[c].ok) return null;
    return round('shift', o, B, s, c, { routes, gates: [...gates.values()] });
  });
}
/* ---------- 8. Sumu: umpikuja, mutta vain valokeilat näyttävät kartan ---------- */
function genFog(o) { const r = genReach(o); if (r) { r.kind = 'fog'; r.fog = true; } return r; }

/* ---------- alueet: jokainen lähtö omassa suljetussa lohkossaan ---------- */
function grow(G, seeds, skip) {
  const zone = new Int16Array(G.n).fill(-1), fr = seeds.map(s => [s]); let left = true;
  seeds.forEach((s, z) => zone[s] = z);
  while (left) {
    left = false;
    for (let z = 0; z < seeds.length; z++) {
      const f = fr[z];
      while (f.length) {
        const k = ri(f.length), a = f[k], opts = G.nb[a].filter(e => zone[e.c] < 0 && e.c !== skip);
        if (!opts.length) { f[k] = f[f.length - 1]; f.pop(); continue; }
        const e = pick(opts); zone[e.c] = z; f.push(e.c); left = true; break;
      }
    }
  }
  return zone;
}
function walk(G, open, from, to, blocked) { const T = bfs(G, open, to, blocked); return T.par[from] === -2 ? null : pathTo(T, from); } // from → to

/* ---------- 9. Avain ja ovi ---------- */
function genKeys(o) {
  for (let t = 0; t < 40; t++) {
    const G = makeGeo(o.geo, o.tier), goal = pickGoal(G, true), nbs = shuffle(G.nb[goal].slice());
    if (nbs.length < 4) continue;
    const seeds = nbs.slice(0, 4).map(e => e.c), zone = grow(G, seeds, goal), mix = between(.5, .95);
    const open = carve(G, seeds, mix, (a, b) => b !== goal && zone[a] === zone[b]);
    seeds.forEach(sd => open[sideOf(G, sd, goal)] = 1);
    const Tg = bfs(G, open, goal), goalSides = seeds.map(sd => sideOf(G, sd, goal));
    // lähtö: alueen reunasolu, josta on pitkä matka maaliin
    const st = seeds.map((sd, z) => { const c = G.edge.filter(x => zone[x] === z).sort((a, b) => Tg.hops[b] - Tg.hops[a]); return c.length ? c[ri(Math.min(3, c.length))] : -1; });
    if (st.some(x => x < 0 || Tg.hops[x] < 9) || !spread(G, st, 2)) continue; // vierekkäiset lähdöt: A–D-merkit menisivät päällekkäin
    const order = clockwise(G, st), zs = order.map(x => zone[x]), c = ri(4);
    const kinds = o.tier === 0 ? shuffle(['col', 'behind', pick(['col', 'behind'])]) : o.tier === 1 ? shuffle(['col', 'behind', 'lock2', 'second']).slice(0, 3) : shuffle(['lock2', 'second', pick(['lock2', 'second'])]); // vaikein taso: joka reitillä kaksi ovea ja kaksi avainta, ettei ovien laskeminen riitä
    const okKind = o.tier === 0 ? 'ok1' : o.tier === 1 ? pick(['ok1', 'ok2']) : 'ok2';
    const bars = [], icons = [], used = new Set(order), routes = []; let fail = false;
    order.forEach((start, i) => {
      const kind = i === c ? okKind : kinds.pop(), P = pathTo(Tg, start), E = P.length - 1, two = kind === 'ok2' || kind === 'lock2' || kind === 'second';
      const d = (two ? [Math.round(E * between(.3, .5)), Math.round(E * between(.68, .92))] : [Math.round(E * between(.55, .9))]).map(j => Math.max(2, Math.min(E - 2, j)));
      if (two && d[1] - d[0] < 2) { fail = true; return; }
      const cols = shuffle(range(4)), doors = d.map((j, k) => ({ s: sideOf(G, P[j], P[j + 1]), color: cols[k], at: j }));
      const blocked = new Set(doors.map(x => x.s)), sealed = new Set([...blocked, ...goalSides]), comp = from => new Set(bfs(G, open, from, sealed).order);
      const A = comp(start), Bc = comp(P[d[0] + 1]), C = two ? comp(P[d[1] + 1]) : null;
      const place = (set, color) => {
        const all = [...set].filter(x => !used.has(x) && x !== goal), leaf = all.filter(x => degree(G, open, x) === 1 && !P.includes(x));
        const cell = leaf.length && rnd() < .8 ? pick(leaf) : all.length ? pick(all) : -1;
        if (cell < 0) { fail = true; return; } used.add(cell); icons.push({ cell, t: 'key', color });
      };
      const [a, b, x, y] = cols;
      if (kind === 'ok1') place(A, a);
      else if (kind === 'ok2') { place(A, a); place(rnd() < .6 ? Bc : A, b); }
      else if (kind === 'col') place(A, b);
      else if (kind === 'behind') place(Bc, a);
      else if (kind === 'lock2') { place(A, b); place(Bc, a); }
      else { place(A, a); rnd() < .5 ? place(C, b) : place(Bc, x); }
      if (o.tier && rnd() < .5) place(A, two ? y : x); // harhautusavain, joka ei sovi tämän alueen oviin
      doors.forEach(dr => bars.push({ s: dr.s, t: 'door', color: dr.color }));
      // simulointi: haetaan avain vasta kun ovi tulee vastaan
      const have = new Set(), cells = [start], closed = new Set(blocked); let pos = start, ok = true, fl = null;
      const go = to => { const w = walk(G, open, pos, to, closed); if (!w) return false; cells.push(...w.slice(1)); pos = to; return true; };
      for (const dr of doors) {
        if (!have.has(dr.color)) {
          const reach = new Set(bfs(G, open, pos, closed).order), key = icons.filter(k => k.t === 'key' && k.color === dr.color && reach.has(k.cell)).map(k => k.cell);
          if (key.length) { go(key[0]); have.add(dr.color); }
        }
        if (!go(P[dr.at])) { fail = true; return; }
        if (!have.has(dr.color)) { ok = false; fl = { t: 'door', s: dr.s }; break; }
        closed.delete(dr.s); go(P[dr.at + 1]);
      }
      if (ok && !go(goal)) { fail = true; return; }
      routes.push({ cells, ok, fail: fl, zone: zone[start] });
    });
    if (fail || routes.filter(r => r.ok).length !== 1 || !routes[c].ok) continue;
    return { kind: 'keys', mode: 'maze', tier: o.tier, geo: o.geo, G, open, goal, starts: order, correct: c, icons, bars, arrows: [], anim: 'seq', routes, zone };
  }
  return null;
}
/* ---------- 10. Portaalit: yksi seikkailija, neljä maalia ---------- */
function genPortals(o) {
  for (let t = 0; t < 60; t++) {
    const G = makeGeo(o.geo, o.tier);
    const hero = o.tier === 0 ? 2 : o.tier === 1 ? pick([2, 3, 3]) : pick([3, 4]);
    const others = o.tier === 0 ? [2, 2, 2] : shuffle(o.tier === 1 ? pick([[2, 2, 2], [2, 2, 3]]) : pick([[2, 2, 3], [2, 3, 3], [2, 2, 2]]));
    const chains = [hero, ...others], Z = chains.reduce((a, b) => a + b, 0), seeds = [pick(range(G.n))];
    while (seeds.length < Z) { let best = -1, bd = -1; for (let k = 0; k < 8; k++) { const c = ri(G.n), d = Math.min(...seeds.map(s => hyp(G, s, c))); if (d > bd) { bd = d; best = c; } } seeds.push(best); }
    const zone = grow(G, seeds, -1), size = new Array(Z).fill(0); zone.forEach(z => size[z]++);
    if (size.some(n => n < Math.max(7, G.n / Z * .45))) continue;
    const open = carve(G, seeds, between(.5, .95), (a, b) => zone[a] === zone[b]);
    const zs = shuffle(range(Z)), used = new Set(), icons = [];
    const spot = z => { // umpikuja kaukana alueen muista merkeistä
      const mine = [...used].filter(x => zone[x] === z), all = range(G.n).filter(x => zone[x] === z && !used.has(x)), leaf = all.filter(x => degree(G, open, x) === 1);
      const far = (leaf.length ? leaf : all).filter(x => mine.every(m => hyp(G, m, x) > 3)), c = pick(far.length ? far : all); used.add(c); return c;
    };
    let pair = 0, zi = 0; const goals = [], jump = new Map(); let start = -1, heroGoal = -1;
    chains.forEach((len, ci) => {
      const zz = zs.slice(zi, zi + len); zi += len;
      if (!ci) { start = spot(zz[0]); icons.push({ cell: start, t: 'hero' }); }
      for (let k = 0; k + 1 < len; k++) { const a = spot(zz[k]), b = spot(zz[k + 1]); icons.push({ cell: a, t: 'portal', color: pair }, { cell: b, t: 'portal', color: pair }); jump.set(a, b); jump.set(b, a); pair++; }
      const g = spot(zz[len - 1]); goals.push(g); if (!ci) heroGoal = g;
    });
    if (pair > 8) continue;
    if (!spread(G, goals, 2)) continue; // vierekkäiset maalit: A–D-merkit menisivät päällekkäin
    goals.sort((a, b) => G.cx[a] - G.cx[b] || G.cy[a] - G.cy[b]);
    // simulointi: kuljetaan alueen ainoaan toiseen kohteeseen
    const cells = [start], jumps = []; let pos = start, from = -1, guard = 0, end = -1;
    while (guard++ < 12) {
      const reach = bfs(G, open, pos).order, tg = reach.filter(x => x !== pos && x !== from && (jump.has(x) || goals.includes(x)));
      if (tg.length !== 1) break;
      cells.push(...walk(G, open, pos, tg[0]).slice(1));
      if (goals.includes(tg[0])) { end = tg[0]; break; }
      jumps.push(cells.length - 1); pos = jump.get(tg[0]); from = pos; cells.push(pos);
    }
    if (end !== heroGoal || end < 0) continue;
    const c = goals.indexOf(end);
    return { kind: 'portals', mode: 'maze', tier: o.tier, geo: o.geo, G, open, goal: -1, goals, starts: null, hero: start, correct: c, icons, bars: [], arrows: [], anim: 'hero', routes: [{ cells, ok: true, jumps }], zone, pairs: pair };
  }
  return null;
}
/* ---------- 11. Langat ---------- */
function spline(P, per) { // Catmull–Rom pisteiden läpi
  const out = [], n = P.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
    for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(d => .5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3))); }
  }
  out.push(P[n - 1]); return out;
}
function genWires(o) {
  // Tiheä lankaverkko ruudukossa: langat kulkevat vaaka- ja pystyvetoina, kääntyvät pyöreästi ja risteävät vain kohtisuoraan,
  // joten jokainen risteys on yksiselitteinen. N lankaa, joista neljä on A–D. Lamppuja on useita, mutta vain yksi niistä saa
  // virtansa A–D-langasta: lampusta taaksepäin seuraaminen ei siis riitä yhdellä yrityksellä.
  const W = 16, H = 9, t = o.tier, rows = [10, 13, 16][t], N = [6, 8, 9][t], LAMPS = [2, 3, 4][t], KMIN = [3, 4, 5][t], KMAX = [5, 6, 7][t], MINLEN = [30, 42, 56][t];
  const cs = 6.35 / rows, cols = Math.floor(15.2 / cs), gx0 = (W - cols * cs) / 2, gy0 = 1.3, half = Math.floor(rows / 2), DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const colOf = i => Math.min(cols - 2, Math.max(1, Math.round((i + .5) * cols / N - .5))), cx = c => gx0 + (c + .5) * cs, cy = r => gy0 + (r + .5) * cs;
  const ends = new Set(range(N).map(colOf)), sockOf = new Map(range(N).map(i => [colOf(i), i])), mids = range(cols).filter(c => !ends.has(c)); // välivedot vain sarakkeissa, joissa ei ole langan päätä
  for (let round = 0; round < 80; round++) {
    let occ = new Uint8Array(cols * rows); // 0 tyhjä, 1 vaakaveto, 2 pystyveto, 3 täynnä (mutka tai risteys)
    // jokaisen langan ensimmäinen mutka varataan etukäteen, jotta muiden vaakavedot eivät tuki lähtösarakkeita; pistorasia valitaan vasta kulun lopussa vapaista
    const yTop = range(N).map(() => ri(half)), resv = new Int8Array(cols * rows).fill(-1), sockUsed = new Uint8Array(N);
    for (let i = 0; i < N; i++) resv[yTop[i] * cols + colOf(i)] = i;
    const wires = []; let fail = false;
    for (const i of shuffle(range(N))) {
      const c0 = colOf(i), y1 = yTop[i], at = (c, r) => r * cols + c; let best = null, c1 = -1, sock = -1;
      // pohja = varaukset täysinä ja oma alkuveto merkittynä: sama kaikille yrityksille, joten se tehdään vain kerran
      const pohja = occ.slice(); for (let q = 0; q < pohja.length; q++) if (resv[q] >= 0) pohja[q] = 3;
      let alku = occ[at(c0, y1)] === 0; for (let r = 0; r < y1 && alku; r++) { const q = at(c0, r); if (pohja[q] < 2) pohja[q] = pohja[q] ? 3 : 2; else alku = false; }
      const w = new Uint8Array(pohja.length);
      for (let u = 0; u < 80 && !best && alku; u++) {
        // ohjattu satunnaiskulku: vuorotellen vaaka- ja pystyveto, jokainen pysähdys vapaaseen ruutuun; lopuksi oman alamutkan kautta pistorasiaan
        w.set(pohja); const pass = (c, r, hz) => { const v = w[r * cols + c]; return v === 0 || v === (hz ? 2 : 1); }, stop = (c, r) => w[r * cols + c] === 0;
        const mark = (c, r, hz) => { w[at(c, r)] = w[at(c, r)] === 0 ? (hz ? 1 : 2) : 3; };
        let good = true, vapaa = null, ylin = 0;
        // vapaa[q] = ylin rivi, jolta langanpään sarakkeesta q pääsee suoraan alas; rows, jos pistorasia ei käy
        const alas = () => { const v = new Uint8Array(cols).fill(rows); for (const q of ends) { const sI = sockOf.get(q); if (sockUsed[sI] || Math.abs(sI - i) < 2) continue; let b = rows; while (b > 0 && pass(q, b - 1, false)) b--; v[q] = b; } return v; };
        const endings = (x, y, len0) => { // kaikki tavat päättää sarakkeesta x: pystyveto riville yb, vaakaveto vapaan pistorasian sarakkeeseen ja alas
          const out = [];
          for (const dv of [1, -1]) for (let yb = y + dv; yb >= 0 && yb < rows; yb += dv) {
            if (yb >= ylin && len0 + Math.abs(yb - y) + cols + rows - yb >= MINLEN && stop(x, yb)) for (const dh of [1, -1]) for (let q = x + dh; q >= 0 && q < cols; q += dh) {
              if (vapaa[q] <= yb && stop(q, yb) && len0 + Math.abs(yb - y) + Math.abs(q - x) + rows - yb >= MINLEN) out.push([yb, q, sockOf.get(q)]);
              if (!pass(q, yb, true)) break;
            }
            if (!pass(x, yb, false)) break;
          }
          return out;
        };
        const corners = [[c0, y1]]; let c = c0, r = y1, len = y1 + 1, hz = true, jogs = 0, fin = false;
        for (let m = 0; m < 40 && good && !fin; m++) {
          if (hz) {
            const cands = []; for (const dir of [1, -1]) for (let x = c + dir; x >= 0 && x < cols; x += dir) { if (stop(x, r) && !ends.has(x)) cands.push(x); if (!pass(x, r, true)) break; }
            if (!cands.length) { good = false; break; }
            let endable = []; if (jogs + 2 >= KMIN && (jogs + 2 >= KMAX || rnd() < .55) && (ylin = Math.min(...vapaa = alas())) < rows) for (const x of cands) for (const e of endings(x, r, len + Math.abs(x - c))) endable.push([x, e]);
            const end = endable.length ? pick(endable) : null, far = cands.filter(x => Math.abs(x - c) >= cols / 3), x = end ? end[0] : pick(far.length && rnd() < .5 ? far : cands), dir = Math.sign(x - c);
            for (let q = c + dir; q !== x; q += dir) mark(q, r, true); w[at(x, r)] = 3; len += Math.abs(x - c); c = x; corners.push([c, r]); jogs++; hz = false;
            if (end) { corners.push([c, end[1][0]], [end[1][1], end[1][0]]); c1 = end[1][1]; sock = end[1][2]; fin = true; }
          } else {
            if (jogs >= KMAX + 2) { good = false; break; }
            const cands = []; for (const dir of [1, -1]) for (let y = r + dir; y >= 0 && y < rows; y += dir) { if (stop(c, y)) cands.push(y); if (!pass(c, y, false)) break; }
            if (!cands.length) { good = false; break; }
            const y = pick(cands), dir = Math.sign(y - r);
            for (let q = r + dir; q !== y; q += dir) mark(c, q, false); w[at(c, y)] = 3; len += Math.abs(y - r); r = y; corners.push([c, r]); hz = true;
          }
        }
        if (!good || !fin) continue;
        // kuljetaan reitti ruutu kerrallaan ja tarkistetaan varaukset
        const tmp = occ.slice(), states = []; let d = 1, ci = 0, ok = true; c = c0; r = 0;
        for (let guard = 0; guard < 2000 && ok; guard++) {
          const cell = r * cols + c; let dout = d;
          if (resv[cell] >= 0 && resv[cell] !== i) { ok = false; break; }
          if (ci < corners.length && corners[ci][0] === c && corners[ci][1] === r) {
            ci++; const nx = ci < corners.length ? corners[ci] : [c, rows];
            dout = nx[0] > c ? 0 : nx[0] < c ? 2 : nx[1] > r ? 1 : 3;
            if (dout === d || dout === (d + 2) % 4 || tmp[cell] !== 0) { ok = false; break; }
            tmp[cell] = 3;
          } else { const need = d % 2 ? 1 : 2; if (tmp[cell] === 0) tmp[cell] = d % 2 ? 2 : 1; else if (tmp[cell] === need) tmp[cell] = 3; else { ok = false; break; } }
          states.push({ cell, din: d, dout }); d = dout; c += DX[d]; r += DY[d];
          if (r >= rows) break; if (c < 0 || c >= cols || r < 0) { ok = false; break; }
        }
        if (!ok || ci < corners.length || states.length < MINLEN) continue;
        occ = tmp; best = states; sockUsed[sock] = 1;
      }
      if (!best) { fail = true; break; }
      // murtoviiva: pystyveto ylhäältä, ruudut (suora tai neljänneskaari), pystyveto alas
      const h = cs / 2, pts = [[cx(c0), .9]];
      for (const st of best) {
        const c2 = st.cell % cols, r2 = (st.cell - c2) / cols, x = cx(c2), y = cy(r2), ein = [x - DX[st.din] * h, y - DY[st.din] * h], eout = [x + DX[st.dout] * h, y + DY[st.dout] * h];
        if (st.din === st.dout) { pts.push(ein, [x, y]); continue; }
        const kx = x - DX[st.din] * h + DX[st.dout] * h, ky = y - DY[st.din] * h + DY[st.dout] * h;
        for (let a = 0; a < 7; a++) { const q = a / 7 * Math.PI / 2; pts.push([kx + (ein[0] - kx) * Math.cos(q) + (eout[0] - kx) * Math.sin(q), ky + (ein[1] - ky) * Math.cos(q) + (eout[1] - ky) * Math.sin(q)]); }
      }
      pts.push([cx(c1), gy0 + rows * cs], [cx(c1), H - 1]);
      wires.push({ pts, top: i, end: sock, cells: best.length });
    }
    if (fail) continue;
    const lab = shuffle(range(N)).slice(0, 4).sort((a, b) => a - b); wires.sort((a, b) => a.top - b.top); wires.forEach(w => { w.label = lab.indexOf(w.top); });
    const c = ri(4), lit = wires.find(w => w.label === c).end, extra = shuffle(wires.filter(w => w.label < 0)).slice(0, LAMPS - 1).map(w => w.end);
    return { kind: 'wires', mode: 'wires', tier: t, W, H, cs, wires, sockets: range(N).map(i => ({ x: cx(colOf(i)), lamp: i === lit || extra.includes(i), lit: i === lit })), correct: c, anim: 'seq',
      routes: range(4).map(i => { const w = wires.find(w => w.label === i); return { pts: w.pts, ok: i === c }; }) };
  }
  return null;
}
/* ---------- 12. Käännetty reitti ---------- */
const N5 = 5, rot = p => p.map(([x, y]) => [N5 - 1 - y, x]), mir = p => p.map(([x, y]) => [N5 - 1 - x, y]), rotN = (p, n) => { for (let i = 0; i < n; i++) p = rot(p); return p; };
const dirs = p => p.slice(1).map((q, i) => 'RDLU'[[[1, 0], [0, 1], [-1, 0], [0, -1]].findIndex(d => d[0] === q[0] - p[i][0] && d[1] === q[1] - p[i][1])]).join('');
const canon = p => range(4).map(n => dirs(rotN(p, n))).sort()[0];
const valid = p => p.every(([x, y]) => x >= 0 && y >= 0 && x < N5 && y < N5) && new Set(p.map(q => q[0] * 9 + q[1])).size === p.length && p.slice(1).every((q, i) => Math.abs(q[0] - p[i][0]) + Math.abs(q[1] - p[i][1]) === 1);
function mutate(p) {
  for (let t = 0; t < 60; t++) {
    const q = p.map(x => x.slice()), m = ri(3);
    if (m === 0) { const j = 1 + ri(p.length - 2), a = p[j - 1], b = p[j + 1]; if (a[0] === b[0] || a[1] === b[1]) continue; q[j] = [a[0] + b[0] - p[j][0], a[1] + b[1] - p[j][1]]; }
    else { const e = m === 1 ? q.length - 1 : 0, nb = m === 1 ? q[e - 1] : q[1], d = pick([[1, 0], [0, 1], [-1, 0], [0, -1]]); q[e] = [nb[0] + d[0], nb[1] + d[1]]; }
    if (valid(q) && canon(q) !== canon(p)) return q;
  }
  return null;
}
function genMirror(o) {
  const L = [9, 12, 15][o.tier];
  for (let t = 0; t < 400; t++) {
    const p = [[ri(N5), ri(N5)]]; let d = ri(4);
    while (p.length <= L) {
      const D = [[1, 0], [0, 1], [-1, 0], [0, -1]], opts = range(4).filter(k => valid([...p, [p[p.length - 1][0] + D[k][0], p[p.length - 1][1] + D[k][1]]]));
      if (!opts.length) break; d = opts.includes(d) && rnd() < .45 ? d : pick(opts); p.push([p[p.length - 1][0] + D[d][0], p[p.length - 1][1] + D[d][1]]);
    }
    if (p.length <= L) continue;
    const m1 = mutate(p), m2 = mutate(mir(p)), m3 = rnd() < .5 ? mutate(p) : mir(p); if (!m1 || !m2 || !m3) continue;
    const dec = shuffle([mir(p), m1, rnd() < .5 ? m2 : m3]), c = ri(4), all = dec.slice(); all.splice(c, 0, p);
    const keys = all.map(canon); if (new Set(keys).size < 4) continue;
    const rs = all.map(() => o.tier ? ri(4) : 0), rr = (rs[c] + 1 + ri(3)) % 4;
    return { kind: 'mirror', mode: 'mirror', tier: o.tier, n: N5, ref: rotN(p, rr), opts: all.map((q, i) => rotN(q, rs[i])), truth: all.map((q, i) => rotN(p, rs[i])), correct: c, anim: 'seq', routes: range(4).map(i => ({ ok: i === c })) };
  }
  return null;
}

const GEN = { reach: genReach, shortest: genShortest, race: genRace, traps: genTraps, coins: genCoins, oneway: genOneway, shift: genShift, fog: genFog, keys: genKeys, portals: genPortals, wires: genWires, mirror: genMirror };
function make(kind, o) { for (let t = 0; t < 6; t++) { const r = GEN[kind](o); if (r) return r; } return null; }
scope.LabGen = { make, seed, get kinds() { return Object.keys(GEN); }, SPEEDS, bfs, pathTo, sideOf, canon,
  _: { geoSquare, geoHex, geoCircle, GEN, treeRound, round, offPath, arvo: () => rnd(), ri, pick, shuffle, range, between } }; // _: uudet tyypit (generaattorit-uudet.js) rakentuvat samoista osista
})(typeof globalThis !== 'undefined' ? globalThis : this);
