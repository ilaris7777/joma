/* Ristinollaturnaus: ottelu laudalla (RistiOttelu). Yksi iso lauta (#play) tai isossa turnauksessa kaksi ottelua rinnakkain (#duo).
   Peli (peli.js) antaa apufunktionsa oliossa R ja saa takaisin aloituksen, siirrot, luovutuksen ja muistiin tallennettavan tilan.
   Ottelun kulku: normaali tahti → loppukiri (10 s siirtoa kohden) → 3 viimeistä siirtoa kummallekin → pisin suora ratkaisee. */
window.RistiOttelu = R => {
  'use strict';
  const { S, $, esc, pname, setRing, JNO } = R, { N, COLS, RAJAT, KIRI_AIKA, VIIME, ruutu } = RistiSaannot;
  const nyt = () => performance.now(), MERKKI = ['✕', '◯'], KY = ['x', 'o'];
  const uusi = i => ({ i, board: null, turn: 0, start: 0, moves: 0, line: null, last: -1, turnId: 0, turnEnd: 0, secs: 0, t0: 0, vt: 0, kiri: false, viim: null, ohi: 0, kumpi: false, lisa: 0, erat: [0, 0], done: false, tauko: false, w: null, l: null, how: '', selos: '', ilmo: 0 });
  const pelit = [uusi(0), uusi(1)];
  // S.board, S.turn, S.turnEnd… = ensimmäinen ottelu (testit ja vanhat kutsut)
  for (const k of ['board', 'turn', 'moves', 'line', 'last', 'turnEnd', 'turnId']) Object.defineProperty(S, k, { configurable: true, enumerable: true, get: () => pelit[0][k], set: v => { pelit[0][k] = v; } });
  const mm = G => G.i ? S.toka : S.cur, parit = m => [m.a, m.b], pelaajat = G => parit(mm(G));
  const kaynnissa = () => S.toka ? pelit : pelit.slice(0, 1);
  const finaali = m => m.r === S.rounds.length - 1, laji = G => finaali(mm(G)) ? 'sarja' : S.saanto === 'pika' ? 'pika' : S.toka ? 'pari' : 'tavallinen';
  const omaPeli = u => kaynnissa().find(G => mm(G) && pelaajat(G).includes(u));

  /* ---------- ruutu ---------- */
  const duo = G => $('duo').children[1].children[G.i];
  const ui = { // yksi lauta tai rinnakkainen: sama tieto eri paikoissa
    cell: (G, k) => $((G.i ? 'd' : S.toka ? 'e' : 'c') + k),
    lauta: G => S.toka ? duo(G).querySelector('.lauta') : $('boardWrap'),
    feed: G => S.toka ? duo(G).querySelector('.dfeed') : $('feed'),
    kortti: (G, p) => S.toka ? duo(G).querySelector('.dp.' + KY[p]) : $(p ? 'pcO' : 'pcX'),
    ohita: G => S.toka ? duo(G).querySelector('.ohita') : $('ohita')
  };
  function lautaHtml(G) {
    const e = G.i ? 'd' : S.toka ? 'e' : 'c'; let h = '<div class="lb"></div>' + [...COLS].map(c => `<div class="lb">${c}</div>`).join('');
    for (let y = 0; y < N; y++) { h += `<div class="lb">${y + 1}</div>`; for (let x = 0; x < N; x++) h += `<div class="c${x % 5 === 4 ? ' v5' : ''}${y % 5 === 4 ? ' h5' : ''}" id="${e}${y * N + x}"></div>`; }
    ui.lauta(G).innerHTML = h;
    G.board.forEach((v, k) => { if (v) merkki(G, k, v - 1); });
    if (G.last >= 0) ui.cell(G, G.last)?.classList.add('last'); G.line?.forEach(k => ui.cell(G, k)?.classList.add('win'));
  }
  const merkki = (G, k, p) => { const c = ui.cell(G, k); c.textContent = MERKKI[p]; c.classList.remove('haamu', 'hX', 'hO'); c.classList.add(p ? 'O' : 'X'); };
  const vuoroHtml = (G, i) => `Vuorossa <span class="${KY[i]}">${esc(pname(pelaajat(G)[i]))} ${MERKKI[i]}</span>: kirjoita ruutu, esim. <code>j10</code>`;
  function sovita() { // pitkä nimi voi rivittää bannerin: varataan molempien vuorojen korkein ja pienennetään lautaa sen verran
    const bn = $('banner');
    for (let k = 0; k < 2; k++) { bn.style.minHeight = ''; let h = 0; for (const i of [0, 1]) { bn.innerHTML = vuoroHtml(pelit[0], i); h = Math.max(h, bn.offsetHeight); } bn.style.minHeight = h + 'px'; $('play').style.setProperty('--bh', h + 'px'); }
  }
  function kortit(G) {
    const m = mm(G); if (!m) return;
    pelaajat(G).forEach((id, p) => {
      const c = ui.kortti(G, p), pl = S.players.get(id), dr = S.juomat.get(id), vuoro = !G.done && !G.tauko && S.phase === 'play' && (G.kumpi || G.turn === p); if (!pl || !c) return;
      const voitti = G.done ? G.w === id : G.tauko && G.era === p, erat = finaali(m) ? `<span class="era">Erät ${G.erat[p]}</span>` : '';
      const var3 = pl.warn ? `${S.toka ? 'Varoitus' : 'Varoitukset'} <b>${pl.warn}/3</b>` : '', pit = G.viim != null ? `${S.toka ? 'Pisin' : 'Pisin suora'} <b>${RistiSaannot.pisin(G.board, p + 1)}</b>` : '';
      c.querySelector('.nm').textContent = pl.name; c.classList.toggle('turn', vuoro || voitti); c.classList.toggle('havisi', G.done && !voitti);
      c.querySelector('.tag').textContent = voitti ? G.done ? 'Voittaja' : 'Erävoitto' : 'Sinun vuorosi';
      const rivit = [erat, pit, var3, !S.toka && dr ? `🍺 ${esc(dr)}` : ''].filter(Boolean);
      c.querySelector('.wr').innerHTML = S.toka ? rivit.join(' · ') : rivit.map(r => `<div>${r}</div>`).join('');
      if (!S.toka) c.querySelector('.ring').style.visibility = vuoro ? '' : 'hidden';
    });
    if (S.toka) duo(G).querySelector('.ring').style.visibility = G.done || S.phase !== 'play' ? 'hidden' : '';
  }
  function feed(G, html) { G.selos = html ?? G.selos;
    const t = G.done || G.tauko ? '' : G.viim != null ? `<span class="tahti kova">Viimeiset siirrot: ${Math.ceil(G.viim / 2)} / pelaaja</span>` : G.kiri ? `<span class="tahti">${S.saanto === 'pika' ? 'Pikaottelu' : 'Loppukiri'} ${Math.min(R.turnSec(), KIRI_AIKA)} s</span>` : '';
    ui.feed(G).innerHTML = t + `<span>${G.selos}</span>`; }
  function banneri(G) { if (S.toka || G.done || G.tauko || nyt() < G.ilmo) return; $('banner').innerHTML = G.kumpi ? 'Kumpi ehtii ensin? Kirjoita ruutu, esim. <code>j10</code>' : vuoroHtml(G, G.turn); }
  function ilmoita(G, t, ms = 5000) { if (S.toka) return feed(G, `<b class="huom">${t}</b>`); G.ilmo = nyt() + ms; $('banner').innerHTML = `<span class="pieni">${t}</span>`; R.later(() => banneri(G), ms + 30); }

  /* ---------- kulku ---------- */
  const SAANNOT = { pika: ['Pikaottelu', '10 sekuntia siirtoa kohden'], valmis: ['Valmis alku', 'kummallakin on 3 merkkiä valmiina'], tupla: ['Tuplavastaus', '◯ aloittaa kahdella siirrolla'] };
  function era(G) { // uusi lauta: ottelun tai finaalierän alku
    Object.assign(G, { board: S.saanto === 'valmis' ? RistiSaannot.valmisAlku() : new Int8Array(N * N), turn: G.start, moves: 0, line: null, last: -1, kiri: false, viim: null, ohi: 0, kumpi: false, lisa: S.saanto === 'tupla' ? 1 : 0, tauko: false, t0: nyt(), selos: '', ilmo: 0 });
    lautaHtml(G); R.yleiso.alku(G);
    feed(G, S.saanto === 'tupla' && S.toka ? 'Tuplavastaus: ◯ aloittaa kahdella siirrolla' : '');
  }
  function aloita() {
    S.phase = 'play'; R.show(S.toka ? 'duo' : 'play'); R.nextBtn('');
    for (const G of kaynnissa()) { Object.assign(G, uusi(G.i), { turnId: G.turnId }); era(G); }
    if (!S.toka) sovita();
    for (const G of kaynnissa()) { vuoro(G); if (!S.toka && finaali(S.cur)) ilmoita(G, 'Finaali: kaksi erävoittoa ratkaisee mestaruuden'); else if (S.saanto) ilmoita(G, SAANNOT[S.saanto].join(': ')); }
  }
  function vuoro(G) {
    if (S.phase !== 'play' || G.done) return;
    const raja = RAJAT[laji(G)], ku = (nyt() - G.t0) / 1000;
    if (G.turn === G.start) { // tahti muuttuu vain aloittajan vuorolla: molemmat saavat yhtä monta siirtoa
      if (!G.kiri && ku >= raja.kiri) { G.kiri = true; if (S.saanto !== 'pika' && R.turnSec() > KIRI_AIKA) ilmoita(G, `Loppukiri! Siirtoaika on nyt ${KIRI_AIKA} s`); }
      if (G.viim == null && ku >= raja.loppu) { G.viim = VIIME * 2; ilmoita(G, `Viimeiset ${VIIME} siirtoa kummallekin, pisin suora ratkaisee`, 7000); }
    }
    if (G.viim === 0) return pisinRatkaisee(G);
    G.secs = G.kiri || G.ohi || G.kumpi ? Math.min(R.turnSec(), KIRI_AIKA) : R.turnSec();
    G.vt = nyt(); G.turnEnd = G.vt + G.secs * 1000; G.turnId++; G.odottaa = false;
    banneri(G); feed(G); kortit(G); ui.ohita(G).classList.add('hidden'); R.tallenna();
  }
  const juontajanVuoro = G => !G.kumpi && R.onJuontaja(pelaajat(G)[G.turn]);
  let edel = nyt();
  setInterval(() => { // myös piilossa olevassa ikkunassa: ei requestAnimationFramea
    const t = nyt(), dt = t - edel; edel = t; if (S.phase !== 'play') return;
    const tauko = window.JomaDuel?.auki?.(); // kaksintaistelu ruudun päällä: ottelun kellot seisovat
    for (const G of kaynnissa()) {
      if (S.phase !== 'play') return; if (G.done || G.tauko || !G.board) continue; if (tauko) { G.turnEnd += dt; G.vt += dt; G.t0 += dt; continue; }
      const left = (G.turnEnd - t) / 1000;
      if (S.toka) setRing(duo(G).querySelector('.ring'), left, G.secs || 1); else for (const p of G.kumpi ? [0, 1] : [G.turn]) { const r = ui.kortti(G, p).querySelector('.ring'); setRing(r, left, G.secs || 1); }
      ui.ohita(G).classList.toggle('hidden', !ohitettavissa(G, t));
      if (left > 0) continue;
      if (left <= -(juontajanVuoro(G) ? 0 : R.viiveVara())) { timeout(G); continue; }
      if (!G.odottaa) { G.odottaa = true; feed(G, S.toka ? 'Aika loppui, odotetaan viivettä' : 'Aika loppui, odotetaan striimin viivettä…'); }
    }
  }, 100);
  // juontaja voi ohittaa poissaolijan, kun katsojakin olisi jo ehtinyt nähdä vuoronsa ja kirjoittaa
  const ohitettavissa = (G, t = nyt()) => !G.done && !G.tauko && t - G.vt >= (R.viive() + 10) * 1000;
  function ohita(G) { G ??= kaynnissa().filter(g => ohitettavissa(g)).sort((a, b) => a.vt - b.vt)[0]; if (S.phase === 'play' && G && ohitettavissa(G)) timeout(G); }
  function timeout(G) {
    if (G.kumpi) return molemmatPoissa(G);
    const id = pelaajat(G)[G.turn]; G.selos = `<b>${esc(pname(id))}</b> ei ehtinyt siirtää. Vuoro siirtyy.`; R.yleiso.ohi(G);
    if (R.warn(id, 'siirto jäi väliin')) return finish(G, G.turn ^ 1, 'pudotus');
    G.ohi++; G.lisa = G.turn === G.start ? G.lisa : 0; G.turn ^= 1; if (G.viim != null) G.viim--;
    if (G.ohi >= 2 && G.viim == null) { G.kumpi = true; G.selos = 'Kumpikaan ei vastaa. Ensimmäinen siirto jatkaa ottelua.'; }
    vuoro(G);
  }
  function molemmatPoissa(G) { const r = RistiSaannot.ratkaise(G.board); finish(G, r.w ?? (Math.random() < .5 ? 0 : 1), 'molemmat poissa'); }
  function pisinRatkaisee(G) { const r = RistiSaannot.ratkaise(G.board); if (r.cells.length) { G.line = r.cells; r.cells.forEach(k => ui.cell(G, k)?.classList.add('win')); } finish(G, r.w ?? (Math.random() < .5 ? 0 : 1), r.how); }
  function siirto(user, x, y) {
    const G = omaPeli(user); if (!G || G.done || G.tauko) return JNO('ottelu ei ole käynnissä');
    const p = pelaajat(G).indexOf(user); if (!G.kumpi && p !== G.turn) return JNO('ei ole sinun vuorosi');
    const k = y * N + x; if (!ui.cell(G, k)) lautaHtml(G);
    if (G.board[k]) { JNO('ruutu on jo varattu'); return feed(G, `${ruutu(k)} on jo varattu. Valitse toinen ruutu.`); }
    G.turn = p; G.kumpi = false; G.ohi = 0; G.board[k] = p + 1; G.moves++;
    if (G.last >= 0) ui.cell(G, G.last)?.classList.remove('last'); merkki(G, k, p); ui.cell(G, k).classList.add('last'); G.last = k;
    const osui = R.yleiso.siirto(G, k, p), rivi = RistiSaannot.voittorivi(G.board, k), a = !rivi && RistiSaannot.arvioi(G.board, k);
    G.selos = `${esc(pname(user))}: ${ruutu(k)}` + (a ? ` <b class="huom">${a.t}</b>` : '') + (osui ? ` · ${osui}` : '');
    if (rivi) { G.line = rivi; rivi.forEach(i => ui.cell(G, i).classList.add('win')); return finish(G, p, 'viisi suoraan'); }
    if (!G.board.includes(0)) return pisinRatkaisee(G);
    if (G.viim != null) G.viim--;
    if (p !== G.start && G.lisa) { G.lisa = 0; G.selos += ' · toinen siirto heti'; } else G.turn ^= 1;
    vuoro(G);
  }
  function luovuta(user) { const G = omaPeli(user); if (!G || G.done || S.phase !== 'play') return false; finish(G, pelaajat(G).indexOf(user) ^ 1, 'luovutus'); return true; }

  const KESKEN = ['pudotus', 'luovutus', 'molemmat poissa']; // ratkaisee koko finaalin, ei vain erää
  function finish(G, wi, how) {
    G.turnId++; const m = mm(G), [w, l] = [parit(m)[wi], parit(m)[wi ^ 1]]; ui.ohita(G).classList.add('hidden'); R.yleiso.loppu(G);
    const otsikko = `<span class="${KY[wi]}">${esc(pname(w))}</span>`;
    if (finaali(m) && !KESKEN.includes(how)) {
      G.erat[wi]++;
      if (G.erat[wi] < 2) { G.tauko = true; G.era = wi; kortit(G); $('banner').innerHTML = `${otsikko} voitti erän ${G.erat[0] + G.erat[1]} (${esc(how)})`; feed(G, ''); R.tallenna();
        G.start ^= 1; return R.later(() => { if (S.phase !== 'play') return; era(G); vuoro(G); if (G.erat[0] && G.erat[1]) ilmoita(G, 'Ratkaiseva erä!'); }, 4000); }
    }
    G.done = true; G.w = w; G.l = l; G.how = how; m.w = w; m.how = how; S.players.get(l).lost = true; S.players.get(w).w++; R.place(m);
    const kaikki = kaynnissa().every(g => g.done); if (kaikki) S.phase = 'won';
    kortit(G); const teksti = `${otsikko} voitti (${esc(how)})!`; if (S.toka) feed(G, teksti); else { $('banner').innerHTML = teksti; feed(G, ''); }
    R.tallenna(); if (kaikki) R.later(valmis, how === 'viisi suoraan' || /suor/.test(how) ? 3200 : 2200);
  }
  const valmis = () => R.tulos(kaynnissa().map(G => ({ m: mm(G), w: G.w, l: G.l, how: G.how, bets: G.i ? S.bets2 : S.bets })));

  /* ---------- muisti (F5) ---------- */
  const KENTAT = ['turn', 'start', 'moves', 'line', 'last', 'kiri', 'viim', 'ohi', 'kumpi', 'lisa', 'erat', 'done', 'tauko', 'w', 'l', 'how', 'selos'];
  const talteen = () => kaynnissa().map(G => ({ ...Object.fromEntries(KENTAT.map(k => [k, G[k]])), board: G.board ? [...G.board].join('') : '', ku: nyt() - G.t0 }));
  function jatka(tila) { // tila = talteen(): lauta takaisin, vuorossa oleva saa täyden ajan
    if (tila.every(o => o.done)) { tila.forEach((o, i) => Object.assign(pelit[i], uusi(i), o)); S.phase = 'won'; return valmis(); }
    S.phase = 'play'; R.show(S.toka ? 'duo' : 'play'); R.nextBtn('');
    tila.forEach((o, i) => { const G = Object.assign(pelit[i], uusi(i), o, { turnId: pelit[i].turnId, board: Int8Array.from(o.board, Number), t0: nyt() - o.ku }); lautaHtml(G); R.yleiso.alku(G); });
    if (!S.toka) sovita();
    for (const G of kaynnissa()) { if (G.tauko) { era(G); vuoro(G); } else if (G.done) { kortit(G); feed(G); } else vuoro(G); }
  }
  $('duo').children[1].innerHTML = [0, 1].map(i => `<div class="duo"><div class="card dhead"><div class="dp x"><i class="tag"></i><span class="mark">✕</span><b class="nm"></b><small class="wr"></small></div><div class="dmid"><div class="ring">${$('pcX').querySelector('.ring').innerHTML}</div></div><div class="dp o"><i class="tag"></i><span class="mark">◯</span><b class="nm"></b><small class="wr"></small></div><div class="mittari" data-i="${i}"></div></div><div class="lauta"></div><div class="dfoot"><div class="dfeed"></div><button class="ohita hidden" data-i="${i}">Ohita vuoro</button></div></div>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest?.('.ohita'); if (b) { ohita(pelit[+b.dataset.i || 0]); b.blur(); } });
  return { pelit, ui, mm, pelaajat, kaynnissa, omaPeli, finaali, aloita, siirto, luovuta, ohita, talteen, jatka, feed, kortit, SAANNOT };
};
