/* Ristinollaturnaus: turnaus selaimen muistissa (RistiMuisti), jotta F5 tai selaimen kaatuminen ei hävitä sitä.
   Tallennus jokaisen siirron, ilmoittautumisen ja vaiheen vaihdon jälkeen. Sivun päivitys (F5) jatkaa itsestään;
   muuten alkuruudussa on Jatka-nappi 3 tunnin ajan. Kesken jäänyt juomapöytä tai veikkaus palaa kaavioon. */
window.RistiMuisti = R => {
  'use strict';
  const KEY = 'ristinolla_kesken', AIKA = 3 * 3600e3, { S } = R, lista = m => [...m.entries()], viite = m => m ? [m.r, m.i] : null;
  let auki = false; // tallennetaan vasta, kun uusi tai jatkettu turnaus on tässä ikkunassa käynnissä
  function talteen() {
    if (S.phase === 'connect') return; if (S.phase === 'lobby' && !S.order.length && !auki) return; auki = true;
    if (S.phase === 'lobby' && !S.order.length || S.phase === 'end' && !S.jono.size) return pois();
    const o = { v: 1, t: Date.now(), ch: S.channel, vaihe: S.phase, players: lista(S.players), order: S.order, rounds: S.rounds, cur: viite(S.cur), toka: viite(S.toka), bets: lista(S.bets), bets2: lista(S.bets2), betPair: S.betPair, betPair2: S.betPair2,
      edVeikkaajat: S.edVeikkaajat && [...S.edVeikkaajat], drinks: S.drinks, betStats: lista(S.betStats), osumat: lista(S.osumat), game: S.game, matchNo: S.matchNo, lohko: S.lohko, saanto: S.saanto, jono: lista(S.jono), pelit: ['play', 'won'].includes(S.phase) ? R.O().talteen() : null };
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {}
  }
  const pois = () => { try { localStorage.removeItem(KEY); } catch {} };
  function lue() { try { const o = JSON.parse(localStorage.getItem(KEY)); return o?.v === 1 && o.ch && Date.now() - o.t < AIKA ? o : null; } catch { return null; } }
  function palauta(o) {
    auki = true; for (const k of ['players', 'bets', 'bets2', 'betStats', 'osumat', 'jono']) S[k] = new Map(o[k] || []);
    for (const k of ['order', 'rounds', 'betPair', 'betPair2', 'drinks', 'game', 'matchNo', 'lohko', 'saanto']) S[k] = o[k] ?? S[k];
    for (const k of ['drinks', 'game']) S[k] = Object.assign(Object.create(null), S[k]); // katsojan nimi avaimena
    S.edVeikkaajat = o.edVeikkaajat ? new Set(o.edVeikkaajat) : null;
    const m = v => v ? S.rounds[v[0]][v[1]] : null; S.cur = m(o.cur); S.toka = m(o.toka);
    if (o.vaihe === 'lobby') return R.toLobby();
    if (o.vaihe === 'end') { S.phase = 'end'; return R.reset(); }
    if (o.pelit) return R.O().jatka(o.pelit);
    if (o.vaihe !== 'result') S.lohko--; // sama ottelu uudestaan: erikoisottelun vuoro ei siirry
    R.toBracket();
  }
  function kuvaus(o) { const n = o.vaihe === 'lobby' ? o.order.length : o.vaihe === 'end' ? o.jono.length : o.players.filter(([, p]) => !p.out && !p.lost).length;
    return o.vaihe === 'lobby' || o.vaihe === 'end' ? `Jatka ilmoittautumista (${n} mukana)` : `Jatka turnausta (${n} pelaajaa jäljellä)`; }
  const f5 = () => performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
  return { talteen, pois, lue, palauta, kuvaus, f5 };
};
