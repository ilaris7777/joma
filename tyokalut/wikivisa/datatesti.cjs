// Wiki-visan datatesti: node tyokalut/wikivisa/datatesti.cjs [kysymyksiä, oletus 20000] [--nayte 200]
// 1) mahdottomat arvot pankeissa 2) tunnetut nimet, joiden pitää olla mukana 3) arvotut kysymykset: neljä eri vaihtoehtoa,
// yksi oikea vastaus pankin mukaan, vastaus ei näy kysymyksessä, ei "undefined"-tekstejä eikä ylipitkiä vaihtoehtoja.
const lataa = require('../lataa.cjs'); lataa.sivu('wikivisa.html', /data\/wiki\/|wikivisa\/kysymykset/);
const WQ = lataa.arvo('WQ'), W = globalThis.WIKI, nz = WQ.nz, N = +(process.argv[2] || 20000) || 20000, nyt = new Date().getFullYear();
const viat = {}, vika = (l, s) => (viat[l] ??= []).push(s);

/* ----- 1. mahdottomat arvot ----- */
const vali = (pankki, i, min, max, tyhja = 0) => W[pankki].forEach(r => { const v = r[i]; if (v === null || v === '' || v === 0 ? !tyhja : !(v >= min && v <= max)) vika('arvo', `${pankki}: ${r[0]} [${i}] = ${v}`); });
vali('maat', 3, 700, 1.6e9); vali('maat', 4, .4, 1.72e7); vali('kaupungit', 2, 300, 4e7); vali('kunnat', 2, 80, 720000); vali('kunnat', 3, 5, 17400);
vali('vuoret', 1, 80, 8849); vali('joet', 1, 3, 7100); vali('jarvet', 1, .01, 390000); vali('jarvet', 6, .5, 1650, 1); vali('sjarvet', 1, .02, 1400); vali('sjarvet', 4, 1, 100, 1); vali('saaret', 1, .01, 2.2e6);
vali('ihmiset', 1, -3000, nyt - 5); vali('ihmiset', 2, -2950, nyt, 1); vali('elokuvat', 1, 1888, nyt); vali('selokuvat', 1, 1907, nyt); vali('elokuvat', 6, 1e4, 3.2e9, 1); vali('elokuvat', 7, 1e4, 6e8, 1);
vali('bandit', 1, 1930, nyt, 1); vali('sbandit', 1, 1930, nyt); vali('albumit', 2, 1948, nyt); vali('salbumit', 2, 1950, nyt); vali('seurat', 3, 1840, nyt, 1); vali('tapahtumat', 1, -3500, nyt); vali('yritykset', 1, 550, nyt, 1); vali('syritykset', 1, 1600, nyt);
vali('alkuaineet', 2, 1, 118); vali('alkuaineet', 4, 1600, 2012, 1); vali('alkuaineet', 6, .5, 3950, 1); vali('keksinnot', 2, -5000, nyt, 1); vali('kirjat', 2, -2500, nyt); vali('rakennukset', 3, 2, 830, 1); vali('rakennukset', 5, -10000, nyt, 1);
vali('elaimet', 7, .001, 150000, 1); vali('planeetat', 4, 30, 740, 1); vali('avaruuslennot', 1, 1957, nyt); vali('kielet', 1, .0001, 1500, 1); vali('automerkit', 2, 1850, nyt, 1); vali('automallit', 3, 80, 500, 1); vali('videopelit', 2, 1958, nyt, 1); vali('lautapelit', 1, -3500, nyt); vali('meret', 1, 1000, 1.7e8, 1); vali('meret', 2, 5, 11000, 1);
vali('euroviisut', 0, 1956, nyt); vali('euroesiintyjat', 3, 1, 27, 1); vali('olympialaiset', 0, 1896, nyt + 8); vali('jalkapallomm', 0, 1930, nyt); vali('jaakiekkomm', 0, 1920, nyt);
W.ihmiset.concat(W.kuninkaalliset).forEach(p => { if (p[2] && (p[2] - p[1] < 8 || p[2] - p[1] > 118)) vika('arvo', `ikä: ${p[0]} ${p[1]}–${p[2]}`); if (!p[2] && p[1] < nyt - 110) vika('arvo', `elossa? ${p[0]} s. ${p[1]}`); });
W.tapahtumat.forEach(t => { if (t[2] !== null && t[2] < t[1]) vika('arvo', `loppu ennen alkua: ${t[0]}`); });
const EURO = 'Alankomaat Belgia Espanja Irlanti Italia Itävalta Kreikka Kroatia Kypros Latvia Liettua Luxemburg Malta Portugali Ranska Saksa Slovakia Slovenia Suomi Viro Bulgaria Andorra Monaco San_Marino Vatikaani Kosovo Montenegro'.split(' ').map(s => s.replace('_', ' '));
W.maat.forEach(c => { if (c[2] === 'Eurooppa' && c[6] && (c[6] === 'euro') !== EURO.includes(c[0])) vika('arvo', `valuutta: ${c[0]} ${c[6]}`); if (!c[10]) vika('arvo', `genetiivi puuttuu: ${c[0]}`); });
W.kunnat.forEach(k => { if (!k[1] || !k[6]) vika('arvo', `kunta: ${k[0]}`); });
if (W.kunnat.length < 290 || W.maat.length < 190) vika('arvo', `liian vähän maita tai kuntia: ${W.maat.length}, ${W.kunnat.length}`);
// sama nimi kahdesti samassa pankissa (elokuvissa, albumeissa ja kirjoissa tekijä erottaa ne kysymyksessä)
for (const k of ['maat', 'kunnat', 'vuoret', 'joet', 'jarvet', 'sjarvet', 'saaret', 'bandit', 'sbandit', 'seurat', 'tapahtumat', 'yritykset', 'syritykset', 'keksinnot', 'rakennukset', 'elaimet', 'planeetat', 'avaruuslennot', 'ruoat', 'juomat', 'kielet', 'automerkit', 'automallit', 'videopelit', 'lautapelit', 'kuninkaalliset', 'meret', 'elokuvat', 'kirjat', 'ihmiset', 'kaupungit', 'maalaukset']) {
  const n = new Set(); W[k].forEach(r => { const x = nz(r[0]); if (!x) { if (/[^\s]/.test(r[0]) && k !== 'elokuvat') vika('nimi', `${k}: ${r[0]}`); } else if (n.has(x)) vika('kahdesti', `${k}: ${r[0]}`); n.add(x); if (/^Q\d+$|undefined|\(.*\)/.test(r[0]) || String(r[0]).length > 60) vika('nimi', `${k}: ${r[0]}`); });
}
// aiheet, jotka eivät kuulu juomapeliin (kansanmurhat, natsiyhteydet, terrori-iskut)
const POIS = /kansanmurh|holokaust|apartheid|eugeniik|napalm$|lobotomi|Mistreat|Satanic Warmaster|Clandestine Blaze|Goatmoon|Auschwitz|Buchenwald|Treblinka|Dachau|keskitysleiri|Christchurchin|Beslan|Charlie Hebdo|Taisteluni|Utøya|Srebrenica|joukkomurha|kouluampu|koulusurm/i;
for (const [k, L] of Object.entries(W)) L.forEach(r => { if (POIS.test(String(r[0]) + '|' + (['keksinnot', 'maalaukset', 'albumit', 'salbumit'].includes(k) ? r[1] : ''))) vika('sopimaton', `${k}: ${r[0]}`); });

