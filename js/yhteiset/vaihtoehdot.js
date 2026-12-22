/* JomaVaihto: vastausvaihtoehdot A–D samalla tavalla kaikissa peleissä (Ilari 2026-12-22, malli Biisivisasta).
   Oletus: vaihtoehdot ovat allekkain heti kysymyksen alla, kaikki tulevat yhtä aikaa ja tekstit paljastuvat hitaasti
   vasemmalta oikealle valokeilan mukana. Ulkoasu: css/vaihtoehdot.css.
     JomaVaihto.lukitut(el, n = 4)                          // tyhjät lukitut rivit ennen paljastusta
     JomaVaihto.nayta(el, tekstit, { kesto, nopeus, kuvat }) // kesto s (0 = heti), nopeus = testitilan kerroin, kuvat = osoitteet tekstien tilalle
   Rivin osat: .fill (ääniosuuden palkki), .l (kirjain), .wt (teksti), .pct (ääniosuus). */
window.JomaVaihto = (() => {
  const KESTO = 8, LUKKO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  function lukitut(el, n = 4) {
    el.innerHTML = [39, 48, 32, 44].slice(0, n).map((w, i) => `<div class="opt locked"><div class="l">${'ABCD'[i]}</div><span class="mask" style="width:${w}%"></span>${LUKKO}</div>`).join('');
  }
  function nayta(el, tekstit, { kesto = KESTO, nopeus = 1, kuvat = null } = {}) {
    const s = kesto / nopeus;
    el.innerHTML = tekstit.map((t, i) => `<div class="opt pop${s ? ' revealing' : ''}${kuvat ? ' oimg' : ''}" data-i="${i}" style="--wipe:${s}s"><div class="fill"></div><div class="l">${'ABCD'[i]}</div><span class="${s ? 'wipe' : ''}"><b class="wt">${kuvat ? `<img src="${esc(kuvat[i])}" alt="">` : esc(t)}</b></span><span class="pct"></span></div>`).join('');
    if (!s) return;
    const rivit = [...el.children], W = rivit.map(r => r.querySelector('.wipe'));
    if (!kuvat) { // keila kulkee pisimmän tekstin levyisen alueen yli, sama pystysuora viiva kaikissa
      const leveys = Math.max(...W.map(w => { const t = w.querySelector('.wt'); t.style.display = 'inline-block'; const x = t.offsetWidth; t.style.display = ''; return x; }));
      W.forEach(w => { w.style.width = Math.min(w.parentElement.clientWidth, leveys + 24) + 'px'; });
    }
    setTimeout(() => rivit.forEach((r, i) => { r.style.animation = 'none'; r.classList.remove('revealing'); W[i].style.width = ''; }), (s + 1.4) * 1000); // none: muuten rivien tuloanimaatio alkaisi alusta ja vaihtoehdot välähtäisivät pois
  }
  return { KESTO, lukitut, nayta };
})();
