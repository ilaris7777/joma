'use strict';
/* Megaruksi: 2-siirrot-ja-kyvyt.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- komennot ---------- */
function parseCell(s) {
  const m = s.match(/^([a-t])\s*(\d{1,2})([a-d])?$/) || s.match(/^(\d{1,2})\s*([a-t])([a-d])?$/);
  if (!m) return null;
  const [l, n] = /\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
  const x = COLS.indexOf(l), y = +n - 1; if (x < 0 || y < 0 || y >= N) return null;
  return { k: y * N + x, q: m[3] ? 'abcd'.indexOf(m[3]) : -1 };
}
const cellsIn = str => (str.match(/(?<![\p{L}\d])(?:[a-t]\s*\d{1,2}(?:[a-d](?!\d))?|\d{1,2}[a-t][a-d]?(?![\p{L}\d]))/gu) || []).map(s => parseCell(s.replace(/\s/g, ''))).filter(Boolean); // d5 ja 5d
function command(t) {
  t = t.replace(/^!+\s*/, '').replace(/[\s.!?,]+$/, ''); // !j10, j10. ja j10! kelpaavat
  const team = curTeam(), T = S.T[team];
  const one = parseCell(t.replace(/\s+/g, '')) || parseCell((t.match(/^[a-t]\d{1,2}[a-d]?(?=[\s,.!?])/) || [''])[0]); // myös "j10 nyt"
  if (one && !/^(kyky|siirra|siirrä)/.test(t)) return doMove(one.k, one.q);
  const w = t.split(/\s+/)[0].replace(/ä/g, 'a').replace(/ö/g, 'o'); // kaikki ä/ö: jäädytä, työntö
  const ar = cellsIn(t.slice(w.length));
  if (w === 'kyky') return useAbility(T, ar);
  if (w === 'muuri') return useAbility(T, ar, true);
  if (w === 'siirra') return arch(T, ar);
  const key = { pommi: 'pommi', tupla: 'tupla', varasta: 'varasta', kilpi: 'kilpi', kivi: 'kivi', tyonna: 'tyonna', tyonto: 'tyonna', jaadyta: 'jaadyta', jaadytys: 'jaadyta', peili: 'peili', aika: 'aika', aikapullo: 'aika' }[w];
  if (key) return useItem(T, key, ar);
  if (/\d/.test(t)) feed(`${esc(pname(curPlayer()))}: kirjoita pelkkä ruutu, esim. <b>j10</b> (A–T ja 1–20)`); // tavallinen juttelu ei tuo ohjetta
}

/* ---------- lauta-apurit ---------- */
const P = k => S.pieces[S.cellP[k]];
function ownerCell(k) { const p = P(k); if (!p || p.kind === 'rock') return -1; if (p.kind === 'split') { const c = [0, 0, 0]; p.q.forEach(o => c[o]++); return c[1] >= 3 ? 1 : c[2] >= 3 ? 2 : 0; } return p.owner; }
const isEmpty = p => p.kind !== 'rock' && (p.kind === 'split' ? p.q.every(o => !o) : !p.owner);
function lineLenAt(k, o) {
  let best = 0; const x = k % N, y = Math.floor(k / N);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 1; for (const s of [1, -1]) { let cx = x + dx * s, cy = y + dy * s; while (cx >= 0 && cy >= 0 && cx < N && cy < N && ownerCell(cy * N + cx) === o) { n++; cx += dx * s; cy += dy * s; } } best = Math.max(best, n); }
  return best;
}
const pieceLine = (p, o) => Math.max(...p.cells.map(k => lineLenAt(k, o)));
function protectedP(p, src, i = 0) { // onko merkki suojattu; jaetussa ruudussa i = neljännes, joten suoja koskee vain sitä merkkiä
  const split = p.kind === 'split', o = split ? p.q[i] : p.owner; if (!o) return false;
  if (split ? p.qs?.[i] : p.shield) return true;
  if ((p.shUntil || 0) > S.turnNo && (!split || p.shO === o)) return true;
  const T = S.T[o - 1];
  if (T.cls === 'ritari' && T.lvl >= 2 && (!split || ownerCell(p.cells[0]) === o) && pieceLine(p, o) >= 4) return true;
  if (T.cls === 'ritari' && T.lvl >= 4 && src === 'square') return true;
  return false;
}
// osuuko hyökkäys: vastustajan suojaamaton merkki. Peili kuluu vain, jos jokin osuisi
const osuu = (p, team, src) => p.kind === 'split' ? p.q.some((v, i) => v === 2 - team && !protectedP(p, src, i)) : p.owner === 2 - team && !protectedP(p, src);
function pyyhi(p, src) { // pommi ja meteori: kaikki suojaamattomat merkit pois
  if (p.kind === 'rock') return;
  if (p.kind === 'split') p.q = p.q.map((v, i) => protectedP(p, src, i) ? v : 0); else if (!protectedP(p, src)) p.owner = 0;
  flash(p, 'boom');
}
function mirrorBlock(victimTeam) { const T = S.T[victimTeam]; if (T.mirror) { T.mirror = 0; toast(`🪞 ${TEAM[victimTeam]}: peili torjui hyökkäyksen!`); return true; } return false; }
function setOwner(p, o, team, q) {
  if (p.kind === 'split') { if (q >= 0) p.q[q] = o; else p.q = p.q.map(v => v === team + 1 || !o ? o : v); }
  else p.owner = o;
}
function removeMark(p, attacker, src) { // poistaa vastustajan merkin, palauttaa true jos onnistui
  const vo = 2 - attacker; // vastustajan omistaja-arvo
  if (!osuu(p, attacker, src)) return false;
  if (p.kind === 'split') { p.q = p.q.map((v, i) => v === vo && !protectedP(p, src, i) ? 0 : v); flash(p, 'boom'); return true; }
  p.owner = 0; flash(p, 'boom'); return true;
}
function convertMark(p, attacker, src, ignoreLine) {
  const vo = 2 - attacker, mo = attacker + 1;
  if (!osuu(p, attacker, src)) return false;
  if (p.kind === 'split') { p.q = p.q.map((v, i) => v === vo && !protectedP(p, src, i) ? mo : v); flash(p, 'fx'); return true; }
  if (!ignoreLine && pieceLine(p, vo) >= 5) return false;
  p.owner = mo; flash(p, 'fx'); return true;
}
function makeRock(p) { if (p.kind !== 'one' || !isEmpty(p)) return false; p.kind = 'rock'; p.e = null; flash(p, 'fx'); return true; }
const pieceAt = (x, y) => x >= 0 && y >= 0 && x < N && y < N ? P(y * N + x) : null;
function neighborDir(p, d) { const [dx, dy] = DIRS[d]; let best = null, bv = -99; for (const k of p.cells) { const x = k % N, y = Math.floor(k / N), v = x * dx + y * dy; if (v > bv) { bv = v; best = [x, y]; } } const q = pieceAt(best[0] + dx, best[1] + dy); return q && q !== p ? q : null; }
function neighbors(p) { const s = new Set(); for (const k of p.cells) { const x = k % N, y = Math.floor(k / N); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = pieceAt(x + dx, y + dy); if (q && q !== p) s.add(q); } } return [...s]; }
function area3(k) { const x = k % N, y = Math.floor(k / N), s = new Set(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = pieceAt(x + dx, y + dy); if (q) s.add(q); } return [...s]; }
const oppMarks = (list, team) => list.filter(q => q.kind === 'split' ? q.q.includes(2 - team) : q.owner === 2 - team);
const bestTarget = (list, team) => list.sort((a, b) => pieceLine(b, 2 - team) - pieceLine(a, 2 - team))[0];

