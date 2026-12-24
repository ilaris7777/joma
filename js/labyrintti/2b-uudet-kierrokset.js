'use strict';
/* Labyrintti: 2b-uudet-kierrokset.js. Uusien tyyppien säännöt, kuvakkeet ja piirto (logiikka: generaattorit-uudet.js) sekä sabotaasit !peili ja !pimeys. */
Object.assign(TYPES, {
  laser: { n: 'Lasersäteet', q: 'Mikä säde osuu maaliin?', r: () => 'Säde kulkee suoraan ja <b>kääntyy jokaisesta peilistä</b>.' },
  ice: { n: 'Liukas jää', q: 'Mikä ohje vie maaliin?', r: () => 'Joka nuolella liu’utaan <b>seuraavaan esteeseen asti</b>.' },
  memory: { n: 'Muisti', q: 'Paina reitit mieleen', r: () => 'Reitit <b>katoavat kohta</b>.' },
  guard: { n: 'Vartijat', q: 'Mikä reitti välttää vartijat?', r: () => 'Vartijat kulkevat edestakaisin. Reitti ei saa käydä <b>minkään vartijan alueella</b>.' },
  final: { n: 'Suuri finaali', q: 'Mikä reitti selviää maaliin?', r: t => `Ansa <b>${t.trap}</b>, <b>vartijan alue</b> ja <b>vastaan tuleva nuoli</b> pysäyttävät.` }
});
const svgIko = (d, sis) => `<svg class="tyi" viewBox="0 0 120 120" aria-hidden="true"><defs>${d}</defs>${sis}</svg>`, liuku = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const TYYPPI_SVG = {
  laser: svgIko(liuku('lbL', '#eefaff', '#5d8fb8') + liuku('lbM', '#ffe58a', '#ff9a1f'), '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 34H84V84" stroke="#05080f" stroke-width="20"/><path d="M8 34H84V84" stroke="#ff2f6d" stroke-width="12"/><path d="M8 34H84V84" stroke="#ffd3e0" stroke-width="4"/><path d="M62 12L106 56" stroke="#05080f" stroke-width="20"/><path d="M62 12L106 56" stroke="url(#lbL)" stroke-width="12"/></g><circle cx="84" cy="92" r="22" fill="url(#lbM)" stroke="#05080f" stroke-width="5"/><circle cx="84" cy="92" r="9" fill="#fff" stroke="#05080f" stroke-width="4"/>'),
  ice: svgIko(liuku('lbJ', '#f4fdff', '#67c4ee') + liuku('lbK', '#b9c6da', '#5b6a86'), '<path d="M10 78L52 58L112 76L70 104Z" fill="url(#lbJ)" stroke="#05080f" stroke-width="5" stroke-linejoin="round"/><path d="M32 78L52 69M58 88L84 76" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M78 70L82 38L104 34L114 72L100 80Z" fill="url(#lbK)" stroke="#05080f" stroke-width="5" stroke-linejoin="round"/><path d="M10 40H52M52 40L36 24M52 40L36 56" fill="none" stroke="#05080f" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 40H52M52 40L36 24M52 40L36 56" fill="none" stroke="#ffc94a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>'),
  memory: svgIko(liuku('lbE', '#ffffff', '#bfe0ff') + liuku('lbS', '#8f7bff', '#3b2ab0'), '<path d="M6 62Q60 4 114 62Q60 116 6 62Z" fill="url(#lbE)" stroke="#05080f" stroke-width="6" stroke-linejoin="round"/><circle cx="60" cy="60" r="25" fill="url(#lbS)" stroke="#05080f" stroke-width="5"/><circle cx="60" cy="60" r="11" fill="#05080f"/><circle cx="51" cy="50" r="7" fill="#fff"/><path d="M18 104L102 16" stroke="#05080f" stroke-width="17" stroke-linecap="round"/><path d="M18 104L102 16" stroke="#ff5a6e" stroke-width="8" stroke-linecap="round"/>'),
  guard: svgIko(liuku('lbV', '#ff8a9a', '#c3163a'), '<path d="M4 108H116" stroke="#05080f" stroke-width="12" stroke-linecap="round"/><path d="M8 108H112" stroke="#ffc94a" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/><path d="M60 34V14" stroke="#05080f" stroke-width="10"/><circle cx="60" cy="13" r="8" fill="#ffc94a" stroke="#05080f" stroke-width="5"/><rect x="24" y="30" width="72" height="66" rx="18" fill="url(#lbV)" stroke="#05080f" stroke-width="6"/><rect x="33" y="44" width="54" height="26" rx="12" fill="#05080f"/><circle cx="52" cy="57" r="7" fill="#fff"/><circle cx="76" cy="57" r="7" fill="#fff"/><path d="M46 83H74" stroke="#05080f" stroke-width="5" stroke-linecap="round"/>'),
  final: svgIko(liuku('lbF', '#fff0a8', '#ff9a1f'), '<path d="M14 98L8 34L38 58L60 16L82 58L112 34L106 98Z" fill="url(#lbF)" stroke="#05080f" stroke-width="6" stroke-linejoin="round"/><path d="M16 86H104" stroke="#05080f" stroke-width="4"/><g stroke="#05080f" stroke-width="4"><circle cx="60" cy="68" r="8" fill="#ff5a6e"/><circle cx="34" cy="74" r="6" fill="#42f3ff"/><circle cx="86" cy="74" r="6" fill="#aa83ff"/><circle cx="60" cy="15" r="7" fill="#ff72be"/><circle cx="8" cy="33" r="6" fill="#ff72be"/><circle cx="112" cy="33" r="6" fill="#ff72be"/></g>')
};
// Muistikierroksen kuvat: [tiedosto, genetiivi kysymykseen, varamerkki]. Selvästi erinäköisiä, generaattori arpoo numerot 0–19.
const MUISTIKUVAT = [['kerattava-avaruus', 'tähden', '⭐'], ['kerattava-baari', 'tuopin', '🍺'], ['kerattava-farao', 'kolikon', '💰'], ['kerattava-joulu', 'lahjan', '🎁'], ['kerattava-neon', 'jalokiven', '🔹'], ['kerattava-sieni', 'mustikan', '🫐'], ['kerattava-viemari', 'juuston', '🧀'], ['maali-avaruus', 'raketin', '🚀'], ['maali-baari', 'kioskin', '🏪'], ['maali-farao', 'sarkofagin', '⚱️'], ['maali-joulu', 'reen', '🛷'], ['maali-sieni', 'mökin', '🏡'], ['maali-vihko', 'pokaalin', '🏆'], ['lamppu', 'lampun', '💡'], ['hahmo-auto', 'auton', '🚗'], ['hahmo-etana', 'etanan', '🐌'], ['ansa-sieni', 'sienen', '🍄'], ['ansa-farao', 'skorpionin', '🦂'], ['ansa-baari', 'hanskan', '🧤'], ['ansa-viemari', 'rotan', '🐀']];
const lataaTyyppi = kind => { if (kind === 'memory') MUISTIKUVAT.forEach(k => lataaKuva(k[0])); };

