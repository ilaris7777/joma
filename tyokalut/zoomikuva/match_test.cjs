// node tyokalut/zoomikuva/match_test.cjs  – vastaussääntöjen testi
const Z = require('../../js/zoomikuva/1-tunnistus.js'); require('../../data/zoomikuva/kohteet.js'); require('../../data/zoomikuva/harhat.js'); const items = globalThis.ZK_KOHTEET.map(([cat, alts]) => ({ cat, alts, name: alts[0] }));
Z.setAll(items, globalThis.ZK_HARHAT);
const find = n => items.findIndex(it => it.alts[0].toLowerCase() === n.toLowerCase());
const T = [ // [oikea, arvaus, pitäisikö hyväksyä]
  ['Eiffel-torni', 'eiffel-torni', 1], ['Eiffel-torni', 'eiffeltorni', 1], ['Eiffel-torni', 'eifeltorni', 1], ['Eiffel-torni', 'Eiffel torni!', 1], ['Eiffel-torni', 'onko se eiffel torni?', 1],
  ['Eiffel-torni', 'torni', 0], ['Eiffel-torni', 'eiffel', 1], ['Eiffel-torni', 'efel torni', 1], ['Eiffel-torni', 'eifl tori', 0],
  ['kärpässieni', 'karpassieni', 1], ['kärpässieni', 'kärpäsieni', 1], ['kärpässieni', 'sieni', 0],
  ['kissa', 'kisa', 1], ['kissa', 'kissa', 1], ['kissa', 'koira', 0], ['kana', 'kala', 0], ['tee', 'te', 0], ['tee', 'TEE', 1],
  ['maakotka', 'merikotka', 0], ['maakotka', 'kotka', 1], ['merikotka', 'merikotka', 1], ['merikotka', 'kotka', 0],
  ['Suomi', 'suomen lippu', 1], ['Suomi', 'suomi', 1], ['Ruotsi', 'ruotsin lippu', 1], ['Ruotsi', 'norja', 0], ['Iso-Britannia', 'britannia', 1], ['Iso-Britannia', 'iso britannia', 1],
  ['Kimi Räikkönen', 'räikkönen', 1], ['Kimi Räikkönen', 'raikkonen', 1], ['Kimi Räikkönen', 'kimi raikkonen', 1], ['Kimi Räikkönen', 'kimi', 1], ['Mika Häkkinen', 'räikkönen', 0],
  ['norsu', 'elefantti', 1], ['norsu', 'norsu', 1], ['leijona', 'tiikeri', 0], ['tiikeri', 'tiikerri', 1],
  ["McDonald's", 'mcdonalds', 1], ["McDonald's", 'mäkkäri', 1], ['Coca-Cola', 'coca cola', 1], ['Coca-Cola', 'cola', 0],
  ['Sagrada Família', 'sagrada familia', 1], ['Kheopsin pyramidi', 'keopsin pyramidi', 1], ['Kheopsin pyramidi', 'pyramidi', 1],
  ['karjalanpiirakka', 'karjalan piirakka', 1], ['karjalanpiirakka', 'piirakka', 0], ['Lego', 'lego', 1],
  ['pingviini', 'pingviinit', 1], ['kettu', 'ketu', 1], ['susi', 'sisu', 0], ['hirvi', 'hirvi', 1], ['hirvi', 'hirvee', 0],
];
let bad = 0;
for (const [ans, g, exp] of T) { const i = find(ans); if (i < 0) { console.log('PUUTTUU', ans); bad++; continue; } const r = Z.check(g, items[i], i); if (!!r.ok !== !!exp) { bad++; console.log('VIRHE', ans, '<-', g, r); } }
console.log(T.length - bad, '/', T.length, 'ok');

