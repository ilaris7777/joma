// Esittäjämoodin testi kaikille biiseille: node tyokalut/esittajat/testi.cjs [kierroksia=10]
// Tarkistaa, ettei sama artisti ole kahdesti kysymyksessä eikä pelissä, ja tulostaa esimerkkejä (node ... 10 näytä Pop).
const fs = require('fs'), path = require('path'), vm = require('vm'), L = require('../lataa.cjs');
L.sivu('biisivisa.html', /^data\/(biisit|esittajat|artistialiakset)/);
globalThis.SONGS = globalThis.BIISIT; globalThis.S = { queue: [], total: 1, qi: 0 };
globalThis.shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const v = fs.readFileSync(path.join(L.ROOT, 'js/biisivisa/4-tilastot-ja-visut.js'), 'utf8').split('\n');
const a0 = v.findIndex(l => l.startsWith('const artSplit =')), a1 = v.findIndex(l => l.startsWith('const onSong ='));
vm.runInThisContext([...['const mainA =', 'const nz =', 'function wpick('].map(n => v.find(l => l.startsWith(n))), ...v.slice(a0, a1 + 1)].join('\n'));
L.tiedosto('js/biisivisa/6-esittaja.js');
const { sama, uusiPeli } = JomaEsittaja, artistDecoys = L.arvo('artistDecoys'), artistQueue = L.arvo('artistQueue'), mainA = L.arvo('mainA');
const songs = SONGS.filter(s => !s.n), N = +process.argv[2] || 10, nayta = process.argv[4];
let virheet = 0, n = 0; const ei = m => { if (virheet++ < 15) console.log('VIRHE', m); };
for (let k = 0; k < Math.max(1, N / 10); k++) for (const s of songs) { // jokainen biisi
  uusiPeli(); const o = [mainA(s.a), ...artistDecoys(s)]; n++;
  if (o.length !== 4) ei('vaihtoehtoja ' + o.length + ': ' + s.a);
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) if (o[b] && sama(o[a], o[b])) ei('sama kahdesti: ' + o.join(' | '));
}
console.log('kysymyksiä', n);
const genret = [...new Set(songs.map(s => s.g))], til = {};
for (const g of [...genret, 'Suomi (kaikki)']) for (const koko of [10, 20]) { // kokonaiset pelit
  const l = songs.filter(s => g === 'Suomi (kaikki)' ? s.fi : s.g === g); let oikea = 0, vaihto = 0;
  for (let k = 0; k < N; k++) { uusiPeli(); S.total = koko; S.queue = artistQueue(shuffle(l), koko); const nahty = [];
    for (S.qi = 0; S.qi < koko; S.qi++) { const s = S.queue.shift(), d = artistDecoys(s), a = mainA(s.a);
      if (nahty.some(x => x.o && sama(x.a, a))) oikea++;
      vaihto += [a, ...d].filter(x => nahty.some(y => sama(y.a, x))).length; nahty.push({ a, o: 1 }, ...d.map(a => ({ a })));
      if (nayta && k === 0 && koko === 20 && g.startsWith(nayta)) console.log(`${a} (${s.y}) | ${d.join(' | ')}`); } }
  (til[g] ||= []).push(`${koko} kysymystä: oikea artisti toistuu ${(oikea / N).toFixed(1)}, vaihtoehto toistuu ${(vaihto / N).toFixed(1)} / ${koko * 4}`);
}
if (!nayta) for (const g in til) console.log(g.padEnd(24), til[g].join('  ·  '));
console.log(virheet ? 'VIRHEITÄ ' + virheet : 'OK'); process.exitCode = virheet ? 1 : 0;