/* ---------- siirto ---------- */
const KOHDE = ['Va', 'Kv', 'To', 'Is', 'Ha', 'Rä', 'Kä']; // vaikutus tarvitsee kohteen: ilman sitä sanotaan "ei kohdetta"
let osuma = '';
function merkkiTuli(p, q = -1) { S.lastMove.pieces.push(p.id); if (q >= 0) S.lastMove.q[p.id] = q; }
function doMove(k, q, opts = {}) {
  const team = curTeam(), T = S.T[team], p = P(k);
  if (!p) return;
  if (p.kind === 'rock') return feed(`${cname(k)} on kivi.`);
  const res = S.reserved.get(p.id); if (res && res.team !== team && res.until > S.turnNo) return feed(`${cname(k)} on varattu vastustajalle vielä hetken.`);
  if (p.kind === 'split') {
    if (q < 0) q = p.q.indexOf(0);
    if (q < 0 || p.q[q]) return feed(`${cname(k)}: valitse vapaa neljännes (a–d).`);
  } else if (p.owner) return feed(`${cname(k)} on jo vallattu.`);
  setOwner(p, team + 1, team, q);
  S.moves++; S.miss = 0; if (!opts.jatko) S.lastMove = { team, pieces: [], q: {} }; // Ajan kelaus: kaikki siirrossa tulleet merkit, myös tuplan molemmat
  merkkiTuli(p, q); markLast(p); osuma = '';
  const e = p.kind === 'split' ? p.e[q] : p.e; capture(p, team, e, q);
  feed(`<b>${esc(pname(curPlayer()))}</b>: ${cname(k)}${p.kind === 'split' ? 'abcd'[q] : ''}${e ? ` · <b class="f${FX[e].f}">${FX[e].n}</b>${!osuma && KOHDE.includes(e) ? ' (ei kohdetta)' : ''}` : ''}`);
  if (p.portal != null) { const m = S.pieces[p.portal]; if (isEmpty(m)) { setOwner(m, team + 1, team, -1); merkkiTuli(m); flash(m, 'fx'); toast('🌀 Portaali: merkki myös ' + cname(m.cells[0])); capture(m, team, null); } }
  for (const pp of (S.userPortals || [])) if (pp.team === team && (pp.a === p.id || pp.b === p.id)) { const m = S.pieces[pp.a === p.id ? pp.b : pp.a]; if (isEmpty(m)) { setOwner(m, team + 1, team, -1); merkkiTuli(m); flash(m, 'fx'); toast('🌀 Oma portaali: merkki myös ' + cname(m.cells[0])); } }
  drawAll();
  if (checkWin()) return;
  if (opts.noEnd) return;
  if (S.extra) { S.extra = 0; kello.seis(); toast(`⚡ ${esc(pname(curPlayer()))} saa lisävuoron!`); return runChoices(() => beginTurn()); }
  endTurn();
}
function capture(p, team, code, q = -1) {
  const T = S.T[team];
  let xp = 1; if (S.effects.gold > S.turnNo && (!code || FX[code].s === 's')) xp = 2;
  gainXP(team, xp);
  if (!code) return;
  const fx = FX[code]; T.fam[fx.f]++;
  if (T.fam[fx.f] % 4 === 0) famReward(team, fx.f);
  const dbl = T.cls === 'velho' && T.lvl >= 4 && fx.f === 'v' ? 2 : 1;
  const opp = team ^ 1;
  const say = s => { osuma = code; toast(`<b style="color:var(--${fx.f === 'v' ? 'red' : fx.f === 't' ? 'blue' : 'gold'})">${fx.n}</b>: ${s}`); };
  const torjui = () => mirrorBlock(opp) && (osuma = 'peili');
  switch (code) {
    case 'Ko': gainXP(team, 1); say('+1 XP'); break;
    case 'Ki': if (p.kind === 'split') (p.qs ??= [0, 0, 0, 0])[q] = 1; else p.shield = 1; say('merkki on nyt suojattu'); break;
    case 'Kr': S.T[opp].short = 1; say(`vastustajan seuraavalla vain ${kiireSec()} s`); break;
    case 'Va': { const n = neighborDir(p, p.d); if (n && isEmpty(n)) { S.reserved.set(n.id, { team, until: S.turnNo + 5 }); say(cname(n.cells[0]) + ' kielletty vastustajalta'); } break; }
    case 'Kv': { let n = p, c = 0; for (let i = 0; i < dbl; i++) { n = neighborDir(n, p.d); if (n && makeRock(n)) c++; else break; } if (c) say(c + ' kivi' + (c > 1 ? 'ä' : '')); break; }
    case 'To': { let c = 0; for (let i = 0; i < dbl; i++) { if (push(p, team)) c++; else break; } if (c) say('vastustajan merkki tönäistiin'); break; }
    case 'Is': { const L = []; let n = p, c = 0; for (let i = 0; i < dbl && n; i++) { n = neighborDir(n, p.d); if (n) L.push(n); } if (!L.some(x => osuu(x, team, 'square')) || torjui()) break; for (const x of L) if (removeMark(x, team, 'square')) c++; if (c) { say(c + ' vastustajan merkki' + (c > 1 ? 'ä' : '') + ' poistui'); } break; }
    case 'Ha': { const n = neighborDir(p, p.d); if (n && n.kind === 'one' && isEmpty(n)) { setOwner(n, team + 1, team, -1); merkkiTuli(n); flash(n, 'fx'); say('lisämerkki ' + cname(n.cells[0])); gainXP(team, 1); } break; }
    case 'Ar': chest(team, false); break;
    case 'Po': break;
    case 'Ba': barDrink(team); break;
    case 'Ku': gainXP(team, 2); addDrink(curPlayer(), 'kirottu ruutu'); say('+2 XP, mutta juot huikan'); break;
    case 'Rä': { const L = area3(p.cells[0]); let c = 0; if (!L.some(x => osuu(x, team, 'square')) || torjui()) break; for (const x of L) if (removeMark(x, team, 'square')) c++; say(c + ' vastustajan merkki' + (c > 1 ? 'ä' : '') + ' räjähti'); break; }
    case 'Kä': { const t2 = bestTarget(neighbors(p).filter(x => osuu(x, team, 'square')), team); if (!t2 || torjui()) break; if ( convertMark(t2, team, 'square', true)) say(cname(t2.cells[0]) + ' muuttui omaksi'); break; }
    case 'Li': S.extra = 1; say('lisävuoro!'); break;
    case 'Ja': { const need = LEVELS[Math.min(T.lvl, 4)] - T.xp; if (T.lvl < 5) gainXP(team, Math.max(1, need)); say('taso ylös!'); break; }
  }
}
function push(p, team) {
  const cands = oppMarks(neighbors(p), team).filter(q => q.kind === 'one' && !protectedP(q, 'square'));
  for (const q of cands.sort((a, b) => pieceLine(b, 2 - team) - pieceLine(a, 2 - team))) {
    const [px, py] = [p.cells[0] % N, Math.floor(p.cells[0] / N)], [qx, qy] = [q.cells[0] % N, Math.floor(q.cells[0] / N)];
    const t = pieceAt(qx + Math.sign(qx - px), qy + Math.sign(qy - py));
    if (t && t.kind === 'one' && isEmpty(t)) { if (S.T[team ^ 1].mirror) { mirrorBlock(team ^ 1); osuma = 'peili'; return false; } t.owner = q.owner; t.shield = 0; t.shUntil = 0; q.owner = 0; q.shUntil = 0; flash(t, 'fx'); return true; }
  }
  return false;
}
function checkWin() {
  const L = 5, team = curTeam();
  for (const o of [team + 1, 2 - team]) for (let k = 0; k < N * N; k++) {
    if (ownerCell(k) !== o) continue; const x = k % N, y = Math.floor(k / N);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const px = x - dx, py = y - dy; if (px >= 0 && py >= 0 && px < N && py < N && ownerCell(py * N + px) === o) continue;
      const cells = [k]; let cx = x + dx, cy = y + dy; while (cx >= 0 && cy >= 0 && cx < N && cy < N && ownerCell(cy * N + cx) === o) { cells.push(cy * N + cx); cx += dx; cy += dy; }
      if (cells.length >= L) { S.line = cells; finish(o - 1, L + ' suoraan'); return true; }
    }
  }
  if (S.pieces.every(p => p.kind === 'rock' || (p.kind === 'split' ? p.q.every(o => o) : p.owner))) { const [a, b] = S.T.map(T => T.xp); finish(a === b ? rnd(2) : a > b ? 0 : 1, a === b ? 'lauta täynnä, XP tasan, voittaja arvottiin' : 'lauta täynnä, enemmän XP:tä'); return true; }
  return false;
}

