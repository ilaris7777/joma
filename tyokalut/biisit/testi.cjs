// Biisidatan tarkistus: node tyokalut/biisit/testi.cjs [kysymyksiä genreä kohti, oletus 300]
// 1) data: kentät, sama biisi kahdesti genressä, sama video kahdella biisillä, rumat sanat, katkenneet duonimet
// 2) kysymykset pelin omalla koodilla: 4 eri vaihtoehtoa, vain yksi oikea, oikean paikka tasainen, vieraat genret pois
// Virheilmoituksissa on vastauksia: älä näytä tulostetta pelaajille.
const fs = require('fs'), path = require('path'), vm = require('vm'), { sivu, ROOT } = require('../lataa.cjs');
sivu('biisivisa.html', /data\/(biisit|esittajat|artistialiakset|genretieto)/);
const sek = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
Object.assign(globalThis, { SONGS: BIISIT, S: {}, BAD: new Set(), $: () => ({ classList: { toggle() {} } }), window: globalThis, shuffle: sek, rnd: a => a[Math.floor(Math.random() * a.length)] });
const lue = f => fs.readFileSync(path.join(ROOT, 'js/biisivisa', f), 'utf8'), f4 = lue('4-tilastot-ja-visut.js');
const alku = f4.indexOf('// väärät vaihtoehdot (Ilari'), loppu = f4.indexOf("return best.map(([, a, t]) => a + ' – ' + t);\n}");
const osa = f4.slice(alku, f4.indexOf('}', loppu) + 2);
vm.runInThisContext(osa + lue('6-esittaja.js') + lue('8-elokuvat.js'));
const K = vm.runInThisContext('({ nz, mainA, aKey, onBy, onSong, GFAM, pickDecoys, artistDecoys, filmDecoys })');
let virhe = 0; const bad = (...a) => { if (++virhe <= 60) console.log('✗', ...a); };
const nimi = s => `[${s.g}] ${s.n || mainRaw(s.a) + ' – ' + s.t} (${s.id})`, mainRaw = a => String(a).split(' ft. ')[0];

// --- data ---
const KIELTO = /n[i1!]gg(?:a|er|uh)|\bnig[az]\b|neek(?:e|u)ri|nekru|\bnegro|neger|darkies?\b|\bcoons?\b|\bkikes?\b|\bspics?\b|\bchinks?\b|\bgooks?\b|\bfag(?:s|got|gots)?\b|flikker op|\bdykes?\b|\btrann(?:y|ies)\b|\bretard|\bmustalai[ns]|\bryss[äa]|rättipä|\bhintti|\bhomot\b|heil hitler|\bhitler|white power|sieg heil|\bjuden\b|holocaust|\brape[sd]?\b|raiska|gangbang|\bsluts?\b|\bwhores?\b|\bcunt|\bkys\b/i;
const pohja = t => K.nz(String(t).replace(/\s*[([].*?[)\]]/g, '')) || K.nz(t);
const avain = new Map(), video = new Map(), ART = new Set();
for (const s of BIISIT) if (!s.n) for (const a of [s.a, ...s.x.map(x => x[1])]) ART.add(mainRaw(a));
const duo = new Map(); // "Above" = katkennut "Above & Beyond" (rakenna.py katkaisi aiemmin nimen &-merkkiin)
for (const a of ['Aly & Fila', 'Above & Beyond', 'Blank & Jones', 'Super8 & Tab', 'Kyau & Albert', 'Josh & Wesz', 'Harris & Ford', 'XiJaro & Pitch', 'Svenson & Gielen', 'D-Block & S-te-Fan', 'Agnelli & Nelson', 'Styles & Breeze', 'Smith & Pledger']) duo.set(a.split(' & ')[0].toLowerCase(), a);
for (const s of BIISIT) {
  const kentat = [s.a, s.t, s.n, ...(s.m || []), ...(s.x || []).flatMap(x => [x[1], x[2]])].filter(z => z !== undefined);
  if (!/^[\w-]{11}$/.test(s.id) || !s.g || (!s.n && (!s.a || !s.t || !s.x))) bad('puuttuva kenttä', nimi(s));
  if (s.y !== undefined && !(s.y >= 1930 && s.y <= new Date().getFullYear() + 1)) bad('outo vuosi', s.y, nimi(s));
  for (const z of kentat) { if (KIELTO.test(z)) bad('kielletty sana', z, nimi(s)); if (z !== z.trim() || /\s{2}|\ufffd|Ã[\x80-\xbf]|&amp;/.test(z)) bad('rikkinäinen teksti', JSON.stringify(z), nimi(s)); }
  if (s.n) continue;
  for (const [, a] of s.x) if (duo.has(a.toLowerCase())) bad('katkennut nimi', a, nimi(s));
  const suo = s.fi ? 'Suomi*' : s.g; // Suomi-genreen kuuluvat kaikki suomenkieliset
  const k = suo + '|' + pohja(s.t); (avain.get(k) || avain.set(k, []).get(k)).push(s);
  const v = suo + '|' + s.id; if (video.has(v)) bad('sama video kahdesti', nimi(s)); video.set(v, s);
}
for (const l of avain.values()) for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (K.onSong(mainRaw(l[i].a), new Set([K.aKey(mainRaw(l[j].a))]))) bad('sama biisi kahdesti', nimi(l[i]), nimi(l[j]));
const NAHTY = new Set(Object.entries(ESITTAJAT).flatMap(([e, l]) => [e, ...l.map(i => ESITTAJA_NIMET[i])]));
for (const z of NAHTY) if (KIELTO.test(z)) bad('kielletty sana', z, 'esittäjät');
for (const g in GENRE_TUNNUS) { const [a, t] = GENRE_TUNNUS[g]; if (!BIISIT.some(s => s.g === g && K.nz(mainRaw(s.a)) === K.nz(a) && K.nz(s.t) === K.nz(t))) bad('genrenäyte puuttuu', g, t); }

