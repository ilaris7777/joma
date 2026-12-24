/* JOMA ARENA – päävalikko, osa 0: areenan valotehosteet yhdellä kankaalla.
   Valokeilat, kipinät, savu ja valitun pelin värivalo olivat kahdeksan koko ruudun kokoista screen-kerrosta, jotka näytönohjain
   sekoitti joka ruudulla. Nyt ne piirretään puolitarkkuudella yhdelle kankaalle 30 kertaa sekunnissa, ja vain kangas sekoitetaan taustaan.
   Screen-sekoitus antaa saman tuloksen järjestyksestä riippumatta, joten ulkoasu säilyy. */
const Tausta = (() => {
  const cv = document.getElementById('bgFx'), arena = document.querySelector('.bg-arena'), g = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, FPS = 30, DEG = Math.PI / 180;
  const img = n => { const i = new Image(); i.src = 'kuvat/index/' + n + '.webp'; i.decode().then(() => { i.ok = true; if (still) piirra(0); }, () => {}); return i; };
  const keila = img('14-valokeila'), keila2 = img('14-valokeila-b2'), kip = [img('15-kipinat'), img('15-kipinat-s2')], savu = [img('16-savu'), img('16-savu-m2')];
  // [kuva, vasen reuna, leveys (osuus ruudusta), kesto s, viive s, kulma alussa, lopussa, peitto]
  const KEILAT = [[keila, .02, .20, 17, 0, 12, 24, .45], [keila2, .22, .15, 13, 5, -4, 9, .32], [keila, .76, .20, 19, 9, -24, -12, .45]];
  let W = 0, H = 0, varjo = null, vari = null, vanha = null, vaihto = 0, laatat = [];

  function koko() {
    W = cv.width = Math.max(2, Math.round(innerWidth / 2)); H = cv.height = Math.max(2, Math.round(innerHeight / 2)); laatat = [];
    // sama tummennus kuin .bg-shade: valot himmenevät reunoilla ja alhaalla, savu piirretään sen päälle
    varjo = document.createElement('canvas'); varjo.width = W; varjo.height = H; const c = varjo.getContext('2d');
    c.save(); c.translate(W * .5, H * .52); c.scale(W * .8, H * .65);
    const r = c.createRadialGradient(0, 0, .4, 0, 0, 1); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.65)');
    c.fillStyle = r; c.fillRect(-2, -2, 4, 4); c.restore();
    const l = c.createLinearGradient(0, 0, 0, H); [[0, .35], [.28, .05], [.62, .25], [1, .8]].forEach(([p, a]) => l.addColorStop(p, `rgba(0,0,0,${a})`));
    c.fillStyle = l; c.fillRect(0, 0, W, H);
  }
  /* savulaatta: loppupää häivytetään alkupään päälle, joten toistossa ei ole saumaa */
  function laatta(n) {
    if (laatat[n]) return laatat[n]; const i = savu[n]; if (!i.ok) return null;
    const w = Math.round(W * .75), h = Math.round(H * .42), o = Math.round(w * .3), t = document.createElement('canvas'); t.width = w; t.height = h;
    const c = t.getContext('2d'), p = document.createElement('canvas'); p.width = o; p.height = h; const d = p.getContext('2d');
    c.drawImage(i, 0, 0, w + o, h);
    d.drawImage(i, -w, 0, w + o, h); d.globalCompositeOperation = 'destination-in';
    const l = d.createLinearGradient(0, 0, o, 0); l.addColorStop(0, '#000'); l.addColorStop(1, 'transparent'); d.fillStyle = l; d.fillRect(0, 0, o, h);
    c.drawImage(p, 0, 0); return laatat[n] = t;
  }
  const edes = (t, kesto) => { const x = t / kesto % 2, y = x > 1 ? 2 - x : x; return y * y * (3 - 2 * y); }; // edestakaisin pehmeästi

  function piirra(t) {
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'screen';
    const v = Math.min(1, (performance.now() - vaihto) / 700); // pelin värivalo vaihtuu ristiin
    const valo = (i, a) => { if (!i?.ok || a <= 0) return; const s = Math.max(W * 1.2 / i.width, H * 1.2 / i.height), w = i.width * s, h = i.height * s; g.globalAlpha = a * .3; g.drawImage(i, (W - w) / 2, (H - h) / 2, w, h); };
    valo(vanha, 1 - v); valo(vari, v);
    for (const [i, x, w, k, d, a, b, o] of KEILAT) if (i.ok) {
      const lev = w * W; g.globalAlpha = o; g.translate(x * W + lev / 2, -.06 * H); g.rotate((a + (b - a) * edes(t + d, k)) * DEG); g.drawImage(i, -lev / 2, 0, lev, lev * 1.5); g.resetTransform();
    }
    kip.forEach((i, n) => { if (!i.ok) return; const w = W * (n ? 1.6 : 1), h = w * i.height / i.width; g.globalAlpha = n ? .35 : .5;
      for (let y = -(t * H * .5 / (n ? 38 : 70)) % h; y < H; y += h) g.drawImage(i, (W - w) / 2, y, w, h); });
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(varjo, 0, 0); g.globalCompositeOperation = 'screen';
    [[0, .55, 80, -1, .04], [1, .35, 50, 1, .1]].forEach(([n, o, k, suunta, ala]) => { const l = laatta(n); if (!l) return; g.globalAlpha = o;
      const y = H * (1 + ala) - l.height; for (let x = suunta * (t * W * .5 / k) % l.width - l.width; x < W; x += l.width) g.drawImage(l, Math.round(x * 4) / 4, y); });
  }
  let ed = 0, alku = performance.now();
  function ruutu(nyt) {
    requestAnimationFrame(ruutu);
    if (nyt - ed < 1000 / FPS - 4 || document.body.classList.contains('wait')) return; // intro peittää taustan
    ed = nyt; const t = (nyt - alku) / 1000, e = edes(t, 50); piirra(t);
    arena.style.transform = `translate3d(${-e}%,${-.6 * e}%,0) scale(${1.02 + .06 * e})`;
  }
  koko(); addEventListener('resize', () => { koko(); if (still) piirra(0); });
  if (still) piirra(0); else requestAnimationFrame(ruutu);
  return { vari(src) { const i = img(src.replace(/^.*\/|\.webp$/g, '')); i.decode().then(() => { vanha = vari; vari = i; i.ok = true; vaihto = performance.now(); if (still) { vaihto = -1e4; piirra(0); } }, () => {}); } };
})();
