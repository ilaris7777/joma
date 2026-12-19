// ---------- baaripöytä (Baari-70): väärin vastanneet tämän kierroksen hyväksytyistä äänistä ----------
// Äänet aikajärjestyksessä -> omat juomat (drinkChoices.attach) -> BiisiSeats.wrong -> juontaja omaksi paikakseen, jos juo
function seatPeople() {
  const D = S.drinkers;
  const votes = [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).map(([u, v]) => ({ id: v.id || u, u, name: v.name, answer: 'ABC'[v.i] }));
  const people = BiisiSeats.wrong(PREFS.own ? drinkChoices.attach(votes) : votes, 'ABC'[S.correct]);
  if (D.host) { const hp = S.picks?.get('__host') /* juontaja valitsee omansa asetuksista tai chatissa */; people.unshift(Object.assign({ id: '__host', u: '__host', name: hostName(), answer: S.host === null ? '–' : 'ABC'[S.host], host: 1 }, hp ? { drinkName: hp.d } : {})); }
  return people;
}
// pöytäjako BiisiSeats.planilla; automaattiset juomat asetusten mukaan (ei toistoa saman pöydän sisällä)
function planTables(people, n, round, first) {
  if (!first) return BiisiSeats.plan(people, n, 0); // juomat on jo valittu, vain pöytäjako muuttuu
  const tables = BiisiSeats.plan(people, n, PREFS.rot ? round : 0);
  const order = PREFS.soft ? SOFT_IDS : BiisiSeats.catalog.map(d => d.id);
  const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (const tb of tables) {
    tb.forEach(p => { p.auto = p.reason === 'rotation'; p.unknown = p.reason === 'fallback'; });
    if (!PREFS.soft && PREFS.rot) continue;
    const used = new Set(tb.filter(p => !p.auto).map(p => p.drinkId));
    for (const p of tb) {
      if (!p.auto) continue;
      const k = PREFS.rot ? p.seat + round : hash(p.id); let id = order[0];
      for (let j = 0; j < order.length; j++) { id = order[(k + j) % order.length]; if (!used.has(id)) break; }
      used.add(id); const c = BiisiSeats.catalog.find(d => d.id === id);
      Object.assign(p, { drink: c.tuple, drinkName: c.label, drinkId: id, category: c.category });
    }
  }
  return tables;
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
  let people = [], tables = [], idx = 0, cap = 0, round = 0, fin = false, preview = false, from = null, auto = null, swT = null, hideT = null, onPage = null;
  const stateOf = u => (!preview && S.dk?.get(u)) || {};
  const capacity = () => PREFS.bar ? Math.max(2, Math.min(PREFS.tMax, Math.floor((pub.clientWidth || innerWidth) / 192))) : Math.max(1, people.length);
  const label = p => (p.host ? 'Juontaja · ' : '') + (p.auto ? p.drinkName : cap1(p.drinkName)) + (fin ? ' ×2' : '');
  const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  function setGlass(g, d) { const [file, , size, foot] = d; g.src = 'baari/' + file + '.webp'; g.style.setProperty('--scale', size); g.style.setProperty('--foot', foot); }
  function paint(li) { const s = stateOf(li.dataset.u); for (const k of ['done', 'late', 'bonus', 'said']) li.classList.toggle(k, !!s[k]); }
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
    pager.hidden = tables.length < 2;
    $('pgLbl').textContent = 'Pöytä ' + (idx + 1) + ' / ' + tables.length;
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
  function step(d) { if (tables.length < 2 || el.classList.contains('out')) return false; draw(idx + d, 'switch'); if (auto) startAuto(); return true; }
  function focus(u) { const i = tables.findIndex(tb => tb.some(p => p.u === u)); if (i >= 0 && i !== idx) { draw(i, 'switch'); if (auto) startAuto(); } }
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
    preview = false; el.classList.remove('show', 'lit'); el.classList.add('out');
    clearTimeout(hideT); hideT = setTimeout(() => { el.classList.remove('on', 'out', 'preview'); ol.replaceChildren(); people = []; tables = []; }, instant ? 0 : 800);
  }
  $('pgPrev').onclick = () => step(-1); $('pgNext').onclick = () => step(1); $('barClose').onclick = () => hide();
  return { show, hide, step, focus, repaint, setDrink,
    current: () => tables[idx] || [], tables: () => tables, people: () => people, page: () => idx,
    visible: () => el.classList.contains('on') && !el.classList.contains('out'), isPreview: () => preview && el.classList.contains('on') && !el.classList.contains('out'),
    settleMs: n => 1150 + Math.max(0, n - 1) * 300 + 1300,
    info: html => { $('pubInfo').innerHTML = html; }, // vain pelin omia vakiotekstejä
    done: on => $('pubDone').classList.toggle('hidden', !on) };
})();
function barPreview() { // asetuksista: näytä baari esimerkkipelaajilla, ei vaikuta peliin eikä tilastoihin
  const names = ['Jukeboksi', 'VinylVille', 'Kultakurkku', 'Yökiitäjä', 'RiffiRane', 'Taajuus', 'Pekka_92', 'kaljakoira', 'Mirja', 'TuopinTeemu', 'huurteinen', 'SaunaSami', 'DJ_Rauha'];
  const ds = ['lonkero', 'kossu', 'neipa', 'glögi', 'tequila sunrise', 'päärynäsidukka', '', 'rommi kolalla', '', 'west coast ipa', '', 'kahvi', ''];
  const people = names.map((n, i) => Object.assign({ id: 'esim' + i, u: 'esim' + i, name: n, answer: 'AC'[i % 2] }, ds[i] && PREFS.own ? { drinkName: ds[i] } : {}));
  if (S.channel === 'omaquu' && omaHost && PREFS.bar) {
    Object.assign(people[0], { id: '__host', u: '__host', host: 1, name: hostName() });
  }
  Bar.show(people, { preview: true, round: Math.floor(Math.random() * 70), info: `${people.length} pelaajaa · esikatselu · nuolet vaihtavat pöytää, Esc sulkee` });
}
function toTable() {
  S.phase = 'drinkers'; const D = S.drinkers, fin = D.final;
  fade(player?.getVolume?.() ?? 70, 35, 2); // oikea biisi jää soimaan hiljempaa taustalle
  const from = new Map(); document.querySelectorAll('#ov .chip[data-u]').forEach(el => from.set(el.dataset.u, el.getBoundingClientRect()));
  const people = seatPeople();
  S.dk = new Map(people.map(p => [p.u, { done: false, late: false, bonus: false, said: false }]));
  S.dkAt = new Map(); S.dkFirst = false; S.sayFor = new Map();
  setLvl(1);
  Bar.show(people, { round: S.qi, final: fin, from, onPage: showSay, info: `${people.length} juo${fin ? ' tuplasti' : ''} · juontaja antaa merkin` });
  later(hideOv, 650); later(() => tvTo($('barTv')), 1100); sfx('buzz');
  D.wrong.forEach(w => kipRow(w.u, w.name).owed++);
  const ready = () => { later(planSays, 900); Bar.info(`${people.length} juo${fin ? ' tuplasti' : ''} · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>`); wait(10, drinkWarn, 'Juokaa!'); };
  const seated = Bar.settleMs(Bar.current().length);
  if (D.bonus) later(() => roulette(D.wrong.map(w => w.name), D.bonus, ready), seated + 300);
  else later(ready, seated);
}
