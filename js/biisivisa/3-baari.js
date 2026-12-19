/* Biisivisa: 3-baari.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
// ---------- baaripöytä (Baari-70): väärin vastanneet tämän kierroksen hyväksytyistä äänistä ----------
// Äänet aikajärjestyksessä -> omat juomat (drinkChoices.attach) -> BiisiSeats.wrong -> juontaja omaksi paikakseen, jos juo
function seatPeople() {
  const D = S.drinkers;
  const votes = [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).map(([u, v]) => ({ id: v.id || u, u, name: v.name, answer: 'ABCD'[v.i] }));
  const people = BiisiSeats.wrong(PREFS.own ? drinkChoices.attach(votes) : votes, 'ABCD'[S.correct]);
  if (D.host) { const hp = S.picks?.get('__host') /* juontaja valitsee omansa asetuksista tai chatissa */; people.unshift(Object.assign({ id: '__host', u: '__host', name: hostName(), answer: S.host === null ? '–' : 'ABCD'[S.host], host: 1 }, hp ? { drinkName: hp.d } : {})); }
  { const seen = new Set(), ch = String(S.channel || '').toLowerCase(); // juontaja vain kerran: oma paikka, ei toista paikkaa katsojana
    return people.filter(p => { if (!p.host && ch && (String(p.u || '').toLowerCase() === ch || String(p.id || '').toLowerCase() === ch)) return false;
      const k = p.host ? '__host' : String(p.id || p.u); if (seen.has(k)) return false; seen.add(k); return true; }); }
}
// Baari: liitetään kerran, näyttää vain aktiivisen pöydän. Tila (juotu, myöhässä, bonus, maininta) on S.dk:ssa, ei DOMissa.
const omaHost = window.Omaquu?.create();
const Bar = (() => {
  const el = $('bar');
  el.innerHTML = `<div class="pub" id="pub"><div class="pub-fx" aria-hidden="true"><i class="light"></i><i class="smoke s1"></i><i class="smoke s2"></i><i class="smoke s3"></i></div>
  <div class="pub-title"><div class="pub-line" id="pubLine">Biisivisa</div><h2>Väärin vastanneet</h2>
   <div class="pub-timer hidden" id="pubTimer"><div class="pt-lbl" id="ptLbl"></div><div class="pt-num" id="dtNum"></div><div id="dtTrack"><b id="dtBar"></b></div></div>
   <p id="pubInfo" aria-live="polite"></p><p id="pubDone" class="hidden"></p></div>
  <div class="pub-tv tvslot" id="barTv"></div><div id="bonusArea"></div>
  <div class="pub-row"><img src="baari/13-Savu.webp" class="pub-ash" alt=""><ol id="seats"></ol><img src="baari/14-Shottirivi.webp" class="pub-shots" alt=""></div>
  <nav class="pub-pager" id="pager" aria-label="Pöydät" hidden><button type="button" id="pgPrev" aria-label="Edellinen pöytä" title="Edellinen pöytä (←)">${ic('prev')}</button><div class="pg-mid"><b id="pgLbl"></b><span id="pgDots"></span></div><button type="button" id="pgNext" aria-label="Seuraava pöytä" title="Seuraava pöytä (→)">${ic('next')}</button></nav>
  </div><div id="feed"></div><div id="pubSay" class="hidden"></div><button type="button" id="barClose" class="cta">${ic('close')}Sulje esikatselu</button>`;
  const pub = $('pub'), ol = $('seats'), pager = $('pager');
  let people = [], tables = [], idx = 0, cap = 0, round = 0, fin = false, preview = false, from = null, auto = null, swT = null, hideT = null, onPage = null, grp = false;
  const stateOf = u => (!preview && S.dk?.get(u)) || {};
  const capacity = () => PREFS.bar ? Math.max(2, Math.min(PREFS.tMax, Math.floor((pub.clientWidth || innerWidth) / 192))) : Math.max(1, people.length);
  const label = p => (p.host ? 'Juontaja · ' : '') + (p.auto ? p.drinkName : cap1(p.drinkName)) + (fin ? ' ×2' : '');
  const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  function setGlass(g, d) { const [file, , size, foot] = d; g.src = 'baari/' + file + '.webp'; g.style.setProperty('--scale', size); g.style.setProperty('--foot', foot); }
  function paint(li) { const s = stateOf(li.dataset.u); for (const k of ['done', 'late', 'bonus', 'said']) li.classList.toggle(k, !!s[k]);
    let rb = li.querySelector('.pub-rank'); if (s.rank) { if (!rb) { rb = node('em', 'pub-rank'); li.append(rb); } rb.className = 'pub-rank' + (s.rank <= 3 ? ' r' + s.rank : ''); rb.textContent = s.rank + '.' + (s.t != null ? ' · ' + s.t.toFixed(1).replace('.', ',') + ' s' : ''); } else rb?.remove(); }
  function seatEl(p, d) {
    const li = node('li', 'pub-seat' + (p.host ? ' host' : '')); li.dataset.u = p.u; li.style.setProperty('--d', d + 'ms');
    const pad = node('div', 'pub-pad'), g = new Image(); g.className = 'pub-glass'; g.alt = ''; g.decoding = 'async'; setGlass(g, p.drink); pad.append(g);
    if (p.host && PREFS.bar && omaHost && window.Omaquu.host(S.channel, p)) {
      const total = scope('night')[hostName()]?.d ?? S.game?.[hostName()]?.d ?? 0;
      const path = preview ? [0] : omaHost.visit(S.channel, p, S.drinkers, total);
      if (path) window.Omaquu.mount(pad, path);
    }
    const plate = node('div', 'pub-plate'), nm = node('b', 'pub-name', p.name), dr = node('small', 'pub-drink', label(p));
    nm.dir = dr.dir = 'auto'; dr.title = dr.textContent + (p.category ? ' · ' + p.category : '');
    plate.append(node('span', 'pub-token', p.answer), nm, dr); li.append(pad, plate); paint(li); return li;
  }
  function drawDots() {
    pager.hidden = tables.length < 2 || grp;
    $('pgLbl').textContent = 'Pöytä ' + (idx + 1) + ' / ' + tables.length; $('pubLine').dataset.tour = !grp && tables.length > 1 ? `Pöytä ${idx + 1} / ${tables.length}` : '';
    $('pgDots').replaceChildren(...tables.map((tb, i) => node('i', (i === idx ? 'cur ' : '') + (tb.length && tb.every(p => stateOf(p.u).done) ? 'all' : ''))));
    if (!preview) $('pubDone').textContent = `✓ ${people.filter(p => stateOf(p.u).done).length} / ${people.length} juonut`;
  }
  function flip(base, step) { // kierroksen ensimmäinen pöytä: nimikyltit liukuvat äänten laskennan nimistä paikoilleen
    [...ol.children].forEach((li, i) => { const r0 = from?.get(li.dataset.u); if (!r0) return; const plate = li.querySelector('.pub-plate'), r1 = plate.getBoundingClientRect(); li.classList.add('flip');
      try { plate.animate([{ transform: `translate(${r0.left - r1.left}px,${r0.top - r1.top}px) scale(.8)`, opacity: .25 }, { transform: 'none', opacity: 1 }], { duration: 1150, delay: base + i * step - 250, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); } catch {} });
    from = null;
  }
  function draw(page, how) {
    if (!tables.length) { ol.replaceChildren(); pager.hidden = true; return; }
    idx = ((page % tables.length) + tables.length) % tables.length;
    const seats = tables[idx];
    const build = () => {
      pub.style.setProperty('--seats', Math.max(1, seats.length)); pub.dataset.count = seats.length;
      const cin = how === 'first', base = cin ? 1150 : 150, step = cin ? 300 : 150;
      ol.replaceChildren(...seats.map((p, i) => seatEl(p, base + i * step)));
      if (cin && from) flip(base, step);
      drawDots(); onPage?.();
    };
    clearTimeout(swT);
    if (how === 'switch' && ol.children.length) { ol.classList.add('leave'); swT = setTimeout(() => { ol.classList.remove('leave'); build(); }, 400); }
    else { ol.classList.remove('leave'); build(); }
  }
  function layout(force) {
    if (grp) return;
    if (!people.length) return draw(0);
    const c = capacity(); if (!force && c === cap) return;
    const anchor = force ? null : tables[idx]?.[0]?.u;
    cap = c; tables = planTables(people, cap, round, force); people = tables.flat();
    draw(anchor ? Math.max(0, tables.findIndex(tb => tb.some(p => p.u === anchor))) : 0, force ? 'first' : 'switch'); startAuto(force ? 1150 + Math.max(0, (tables[idx]?.length || 1) - 1) * 300 + 1300 : 900);
  }
  new ResizeObserver(() => { if (el.classList.contains('on') && !el.classList.contains('out') && people.length) layout(false); }).observe(pub);
  function startAuto(lead = 0) { // pöydän näyttöaika lasketaan vasta, kun lasit ovat laskeutuneet
    stopAuto(); if (!PREFS.tAuto || !PREFS.bar || tables.length < 2) return;
    const secs = Math.max(3, PREFS.tSecs) * 1000, tick = () => { draw(idx + 1, 'switch'); auto = setTimeout(tick, secs + 900); };
    auto = setTimeout(tick, lead + secs);
  }
  function stopAuto() { clearTimeout(auto); auto = null; }
  // yhteiskuva: kaikki juojat yhdessä kuvassa (pöytäkierroksen jälkeen, kun juominen alkaa)
  function group() {
    if (!people.length || grp) return; stopAuto(); clearTimeout(swT); grp = true;
    const n = people.length, w = pub.clientWidth || innerWidth, h = pub.clientHeight || innerHeight;
    const narrow = w < 900, top = narrow ? 30 : 40; let best = [n, 1, 0]; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(w * (narrow ? .94 : .54) / c / 1.05, h * (96 - top) / 100 / r / 1.25); if (s > best[2]) best = [c, r, s]; }
    const ph = Math.max(4, (96 - top) / best[1] - 11);
    pub.style.setProperty('--gc', best[0]); pub.style.setProperty('--gr', best[1]); pub.style.setProperty('--gtop', top); pub.style.setProperty('--ph', ph.toFixed(1)); pub.style.setProperty('--seats', best[0]);
    pager.hidden = true; $('pubLine').dataset.tour = '';
    const go = () => { ol.classList.remove('leave'); pub.classList.add('grp'); pub.classList.remove('two'); ol.replaceChildren(...people.map((p, i) => seatEl(p, 80 + i * Math.min(90, 1400 / n)))); drawDots(); };
    if (ol.children.length) { ol.classList.add('leave'); swT = setTimeout(go, 400); } else go();
  }
  function ranking(list, late) { // juomisen jälkeen: nopeusjärjestys !juotu-kuittausten mukaan
    pub.classList.add('ranked'); let box = $('rankBox'); if (!box) { box = node('div'); box.id = 'rankBox'; pub.append(box); }
    box.replaceChildren(node('h3', '', list.length ? 'Nopeusjärjestys' : 'Kukaan ei kuitannut !juotu'));
    const o = node('ol'); list.slice(0, 12).forEach((r, i) => { const li = node('li'); li.append(node('b', '', String(i + 1)), node('span', '', r.name), node('em', '', r.t != null ? r.t.toFixed(1).replace('.', ',') + ' s' : '✓')); o.append(li); }); box.append(o);
    const more = node('div', 'late', list.length > 3 ? '+ 99 muuta' : ''); box.append(more);
    if (late.length) box.append(node('div', 'late', 'Kuittaamatta: ' + late.slice(0, 8).join(', ') + (late.length > 8 ? '…' : '')));
    // TV-ruutu on oikeassa yläkulmassa: lista alkaa sen alta ja lyhennetään mahtumaan (muuten TV peittää kärjen ja loppupää leikkautuu)
    const tv = $('barTv').getBoundingClientRect(), pr = pub.getBoundingClientRect();
    if (innerWidth > 900 && tv.height) { const top = tv.bottom - pr.top + 12; Object.assign(box.style, { top: top + 'px', transform: 'none', maxHeight: Math.max(140, pr.height - top - 16) + 'px' }); }
    while (box.scrollHeight > box.clientHeight + 1 && o.children.length > 3) o.lastElementChild.remove();
    if (list.length > o.children.length) more.textContent = `+ ${list.length - o.children.length} muuta`; else more.remove();
  }
  function step(d) { if (grp || tables.length < 2 || el.classList.contains('out')) return false; draw(idx + d, 'switch'); if (auto) startAuto(); return true; }
  function focus(u) { if (grp) return; const i = tables.findIndex(tb => tb.some(p => p.u === u)); if (i >= 0 && i !== idx) { draw(i, 'switch'); if (auto) startAuto(); } }
  function repaint(u) { const li = [...ol.children].find(x => x.dataset.u === u); if (li) paint(li); if (tables.length) drawDots(); }
  function setDrink(id, name) { // !juoma kesken pöydän: lasi vaihtuu heti
    const key = String(id).toLowerCase(), p = people.find(x => x.id === key); if (!p) return false;
    const m = BiisiSeats.matchDrink(name);
    Object.assign(p, { drink: m.tuple, drinkName: m.name, drinkId: m.id, category: m.category, auto: false, unknown: m.reason === 'fallback' });
    const li = [...ol.children].find(x => x.dataset.u === p.u);
    if (li) { setGlass(li.querySelector('.pub-glass'), p.drink); li.querySelector('.pub-drink').textContent = label(p); li.classList.remove('swap'); void li.offsetWidth; li.classList.add('swap'); }
    return true;
  }
  function show(list, o = {}) {
    clearTimeout(hideT); clearTimeout(swT); stopAuto();
    grp = false; pub.classList.remove('grp', 'ranked'); $('rankBox')?.remove(); $('pubLine').dataset.tour = '';
    preview = !!o.preview; fin = !!o.final; round = o.round || 0; from = o.from || null; onPage = o.onPage || null; cap = 0; idx = 0; tables = []; people = list.slice();
    el.classList.toggle('plain', !PREFS.bar); el.classList.toggle('preview', preview);
    pub.classList.remove('timing'); $('pubTimer').className = 'pub-timer hidden';
    $('pubLine').textContent = 'Biisivisa' + (fin ? ' · finaali' : '');
    $('pubInfo').textContent = o.info || ''; $('pubDone').classList.add('hidden');
    $('bonusArea').replaceChildren(); $('feed').replaceChildren(); $('pubSay').replaceChildren(); $('pubSay').className = 'hidden'; delete $('pubSay').dataset.k;
    el.classList.remove('out', 'show', 'lit'); el.classList.add('on');
    layout(true);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!el.classList.contains('on') || el.classList.contains('out')) return; el.classList.add('show'); hideT = setTimeout(() => el.classList.add('lit'), 450); }));
    return people.length;
  }
  function hide(instant) {
    stopAuto(); clearTimeout(swT);
    if (!el.classList.contains('on')) return;
    preview = false; grp = false; el.classList.remove('show', 'lit'); el.classList.add('out');
    clearTimeout(hideT); hideT = setTimeout(() => { el.classList.remove('on', 'out', 'preview'); ol.replaceChildren(); people = []; tables = []; }, instant ? 0 : 800);
  }
  $('pgPrev').onclick = () => step(-1); $('pgNext').onclick = () => step(1); $('barClose').onclick = () => hide();
  return { show, hide, step, focus, repaint, setDrink, group, ranking, isGroup: () => grp,
    current: () => tables[idx] || [], tables: () => tables, people: () => people, page: () => idx,
    visible: () => el.classList.contains('on') && !el.classList.contains('out'), isPreview: () => preview && el.classList.contains('on') && !el.classList.contains('out'),
    settleMs: n => 1150 + Math.max(0, n - 1) * 300 + 1300,
    info: html => { $('pubInfo').innerHTML = html; }, // vain pelin omia vakiotekstejä
    done: on => $('pubDone').classList.toggle('hidden', !on) };
})();
function toTable() {
  S.phase = 'drinkers'; const D = S.drinkers, fin = D.final;
  fade(player?.getVolume?.() ?? 70, 35, 2); // oikea biisi jää soimaan hiljempaa taustalle
  const from = new Map(); document.querySelectorAll('#ov .chip[data-u]').forEach(el => from.set(el.dataset.u, el.getBoundingClientRect()));
  const people = seatPeople();
  S.dk = new Map(people.map(p => [p.u, { done: false, late: false, bonus: false, said: false }]));
  S.dkAt = new Map(); S.dkFirst = false; S.sayFor = new Map();
  setLvl(1);
  Bar.show(people, { round: S.qi, final: fin, from, onPage: () => { showSay(); Nirmo.table(); }, info: `${people.length} juo${fin ? ' tuplasti' : ''} · juontaja antaa merkin` });
  later(hideOv, 650); later(() => tvTo($('barTv')), 1100); sfx('buzz');
  D.wrong.forEach(w => kipRow(w.u, w.name).owed++);
  const ready = () => { later(planSays, 900); const nt = Bar.tables().length, tour = nt > 1 ? Math.round((nt - 1) * (Math.max(3, PREFS.tSecs) + .9) + Math.max(3, PREFS.tSecs)) : 0;
    Bar.info(`${people.length} juo${fin ? ' tuplasti' : ''}${nt > 1 ? ` · ${nt} pöytää, kierretään kaikki` : ''} · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>`); wait(Math.max(10, tour + 2), drinkWarn, 'Juokaa!'); };
  const seated = Bar.settleMs(Bar.current().length);
  if (D.bonus) later(() => roulette(D.wrong.map(w => w.name), D.bonus, ready), seated + 300);
  else later(ready, seated);
}

