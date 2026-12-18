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
  [/sininen|blue|curacao|curaçao/, 0, ['{d} – puhdasta eurodancea 💙'], 'Mikä on paras 90-luvun dance-biisi?'],
  [/kerros|b-?52|layer/, 0, ['{d} – taidetta lasissa 🎨'], 'Mikä on paras 90-luvun dance-biisi?'],
  [/kossu|koskenkorva|koskis/, 0, ['Kossu – Koskenkorvan kylästä vuodesta 1953 🌾'], 'Irvistys asteikolla 1–10?', 'num'],
  [/vodka|votka/, 0, ['Vodka – venäjäksi "pikku vesi" 💧'], 'Irvistys asteikolla 1–10?', 'num'],
  [/tequila|mezcal/, 0, ['Tequila – suola, lime ja rohkeus 🍋'], 'Suola ja lime, vai suoraan?', ['suola', 'suoraan']],
  [/viina|lime|limetti|sitruuna|kirkas/, 0, ['{d}, suomalainen sisu kädessä 💪'], 'Irvistys asteikolla 1–10?', 'num'],
  [/shot|shotti|huikka|paukku|ryyppy|snapsi|likööri|likoori|marja|mansikka|vadelma|karpalo|puolukka|kirsikka/, 0, ['{d} – lyhyt ja ytimekäs ⚡', '{d}, vitamiineja, melkein 🍓'], 'Irvistys asteikolla 1–10?', 'num'],
];
const GENQ = [['Kenelle omistat tämän kulauksen?'], ['Mikä on illan paras biisi tähän mennessä?'], ['Kuka chatissa juo seuraavaksi?'], ['Arvosana tälle biisille 1–10?', 'num'], ['Tiesitkö biisin, mutta vastasit silti väärin?', ['kyl', 'en']], ['Mikä biisi pitää soittaa seuraavaksi?']];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const dkFind = d => d ? DK.find(e => e[0].test(String(d).toLowerCase())) : null;
const dkOf = p => (!p.auto && dkFind(p.drinkName)) || dkFind(p.drink?.[1]); // kirjoitettu nimi ensin, sitten kuvan nimi
// !juoma-valinnat: muistissa (JuomaChat) + selaimessa kanavakohtaisesti 16 h, avaimena Twitchin pysyvä käyttäjä-id
function loadPicks() {
  const c = chanDb(db()).picks || {}, now = Date.now(), m = new Map(); drinkChoices.clear();
  for (const [id, p] of Object.entries(c)) if (p && p.d && now - p.t < 16 * 3600e3) { const x = BiisiSeats.matchDrink(p.d); drinkChoices.accept(id, '!juoma ' + p.d); m.set(id, { n: p.n, d: p.d, id: x.id, file: x.file, t: p.t }); }
  return m;
}
const PICK_T = new Map(); // roskapostisuoja: sama katsoja enintään kerran 1,5 sekunnissa
function drinkCmd(id, name, rest) {
  if (!PREFS.own) return; // asetus pois: komento kuitataan hiljaa, ei vaikuta mihinkään
  const now = Date.now(); if (now - (PICK_T.get(id) || 0) < 1500) return; PICK_T.set(id, now);
  rest = rest.replace(/\s+/g, ' ').trim(); S.picks ??= new Map();
  if (!rest) { const p = S.picks.get(id); return pickChip(p ? p.file : null, name, p ? `juomasi on ${p.d} · !juoma pois palauttaa automaattisen` : 'kirjoita !juoma ja juoman nimi, esim. !juoma lonkero'); }
  const x = db(), c = chanDb(x); c.picks ??= {};
  if (/^(?:pois|reset|auto)$/i.test(rest)) { drinkChoices.accept(id, '!juoma pois'); S.picks.delete(id); delete c.picks[id]; dbSave(x); return pickChip(null, name, 'oma juoma poistettu, peli valitsee juoman'); }
  drinkChoices.accept(id, '!juoma ' + rest);
  const m = BiisiSeats.matchDrink(rest), d = cap1(m.name);
  const P = { n: name, d, id: m.id, file: m.file, t: now };
  S.picks.set(id, P); c.picks[id] = P; dbSave(x); S.said?.delete(String(id).toLowerCase());
  if (Bar.visible() && !Bar.isPreview()) Bar.setDrink(id, d);
  pickChip(m.file, name, d + (m.reason === 'fallback' ? ' · tuntematon juoma, saat vesilasin 💧' : ''));
}
function setHostDrink(v) { // asetuksista: juontajan oma juoma (tyhjä = peli valitsee)
  v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 40); S.picks ??= new Map();
  const x = db(), c = chanDb(x); c.picks ??= {};
  if (!v) { drinkChoices.accept('__host', '!juoma pois'); S.picks.delete('__host'); delete c.picks.__host; }
  else { drinkChoices.accept('__host', '!juoma ' + v); const m = BiisiSeats.matchDrink(v); const P = { n: hostName(), d: cap1(m.name), id: m.id, file: m.file, t: Date.now() }; S.picks.set('__host', P); c.picks.__host = P; }
  dbSave(x);
}
function pickChip(file, name, text) { // kuva tulee aina tunnistuksen tiedostonimestä, ei koskaan chatin tekstistä
  let box = $('picks'); if (!box) { box = document.createElement('div'); box.id = 'picks'; document.body.append(box); }
  const inBar = Bar.visible(), tv = $('barTv').getBoundingClientRect(); box.dataset.at = inBar ? 'bar' : $('setup').classList.contains('hidden') ? 'game' : 'setup';
  if (inBar) box.style.setProperty('--pk-top', Math.round(tv.height ? tv.bottom + 14 : 24) + 'px');
  const el = document.createElement('div'); el.className = 'pick';
  if (file) { const im = new Image(); im.alt = ''; im.src = 'baari/' + file + '.webp'; el.append(im); } else { const s = document.createElement('span'); s.className = 'pk-ic'; s.innerHTML = ic('glass'); el.append(s); }
  const tx = document.createElement('div'), b = document.createElement('b'); b.textContent = name; tx.append(b, ' · ' + text); el.append(tx);
  box.prepend(el); while (box.children.length > 3) box.lastElementChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 6000);
}
// erikoismaininnat: enintään yksi per pöytä, ensin oman juomansa kertoneet; kysymys harvoin, enintään yksi kierroksessa
function markSaid(p) { S.said.add(p.id); const st = S.dk?.get(p.u); if (st) { st.said = true; Bar.repaint(p.u); } }
function planSays() {
  if (!Bar.visible() || Bar.isPreview() || !['drinkers', 'drinkwarn', 'drinking'].includes(S.phase)) return;
  S.said ??= new Set(); S.qUsed ??= new Set(); S.sayFor = new Map();
  const dname = p => p.auto ? p.drinkName : cap1(p.drinkName);
  for (const tb of Bar.tables()) {
    const fresh = tb.filter(p => !S.said.has(p.id)), picked = fresh.filter(p => !p.auto);
    let p = null, line = '';
    if (picked.length && Math.random() < .85) { p = rnd(picked); const e = dkOf(p); line = p.unknown ? '{d}? Peli ei tunne tätä, joten lasissa on vettä 💧' : e ? rnd(e[2]) : '{d} – hyvä valinta! 🍻'; }
    else if (fresh.length && Math.random() < .35) { p = rnd(fresh); const e = dkFind(p.drink?.[1]); line = e ? rnd(e[2]) : ''; if (!line) p = null; }
    if (p) S.sayFor.set(p.id, { p, line: line.replaceAll('{d}', dname(p)) });
  }
  const canAsk = window.__ask ?? (S.qi - (S.lastAsk ?? -9) >= 2 && Math.random() < .3);
  if (canAsk) {
    const all = Bar.people().filter(x => !x.host), ment = [...S.sayFor.values()].map(v => v.p).filter(x => !x.host && !x.auto);
    const target = ment.length ? rnd(ment) : all.length ? rnd(all) : null;
    if (target) {
      const e = S.sayFor.has(target.id) ? dkOf(target) : null;
      const own = e && e[3] && !S.qUsed.has(e[3]) ? [e[3], e[4]] : null, gen = GENQ.filter(x => !S.qUsed.has(x[0]));
      const q = own || (gen.length ? rnd(gen) : null);
      if (q) {
        S.lastAsk = S.qi; S.qUsed.add(q[0]);
        S.ask = { u: target.u, id: target.id, name: target.name, q: q[0], o: q[1], line: S.sayFor.get(target.id)?.line || '', done: false };
        S.sayFor.delete(target.id); markSaid(target); Bar.focus(target.u);
        if (isTest() && target.u.startsWith('b_')) later(() => {
          if (S.ask?.u !== target.u) return;
          const o = q[1], a = o === 'num' ? String(1 + Math.floor(Math.random() * 10)) : Array.isArray(o) ? rnd(o) + (Math.random() < .5 ? '!' : ', ehdottomasti') : rnd(['Mirjalle!', 'Ei ollut mun päivä', 'Kari seuraavaksi', 'Darude – Sandstorm', 'Hyvä kysymys']);
          onChat(target.u, target.name, '!vastaa ' + a);
        }, 3500 + Math.random() * 4000);
      }
    }
  }
  for (const v of S.sayFor.values()) markSaid(v.p);
  showSay(); if (S.sayFor.size || S.ask) sfx('tick');
}
function showSay() { // näkyvän pöydän maininta + kierroksen kysymys samassa kortissa
  const box = $('pubSay'); if (!box || !Bar.visible() || Bar.isPreview()) return;
  const m = Bar.current().map(p => S.sayFor?.get(p.id)).find(Boolean), A2 = S.ask;
  const key = (m ? m.p.id : '') + '|' + (A2 ? A2.u + (A2.done ? 1 : 0) : '');
  if (box.dataset.k === key) return; box.dataset.k = key;
  const sec = (cls, head, line) => { const d = document.createElement('div'); d.className = 'sec ' + cls; const s = document.createElement('small'); s.textContent = head; const t = document.createElement('div'); t.className = 'say'; t.textContent = line; d.append(s, t); return d; };
  const parts = [];
  if (m) parts.push(sec('m', 'Erikoismaininta · ' + m.p.name, m.line));
  if (A2) {
    const d = sec('q', 'Kysymys · @' + A2.name, (A2.line ? A2.line + ' ' : '') + A2.q);
    if (!A2.done) { const h = document.createElement('span'); h.className = 'hint'; const b = document.createElement('b'); b.textContent = '!vastaa'; h.append(A2.name + ', vastaa chattiin: ', b, ' ja vastauksesi'); d.append(h); }
    else { const an = document.createElement('div'); an.className = 'ans'; const b = document.createElement('b'); b.textContent = A2.name + ':'; an.append(b, ' ' + A2.v); const r = document.createElement('div'); r.className = 'rep'; r.textContent = A2.r; d.append(an, r); d.querySelector('.say').style.fontSize = '15px'; }
    parts.push(d);
  }
  box.replaceChildren(...parts); box.className = parts.length ? '' : 'hidden';
  if (parts.length) try { box.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch {}
}
function askAnswer(u, name, v) {
  const A2 = S.ask;
  if (!A2 || !Bar.visible()) return;
  if (u !== A2.u) { if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone'].includes(S.phase)) feed(name, '!vastaa ' + v.slice(0, 60), `Kysymys oli osoitettu: ${A2.name} 😉`); return; }
  if (A2.done) return; A2.done = true;
  v = v.replace(/\s+/g, ' ').trim().slice(0, 80);
  const lv = v.toLowerCase(); let r = '';
  if (A2.o === 'num') { const mm = lv.match(/\d+/); const n = mm ? +mm[0] : NaN;
    r = isNaN(n) ? `Ei numeroa, mutta hyvä vastaus, ${name}!` : n > 10 ? `${n}/10? Asteikko ylittyi, ${name}! 😂` : n <= 3 ? `Vain ${n}/10? ${name} on kova kuin kivi 💪` : n <= 7 ? `${n}/10, kunnon suoritus, ${name}!` : `${n}/10! Se oli tunteella, ${name} 😵`; }
  else if (Array.isArray(A2.o)) { const hit = A2.o.filter(o => lv.includes(o));
    r = hit.length === 1 ? rnd([`Selvä valinta, ${name}! 👏`, `Hyvä valinta, ${name}. Chat, oletteko samaa mieltä?`, `Kirjattu illan pöytäkirjaan, ${name}.`]) : hit.length > 1 ? `Molemmat? Diplomaatti, ${name}! 😄` : `Yllättävä vastaus, ${name}! Peli arvostaa.`; }
  else r = rnd([`Hyvä vastaus, ${name}! 👏`, `Kirjattu, ${name}. Peli muistaa tämän.`, `${name} vastasi. Chat, oletteko samaa mieltä?`, `Rehellinen vastaus, ${name}. Arvostetaan.`]);
  A2.v = v; A2.r = r; Bar.focus(A2.u); showSay(); sfx('ok');
  (S.answers ??= []).push({ name, q: A2.q, v });
}