/* ---------- XP, tasot, palkinnot ---------- */
function gainXP(team, n) {
  const T = S.T[team]; T.xp += n;
  while (T.lvl < 5 && T.xp >= LEVELS[T.lvl]) { T.lvl++; levelUp(team); }
}
function levelUp(team) {
  const T = S.T[team]; toast(`⭐ ${TEAM[team]} nousi tasolle <b>${T.lvl}</b>!`, 4000);
  const av = document.querySelector(`#tc${team} .avatar`); if (av) { av.classList.remove('lv'); void av.offsetWidth; av.classList.add('lv'); }
  if (T.lvl === 2 && !T.cls) { const who = curPlayer(); S.choiceQ.push(() => classVote(team, who)); }
  if (T.lvl === 3) chest(team, true, 'Taso 3: valitse esine'); // chest() jonottaa valinnan itse (kaksinkertainen jonotus jätti vuoron alkamatta)
  if (T.lvl === 5) toast(`🔥 ${TEAM[team]}: huipentuma käytettävissä! <code>${T.cls ? CLASSES[T.cls].ab[3].u : 'kyky'}</code>`, 5000);
}
function famReward(team, f) {
  if (f === 'o') { addItem(team, (Math.random() < .3 ? RARE : COMMON)[rnd(5)], 'Onni-palkinto'); return; }
  const [a, b] = FAM_REWARD[f];
  S.choiceQ.push(() => itemChoice(team, [a, b], (f === 'v' ? 'Voima' : 'Taika') + '-palkinto: valitse esine'));
}
function addItem(team, key, why) {
  const T = S.T[team], max = T.lvl >= 4 ? 4 : 3;
  if (T.bag.length >= max) { toast(`${TEAM[team]}: reppu täynnä, ${ITEMS[key].n} jäi saamatta`); return; }
  T.bag.push(key); toast(`🎒 ${TEAM[team]} sai: <b>${ITEMS[key].n}</b>${why ? ' (' + why + ')' : ''}`);
  drawTeam(team);
}
function chest(team, rare, title) {
  const pool = shuffle([...(rare ? RARE : Math.random() < .25 ? RARE : COMMON)]);
  const opts = [pool[0], pool.find(x => x !== pool[0])];
  S.choiceQ.push(() => itemChoice(team, opts, title || 'Arkku: valitse esine', rejected => {
    const opp = S.T[team ^ 1]; if (opp.cls === 'varas' && opp.lvl >= 2 && !title) addItem(team ^ 1, rejected, 'Näppärä');
  }));
}
function barDrink(team) {
  const opp = [...new Set(S.teams[team ^ 1])];
  if (opp.length === 1) { addDrink(opp[0], 'baaritiski'); return; }
  const who = curPlayer(); // valitsija = siirron tekijä (valinta avautuu vasta vuoron vaihduttua)
  S.choiceQ.push(() => openChoice({
    title: '🍺 Baaritiski: kuka vastustajista juo?', sub: `${esc(pname(who))} valitsee.`, voters: [who], tie: who, sec: 15,
    opts: opp.map(u => ({ l: pname(u), d: 'juo huikan' })), done: i => addDrink(opp[i], 'baaritiski')
  }));
}
function itemChoice(team, opts, title, after) {
  openChoice({
    title: `${MARK[team]} ${title}`, sub: `${TEAM[team]} valitsee (${[...new Set(S.teams[team])].map(u => esc(pname(u))).join(', ')}).`, voters: S.teams[team], sec: 15,
    opts: opts.map(k => ({ l: ITEMS[k].n, d: ITEMS[k].d })), done: i => { addItem(team, opts[i]); after && after(opts[i ^ 1]); }
  });
}
function classVote(team, who) {
  openChoice({
    title: `${MARK[team]} ${TEAM[team]} taso 2: valitkaa luokka`, sub: 'Tiimin pelaajat äänestävät. Tasatilanteessa vuorossa olevan ääni ratkaisee.', voters: S.teams[team], tie: who, sec: 20,
    opts: CLASS_KEYS.map(k => ({ l: CLASSES[k].ic + ' ' + CLASSES[k].n, d: CLASSES[k].d + ': ' + CLASSES[k].ab[0].d })),
    done: i => { S.T[team].cls = CLASS_KEYS[i]; toast(`${CLASSES[CLASS_KEYS[i]].ic} ${TEAM[team]} on nyt <b>${CLASSES[CLASS_KEYS[i]].n}</b>!`, 4000); drawTeam(team); }
  });
}

