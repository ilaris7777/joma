/* Virtuaalikello ja bottichat Ristinollaturnauksen testeihin (ladataan sivulle ennen pelin skriptejä, vain testit).
   __v.aja(ms) ajaa pelin ajastimia eteenpäin heti ilman odottelua. __bot.kaynnista({...}) panee katsojat pelaamaan. */
(() => {
  let t = 1000, id = 1; const q = new Map(), d0 = Date.now();
  window.setTimeout = (f, ms = 0, ...a) => { q.set(id, { at: t + Math.max(0, +ms || 0), f, a }); return id++; };
  window.setInterval = (f, ms = 0, ...a) => { q.set(id, { at: t + Math.max(1, +ms || 0), f, a, v: Math.max(1, +ms || 0) }); return id++; };
  window.clearTimeout = window.clearInterval = i => q.delete(i);
  window.requestAnimationFrame = f => window.setTimeout(() => f(t), 100); window.cancelAnimationFrame = i => q.delete(i);
  performance.now = () => t; Date.now = () => d0 + t;
  const V = window.__v = { virheet: [], nyt: () => t, aja(ms, stop) { const l = t + ms; for (;;) { let m = null, k; for (const [i, e] of q) if (e.at <= l && (!m || e.at < m.at)) { m = e; k = i; } if (!m) break; t = Math.max(t, m.at); if (m.v) m.at = t + m.v; else q.delete(k); try { typeof m.f === 'function' && m.f(...m.a); } catch (e) { V.virheet.push(String(e.stack || e)); } if (stop?.()) return true; } t = l; return !!stop?.(); } };
  addEventListener('error', e => /ResizeObserver/.test(e.message) || V.virheet.push(String(e.message)));

  const R = Math.random, N = 20;
  const B = window.__bot = { viive: 8, poissa: new Set(), muisti: new Map(), siirtoja: 0,
    ruutu(b, v, taito) { const A = RistiSaannot, P = [0, 1, 8, 60, 600, 1e5]; let best = -1, bs = -1; const lahi = new Set();
      b.forEach((m, k) => { if (m) { const x = k % N, y = k / N | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && !b[Y * N + X]) lahi.add(Y * N + X); } } });
      for (const k of lahi) { let p = R() * 6; for (const [w, c] of [[v, 1.1], [3 - v, .9]]) { b[k] = w; if (w === v || R() < taito) for (let d = 0; d < 4; d++) { const s = A.suora(b, k, d); if (s.cells.length >= 5) p += 1e5 * c; else if (s.auki) p += P[s.cells.length] * (s.auki === 2 ? 2.5 : 1) * c; } b[k] = 0; } if (p > bs) { bs = p; best = k; } }
      return best < 0 ? 189 + (R() * 3 | 0) : best; },
    /* pelaajat ja katsojat: osallistuminen P, siirron unohtaminen U */
    kaynnista({ pelaajat, katsojat = 0, P = .97, U = .02, juonto = '' }) {
      const RN = window.RN, S = RN.S, O = RN.O, kaikki = [...pelaajat, ...Array.from({ length: katsojat }, (_, i) => 'Katsoja' + (i + 1))], tee = new Set(), d = u => u === juonto ? 0 : B.viive;
      const taito = Object.fromEntries(kaikki.map(u => [u.toLowerCase(), .55 + .43 * R()])), later = (f, s) => setTimeout(f, s * 1000), kerran = k => !tee.has(k) && tee.add(k), miete = () => 1.5 + 5 * Math.exp(.5 * Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.28 * R()));
      setInterval(() => {
        const L = 'l' + S.lohko;
        if (S.phase === 'bracket' && S.aanestys && kerran(L + 's')) kaikki.forEach(u => { if (R() < .6) later(() => RN.chat(u, String(5 + (R() * 5 | 0))), d(u) + 2 + 5 * R()); });
        if (S.phase === 'bet' && kerran(L + 'v')) kaikki.forEach(u => { if (B.poissa.has(u) || R() > P) return; later(() => RN.chat(u, S.toka ? (R() < .5 ? 1 : 2) + ' ' + (R() < .5 ? 3 : 4) : String(S.betPair[R() < .5 ? 0 : 1])), d(u) + 3 + 12 * R()); });
        if (S.phase === 'play') for (const G of O.kaynnissa()) { if (G.done || G.tauko || !kerran('t' + G.i + '_' + G.turnId)) continue; const id = G.turnId;
          for (const p of G.kumpi ? [0, 1] : [G.turn]) { const u = O.pelaajat(G)[p]; if (!B.poissa.has(u) && !B.poissa.has(S.players.get(u).name) && R() > U) later(() => { if (S.phase !== 'play' || G.turnId !== id) return; const k = B.ruutu(G.board, p + 1, taito[u] ?? .8); B.siirtoja++; RN.chat(S.players.get(u).name, RistiSaannot.ruutu(k).toLowerCase()); }, d(u) + miete()); }
          kaikki.filter(u => !O.pelaajat(G).includes(u.toLowerCase())).forEach(u => { if (R() < .12) later(() => { if (S.phase !== 'play' || G.done || !G.board) return; if (R() < .3) RN.chat(u, String(1 + (R() * 4 | 0))); else RN.chat(u, RistiSaannot.ruutu(B.ruutu(G.board, G.turn + 1, .9)).toLowerCase()); }, d(u) + 2 + 5 * R()); }); }
        if (S.phase === 'result' && S.drinkStart && kerran(L + 'j')) S.drinkers.forEach(x => { if (R() < .85) later(() => RN.chat(x.name, '!juotu'), d(x.name) + 3 + 6 * R()); });
      }, 250);
    } };
})();
