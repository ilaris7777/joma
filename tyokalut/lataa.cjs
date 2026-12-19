// Lataa pelisivun selainskriptejä Nodeen testejä varten samassa järjestyksessä kuin sivu (yhteinen globaali näkyvyys kuten selaimessa).
// const lataa = require('./lataa.cjs'); lataa.sivu('wikivisa.html', /data\/wiki|kysymykset/); const WQ = lataa.arvo('WQ');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
function tiedosto(rel) { vm.runInThisContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), { filename: rel }); }
function sivu(html, suodatin) {
  const s = fs.readFileSync(path.join(ROOT, html), 'utf8');
  const srcs = [...s.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(f => !suodatin || suodatin.test(f));
  srcs.forEach(tiedosto);
  return srcs;
}
const arvo = nimi => vm.runInThisContext(nimi);
module.exports = { sivu, tiedosto, arvo, ROOT };