// --- kysymykset ---
const N = +process.argv[2] || 300, genret = [...new Set(BIISIT.map(s => s.g))], pos = [0, 0, 0, 0], PERHE = new Map(); let q = 0;
for (const s of BIISIT) if (!s.n) for (const a of [mainRaw(s.a)]) PERHE.set(K.aKey(a), (PERHE.get(K.aKey(a)) || 0) | K.GFAM(s.g));
for (const g of genret) {
  const L = BIISIT.filter(s => s.g === g); let vieras = 0, kys = 0;
  for (let i = 0; i < N; i++) {
    if (i % 10 === 0) { S.cuse = {}; S.lastCodes = null; JomaEsittaja.uusiPeli(); } // uusi peli, 10 kysymystä
    const s = L[Math.floor(Math.random() * L.length)], on = s.n ? null : K.onBy(s), A = s.n ? 0 : K.nz(mainRaw(s.a));
    for (const tila of s.n ? ['teos'] : ['biisi', 'esittäjä']) {
      const oikea = tila === 'teos' ? s.n : tila === 'biisi' ? mainRaw(s.a) + ' – ' + s.t : mainRaw(s.a);
      const d = tila === 'teos' ? K.filmDecoys(s) : tila === 'biisi' ? K.pickDecoys(s) : K.artistDecoys(s), o = shuffle([oikea, ...d]);
      q++; kys++; pos[o.indexOf(oikea)]++;
      if (o.length !== 4 || o.some(x => !x || /undefined/.test(x)) || new Set(o.map(K.nz)).size !== 4) bad('vaihtoehdot', tila, nimi(s), o);
      if (tila === 'teos') continue;
      for (const x of d) { const a = x.split(' – ')[0];
        if (K.nz(a) !== A && K.onSong(a, on)) bad('kaksi oikeaa', tila, nimi(s), x);
        if (tila === 'esittäjä' && K.nz(a) === A) bad('kaksi oikeaa', tila, nimi(s), x); }
      if (tila === 'biisi' && d.some(x => { if (s.x.some(y => x.startsWith(y[1] + ' – '))) return false; const p = PERHE.get(K.aKey(x.split(' – ')[0])); return p === 32 && !(K.GFAM(g) & 32); })) vieras++;
    }
  }
  if (vieras > kys * .02) bad('vieraan genren vaihtoehtoja', g, (100 * vieras / kys).toFixed(1) + ' %');
}
if (pos.some(n => Math.abs(n / q - .25) > .03)) bad('oikean paikka ei ole tasainen', pos);
console.log(virhe ? virhe + ' virhettä' : `✓ kaikki kunnossa: ${BIISIT.length} biisiä ja teosta, ${q} kysymystä, oikean paikat ${pos.map(n => (n / q).toFixed(2)).join(' ')}`); process.exit(virhe ? 1 : 0);
