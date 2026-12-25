/* Wiki-visa: 4b-tauot.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- kerätyt huikat, yhteiset juomatauot, chat vastaan juontaja ja aikainen eteneminen (joulukuu 2026) ----------
   Väärästä vastauksesta kertyy huikka, ja ne juodaan yhdessä tauoilla (malli: Labyrintti ja Hinta oikein). Muuten peli jatkuu suoraan seuraavaan kysymykseen.
   Kaksi oikein putkeen pyyhkii yhden kerätyn huikan pois. Tauot: 5 kysymystä = 1, 10 = 2, 15 ja 20 = 3, viimeinen aina pelin lopussa. */
const tauot = () => { const n = S.total, k = n >= 15 ? 3 : n >= 10 ? 2 : 1; return Array.from({ length: k }, (_, i) => Math.round(n * (i + 1) / k) - 1); };
const onTauko = () => tauot().includes(S.qi);
const viimeinen = () => S.qi + 1 >= S.total;
function nollaaTauot() { S.owe = new Map(); S.putki = new Map(); S.bonukset = []; S.mukana = new Map(); S.pelaajat = new Map(); S.hostMiss = 0; S.lisa = null; window.JomaVastakkain?.alku(S.channel || 'Juontaja'); }
function huikka(u, name, n, id) { const o = S.owe.get(u) || { u, id: id || u, n: 0 }; o.n += n; o.name = name; if (id) o.id = id; S.owe.set(u, o); }
// Kierroksen tulos talteen: D = { wrong: [{u, name}], host, hostNone, bonus, final }. Juomat kirjataan tilastoihin vasta tauolla.
function kerays(D) {
  const hn = mul(D.final), kpl = D.final ? 2 : 1, vaarin = new Set(D.wrong.map(w => w.u)); D.pyyhitty = [];
  D.wrong.forEach(w => { huikka(w.u, w.name, kpl, S.votes.get(w.u)?.id || w.id); S.putki.set(w.u, 0); });
  if (D.host) { huikka('__host', hostName(), hn); S.putki.set('__host', 0); } D.hostN = D.host ? hn : 0;
  const osui = [...S.votes].filter(([u]) => !vaarin.has(u)).map(([u, v]) => [u, v.name]); if (!D.host && S.host != null && !S.race) osui.push(['__host', hostName()]);
  for (const [u, name] of osui) { const p = (S.putki.get(u) || 0) + 1, o = S.owe.get(u); S.putki.set(u, p % 2); if (p === 2 && o?.n > 0) { o.n--; D.pyyhitty.push(name); } }
  if (D.bonus) S.bonukset.push({ win: D.bonus, names: D.wrong.map(w => w.name) }); // arvotaan näyttävästi tauolla
  return D;
}
const nimiLista = (a, k = 3) => a.slice(0, k).map(n => `<b>${esc(n)}</b>`).join(', ') + (a.length > k ? ` ja ${a.length - k} ${a.length - k === 1 ? 'muu' : 'muuta'}` : '');
function kerattyHtml(allOk) { // paljastukseen: kuka keräsi huikan
  const D = S.drinkers, a = D.wrong.map(w => w.name); if (D.host) a.unshift(hostName() + (D.hostN > (D.final ? 2 : 1) ? ' ×' + D.hostN : ''));
  const p = D.pyyhitty || [];
  return (a.length ? `<div class="kera">${D.final ? 'Kaksi huikkaa' : 'Huikan'} ${a.length > 1 ? 'keräävät' : 'kerää'} ${nimiLista(a)}${D.bonus ? ' · bonushuikka arvotaan tauolla' : ''}</div>` : `<div class="kera ok">${S.votes.size ? allOk + ' ' : ''}Kukaan ei kerää huikkaa.</div>`)
    + (p.length ? `<div class="kera ok">Kaksi oikein putkeen, huikka pois: ${nimiLista(p)}</div>` : '');
}
function taukoTulossa() { // onko tällä tauolla juojia
  if (!onTauko()) return false; if ([...S.owe.values()].some(o => o.n > 0)) return true;
  const h = viimeinen() ? window.JomaVastakkain?.havisi() : null; return h === 'juontaja' || h === 'chat' && S.pelaajat.size > 0;
}
function jatka(sec) { const t = taukoTulossa(); wait(sec, t ? toTable : () => next(), t ? 'Juomatauko' : nextLbl()); }
// Tauon juojat: kerätyt huikat, viimeisellä tauolla lisäksi ottelun häviäjäpuolen yksi huikka
function taukoJuojat() {
  const V = window.JomaVastakkain, h = viimeinen() ? V?.havisi() : null; S.lisa = null;
  if (h === 'juontaja') huikka('__host', hostName(), 1); else if (h === 'chat') S.pelaajat.forEach(p => huikka(p.u, p.name, 1, p.id));
  if (h) { const t = V.tilanne(); S.lisa = `${h === 'chat' ? `Juontaja voitti chatin ${t.juontaja}–${t.chat}: chat` : `Chat voitti juontajan ${t.chat}–${t.juontaja}: juontaja`} ottaa yhden lisää`; }
  const list = [...S.owe.values()].filter(o => o.n > 0).sort((a, b) => (b.u === '__host') - (a.u === '__host') || b.n - a.n); S.owe = new Map();
  // bonus arvotaan vain pöydässä istuville: voittaja on voinut pyyhkiä huikkansa pois kahdella oikealla, eikä kukaan saisi bonusta
  if (list.length) { const poyta = new Set(list.map(o => o.name)); S.bonukset = S.bonukset.map(b => { const names = b.names.filter(n => poyta.has(n)); return { names, win: names.includes(b.win) ? b.win : shuffle(names)[0] }; }).filter(b => b.win); }
  record(list.map(o => ({ name: o.name, p: 0, d: o.n, a: 0, c: 0 })));
  const hn = list.find(o => o.u === '__host')?.n || 0;
  S.drinkers = { wrong: list.filter(o => o.u !== '__host'), host: hn > 0, hostN: hn, hostNone: false, bonus: null, final: hn > 1 }; // final: Omaquun hahmo etenee kaksi askelta, jos huikkoja on useampi
  return list;
}
function bonusArvonnat(done) { // tauon bonushuikat yksi kerrallaan: arvonta pyörii, voittajan kylttiin tulee huikka lisää
  const B = S.bonukset.shift(); if (!B) return done();
  roulette(B.names, B.win, () => { const p = Bar.people().find(x => x.name === B.win && !x.host); if (p) { p.n = (p.n || 0) + 1; Bar.repaint(p.u); record([{ name: B.win, p: 0, d: 1, a: 0 }]); } later(() => bonusArvonnat(done), 1200); });
}