/* ---------- ajat: muistikierroksella kysymys tulee vasta, kun reitit ovat kadonneet ---------- */
const muistiS = R => R.mode === 'memory' ? Math.min(R.nakyy, TIME - 8) : 0;
const avausS = R => R.gates ? TIME * 2 / 3 : muistiS(R); // hetki, josta vastauksen nopeus lasketaan
const kysymysAuki = () => S.R?.mode !== 'memory' || V.kysytty;
function uusiAlku(R) { V.kysytty = false; V.kaanto = 0; V.kaantoT = 0; V.kaantyi = true; V.pimA = R.sab === 'pimeys' ? 1 : 0; }
function uusiTick(el) {
  const R = S.R;
  if (R.mode === 'memory' && !V.kysytty && el >= muistiS(R)) {
    const [f, n] = MUISTIKUVAT[R.kysytty.k]; V.kysytty = true;
    $('question').innerHTML = `Mikä reitti kulki ${n} kautta? <img src="kuvat/labyrintti/${f}.webp" alt="" class="qkuva">`; $('rule').textContent = '\u00a0';
  }
  if (R.sab === 'peili' && V.kaanto < 2 && el >= TIME * [.3, .62][V.kaanto]) { V.kaanto++; V.kaantoT = performance.now(); V.kaantyi = false; }
}

