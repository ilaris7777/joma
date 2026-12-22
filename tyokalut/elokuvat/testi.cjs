// Elokuvat ja Sarjat: harhautusten ja pelijonon tarkistus. Aja repojuuresta: node tyokalut/elokuvat/testi.cjs
const fs = require('fs'), vm = require('vm');
globalThis.shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
globalThis.nz = x => String(x).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
globalThis.wpick = (arr, w) => { let sum = 0; const ws = arr.map(x => (sum += Math.max(0, w(x)))); if (!sum) return null; const r = Math.random() * sum; return arr[ws.findIndex(v => v >= r)]; };
globalThis.BAD = new Set(); globalThis.S = {}; globalThis.$ = () => ({ classList: { toggle() {} } }); globalThis.window = globalThis;
const run = f => vm.runInThisContext(fs.readFileSync(f, 'utf8'));
run('data/biisit/elokuvat.js'); globalThis.SONGS = BIISIT; run('js/biisivisa/8-elokuvat.js');
let virhe = 0; const bad = (...a) => { virhe++; console.log('✗', ...a); };
const by = new Map(BIISIT.map(s => [s.k + s.n, s]));
for (const s of BIISIT) {
  if (!s.n || !s.t || !s.id || !s.c || !(s.y >= 1969 && s.y <= 2026)) bad('puute', s);
  for (let i = 0; i < 12; i++) { const d = filmDecoys(s), k = d.map(nz);
    if (d.length !== 3 || new Set([...k, nz(s.n)]).size !== 4) bad('vaihtoehdot', s.n, d);
    for (const n of d) { const o = by.get(s.k + n); if (!o) { if (!s.kot) bad('väärä laji', s.n, n); continue; } if (filmSame(o, s)) bad('sama musiikki', s.n, n); if (s.fr && s.fr !== 'ff' && o.fr === s.fr) bad('sama sarja', s.n, n); } }
}
let e2 = 0, e = 0, sa = 0; for (let i = 0; i < 300; i++) { const q = filmQueue(BIISIT, new Set(), 10).slice(0, 10); if (q.filter(s => s.h).length > 1) bad('liian monta helppoa'); q.forEach(s => s.k === 's' ? sa++ : s.p === 2 ? e2++ : e++); }
console.log('jono: tutut elokuvat', e, 'harvinaisemmat', e2, 'sarjat', sa);
if (process.argv[2]) for (const s of shuffle(BIISIT).slice(0, +process.argv[2])) console.log(s.n, s.y, '|', filmDecoys(s).join(' · '));
console.log(virhe ? virhe + ' virhettä' : '✓ kaikki kunnossa: ' + BIISIT.length + ' teosta'); process.exit(virhe ? 1 : 0);
