/* Yläpalkki: pelinvalinta ja koko pelin äänenvoimakkuus (Ilari 2026-12-18). Arvo yhteinen kaikille Joman peleille.
   2026-12-19 (Ilari): sama yläpalkki #jbar jokaisessa pelissä ja ruudussa, Valikko-nappi aina vasemmassa yläkulmassa.
   Palkki on kiinteä (52 px). Peli voi tuoda palkkiin omia tietojaan: elementit #roundTag ja #status siirretään sinne. */
window.JomaVol = (() => {
  const KEY = 'joma_aanenvoimakkuus';
  // selainmuisti voi olla estetty tai täynnä: palkki ja säädin toimivat silti, arvo vain ei tallennu
  const lue = k => { try { return localStorage.getItem(k); } catch { return null; } }, tallenna = (k, x) => { try { localStorage.setItem(k, x); } catch {} };
  let v = Math.min(100, Math.max(0, +(lue(KEY) ?? 80) || 0)), muted = lue(KEY + '_mute') === '1';
  const H = document.documentElement; // säädin näkyy vain, kun sivulla on ääntä: Biisivisa aina, muualla vasta kun jokin ääni avataan
  const ctxs = new Set(), yts = new Set(), f = () => muted ? 0 : (v / 100) ** 1.6; // käyrä: pienet arvot hiljaisempia, tuntuu tasaisemmalta
  // kaikki WebAudio-äänet (Nirmon puhe) kulkevat pääsäätimen kautta. Peleissä ei ole ääniefektejä (Ilari 2026-12-22)
  try {
    const B = window.BaseAudioContext || window.AudioContext, d = Object.getOwnPropertyDescriptor(B.prototype, 'destination');
    if (d?.get) Object.defineProperty(B.prototype, 'destination', { configurable: true, get() {
      if (!this.__jm) { const real = d.get.call(this); this.__jm = this.createGain(); this.__jm.gain.value = f(); this.__jm.connect(real); ctxs.add(this); H.classList.remove('jb-aaneton'); }
      return this.__jm; } });
  } catch {}
  // alaraja 1: hiljainen taustamusiikki ei pyöristy nollaan pienellä voimakkuudella
  const wrapYT = p => { if (!p || p.__jw) return; p.__jw = 1; const rs = p.setVolume.bind(p); p.__lv = 100;
    p.setVolume = x => { p.__lv = +x; const o = +x * f() * vaim; rs(o > 0 ? Math.max(1, Math.round(o)) : 0); }; p.getVolume = () => p.__lv; yts.add(p); };
  const apply = () => { ctxs.forEach(c => { try { c.__jm.gain.setTargetAtTime(f(), c.currentTime, .03); } catch {} }); yts.forEach(p => { try { p.setVolume(p.__lv); } catch {} });
    document.querySelectorAll('.jvol').forEach(el => { const r = el.querySelector('input'); if (+r.value !== v) r.value = v; el.querySelector('b').textContent = muted ? 'Mykistetty' : v + ' %'; el.classList.toggle('muted', muted || !v); r.style.setProperty('--p', v + '%'); }); };
  // Musiikki väistyy puheen alta (Nirmo): alas 0,25 s, takaisin 0,8 s. Pelin omat häivytykset toimivat samaan aikaan normaalisti.
  let vaim = 1, vaimKohde = 1, vaimIv = 0;
  function vaimenna(on) {
    const k = on ? .4 : 1; if (k === vaimKohde) return; vaimKohde = k;
    clearInterval(vaimIv); const a = vaim, t0 = performance.now(), ms = on ? 250 : 800;
    vaimIv = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); vaim = a + (k - a) * p; if (p >= 1) clearInterval(vaimIv); yts.forEach(y => { try { y.setVolume(y.__lv); } catch {} }); }, 50);
  }
  const set = (x, m = muted) => { v = Math.min(100, Math.max(0, Math.round(x))); muted = m; tallenna(KEY, v); tallenna(KEY + '_mute', muted ? '1' : '0'); apply(); };
  const GAMES = [['index.html', 'Valikko'], ['biisivisa.html', 'Biisivisa'], ['wikivisa.html', 'Wiki-visa'], ['ristinolla.html', 'Ristinolla'],
    ['labyrintti.html', 'Labyrintti'], ['zoomikuva.html', 'Zoomikuva'], ['hinta.html', 'Hinta oikein'], ['nirmopelit.html', 'Nirmopelit'], ['liiga.html', 'Liiga']]; // Liiga = kauden liigataulukko (liiga.html) // Valikko = alkuvalikko (index.html)
  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const on = here === 'megaruksi.html' ? 'ristinolla.html' : here; // Megaruksi on Ristinollan pelimuoto
  if (here !== 'index.html' && here !== 'liiga.html') tallenna('joma_viimeisin_peli', on); // Megaruksilla ei ole omaa korttia valikossa
  const ICO = '<svg viewBox="0 0 24 24" class="ic"><path d="M4 9v6h4l5 4V5L8 9Z"/><path class="w1" d="M16 9.5a3.5 3.5 0 0 1 0 5"/><path class="w2" d="M18.5 7a7 7 0 0 1 0 10"/><path class="x" d="M16 9l5 6m0-6-5 6"/></svg>';
  const GRID = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.2"/></svg>';
  const FS = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  H.classList.toggle('jb-aaneton', here !== 'biisivisa.html' && !ctxs.size); H.classList.add('jbar-on'); H.dataset.peli = here.replace(/\.html$/, ''); // heti, ettei sivu hypähdä
  const volHtml = () => `<div class="jvol" title="Koko pelin äänenvoimakkuus"><button type="button" aria-label="Mykistä tai palauta äänet">${ICO}</button><input type="range" min="0" max="100" step="1" aria-label="Äänenvoimakkuus"><b></b></div>`;
  // hiirellä käytetty säädin tai nappi päästää kohdistuksen irti: muuten välilyönti ja nuolet säätäisivät ääntä eivätkä etenisi pelissä
  const irti = el => el.addEventListener('pointerdown', () => addEventListener('pointerup', () => setTimeout(() => el.blur()), { once: true }));
  function wireVol(root) { root.querySelectorAll('.jvol:not([data-done])').forEach(el => { el.dataset.done = 1; irti(el.querySelector('input')); irti(el.querySelector('button'));
    el.querySelector('input').addEventListener('input', e => set(+e.target.value, false));
    el.querySelector('button').addEventListener('click', () => set(v || 60, !muted)); }); }
  function bar() {
    if (document.getElementById('jbar')) return;
    const b = document.createElement('header'); b.id = 'jbar';
    b.innerHTML = `<nav class="jgames" aria-label="Pelit">${GAMES.map(([h, n], i) => `<a href="${h}" class="${h === on ? 'on' : ''}${i ? '' : ' jb-menu'}"${h === on ? ' aria-current="page"' : ''} title="${h === 'liiga.html' ? 'Kauden liigataulukko' : i ? 'Vaihda peliin ' + n : 'Alkuvalikkoon: vaihda peliä (juomat pysyvät muistissa)'}">${i ? '' : GRID}<span>${n}</span></a>`).join('')}</nav>
      <div class="jb-info"></div><span class="jb-sp"></span><div class="jb-oma"></div>${volHtml()}<button type="button" class="jb-fs" title="Koko näyttö" aria-label="Koko näyttö">${FS}</button>`;
    document.body.prepend(b);
    const top = document.getElementById('top'); // vanha pelikohtainen yläpalkki: tiedot siirtyvät, palkki piiloon
    if (top) { ['roundTag'].forEach(id => { const e = document.getElementById(id); if (e) b.querySelector('.jb-info').append(e); });
      const st = document.getElementById('status'); if (st) b.querySelector('.jb-oma').append(st);
      top.hidden = true; top.classList.add('jb-vanha'); }
    else H.classList.add('jbar-pad');
    irti(b.querySelector('.jb-fs'));
    b.querySelector('.jb-fs').addEventListener('click', () => { try { document.fullscreenElement ? document.exitFullscreen() : H.requestFullscreen(); } catch {} });
    const arm = window.JomaNav?.arm; if (arm) b.querySelectorAll('.jgames a:not(.on)').forEach(arm);
  }
  function mount() {
    bar();
    document.querySelectorAll('.jtop:not([data-done])').forEach(el => { el.dataset.done = 1; el.hidden = true; }); // vanhat paikat: korvattu #jbar:lla
    wireVol(document); apply(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  return { wrapYT, vaimenna, mount, get: () => f(), set };
})();
