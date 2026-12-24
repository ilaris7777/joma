/* Joma: shakkikello Ristinollaan ja Megaruksiin (Ilari 2026-12-24): vuoroaika + kokonaisaika pelaajaa kohden, malli chess.comista.
   Kello käy vain omalla vuorolla. Vuoroajan loppuessa vuoro menee ohi, kokonaisajan loppuessa ottelu häviää.
   Aika lasketaan kuluneesta ajasta (ei tikityksistä), joten piilossa oleva ikkuna ei vääristä sitä.
   Armo = striimin viive + kirjoitusvara (JomaPisteet.vara): katsojan kello lähtee vasta sen jälkeen, juontajan heti. */
window.JomaKello = (() => {
  const VUORO = { min: 3, max: 3600, yks: 1, valmiit: [10, 15, 20, 30, 60], nimi: 'Vuoroaika' };
  const KOKO = { min: 10, max: 10800, yks: 60, valmiit: [60, 120, 180, 300, 600, 0], nimi: 'Kokonaisaika' }; // 0 = ei rajaa
  const mmss = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, k = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${k}` : `${m}:${k}`; };
  const luku = s => String(Math.round(s * 10) / 10).replace('.', ',');
  const nimeksi = (s, r) => r === KOKO ? (s === 0 ? 'Ei rajaa' : s % 60 ? mmss(s) : s / 60 + ' min') : luku(s) + ' s';
  /* "25", "25 s", "1:30", "2 min", "2,5 min", "1 min 30 s" → sekunteina, null = ei kelpaa. Pelkkä luku: vuoroaika sekunteina, kokonaisaika minuutteina. */
  function lue(teksti, r) {
    const t = String(teksti).trim().toLowerCase().replace(/,/g, '.'); let m, s = null;
    if (r === KOKO && /^(0|ei|ei raja\S*|-|∞)$/.test(t)) return 0;
    if ((m = t.match(/^(?:(\d+):)?(\d+):([0-5]?\d)$/))) s = (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3];
    else if ((m = t.match(/^(\d+(?:\.\d+)?)$/))) s = +m[1] * r.yks;
    else if ((m = t.match(/^(?:(\d+(?:\.\d+)?)\s*[ht][a-zäö]*)?\s*(?:(\d+(?:\.\d+)?)\s*m[a-zäö]*)?\s*(?:(\d+(?:\.\d+)?)\s*s[a-zäö]*)?$/)) && (m[1] || m[2] || m[3])) s = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
    return s > 0 ? Math.min(r.max, Math.max(r.min, Math.round(s))) : null;
  }

  /* asetukset: valmiit ajat nappeina ja oma aika kirjoittamalla. el siirtyy yhdistämisruudusta aulaan, joten aikaa voi säätää myös otteluiden välissä */
  function asetukset(el, alku, muuttui) {
    const arvo = { vuoro: alku.vuoro, koko: alku.koko }, rivit = [];
    for (const [k, r] of [['vuoro', VUORO], ['koko', KOKO]]) {
      const rivi = document.createElement('div'); rivi.className = 'aikaRivi'; rivi.dataset.k = k; rivi.setAttribute('role', 'group'); rivi.setAttribute('aria-label', r.nimi);
      rivi.innerHTML = `<span class="aikaNimi">${r.nimi}${k === 'koko' ? ' <small>/ pelaaja</small>' : ''}</span>` + r.valmiit.map(s => `<button type="button" data-s="${s}">${nimeksi(s, r)}</button>`).join('') + `<input type="text" placeholder="oma aika" aria-label="${r.nimi}, oma aika" autocomplete="off" spellcheck="false" maxlength="12">`;
      const kentta = rivi.querySelector('input');
      const piirra = () => { const oma = !r.valmiit.includes(arvo[k]); rivi.querySelectorAll('button').forEach(b => { const on = +b.dataset.s === arvo[k]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
        kentta.classList.toggle('sel', oma); kentta.value = oma ? nimeksi(arvo[k], r) : ''; };
      rivi.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; arvo[k] = +b.dataset.s; piirra(); b.blur(); muuttui(arvo); });
      kentta.addEventListener('change', () => { const s = lue(kentta.value, r); if (s != null) { arvo[k] = s; muuttui(arvo); } piirra(); }); // vasta valmis teksti: "4" matkalla 45:een ei jää voimaan
      kentta.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); kentta.blur(); } });
      rivit.push(rivi); piirra();
    }
    el.replaceChildren(...rivit);
    return arvo;
  }
  // tallennetut ajat; ennen v3:a vuoroajan vanha oletus 25 s korvautuu uudella, itse valittu säilyy
  const tallennettu = (p, oletus) => { const ok = (s, r) => Number.isFinite(s) && (r === KOKO && s === 0 || s >= r.min && s <= r.max), t = +p?.turn;
    return { vuoro: ok(t, VUORO) && (p.v >= 3 || p.v === 2 && t !== 25) ? t : oletus.vuoro, koko: p?.v >= 3 && typeof p.koko === 'number' && ok(p.koko, KOKO) ? p.koko : oletus.koko }; };

  function luo() {
    let pankki = new Map(), nyt = null;
    const kulunut = () => nyt ? Math.min(nyt.enint, Math.max(0, ((nyt.seis ?? performance.now()) - nyt.t0) / 1000 - nyt.armo)) : 0; // enintään vuoroaika, vaikka selain pysäyttäisi ajastimet
    const jaljella = u => pankki.has(u) ? Math.max(0, pankki.get(u) - (nyt?.u === u ? kulunut() : 0)) : Infinity;
    const seis = () => { if (!nyt) return; const u = nyt.u, j = jaljella(u); nyt = null; if (pankki.has(u)) pankki.set(u, j); };
    return {
      jaljella, seis,
      nollaa(parit) { nyt = null; pankki = new Map(parit.filter(([, s]) => s > 0)); },
      uusi(u, s) { if (s > 0 && !pankki.has(u)) pankki.set(u, s); }, // vaihtopelaaja; palaava jatkaa omalla ajallaan
      lisaa(u, s) { if (pankki.has(u)) pankki.set(u, pankki.get(u) + s); if (nyt?.u === u) nyt.enint += s; },
      aloita(u, armo, enint) { seis(); nyt = { u, armo, enint, t0: performance.now(), seis: null }; },
      tauko() { if (nyt && nyt.seis == null) nyt.seis = performance.now(); },
      jatka() { if (nyt?.seis != null) { nyt.t0 += performance.now() - nyt.seis; nyt.seis = null; } },
      nolla() { if (nyt) { pankki.set(nyt.u, 0); nyt = null; } }, // hävisi ajalla: näyttöön 0:00
      loppu: () => !!nyt && jaljella(nyt.u) <= .03,
      html: u => pankki.has(u) ? `<span class="kello${nyt?.u === u ? ' kay' : ''}${jaljella(u) <= 20 ? ' low' : ''}" data-kello="${String(u).replace(/[&"<>]/g, '')}">${mmss(jaljella(u))}</span>` : '',
      piirra() { document.querySelectorAll('[data-kello]').forEach(e => { const u = e.dataset.kello, j = jaljella(u); if (j === Infinity) return; const t = mmss(j); if (e.textContent !== t) e.textContent = t; e.classList.toggle('kay', nyt?.u === u); e.classList.toggle('low', j <= 20); }); }
    };
  }
  return { luo, asetukset, tallennettu, lue: (t, k) => lue(t, k === 'koko' ? KOKO : VUORO), mmss, nimeksi: (s, k) => nimeksi(s, k === 'koko' ? KOKO : VUORO) };
})();
