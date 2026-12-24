/* Biisivisa: 9-erikoiset.js – erikoiskierrokset (Ilari 2026-12-24: kaikki kierrokset eivät ole samanlaisia).
   Noin joka kolmas biisi on erikoinen, ei koskaan ensimmäinen eikä finaali, eikä sama laji kahdesti peräkkäin.
   Lajit tulevat mukaan itsestään sen mukaan, mitä biisin tiedoista voi kysyä:
     vuosi   Minä vuonna?       A–D ovat vuosia, biisin nimi kerrotaan vasta paljastuksessa
     lyhyt   Vain 5 sekuntia    biisi soi hetken kertosäkeen kohdalta ja on hiljaa äänestyksen loppuun
     tahti   Hidastettu / Pikakelaus   biisi soi 0,5- tai 1,5-kertaisella nopeudella (YouTuben setPlaybackRate)
     toinen  Sama esittäjä      vaihtoehdot ovat biisien nimiä, yksi on soivan biisin esittäjältä
   Kierroksen tila on S.eri (null = tavallinen kierros): { k, nimi, saanto, nopeus?, toinen? }. */
const LYHYT_S = 5, LYHYT_AIKA = 20; // soittoaika ja sen jälkeinen vastausaika (s); viivevara tulee päälle kuten muillakin kierroksilla
/* Vuosikysymys vain genreistä, joiden julkaisuvuodet on käyty läpi (2026-12-24). Suomi, iskelmä, Suomirock, Dubstep ja Synthwave eivät kelpaa:
   osassa vuosi on kokoelman tai uuden painoksen. Trance-, Hardstyle- ja Hardcore-vuosissa on uudelleenjulkaisuja, 303:lla vuotta ei ole. */
const VUOSIGENRET = new Set(['Pop', 'Rock', 'Hip hop', 'R&B', 'EDM', 'Metal', 'Heavy', '2000-luvun hitit', "90's dance", "80's disco"]);
const VUOSI_EI = new Set(['Sonique|Sky', 'Duke Dumont|Ocean Drive', 'Moon Ray|Comanchero', 'Cascada|Everytime We Touch', 'Nightcrawlers|Push The Feeling On', 'Robin S|Show Me Love', 'Los Del Río|Macarena', 'Paul van Dyk|For An Angel']
  .map(x => x.toLowerCase())); // julkaistu kahdesti tai vuosi epävarma
const vuosiOk = s => !!s.y && (isFilm(s) || VUOSIGENRET.has(s.g) && !VUOSI_EI.has((mainA(s.a) + '|' + s.t).toLowerCase()));

/* erikoisten paikat pelin alussa: aloitus arvotaan, sen jälkeen joka kolmas (5 biisin pelissä joka toinen) */
function eriSuunnitelma(total) {
  const vali = total <= 6 ? 2 : 3, l = new Set();
  for (let i = total <= 6 ? 1 : 1 + Math.floor(Math.random() * 2); i < total - 1; i += vali) l.add(i);
  return l;
}
function eriAlku() { S.eriPaikat = eriSuunnitelma(S.total); S.eriPussi = []; S.eriEd = ''; S.eriQi = -1; S.eri = null; }

const ERI = {
  vuosi: { ok: vuosiOk, tee: s => ({ nimi: 'Minä vuonna?', saanto: isFilm(s) ? (s.k === 's' ? 'Arvaa, minä vuonna sarja alkoi.' : 'Arvaa, minä vuonna elokuva ilmestyi.') : 'Arvaa, minä vuonna biisi julkaistiin.' }) },
  lyhyt: { ok: () => true, tee: () => ({ nimi: 'Vain 5 sekuntia', saanto: 'Biisi soi vain hetken.' }) },
  tahti: { ok: () => true, tee: () => Math.random() < .5 ? { nimi: 'Hidastettu', saanto: 'Biisi soi puolella nopeudella.', nopeus: .5 } : { nimi: 'Pikakelaus', saanto: 'Biisi soi 1,5-kertaisella nopeudella.', nopeus: 1.5 } },
  // konegenreissä esittäjän toinen biisi olisi pelkkää arpomista
  toinen: { ok: s => !isFilm(s) && !JomaEsittaja.kone(s.g) && toisetBiisit(s).length > 0, tee: s => ({ nimi: 'Sama esittäjä', saanto: 'Mikä toinen biisi on samalta esittäjältä?', toinen: rnd(toisetBiisit(s)) }) },
};
function eriValitse(s) { // kutsutaan joka biisillä; jos biisi vaihtuu kesken kierroksen, laji pysyy samana, kun se käy uudellekin
  const vanha = S.eri?.k; S.eri = null;
  if (!S.eriPaikat?.has(S.qi)) return;
  let k = S.eriQi === S.qi && vanha && ERI[vanha].ok(s) ? vanha : '';
  if (!k) {
    const kay = x => x !== S.eriEd && ERI[x].ok(s);
    if (!S.eriPussi.some(kay)) S.eriPussi = shuffle(Object.keys(ERI));
    k = S.eriPussi.find(kay); if (!k) return;
    S.eriPussi.splice(S.eriPussi.indexOf(k), 1);
  }
  S.eriQi = S.qi; S.eri = { k, ...ERI[k].tee(s) };
}
const eriKuluu = () => { if (S.eri) S.eriEd = S.eri.k; }; // kierros pelattiin: seuraava erikoinen on eri lajia
const onLyhyt = () => S.eri?.k === 'lyhyt';