/* ---------- asettelu ---------- */
function uusiLayout(R) {
  if (R.mode === 'laser' || R.mode === 'memory') {
    const px = R.mode === 'laser' ? 1.6 : 1.1, py = R.mode === 'laser' ? 1.6 : .35; V.sc = Math.min(VW / (R.W + 2 * px), VH / (R.H + 2 * py)); V.ox = (VW - R.W * V.sc) / 2; V.oy = (VH - R.H * V.sc) / 2; V.br = clamp(V.sc * .45, 15 * DPR, 30 * DPR);
    if (R.mode === 'laser') V.badge = R.lahdot.map(([x, y, d]) => { const nx = [-1, 0, 1, 0][d], ny = [0, -1, 0, 1][d]; return { x: X(x + .5 + nx * 1.25), y: Y(y + .5 + ny * 1.25), nx, ny }; });
    else V.badge = R.routes.map(r => ({ x: X(r.pts[0][0] - .75), y: Y(r.pts[0][1]), nx: -1, ny: 0 }));
    return;
  }
  const vali = Math.min(VW, VH) * .025, kw = VW * .36, rw = VW - kw - vali * 3; // jää vasemmalla, neljä ohjekorttia oikealla
  V.sc = Math.min(rw / (R.W + .5), (VH - vali * 2) / (R.H + .5)); V.ox = vali + (rw - R.W * V.sc) / 2; V.oy = (VH - R.H * V.sc) / 2;
  const h = (VH - vali * 5) / 4; V.cards = [0, 1, 2, 3].map(i => ({ x: VW - kw - vali, y: vali + i * (h + vali), w: kw, h })); V.br = clamp(h * .27, 15 * DPR, 34 * DPR);
  V.badge = V.cards.map(k => ({ x: k.x + V.br * 1.45, y: k.y + k.h / 2, nx: 1, ny: 0 }));
}