/* ----- 2. tunnetut nimet ----- */
const TUTUT = {
  maat: 'Suomi|Ruotsi|Norja|Viro|Venäjä|Saksa|Ranska|Iso-Britannia|Yhdysvallat|Kiina|Japani|Intia|Brasilia|Australia|Egypti|Etelä-Afrikka|Islanti|Tanska', kaupungit: 'Lontoo|Pariisi|Berliini|Oslo|Tukholma|Kööpenhamina|Rooma|Madrid|Barcelona|Moskova|New York|Bangkok|Manchester|Miami|Los Angeles|Tokio|Peking|Sydney|Tallinna|Helsinki|Amsterdam|Istanbul|Dubai',
  vuoret: 'Mount Everest|Kilimanjaro|Matterhorn|Mont Blanc|K2|Fuji', joet: 'Niili|Amazon|Tonava|Rein|Volga|Thames|Mississippi', jarvet: 'Baikaljärvi|Victorianjärvi|Laatokka', sjarvet: 'Saimaa|Inarijärvi|Päijänne|Oulujärvi|Pielinen', saaret: 'Grönlanti|Islanti|Madagaskar|Borneo|Sisilia|Kreeta|Gotlanti|Saarenmaa', meret: 'Itämeri|Välimeri|Punainenmeri|Mustameri|Atlantin valtameri|Tyynimeri',
  ihmiset: 'Albert Einstein|Barack Obama|Donald Trump|Lionel Messi|Cristiano Ronaldo|Michael Jackson|Madonna|Elvis Presley|Marilyn Monroe|Leonardo DiCaprio|Tom Hanks|Leonardo da Vinci|William Shakespeare|Vincent van Gogh|Wolfgang Amadeus Mozart|Isaac Newton|Marie Curie|Nelson Mandela|Winston Churchill|Kimi Räikkönen|Teemu Selänne|Mika Häkkinen|Sauli Niinistö|Tarja Halonen|Urho Kekkonen|Jean Sibelius|Tove Jansson|Linus Torvalds|Paavo Nurmi|Taylor Swift|Bill Gates|Julius Caesar|Mark Zuckerberg|Greta Thunberg|Aleksis Kivi|Spede Pasanen|Michael Monroe|Paula Koivuniemi|Eminem|Neil Armstrong|Juri Gagarin',
  elokuvat: 'Titanic|Avatar|Forrest Gump|Kummisetä|Matrix|Tähtien sota|Pulp Fiction – Tarinoita väkivallasta|Taistelija|Gladiator|Grease|Taksikuski|Joker|Casablanca|Inception|E.T.', selokuvat: 'Tuntematon sotilas|Mies vailla menneisyyttä|Rare Exports|Valkoinen peura',
  bandit: 'The Beatles|Queen|ABBA|Pink Floyd|The Rolling Stones|Metallica|Nirvana|AC/DC|Coldplay|U2|Led Zeppelin|Linkin Park|Nightwish|Iron Maiden|Black Sabbath|Red Hot Chili Peppers', sbandit: 'HIM|The Rasmus|Nightwish|Lordi|Apocalyptica|Children of Bodom|Hanoi Rocks|Leningrad Cowboys|Eppu Normaali|Apulanta|PMMP|Hurriganes|Dingo|CMX|Stratovarius|Blind Channel',
  albumit: 'Thriller|Nevermind|Abbey Road|The Dark Side of the Moon|The Wall|Back in Black', seurat: 'FC Barcelona|Real Madrid CF|Manchester United FC|Liverpool FC|Arsenal FC|Chelsea FC|Juventus FC|AC Milan|FC Bayern München',
  tapahtumat: 'ensimmäinen maailmansota|toinen maailmansota|Suomen sisällissota|talvisota|jatkosota|kylmä sota|Vietnamin sota', yritykset: 'Apple|Microsoft|Google|Nokia|Samsung|IKEA|McDonald’s|Intel|Sony|Amazon|Netflix|Adidas|Nike', syritykset: 'Nokia|Finnair|KONE|Fazer|Marimekko|Fiskars|Rovio Entertainment|Supercell',
  kirjat: 'Taru sormusten herrasta|Hobitti|Sota ja rauha|Rikos ja rangaistus|Kalevala|Seitsemän veljestä|Harry Potter ja viisasten kivi|Vuonna 1984|Tuntematon sotilas|Pikku prinssi|Don Quijote', maalaukset: 'Mona Lisa|Huuto|Guernica|Tähtikirkas yö|Yövartio', rakennukset: 'Eiffel-torni|Big Ben|Colosseum|Vapaudenpatsas|Empire State Building|Burj Khalifa|Tāj Mahal|Notre-Damen katedraali|Kheopsin pyramidi',
  elaimet: 'kissa|koira|hevonen|nauta|sika|lammas|kana|leijona|tiikeri|karhu|susi|hirvi|gorilla|poro', automerkit: 'Toyota|Ford|BMW|Tesla|Mercedes-Benz|Volkswagen|Audi|Volvo|Ferrari|Lada|Škoda', automallit: 'Volkswagen Golf|Toyota Corolla|Ford Mustang|Toyota Prius|Ford Focus',
  videopelit: 'Minecraft|Grand Theft Auto V|Fortnite|Tetris|The Sims|Angry Birds|League of Legends|Counter-Strike|World of Warcraft|Max Payne|Clash of Clans|Pac-Man', lautapelit: 'Monopoly|Scrabble|Cluedo|Afrikan tähti|Risk', avaruuslennot: 'Apollo 11|Sputnik 1|Vostok 1', ruoat: 'lasagne|sushi|hampurilainen|karjalanpiirakka', juomat: 'guinness|tequila|sahti', kielet: 'suomi|ruotsi|englanti|espanja|viro',
  johtajat: 'x', kuninkaalliset: 'Elisabet II|Napoleon I|Kustaa Vaasa|Aleksanteri Suuri|Haakon VIII',
};
delete TUTUT.johtajat;
for (const [k, s] of Object.entries(TUTUT)) { const on = new Set(W[k].map(r => nz(r[0]))); s.split('|').forEach(x => { if (!on.has(nz(x))) vika('puuttuu', `${k}: ${x}`); }); }
const J = W.johtajat.map(r => r[1]).join('|'); 'Ronald Reagan|Bill Clinton|George W. Bush|Barack Obama|Donald Trump|Joe Biden|Margaret Thatcher|David Cameron|Boris Johnson|Tony Blair|Angela Merkel|Emmanuel Macron|Vladimir Putin|Justin Trudeau|Sauli Niinistö|Alexander Stubb|Sanna Marin|Petteri Orpo'.split('|').forEach(x => { if (!J.includes(x)) vika('puuttuu', `johtajat: ${x}`); });

