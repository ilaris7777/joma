/* Zoomikuva: muut paljastustavat kuin loitontuminen (ladataan ennen 2-peli.js:ää).
   Noin joka kolmas kuva avautuu toisin: pikselit, laatat, valokeila tai kehät. Kuva piirretään kankaalle (#zkan) tavallisen kuvan (#zimg) paikalle,
   ja paljastuksessa kangas häipyy, jolloin koko kuva on alla valmiina.
   p kulkee 0 → 1 samassa ajassa kuin loitontuminen: koko kuva näkyy viimeiset 15 % ajasta, joten nopeuspisteet ovat samanarvoiset.
   Vaikeus: tyokalut/zoomikuva/vaikeus.cjs vertaa jokaista tapaa loitontumiseen samoilla kuvilla (tulokset README:ssä). */
const ZTavat = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, PIMEA = '#0a1020';
  const NIMET = { zoomi: 'Loitontuu', pikselit: 'Pikselit', laatat: 'Laatat', valokeila: 'Valokeila', kehat: 'Pyörre' };
  const LEVEIN = 1600; // kankaan suurin leveys: isompi ei näy striimissä, mutta maksaa ruutunopeutta (kehissä 900, koska niiden kierto on raskainta)

  /* Sopiiko tapa kuvalle jo tietojen perusteella: lippu paljastuu väreistä heti, leveä kuva ei täytä kehiä eikä leveän logon teksti näy pikseleistä */
  function sopii(tapa, it) {
    if (tapa === 'zoomi') return true; if (!it || it.cat === 'liput') return false;
    const ar = it.w / it.h; if (tapa === 'kehat') return ar > .55 && ar < 1.85; if (tapa === 'pikselit') return !(it.cat === 'logot' && ar > 2); return ar > .3 && ar < 3.4;
  }
  /* Sarjan tavat: jokaisesta kolmen kuvan ryhmästä yksi avautuu toisin, ei koskaan sarjan ensimmäinen. Tavat vuorottelevat pussista, joten sama ei toistu heti. */
  function arvo(sarja, rnd = Math.random) {
    const sek = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const T = sarja.map(() => 'zoomi'); let pussi = sek(['pikselit', 'laatat', 'valokeila', 'kehat']);
    for (let a = 0; a < sarja.length - 1; a += 3) {
      for (const i of sek([a, a + 1, a + 2]).filter(i => i > 0 && i < sarja.length && T[i - 1] === 'zoomi')) {
        const k = pussi.findIndex(t => sopii(t, sarja[i])); if (k < 0) continue;
        T[i] = pussi.splice(k, 1)[0]; if (!pussi.length) pussi = sek(['pikselit', 'laatat', 'valokeila', 'kehat']).sort((x, y) => (x === T[i]) - (y === T[i])); break;
      }
    }
    return T;
  }

  /* ---------- kuvan yksityiskohtien kartta: missä kohdassa on mitäkin tunnistettavaa ---------- */
  function kartta(lahde, C, R) { // palauttaa C×R ruudun osuudet (summa 1); jos kuvaa ei saa lukea, kaikki yhtä suuret
    const tasan = () => new Float32Array(C * R).fill(1 / (C * R));
    try {
      const n = 6, W = C * n, H = R * n, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(lahde, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data, L = (i, j) => { const k = (j * W + i) * 4; return d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; }, m = new Float32Array(C * R); let s = 0;
      for (let j = 1; j < H; j++) for (let i = 1; i < W; i++) { const g = Math.abs(L(i, j) - L(i - 1, j)) + Math.abs(L(i, j) - L(i, j - 1)); m[Math.floor(j / n) * C + Math.floor(i / n)] += g; s += g; }
      if (!s) return tasan(); return m.map(v => .3 / (C * R) + .7 * v / s); // myös tyhjä alue kertoo jotain (taivas, vesi)
    } catch { return tasan(); }
  }
  /* Pyöreä kohde (pizza, kello, kukka) näyttää samalta kierrettynäkin. Palauttaa kehien sisäisen vaihtelun osuuden kaikesta vaihtelusta (0 = kiertäminen ei muuta mitään). */
  function kierrosta(lahde) {
    try {
      const N = 48, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(lahde, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N).data, S = Array.from({ length: 12 }, () => [0, 0, 0, 0, 0]); let n = 0, a = [0, 0, 0], q = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = Math.floor(Math.hypot(i - N / 2 + .5, j - N / 2 + .5) / 2); if (r > 11) continue; const k = (j * N + i) * 4, s = S[r]; s[0]++; n++;
        for (let e = 0; e < 3; e++) { const v = d[k + e]; s[e + 1] += v; a[e] += v; s[4] += v * v; q += v * v; } }
      const kaikki = q - (a[0] ** 2 + a[1] ** 2 + a[2] ** 2) / n, sisa = S.reduce((t, s) => t + (s[0] ? s[4] - (s[1] ** 2 + s[2] ** 2 + s[3] ** 2) / s[0] : 0), 0);
      return kaikki > 1 ? sisa / kaikki : 0;
    } catch { return 1; }
  }

  /* ---------- tavat: valmistele(o) kerran ja koon muuttuessa, piirra(x, o, p) joka ruudulla ---------- */
  // o = { w, h, src (kuva kankaan koossa), aika (s), siemen: [4 satunnaislukua], m (tavan oma muisti) }
  const kangas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const TAVAT = {
    /* Ruutujen määrä kasvaa portaittain. 32×32 ruutua riittää ihmiselle useimpien kuvien tunnistamiseen (Torralba 2009), ja se saavutetaan noin puolivälissä. */
    pikselit: {
      N: p => p >= 1 ? 0 : 5 * Math.pow(6.4, Math.floor(p * 16) / 16 / .66), // ruutuja sivulla, kun kuva on neliö
      valmistele(o) { o.m = { n: -1, nyt: null, ennen: null, t: 0 }; },
      piirra(x, o, p, t) {
        const m = o.m, n = this.N(p), k = Math.sqrt(o.w / o.h);
        if (n !== m.n) { m.ennen = m.nyt; m.n = n; m.t = t; if (n) { m.nyt = kangas(n * k, n / k); let l = o.src; // puolitetaan vaiheittain, jotta ruutu on alueensa keskiarvo eikä yksittäinen piste
          while (l.width / 2 > m.nyt.width * 1.5 && l.height / 2 > m.nyt.height * 1.5) { const s = kangas(l.width / 2, l.height / 2); s.getContext('2d').drawImage(l, 0, 0, s.width, s.height); l = s; }
          m.nyt.getContext('2d').drawImage(l, 0, 0, m.nyt.width, m.nyt.height); } else m.nyt = o.src; }
        const a = m.ennen ? clamp((t - m.t) / .3, 0, 1) : 1; if (a === 1 && m.valmis === n) return;
        const maalaa = c => { x.imageSmoothingEnabled = c === o.src; x.drawImage(c, 0, 0, o.w, o.h); };
        if (a < 1) { maalaa(m.ennen); x.globalAlpha = a; maalaa(m.nyt); x.globalAlpha = 1; m.valmis = null; } else { maalaa(m.nyt); m.valmis = n; }
      }
    },
    /* Laatat aukeavat tylsimmästä kiinnostavimpaan. Tahti seuraa yksityiskohtien määrää eikä laattojen lukumäärää, joten joka kuva on yhtä vaikea. */
    laatat: {
      osuus: p => Math.pow(p, 2), // kuinka suuri osa kuvan yksityiskohdista saa näkyä
      valmistele(o) {
        const n = 60, C = clamp(Math.round(Math.sqrt(n * o.w / o.h)), 5, 16), R = clamp(Math.round(n / C), 4, 14), k = kartta(o.src, C, R); let rng = o.siemen[0] * 1e6 | 0;
        const r = () => (rng = (rng * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, L = [...k].map((v, i) => ({ i, v, j: v * (.55 + r() * .9) })).sort((a, b) => a.j - b.j); let s = 0;
        L.forEach((l, n) => { l.p = n ? Math.sqrt(s) : 0; s += l.v; l.p = Math.min(l.p, .985); }); o.m = { C, R, L, auki: 0, alku: true, kesken: [] };
      },
      piirra(x, o, p, t) {
        const m = o.m, lw = o.w / m.C, lh = o.h / m.R, koht = i => [i % m.C * lw, Math.floor(i / m.C) * lh];
        const laatta = (l, a) => { const [X, Y] = koht(l.i), x0 = Math.floor(X), y0 = Math.floor(Y), w = Math.ceil(X + lw) - x0, h = Math.ceil(Y + lh) - y0; x.globalAlpha = a; x.drawImage(o.src, x0, y0, w, h, x0, y0, w, h); x.globalAlpha = 1; };
        if (m.alku) { x.fillStyle = PIMEA; x.fillRect(0, 0, o.w, o.h); x.fillStyle = '#16213c'; for (let i = 0; i < m.C * m.R; i++) { const [X, Y] = koht(i); x.fillRect(X + 1, Y + 1, lw - 2, lh - 2); } m.alku = false; }
        while (m.auki < m.L.length && m.L[m.auki].p <= p) m.kesken.push({ l: m.L[m.auki++], t });
        m.kesken = m.kesken.filter(k => { const a = clamp((t - k.t) / .35, 0, 1); laatta(k.l, a < 1 ? .35 * a + .05 : 1); return a < 1; }); // päällekkäin piirtyvä läpikuultava laatta vahvistuu itsestään
      }
    },
    /* Pieni valo kulkee pimeän kuvan päällä ja suurenee. Reitti valitaan niin, ettei se osu heti kiinnostavimpaan kohtaan. */
    valokeila: {
      sade: p => p < .75 ? .06 * Math.pow(4.4, p / .75) : .264 + 1.05 * Math.pow((p - .75) / .25, 2), // osuus kuvan pinta-alan neliöjuuresta
      paikka: (f, s) => [.5 + .41 * Math.sin(s * .46 + f[0] * TAU), .5 + .39 * Math.sin(s * .33 + f[1] * TAU)], // s = sekunteja kuvan alusta
      valmistele(o) {
        const C = 20, R = 12, k = kartta(o.src, C, R), kesto = o.aika * .85; let paras = null;
        for (let n = 0; n < 10; n++) { // reitti, jolla ensimmäisen kolmanneksen aikana näkyy vähiten yksityiskohtia
          const f = [(o.siemen[0] + n * .382) % 1, (o.siemen[1] + n * .618) % 1], nahty = new Set(); let s = 0;
          for (let q = 0; q < .33; q += .012) { const [x, y] = this.paikka(f, q * kesto), i = clamp(Math.floor(y * R), 0, R - 1) * C + clamp(Math.floor(x * C), 0, C - 1); if (!nahty.has(i)) { nahty.add(i); s += k[i]; } }
          if (!paras || s < paras.s) paras = { f, s };
        }
        o.m = { f: paras.f, kesto };
      },
      piirra(x, o, p) {
        if (p >= 1) { x.drawImage(o.src, 0, 0); return; }
        const [a, b] = this.paikka(o.m.f, p * o.m.kesto), r = this.sade(p) * Math.sqrt(o.w * o.h), X = a * o.w, Y = b * o.h, x0 = Math.max(0, Math.floor(X - r)), y0 = Math.max(0, Math.floor(Y - r)), w = Math.min(o.w, Math.ceil(X + r)) - x0, h = Math.min(o.h, Math.ceil(Y + r)) - y0;
        x.fillStyle = PIMEA; x.fillRect(0, 0, o.w, o.h); x.save(); x.beginPath(); x.arc(X, Y, r, 0, TAU); x.clip(); if (w > 0 && h > 0) x.drawImage(o.src, x0, y0, w, h, x0, y0, w, h); x.restore();
        x.beginPath(); x.arc(X, Y, r, 0, TAU); x.lineWidth = 8; x.strokeStyle = 'rgba(66,243,255,.18)'; x.stroke(); x.lineWidth = 3; x.strokeStyle = 'rgba(210,250,255,.85)'; x.stroke();
      }
    },
    /* Kuva on leikattu sisäkkäisiin kehiin, jotka kiertävät vuorotellen vastakkaisiin suuntiin kohti oikeaa asentoa. Vierekkäisten kehien ero on alussa enintään noin puoli kierrosta, joten kuva selkenee koko ajan. */
    kehat: {
      kulma: p => Math.pow(1 - p, 1.15),
      valmistele(o) { let rng = o.siemen[2] * 1e6 | 0; const r = () => (rng = (rng * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; o.m = { k: Array.from({ length: 13 }, (_, i) => (i % 2 ? -1 : 1) * (1.2 + r() * .7)) }; },
      piirra(x, o, p) {
        const n = o.m.k.length, cx = o.w / 2, cy = o.h / 2, R = Math.hypot(cx, cy) + 1, q = this.kulma(p);
        if (p >= 1) { x.drawImage(o.src, 0, 0); return; }
        x.fillStyle = PIMEA; x.fillRect(0, 0, o.w, o.h);
        for (let i = n - 1; i >= 0; i--) { // sisempi piirtyy pikselin verran ulomman päälle, joten rakoja ei jää
          const r = R * (i + 1) / n; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, TAU); if (i > 1) x.arc(cx, cy, R * i / n - 1, 0, TAU, true); x.clip();
          x.translate(cx, cy); x.rotate(o.m.k[i] * q); x.drawImage(o.src, -cx, -cy); x.restore();
        }
      }
    }
  };

  /* ---------- pelin rajapinta ---------- */
  let O = null;
  function lahde(img, w, h, vaalea) { const c = kangas(w, h), x = c.getContext('2d'); if (vaalea) { x.fillStyle = '#f4f5f7'; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; }
  /* aloita: palauttaa käytetyn tavan ('zoomi' = kangasta ei tarvita). Jos kiertäminen ei muuttaisi kuvaa, tilalle tulevat laatat. */
  function aloita(tapa, { kan, img, item, aika, w, h, siemen }) {
    lopeta(kan); if (!TAVAT[tapa] || !sopii(tapa, item)) return 'zoomi';
    O = { tapa, kan, img, vaalea: !!item.light, aika, siemen: siemen || [Math.random(), Math.random(), Math.random(), Math.random()], p: 0 };
    if (tapa === 'kehat' && kierrosta(lahde(img, 96, 96, O.vaalea)) < .45) O.tapa = 'laatat';
    koko(w, h); if (!O) return 'zoomi'; kan.classList.add('on'); return O.tapa;
  }
  function koko(w, h) { // kuvan näkyvä koko (px); myös ikkunan koon muuttuessa
    if (!O || !(w > 0 && h > 0)) return; const s = Math.min(1, (O.tapa === 'kehat' ? 900 : LEVEIN) / Math.max(w, h)), k = O.kan;
    O.w = k.width = Math.round(w * s); O.h = k.height = Math.round(h * s); O.src = lahde(O.img, O.w, O.h, O.vaalea); O.x = k.getContext('2d'); TAVAT[O.tapa].valmistele(O); piirra(O.p, O.t || 0);
  }
  function piirra(p, t) { if (!O) return; O.p = p; O.t = t; TAVAT[O.tapa].piirra(O.x, O, p, t); }
  function lopeta(kan) { (kan || O?.kan)?.classList.remove('on'); O = null; } // kangas häipyy, alla on koko kuva
  return { NIMET, TAVAT, sopii, arvo, aloita, koko, piirra, lopeta, kartta, kierrosta, get tapa() { return O?.tapa || 'zoomi'; } };
})();