/* ---------- pysyvä kuva ---------- */
function alusta(c, x, y, w, h, vari) { c.fillStyle = vari; c.strokeStyle = V.th.light ? 'rgba(31,47,107,.4)' : 'rgba(255,255,255,.2)'; c.lineWidth = 1.5 * DPR; c.beginPath(); c.roundRect(x, y, w, h, Math.min(w, h) * .04); c.fill(); c.stroke(); }
function maaliKuva(c, x, y, koko) { const g = c.createRadialGradient(x, y, 0, x, y, V.sc * 1.2); g.addColorStop(0, 'rgba(255,214,90,.8)'); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, V.sc * 1.2, 0, 7); c.fill(); glyph(c, 'maali-' + V.R.themeId, V.th.goal, x, y, koko); }
function nuoli(c, x, y, d, s, vari) {
  const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; c.lineCap = c.lineJoin = 'round';
  for (const [col, w] of [['#05080f', .3], [vari, .17]]) { c.strokeStyle = col; c.lineWidth = s * w; c.beginPath(); c.moveTo(x - dx * s * .34, y - dy * s * .34); c.lineTo(x + dx * s * .34, y + dy * s * .34); c.moveTo(x + (dx * .06 - dy * .28) * s, y + (dy * .06 + dx * .28) * s); c.lineTo(x + dx * s * .34, y + dy * s * .34); c.lineTo(x + (dx * .06 + dy * .28) * s, y + (dy * .06 - dx * .28) * s); c.stroke(); }
}
function uusiPaint(c) {
  const R = V.R, th = V.th, sc = V.sc, pohja = th.light ? 'rgba(255,255,255,.86)' : 'rgba(6,10,22,.84)', ohut = th.light ? 'rgba(31,47,107,.14)' : 'rgba(255,255,255,.07)';
  if (R.mode === 'laser') {
    alusta(c, X(0), Y(0), R.W * sc, R.H * sc, pohja); c.strokeStyle = ohut; c.lineWidth = DPR; c.beginPath(); for (let x = 1; x < R.W; x++) { c.moveTo(X(x), Y(0)); c.lineTo(X(x), Y(R.H)); } for (let y = 1; y < R.H; y++) { c.moveTo(X(0), Y(y)); c.lineTo(X(R.W), Y(y)); } c.stroke();
    c.lineCap = 'round'; for (const [col, w] of [['#05080f', .24], [th.light ? '#46609c' : '#7fb6dc', .15], ['#f2fbff', .05]]) { c.strokeStyle = col; c.lineWidth = sc * w; c.beginPath(); for (const p of R.peilit) { const k = .31, s = p.m === 1 ? -1 : 1; c.moveTo(X(p.x + .5 - k), Y(p.y + .5 - k * s)); c.lineTo(X(p.x + .5 + k), Y(p.y + .5 + k * s)); } c.stroke(); }
    maaliKuva(c, X(R.maali[0] + .5), Y(R.maali[1] + .5), sc * .74);
    R.lahdot.forEach(([x, y, d], i) => { const b = V.badge[i], e = [X(x + .5 + b.nx * .42), Y(y + .5 + b.ny * .42)]; for (const [col, w] of [['#05080f', .2], [OPT[i], .11]]) { c.strokeStyle = col; c.lineWidth = sc * w; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(e[0], e[1]); c.stroke(); } }); // säteen alku kertoo suunnan
  } else if (R.mode === 'ice') {
    const g = c.createLinearGradient(X(0), Y(0), X(R.W), Y(R.H)); g.addColorStop(0, '#d9f4ff'); g.addColorStop(.5, '#9fdcf6'); g.addColorStop(1, '#c4ecfd');
    c.fillStyle = '#05080f'; c.beginPath(); c.roundRect(X(0) - sc * .16, Y(0) - sc * .16, (R.W + .32) * sc, (R.H + .32) * sc, sc * .2); c.fill(); c.strokeStyle = '#6d86ad'; c.lineWidth = sc * .1; c.stroke(); c.fillStyle = g; c.fillRect(X(0), Y(0), R.W * sc, R.H * sc);
    c.strokeStyle = 'rgba(20,80,130,.16)'; c.lineWidth = DPR; c.beginPath(); for (let x = 1; x < R.W; x++) { c.moveTo(X(x), Y(0)); c.lineTo(X(x), Y(R.H)); } for (let y = 1; y < R.H; y++) { c.moveTo(X(0), Y(y)); c.lineTo(X(R.W), Y(y)); } c.stroke();
    c.lineJoin = 'round'; for (const [x, y] of R.kivet) { const m = (q, w) => [X(x + q), Y(y + w)], kulmat = [[.1, .7], [.2, .28], [.5, .1], [.82, .24], [.92, .66], [.7, .9], [.28, .9]]; c.beginPath(); kulmat.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...m(...q))); c.closePath(); c.fillStyle = '#56647f'; c.fill(); c.strokeStyle = '#0b1322'; c.lineWidth = sc * .06; c.stroke(); c.beginPath(); [[.24, .34], [.5, .17], [.76, .29], [.6, .46], [.36, .48]].forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...m(...q))); c.closePath(); c.fillStyle = '#c3d0e4'; c.fill(); }
    maaliKuva(c, X(R.maali[0] + .5), Y(R.maali[1] + .5), sc * .78); c.beginPath(); c.arc(X(R.alku[0] + .5), Y(R.alku[1] + .5), sc * .44, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#0b1322'; c.lineWidth = sc * .06; c.stroke(); glyph(c, 'seikkailija', '🤠', X(R.alku[0] + .5), Y(R.alku[1] + .5), sc * .72);
    V.cards.forEach((k, i) => { alusta(c, k.x, k.y, k.w, k.h, pohja); const x0 = k.x + V.br * 2.7, n = R.ohjeet[i].length, s = Math.min((k.w - V.br * 3) / n, k.h * .6); R.ohjeet[i].forEach((d, j) => nuoli(c, x0 + s * (j + .5), k.y + k.h / 2, d, s, OPT[i])); });
  } else alusta(c, X(-.1), Y(-.1), (R.W + .2) * sc, (R.H + .2) * sc, pohja);
}