/* ---------- valinnat (numerot vuorottelevat) ---------- */
function openChoice(c) {
  S.flip ^= 1; const base = S.flip ? 1 : (c.opts.length > 2 ? 5 : 3);
  c.nums = c.opts.map((_, i) => base + i); c.votes = new Map(); c.end = performance.now() + c.sec * 1000; c.id = (S.choiceId = (S.choiceId || 0) + 1);
  S.choice = c; S.pausedLeft = S.turnEnd - performance.now(); kello.tauko(); drawChoice(); choiceTick(c.id);
}
function choiceVote(user, n) {
  const c = S.choice; const i = c.nums.indexOf(n); if (i < 0) return false;
  if (c.voters && !c.voters.includes(user)) return false;
  if (c.exclude && c.exclude.includes(user)) return false;
  if (onJuontaja(user) && performance.now() > c.end) return false;
  c.votes.set(user, i); drawChoice();
  if (c.voters && c.voters.length && c.voters.every(v => c.votes.has(v))) closeChoice();
  return true;
}
function choiceTick(id) {
  const c = S.choice; if (!c || c.id !== id) return;
  const left = (c.end - performance.now()) / 1000; setRing($('chRing'), Math.max(0, left), c.sec);
  if (left <= -(c.voters?.length && c.voters.every(v => onJuontaja(v) || c.votes.has(v)) ? 0 : viiveVara())) return closeChoice(); // juontajan aika on ohi: jos vain hän puuttuu, ei odoteta
  if (left <= 0 && !c.viive) { c.viive = true; drawChoice(); setRing($('chRing'), 0, c.sec); }
  kehys('choice', () => choiceTick(id));
}
function closeChoice() {
  const c = S.choice; if (!c) return;
  const cnt = c.opts.map(() => 0); c.votes.forEach(i => cnt[i]++);
  const max = Math.max(...cnt); let win;
  if (max === 0) win = c.def ?? rnd(c.opts.length);
  else { const tops = cnt.map((v, i) => v === max ? i : -1).filter(i => i >= 0); const cv = c.votes.get(c.tie || curPlayer()); win = tops.length > 1 && tops.includes(cv) ? cv : tops[rnd(tops.length)]; }
  S.choice = null; $('choice').classList.add('hidden');
  kello.jatka(); S.turnEnd = performance.now() + Math.max(3000, S.pausedLeft || 0);
  c.done(win); drawAll();
  while (S.choiceQ.length && !S.choice && !S.ended) S.choiceQ.shift()();
  const next = S.afterChoices; if (!S.choice && next) { S.afterChoices = null; next(); }
}
function runChoices(then) { if (S.ended) return; S.afterChoices = then; while (S.choiceQ.length && !S.choice) S.choiceQ.shift()(); if (!S.choice && S.afterChoices === then) { S.afterChoices = null; then(); } }
function drawChoice() {
  const c = S.choice; if (!c) return; const cnt = c.opts.map(() => 0); c.votes.forEach(i => cnt[i]++);
  $('choice').classList.remove('hidden');
  $('choice').innerHTML = `<h2>${c.title}</h2><div class="sub">${c.viive ? 'Aika loppui, odotetaan striimin viivettä…' : (c.sub || '') + ' Kirjoita numero chattiin.'}</div>
    <div class="opts">${c.opts.map((o, i) => `<div class="opt"><div class="n">${c.nums[i]}</div><div class="l">${esc(o.l)}</div><div class="d">${esc(o.d || '')}</div><div class="v">${cnt[i] ? cnt[i] + ' ääni' + (cnt[i] > 1 ? 'ä' : '') : ''}</div></div>`).join('')}</div>${ringHtml(c.sec)}`;
  $('choice').querySelector('.ring').id = 'chRing';
}

