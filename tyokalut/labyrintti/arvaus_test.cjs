/* Reiluustesti: kuinka usein yksinkertainen arvaus (aina auto, aina kaksi ovea, lähin lähtö…) osuu oikeaan katsomatta reittejä.
   Sattuma on 25 %. Käyttö: node tyokalut/labyrintti/arvaus_test.cjs [karttoja/taso/muoto] [tyyppi,tyyppi]   Kaatuu, jos kilpajuoksun tai avainkartan vihje osuu yli rajan. */
require('../../js/labyrintti/generaattorit.js'); const L = globalThis.LabGen;
const N = +process.argv[2] || 300, kinds = (process.argv[3] || 'race,keys').split(','), RAJA = { race: 31, keys: 31 };
const rnd = a => a[Math.floor(Math.random() * a.length)], arr = [0, 1, 2, 3];
const suurin = f => { const v = arr.map(f), m = Math.max(...v); return arr.filter(i => v[i] === m); }, pienin = f => suurin(i => -f(i));
function vihjeet(R) { // nimi → vaihtoehdot, joista arvaaja valitsisi
  const G = R.G, h = {}; for (const i of arr) h['kirjain ' + 'ABCD'[i]] = [i];
  if (R.mode !== 'maze') return h;
  const p = R.starts || R.goals, kohde = R.starts ? R.goal : R.hero, ilma = i => Math.hypot(G.cx[p[i]] - G.cx[kohde], G.cy[p[i]] - G.cy[kohde]);
  h['linnuntietä lähin'] = pienin(ilma); h['linnuntietä kaukaisin'] = suurin(ilma);
  if (R.speeds) for (let k = 0; k < 4; k++) h['nopeus ' + L.SPEEDS[k]] = [R.speeds.indexOf(k)];
  if (R.speeds) { const s = i => ilma(i) / L.SPEEDS[R.speeds[i]]; h['linnuntie/nopeus lyhin'] = pienin(s); }
  if (R.kind === 'keys') {
    const z = i => R.zone[R.starts[i]], ovet = i => R.bars.filter(b => { const s = G.sides[b.s]; return R.zone[s.a] === z(i); }), av = i => R.icons.filter(k => R.zone[k.cell] === z(i));
    h['eniten ovia'] = suurin(i => ovet(i).length); h['vähiten ovia'] = pienin(i => ovet(i).length); h['eniten avaimia'] = suurin(i => av(i).length); h['vähiten avaimia'] = pienin(i => av(i).length);
    h['suurin alue'] = suurin(i => R.zone.filter(x => x === z(i)).length);
  }
  return h;
}
let huono = 0;
for (const kind of kinds) for (let tier = 0; tier < 3; tier++) {
  const sum = {}; let n = 0, tyhja = 0, ms = 0, pisin = 0;
  for (const geo of ['square', 'hex', 'circle']) { const osa = {}; let m = 0;
    for (let i = 0; i < N; i++) {
      const t = performance.now(), R = L.make(kind, { tier, geo }), d = performance.now() - t; ms += d; pisin = Math.max(pisin, d);
      if (!R) { tyhja++; continue; } n++; m++;
      for (const [k, v] of Object.entries(vihjeet(R))) { const o = v.includes(R.correct) ? 1 / v.length : 0; sum[k] = (sum[k] || 0) + o; osa[k] = (osa[k] || 0) + o; }
    }
    if (kind === 'race') console.log(`  ${geo}: ` + [0, 1, 2, 3].map(k => Math.round(osa['nopeus ' + L.SPEEDS[k]] / m * 100) + ' %').join(' / ') + '  (etana / kävelijä / juoksija / auto voittaa)');
  }
  const r = Object.entries(sum).map(([k, v]) => [k, v / n * 100]).sort((a, b) => b[1] - a[1]);
  console.log(`${kind} t${tier}: ${n} karttaa, tyhjiä ${tyhja}, ${(ms / n).toFixed(1)} ms/kpl, pisin ${Math.round(pisin)} ms | ` + r.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(' · '));
  for (const [k, v] of r) if (v > (RAJA[kind] || 100) && k !== 'linnuntie/nopeus lyhin') { huono++; console.log(`  LIIAN HELPPO: ${k} ${v.toFixed(1)} %`); }
}
console.log(huono ? 'VIRHE' : 'OK'); process.exitCode = huono ? 1 : 0;