/* ---------- joka ruudulla: vartijat ja muistireitit (ennen sumua ja ratkaisua), kuvat (ratkaisun päälle) ---------- */
const murto = (c, pts) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); };
function vartija(c, x, y, s, dx, dy) { // vartijarobotti: katseen suunta kertoo kulkusuunnan
  c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#05080f'; c.lineWidth = s * .16; c.beginPath(); c.moveTo(0, -s * .3); c.lineTo(0, -s * .5); c.stroke();
  c.beginPath(); c.roundRect(-s * .42, -s * .34, s * .84, s * .76, s * .2); c.stroke(); c.fillStyle = '#ff3d5c'; c.fill(); c.beginPath(); c.arc(0, -s * .52, s * .1, 0, 7); c.fillStyle = '#ffd24a'; c.fill();
  c.beginPath(); c.roundRect(-s * .33, -s * .2, s * .66, s * .32, s * .14); c.fillStyle = '#05080f'; c.fill(); c.fillStyle = '#fff'; for (const q of [-.14, .14]) { c.beginPath(); c.arc(s * (q + dx * .08), s * (-.04 + dy * .06), s * .085, 0, 7); c.fill(); } c.restore();
}
function uusiFrame(c, now) {
  const R = V.R, sc = V.sc, t = (now - V.t0) / 1000 * SP;
  if (R.vartijat) {
    const G = R.G, auki = V.done || S.phase === 'reveal' || S.phase === 'verdict'; c.lineCap = c.lineJoin = 'round';
    for (const v of R.vartijat) {
      const P = v.cells.map(q => [X(G.cx[q]), Y(G.cy[q])]), n = P.length - 1; murto(c, P);
      if (auki) { c.strokeStyle = 'rgba(255,61,92,.45)'; c.lineWidth = sc * .5; c.stroke(); } else if (!R.tier) { c.strokeStyle = 'rgba(255,61,92,.75)'; c.lineWidth = sc * .1; c.setLineDash([1, sc * .3]); c.stroke(); c.setLineDash([]); } // lämmittelyssä alue näkyy pisteinä
      const u = (Math.max(0, t) * 2.2 / (2 * n) + v.vaihe) % 1, m = (u < .5 ? u * 2 : 2 - u * 2) * n, i = Math.min(n - 1, Math.floor(m)), f = m - i, a = P[i], b = P[i + 1], su = u < .5 ? 1 : -1, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      vartija(c, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, sc * (R.render === 'pipes' ? .78 : .84), (b[0] - a[0]) / l * su, (b[1] - a[1]) / l * su);
    }
  }
  if (R.mode === 'memory' && S.phase === 'play' && !V.kysytty) {
    const T = muistiS(R), a = clamp((T - t) / .6, 0, 1) * clamp(t / .3, 0, 1); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round';
    R.routes.forEach((r, i) => { const P = [[V.badge[i].x, V.badge[i].y], ...r.pts.map(p => [X(p[0]), Y(p[1])])]; for (const [col, w] of [['#05080f', .34], [OPT[i], .22]]) { murto(c, P); c.strokeStyle = col; c.lineWidth = sc * w; c.stroke(); } });
    c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(0, VH - 6 * DPR, VW, 6 * DPR); c.fillStyle = '#ffc94a'; c.fillRect(0, VH - 6 * DPR, VW * clamp(1 - t / T, 0, 1), 6 * DPR);
  }
}
function uusiPaalle(c, now) {
  const R = V.R; if (R.mode !== 'memory') return; const sc = V.sc, valo = V.th.light;
  for (const q of R.kohteet) { const x = X(q.x + .5), y = Y(q.y + .5), k = MUISTIKUVAT[q.k], tama = V.kysytty && q.x === R.kysytty.x && q.y === R.kysytty.y;
    c.globalAlpha = V.kysytty && !tama ? .6 : 1; c.beginPath(); c.arc(x, y, sc * .56, 0, 7); c.fillStyle = valo ? '#fff' : '#101a34'; c.fill(); c.strokeStyle = tama ? '#ffd24a' : valo ? 'rgba(31,47,107,.5)' : 'rgba(255,255,255,.4)'; c.lineWidth = sc * (tama ? .1 : .04); c.stroke(); glyph(c, k[0], k[2], x, y, sc * .74); c.globalAlpha = 1;
    if (tama && ['play', 'grace'].includes(S.phase)) goalRing(c, x, y, sc * (.72 + .07 * Math.sin(now / 180)), sc * .09, 1);
  }
}
const uusiSpot = R => R.mode === 'laser' || R.mode === 'ice' ? [{ x: X(R.maali[0] + .5), y: Y(R.maali[1] + .5), r: V.sc * .62, t: 'MAALI' }] : []; // maalin korostus alussa kuten muissakin