/* ---------- tapahtumat (katsojat äänestävät) ---------- */
const EVENTS = [
  { l: 'Meteori', d: 'räjähdys satunnaiseen kohtaan (kaikki merkit)', f: () => { const k = rnd(N * N); for (const q of area3(k)) pyyhi(q, 'event'); toast('☄️ Meteori iski kohtaan ' + cname(k)); } },
  { l: 'Arkkusade', d: '3 tyhjää ruutua muuttuu arkuiksi', f: () => { const e = shuffle(S.pieces.filter(p => p.kind === 'one' && isEmpty(p) && p.e !== 'Ar' && p.e !== 'Po')).slice(0, 3); e.forEach(p => { p.e = 'Ar'; flash(p, 'fx'); }); buildBoard(); toast('🎁 Arkkusade!'); } },
  { l: 'Sumu', d: 'lauta pimenee 2 vuoroksi, vain viimeisimmän siirron ympäristö näkyy', f: () => { S.fog = S.turnNo + 2; toast('🌫️ Sumu laskeutuu'); } },
  { l: 'Kultakuume', d: 'pienet ruudut antavat 2 XP:tä 4 vuoron ajan', f: () => { S.effects.gold = S.turnNo + 4; toast('💰 Kultakuume!'); } },
  { l: 'Vaihtokauppa', d: 'tiimit vaihtavat yhden satunnaisen esineen', f: () => { const [a, b] = S.T; if (a.bag.length && b.bag.length) { const i = rnd(a.bag.length), j = rnd(b.bag.length); [a.bag[i], b.bag[j]] = [b.bag[j], a.bag[i]]; toast('🔄 Vaihtokauppa tehty'); } else toast('🔄 Vaihtokauppa: jommaltakummalta puuttuu esineet'); } },
  { l: 'Pikakierros', d: 'seuraavat 4 vuoroa ovat lyhyitä', f: () => { S.effects.fast = S.turnNo + 4; toast('⏱️ Pikakierros!'); } },
  { l: 'Rauha', d: 'ei tapahdu mitään', f: () => toast('🕊️ Rauha') }
];
function queueEvent() {
  const ev = shuffle([...EVENTS]).slice(0, 4);
  S.choiceQ.push(() => openChoice({
    title: '🎲 Chat päättää: mitä tapahtuu?', sub: 'Katsojat äänestävät, pelaajat eivät.', exclude: [...S.teams[0], ...S.teams[1]], sec: 15,
    opts: ev.map(e => ({ l: e.l, d: e.d })), def: (i => i < 0 ? undefined : i)(ev.findIndex(e => e.l === 'Rauha')), done: i => { (ev[i] || ev[0]).f(); }
  }));
}
function cheer(user, t) {
  if (S.phase !== 'play' || inMatch(user)) return;
  const last = S.cheers.get(user); const slot = Math.floor(S.turnNo / EVENT_EVERY); if (last === slot) return; S.cheers.set(user, slot);
  const T = S.T[t], behind = T.xp < S.T[t ^ 1].xp; T.cheer += behind ? 2 : 1;
  if (T.cheer >= 6) { T.cheer = 0; addItem(t, (Math.random() < .3 ? RARE : COMMON)[rnd(5)], 'chatin tsemppi'); }
  drawTeam(t);
}

