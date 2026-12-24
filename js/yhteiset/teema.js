/* JOMA ARENA -teeman apuri (Ilari 2026-12-19): tekstit eivät saa koskaan leikkautua.
   1) Otsikot ja muut isot tekstit pienennetään automaattisesti, jos pisin sana tai yksirivinen teksti ei mahdu laatikkoonsa
      (esim. Wiki-visan "Kuninkaalliset ja presidentit"). Fonttikoko palaa alkuperäiseksi, kun teksti vaihtuu tai ikkuna kasvaa.
   2) Liukusäätimien täyttöväri (--p) seuraa arvoa.
   Oma kohde: lisää elementille data-sovita. */
(() => {
  const SEL = ['h1', 'h2', 'h3', '.big', '#gtitle', '.ty', '#question', '#answer .a', '.winner', '#winner b', '#bigPrice b', '.award b', '.nm', '.name h2',
    '.pub-title h2', '.jb-title h2', '.gi-head h2', '#jdOv h2', '#jdOv .q', '#jdOv .pl .n', '#jdOv .ans', '.logo', '#top .t', '.btn', '.cta', '.go', 'button.pri', '.stream',
    '.gcard b', '.gcard span', '.tcard b', '.opt', '.ans', '.lb b', '.ttl',
    '.pub-name', '.pub-drink', '#rankBox li span', '.seat .plate b', '.seat .plate small', '#vlist li span', '.m div', '.board li span.nm', '.keys small', '#gprev .gp-t',
    '.jb-name', '.jb-drink', '.jb-why', '#setSum', '.ch-r b', '[data-sovita]'].join(',');
  const MIN = 0.4; // pienin sallittu koko suhteessa alkuperäiseen
  const orig = new WeakMap(), last = new WeakMap();
  function fit(el) {
    if (!el.isConnected || el.closest('[hidden],.hidden')) return;
    const key = el.textContent + '|' + el.clientWidth + '|' + el.className + '|' + innerWidth;
    if (last.get(el) === key) return; last.set(el, key);
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || cs.display === 'none') return;
    const prev = el.style.fontSize;
    if (orig.has(el)) el.style.fontSize = orig.get(el); // palautetaan ja mitataan uudelleen
    const w = el.clientWidth; if (w < 8) { el.style.fontSize = prev; return; }
    if (el.scrollWidth <= w + 1) { if (!orig.has(el)) return; el.style.fontSize = orig.get(el); return; }
    if (!orig.has(el)) orig.set(el, prev);
    const base = parseFloat(getComputedStyle(el).fontSize), min = base * (base < 20 ? .62 : MIN); let fs = base;
    for (let i = 0; i < 6 && el.scrollWidth > el.clientWidth + 1 && fs > min; i++) {
      fs = Math.max(min, fs * Math.min(.97, el.clientWidth / el.scrollWidth));
      el.style.fontSize = fs.toFixed(1) + 'px';
    }
  }
  /* Muutoksen jälkeen sovitetaan heti muuttuneet kohdat. Koko sivu käydään läpi enintään VALI ms välein: ajastimet ja palkit muuttavat
     sivua kymmeniä kertoja sekunnissa, ja silloin koko sivun mittaaminen joka kerta söi turhaan aikaa. */
  const VALI = 400; let queued = false, viime = -1e9, myohemmin = 0, muutetut = new Set();
  function all() { viime = performance.now(); muutetut.clear(); clearTimeout(myohemmin); myohemmin = 0; document.querySelectorAll(SEL).forEach(fit); document.querySelectorAll('input[type=range]').forEach(range); }
  function osa() {
    queued = false;
    if (performance.now() - viime >= VALI || muutetut.has(document.body)) return all();
    for (const t of muutetut) { if (!t.isConnected) continue; for (let e = t.closest(SEL); e; e = e.parentElement?.closest(SEL)) fit(e); t.querySelectorAll(SEL).forEach(fit); }
    muutetut.clear(); myohemmin ||= setTimeout(all, VALI - (performance.now() - viime));
  }
  function soon(ms) {
    if (Array.isArray(ms)) for (const m of ms) { const t = m.type === 'characterData' ? m.target.parentElement : m.target; if (t) muutetut.add(t); }
    if (muutetut.size > 400) { muutetut.clear(); viime = -1e9; } // piilotettu välilehti: jono ei kasva, paluussa koko sivu
    else viime = -1e9;
    if (!queued) { queued = true; requestAnimationFrame(() => requestAnimationFrame(osa)); }
  }
  function range(r) { const a = +r.min || 0, b = +r.max || 100, p = ((+r.value - a) / (b - a || 1)) * 100; r.style.setProperty('--p', p + '%'); }
  document.addEventListener('input', e => { if (e.target.type === 'range') range(e.target); }, true);
  window.addEventListener('resize', soon);
  const start = () => {
    soon(); document.fonts?.ready.then(() => soon());
    new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.JomaSovita = { kaikki: all, yksi: fit };
})();