// juomisen ajaksi biisin paras kohta (kertosäe noin 55 % kohdalla), tiukka feidaus sisään ja ulos
function bestPart() {
  if (!player?.seekTo) return;
  const dur = player.getDuration?.() || 0, id = S.song?.id;
  let t = S.song?.hp ?? (dur ? Math.round(dur * .55) : 60);
  if (dur) t = Math.max(20, Math.min(t, dur - 40));
  fade(player.getVolume?.() ?? 35, 0, .35, () => {
    try { player.seekTo(t, true); player.playVideo(); } catch {}
    let k = 0; const iv = setInterval(() => {
      k++; const ok = player.getPlayerState?.() === 1 && Math.abs((player.getCurrentTime?.() || 0) - t) < 3;
      if (ok || k > 60) { clearInterval(iv); if (S.song?.id === id && ['drinkwarn', 'drinking'].includes(S.phase)) { V.t0 = performance.now(); fade(0, 100, .6); } }
    }, 50); S.timers.push(iv);
  });
}
function partOut() { fade(player?.getVolume?.() ?? 100, 0, .8, () => { try { player.pauseVideo(); } catch {} }); }
const R = {
  cheer: ['Kippis, {n}!', 'Hyvin juotu, {n}!', '{n} hoiti homman!', 'Skål, {n}!', '{n} on tänään vauhdissa!', 'Lasi tyhjä, {n}. Kunnioitusta.'],
  no: ['Ei selityksiä, {n}. Juoma alas!', '{n}, säännöt ovat säännöt.', 'Valitus kirjattu, {n}. Juoma silti.'],
  q: ['{n}, kysymykset vasta juoman jälkeen!', 'Hyvä kysymys, {n}. Juo ensin.'],
  other: ['{n}, puhetta riittää, mutta onko lasi jo tyhjä?', 'Kirjoitettu, {n}. Kirjoita !juotu, kun olet juonut.', '{n} yrittää vaihtaa puheenaihetta…'],
  early: ['{n}, malta hetki! Juominen ei ole vielä alkanut. Kirjoita !juotu vasta, kun ajastin käy.', 'Liian aikaisin, {n}. Odota ajastinta ja kuittaa sitten !juotu.', '{n}, ei vielä! Kuittaus lasketaan vasta, kun juomisen aika alkaa.'],
  watcher: ['{n} selvisi tästä kierroksesta ja kannustaa.', '{n} katsoo vierestä selvin päin.', '{n} on tällä kertaa turvassa.'],
};
setInterval(() => { // etuajassa kuitatut merkitään juoduiksi, kun juomisen ajastin on käynyt KIP_EARLY s (ei aikaa, ei ennätystä)
  if (!['drinking', 'drinkdone'].includes(S.phase) || !S.dk) return; const now = performance.now();
  S.dk.forEach((c, u) => { const at = S.dkAt?.get(u); if (!c.pend || c.done || !at || now - at < KIP_EARLY * 1000) return;
    c.pend = false; c.done = true; c.late = false; c.rank = (S.dkN = (S.dkN || 0) + 1); c.t = null; Bar.repaint(u);
    if (u !== '__host') { const w = S.drinkers?.wrong?.find(x => x.u === u), nm = w?.name || u, r = kipRow(u, nm); r.n++; r.streak++; r.maxStreak = Math.max(r.maxStreak, r.streak); recordKip(nm, null); feed(nm, '!juotu', `✓ ${nm}: etuajassa tullut kuittaus merkitty juoduksi`); } });
}, 400);
const KIP_EARLY = 2; // s: ajastimen alusta, tätä nopeampi kuittaus on ehditty kirjoittaa ennen kuin juominen alkoi
function next() {
  clearLater(); tvOff(); Bar.hide();
  if ((S.qi + 1) % 5 === 0 && S.qi + 1 < S.total && S.phase !== 'board') { showBoard('game', true); return wait(15, next2, 'Seuraava biisi'); }
  next2();
}
function next2() {
  if (S.qi + 1 >= S.total) return end();
  const v = player?.getVolume?.() ?? 0, on = player?.getPlayerState?.() === 1 && v > 0 && !player?.isMuted?.();
  const go2 = () => { try { player.pauseVideo(); } catch {} S.qi++; loadSong(); };
  if (on) { S.phase = 'out'; fade(v, 0, .9, go2); } else { clearInterval(fadeIv); go2(); } // vanha biisi hiljenee ensin, vasta sitten uusi latautuu mykistettynä
}
const SC = { game: 'Tämä peli', night: 'Tämä ilta', all: 'Kaikki ajat' };
$('ov').onclick = e => { if (e.target.id !== 'againBtn' && leaveLoop()) return; const b = e.target.closest('[data-sc]'); if (!b) return; if (S.phase === 'end') return drawEnd(b.dataset.sc); showBoard(b.dataset.sc, S.phase === 'board'); };
function end() {
  cancelWait(); clearLater(); Nirmo.finishGame(); tvOff(); Bar.hide(); $('lock').textContent = ''; $('lock').classList.remove('on'); fade(player?.getVolume?.() ?? 30, 0, 2, () => { try { player.pauseVideo(); } catch {} }); // lock tyhjäksi: viimeisen kierroksen "Juontaja oikein" ei jää loppuruutuihin
  S.ment = mentions();
  koosteVisa();
  if (S.ment.list.length || S.ment.honor.length) { showMentions(S.ment, true); wait(25, () => drawEnd('game'), 'Lopputulokset'); }
  else drawEnd('game');
}
function drawEnd(sc, fromLoop) {
  S.phase = 'end';
  const g = Object.entries(S.game);
  const by = (f, k) => { const c = k ? g.filter(([, v]) => v[k] > 0) : g; return c.length ? c.slice().sort(f)[0][0] : '–'; }; // janoisin vain jos joku joi, tietäjä vain jos joku sai pisteitä
  const thirsty = by((a, b) => b[1].d - a[1].d, 'd'), wise = by((a, b) => b[1].p - a[1].p, 'p'), sober = by((a, b) => a[1].d - b[1].d || b[1].a - a[1].a);
  const wp = S.game[wise]?.p || 0, td = S.game[thirsty]?.d || 0; // pistenumerot: tietäjän pisteet kultaisina, janoisimman juomat punaisina
  showOv('end', `<img class="trophy" src="kuvat/pokaali.webp" alt=""><h2 style="font-size:clamp(44px,6.5vw,96px)">Peli päättyi</h2>
   <div class="titles"><div class="ttl" style="animation-delay:.6s"><small>Illan janoisin</small><div>${esc(thirsty)}</div>${td ? `<div class="ttp">${JomaNum.html(td, { vari: 'punainen', koko: '.8em', efekti: 'litsa', viive: .9 })}<small> juomaa</small></div>` : ''}</div><div class="ttl" style="animation-delay:1.6s"><small>Tietäjä</small><div>${esc(wise)}</div>${wp ? `<div class="ttp">${JomaNum.html(wp, { vari: 'kulta', koko: '.9em', efekti: 'litsa hehku', viive: 1.9 })}<small> pistettä</small></div>` : ''}</div><div class="ttl" style="animation-delay:2.6s"><small>Selvin</small><div>${esc(sober)}</div></div></div>
   ${scopeBtns(sc)}${boardHtml(sc)}`); // Uusi peli: pelin oma toimintonappi oikeassa alakulmassa (ei toista nappia)
  wait(0, newGame, 'Uusi peli', true);
  if (fromLoop) S.phase = 'loop'; else startLoop();
}
function newGame() { window.JomaKooste?.piilota(); stopLoop(); cancelWait(); clearLater(); clearInterval(S.cdIv); tvOff(); Bar.hide(true); hideOv(); $('game').classList.add('hidden'); $('setup').classList.remove('hidden'); S.phase = 'setup'; S.genre = ''; drawGenres(); }