/* ---------- esineiden käyttö ---------- */
function useItem(T, key, ar) {
  const i = T.bag.indexOf(key); if (i < 0) return feed(`${TEAM[T.t]}: repussa ei ole esinettä ${ITEMS[key].n}.`);
  const team = T.t, opp = team ^ 1, it = ITEMS[key];
  const tgt = ar[0] ? P(ar[0].k) : null;
  const ok = (() => {
    switch (key) {
      case 'pommi': { if (!tgt) return false; const L = area3(ar[0].k); if (L.some(q => osuu(q, team, 'item')) && mirrorBlock(opp)) return true; L.forEach(q => pyyhi(q, 'item')); return true; }
      case 'tupla': { if (ar.length < 2) return false; const [a, b] = ar; const pa = P(a.k), pb = P(b.k); const resv = p => { const r = S.reserved.get(p.id); return r && r.team !== team && r.until > S.turnNo; }; if (!pa || !pb || pa === pb || !isEmpty(pa) || !isEmpty(pb) || resv(pa) || resv(pb)) return false; T.bag.splice(i, 1); doMove(a.k, a.q, { noEnd: 1 }); if (S.ended) return 'done'; doMove(b.k, b.q, { jatko: 1 }); return 'done'; }
      case 'varasta': if (!tgt || !osuu(tgt, team, 'item')) return false; if (mirrorBlock(opp)) return true; return convertMark(tgt, team, 'item');
      case 'kilpi': if (!tgt) return false; for (const q of area3(ar[0].k)) if ((q.kind === 'split' ? q.q.includes(team + 1) : q.owner === team + 1)) { q.shUntil = S.turnNo + 8; q.shO = team + 1; flash(q, 'fx'); } return true;
      case 'kivi': return tgt ? makeRock(tgt) : false;
      case 'tyonna': return ar.length >= 2 && moveOwn(team, ar[0].k, ar[1].k);
      case 'jaadyta': if (mirrorBlock(opp)) return true; S.T[opp].skip = 1; return true;
      case 'peili': T.mirror = 1; return true;
      case 'aika': S.turnEnd += 10000; S.turnSec += 10; kello.lisaa(curPlayer(), 10); return true;
    }
  })();
  if (ok === 'done') return;
  if (!ok) return feed(`${it.n}: kirjoita esim. <b>${it.u}</b> (kohde ei kelpaa).`);
  S.miss = 0; T.bag.splice(T.bag.indexOf(key), 1); toast(`🎒 ${esc(pname(curPlayer()))} käytti: <b>${it.n}</b>`); drawAll();
  if (checkWin()) return;
  if (!it.free) endTurn();
}
function moveOwn(team, from, to) {
  const a = P(from), b = P(to); if (!a || !b || a.kind !== 'one' || b.kind !== 'one' || a.owner !== team + 1 || !isEmpty(b)) return false;
  const ax = from % N, ay = Math.floor(from / N), bx = to % N, by = Math.floor(to / N); if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) !== 1) return false;
  b.owner = a.owner; b.shield = a.shield; b.shUntil = a.shUntil; a.owner = 0; a.shield = 0; a.shUntil = 0; /* suoja kulkee merkin mukana */ flash(b, 'fx'); return true;
}
function arch(T, ar) {
  if (T.cls !== 'rakentaja' || T.lvl < 4) return feed('Siirto vaatii Rakentajan tason 4 (Arkkitehti).');
  if (T.archUsed === S.turnNo) return feed('Arkkitehti on jo käytetty tällä vuorolla.');
  if (ar.length < 2 || !moveOwn(T.t, ar[0].k, ar[1].k)) return feed('Arkkitehti: kirjoita esim. <b>siirra c4 c5</b> (oma merkki viereiseen tyhjään).');
  S.miss = 0; T.archUsed = S.turnNo; drawAll(); checkWin();
}