/* ---------- !pimeys: kaksi vastakkaista valokeilaa kiertää kartan ympäri, joka kohta näkyy yhtä usein ---------- */
function pimeaFrame(c, now) {
  if (!(V.pimA > 0)) return; if (!['play', 'intro', 'grace'].includes(S.phase)) V.pimA = Math.max(0, V.pimA - .04);
  const f = V.fog.getContext('2d'), R = V.R, t = (now - V.t0) / 1000 * SP, r = Math.hypot(VW, VH) * .6, x = VW / 2, y = VH / 2, a0 = t * .85; f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, VW, VH);
  f.fillStyle = V.th.light ? '#3a4157' : '#03050b'; f.fillRect(0, 0, VW, VH); f.globalCompositeOperation = 'destination-out';
  for (const [k, al] of [[.72, .35], [.64, .5], [.56, 1]]) { f.fillStyle = `rgba(0,0,0,${al})`; f.beginPath(); for (const a of [a0, a0 + Math.PI]) { f.moveTo(x, y); f.arc(x, y, r, a - k, a + k); f.closePath(); } f.fill(); }
  f.fillStyle = '#000'; f.beginPath(); f.arc(x, y, VH * .1, 0, 7); f.fill();
  c.globalAlpha = V.pimA * .985; c.drawImage(V.fog, 0, 0); c.globalAlpha = V.pimA; if (R.mode === 'maze' && R.goal >= 0) glyph(c, 'maali-' + R.themeId, V.th.goal, X(R.G.cx[R.goal]), Y(R.G.cy[R.goal]), V.sc * .8); c.globalAlpha = 1;
}
/* ---------- !peili: kartta kääntyy vasen oikealle, puolivälissä vaihdetaan peilattuun karttaan (kirjaimet liikkuvat mukana) ---------- */
function kaantoFrame(c, now) {
  if (!V.kaantoT) return; const u = (now - V.kaantoT) * SP / 700; if (u >= .5 && !V.kaantyi) { V.kaantyi = true; LabGen.peilaa(V.R); layout(); paintStatic(); V.rev?.items.forEach(routePts); }
  if (u >= 1) { V.kaantoT = 0; return; }
  c.drawImage(V.bgc, 0, 0); const k = Math.max(.02, Math.abs(Math.cos(Math.PI * Math.max(0, u)))); c.translate(VW / 2, 0); c.scale(k, 1); c.translate(-VW / 2, 0);
}
