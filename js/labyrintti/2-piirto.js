'use strict';
/* Labyrintti: 2-piirto.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- piirto ---------- */
const cv = $('cv'), cx = cv.getContext('2d');
const V = { R: null, th: null, stat: document.createElement('canvas'), bgc: document.createElement('canvas'), fog: document.createElement('canvas'), sc: 1, ox: 0, oy: 0, t0: 0, rev: null, hide: true, elim: -1, mark: [], val: [], badge: [], fogA: 0, lights: [], gatePh: 0, last: 0 };
let VW = 0, VH = 0, DPR = 1;
const X = x => V.ox + x * V.sc, Y = y => V.oy + y * V.sc;
function fit() {
  const r = $('cvWrap').getBoundingClientRect(); if (!r.width) return;
  DPR = Math.min(2, window.devicePixelRatio || 1); const w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
  if (w === VW && h === VH) return; VW = w; VH = h;
  for (const c of [cv, V.stat, V.bgc, V.fog]) { c.width = w; c.height = h; } V.piir = 0;
  if (V.R) { layout(); paintStatic(); if (V.rev) V.rev.items.forEach(routePts); }
}
addEventListener('resize', () => { fit(); fitGroups(); if (S.phase === 'lobby') drawHere(); });
const mid = p => p[p.length >> 1].length ? (p.length % 2 ? p[p.length >> 1] : [(p[p.length / 2 - 1][0] + p[p.length / 2][0]) / 2, (p[p.length / 2 - 1][1] + p[p.length / 2][1]) / 2]) : p[0];
function entrance(G, cell) { // lähdön oviaukko: reunasivu, joka osoittaa poispäin keskeltä
  let best = null, bd = -1;
  for (const s of G.border[cell]) { const m = mid(G.sides[s].pts), d = Math.hypot(m[0] - G.W / 2, m[1] - G.H / 2); if (d > bd) { bd = d; best = { s, m }; } }
  const nx = best.m[0] - G.cx[cell], ny = best.m[1] - G.cy[cell], l = Math.hypot(nx, ny) || 1;
  return { s: best.s, mx: best.m[0], my: best.m[1], nx: nx / l, ny: ny / l };
}
function layout() {
  const R = V.R; if (!R || !VW) return;
  if (R.mode === 'maze') {
    const G = R.G, pad = 1.75; V.sc = Math.min(VW / (G.W + 2 * pad), VH / (G.H + 2 * pad)); V.ox = (VW - G.W * V.sc) / 2; V.oy = (VH - G.H * V.sc) / 2;
    V.br = clamp(V.sc * .62, 15 * DPR, 30 * DPR);
    if (R.starts) { V.ent = R.starts.map(c => entrance(G, c)); V.badge = V.ent.map(e => ({ x: X(e.mx + e.nx * .95), y: Y(e.my + e.ny * .95), nx: e.nx, ny: e.ny })); }
    else { V.ent = []; V.badge = R.goals.map(c => ({ x: X(G.cx[c]), y: Y(G.cy[c]), nx: 0, ny: -1, inCell: true })); V.br = clamp(V.sc * .56, 13 * DPR, 24 * DPR); }
    V.chip = R.speeds ? chips(G) : null;
  } else if (['laser', 'ice', 'memory'].includes(R.mode)) uusiLayout(R); // 2b-uudet-kierrokset.js
  else if (R.mode === 'wires') {
    V.sc = Math.min(VW / R.W, VH / R.H); V.ox = (VW - R.W * V.sc) / 2; V.oy = (VH - R.H * V.sc) / 2; V.br = clamp(V.sc * .36, 15 * DPR, 30 * DPR);
    V.badge = [0, 1, 2, 3].map(i => { const w = R.wires.find(w => w.label === i); return { x: X(w.pts[0][0]), y: Y(.5), nx: 0, ny: 1 }; });
  } else {
    const s1 = Math.min(VH * .62, VW * .34), s2 = Math.min(VH * .43, VW * .25), gap = Math.min(VW, VH) * .035, tw = s1 + gap * 2.5 + s2 * 2 + gap, x0 = (VW - tw) / 2, y0 = (VH - (s2 * 2 + gap)) / 2;
    V.mr = { ref: { x: x0, y: (VH - s1) / 2 + VH * .03, s: s1 }, opt: [0, 1, 2, 3].map(i => ({ x: x0 + s1 + gap * 2.5 + (i % 2) * (s2 + gap), y: y0 + (i >> 1) * (s2 + gap), s: s2 })) };
    V.sc = s2 / 6; V.br = clamp(s2 * .075, 15 * DPR, 30 * DPR); V.badge = V.mr.opt.map(o => ({ x: o.x + o.s * .06, y: o.y + o.s * .06, nx: 1, ny: 1 })); // kulmaan, ettei kirjain peitä reitin päätä (ruudukko alkaa o.s * .16)
  }
}
function chips(G) { // kilpajuoksun kulkija ja kerroin kirjaimen viereen: paikka, joka peittää vähiten karttaa ja muita merkkejä ja pysyy ruudulla
  const r = V.br, w = r * 3.7, h = r * 1.9, out = [], ylim = (a, b) => Math.max(0, a) * Math.max(0, b), W = X(G.W), H = Y(G.H);
  const paalla = (x, y, l, t, rr, b) => ylim(Math.min(x + w / 2, rr) - Math.max(x - w / 2, l), Math.min(y + h / 2, b) - Math.max(y - h / 2, t));
  V.badge.forEach((b, i) => {
    let best = null, bp = Infinity;
    for (let k = 0; k < 32; k++) {
      const a = k / 32 * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a), d = Math.min((w / 2 + r * 1.12) / Math.max(1e-6, Math.abs(dx)), (h / 2 + r * 1.12) / Math.max(1e-6, Math.abs(dy)));
      const x = clamp(b.x + dx * d, w / 2 + 3 * DPR, VW - w / 2 - 3 * DPR), y = clamp(b.y + dy * d, h / 2 + 3 * DPR, VH - h / 2 - 3 * DPR); let p = 0;
      if (G.kind === 'circle') { const px = clamp(X(G.W / 2), x - w / 2, x + w / 2), py = clamp(Y(G.H / 2), y - h / 2, y + h / 2); p += Math.max(0, G.W / 2 * V.sc - Math.hypot(px - X(G.W / 2), py - Y(G.H / 2))) * h; }
      else p += paalla(x, y, X(0), Y(0), W, H);
      V.badge.forEach(o => p += 8 * paalla(x, y, o.x - r, o.y - r, o.x + r, o.y + r)); out.forEach(o => p += 8 * paalla(x, y, o.x - w / 2, o.y - h / 2, o.x + w / 2, o.y + h / 2));
      if (p < bp - 1) { bp = p; best = { x, y }; }
    }
    out[i] = best;
  });
  return Object.assign(out, { w, h });
}
function emoji(c, ch, x, y, size) { c.font = `${Math.round(size)}px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, x, y + size * .05); }
function glyph(c, name, ch, x, y, size) { const im = IMG[name]; c.imageSmoothingQuality = 'high'; if (im) c.drawImage(im, x - size * .6, y - size * .6, size * 1.2, size * 1.2); else { c.fillStyle = '#fff'; emoji(c, ch, x, y, size); } }
function poly(c, pts, shrink) {
  let p = pts; if (shrink && shrink !== 1) { const m = mid(pts); p = pts.map(q => [m[0] + (q[0] - m[0]) * shrink, m[1] + (q[1] - m[1]) * shrink]); }
  c.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length; i++) c.lineTo(X(p[i][0]), Y(p[i][1]));
}
function partial(c, pts, a, b) { // murtoviivan osa a..b (0..1) pituuden mukaan
  const L = [0]; for (let i = 1; i < pts.length; i++) L[i] = L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const T = L[L.length - 1], at = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  const p0 = at(a * T), p1 = at(b * T); c.moveTo(X(p0[0]), Y(p0[1]));
  for (let i = 1; i < pts.length - 1; i++) if (L[i] > a * T && L[i] < b * T) c.lineTo(X(pts[i][0]), Y(pts[i][1]));
  c.lineTo(X(p1[0]), Y(p1[1]));
}
function paintBg(c) {
  const th = V.th, im = IMG['tausta-' + V.R.themeId];
  if (im) { const k = Math.max(VW / im.width, VH / im.height); c.drawImage(im, (VW - im.width * k) / 2, (VH - im.height * k) / 2, im.width * k, im.height * k); return; }
  const g = c.createRadialGradient(VW / 2, VH * .45, 0, VW / 2, VH / 2, Math.hypot(VW, VH) * .6); g.addColorStop(0, th.bg[1]); g.addColorStop(1, th.bg[0]); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  let s = 12345; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.save();
  if (th.deco === 'stars') for (let i = 0; i < 260; i++) { c.globalAlpha = .2 + r() * .7; c.fillStyle = r() < .15 ? '#ffd9a0' : '#fff'; c.beginPath(); c.arc(r() * VW, r() * VH, (r() * 1.4 + .3) * DPR, 0, 7); c.fill(); }
  else if (th.deco === 'snow') for (let i = 0; i < 180; i++) { c.globalAlpha = .12 + r() * .35; c.fillStyle = '#fff'; c.beginPath(); c.arc(r() * VW, r() * VH, (r() * 3 + 1) * DPR, 0, 7); c.fill(); }
  else if (th.deco === 'grid') { c.globalAlpha = .07; c.strokeStyle = th.wall; c.lineWidth = DPR; const st = 44 * DPR; c.beginPath(); for (let x = 0; x < VW; x += st) { c.moveTo(x, 0); c.lineTo(x, VH); } for (let y = 0; y < VH; y += st) { c.moveTo(0, y); c.lineTo(VW, y); } c.stroke(); }
  else if (th.deco === 'paper') { c.globalAlpha = .5; c.strokeStyle = '#b8c8ee'; c.lineWidth = DPR; const st = 26 * DPR; c.beginPath(); for (let x = 0; x < VW; x += st) { c.moveTo(x, 0); c.lineTo(x, VH); } for (let y = 0; y < VH; y += st) { c.moveTo(0, y); c.lineTo(VW, y); } c.stroke(); c.globalAlpha = .6; c.strokeStyle = '#e89aa5'; c.lineWidth = 2 * DPR; c.beginPath(); c.moveTo(VW * .045, 0); c.lineTo(VW * .045, VH); c.stroke(); }
  else if (th.deco === 'sand') for (let i = 0; i < 900; i++) { c.globalAlpha = .05 + r() * .12; c.fillStyle = r() < .5 ? '#f3d58a' : '#000'; c.fillRect(r() * VW, r() * VH, (1 + r() * 3) * DPR, (1 + r() * 2) * DPR); }
  else if (th.deco === 'city') for (let i = 0; i < 70; i++) { c.globalAlpha = .05 + r() * .1; c.fillStyle = pick(['#ff72be', '#42f3ff', '#ffc94a']); const w = (20 + r() * 70) * DPR; c.fillRect(r() * VW, r() * VH, w, w * (.4 + r())); }
  else if (th.deco === 'drops') for (let i = 0; i < 120; i++) { c.globalAlpha = .06 + r() * .12; c.strokeStyle = '#7fe6b8'; c.lineWidth = DPR; c.beginPath(); c.arc(r() * VW, r() * VH, (4 + r() * 22) * DPR, 0, 7); c.stroke(); }
  else if (th.deco === 'leaves') for (let i = 0; i < 160; i++) { c.globalAlpha = .06 + r() * .14; c.fillStyle = pick(['#3f8f4f', '#8be29b', '#c9a24a']); const x = r() * VW, y = r() * VH, a = r() * 6, l = (8 + r() * 18) * DPR; c.beginPath(); c.ellipse(x, y, l, l * .42, a, 0, 7); c.fill(); }
  c.restore();
}
function paintStatic() {
  if (!V.R || !VW) return; V.uusi = true;
  const b = V.bgc.getContext('2d'); b.clearRect(0, 0, VW, VH); paintBg(b);
  const c = V.stat.getContext('2d'); c.clearRect(0, 0, VW, VH); c.drawImage(V.bgc, 0, 0);
  if (V.R.mode === 'maze') paintMaze(c); else if (V.R.mode === 'wires') paintWires(c); else if (V.R.mode === 'mirror') paintMirror(c); else uusiPaint(c);
}
function bar(c, pts, color, w, shrink) { // ovi tai portti: värillinen palkki käytävän poikki
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); poly(c, pts, shrink); c.strokeStyle = '#05080f'; c.lineWidth = w * 1.55; c.stroke();
  c.beginPath(); poly(c, pts, shrink); c.strokeStyle = color; c.lineWidth = w; c.stroke();
}
function drawKey(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.lineJoin = 'round';
  const shape = () => { c.beginPath(); c.arc(-s * .24, 0, s * .21, 0, 7); c.rect(-s * .06, -s * .065, s * .55, s * .13); c.rect(s * .34, 0, s * .09, s * .22); c.rect(s * .17, 0, s * .09, s * .16); };
  shape(); c.strokeStyle = '#05080f'; c.lineWidth = s * .17; c.stroke(); c.fillStyle = col; c.fill();
  c.beginPath(); c.arc(-s * .24, 0, s * .08, 0, 7); c.fillStyle = '#05080f'; c.fill(); c.restore();
}
function drawPortal(c, x, y, r, k) {
  const [col, g] = PORTAL[k % PORTAL.length];
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#05080f'; c.fill(); c.lineWidth = r * .34; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = r * .8; c.stroke(); c.shadowBlur = 0;
  c.fillStyle = col; c.font = `900 ${Math.round(r * 1.05)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g, x, y + r * .06);
}
function chevron(c, x, y, dx, dy, s, color) {
  const px = -dy, py = dx; c.lineCap = 'round'; c.lineJoin = 'round';
  const shape = () => { c.beginPath(); for (const o of [-.22, .2]) { c.moveTo(x + (o - .2) * s * dx + px * s * .3, y + (o - .2) * s * dy + py * s * .3); c.lineTo(x + (o + .12) * s * dx, y + (o + .12) * s * dy); c.lineTo(x + (o - .2) * s * dx - px * s * .3, y + (o - .2) * s * dy - py * s * .3); } };
  shape(); c.strokeStyle = '#05080f'; c.lineWidth = s * .3; c.stroke(); shape(); c.strokeStyle = color; c.lineWidth = s * .15; c.stroke();
}
function paintMaze(c) {
  const R = V.R, G = R.G, th = V.th, sc = V.sc, pipes = R.render === 'pipes', ent = new Set(V.ent.map(e => e.s));
  const special = new Set([...(R.bars || []).map(b => b.s), ...(R.gates || []).map(g => g.s)]);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (pipes) {
    const net = () => { c.beginPath(); G.sides.forEach((s, i) => { if (R.open[i] && s.b >= 0) { c.moveTo(X(G.cx[s.a]), Y(G.cy[s.a])); c.lineTo(X(G.cx[s.b]), Y(G.cy[s.b])); } }); V.ent.forEach((e, i) => { const cell = R.starts[i]; c.moveTo(X(G.cx[cell]), Y(G.cy[cell])); c.lineTo(V.badge[i].x, V.badge[i].y); }); };
    net(); c.strokeStyle = th.pipeEdge; c.lineWidth = sc * .66; if (!th.lane) { c.shadowColor = th.glow; c.shadowBlur = sc * .25; } c.stroke(); c.shadowBlur = 0;
    net(); c.strokeStyle = th.pipe; c.lineWidth = sc * .52; c.stroke();
    net(); c.strokeStyle = th.pipeIn; if (th.lane) { c.lineWidth = Math.max(1, sc * .05); c.setLineDash([sc * .16, sc * .2]); c.globalAlpha = .75; } else { c.lineWidth = sc * .16; c.globalAlpha = .55; } c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  } else {
    const t = document.createElement('canvas'); t.width = VW; t.height = VH; const f = t.getContext('2d'); f.fillStyle = th.floor;
    if (G.kind === 'square') f.fillRect(X(0), Y(0), G.W * sc, G.H * sc); else { f.beginPath(); for (let i = 0; i < G.n; i++) { f.moveTo(X(G.cx[i]) + sc * .7, Y(G.cy[i])); f.arc(X(G.cx[i]), Y(G.cy[i]), sc * (G.kind === 'circle' ? 1.05 : .7), 0, 7); } f.fill(); }
    c.globalAlpha = th.light ? .92 : .78; c.drawImage(t, 0, 0); c.globalAlpha = 1;
    c.beginPath(); G.sides.forEach((s, i) => { if (!R.open[i] && !ent.has(i)) poly(c, s.pts); });
    c.strokeStyle = th.wall; c.lineWidth = Math.max(2 * DPR, sc * (th.light ? .1 : .12)); if (th.glow) { c.shadowColor = th.glow; c.shadowBlur = sc * .32; } c.stroke(); c.shadowBlur = 0;
  }
  const isz = sc * (pipes ? .5 : .66);
  for (const b of R.bars || []) { c.shadowColor = KEYC[b.color]; c.shadowBlur = sc * .5; bar(c, G.sides[b.s].pts, KEYC[b.color], sc * .28, pipes ? .7 : .96); c.shadowBlur = 0; const m = mid(G.sides[b.s].pts); c.beginPath(); c.arc(X(m[0]), Y(m[1]), sc * .1, 0, 7); c.fillStyle = '#05080f'; c.fill(); }
  for (const a of R.arrows || []) { const m = mid(G.sides[a.s].pts), dx = G.cx[a.to] - G.cx[a.from], dy = G.cy[a.to] - G.cy[a.from], l = Math.hypot(dx, dy); chevron(c, X(m[0]), Y(m[1]), dx / l, dy / l, sc * .72, th.light ? '#e0263c' : '#ffe14a'); }
  for (const ic of R.icons) {
    const x = X(G.cx[ic.cell]), y = Y(G.cy[ic.cell]);
    if (ic.t === 'trap') {
      c.beginPath(); c.arc(x, y, isz * .62, 0, 7); c.fillStyle = th.light ? 'rgba(224,38,60,.16)' : 'rgba(255,70,90,.28)'; c.fill();
      if (th.trap === 'ink' && !IMG['ansa-' + R.themeId]) { c.fillStyle = '#10142a'; c.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, rr = isz * (.3 + ((ic.cell * 7 + k * 13) % 10) / 45); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
      else glyph(c, 'ansa-' + R.themeId, th.trap, x, y, isz * 1.05);
    } else if (ic.t === 'coin') { c.beginPath(); c.arc(x, y, isz * .56, 0, 7); c.fillStyle = th.light ? 'rgba(255,190,40,.3)' : 'rgba(255,201,74,.2)'; c.fill(); glyph(c, 'kerattava-' + R.themeId, th.coin, x, y, isz * .82); }
    else if (ic.t === 'key') { c.beginPath(); c.arc(x, y, isz * .78, 0, 7); c.fillStyle = KEYC[ic.color] + '40'; c.shadowColor = KEYC[ic.color]; c.shadowBlur = sc * .5; c.fill(); c.shadowBlur = 0; drawKey(c, x, y, isz * 1.4, KEYC[ic.color]); }
    else if (ic.t === 'portal') drawPortal(c, x, y, sc * .43, ic.color);
    else if (ic.t === 'hero') { c.beginPath(); c.arc(x, y, sc * .62, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.shadowColor = '#fff'; c.shadowBlur = sc * .9; c.fill(); c.shadowBlur = 0; glyph(c, 'seikkailija', '🤠', x, y, sc * .9);
      c.font = `900 ${Math.round(sc * .5)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.lineWidth = sc * .16; c.strokeStyle = '#05080f'; c.strokeText('LÄHTÖ', x, y - sc * 1.08); c.fillStyle = '#fff'; c.fillText('LÄHTÖ', x, y - sc * 1.08); } // renkaan (sc * .95) yläpuolelle
  }
  if (R.goal >= 0) {
    const x = X(G.cx[R.goal]), y = Y(G.cy[R.goal]), g = c.createRadialGradient(x, y, 0, x, y, sc * 1.25); g.addColorStop(0, 'rgba(255,214,90,.75)'); g.addColorStop(1, 'rgba(255,214,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, sc * 1.25, 0, 7); c.fill(); glyph(c, 'maali-' + R.themeId, th.goal, x, y, sc * (pipes ? .82 : .78));
  }
}
function paintWires(c) {
  const R = V.R, th = V.th, sc = V.sc; c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = th.light ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.28)'; c.beginPath(); c.roundRect(X(.25), Y(.2), (R.W - .5) * sc, (R.H - .35) * sc, sc * .3); c.fill();
  for (const pass of [0, 1]) for (const w of R.wires) { c.beginPath(); poly(c, w.pts); c.strokeStyle = pass ? th.wall : '#05080f'; c.lineWidth = sc * (R.cs || .6) * (pass ? .17 : .34); if (pass && th.glow) { c.shadowColor = th.glow; c.shadowBlur = sc * .12; } c.stroke(); c.shadowBlur = 0; }
  R.wires.forEach(w => { if (w.label < 0) { c.beginPath(); c.arc(X(w.pts[0][0]), Y(.62), sc * .16, 0, 7); c.fillStyle = '#5b6680'; c.fill(); c.strokeStyle = '#05080f'; c.lineWidth = sc * .05; c.stroke(); } });
  R.sockets.forEach(s => {
    const x = X(s.x), y = Y(R.H - .62);
    c.beginPath(); c.arc(x, y, sc * .3, 0, 7); c.fillStyle = '#0a0f1c'; c.fill(); c.strokeStyle = s.lamp ? '#ffd24a' : '#6b7690'; c.lineWidth = sc * .07; c.stroke();
    if (s.lamp) { const g = c.createRadialGradient(x, y, 0, x, y, sc * 1.1); g.addColorStop(0, 'rgba(255,214,90,.55)'); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, sc * 1.1, 0, 7); c.fill(); glyph(c, IMG['lamppu-pois'] ? 'lamppu-pois' : 'lamppu', '💡', x, y - sc * .05, sc * .62); }
  });
}
function lattice(o, p) { const m = o.s * .16, k = (o.s - 2 * m) / (V.R.n - 1); return [o.x + m + p[0] * k, o.y + m + p[1] * k]; }
function pathLine(c, o, pts, color, w, upto = 1) {
  const P = pts.map(p => lattice(o, p)), n = (P.length - 1) * upto;
  c.beginPath(); c.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i <= Math.floor(n); i++) c.lineTo(P[i][0], P[i][1]);
  const f = n - Math.floor(n); if (f > 0) { const a = P[Math.floor(n)], b = P[Math.floor(n) + 1]; c.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); }
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  return P;
}
function paintPanel(c, o, pts, title) {
  const th = V.th, ink = th.light ? '#1f2f6b' : '#f4f8ff';
  c.fillStyle = th.light ? 'rgba(255,255,255,.85)' : 'rgba(8,12,24,.82)'; c.strokeStyle = title ? '#ffc94a' : (th.light ? 'rgba(31,47,107,.35)' : 'rgba(255,255,255,.16)'); c.lineWidth = (title ? 3 : 1.5) * DPR;
  c.beginPath(); c.roundRect(o.x, o.y, o.s, o.s, o.s * .06); c.fill(); c.stroke();
  for (let i = 0; i < V.R.n; i++) for (let j = 0; j < V.R.n; j++) { const p = lattice(o, [i, j]); c.beginPath(); c.arc(p[0], p[1], o.s * .012, 0, 7); c.fillStyle = th.light ? 'rgba(31,47,107,.3)' : 'rgba(255,255,255,.22)'; c.fill(); }
  const w = o.s * .05; pathLine(c, o, pts, '#05080f', w * 1.5); const P = pathLine(c, o, pts, title ? '#ffc94a' : (th.light ? th.wall : th.wall), w);
  c.beginPath(); c.arc(P[0][0], P[0][1], w * 1.25, 0, 7); c.fillStyle = ink; c.fill(); c.strokeStyle = '#05080f'; c.lineWidth = w * .3; c.stroke();
  const a = P[P.length - 2], b = P[P.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  c.beginPath(); c.moveTo(b[0] + ux * w * 1.6, b[1] + uy * w * 1.6); c.lineTo(b[0] - ux * w * .6 - uy * w * 1.5, b[1] - uy * w * .6 + ux * w * 1.5); c.lineTo(b[0] - ux * w * .6 + uy * w * 1.5, b[1] - uy * w * .6 - ux * w * 1.5); c.closePath(); c.fillStyle = ink; c.fill(); c.stroke();
  if (title) { c.fillStyle = '#ffc94a'; c.font = `900 ${Math.round(o.s * .085)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(title, o.x + o.s / 2, o.y - o.s * .03); }
}
function paintMirror(c) { const R = V.R, m = V.mr; paintPanel(c, m.ref, R.ref, 'MALLI'); m.opt.forEach((o, i) => paintPanel(c, o, R.opts[i])); }

function drawBadge(c, i, now) {
  const b = V.badge[i]; if (!b) return; const st = V.mark[i], el = V.elim === i && !st;
  const live = S.phase === 'play', r = V.br * (live ? 1 + .05 * Math.sin(now / 160 + i) : 1);
  c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.fillStyle = el ? '#3a4254' : OPT[i]; c.shadowColor = st === 'ok' ? '#4dffa0' : el ? 'transparent' : OPT[i]; c.shadowBlur = st === 'ok' ? r * 1.6 : r * .7; c.fill(); c.shadowBlur = 0;
  c.lineWidth = r * (st ? .2 : .13); c.strokeStyle = st === 'ok' ? '#4dffa0' : st === 'bad' ? '#ff5a6e' : 'rgba(5,8,15,.9)'; c.stroke();
  if (b.inCell && V.R.render !== 'pipes') { // maaliruudun seinät kirjaimen päälle, jotta aukon suunta näkyy
    const R = V.R, G = R.G; c.lineCap = 'round'; for (const [col, w] of [['rgba(5,8,15,.9)', .24], [V.th.wall, .12]]) { c.beginPath(); G.sides.forEach((s, k) => { if ((s.a === R.goals[i] || s.b === R.goals[i]) && !R.open[k]) poly(c, s.pts); }); c.strokeStyle = col; c.lineWidth = V.sc * w; c.stroke(); } }
  c.fillStyle = '#06101c'; c.font = `900 ${Math.round(r * 1.22)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LET[i], b.x, b.y + r * .07);
  if (el) { c.strokeStyle = '#ff5a6e'; c.lineWidth = r * .22; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x - r, b.y - r); c.lineTo(b.x + r, b.y + r); c.stroke(); }
  if (st) { const x = b.x + r * .85, y = b.y - r * .85, q = r * .52; c.beginPath(); c.arc(x, y, q, 0, 7); c.fillStyle = st === 'ok' ? '#4dffa0' : '#ff5a6e'; c.fill(); c.strokeStyle = '#05080f'; c.lineWidth = q * .22; c.stroke();
    c.strokeStyle = '#05080f'; c.lineWidth = q * .3; c.lineCap = 'round'; c.beginPath(); if (st === 'ok') { c.moveTo(x - q * .45, y); c.lineTo(x - q * .1, y + q * .38); c.lineTo(x + q * .5, y - q * .35); } else { c.moveTo(x - q * .38, y - q * .38); c.lineTo(x + q * .38, y + q * .38); c.moveTo(x + q * .38, y - q * .38); c.lineTo(x - q * .38, y + q * .38); } c.stroke(); }
  const R = V.R;
  if (R.speeds && V.chip) { const k = R.speeds[i], q = V.chip[i], w = V.chip.w, h = V.chip.h; c.beginPath(); c.roundRect(q.x - w / 2, q.y - h / 2, w, h, h / 2); c.fillStyle = 'rgba(5,8,15,.9)'; c.fill(); c.strokeStyle = OPT[i]; c.lineWidth = V.br * .12; c.stroke();
    glyph(c, RACEIMG[k], RACER[k], q.x - w * .23, q.y, h * .74); c.fillStyle = '#fff'; c.font = `800 ${Math.round(V.br * 1.12)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(RACEX[k], q.x + w * .2, q.y + V.br * .07); }
  if (V.val[i]) { // matka, aika tai saalis badgen viereen
    c.font = `900 ${Math.round(r * .78)}px ${FONT}`; const w = c.measureText(V.val[i]).width + r * .9, h = r * 1.3;
    let x = b.x + (b.inCell ? 0 : (R.mode === 'maze' ? -b.nx : 0) * r * 2.5), y = b.y + (b.inCell ? -r * 2.1 : (R.mode === 'maze' ? -b.ny : 1) * r * 2.5);
    x = clamp(x, w / 2 + 4, VW - w / 2 - 4); y = clamp(y, h / 2 + 4, VH - h / 2 - 4);
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = 'rgba(5,8,15,.9)'; c.fill(); c.strokeStyle = st === 'ok' ? '#4dffa0' : OPT[i]; c.lineWidth = 2 * DPR; c.stroke();
    c.fillStyle = st === 'ok' ? '#4dffa0' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(V.val[i], x, y + r * .05);
  }
}
function cross(c, x, y, s) { c.lineCap = 'round'; for (const [col, w] of [['#05080f', .34], ['#ff5a6e', .2]]) { c.strokeStyle = col; c.lineWidth = s * w; c.beginPath(); c.moveTo(x - s * .4, y - s * .4); c.lineTo(x + s * .4, y + s * .4); c.moveTo(x + s * .4, y - s * .4); c.lineTo(x - s * .4, y + s * .4); c.stroke(); } }

/* ---------- ratkaisun näyttö: jokainen vaihtoehto vuorollaan ---------- */
function routePts(it) { // reitin pisteet kuvapisteinä; lasketaan uudelleen, jos ikkunan koko muuttuu kesken paljastuksen
  const R = S.R, G = R.G, r = it.r, skip = it.skip; if (!r) return; let pts;
  if (r.pts) { pts = r.pts.map(p => [X(p[0]), Y(p[1])]); if (R.mode === 'memory') pts.unshift([V.badge[it.i].x, V.badge[it.i].y]); }
  else { pts = r.cells.map(c => [X(G.cx[c]), Y(G.cy[c])]); if (R.starts) pts.unshift([V.badge[it.i].x, V.badge[it.i].y]); }
  const L = [0]; for (let k = 1; k < pts.length; k++) L[k] = L[k - 1] + (skip.has(k - 1) ? 0 : Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  it.pts = pts; it.L = L;
}
function startReveal() {
  S.phase = 'reveal'; const R = S.R, items = []; let t = 300;
  $('vTitle').textContent = 'Ratkaisu';
  if (R.mode === 'mirror') { R.routes.forEach((r, i) => { items.push({ i, t0: t, dur: 750, ok: r.ok }); t += 750 + 400; }); }
  else {
    const maxV = R.anim === 'race' ? Math.max(...R.routes.map(r => parseFloat(r.val.replace(',', '.')))) : 0;
    R.routes.forEach((r, i) => {
      const it = { i: R.anim === 'hero' ? R.correct : i, r, skip: new Set(r.jumps || []), ok: r.ok, hero: R.anim === 'hero' }; routePts(it);
      const units = it.L[it.L.length - 1] / V.sc, v = r.val ? parseFloat(r.val.replace(',', '.')) : 0;
      const dur = R.anim === 'race' ? clamp(2100 * v / maxV, 900, 2100) : R.anim === 'hero' ? clamp(units * 26, 2200, 4200) : clamp(units * 24, 850, 1900);
      items.push(Object.assign(it, { t0: t, dur, v }));
      t += dur + 520;
    });
  }
  V.rev = { t0: performance.now(), items, end: t + 200, cur: -1 };
}
function revealDone() { if (V.done) return; V.done = true; for (let i = 0; i < 4; i++) V.mark[i] = i === S.R.correct ? 'ok' : 'bad'; verdict(); }
function revealFrame(c, now) {
  const rv = V.rev; if (!rv) return; const R = S.R, G = R.G, el = (now - rv.t0) * SP, sc = V.sc;
  const jono = V.done ? [...rv.items].sort((a, b) => !!a.ok - !!b.ok) : rv.items; // valmiissa ratkaisussa oikea reitti päällimmäiseksi: himmeät reitit eivät katkaise sitä
  for (let k = 0; k < jono.length; k++) {
    const it = jono[k]; if (el < it.t0) break;
    const p = clamp((el - it.t0) / it.dur, 0, 1), done = p >= 1, col = OPT[it.i];
    if (rv.cur < k) rv.cur = k;
    const dim = V.done && !it.ok ? .22 : 1;
    if (R.mode === 'mirror') {
      const o = V.mr.opt[it.i]; c.globalAlpha = .85; pathLine(c, o, R.truth[it.i], 'rgba(77,255,160,.55)', o.s * .12, p); c.globalAlpha = 1;
      if (done) { c.lineWidth = 4 * DPR; c.strokeStyle = it.ok ? '#4dffa0' : '#ff5a6e'; c.beginPath(); c.roundRect(o.x, o.y, o.s, o.s, o.s * .06); c.stroke(); }
    } else {
      const d = it.L[it.L.length - 1] * p, w = R.mode === 'wires' ? sc * (R.cs || .6) * .3 : sc * (R.render === 'pipes' ? .3 : .3);
      c.globalAlpha = dim; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [color, lw, blur] of [['#05080f', w * 1.5, 0], [V.done && it.ok ? '#4dffa0' : col, w, sc * .5]]) {
        c.beginPath(); let pen = false, hx = it.pts[0][0], hy = it.pts[0][1];
        for (let s = 1; s < it.pts.length; s++) {
          if (it.L[s - 1] >= d && s > 1) break;
          if (it.skip.has(s - 1)) { pen = false; hx = it.pts[s][0]; hy = it.pts[s][1]; continue; }
          const a = it.pts[s - 1], b = it.pts[s], seg = it.L[s] - it.L[s - 1], f = seg ? clamp((d - it.L[s - 1]) / seg, 0, 1) : 1;
          if (!pen) { c.moveTo(a[0], a[1]); pen = true; }
          hx = a[0] + (b[0] - a[0]) * f; hy = a[1] + (b[1] - a[1]) * f; c.lineTo(hx, hy);
        }
        c.strokeStyle = color; c.lineWidth = lw; c.shadowColor = color; c.shadowBlur = blur; c.stroke(); c.shadowBlur = 0; it.hx = hx; it.hy = hy;
      }
      if (!done) { c.beginPath(); c.arc(it.hx, it.hy, w * .95, 0, 7); c.fillStyle = '#fff'; c.shadowColor = col; c.shadowBlur = sc * .8; c.fill(); c.shadowBlur = 0;
        if (R.speeds) glyph(c, RACEIMG[R.speeds[it.i]], RACER[R.speeds[it.i]], it.hx, it.hy - sc * .2, sc * 1.15); else if (it.hero || R.mode === 'ice') glyph(c, 'seikkailija', '🤠', it.hx, it.hy, sc * 1.1); }
      c.globalAlpha = 1;
      // juokseva lukema
      if (R.kind === 'shortest') V.val[it.i] = fi(it.v * p).replace(',0', '') + (done ? '' : '…');
      else if (R.kind === 'race') V.val[it.i] = fi(it.v * p) + ' s';
      else if (R.kind === 'coins') { let n = 0; const upto = Math.floor((it.r.cells.length) * p); for (let q = 0; q < upto; q++) if (it.r.count[q]) n++; it.n = n; V.val[it.i] = n + ' kpl'; }
      if (it.hero && !done) { const seg = it.L.findIndex(l => l > d) - 1; if (it.skip.has(seg - 1) && it.warp !== seg) { it.warp = seg; } }
      if (done && it.r.fail) { const f = it.r.fail; let x, y;
        if (f.cell != null) { x = X(G.cx[f.cell]); y = Y(G.cy[f.cell]); } else { const m = mid(G.sides[f.s].pts); x = X(m[0]); y = Y(m[1]); if (f.t === 'wall') { c.beginPath(); poly(c, G.sides[f.s].pts); c.strokeStyle = '#ff5a6e'; c.lineWidth = sc * .2; c.shadowColor = '#ff5a6e'; c.shadowBlur = sc * .5; c.stroke(); c.shadowBlur = 0; } }
        c.globalAlpha = dim; cross(c, x, y, sc * .9); c.globalAlpha = 1; }
      if (done && it.r.pts && !it.ok && R.mode !== 'memory') { c.globalAlpha = dim; cross(c, it.hx, it.hy + (R.mode === 'wires' ? sc * .35 : 0), sc * .7); c.globalAlpha = 1; }
    }
    if (done && !it.fin) { it.fin = true; if (!it.hero && R.anim !== 'race' && R.kind !== 'coins') { V.mark[it.i] = it.ok ? 'ok' : 'bad'; } else if (it.hero) { V.mark[it.i] = 'ok'; } }
  }
  if (V.done && R.mode === 'wires') { const s = R.sockets.find(s => s.lit), x = X(s.x), y = Y(R.H - .62), g = c.createRadialGradient(x, y, 0, x, y, sc * 1.6); g.addColorStop(0, 'rgba(255,224,110,.8)'); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, sc * 1.6, 0, 7); c.fill(); glyph(c, 'lamppu', '💡', x, y - sc * .05, sc * .72); }
  if (el >= rv.end) revealDone();
}
function fogFrame(c, now) {
  if (V.fogA <= 0) return; if (!['intro', 'play', 'grace'].includes(S.phase)) V.fogA = Math.max(0, V.fogA - .03);
  const f = V.fog.getContext('2d'), R = V.R, t = (now - V.t0) / 1000 * SP; f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, VW, VH);
  f.fillStyle = V.th.light ? '#cfd3da' : '#04060c'; f.fillRect(0, 0, VW, VH); f.globalCompositeOperation = 'destination-out';
  const w = R.mode === 'maze' ? R.G.W * V.sc : VW * .9, h = R.mode === 'maze' ? R.G.H * V.sc : VH * .85, rad = Math.min(w, h) * (R.tier ? .23 : .27);
  for (const l of V.lights) { const x = VW / 2 + w * .46 * Math.sin(t * l.wx + l.px), y = VH / 2 + h * .44 * Math.sin(t * l.wy + l.py), g = f.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.65, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.beginPath(); f.arc(x, y, rad, 0, 7); f.fill(); }
  c.globalAlpha = V.fogA * .985; c.drawImage(V.fog, 0, 0); c.globalAlpha = 1;
  if (R.mode === 'maze' && R.goal >= 0) { c.globalAlpha = V.fogA; glyph(c, 'maali-' + R.themeId, V.th.goal, X(R.G.cx[R.goal]), Y(R.G.cy[R.goal]), V.sc * .8); c.globalAlpha = 1; }
}
function goalSpots() { // kohteet, joihin katse pitää saada heti kierroksen alussa
  const R = V.R, sc = V.sc;
  if (R.mode === 'maze') {
    if (R.goal >= 0) return [{ x: X(R.G.cx[R.goal]), y: Y(R.G.cy[R.goal]), r: sc * .9, t: 'MAALI' }];
    const h = (R.icons || []).find(i => i.t === 'hero'); return h ? [{ x: X(R.G.cx[h.cell]), y: Y(R.G.cy[h.cell]), r: sc * .95, t: '' }] : [];
  }
  if (R.mode === 'wires') return R.sockets.filter(s => s.lamp).map(s => ({ x: X(s.x), y: Y(R.H - .62), r: sc * .5, t: '' }));
  return uusiSpot(R);
}
function goalRing(c, x, y, r, w, a) {
  c.globalAlpha = clamp(a, 0, 1); c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = 'rgba(5,8,15,.85)'; c.lineWidth = w * 1.9; c.stroke();
  c.strokeStyle = '#ffd24a'; c.shadowColor = '#ffd24a'; c.shadowBlur = w * 2.5; c.lineWidth = w; c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1;
}
function goalFrame(c, now) { // alussa renkaat supistuvat maaliin ja muu kartta himmenee hetkeksi, sen jälkeen maalin ympärillä sykkii rengas
  if (S.phase !== 'play') return; const spots = goalSpots(); if (!spots.length) return;
  const t = (now - V.t0) / 1000 * SP, sc = V.sc, far = Math.min(VW, VH) * .45;
  c.save(); c.lineCap = 'round';
  if (t < 1.3 && spots.length === 1) {
    const s = spots[0], a = .58 * Math.min(1, (1.3 - t) / .45) * Math.min(1, t / .12), g = c.createRadialGradient(s.x, s.y, s.r * 1.6, s.x, s.y, s.r * 5.5);
    g.addColorStop(0, 'rgba(3,5,10,0)'); g.addColorStop(1, `rgba(3,5,10,${a})`); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  }
  for (const s of spots) {
    for (let j = 0; j < 3; j++) { const u = (t - j * .26) / .85; if (u <= 0 || u >= 1) continue; const e = 1 - Math.pow(1 - u, 3); goalRing(c, s.x, s.y, s.r + far * (1 - e), sc * (.09 + .1 * e), Math.min(1, u / .12) * (u > .85 ? (1 - u) / .15 : 1)); }
    const on = clamp((t - .85) / .35, 0, 1);
    if (on > 0) { goalRing(c, s.x, s.y, s.r * (1 + .07 * Math.sin(t * 5.5)), sc * .1, on); if (t > 1.5) { const p = (t - 1.5) % 2.2 / 2.2; goalRing(c, s.x, s.y, s.r * (1 + 1.4 * p), sc * .06, (1 - p) * .75); } }
    if (s.t && t < 3.4) {
      const a = Math.min(1, t / .2) * clamp((3.4 - t) / .5, 0, 1), pop = t < .35 ? 1 + .35 * (1 - t / .35) : 1, fs = Math.round(sc * .6 * pop);
      c.font = `800 ${fs}px ${FONT}`; const w = c.measureText(s.t).width + fs * .9, h = fs * 1.45;
      let y = s.y - s.r - h * .95; if (y < h * .7) y = s.y + s.r + h * .95; const x = clamp(s.x, w / 2 + 6, VW - w / 2 - 6);
      c.globalAlpha = a; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = '#ffd24a'; c.shadowColor = '#ffd24a'; c.shadowBlur = fs * .6; c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#06101c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.t, x, y + fs * .05); c.globalAlpha = 1;
    }
  }
  c.restore();
}
function gatesFrame(c) {
  const R = V.R; if (!R.gates) return; const G = R.G, sc = V.sc;
  for (const g of R.gates) {
    const target = g.st[V.gatePh] ? 1 : 0; g.f += (target - g.f) * .16; const open = 1 - g.f, pts = G.sides[g.s].pts, k = R.render === 'pipes' ? .7 : .96, m = mid(pts), P = pts.map(q => [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]);
    c.lineCap = 'round';
    for (const [col, w] of [['#05080f', sc * .32], ['#ff9a3c', sc * .2]]) { c.strokeStyle = col; c.lineWidth = w; c.shadowColor = '#ff9a3c'; c.shadowBlur = col === '#ff9a3c' ? sc * .4 : 0;
      c.beginPath(); partial(c, P, 0, .5 - open * .36); c.stroke(); c.beginPath(); partial(c, P, .5 + open * .36, 1); c.stroke(); }
    c.shadowBlur = 0;
  }
}
function frame(now) {
  requestAnimationFrame(frame); V.last = now;
  if (!V.R || !VW || $('play').classList.contains('hidden')) return;
  // 144 Hz:n näytöllä piirretään joka toinen ruutu; kun kartta ei liiku (kierroksen alkukortti, valmis tulos), riittää neljä kertaa sekunnissa
  if (now - V.piir < (V.hide || S.phase === 'verdict' && now - S.vt > 1500 ? 250 : 12)) return; V.piir = now;
  tick(now);
  if (S.phase === 'verdict' && now - S.vt > 1500 / SP && !V.uusi) return; // ratkaisu on paikallaan: samaa kuvaa ei piirretä uudelleen (koon muutos ja myöhässä tullut kuva piirtävät, ks. paintStatic)
  V.uusi = false;
  cx.clearRect(0, 0, VW, VH);
  if (V.hide) { cx.drawImage(V.bgc, 0, 0); return; }
  cx.save(); kaantoFrame(cx, now); // !peili kääntää kartan
  cx.drawImage(V.stat, 0, 0);
  gatesFrame(cx); uusiFrame(cx, now); fogFrame(cx, now); pimeaFrame(cx, now); goalFrame(cx, now); revealFrame(cx, now); uusiPaalle(cx, now);
  for (let i = 0; i < 4; i++) drawBadge(cx, i, now);
  cx.restore();
}
requestAnimationFrame(frame);