/* ---------- kyvyt ---------- */
function useAbility(T, ar, muuri) { // muuri = Rakentajan huipentuma omalla sanallaan: kaksi ruutua "kyky a1 t20" on aina portaali
  if (!T.cls) return feed('Hahmolla ei ole vielä kykyä (taso 2).');
  const team = T.t, opp = team ^ 1, ab = CLASSES[T.cls].ab;
  // huipentuma, jos käytettävissä ja kohteiden määrä sopii; muuten tavallinen kyky
  const ultOk = T.lvl >= 5 && !T.used.ult;
  const want = { velho: 3, varas: 2 }[T.cls];
  let use = null;
  if (muuri) { if (T.cls !== 'rakentaja' || !ultOk) return feed(T.used.ult ? 'Muuri on jo käytetty.' : 'Muuri vaatii Rakentajan tason 5.'); use = 3; }
  else if (ultOk && T.cls !== 'rakentaja' && (T.cls === 'ritari' ? ar.length === 0 : ar.length >= want)) use = 3;
  else { const reg = { ritari: 1, velho: 0, varas: 1, rakentaja: T.lvl >= 3 && ar.length >= 2 ? 1 : 0 }[T.cls]; if (T.lvl >= reg + 2) use = reg; }
  if (use == null) return feed('Kyky ei ole vielä käytössä.');
  const a = ab[use]; const key = 'a' + use;
  if (use < 3 && (T.cd[key] || 0) > 0) return feed(`${a.n} latautuu vielä ${T.cd[key]} vuoroa.`);
  const tg = n => ar[n] ? P(ar[n].k) : null;
  let ok = false, free = !!a.free;
  if (T.cls === 'ritari') {
    if (use === 1) ok = tg(0) ? makeRock(tg(0)) : false;
    if (use === 3) { const lm = S.lastMove; if (lm && lm.team === opp) { for (const id of lm.pieces) { const p = S.pieces[id], i = lm.q[id]; if (p.kind === 'split') { if (p.q[i] !== opp + 1) continue; p.q[i] = 0; if (p.qs) p.qs[i] = 0; } else { if (p.owner !== opp + 1) continue; p.owner = 0; p.shield = 0; p.shUntil = 0; } flash(p, 'boom'); ok = true; } if (ok) S.lastMove = null; } }
  } else if (T.cls === 'velho') {
    if (use === 0) { const p = tg(0); if (p && osuu(p, team, 'ability')) { if (mirrorBlock(opp)) ok = true; else if (removeMark(p, team, 'ability')) { ok = true; if (T.lvl >= 3) { const n = bestTarget(oppMarks(neighbors(p), team), team); if (n) removeMark(n, team, 'ability'); } } } }
    if (use === 3) { const L = ar.slice(0, 3).flatMap(c => area3(c.k)); ok = L.some(q => osuu(q, team, 'ability')); if (ok && !mirrorBlock(opp)) L.forEach(q => removeMark(q, team, 'ability')); }
  } else if (T.cls === 'varas') {
    if (use === 1) { const p = tg(0); if (p && osuu(p, team, 'ability')) ok = mirrorBlock(opp) || convertMark(p, team, 'ability'); if (T.lvl >= 4) free = true; }
    if (use === 3) { const L = ar.slice(0, 2).map(x => P(x.k)); ok = L.some(q => osuu(q, team, 'ability')); if (ok && !mirrorBlock(opp)) L.forEach(q => convertMark(q, team, 'ability', true)); }
  } else if (T.cls === 'rakentaja') {
    if (use === 0) ok = tg(0) ? makeRock(tg(0)) : false;
    if (use === 1) { const a1 = tg(0), b1 = tg(1); if (a1 && b1 && a1 !== b1 && a1.kind === 'one' && b1.kind === 'one' && isEmpty(a1) && isEmpty(b1)) { (S.userPortals ??= []).push({ team, a: a1.id, b: b1.id }); a1.uport = b1.uport = team + 1; ok = true; } }
    if (use === 3 && ar.length >= 2) { const [s, e] = ar; const sx = s.k % N, sy = Math.floor(s.k / N), ex = e.k % N, ey = Math.floor(e.k / N); const dx = Math.sign(ex - sx), dy = Math.sign(ey - sy), len = Math.max(Math.abs(ex - sx), Math.abs(ey - sy)) + 1; if ((dx === 0 || dy === 0 || Math.abs(ex - sx) === Math.abs(ey - sy)) && len <= 6) { for (let i = 0; i < len; i++) { const p = pieceAt(sx + dx * i, sy + dy * i); if (p && makeRock(p)) ok = true; } } } // ok vain, jos yksikin kivi syntyi: muuten kerran käytettävä kyky säästyy
  }
  if (!ok) return feed(`${a.n}: kirjoita esim. <b>${a.u}</b> (kohde ei kelpaa).`);
  S.miss = 0; if (use === 3) T.used.ult = 1; else T.cd[key] = a.cd;
  toast(`${CLASSES[T.cls].ic} ${esc(pname(curPlayer()))}: <b>${a.n}</b>!`, 3500); drawAll();
  if (checkWin()) return;
  if (!free) endTurn();
}

