// Esittäjämoodin harhautustaulukko: node tyokalut/esittajat/rakenna.cjs  -> data/esittajat.js ja data/esittajat-2.js
// Lähteet: all.txt (käsin valitut; "~"-alkuiset keksityt nimet jätetään pois), deezer.json (samankaltaiset artistit ja kuuntelijamäärät,
// haettu hae_deezer.py:llä), jasenet.txt (sama artisti eri nimellä / yhtye ja jäsen), naisaani.txt (laulajan ääni) ja biisien genret ja vuodet.
// Vaikeus = sama skene + sama aikakausi + sama äänityyppi + yhtä tunnettu. Jokaiselle artistille enintään 14 parasta, vaikein ensin.
const fs = require('fs'), path = require('path'), L = require('../lataa.cjs');
const T = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
L.sivu('biisivisa.html', /^data\/biisit\//); L.tiedosto('js/biisivisa/6-esittaja.js');
const { sama, avain } = globalThis.JomaEsittaja, raaka = x => String(x).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, ''), main = a => a.split(' ft. ')[0];
const songs = globalThis.BIISIT.filter(s => !s.n), DZ = JSON.parse(T('deezer.json'));
const ryhmat = T('jasenet.txt').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|'));
const naiset = new Set(T('naisaani.txt').split('\n').filter(l => l[0] !== '#').join('|').split('|').map(avain));
const parit = new Set(ryhmat.flatMap(([a, ...r]) => r.flatMap(b => [avain(a) + '|' + avain(b), avain(b) + '|' + avain(a)])));
const estetty = (a, b) => sama(a, b) || a.split(/ & | and | vs\.? /i).some(x => b.split(/ & | and | vs\.? /i).some(y => parit.has(avain(x) + '|' + avain(y)))) || parit.has(avain(a) + '|' + avain(b));
// artistin tiedot omista biiseistä
const A = new Map(), nimi = new Map();
for (const s of songs) { const a = main(s.a), i = A.get(a) || { g: new Map(), y: [], fi: 0, n: 0 }; i.g.set(s.g, (i.g.get(s.g) || 0) + 1); if (s.y) i.y.push(s.y); i.n++; if (s.fi) i.fi = 1; A.set(a, i); }
for (const a of A.keys()) { const k = raaka(a), v = nimi.get(k); if (!v || A.get(a).n > A.get(v).n) nimi.set(k, a); }
const vuosi = a => { const y = [...A.get(a).y].sort((x, z) => x - z); return y.length ? y[y.length >> 1] : 0; };
const arpa = x => { let h = 2166136261; for (const c of x) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 2 ** 32; };
const fanit = a => DZ.fanit[a] ?? null;
const hand = new Map(T('all.txt').split('\n').filter(Boolean).map(l => { const [a, ...d] = l.split('|'); return [a, d.filter(x => x[0] !== '~')]; }));
const handK = new Map([...hand].map(([a, d]) => [raaka(a), new Set(d.map(raaka))]));
const KONE = new Set(['Trance', 'Hardstyle', 'Hardcore', '303', 'Dubstep', 'Synthwave']); // laulaja ei ratkaise
const konekas = a => { let k = 0; for (const [g, n] of A.get(a).g) k += KONE.has(g) || g.includes('303') ? n : -n; return k > 0; };
const SEKA = new Set(['Pop', '2000-luvun hitit', 'Suomi', 'Rock']); // monen tyylin genret: pelkkä sama genre ei vielä tee artisteista samankaltaisia
const yhteis = a => / & | and | ft\. | vs\.? /i.test(a) && a.split(/ & | and | ft\. | vs\.? /i).every(x => x.length > 2) && a.split(/ & | and | ft\. | vs\.? /i).filter(x => nimi.has(raaka(x))).length > 0;
const byG = new Map(); for (const [a, i] of A) for (const g of i.g.keys()) (byG.get(g) || byG.set(g, []).get(g)).push(a);
const POIS = new Set(T('pois.txt').split('\n').filter(l => l && l[0] !== '#').map(avain)); // keksityt ja tuntemattomat nimet
const out = {}, stat = { alle5: [] };
for (const [a, i] of A) {
  const ehd = new Map(), y0 = vuosi(a), f0 = fanit(a), nais = naiset.has(avain(a)), kone = konekas(a);
  const lisaa = (d, p, kasin) => { if (d === 'KoЯn') d = 'Korn'; const o = nimi.get(raaka(d)) || d; if (POIS.has(avain(o))) return; if (!kasin && !A.has(o) && fanit(o) == null) return; ehd.set(o, (ehd.get(o) || 0) + p); };
  const h = hand.get(a) || [...hand].find(([b]) => raaka(b) === raaka(a))?.[1] || [];
  const hk = new Set(h.map(raaka));
  h.forEach((d, n) => lisaa(d, 1.1 - n * .05, true));
  for (const [b, set] of handK) if (set.has(raaka(a)) && nimi.has(b)) lisaa(nimi.get(b), .35);
  const rel = DZ.samat[a] || [], tuttu = rel.filter(d => { const o = nimi.get(raaka(d)); return o && [...A.get(o).g.keys()].some(g => i.g.has(g)); }).length;
  if (tuttu >= 2 || f0 > 20000 || (rel.length && tuttu / rel.length >= .3)) rel.forEach((d, n) => { const oma = nimi.has(raaka(d)); if (oma || (fanit(d) || 0) > 300) lisaa(d, (oma ? .75 : .45) - n * .015); }); // muuten Deezerin samanniminen väärä artisti
  for (const [g] of i.g) for (const b of byG.get(g)) if (!!A.get(b).fi === !!i.fi) { const v = Math.abs((vuosi(b) || y0) - y0); if (v <= 6) lisaa(b, (SEKA.has(g) ? .13 : .28) - v * .01); }
  const pist = [...ehd].filter(([d]) => !estetty(a, d)).map(([d, p]) => {
    if (!kone && naiset.has(avain(d)) !== nais) p *= i.g.has("90's dance") ? .5 : .2;
    if (yhteis(a) && yhteis(d)) p *= 1.5; // yhteiskappaleen seassa muitakin yhteiskappaleita
    if (f0 != null && fanit(d) != null) p *= Math.max(.35, 1 - .22 * Math.abs(Math.log10(f0 + 50) - Math.log10(fanit(d) + 50)));
    else if (!hk.has(raaka(d))) p *= .6;
    p *= .88 + .24 * arpa(a + '|' + d); // tasapelit hajalleen, ettei koko genre saa samoja harhautuksia
    const o = A.get(d);
    if (o) { const v = Math.abs((vuosi(d) || y0) - y0); p *= Math.exp(-v / 14); if (!!o.fi !== !!i.fi) p *= .25; p *= [...o.g.keys()].some(g => i.g.has(g)) ? 1.25 : .6; }
    return [d, p]; }).sort((x, z) => z[1] - x[1]);
  const l = []; for (const [d] of pist) { if (l.length >= 14) break; if (!l.some(x => sama(x, d))) l.push(d); }
  if (l.length < 6) stat.alle5.push(a + ' ' + l.length);
  out[a] = l;
}
// Biisillä laulaa/soittaa joku, jota esittäjän nimi ei kerro: ei harhautukseksi
const ei = {}; for (const s of songs) { const e = (DZ.mukana[s.id] || []).filter(c => !sama(c, main(s.a))); if (e.length) ei[s.id] = e; }
const nimet = [...new Set(Object.values(out).flat())], nro = new Map(nimet.map((n, k) => [n, k]));
const data = Object.entries(out).map(([a, l]) => JSON.stringify(a) + ':' + JSON.stringify(l.map(d => nro.get(d)))).join(',\n');
// Yhtye ja jäsen myös harhautusten kesken: vain taulukon nimet
const mukana = new Set([...nimet, ...A.keys()].map(avain)), pp = [...parit].filter(p => { const [x, z] = p.split('|'); return x < z && mukana.has(x) && mukana.has(z); });
const ohje = 'Koottu: node tyokalut/esittajat/rakenna.cjs (älä muokkaa käsin).', kirj = (f, t) => fs.writeFileSync(path.join(L.ROOT, 'data', f), t);
kirj('esittajat.js', `/* Esittäjämoodin harhautusten nimet ja säännöt. ${ohje} */
globalThis.ESITTAJA_NIMET = ${JSON.stringify(nimet)};
globalThis.ESITTAJA_NAISET = ${JSON.stringify([...A.keys()].filter(a => naiset.has(avain(a))))};
globalThis.ESITTAJA_PARIT = ${JSON.stringify(pp)};
globalThis.ESITTAJA_MUKANA = ${JSON.stringify(ei)};
`);
kirj('esittajat-2.js', `/* Esittäjämoodin harhautukset kaikille ${A.size} esittäjälle, vaikein ensin (numerot = ESITTAJA_NIMET). ${ohje} */
globalThis.ESITTAJAT = {${data}};
`);
console.log('esittäjiä', A.size, 'nimiä', nimet.length, 'alle 6 harhautusta:', stat.alle5.length, stat.alle5.join('; '));