/* ---- läpikäynnin 2026-12-24 esimerkit: "oikea: arvaus, arvaus". Sama nimi voi olla kahdessa aiheessa: aihe/nimi. ---- */
const etsi = n => { const [c, m] = n.includes('/') ? n.split('/') : [null, n]; return items.findIndex(it => (!c || it.cat === c) && it.alts[0].toLowerCase() === m.toLowerCase()); };
const aja = (otsikko, teksti, ok) => {
  let n = 0, v = 0;
  for (const rivi of teksti.trim().split('\n')) { const k = rivi.indexOf(':'), nimi = rivi.slice(0, k).trim(), i = etsi(nimi); if (i < 0) { v++; console.log('PUUTTUU', nimi); continue; }
    for (const g of rivi.slice(k + 1).split(',').map(x => x.trim()).filter(Boolean)) { n++; const r = Z.check(g, items[i], i), a = Z.arvausko(g, items[i].cat); if (ok ? !r.ok || !a : r.ok) { v++; console.log('VIRHE', otsikko, '|', nimi, '<-', g, '|', r.why, a ? '' : '(ei arvaus)'); } } }
  bad += v; console.log(otsikko, n - v, '/', n, 'ok');
};
aja('hyväksytään', `
Chrome: google chrome, chrome logo
kupla: volkswagen kupla, kupla volkkari, volkkari
Windows: microsoft windows
hiiri: tietokone hiiri
Sfinksi: egyptin sfinksi, sphinx
Kapitoli: capitol hill, kongressitalo, capitolium
Formula 1: formula ykkönen, f1, formula, formula 1 logo
Concorde: concorde lentokone
Kimi Räikkönen: kimi räikkönen f1, iceman
Visa: visa kortti, visan logo
kissa: kissaaaa, mä veikkaan että se on kissa, en tiedä ehkä kissa, kissa haha lol xd, onko se kissa vai, kisu kissa, kisa
sika: porsas, siat
sorsa: sinisorsa, heinäsorsa
hai: haikala
hylje: kuutti, hylkeet
koira: husky, hauva, grönlanninkoira
kilpikonna: merikilpikonna
leppäkerttu: leppis
susi: sudet
hirvi: hirvet
vuohi: vuohet
kana: kanat
poro: porot
rapu: ravut
kuusi: kuusipuu, joulukuusi
palmu: palmupuu
pihlaja: pihlajanmarja, pihlajanmarjat
vehnä: vilja, tähkä
hamppu: marihuana
maissi: maissintähkä
mänty: männyt
kaktus: kaktukset
pannukakku: räiskäle, lätty, plätty, ohukainen
jäätelö: jätski, jäde
viinirypäle: rypäleet
viini: viinilasi, punaviini, valkoviini
olut: bisse, tuoppi, oluttuoppi
suklaa: suklaalevy
popcorn: poppari, popparit
ranskalaiset: ranskikset, ranut
kahvi: kahvikuppi, espresso
maito: maitolasi
tee: teelehdet
herne: herneenpalko
kananmuna: munat
pulla: pitko
leipä: leivät
pretzel: rinkilä, suolarinkeli
hampurilainen: hamppari
solmio: kravatti
partakone: parranajokone
käsineet: hansikkaat
kaulakoru: helmet, helminauha, koru
silmälasit: rillit
aurinkolasit: arskat
kaukoputki: teleskooppi
jakoavain: jakari
nitoja: niittari, nitojakone
kattila: kastrulli
hehkulamppu: polttimo, lamppu
saksofoni: saksofoni
rullalauta: skeitti
luistimet: kaunoluistimet, hokkarit
kaukosäädin: kapula, kaukkari
kuulokkeet: luurit
sänky: peti
levysoitin: dj-pöytä
tynnyri: viinitynnyri, tammitynnyri
noppa: arpakuutio
jatkojohto: jatkoroikka
kontrabasso: basso
sakset: saksi
levyke: lerppu
rekka: rekka-auto, rekkaauto
raketti: avaruusraketti
moottoripyörä: prätkä, motskari
juna: junat
raitiovaunu: ratikat, raitsikka
helikopteri: kopteri
lautta: autolautta
risteilyalus: risteilijä
moottorikelkka: kelkka
mönkijä: mönkkäri
linja-auto: linjuri, dösä
panssarivaunu: panssari
Kheopsin pyramidi: pyramidit, egyptin pyramidi
Fontana di Trevi: trevi
Mount Rushmore: rushmore
Buckinghamin palatsi: buckingham
Sagrada Família: sagrada
Eiffel-torni: eiffel tower
Vapaudenpatsas: statue of liberty
Valkoinen talo: white house
Pisan torni: kalteva torni
Moai: pääsiäissaari
London Eye: maailmanpyörä
Brandenburgin portti: brandenburg gate
Pyynikin näkötorni: pyynikki, pyynikin torni
Imatrankoski: imatra
Olympiastadion: stadion
Koli: ukko-koli
Helsingin rautatieasema: juna-asema, helsingin asema, rautatieasema
Helsingin tuomiokirkko: tuomiokirkko
Iso-Britannia: uk, yhdistyneet kuningaskunnat, englannin lippu, ison-britannian lippu
Yhdysvallat: yhdysvaltojen lippu, yhdysvaltain lippu, us, usa:n lippu, usan lippu
Uusi-Seelanti: uuden-seelannin lippu, uuden seelannin lippu, uusi seelanti
Tšekki: tšekin tasavalta, tsekin lippu
Viro: eesti
Suomi: suomen lippu
Iran: iranin lippu
Itävalta: itävallan lippu
BMW: bemari, bemu
PlayStation: pleikkari
Twitter: x
Louis Vuitton: vuitton
Levi's: levikset, leviksen logo
KFC: kentucky fried chicken, kfc:n logo
H&M: hennes & mauritz, henkkamaukka
S-ryhmä: prisma, s-kauppa
K-ryhmä: citymarket, k-supermarket
Mercedes-Benz: benz
Lamborghini: lambo
Linux: pingviini
Nike: niken logo
IKEA: ikean logo
logot/Lego: legon logo
Yle: ylen logo
Alko: alkon logo
Ford: fordin logo
Marimekko: marimekon logo
Will Smith: smith
Jackie Chan: chan
Serena Williams: williams
Cristiano Ronaldo: cr7
Zlatan Ibrahimović: ibra
Kuningatar Elisabet: englannin kuningatar
Arnold Schwarzenegger: arnold, svartsenegger, swartsenegger
Mahatma Gandhi: ghandi
Wayne Gretzky: gretski
Mike Tyson: taison
Donald Trump: trumppi, presidentti trump
Michael Jackson: jackson, maikel jackson, m jackson, mikael jackson
Leonardo DiCaprio: leo dicaprio
Lionel Messi: leo messi`, true);
aja('hylätään', `
Slovakia: slovenia, slovenian lippu
Boeing 747: boeing 737, boeing 757, boeing 777, boeing 787
Airbus A380: airbus a310, airbus a320, airbus a330, airbus a340, airbus a350
Mika Häkkinen: mäkinen
mäyrä: myyrä
lehmä: näätä
mursu: marsu
koira: kobra
siili: silli
mehiläinen: herhiläinen
vuohi: punkki
puolukka: juolukka
lakka: hillo, millä, sillä
kuusi: muusi
kirsikka: persikka
leipä: leppä
olut: kala
viini: viina, viili
kalakukko: kalapuikko
kello: sello
harppu: harppi
teltta: taltta
tuoli: nuoli
sänky: sanko
sukset: saksi
nitoja: hiomakone
panssarivaunu: panssariauto
Parthenon: pantheon
Kölnin tuomiokirkko: ulmin tuomiokirkko
Turun tuomiokirkko: oulun tuomiokirkko
Helsingin tuomiokirkko: porvoon tuomiokirkko, oulun tuomiokirkko, kuopion tuomiokirkko, espoon tuomiokirkko, mikkelin tuomiokirkko, savonlinnan tuomiokirkko
Helsingin rautatieasema: turun rautatieasema, tampereen rautatieasema
Temppeliaukion kirkko: kallion kirkko
Yhdysvallat: afrikka
Twitch: switch
Fazer: razer
Formula 1: formula e, formula 2
panda: punainen panda
leijona: meri leijona
orava: liito orava
Iran: irakin lippu, irakin
Nigeria: nigerin lippu, algerian lippu, liberian lippu
Romania: omanin lippu, somalian lippu
Serbia: sambian lippu
Saksa: samoan lippu
Kanada: panaman lippu
Argentiina: armenian lippu
Libanon: libyan lippu
Bhutan: ghanan lippu
Pakistan: malesian lippu, tunisian lippu
Australia: austrian lippu
Michael Jackson: samuel l jackson, janet jackson, michael johnson
Michael Schumacher: ralf schumacher, mick schumacher
Max Verstappen: jos verstappen
Barack Obama: michelle obama
Donald Trump: melania trump
Dwayne Johnson: chris rock, kid rock
Sanna Marin: steve martin
kissa: missä, missä toi on, kissa vai koira, koira kissa
pizza: pitää, pitkä
pasta: tästä, päästä
taksi: kaksi
merikotka: maakotka
höyryveturi: juna`, false);
// kohteiden kaikki omat nimet kelpaavat ja lasketaan arvaukseksi, myös täytesanojen kanssa
let omat = 0; items.forEach((it, i) => it.alts.forEach(a => [a, a.toUpperCase(), 'onko se ' + a + '?', ...(a === 'hm' ? [] : [a + ' haha']), a + '!!!'].forEach(g => { omat++; if (!Z.check(g, it, i).ok || !Z.arvausko(g, it.cat)) { bad++; console.log('OMA NIMI', it.alts[0], '<-', g, Z.check(g, it, i).why, Z.arvausko(g, it.cat)); } })));
console.log('omat nimet', omat);
// juttelu ei ole arvaus (ei juomaa, ei pistevähennystä); lyhyt nimen näköinen viesti on
const JUTTU = ['moi kaikki', 'moi', 'moi ilari', 'Moikka!', 'hei', '😂😂', 'lol', 'xd', 'haha', 'hahahaha', 'gg', '!juoma lonkero', '! kissa', 'https://twitch.tv/x', 'katso www.esim.fi', 'mikä toi on', 'en tiedä', 'ei mitään hajua', 'missä toi on', '???', '1', 'joo', 'vaikea', 'kiitos', 'Ilta kaikki, mitäs täällä tänään on meneillään', 'no mutta kyllä nyt illalla mennään saunaan kaikki yhdessä', 'tää on niin helppo kuva että naurattaa', 'pakko käydä kaupassa ostamassa lisää kaljaa ennen sulkemista', 'KEKW', 'hyvä kuva'];
const ARVAUS = ['kissa', 'mä veikkaan että se on kissa', 'en tiedä ehkä kissa', 'kolmen valtakunnan rajapyykki', 'carl gustaf emil mannerheim', 'onks toi joku susi', 'zzz', 'torni', 'hei se on kissa'];
for (const [L, o] of [[JUTTU, false], [ARVAUS, true]]) for (const g of L) if (Z.arvausko(g, 'elaimet') !== o) { bad++; console.log('VIRHE', o ? 'pitäisi olla arvaus' : 'ei saisi olla arvaus', '<-', g); }
if (!Z.arvausko('hai', 'elaimet') || !Z.arvausko('x', 'logot') || !Z.arvausko('hm', 'logot') || Z.arvausko('hm', 'elaimet') || Z.arvausko('x', 'elaimet')) { bad++; console.log('VIRHE aiheen omat lyhyet nimet'); }
// mikään kohde ei saa hyväksyä toisen kohteen pääkuvanimeä
let clash = 0; items.forEach((it, i) => items.forEach((o, j) => { if (i !== j && it.alts[0].toLowerCase() !== o.alts[0].toLowerCase() && Z.check(o.alts[0], it, i).ok && !o.alts.some(a => it.alts.includes(a))) { clash++; if (clash < 30) console.log('SEKAANTUU', it.alts[0], '<-', o.alts[0]); } }));
console.log('sekaantumisia', clash); bad += clash;
if (bad) { console.log('VIRHEITÄ', bad); process.exitCode = 1; } else console.log('kaikki kunnossa');
