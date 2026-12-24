// Nimet hae_deezer.py:lle: node tyokalut/esittajat/nimet.cjs nimet.json
const fs = require('fs'), path = require('path'), L = require('../lataa.cjs');
L.sivu('biisivisa.html', /^data\/biisit\//); const b = globalThis.BIISIT.filter(s => !s.n), main = a => a.split(' ft. ')[0];
const muut = fs.readFileSync(path.join(__dirname, 'all.txt'), 'utf8').split(/[\n|]/).filter(x => x && x[0] !== '~');
fs.writeFileSync(process.argv[2], JSON.stringify({ esittajat: [...new Set(b.map(s => main(s.a)))], muut: [...new Set(muut)],
  biisit: b.filter(s => !['Trance', 'Hardstyle', 'Hardcore'].includes(s.g)).map(s => ({ id: s.id, a: s.a, t: s.t })) }));
