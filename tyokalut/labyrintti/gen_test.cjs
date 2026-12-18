// Riippumaton tarkistus: ratkaistaan jokainen kierros uudelleen omalla ratkaisijalla.
require('./lab_gen.js'); const L = globalThis.LabGen;
const geos = ['square', 'hex', 'circle']; let bad = 0; const stat = {};
function solve(R) {
  const G = R.G;
  if (R.mode === 'wires') { const lamp = R.sockets.findIndex(s => s.lamp); return R.wires.filter(w => w.label >= 0).map(w => w.end === lamp); }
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
const N = +process.argv[2] || 40; const t0 = Date.now(); let worst = 0;
for (const kind of L.kinds) for (let tier = 0; tier < 3; tier++) for (const geo of geos) {
  if ((kind === 'wires' || kind === 'mirror') && geo !== 'square') continue;
  const key = kind + ' t' + tier + ' ' + geo; stat[key] = { ok: 0, nul: 0, c: [0, 0, 0, 0], ms: 0 };
  for (let i = 0; i < N; i++) {
    L.seed(i * 7919 + tier * 31 + kind.length * 1000 + geo.length); const t1 = Date.now(); const R = L.make(kind, { tier, geo }); const dt = Date.now() - t1; stat[key].ms += dt; worst = Math.max(worst, dt);
    if (!R) { stat[key].nul++; continue; }
    const s = solve(R); if (s.filter(Boolean).length !== 1 || !s[R.correct]) { bad++; console.log('VIRHE', key, i, s, R.correct); continue; }
    if (R.routes.filter(r => r.ok).length !== 1 && R.kind !== 'portals') { bad++; console.log('REITTIVIRHE', key); }
    stat[key].ok++; stat[key].c[R.correct]++;
  }
}
for (const [k, v] of Object.entries(stat)) console.log(k.padEnd(26), 'ok', v.ok, 'null', v.nul, 'jakauma', v.c.join('/'), 'ms/kpl', Math.round(v.ms / N));
console.log('virheitä', bad, 'pisin', worst, 'ms, yhteensä', Date.now() - t0, 'ms');
