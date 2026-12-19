# template5 -> template6: harhautusmoottori (~30 tapaa, kaksi eri tapaa per kysymys, ei paljastavia kuvioita)
import re
src='/tmp/bv/template5.html'; dst='/tmp/bv/template6.html'
t=open(src,encoding='utf-8').read()
a=t.index('// väärät vaihtoehdot:'); b=t.index('  return out;\n}\n',a)+len('  return out;\n}\n')
ENGINE=r"""// väärät vaihtoehdot: noin 30 eri harhautustapaa. Biisikohtaiset (x: [tapa, artisti, nimi]) + tietokannasta lasketut.
// Kysymyksen kaksi harhautusta ovat aina eri tapaa, ja kuviot, jotka paljastaisivat oikean vastauksen, hylätään.
const mainA = a => a.split(' ft. ')[0];
const nz = x => String(x).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const DW = { an: .25, pl: .6, ri: .9, tr: .9, ly: 1, sa: .75, yr: .85, ra: .85, mx: .8, ty: .85, gd: .7, bp: .6, wd: .7, xg: .35 }; // muut 1.25 (ovelat)
const VAR = new Set(['an', 'pl', 'ri', 'tr']); // oikean nimen muunnelmat: vain yksi per kysymys
const GFAM = g => ({ 'EDM': 1, 'Hardstyle': 1, 'Hardcore': 1, 'Dubstep': 1, "90's dance": 1 | 8, "80's disco": 8, 'Synthwave': 8, 'Pop': 4 | 8, '2000-luvun hitit': 4, 'Hip hop': 4, 'R&B': 4, 'Rock': 2, 'Metal': 2, 'Heavy': 2, 'Suomirock 80–90': 2 | 16, 'Suomalainen iskelmä': 16 })[g] || 0;
function dbDecoys(s) {
  const A = nz(mainA(s.a)), out = [], other = SONGS.filter(o => o.id !== s.id && nz(mainA(o.a)) !== A && !!o.fi === !!s.fi);
  const take = (arr, code, f) => { if (arr.length) { const o = rnd(arr); out.push(f ? f(o) : [code, mainA(o.a), o.t]); } };
  take(other.filter(o => o.g === s.g && (!s.y || !o.y || Math.abs(o.y - s.y) <= 8)), 'gd');
  take(other.filter(o => o.g === s.g && o.bpm && s.bpm && Math.abs(o.bpm - s.bpm) <= 3), 'bp');
  const words = s.t.toLowerCase().split(/[^a-zåäö0-9]+/).filter(w => w.length >= 4);
  take(other.filter(o => o.g === s.g && words.some(w => o.t.toLowerCase().includes(w))), 'wd');
  take(other.filter(o => o.g !== s.g && GFAM(o.g) & GFAM(s.g) && o.y && s.y && Math.abs(o.y - s.y) <= 1), 'xg');
  take(other.filter(o => o.g === s.g), 'mx', o => ['mx', mainA(s.a), o.t]);
  return out;
}
function wpick(arr, w) { let sum = 0; const ws = arr.map(x => (sum += Math.max(0, w(x)))); if (!sum) return null; const r = Math.random() * sum; return arr[ws.findIndex(v => v >= r)]; }
function pickDecoys(s) {
  const A = nz(mainA(s.a)), T = nz(s.t), seen = new Set();
  const own = (s.x || []).map(d => [...d]);
  if (!own.length && s.d) s.d.forEach(x => { const [a, t] = x.split(' – '); own.push([nz(a) === A ? 'sa' : nz(t) === T ? 'sw' : 'ra', a, t]); });
  const pool = [...own, ...dbDecoys(s)].filter(([c, a, t]) => {
    if (!a || !t) return false; const k = nz(a) + '|' + nz(t);
    if (seen.has(k) || (nz(a) === A && nz(t) === T) || (nz(t) === T && !['sw', 'ft', 'hm'].includes(c))) return false;
    seen.add(k); return true; });
  S.cuse ??= {};
  const w = ([c]) => (DW[c] ?? 1.25) / (1 + (S.cuse[c] || 0) * .5) * (S.lastCodes?.includes(c) ? .25 : 1);
  const ok = (d1, d2) => {
    if (d1[0] === d2[0] || (VAR.has(d1[0]) && VAR.has(d2[0]))) return false;      // kaksi eri tapaa, max yksi nimimuunnelma
    const a1 = nz(d1[1]), a2 = nz(d2[1]), t1 = nz(d1[2]), t2 = nz(d2[2]);
    if (t1 === t2) return false;
    if (a1 !== A && a1 === a2) return false;                                        // kaksi samalta vieraalta artistilta: oikea erottuisi
    if ((a1 === A && t2 === T) || (a2 === A && t1 === T)) return false;             // oikea jakaisi artistin toisen ja nimen toisen kanssa
    const vt = d => VAR.has(d[0]) && nz(d[1]) === A;                                // nimimuunnelma + saman nimen toinen artisti = mediaani
    if ((vt(d1) && t2 === T) || (vt(d2) && t1 === T)) return false;
    return true;
  };
  let best = null;
  for (let i = 0; i < 300 && !best; i++) { const d1 = wpick(pool, w), d2 = d1 && wpick(pool.filter(x => x !== d1), w); if (d1 && d2 && ok(d1, d2)) best = [d1, d2]; }
  if (!best) { // varalla: kaksi eri biisiä samasta genrestä
    best = shuffle(SONGS.filter(o => o.id !== s.id && o.g === s.g && nz(mainA(o.a)) !== A)).slice(0, 2).map(o => ['gd', mainA(o.a), o.t]);
  }
  best.forEach(([c]) => { S.cuse[c] = (S.cuse[c] || 0) + 1; }); S.lastCodes = best.map(d => d[0]);
  S.dcodes = S.lastCodes; // testeille
  return best.map(([, a, t]) => a + ' – ' + t);
}
"""
t=t[:a]+ENGINE+t[b:]
t=t.replace("S.said = new Set(); S.qUsed = new Set(); S.lastAsk = -9;","S.said = new Set(); S.qUsed = new Set(); S.cuse = {}; S.lastCodes = null; S.lastAsk = -9;",1)
assert 'S.cuse = {}; S.lastCodes' in t
open(dst,'w',encoding='utf-8').write(t); print('ok',len(t))
