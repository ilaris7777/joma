// Hinta oikein: paljastavatko hintavaihtoehdot oikean vastauksen rakenteellaan? node tyokalut/hinta/vaihtoehdot_testi.cjs [kysymyksiä/kategoria]
// Ajaa pelin oman makeOptionsin koko datalla ja pelaa yksinkertaisilla säännöillä. Arvaus = 25 %; yli 29 % on vika.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..'), N = +process.argv[2] || 30000, RAJA = 29;
const C = vm.createContext({ console }); C.globalThis = C;
for (const f of fs.readdirSync(path.join(R, 'data/hinta'))) vm.runInContext(fs.readFileSync(path.join(R, 'data/hinta', f), 'utf8'), C);
vm.runInContext('const DATA = globalThis.HINTA, rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));', C);
const src = fs.readFileSync(path.join(R, 'js/hinta/2-kierros.js'), 'utf8');
vm.runInContext(src.slice(src.indexOf('const fmtP'), src.indexOf('/* ---------- tuotteen valinta')) + ';globalThis.mk = makeOptions;', C);
const D = C.HINTA, sentit = v => Math.round(v * 100) % 100, log = Math.log;
const tyyli = v => sentit(v) ? 'c' + sentit(v) : v % 100 === 0 ? 'i100' : v % 10 === 0 ? 'i10' : v % 5 === 0 ? 'i5' : v % 10 === 9 ? 'i9' : 'i'; // loppuosa
const maks = (o, f) => { const w = o.map(f), m = Math.max(...w); return o.map((_, i) => i).filter(i => w[i] > m - 1e-9); }; // parhaat, tasan jakavat osuman
let huono = 0;
for (const cat of Object.keys(D)) {
  const P = D[cat].map(x => x[1]), n = {}, ty = {}; for (const p of P) { n[p] = (n[p] || 0) + 1; const t = tyyli(p); ty[t] = (ty[t] || 0) + 1; }
  const med = [...P].sort((a, b) => a - b)[P.length >> 1];
  const S = {
    'halvin': o => [0], '2. halvin': o => [1], '3. halvin': o => [2], 'kallein': o => [3],
    ',99': o => o.map((_, i) => i).filter(i => sentit(o[i]) === 99),
    'yleisin loppuosa': o => maks(o, v => ty[tyyli(v)] || 0), 'harvinaisin loppuosa': o => maks(o, v => -(ty[tyyli(v)] || 0)),
    'yleisin hinta': o => maks(o, v => n[v] || 0), 'harvinaisin hinta': o => maks(o, v => -(n[v] || 0)),
    'pyörein': o => maks(o, v => sentit(v) ? sentit(v) % 10 ? 0 : 1 : v % 100 === 0 ? 5 : v % 10 === 0 ? 4 : v % 5 === 0 ? 3 : 2),
    'epäpyörein': o => maks(o, v => sentit(v) ? sentit(v) % 10 ? 5 : 4 : v % 10 ? 3 : 1),
    'ainoa erilainen loppu': o => { const t = o.map(tyyli), k = t.map((x, i) => i).filter(i => t.filter(y => y === t[i]).length === 1); return k.length === 1 && new Set(t).size === 2 ? k : []; },
    'ainoa ,99': o => { const k = o.map((_, i) => i).filter(i => sentit(o[i]) === 99); return k.length === 1 ? k : []; },
    'ainoa kokonaisluku': o => { const k = o.map((_, i) => i).filter(i => !sentit(o[i])); return k.length === 1 ? k : []; },
    'lähin naapuri': o => maks(o, (v, i) => -Math.min(...o.filter(w => w !== v).map(w => Math.abs(log(w / v))))),
    'yksinäisin': o => maks(o, v => Math.min(...o.filter(w => w !== v).map(w => Math.abs(log(w / v))))),
    'lähin keskiarvoa': o => maks(o, v => -Math.abs(v - o.reduce((a, b) => a + b) / 4)), 'lähin geom. keskikohtaa': o => maks(o, v => -Math.abs(log(v) - o.reduce((a, b) => a + log(b), 0) / 4)),
    'lähin kategorian mediaania': o => maks(o, v => -Math.abs(log(v / med))), 'kauimpana mediaanista': o => maks(o, v => Math.abs(log(v / med)))
  };
  const hit = {}, k = {}, sija = [0, 0, 0, 0]; let vara = 0, virhe = 0; for (const s in S) hit[s] = k[s] = 0;
  const olemassa = new Set(P);
  const a0 = Date.now(); C.mk(P[0], cat); const ms = Date.now() - a0, vv = []; // painojen laskenta kerran
  for (let q = 0; q < N; q++) {
    const p = P[Math.floor(Math.random() * P.length)], { opts: o, correct: c } = C.mk(p, cat); sija[c]++; vv.push(Math.pow(o[3] / o[0], 1 / 3));
    if (o[c] !== p || o.some((v, i) => !(v > 0) || i && v <= o[i - 1])) virhe++; if (o.some(v => !olemassa.has(v))) vara++;
    for (const s in S) { const g = S[s](o); if (g.length) { k[s]++; if (g.includes(c)) hit[s] += 1 / g.length; } }
  }
  const T = Object.keys(S).map(s => ({ s, pr: 100 * hit[s] / (k[s] || 1), n: k[s] })).sort((a, b) => b.pr - a.pr), yli = T.filter(x => x.pr > RAJA && x.n > 400);
  huono += yli.length + virhe;
  console.log(`${yli.length || virhe ? '✗' : '✓'} ${cat} sijat ${sija.map(x => Math.round(100 * x / N)).join('/')} %, virheitä ${virhe}, keksittyjä hintoja ${(100 * vara / N).toFixed(1)} %, väli keskimäärin ×${(vv.reduce((a, b) => a + b) / N).toFixed(2)}, enintään ×${Math.max(...vv).toFixed(1)}, laskenta ${ms} ms | ` + T.slice(0, 5).map(x => `${x.s} ${x.pr.toFixed(1)} % (${Math.round(100 * x.n / N)} %)`).join(', '));
}
process.exit(huono ? 1 : 0);