/* ---------- piirto ---------- */
function buildBoard() {
  const b = $('board'); let h = '<div class="lb"></div>';
  for (let x = 0; x < N; x++) h += `<div class="lb" id="cx${x}">${COLS[x].toUpperCase()}</div>`;
  for (let y = 0; y < N; y++) { h += `<div class="lb" id="ry${y}">${y + 1}</div>`; for (let x = 0; x < N; x++) h += `<div class="c" id="c${y * N + x}"></div>`; }
  b.innerHTML = h; drawBoard();
}
// ruudun selitys hiirellä (title)
const selite = (p, i) => { const f = FX[i == null ? p.e : p.e[i]]; return f ? `${cname(p.cells[0])}${i == null ? '' : 'abcd'[i]} ${f.n}: ${f.d}${f.dir ? ' (' + ARROW[p.d] + ')' : ''}` : ''; };
function drawBoard() {
  const fogOn = S.fog > S.turnNo && S.lastMove; $('board').classList.toggle('fog', !!fogOn);
  let vis = null; if (fogOn) { const k = S.pieces[S.lastMove.pieces[0]].cells[0], x0 = k % N, y0 = Math.floor(k / N); vis = (x, y) => Math.abs(x - x0) <= 3 && Math.abs(y - y0) <= 3; }
  for (let k = 0; k < N * N; k++) {
    const el = $('c' + k), p = P(k), x = k % N, y = Math.floor(k / N); if (!el || !p) continue;
    const cls = ['c']; let h = '';
    if (p.kind === 'rock') cls.push('rock');
    else if (p.kind === 'split') {
      cls.push('split'); h = p.q.map((o, i) => `<div class="q f${FX[p.e[i]].f}${o ? ' o' + o : ''}${o && protectedP(p, '', i) ? ' qs' : ''}"${o || vis && !vis(x, y) ? '' : ` title="${selite(p, i)}"`}>${o ? MARK[o - 1] : p.e[i]}</div>`).join('');
      const o = ownerCell(k); if (o) cls.push('o' + o);
    } else {
      if (p.kind === 'big') { cls.push('big'); const has = (xx, yy) => xx >= 0 && yy >= 0 && xx < N && yy < N && S.cellP[yy * N + xx] === p.id; if (!has(x, y - 1)) cls.push('bt'); if (!has(x, y + 1)) cls.push('bb'); if (!has(x - 1, y)) cls.push('bl'); if (!has(x + 1, y)) cls.push('br'); }
      const main = p.cells[0] === k || (p.kind === 'big' && p.cells.length === 3 && p.cells[1] === k);
      const showIc = p.kind === 'big' ? (p.cells.length === 3 ? p.cells[1] === k : p.cells[0] === k) : true;
      if (p.owner) { cls.push('o' + p.owner); h = `<div class="mk">${MARK[p.owner - 1]}</div>`; }
      else if (p.e && showIc) { const fx = FX[p.e]; h = `<div class="ic ${fx.s} f${fx.f}">${p.e}</div>` + (fx.dir ? `<div class="dir d${p.d} f${fx.f}"></div>` : ''); }
      if (p.shield || (p.shUntil || 0) > S.turnNo) cls.push('sh');
      if (p.e === 'Po' || p.uport) cls.push('portal');
      const r = S.reserved && S.reserved.get(p.id); if (r && r.until > S.turnNo && !p.owner) cls.push('res' + r.team);
      void main;
    }
    if (S.line && S.line.includes(k)) cls.push('win');
    if (S.lastMove && S.lastMove.pieces.includes(p.id)) cls.push('last');
    if (vis && vis(x, y)) cls.push('vis');
    if (el.dataset.f) { cls.push(el.dataset.f); }
    const cn = cls.join(' '), ti = p.kind === 'rock' || p.kind === 'split' || p.owner || vis && !vis(x, y) ? '' : selite(p); // vain muuttuneet ruudut kirjoitetaan sivulle
    if (el.className !== cn) el.className = cn; if (el._h !== h) el.innerHTML = el._h = h; if (el._t !== ti) el.title = el._t = ti;
  }
}
function flash(p, c) { if (c === 'last') return; for (const k of p.cells) { const el = $('c' + k); if (el) { el.dataset.f = c; setTimeout(() => { delete el.dataset.f; el.classList.remove(c); }, 800); } } }
function markLast(p) { for (let i = 0; i < N; i++) { $('cx' + i)?.classList.remove('hot'); $('ry' + i)?.classList.remove('hot'); } const k = p.cells[0]; $('cx' + (k % N))?.classList.add('hot'); $('ry' + Math.floor(k / N))?.classList.add('hot'); }
function drawTeam(t) {
  const T = S.T[t]; if (!T) return; const el = $('tc' + t); const turn = curTeam() === t && !S.ended;
  el.classList.toggle('turn', turn);
  const C = T.cls ? CLASSES[T.cls] : null;
  const fam = Object.entries(T.fam).sort((a, b) => b[1] - a[1])[0];
  const next = T.lvl < 5 ? LEVELS[T.lvl] : null, prev = LEVELS[T.lvl - 1];
  const pct = next ? Math.min(100, (T.xp - prev) / (next - prev) * 100) : 100;
  const plist = [...new Set(S.teams[t])].map(u => { const now = curPlayer() === u && turn; const w = S.warn.get(u) || 0; return `<div class="plr${now ? ' now' : ''}">${esc(pname(u))}${S.juomat.get(u) ? ` <small>🍺 ${esc(S.juomat.get(u))}</small>` : ''}${w ? ` <small>⚠ ${w}/${MAX_WARN}</small>` : ''}${kello.html(u)}</div>`; }).join('');
  let abil = '';
  if (C) abil = C.ab.map((a, i) => { const lv = i + 2, have = T.lvl >= lv; const cd = T.cd['a' + i] || 0; const st = !have ? 'lock' : a.once ? (T.used.ult ? 'cd' : 'rdy') : a.p ? (a.u ? 'rdy' : '') : cd ? 'cd' : 'rdy'; // Arkkitehti (siirra) käytettävissä joka vuoro
    return `<div class="${st}"><b>T${lv} ${a.n}</b>${a.u && have ? ` <code>${a.u}</code>` : ''}${cd && have ? ` · latautuu ${cd}` : ''}<br>${a.d}</div>`; }).join('');
  else abil = `<div>Taso 2 (${LEVELS[1]} XP): tiimi valitsee luokan: 🛡️ Ritari, 🧙 Velho, 🦹 Varas tai 🧱 Rakentaja.</div>`;
  el.innerHTML = `<div class="thead"><div class="mk">${MARK[t]}</div><div><div class="tn">${TEAM[t]}</div><div class="cls">${C ? C.ic + ' ' + C.n : 'Ei luokkaa vielä'}</div></div></div>
    <div class="hero"><div class="avatar" data-f="${fam[1] ? fam[0] : ''}">${C ? C.ic : '🙂'}</div><div class="lvl">Taso <b>${T.lvl}</b> · ${T.xp} XP${next ? ' / ' + next : ' (max)'}<div class="xpbar"><i style="width:${pct}%"></i></div>
    <div class="fams"><span class="v">Voima ${T.fam.v}</span><span class="t">Taika ${T.fam.t}</span><span class="o">Onni ${T.fam.o}</span></div></div></div>
    <div class="plrs">${plist}</div>
    <div class="sec">Reppu${T.mirror ? ' · 🪞 peili päällä' : ''}</div><div class="bag">${T.bag.length ? T.bag.map(k => `<span title="${ITEMS[k].d}">${ITEMS[k].n} <code>${ITEMS[k].u}</code></span>`).join('') : '<span class="empty">Tyhjä</span>'}</div>
    <div class="sec">Kyvyt</div><div class="abil">${abil}</div>
    <div class="sec">Chatin tsemppi <code style="color:var(--gold)">!tsemppaa ${t + 1}</code></div><div class="cheer"><i style="width:${T.cheer / 6 * 100}%"></i></div>`;
  window.mrArmMark?.(el);
}
function drawAll() {
  if (!S.T) return; drawBoard(); drawTeam(0); drawTeam(1);
  const t = curTeam();
  if (!S.ended) $('banner').innerHTML = `${ringHtml(Math.max(0, Math.ceil((S.turnEnd - performance.now()) / 1000)))}<div>Vuorossa <span class="t${t}">${MARK[t]} ${esc(pname(curPlayer()))}</span></div>`;
  $('rules').innerHTML = `Voittoon <b>5 suoraan</b> (vaaka, pysty tai vino) · tapahtuma ${EVENT_EVERY - S.turnNo % EVENT_EVERY} vuoron päästä`;
  $('stopMatch').classList.toggle('hidden', S.ended);
}
