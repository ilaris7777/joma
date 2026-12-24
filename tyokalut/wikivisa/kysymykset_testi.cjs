// Wiki-visan kysymyssisällön testi: node tyokalut/wikivisa/kysymykset_testi.cjs [kysymyksiä, oletus 26000]
// Tekee kysymyksiä kaikista aiheista kaikilla vaikeuksilla ja tarkistaa: neljä eri vaihtoehtoa, tyhjät, oikean paikan jakauma,
// järjettömät arvot, toistot pelin sisällä ja pelien välillä, erikoiskierrosten aiheen, helpon tason suosiorajan sekä uusien pankkien muodon.
const lataa = require('../lataa.cjs');
const varasto = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: k => varasto[k] ?? null, setItem: (k, v) => { varasto[k] = String(v); } } });
lataa.sivu('wikivisa.html', /data\/wiki\/|wikivisa\/kysymykset/);
const WQ = lataa.arvo('WQ'), W = globalThis.WIKI, vieras = lataa.arvo('vierasLista')(), KEHO = lataa.arvo('KEHO'), nz = WQ.nz;
const N = +process.argv[2] || 26000, alku = Date.now();
const viat = {}, esim = {}; const vika = (k, q) => { viat[k] = (viat[k] || 0) + 1; (esim[k] ??= []).length < 3 && esim[k].push(typeof q === 'string' ? q : `[${q.type}] ${q.text} | ${(q.opts || []).join(' / ')} | ${q.ans}`); };
const ERI = ['suosio', 'kuka olen', 'vuosiluku', 'lause', 'järjestä', 'valhe', 'kartta', 'zoom', 'lahimmas', 'nimittaja', 'arvaa', 'kilpa'];
const OUTO = /\b(undefined|null|NaN|Infinity)\b(?! Ward)|\[object|\$\{|Q\d{3,}|https?:/;
const paikat = {}, tyypit = {}; let tehty = 0;
function tarkista(q) {
  tehty++; tyypit[q.type] = (tyypit[q.type] || 0) + 1;
  const kaikki = [q.text, q.sub, q.ans, q.fact, ...(q.opts || []), ...(q.clues || []), ...(q.facts || []).flat()].filter(x => x !== undefined);
  if (!q.text || q.ans === undefined || q.ans === '' || String(q.ans).trim() === '') vika('tyhjä kysymys tai vastaus', q);
  if (kaikki.some(x => OUTO.test(String(x)))) vika('järjetön arvo', `[${q.type}] ${kaikki.find(x => OUTO.test(String(x)))}`);
  if (['abc'].includes(q.kind)) {
    if (q.opts.length !== 4) vika('ei neljää vaihtoehtoa', q);
    if (q.opts.some(o => !String(o ?? '').trim())) vika('tyhjä vaihtoehto', q);
    if (new Set(q.opts.map(o => String(o).toLowerCase().trim())).size !== 4) vika('sama vaihtoehto kahdesti', q);
    if (String(q.opts[q.correct]) !== String(q.ans)) vika('vastaus ei ole vaihtoehdoissa', q);
    (paikat[q.type] ??= [0, 0, 0, 0])[q.correct]++;
  }
  if (q.kind === 'year' && !Number.isFinite(q.y)) vika('luku puuttuu', q);
  if (q.special === 'vuosi' && (q.y > (/olympialaisia/.test(q.text) ? 2034 : 2026) || q.y < 1000)) vika('mahdoton vuosi', q); // tulevat olympiakaupungit (Brisbane 2032) on jo valittu
  if (q.kind === 'order' && (new Set(q.items).size !== 4 || !/^[a-d]{4}$/.test(q.order))) vika('järjestys rikki', q);
}
// 1) pelejä: 40 kysymystä, joka neljäs peli arpoo aiheet
const pelejaN = Math.ceil(N / 40), muistista = {}; let tyhjia = 0;
for (let p = 0; p < pelejaN; p++) {
  WQ.reset(); const d = 1 + p % 3, aihe = WQ.TOPICS[p % WQ.TOPICS.length]; WQ.setDiff(d); const avaimet = new Set();
  for (let i = 0; i < 40; i++) {
    const q = WQ.make(aihe); if (!q) { tyhjia++; vika('kysymys jäi tekemättä: ' + aihe, aihe); continue; }
    tarkista(q); const k = q.text + '|' + q.ans; if (avaimet.has(k)) vika('toisto pelin sisällä', q); avaimet.add(k);
    if (d === 1 && q.q && vieras.has(q.q)) muistista[aihe] = (muistista[aihe] || 0) + 1;
  }
}
// 2) erikoiskierrokset joka aiheessa
for (let k = 0; k < 6; k++) for (const s of ERI) for (const t of WQ.TOPICS) { WQ.reset(); WQ.setDiff(1 + k % 3); const q = WQ.make(t, s); if (!q) vika('erikoiskierros jäi tekemättä: ' + s, t); else { tarkista(q); if (q.special === undefined) vika('erikoismerkintä puuttuu', q); } }
// 3) muisti: kolme peräkkäistä peliä samasta aiheesta eivät toista toisiaan, kun aiheessa on riittävästi sisältöä
const muistitulos = {};
for (const t of WQ.TOPICS) { const n = new Set(); let toisto = 0; WQ.setDiff(2); for (let p = 0; p < 3; p++) { WQ.reset(); for (let i = 0; i < 30; i++) { const q = WQ.make(t); if (!q) continue; const k = q.text + '|' + q.ans; if (n.has(k)) toisto++; n.add(k); } } if (toisto) muistitulos[t] = toisto; if (toisto > 9) vika('pelit toistavat toisiaan: ' + t, String(toisto)); }
if (JSON.parse(varasto.wikivisa_muisti).length !== 300) vika('muistin pituus väärä', varasto.wikivisa_muisti.slice(0, 80));
// 4) erikoiskierros seuraa aihetta: vastaus löytyy aiheen omasta pankista
const nimet = (...b) => new Set(b.flatMap(([k, i]) => W[k].map(r => nz(r[i]))));
const SEURAA = [['Autot', 'nimittaja', q => /Valmistaja/.test(q.ans)], ['Eläimet', 'nimittaja', q => /ryhmään/.test(q.ans)], ['Elokuvat', 'valhe', q => q.opts.every(o => /Elokuvan/.test(o))], ['Ihmiskeho', 'lahimmas', q => W.kehonumerot.some(k => k[0] === q.text)], ['Autot', 'lahimmas', q => /huippunopeus/.test(q.text)], ['Avaruus', 'lahimmas', q => /taivaankappaleen/.test(q.text)],
  ['Suomalainen arki', 'valhe', q => q.opts.every(o => /^(Sanonta|Yrityksen)|kanavalla/.test(o))], ['Pelit ja striimit', 'nimittaja', q => /Kehittäjä|pelisarjasta/.test(q.ans)], ['Uudet Euroviisut', 'järjestä', q => q.items.every(i => W.esc2000.some(e => `${e[4]} (${e[3]})` === i))], ['Suomen historia', 'vuosiluku', q => W.histvuodet.some(h => h[1] === q.y)], ['Eläimet', 'kilpa', (q, s = nimet(['elaimet', 0])) => s.has(nz(q.start))]];
for (const [t, s, ok] of SEURAA) for (let i = 0; i < 25; i++) { WQ.reset(); WQ.setDiff(1 + i % 3); const q = WQ.make(t, s); if (!q || !ok(q)) vika(`${s} ei seuraa aihetta ${t}`, q || 'ei kysymystä'); }
// 5) käsin kootut pankit: harhautuksia kolme, ei samoja kuin vastaus, ei kahta samaa kysymystä
for (const [n, b] of Object.entries({ tietoArki: W.tietoArki, tietoPelit: W.tietoPelit, tietoHist: W.tietoHist, KEHO, sanonnat: W.sanonnat })) {
  const s = new Set(); for (const r of b) { if (r[2].length !== 3 || new Set([r[1], ...r[2]].map(nz)).size !== 4) vika('pankin rivi rikki: ' + n, r[0]); if (s.has(r[0])) vika('sama rivi kahdesti: ' + n, r[0]); s.add(r[0]); if ([r[0], r[1], ...r[2]].some(x => / [–—] /.test(x))) vika('ajatusviiva: ' + n, r[0]); }
}
if (KEHO.length < 120) vika('ihmiskehossa alle 120 kysymystä', String(KEHO.length));
// 6) oikean vastauksen paikka: kaikki tyypit yhdessä 23–27 %, yksittäinen tyyppi ilman selvää vinoumaa
const yht = [0, 1, 2, 3].map(i => Object.values(paikat).reduce((a, p) => a + p[i], 0)), summa = yht.reduce((a, b) => a + b, 0);
if (yht.some(v => v / summa < .23 || v / summa > .27)) vika('oikean paikan jakauma vino', yht.join('/'));
for (const [t, p] of Object.entries(paikat)) { const n = p.reduce((a, b) => a + b, 0); if (n >= 60) { const chi = p.reduce((a, v) => a + (v - n / 4) ** 2 / (n / 4), 0); if (chi > 30) vika('tyypin paikkajakauma vino: ' + t, p.join('/')); } }
const vieraita = Object.values(muistista).reduce((a, b) => a + b, 0), helppoja = tehty / 3;
if (vieraita / helppoja > .02) vika('helpolla liikaa tuntemattomia', JSON.stringify(muistista));
if (tehty < 20000 && N >= 20000) vika('liian vähän kysymyksiä', String(tehty));
console.log(`kysymyksiä ${tehty}, tyyppejä ${Object.keys(tyypit).length}, aiheita ${WQ.TOPICS.length}, oikean paikka ${yht.map(v => (v / summa * 100).toFixed(1) + ' %').join(' / ')}`);
console.log(`helpolla tuntemattomia ${vieraita}/${Math.round(helppoja)}, ihmiskeho ${KEHO.length}, toistoja 3 x 30 kysymyksen peleissä: ${JSON.stringify(muistitulos)}`);
for (const k of Object.keys(viat)) console.log('VIKA', k, viat[k], '\n    ' + esim[k].join('\n    '));
console.log(Object.keys(viat).length ? 'EI KUNNOSSA' : 'KAIKKI KUNNOSSA', ((Date.now() - alku) / 1000).toFixed(1) + ' s'); process.exit(Object.keys(viat).length ? 1 : 0);