/* chat vastaan juontaja: piste sille, joka osui. Järjestyksessä, luvuissa ja väitteissä piste sille, joka oli lähempänä (tasan = molemmille). */
const ottelu = (chat, juontaja) => window.JomaVastakkain?.kierros({ chat, juontaja });
const otteluPisteet = (c, h, raja) => ottelu(c == null ? null : h == null ? c >= raja : c >= h && c >= raja, h == null ? null : c == null ? h >= raja : h >= c && h >= raja);
function chatJarjestys(lista) { // chatin yhteinen järjestys: kirjainten keskimääräinen paikka
  if (!lista.length) return null; const s = c => lista.reduce((n, o) => n + o.indexOf(c), 0); return [...'abcd'].sort((a, b) => s(a) - s(b)).join('');
}
function otteluRivi() { // loppuruudun yksi rivi
  const t = window.JomaVastakkain?.tilanne(); if (!t || !(t.chat + t.juontaja)) return '';
  return `<div class="ottelu">Chat <b>${t.chat}</b> – <b>${t.juontaja}</b> ${esc(t.nimi)} · ${t.chat === t.juontaja ? 'tasapeli' : t.chat > t.juontaja ? 'chat voitti' : 'juontaja voitti'}</div>`;
}

/* Aikainen eteneminen: kun kaikki mukana olevat katsojat ja juontaja ovat vastanneet, vastausaikaa ei istuta loppuun.
   Mukana = vastannut jompaankumpaan kahdesta edellisestä kysymyksestä. Ennen sulkemista vaihtoehdot ovat ehtineet näkyä kokonaan myös viiveellä katsoville. */
const KAIKKI_S = 2, SULJE_S = 6;
function kirjaaMukana() {
  S.votes.forEach((v, u) => { S.mukana.set(u, -1); S.pelaajat.set(u, { u, id: v.id, name: v.name }); });
  S.mukana.forEach((m, u) => S.mukana.set(u, m + 1)); S.hostMiss = S.host != null || S.hostGuess ? 0 : S.hostMiss + 1;
}
const vastannut = u => { const v = S.votes.get(u); return !!v && (S.q.kind !== 'free' || v.ok); };
const hostValmis = () => S.host != null || S.hostMiss >= 2 || !!rushOver();
function kaikkiVastanneet() {
  if (!S.readAt || performance.now() - S.readAt < (JomaVaihto.KESTO + streamDelay()) * 1000 || !hostValmis()) return false;
  const m = [...S.mukana].filter(([, n]) => n < 2); return m.length > 1 && m.every(([u]) => vastannut(u));
}

/* Nirmon repliikit kilpajuoksuun: maaliin pääsy on nyt juontajan huikka. 7-nirmo.js valitsee raceLose-listan, kun juontaja kerää huikan. */
Object.assign(globalThis.NIRMO_DATA.lines, {
  raceLose: ['Maalissa ollaan! Chat suunnisti perille, ja juontaja maksaa huikan.', 'Kohde löytyi! Juontaja, sulle kertyi juuri huikka.', 'Perille päästiin kuin poro kotipihaan. Lasku menee juontajalle.', 'Maali! Chat osaa lukea karttaa, ja juontaja osaa kohta nostaa lasia.', 'Hienosti kuljettu, chat! Juontajan huikkatili kasvoi yhdellä.'],
  raceWin: ['Eksyttiin! Juontaja selvisi, ja kartta menee takkaan.', 'Maali jäi näkemättä. Chat valitsi maisemareitin.', 'Ei päästy perille. Viimeinen risteys jakoi porukan.', 'Harhaan mentiin kuin lumimyrskyssä. Juontaja hymyilee.', 'Kohde karkasi! Mä epäilen viimeistä käännöstä.'] });
