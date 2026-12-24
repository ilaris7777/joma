/* Ristinollaturnaus: yleisö mukana ottelussa (RistiYleiso).
   1) Voittajamittari: veikkausnumero uudestaan = kumpi voittaa nyt. Alkutilanne on veikkaus, eikä mittari muuta veikkausta tai juomia.
   2) Siirtoveikkaus: katsoja kirjoittaa ruudun, jonka arvelee vuorossa olevan pelaavan. Ruudulla näkyy ennen siirtoa vain vastaajien määrä.
      Suosituin ruutu paljastuu haamuna vasta siirron ja striimin viiveen jälkeen, joten peli ei neuvo pelaajaa.
      Osuma lasketaan vain ennen siirtoa tulleesta veikkauksesta. Rinnakkaisissa otteluissa lasketaan osumat, haamua ei näytetä. */
window.RistiYleiso = (R, O) => {
  'use strict';
  const { S, $, esc } = R, { ruutu } = RistiSaannot, nyt = () => performance.now();
  const tila = [0, 1].map(() => ({ tuki: new Map(), g: new Map(), ed: null, t: 0, id: 0, haamu: -1, tulos: '' }));
  S.osumat ??= new Map();
  function alku(G) { const Y = tila[G.i]; Y.g = new Map(); Y.ed = null; Y.t = nyt(); Y.id++; Y.haamu = -1; Y.tulos = ''; if (!G.erat[0] && !G.erat[1] || !Y.tuki.size) { Y.tuki = new Map([...(G.i ? S.bets2 : S.bets)].map(([u, b]) => [u, b.pick])); } mittari(G); arvaukset(G); }
  function mittari(G) {
    const n = [0, 0]; tila[G.i].tuki.forEach(p => n[p]++); const tot = n[0] + n[1], pr = tot ? Math.round(100 * n[0] / tot) : 50, nro = G.i ? S.betPair2 : S.betPair || [1, 2];
    const palkki = `<div class="mp"><code>${nro[0]}</code><div class="palkki${tot ? '' : ' tyhja'}"><i style="width:${pr}%"></i></div><code>${nro[1]}</code></div>`;
    if (S.toka) $('duo').querySelector(`.mittari[data-i="${G.i}"]`).innerHTML = palkki;
    else $('mittari').innerHTML = `<h4>Kumpi voittaa nyt?</h4>${palkki}<div class="mt"><span>${tot ? pr + ' %' : ''}</span><span>${tot ? 100 - pr + ' %' : ''}</span></div>`;
  }
  function arvaukset(G) { if (S.toka) return; const Y = tila[0], n = Y.g.size, par = [...S.osumat.values()].sort((a, b) => b.n - a.n)[0];
    $('siirtoveikkaus').innerHTML = `<h4>Mihin seuraava siirto?</h4><div class="sv">${Y.tulos || 'Katsojat: veikkaa ruutua chatissa'}</div><div class="mt"><span>${n ? n + (n === 1 ? ' veikkaus' : ' veikkausta') : ''}</span><span>${par ? `Eniten osumia: ${esc(par.name)} ${par.n}` : ''}</span></div>`; }
  function kannata(user, num) { // palauttaa true, jos numero kuului käynnissä olevaan otteluun
    for (const G of O().kaynnissa()) { const p = (G.i ? S.betPair2 : S.betPair).indexOf(num); if (p < 0) continue; if (O().pelaajat(G).includes(user) || G.done) return false; tila[G.i].tuki.set(user, p); mittari(G); return true; }
    return false;
  }
  function veikkaa(user, name, k) {
    let ok = false;
    for (const G of O().kaynnissa()) {
      if (G.done || G.tauko || G.board[k] || O().pelaajat(G).includes(user)) continue; const Y = tila[G.i];
      if (Y.ed && !R.onJuontaja(user) && nyt() - Y.t < (R.viive() + 1) * 1000) Y.ed.g.set(user, k); // katsoja näki vielä edellisen vuoron
      else Y.g.set(user, { k, name }); ok = true;
    }
    if (ok) arvaukset(O().pelit[0]); return ok;
  }
  function vaihda(G, ed) { const Y = tila[G.i]; if (Y.haamu >= 0) O().ui.cell(G, Y.haamu)?.classList.remove('haamu', 'hX', 'hO'); Y.haamu = -1; Y.tulos = ''; Y.ed = ed; Y.g = new Map(); Y.t = nyt(); const id = ++Y.id; if (ed && !S.toka) R.later(() => { if (Y.id === id && S.phase === 'play' && !G.tauko) paljasta(G); }, (R.viive() + 1) * 1000); arvaukset(G); }
  function siirto(G, k, p) { // palauttaa selosteeseen osuneet veikkaajat
    const Y = tila[G.i], osui = [...Y.g].filter(([, x]) => x.k === k);
    for (const [u, x] of osui) { const o = S.osumat.get(u) ?? { name: x.name, n: 0 }; o.n++; S.osumat.set(u, o); }
    vaihda(G, { g: new Map([...Y.g].map(([u, x]) => [u, x.k])), k, p });
    return osui.length ? `${esc(osui[0][1].name)}${osui.length > 1 ? ` ja ${osui.length - 1} muuta arvasivat` : ' arvasi'} siirron` : '';
  }
  function paljasta(G) {
    const Y = tila[G.i], e = Y.ed; if (!e || !e.g.size) return; const n = new Map(); e.g.forEach(k => n.set(k, (n.get(k) || 0) + 1));
    const [k, c] = [...n].sort((a, b) => b[1] - a[1] || (b[0] === e.k) - (a[0] === e.k))[0], tot = e.g.size;
    Y.tulos = k === e.k ? `Yleisö samaa mieltä: <b>${ruutu(k)}</b> <small>${c}/${tot}</small>` : `Yleisö olisi pelannut <b>${ruutu(k)}</b> <small>${c}/${tot}</small>`;
    if (k !== e.k && !G.board[k]) { const el = O().ui.cell(G, k); if (el) { el.classList.add('haamu', e.p ? 'hO' : 'hX'); Y.haamu = k; } }
    arvaukset(G);
  }
  return { alku, kannata, veikkaa, siirto, ohi: G => vaihda(G, null), loppu: G => { const Y = tila[G.i]; vaihda(G, null); Y.id++; }, tila };
};