/* vaihtoehdot: [oikea, kaikki neljä järjestyksessä] tai null = tavalliset vaihtoehdot */
function eriVaihtoehdot(s) {
  if (S.eri?.k === 'vuosi') { const l = vuodet(s).map(String); return [String(s.y), l]; }
  if (S.eri?.k === 'toinen') { const oikea = S.eri.toinen.t, v = toinenVaarat(s, S.eri.toinen); return v.length === 3 ? [oikea, shuffle([oikea, ...v])] : null; }
  return null;
}
/* Neljä vuotta pienimmästä suurimpaan. Väli 3–6 vuotta (kapeissa genreissä 2–3), oikean paikka arvotaan, ja kaikki mahtuvat genren vuosiin,
   joten yksikään vuosi ei erotu mahdottomana. */
function vuodet(s) {
  const L = SONGS.filter(o => o.g === s.g && o.y).map(o => o.y), a = Math.min(...L), b = Math.min(Math.max(...L), new Date().getFullYear());
  const kapea = b - a < 20, lo = kapea ? 2 : 3, hi = kapea ? 3 : 6;
  for (let k = 0; k < 400; k++) {
    const vali = Array.from({ length: 3 }, () => lo + Math.floor(Math.random() * (hi - lo + 1))), p = Math.floor(Math.random() * 4);
    let y = s.y; for (let i = 0; i < p; i++) y -= vali[i];
    const l = [y]; for (const v of vali) l.push(l.at(-1) + v);
    if (l[0] >= a && l[3] <= b || k > 300 && l[3] <= new Date().getFullYear()) return l;
  }
  return [s.y - 9, s.y - 6, s.y - 3, s.y];
}
/* Sama esittäjä: oikea on toinen biisi pelin omasta listasta, väärät saman genren ja aikakauden biisejä muilta. */
function toisetBiisit(s) { const A = nz(mainA(s.a)), T = nz(s.t); return A ? SONGS.filter(o => !o.n && nz(mainA(o.a)) === A && !nearT(o.t, T)) : []; }
function toinenVaarat(s, oikea) {
  const omat = dix().get(nz(mainA(s.a)))?.ts, O = nz(oikea.t), on = onBy(s), out = [], esit = [];
  const ok = o => { const t = nz(o.t); return !o.n && t && t !== O && t !== nz(s.t) && !omat?.has(t) && !onSong(o.a, on) && !JomaEsittaja.sama(o.a, s.a) && !out.some(x => nz(x) === t) && !esit.some(a => JomaEsittaja.sama(a, o.a)); };
  const w = v => o => o.g === oikea.g && !!o.fi === !!s.fi ? Math.exp(-Math.abs((o.y || v) - v) / 6) : 0;
  while (out.length < 3) {
    const o = wpick(SONGS, x => { const p = w(oikea.y || s.y || 2000)(x); return p && ok(x) ? p : 0; }) || wpick(SONGS, x => !!x.fi === !!s.fi && ok(x) ? 1 : 0);
    if (!o) break; out.push(o.t); esit.push(o.a);
  }
  return out;
}
/* kysymyksen teksti kaikissa vaiheissa; oletus on tavallisen biisikysymyksen teksti */
function kysymys(oletus, esittaja = 'Kuka esittää?') {
  const s = S.song;
  if (S.eri?.k === 'vuosi') return isFilm(s) ? (s.k === 's' ? 'Minä vuonna sarja alkoi?' : 'Minä vuonna elokuva ilmestyi?') : 'Minä vuonna julkaistu?';
  if (S.eri?.k === 'toinen') return 'Mikä on samalta esittäjältä?';
  return isFilm(s) ? filmQ(s) : isArt() ? esittaja : oletus;
}
function eriPaljastus() { // [otsikko, selite] tai null
  const s = S.song, soi = isFilm(s) ? s.n + ' · ' + filmSong(s) : disp(s);
  if (S.eri?.k === 'vuosi') return [String(s.y), soi];
  if (S.eri?.k === 'toinen') return [S.eri.toinen.t, 'Soi: ' + soi];
  return null;
}

/* soitto: nopeus palautetaan aina ennen uutta biisiä ja paljastuksessa */
function soittonopeus(r = 1) { try { if (player?.setPlaybackRate && (player.getPlaybackRate?.() ?? 0) !== r) player.setPlaybackRate(r); } catch {} }
function eriAlkukohta() { // mistä kohdasta 5 sekuntia soi: biisin kertosäkeen seutu, tunnareissa alkupuoli
  if (!onLyhyt()) return 0;
  const d = player?.getDuration?.() || 0; return d < 30 ? 0 : Math.round(d * (isFilm(S.song) ? .3 : .55));
}
function lyhytSeis() { // 5 s täynnä: vaihtoehdot tulevat esiin samaan tapaan kuin muulloinkin, mutta biisi hiljenee
  showOpts(); S.phase = 'fade'; drawLong(); $('stopBtn').classList.add('hidden'); $('skipBtn').classList.add('invis'); $('idleBtn').textContent = 'Odota…'; $('vinyl').classList.remove('spin');
  $('heard').innerHTML = fmt(S.listened) + '<br>kuunneltu';
  fade(player?.getVolume?.() ?? 100, 0, .3, () => { try { if (S.phase !== 'reveal') player.pauseVideo(); } catch {} });
  vote(Math.max(VOTE_S, LYHYT_AIKA), 'Biisi ei soi enää. Vastaa a, b, c tai d.');
}
