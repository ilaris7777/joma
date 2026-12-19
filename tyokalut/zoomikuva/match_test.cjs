// node tyokalut/zoomikuva/match_test.cjs  – vastaussääntöjen testi
const Z = require('../../js/zoomikuva/1-tunnistus.js'); require('../../data/zoomikuva/kohteet.js'); const items = globalThis.ZK_KOHTEET.map(([cat, alts]) => ({ cat, alts, name: alts[0] }));
Z.setAll(items);
const find = n => items.findIndex(it => it.alts[0].toLowerCase() === n.toLowerCase());
const T = [ // [oikea, arvaus, pitäisikö hyväksyä]
  ['Eiffel-torni', 'eiffel-torni', 1], ['Eiffel-torni', 'eiffeltorni', 1], ['Eiffel-torni', 'eifeltorni', 1], ['Eiffel-torni', 'Eiffel torni!', 1], ['Eiffel-torni', 'onko se eiffel torni?', 1],
  ['Eiffel-torni', 'torni', 0], ['Eiffel-torni', 'eiffel', 0], ['Eiffel-torni', 'efel torni', 1], ['Eiffel-torni', 'eifl tori', 0],
  ['kärpässieni', 'karpassieni', 1], ['kärpässieni', 'kärpäsieni', 1], ['kärpässieni', 'sieni', 0],
  ['kissa', 'kisa', 1], ['kissa', 'kissa', 1], ['kissa', 'koira', 0], ['kana', 'kala', 0], ['tee', 'te', 0], ['tee', 'TEE', 1],
  ['maakotka', 'merikotka', 0], ['maakotka', 'kotka', 1], ['merikotka', 'merikotka', 1], ['merikotka', 'kotka', 0],
  ['Suomi', 'suomen lippu', 1], ['Suomi', 'suomi', 1], ['Ruotsi', 'ruotsin lippu', 1], ['Ruotsi', 'norja', 0], ['Iso-Britannia', 'britannia', 1], ['Iso-Britannia', 'iso britannia', 1],
  ['Kimi Räikkönen', 'räikkönen', 1], ['Kimi Räikkönen', 'raikkonen', 1], ['Kimi Räikkönen', 'kimi raikkonen', 1], ['Kimi Räikkönen', 'kimi', 1], ['Mika Häkkinen', 'räikkönen', 0],
  ['norsu', 'elefantti', 1], ['norsu', 'norsu', 1], ['leijona', 'tiikeri', 0], ['tiikeri', 'tiikerri', 1],
  ["McDonald's", 'mcdonalds', 1], ["McDonald's", 'mäkkäri', 1], ['Coca-Cola', 'coca cola', 1], ['Coca-Cola', 'cola', 0],
  ['Sagrada Família', 'sagrada familia', 1], ['Kheopsin pyramidi', 'keopsin pyramidi', 1], ['Kheopsin pyramidi', 'pyramidi', 0],
  ['karjalanpiirakka', 'karjalan piirakka', 1], ['karjalanpiirakka', 'piirakka', 0], ['Lego', 'lego', 1],
  ['pingviini', 'pingviinit', 1], ['kettu', 'ketu', 1], ['susi', 'sisu', 0], ['hirvi', 'hirvi', 1], ['hirvi', 'hirvee', 0],
];
let bad = 0;
for (const [ans, g, exp] of T) { const i = find(ans); if (i < 0) { console.log('PUUTTUU', ans); bad++; continue; } const r = Z.check(g, items[i], i); if (!!r.ok !== !!exp) { bad++; console.log('VIRHE', ans, '<-', g, r); } }
console.log(T.length - bad, '/', T.length, 'ok');
// mikään kohde ei saa hyväksyä toisen kohteen pääkuvanimeä
let clash = 0; items.forEach((it, i) => items.forEach((o, j) => { if (i !== j && it.alts[0] !== o.alts[0] && Z.check(o.alts[0], it, i).ok && !o.alts.some(a => it.alts.includes(a))) { clash++; if (clash < 30) console.log('SEKAANTUU', it.alts[0], '<-', o.alts[0]); } }));
console.log('sekaantumisia', clash);