/* ----- 3. kysymykset ----- */
// Toinen oikea vastaus: tarkistetaan pankista, sopiiko jokin väärä vaihtoehto samaan kysymykseen
const toinen = {
  'pääkaupunki2': (q, o) => W.maat.some(c => c[0] === o && q.text.includes(` ${c[1]}?`)), 'kaupungin maa': (q, o) => W.kaupungit.some(k => q.text.endsWith(`kaupunki ${k[0]}?`) && k[1] === o),
  'vuoren maa': (q, o) => W.vuoret.some(v => q.text.endsWith(`vuori ${v[0]}?`) && v[6].includes(o)), 'nähtävyys': (q, o) => W.rakennukset.some(b => q.text.endsWith(`sijaitsee ${b[0]}?`) && (b[1] === o || b[2] === o)),
  'maakunta': (q, o) => W.kunnat.some(k => q.text.endsWith(`sijaitsee ${k[0]}?`) && k[1] === o), 'albumi': (q, o) => W.albumit.some(a => q.text.startsWith(`Kenen albumi on ${a[0]} (`) && a[1] === o), 'suomialbumi': (q, o) => W.salbumit.some(a => q.text.startsWith(`Kenen albumi on ${a[0]} (`) && a[1] === o),
  'ohjaaja': (q, o) => W.elokuvat.some(f => q.text.includes(`elokuvan ${f[0]} (${f[1]})`) && f[2].includes(o)), 'suomifilmi': (q, o) => W.selokuvat.some(f => q.text.includes(`elokuvan ${f[0]} (${f[1]})`) && f[2].includes(o)),
  'kirjailija': (q, o) => W.kirjat.some(b => q.text.endsWith(`teoksen ${b[0]}?`) && b[1] === o), 'kirjailijan teos': (q, o) => W.kirjat.some(b => q.text.endsWith(`kirjoitti ${b[1]}?`) && b[0] === o),
  'keksijä': (q, o) => W.keksinnot.some(k => q.text.toLowerCase().startsWith(k[0].toLowerCase() + ':') && k[1] === o), 'keksijän keksintö': (q, o) => W.keksinnot.some(k => q.text.endsWith(` ${k[1]}?`) && k[0] === o),
  'maan kieli': (q, o) => W.maakielet.some(([c, l]) => l === o && q.text.includes(` ${W.maat.find(m => m[0] === c)[10]} `)), 'kieli maa': (q, o) => W.maakielet.some(([c, l]) => c === o && q.text.startsWith(`Missä maassa ${l} on`)),
  'ruoka maa': (q, o) => W.ruoat.some(f => q.text.startsWith(`Mistä maasta ${f[0]} on`) && f[1] === o), 'valuutta': (q, o) => W.maat.some(c => q.text.includes(` ${c[10]} `) && c[6] === o),
  'seuran kaupunki': (q, o) => W.seurat.some(s => q.text.includes(`seura ${s[0]} on`) && s[2] === o), 'automalli valmistaja': (q, o) => W.automallit.some(m => q.text.endsWith(`malli on ${m[7]}?`) && m[1] === o),
  'euroviisu maa': (q, o) => W.euroesiintyjat.some(e => q.text.startsWith(`Euroviisut ${e[2]}:`) && q.text.endsWith(` ${e[0]}?`) && e[1] === o), 'hallitsija maa': (q, o) => W.kuninkaalliset.some(k => q.text.endsWith(` ${k[0]}?`) && k[3] === o),
};
['Suomen tasavallan presidentti', 'Suomen pääministeri'].forEach((v, i) => { toinen[['presidentti', 'pääministeri'][i]] = (q, o) => { const y = +q.text.match(/\d{4}/)[0]; return W.johtajat.some(l => l[0] === v && l[1] === o && l[2] <= y && (l[3] || 9999) >= y); }; });
const VIRKA = { 'Ison-Britannian pääministeri': 'Yhdistyneen kuningaskunnan pääministeri', 'Ranskan presidentti': 'Ranskan tasavallan presidentti' };
toinen.johtaja = (q, o) => { const [, v, y] = q.text.match(/^Kuka oli (.*) vuonna (\d+)/); return W.johtajat.some(l => l[0] === (VIRKA[v] || v) && l[1] === o && l[2] <= +y && (l[3] || 9999) >= +y); };
const luku = s => { const v = String(s).match(/^(\d+)–(\d+)$/); if (v) return v[2] - v[1]; /* elinikä: syntymä–kuolema */ const m = String(s).replace(/−/g, '-').replace(/[\s\u00a0]/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] * (/mrd/.test(s) ? 1e9 : /milj/.test(s) ? 1e6 : 1) * (/10\^/.test(s) ? 10 ** +String(s).match(/10\^(\d+)/)[1] : 1) * (/ t$/.test(s) ? 1000 : / g$/.test(s) ? .001 : 1) * (/eaa/.test(s) ? -1 : 1) : NaN; };
const ERIKOIS = ['suosio', 'kuka olen', 'vuosiluku', 'lause', 'järjestä', 'valhe', 'kartta', 'zoom', 'lahimmas', 'nimittaja', 'arvaa', 'kilpa'], tyypit = {}, naytteet = [], pitkat = {}; let n = 0, tyhjia = 0;
function tarkista(q, d) {
  n++; (tyypit[q.type] ??= new Set()).add(q.text + q.ans); const s = `[${q.type}] ${q.text} | ${(q.opts || []).join(' | ')} | => ${q.ans}`; if (Math.random() < .03) naytteet.push([d, q]);
  if (/undefined|NaN|\bnull\b|\[object|Q\d{4,}|\s\.(?!\.)|\S\.\.(?!\.)(?<!\.\.\.)/.test([q.text, q.sub, q.ans, q.fact, ...(q.opts || []), ...(q.clues || []), ...(q.facts || []).flat()].join(' ~ ').replace(/\b[EW]\.\.\./g, ''))) vika('rikki', s + ' ~ ' + q.fact + ' ' + (q.clues || ''));
  if (q.opts?.length) {
    if (q.opts.length !== 4 || new Set(q.opts.map(nz)).size !== 4 && new Set(q.opts).size !== 4) vika('samat vaihtoehdot', s);
    if (q.opts[q.correct] !== q.ans) vika('vastaus ei täsmää', s);
    if (q.special !== 'valhe' && !q.optImgs) { const t = ' ' + q.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' '; q.opts.forEach((o, i) => { const x = ' ' + String(o).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '; if (x.length > 5 && t.includes(x)) vika(i === q.correct ? 'vastaus näkyy' : 'harhautus näkyy', s); }); }
    q.opts.forEach((o, i) => { if (i !== q.correct && (toinen[q.type]?.(q, o) || toinen[q.type]?.(q, o[0].toLowerCase() + o.slice(1)))) vika('kaksi oikeaa', s + ` (myös ${o})`); if (String(o).length > (q.special === 'valhe' ? 110 : 45)) pitkat[o] = q.type; });
    const isoja = q.opts.filter(o => /^\p{Lu}/u.test(o)).length; if (isoja === 1 && /^\p{Lu}/u.test(q.ans) || isoja === 3 && /^\p{Ll}/u.test(q.ans) && q.opts.every(o => /^\p{L}/u.test(o))) (viat._koko ??= []).push(s); // vain oikea alkaa (tai ei ala) isolla kirjaimella
  }
  if (q.type.startsWith('vrt ') && q.facts) { const v = q.facts.map(f => luku(f[1])), o = v[q.correct]; if (v.some(Number.isNaN)) vika('vertailu', s + JSON.stringify(q.facts)); else if (!(v.every((x, i) => i === q.correct || x < o) || v.every((x, i) => i === q.correct || x > o))) vika('vertailu', s + JSON.stringify(q.facts)); }
  if (['kuka olen', 'arvaa', 'nimittaja'].includes(q.type)) (q.clues || []).forEach(c => { if (nz(q.ans).length >= 4 && nz(c).includes(nz(q.ans))) vika('vastaus näkyy', s + ' ~ ' + c); });
}
const kierros = Math.ceil(N / (3 * WQ.TOPICS.length));
for (const d of [1, 2, 3]) { WQ.setDiff(d); for (const t of WQ.TOPICS) {
  let saatu = 0; for (let i = 0; i < kierros; i++) { if (i % 40 === 0) WQ.reset(); const er = i % 5 === 4 ? ERIKOIS[(i / 5 | 0) % 12] : undefined, q = WQ.make(t, er); if (!q) { tyhjia++; continue; } saatu++; tarkista(q, d); }
  if (saatu < kierros * .6) vika('liian vähän kysymyksiä', `${t}, vaikeus ${d}: ${saatu}/${kierros}`);
} }
for (const ty of WQ.types) { if (ty.w > 0 && !tyypit[ty.id]) vika('tyyppi ei tuota kysymyksiä', ty.id); let e = null; for (let i = 0; i < 20; i++) try { ty.make(ty.topics[0]); } catch (x) { e = x; } if (e) vika('virhe koodissa', `${ty.id}: ${e.message}`); }
// sama kysymys kahdesti yhden pelin aikana (40 kysymystä)
for (const t of WQ.TOPICS) { WQ.setDiff(2); WQ.reset(); const on = new Set(); for (let i = 0; i < 40; i++) { const q = WQ.make(t); if (!q) continue; const k = q.text + '|' + q.ans; if (on.has(k)) vika('toisto', k); on.add(k); } }

const koko = viat._koko || []; delete viat._koko;
console.log(`${n} kysymystä, ${tyhjia} tyhjää, ${Object.keys(tyypit).length} tyyppiä`);
if (koko.length > n * .001) vika('kirjainkoko paljastaa', `${koko.length} kpl, esim. ${koko.sort(() => Math.random() - .5).slice(0, 12).join('\n      ')}`);
if (Object.keys(pitkat).length) console.log('pitkiä vaihtoehtoja:', Object.keys(pitkat).length, Object.entries(pitkat).slice(0, 12));
const ni = process.argv.indexOf('--nayte'); if (ni > 0) naytteet.sort(() => Math.random() - .5).slice(0, +process.argv[ni + 1] || 200).forEach(([d, q]) => console.log(`(${d}) [${q.type}] ${q.text}${q.sub && !q.special ? ' (' + q.sub + ')' : ''}\n    ${(q.opts || []).map((o, i) => (i === q.correct ? '*' : '') + o).join(' | ') || (q.items || q.clues || []).join(' / ')} => ${q.ans}\n    ${q.fact || (q.facts || []).map(f => f.join(' ')).join(' · ')}${q.special === 'kuka' ? ' ~ ' + q.clues.join(' ') : ''}`));
const L = Object.entries(viat); for (const [k, v] of L) { const u = [...new Set(v)]; console.log(`\nVIKA ${k}: ${v.length} (${u.length} eri)`); u.slice(0, +process.env.RIVEJA || 25).forEach(x => console.log('   ' + x.slice(0, 320))); }
console.log(L.length ? '\nEI KUNNOSSA' : '\nOK'); process.exit(L.length ? 1 : 0);
