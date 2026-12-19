/* Yläpalkki: pelinvalinta ja koko pelin äänenvoimakkuus (Ilari 2026-12-18). Arvo yhteinen kaikille Joman peleille. */
window.JomaVol = (() => {
  const KEY = 'joma_aanenvoimakkuus';
  let v = Math.min(100, Math.max(0, +(localStorage.getItem(KEY) ?? 80))), muted = localStorage.getItem(KEY + '_mute') === '1';
  const ctxs = new Set(), yts = new Set(), f = () => muted ? 0 : (v / 100) ** 1.6; // käyrä: pienet arvot hiljaisempia, tuntuu tasaisemmalta
  // kaikki WebAudio-äänet (efektit, biitti, Nirmon puhe) kulkevat pääsäätimen kautta
  try {
    const B = window.BaseAudioContext || window.AudioContext, d = Object.getOwnPropertyDescriptor(B.prototype, 'destination');
    if (d?.get) Object.defineProperty(B.prototype, 'destination', { configurable: true, get() {
      if (!this.__jm) { const real = d.get.call(this); this.__jm = this.createGain(); this.__jm.gain.value = f(); this.__jm.connect(real); ctxs.add(this); }
      return this.__jm; } });
  } catch {}
  const wrapYT = p => { if (!p || p.__jw) return; p.__jw = 1; const rs = p.setVolume.bind(p); p.__lv = 100;
    p.setVolume = x => { p.__lv = +x; rs(Math.round(+x * f())); }; p.getVolume = () => p.__lv; yts.add(p); };
  const apply = () => { ctxs.forEach(c => { try { c.__jm.gain.setTargetAtTime(f(), c.currentTime, .03); } catch {} }); yts.forEach(p => { try { p.setVolume(p.__lv); } catch {} });
    document.querySelectorAll('.jvol').forEach(el => { const r = el.querySelector('input'); if (+r.value !== v) r.value = v; el.querySelector('b').textContent = muted ? 'Mykistetty' : v + ' %'; el.classList.toggle('muted', muted || !v); r.style.setProperty('--p', v + '%'); }); };
  const set = (x, m = muted) => { v = Math.min(100, Math.max(0, Math.round(x))); muted = m; localStorage.setItem(KEY, v); localStorage.setItem(KEY + '_mute', muted ? '1' : '0'); apply(); };
  const GAMES = [['index.html', 'Valikko'], ['biisivisa.html', 'Biisivisa'], ['wikivisa.html', 'Wiki-visa'], ['ristinolla.html', 'Ristinolla']]; // Valikko = alkuvalikko (index.html)
  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (here !== 'index.html') try { localStorage.setItem('joma_viimeisin_peli', here); } catch {}
  const ICO = '<svg viewBox="0 0 24 24" class="ic"><path d="M4 9v6h4l5 4V5L8 9Z"/><path class="w1" d="M16 9.5a3.5 3.5 0 0 1 0 5"/><path class="w2" d="M18.5 7a7 7 0 0 1 0 10"/><path class="x" d="M16 9l5 6m0-6-5 6"/></svg>';
  function mount() {
    document.querySelectorAll('.jtop:not([data-done])').forEach(el => { el.dataset.done = 1;
      const games = el.dataset.games === '0' ? '' : `<nav class="jgames" aria-label="Pelit">${GAMES.map(([h, n]) => `<a href="${h}" class="${h === here ? 'on' : ''}"${h === here ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
      el.innerHTML = games + `<div class="jvol" title="Koko pelin äänenvoimakkuus"><button type="button" aria-label="Mykistä tai palauta äänet">${ICO}</button><input type="range" min="0" max="100" step="1" aria-label="Äänenvoimakkuus"><b></b></div>`;
      el.querySelector('input').addEventListener('input', e => set(+e.target.value, false));
      el.querySelector('button').addEventListener('click', () => set(v || 60, !muted));
    }); apply(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  return { wrapYT, mount, get: () => f(), set };
})();
