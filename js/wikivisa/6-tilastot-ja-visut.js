/* Wiki-visa: 6-tilastot-ja-visut.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- taustakierto: jos peli jää pyörimään, näytetään kaikkien aikojen listoja ---------- */
const LP = { t: null, i: 0 };
let loopN = 1;
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if (Bar.isPreview()) { if (e.key === 'Escape' || e.code === 'Space') { e.preventDefault(); Bar.hide(); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') Bar.step(e.key === 'ArrowLeft' ? -1 : 1); return; }
  if (document.querySelector('dialog[open]')) return;
  if (S.phase === 'loop') { e.preventDefault(); leaveLoop(); return; }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const d = e.key === 'ArrowLeft' ? -1 : 1; if (Bar.visible()) { e.preventDefault(); Bar.step(d); } else if (S.phase === 'setup' && !$('setup').classList.contains('hidden')) { e.preventDefault(); stepGenre(d); } return; }
  if (laskuKey(e.key)) { e.preventDefault(); return; }
  if (hostWikiKey(e.key) || hostYearKey(e.key)) { e.preventDefault(); drawVoters(); return; }
  if (e.code === 'Space' || e.key === 'Enter') { if (['gdone', 'rvote'].includes(S.phase) && e.repeat || JomaAani.paina()) return e.preventDefault(); } // äänestys: kiinni, sitten tulos
  if (e.code === 'Space') { e.preventDefault(); go(); }
  else if (e.key === 'p' || e.key === 'P') togglePause();
  else if ((e.key === 'j' || e.key === 'J') && S.dk?.get('__host') && ['drinking', 'drinkdone'].includes(S.phase)) drinkChat(S.channel || '__h', hostName(), 'kippis');
  else if (['1', '2', '3', '4'].includes(e.key)) hostLock(+e.key - 1);
});
let tt;
/* ---------- !drink: oma juoma juomapöytään, juomamaininnat ja harvinaiset kysymykset ---------- */
// [tunnistus, -, maininnat, kysymys, vaihtoehdot ('num' = numero 1–10)]. Tarkemmat ensin, koska ensimmäinen osuma voittaa.
const DK = [
  [/kossuvissy|vodka ?vissy|votka ?vissy|vissykossu/, 0, ['Kossuvissy – kesäterassin klassikko 🫧', '{d}: kirkas ja kupliva kuin kesäyö 🫧'], 'Sitruunaviipale mukaan vai ei?', ['kyllä', 'ei']],
  [/jallu ?kola|jallu ?coca|jallupepsi/, 0, ['Jallukola – mökkisaunan virallinen juoma 🧖', '{d}, mökkiklassikko! 🌲'], 'Sauna ennen vai jälkeen pelin?', ['ennen', 'jälkeen']],
  [/espresso ?martini/, 0, ['Espresso Martini – kofeiinia ja tyyliä ☕🍸'], 'Mikä on paras cocktail ikinä?'],
  [/minttukaakao|kaakao/, 0, ['{d} – laskettelukeskuksen lämmin halaus ⛷️'], 'Kermavaahtoa päälle?', ['kyllä', 'ei']],
  [/lakka|hilla|cloudberry/, 0, ['Lakkalikööri – Lapin kultaa lasissa 🟠'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/valkovenäläinen|valkovenalainen|white russian/, 0, ['Valkovenäläinen – The Dude hyväksyy 🎳'], 'Mikä on paras elokuvajuoma?'],
  [/negroni/, 0, ['Negroni – Firenzestä vuodesta 1919 🍊'], 'Mikä on paras cocktail ikinä?'],
  [/cuba ?libre/, 0, ['Cuba Libre – vapauden drinkki 🇨🇺'], 'Lime mukaan vai ei?', ['kyllä', 'ei']],
  [/tequila ?sunrise/, 0, ['Tequila Sunrise – auringonnousu lasissa 🌅'], 'Aamu- vai iltaihminen?', ['aamu', 'ilta']],
  [/whiske?y ?sour|viski ?sour/, 0, ['Whiskey Sour – hapanta ja tyylikästä 🍋'], 'Munanvalkuainen mukaan vai ei?', ['kyllä', 'ei']],
  [/margarita/, 0, ['Margarita – suolareunus kunniassa 🍋'], 'Suolareunus vai ilman?', ['suola', 'ilman']],
  [/spritz|aperol/, 0, ['Aperol Spritz – kesäterassi talven keskellä 🍊'], 'Mikä on paras cocktail ikinä?'],
  [/kilju/, 0, ['Kilju – kotimaista käsityötä, rohkea valinta 🫙', '{d}! Peli nostaa hattua rohkeudelle 🫙'], 'Irvistys asteikolla 1–10?', 'num'],
  [/\bsima\b/, 0, ['Sima – vappu tuli tänä vuonna aikaisin 🎈'], 'Rusinat pulloon vai ei?', ['kyllä', 'ei']],
  [/neipa|new england/, 0, ['NEIPA – samea kuin sumuinen syysaamu 🌫️'], 'IPA vai lager, kumpi voittaa?', ['ipa', 'lager']],
  [/\bd ?ipa\b|double ipa|\bt ?ipa\b|triple ipa/, 0, ['{d} – humalaa tuplasti, ehkä triplasti 🌿'], 'Irvistys asteikolla 1–10?', 'num'],
  [/west ?coast/, 0, ['West Coast IPA – katkeraa kuin Kalifornian aurinko 🌴'], 'IPA vai lager, kumpi voittaa?', ['ipa', 'lager']],
  [/smoothie|smoothi/, 0, ['{d} – vitamiinit hoidossa 🍓'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/\btee\b|\btea\b|chai|rooibos/, 0, ['Tee – rauhallinen mieli, terävä korva 🍵'], 'Musta vai vihreä?', ['must', 'vihre']],
  [/(kossu|koskenkorva|koskis|vodka|votka|viski|whisk|rommi|\brum\b|\bgini?\b|konjak|cognac|tequila|jallu).{0,14}(kola|cola|coca|pepsi|fanta|sprite|limu|jaffa|pomeranssi)|(kola|cola|fanta|sprite|pepsi).{0,8}(kossu|viski|rommi|gini?\b|konjak|tequila|vodka)/, 0, ['{d} – sekoitus, jossa on luonnetta 🥃🥤', '{d}: tasapainoa viinan ja limun välillä ⚖️'], 'Enemmän limua vai enemmän viinaa?', ['limu', 'viina']],
  [/alkoholiton|0[,.]0|nolla|\bzero\b/, 0, ['{d}, pitkän pelin pelaaja! 🧠', '{d} – huominen kiittää 💪'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/\bvesi\b|vett|vissy|kivennäis|water/, 0, ['Vesi – illan viisain valinta 💧', 'Vettä! Nesteytys kunniassa 💧'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/kahvi|espresso|latte|cappu|coffee/, 0, ['Kahvi – suomalaiset juovat sitä eniten maailmassa ☕'], 'Musta vai maidolla?', ['must', 'maito']],
  [/maito|maitoa|milk/, 0, ['Maitoa! Suomi on maidonjuonnin kärkimaita 🥛'], 'Rasvaton vai täysmaito?', ['rasvat', 'täys']],
  [/energia|energy|battery|red ?bull|monster/, 0, ['{d} – virtaa finaaliin asti ⚡'], 'Montako tuntia vielä jaksat?', 'num'],
  [/limu|kokis|cola|kola|pepsi|jaffa|fanta|sprite|mehu|juice|limonadi/, 0, ['{d}, selvin päin ja silti mukana! 🥤'], 'Mikä on paras limu ikinä?'],
  [/lonkero|lonkku|long ?drink|greippi/, 0, ['Lonkero – vuodesta 1952! 🍋', 'Lonkero, klassikko! 🍋', 'Lonkero – keksitty Helsingin olympialaisiin 1952 🍋'], 'Greippi vai karpalo?', ['greip', 'karpalo']],
  [/\bgini?\b|g ?& ?t|\bgt\b|tonic/, 0, ['Gin tonic – alun perin lääkettä malariaan 🍸', '{d}, raikas ja tyylikäs 🍸'], 'Kurkku vai sitruuna?', ['kurk', 'sitru']],
  [/siideri|sidukka|siidu|cider|golden cap|somersby|crowmoor/, 0, ['{d}, makea kuin 80-luvun disco 🍏'], 'Päärynä vai omena?', ['päärynä', 'omena']],
  [/glögi|glogi/, 0, ['Glögi – joulun virallinen juoma 🎄'], 'Rusinat ja mantelit mukaan?', ['kyllä', 'ei']],
  [/kuohu|skumppa|samppanja|shampanja|cava|prosecco|champagne/, 0, ['Kuplia! Juhla alkoi jo 🥂'], 'Mitä juhlitaan tänään?'],
  [/viini|wine|rosé|\brose\b/, 0, ['{d}, tyylikäs valinta 🍷'], 'Puna vai valko?', ['puna', 'valko']],
  [/mojito/, 0, ['Mojito – Hemingwayn suosikki, kuulemma 🍹'], 'Mikä on paras cocktail ikinä?'],
  [/cocktail|drinkki|sangria|colada|cosmo|daiquiri|martini|caipi|sex on|long island|russian|venäläinen/, 0, ['{d} – cocktailbaari olohuoneessa 🍹'], 'Mikä on paras cocktail ikinä?'],
  [/guinness/, 0, ['Guinness – Dublinista vuodesta 1759 🍺'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/sahti/, 0, ['Sahti – suomalaista olutta satojen vuosien takaa 🍺'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/tumma|stout|porter|dark|bock/, 0, ['{d}, tummaa kuin heavy-balladi 🤘'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/vehnä|vehna|weiss|weizen|wheat|hefe|blanche|witbier|hoegaarden/, 0, ['{d} – iso tuoppi, iso ilta 🍺'], 'Sitruunaviipale lasiin vai ei?', ['kyllä', 'ei']],
  [/\bipa\b|\bapa\b|pale ale|craft|pienpanimo/, 0, ['IPA – keksitty kestämään laivamatka Intiaan ⛵'], 'IPA vai lager, kumpi voittaa?', ['ipa', 'lager']],
  [/karhu/, 0, ['Karhu – vahva kuin nimensä 🐻'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/lapin kulta/, 0, ['Lapin Kulta, pohjoisen kultaa 🍺'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/olut|kalja|bisse|keppana|lager|pils|beer|keskari|kolmonen|nelonen|koff|olvi|sandels|karjala|heineken|carlsberg|corona|tuoppi|tölkki|tolkki|🍺|🍻/, 0, ['{d}, klassikko! 🍺', 'Olut – ihmiskunta on pannut sitä yli 5000 vuotta 🍺'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/jallu|jaloviina/, 0, ['Jallu – suomalainen klassikko vuodesta 1932 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/viski|whisk|bourbon|scotch/, 0, ['{d}, herrasmiehen valinta 🥃', 'Viski – gaeliksi "elämän vesi" 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/konjak|cognac|brandy|rommi|\brum\b|calvados|armagnac/, 0, ['{d}, jalo valinta 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/salmari|salmiak/, 0, ['Salmari – 90-luvun legenda 🖤', 'Salmari, rohkea valinta! 🖤'], 'Irvistys asteikolla 1–10?', 'num'],
  [/fisu|fisherman/, 0, ['Fisu – kurkku kiittää myöhemmin 🐟'], 'Irvistys asteikolla 1–10?', 'num'],
  [/jäger|jager/, 0, ['Jägermeister – 56 yrttiä, yksi kulaus 🦌'], 'Irvistys asteikolla 1–10?', 'num'],
  [/minttu|mint|pepe|vihreä|vihrea|absint/, 0, ['{d} – raikas henkäys juomapöytään 🌿'], 'Minttu vai salmari?', ['mint', 'salm']],
  [/sininen|blue|curacao|curaçao/, 0, ['{d} – puhdasta eurodancea 💙'], 'Mikä on paras 90-luvun muisto?'],
  [/kerros|b-?52|layer/, 0, ['{d} – taidetta lasissa 🎨'], 'Mikä on kaunein näkemäsi drinkki?'],
  [/kossu|koskenkorva|koskis/, 0, ['Kossu – Koskenkorvan kylästä vuodesta 1953 🌾'], 'Irvistys asteikolla 1–10?', 'num'],
  [/vodka|votka/, 0, ['Vodka – venäjäksi "pikku vesi" 💧'], 'Irvistys asteikolla 1–10?', 'num'],
  [/tequila|mezcal/, 0, ['Tequila – suola, lime ja rohkeus 🍋'], 'Suola ja lime, vai suoraan?', ['suola', 'suoraan']],
  [/viina|lime|limetti|sitruuna|kirkas/, 0, ['{d}, suomalainen sisu kädessä 💪'], 'Irvistys asteikolla 1–10?', 'num'],
  [/shot|shotti|huikka|paukku|ryyppy|snapsi|likööri|likoori|marja|mansikka|vadelma|karpalo|puolukka|kirsikka/, 0, ['{d} – lyhyt ja ytimekäs ⚡', '{d}, vitamiineja, melkein 🍓'], 'Irvistys asteikolla 1–10?', 'num'],
];
const GENQ = [['Kenelle omistat tämän kulauksen?'], ['Mikä on illan vaikein kysymys tähän mennessä?'], ['Kuka chatissa juo seuraavaksi?'], ['Arvosana tälle kysymykselle 1–10?', 'num'], ['Tiesitkö oikean vastauksen, mutta vastasit silti väärin?', ['kyl', 'en']], ['Mistä aiheesta pitäisi kysyä seuraavaksi?']];
const PICK_T = new Map(); // roskapostisuoja: sama katsoja enintään kerran 1,5 sekunnissa
const TIP_TXT = 'kirjoita chattiin !juoma ja juoman nimi, esim. !juoma lonkero';

/* ---------- visualisointi biisin tempon (BPM) mukaan ---------- */
const GBPM = { 'Pop': 115, 'Rock': 120, 'Hip hop': 92, 'R&B': 96, 'EDM': 128, 'Metal': 120, 'Heavy': 130, '2000-luvun hitit': 112, 'Hardstyle': 150, 'Hardcore': 170, 'Dubstep': 140, "90's dance": 130, 'Suomalainen iskelmä': 112, 'Suomirock 80–90': 124, 'Synthwave': 108, "80's disco": 120 };
// taajuusprofiili: [basso, keskiäänet, diskantti]
const GPROF = { 'Hardstyle': [1.3, .6, .7], 'Hardcore': [1.3, .7, .8], 'Dubstep': [1.4, .9, .5], 'EDM': [1.1, .7, .8], 'Hip hop': [1.2, .6, .5], 'R&B': [1, .7, .5], 'Metal': [.9, 1.1, .9], 'Heavy': [.8, 1.1, .9], 'Rock': [.8, 1, .8], 'Synthwave': [.9, .8, 1], "80's disco": [.9, .8, 1], "90's dance": [1, .8, .9] };
const V = { bpm: 100, prof: [1, .85, .8], t0: performance.now(), lvl: 0, on: 0, ed: 0, bars: new Float32Array(64) };
function visSong() {}
function visFrame(now) {
  requestAnimationFrame(visFrame); if (now - V.ed < VIS_MS) return; V.ed = now;
  const playing = V.on > 0;
  const vol = playing ? V.on : .18;
  V.lvl += (vol - V.lvl) * .08;
  const beatLen = 60000 / V.bpm, ph = (((now - V.t0) / beatLen) % 1 + 1) % 1, bar4 = ((Math.floor((now - V.t0) / beatLen) % 4) + 4) % 4;
  const kick = Math.exp(-ph * 7) * (bar4 === 0 ? 1.15 : 1), hat = Math.exp(-((ph + .5) % 1) * 14), snare = (bar4 % 2) ? Math.exp(-ph * 9) : 0;
  if (!syke((kick * V.lvl).toFixed(2), (playing ? kick : 0).toFixed(2))) { TC.a = [...TC.c1]; TC.b = [...TC.c2]; return; } // piilossa: teeman värit valmiiksi
  const c = $('vis'); if (!c || c.offsetParent === null) return;
  const w = c.clientWidth, h = c.clientHeight, dpr = devicePixelRatio || 1;
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const N = V.bars.length, t = now / 1000, [pb, pm, ph2] = V.prof;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1);
    const n1 = .5 + .5 * Math.sin(t * (1.3 + f * 3.1) + i * 1.7), n2 = .5 + .5 * Math.sin(t * (2.2 + f * 1.3) + i * .6);
    let v = pb * Math.exp(-f * 5) * (.35 + kick) + pm * Math.sin(Math.PI * Math.min(1, f * 1.4)) * (.25 + .45 * n1 + .35 * snare) + ph2 * f * (.15 + .6 * hat * n2);
    v = Math.min(1, v * .62) * V.lvl;
    V.bars[i] += (v - V.bars[i]) * (v > V.bars[i] ? .55 : .12);
  }
  // vinyylin ympärillä säteittäiset taajuuspalkit (syaani → violetti)
  const cx = w / 2, cy = h / 2, R = w * .2414 + 4, M = Math.min(w, h);
  TC.a = TC.a.map((v, i) => v + (TC.c1[i] - v) * .06); TC.b = TC.b.map((v, i) => v + (TC.c2[i] - v) * .06);
  const glow = g.createRadialGradient(cx, cy, R * .6, cx, cy, R * 1.9);
  glow.addColorStop(0, `rgba(${TC.a.map(Math.round)},${.16 * V.lvl + .04})`); glow.addColorStop(1, `rgba(${TC.b.map(Math.round)},0)`);
  g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.9, 0, 7); g.fill();
  const NB = N * 2; g.lineCap = 'round'; g.lineWidth = Math.max(2, (Math.PI * 2 * R) / NB * .5);
  for (let i = 0; i < NB; i++) {
    const v = V.bars[i < N ? i : 2 * N - 1 - i], a = i / NB * Math.PI * 2 - Math.PI / 2;
    const len = 5 + v * M * .19, k = .5 + .5 * Math.cos(a + Math.PI / 2), cc = TC.a.map((x, j) => Math.round(x * k + TC.b[j] * (1 - k)));
    g.strokeStyle = `rgba(${cc},${.55 + v * .45})`;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + len), cy + Math.sin(a) * (R + len)); g.stroke();
  }
}
requestAnimationFrame(visFrame);
