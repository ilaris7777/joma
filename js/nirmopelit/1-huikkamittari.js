/* Chatin yhteinen huikkamittari (HumalaMittari): katsojat kirjoittavat !huikka, kerran kuvaa kohden. Kun mittari täyttyy, kuva humaltuu muutamaksi sekunniksi.
   - Raja on noin kolmannes viime kuvaan vastanneista katsojista (1–10), joten se toimii pienellä ja isolla chatilla.
   - Kajo tulee kesken kuvan, enintään kahdesti ja ajoissa ennen loppua: jokainen näkee kuvan sen jälkeen taas selvänä.
   - Striimin viiveellä myöhään tulleet huikat eivät huku, vaan mittari jatkuu seuraavaan kuvaan.
   - Juontajan huikkaa ei lasketa. Kuva on kaikille sama, joten pisteisiin mittari ei vaikuta. */
window.HumalaMittari = (() => {
  const KESTO = 5, ALKU = 3, LOPPU = .88, MAX = 2, $ = id => document.getElementById(id);
  const M = { n: 0, raja: 3, kerrat: 0, kaytti: new Set(), viime: '', paalla: 0 };
  function nollaa() { M.n = 0; uusiKuva(0); }
  function uusiKuva(katsojia) { M.kaytti = new Set(); M.kerrat = 0; M.paalla = 0; M.raja = Math.max(katsojia < 3 ? 1 : 2, Math.min(10, Math.ceil(katsojia * .3))); piirra(); }
  function huikka(user, name) { if (M.kaytti.has(user)) return false; M.kaytti.add(user); M.n++; M.viime = name; piirra(true); return true; }
  // kutsutaan ajastimesta: palauttaa kajon keston, kun se alkaa nyt (muuten 0)
  function tarkista(sek, aika) {
    if (M.paalla && sek >= M.paalla + KESTO) { M.paalla = 0; piirra(); }
    if (M.paalla || M.n < M.raja || M.kerrat >= MAX || sek < ALKU || sek + KESTO > aika * LOPPU) return 0;
    M.n = Math.max(0, M.n - M.raja); M.kerrat++; M.paalla = sek; piirra(); return KESTO;
  }
  function piirra(isku) {
    const el = $('mitta'); if (!el) return; const tayna = M.n >= M.raja;
    el.classList.toggle('paalla', !!M.paalla); el.querySelector('i').style.transform = `scaleY(${M.paalla ? 1 : Math.min(1, M.n / M.raja)})`;
    el.querySelector('span').innerHTML = M.paalla ? '<b>Chat juottaa!</b>' : `<code>!huikka</code> <b>${tayna ? 'täynnä' : `${M.n}/${M.raja}`}</b>`;
    if (isku) { el.classList.remove('isku'); void el.offsetWidth; el.classList.add('isku'); }
  }
  const nayta = on => $('mitta')?.classList.toggle('hidden', !on);
  return { nollaa, uusiKuva, huikka, tarkista, nayta, KESTO, tila: () => ({ ...M, kaytti: M.kaytti.size }) };
})();
