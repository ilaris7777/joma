/* Biisivisa: 8-elokuvat.js – Elokuvat ja Sarjat -genre (Ilari 2026-12-22).
   Tunnusmusiikki soi, arvataan elokuva tai sarja. Esittäjä ja biisi kerrotaan vasta paljastuksessa.
   Data: data/biisit/elokuvat.js (koottu tyokalut/elokuvat/rakenna.py:llä). Teoksella on kenttä n, muilla biiseillä ei. */
const FILM = 'Elokuvat ja Sarjat';
const isFilm = s => !!s?.n;
const filmQ = s => s.k === 's' ? 'Mistä sarjasta?' : 'Mistä elokuvasta?';
const filmSong = s => s.t + (s.a ? ' – ' + s.a : '');
// Pelin järjestys: pelaamattomat ensin, tunnetuimmat 300 elokuvaa kaksi kertaa todennäköisemmin kuin harvinaisemmat (p 2),
// ja enintään yksi biisi, jossa teoksen nimi lauletaan (h), peliä kohden.
function filmQueue(list, played, total) {
  const draw = l => l.map(s => [Math.random() ** (s.p === 2 ? 2 : 1), s]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const ok = list.filter(s => !BAD.has(s.id)), q = [...draw(ok.filter(s => !played.has(s.id))), ...draw(ok.filter(s => played.has(s.id)))];
  const eka = [], loput = []; let h = 0;
  for (const s of q) { if (eka.length < total && !(s.h && h)) { eka.push(s); if (s.h) h++; } else loput.push(s); }
  return [...eka, ...loput.filter(s => !s.h), ...loput.filter(s => s.h)];
}
// Kolme harhautusta samaa lajia (elokuva/sarja): lajityyppi, aikakausi, tunnettuus ja sama säveltäjä ratkaisevat.
const FR_OK = new Set(['bond', 'ff']); // näillä on joka osassa oma tunnuskappale, joten osat voivat olla vastakkain
const filmFr = s => s.c?.includes('b') ? 'bond' : s.fr || '';
function filmSame(a, b) { // sama musiikki soi molemmissa: vaihtoehto olisi myös oikein
  return a.id === b.id || (a.t && b.t && nz(a.t) === nz(b.t) && nz(a.a) === nz(b.a)) || (globalThis.ELOKUVA_SAMA || []).some(([x, y]) => (a.n === x && b.n === y) || (a.n === y && b.n === x));
}
function filmDecoys(s) {
  const fr = filmFr(s), out = [];
  const kot = s.kot ? (globalThis.ELOKUVA_KOT?.[s.k] || []).map(([n, y]) => ({ n, y, k: s.k, c: '', kot: 1 })) : [];
  const all = [...SONGS.filter(o => o.n && o.k === s.k && nz(o.n) !== nz(s.n) && !filmSame(o, s)), ...kot];
  const ok = o => { const f = filmFr(o);
    if (!!o.kot !== !!s.kot) return false;                          // kotimaisen seassa vain kotimaisia
    if (f === 'bond' && fr !== 'bond') return false;                // Bond vain Bondin rinnalla: 007-nimi ei erotu joukosta
    if (f && f === fr && !FR_OK.has(f)) return false;               // saman sarjan toinen osa olisi epäselvä
    return !out.some(p => nz(p.n) === nz(o.n) || (f && f === filmFr(p) && !FR_OK.has(f))); };
  const w = o => { if (!ok(o)) return 0;
    if (s.kot) return Math.exp(-Math.abs(o.y - s.y) / 15);
    if (fr === 'bond') return filmFr(o) === 'bond' ? Math.exp(-Math.abs(o.y - s.y) / 15) : 0;
    const yht = [...s.c].filter(c => o.c.includes(c)).length; if (!yht) return 0;
    let v = (yht / Math.sqrt(s.c.length * o.c.length)) ** 2 * Math.exp(-Math.abs(o.y - s.y) / 7);
    if (o.p === 2) v *= .6;
    if (o.a && nz(o.a) === nz(s.a)) v *= 2.5;
    if (fr && filmFr(o) === fr) v *= 6;
    return v; };
  for (let i = 0; i < 3; i++) { const o = wpick(all, w) || wpick(all, o => ok(o) ? Math.exp(-Math.abs(o.y - s.y) / 10) : 0); if (!o) break; out.push(o); }
  return out.map(o => o.n);
}
// Lyhyt tunnari alkaa alusta, kun se loppuu kesken äänestyksen, laskennan tai juomisen.
function filmLoop() {
  if (!isFilm(S.song) || ['setup', 'intro', 'countdown', 'listen', 'out', 'end', 'loop'].includes(S.phase)) return;
  try { player.seekTo(0, true); player.playVideo(); } catch {}
}
// Genren valinta: "Vain esittäjä" ei koske tätä genreä, joten valinta piilotetaan.
function filmSetup(g) { $('modePick').classList.toggle('hidden', g === FILM); }
filmSetup(S.genre);
window.FilmValmis = true;
