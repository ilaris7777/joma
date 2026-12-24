/* Biisivisa + Wiki-visa: baarinäkymä #bar. Pöydät, lasit ja kyltit piirtää yhteinen JomaPoyta (poyta/poyta.js, Ilari 2026-12-19).
   Tämä tiedosto pitää pelien oman kehyksen: otsikko, ajastin, TV, bonusarvonta, chat-syöte, maininnat ja nopeusjärjestys.
   const Bar = visaBaari('Biisivisa', omaHost)   (kutsutaan pelin 3-baari.js / 5-baari.js -tiedostossa)
   Tila (juotu, myöhässä, bonus, maininta, sijoitus) on S.dk:ssa, ei DOMissa. Juomat valitaan kerran show-kutsussa (planTables);
   sivunvaihto, koon muutos ja uudelleenpiirto eivät valitse juomia, kirjaa pisteitä eivätkä edistä Omaquun hahmoa. */
function visaBaari(peli, omaHost) {
  const el = $('bar');
  el.innerHTML = `<div class="pub" id="pub"><div class="pub-jp" id="pubJp"></div><div class="pub-fx" aria-hidden="true"><i class="light"></i></div>
  <div class="pub-title"><div class="pub-line" id="pubLine">${peli}</div><h2 id="pubTitle">Väärin vastanneet</h2>
   <div class="pub-timer hidden" id="pubTimer"><div class="pt-lbl" id="ptLbl"></div><div class="pt-num" id="dtNum"></div><div id="dtTrack"><b id="dtBar"></b></div></div>
   <p id="pubInfo" aria-live="polite"></p><p id="pubDone" class="hidden"></p></div>
  <div class="pub-tv tvslot" id="barTv"></div><div id="bonusArea"></div>
  </div><div id="feed"></div><div id="pubSay" class="hidden"></div><button type="button" id="barClose" class="cta">${ic('close')}Sulje esikatselu</button>`;
  const pub = $('pub');
  let people = [], byU = new Map(), round = 0, fin = false, preview = false, hideT = null, onPage = null, grp = false, leadT = 0, autoMs = 0, kierto = 0, sivuja = null;
  const jp = JomaPoyta.luo($('pubJp'), { hero: false, onPage: () => { drawDots(); if (autoMs) askel(); onPage?.(); }, hahmo });
  const stateOf = u => (!preview && S.dk?.get(u)) || {};
  const label = p => (p.host ? 'Juontaja · ' : '') + (p.auto ? p.drinkName : cap1(p.drinkName)) + (fin && !p.n ? ' ×2' : ''); // p.n = kerätyt huikat (juomatauko), näkyy kyltissä erikseen
  const row = p => { const s = stateOf(p.u); return { id: p.u, name: p.name, drink: p.drink, drinkId: p.drinkId, drinkName: p.drinkName, token: p.answer, n: p.n || 0, host: !!p.host, label: label(p),
    done: !!s.done, late: !!s.late, bonus: !!s.bonus, said: !!s.said, rank: s.rank || 0, t: s.t }; };
  function hahmo(r, box) { // Omaquun hahmo juontajan lasin taakse, vain kanavalla omaquu. visit() ei edistä tilaa uudelleenpiirrossa.
    const p = byU.get(r.id);
    if (!p?.host || !PREFS.bar || !omaHost || !window.Omaquu?.host(S.channel, p)) return false;
    const total = scope('night')[hostName()]?.d ?? S.game?.[hostName()]?.d ?? 0;
    const path = preview ? [0] : omaHost.visit(S.channel, p, S.drinkers, total);
    if (!path) return false;
    const dummy = new Image(); dummy.className = 'pub-glass'; dummy.alt = ''; box.append(dummy); // Omaquu.mount siirtää tämän, oikea lasi pysyy edessä
    window.Omaquu.mount(box, path);
    return true;
  }
  function drawDots() {
    const t = jp.tieto();
    $('pubLine').dataset.tour = t.pages > 1 ? `Sivu ${t.page + 1} / ${t.pages}` : '';
    if (!preview) $('pubDone').textContent = `✓ ${people.filter(p => stateOf(p.u).done).length} / ${people.length} juonut`;
  }
  function startAuto(lead = 0) { // sivujen kierto alkaa vasta, kun lasit ovat laskeutuneet
    stopAuto(); if (!PREFS.tAuto || !PREFS.bar || jp.tieto().pages < 2) return;
    autoMs = sivuS() * 1000 + 900; askel(lead);
  }
  function askel(lead = 0) { // juuri ennen "Juoma käteen" -hetkeä sivu ei enää vaihdu: lasit putoaisivat silloin tyhjälle pöydälle
    clearTimeout(leadT);
    leadT = setTimeout(() => { if (!preview && S.phase === 'drinkers' && A.fn && !A.paused && A.left < 2.5) return askel(); jp.seuraava(1); }, lead + autoMs);
  }
  const sivuS = () => sivuja ? sivuja(jp.tieto().pages) : Math.max(3, Math.min(PREFS.tSecs, kierto ? kierto / jp.tieto().pages : 99)); // juomatauko: koko kierros enintään noin kierto s, ettei iso porukka venytä esittelyä
  function stopAuto() { clearTimeout(leadT); autoMs = 0; jp.kierto(0); }
  // juomisen ajaksi: kaikki juojat näkyvät sivu kerrallaan (enintään kolme pöytää), sivut vaihtuvat itsestään
  function group() {
    if (!people.length || grp) return; grp = true; stopAuto();
    if (jp.tieto().pages > 1) jp.kierto(7000); // näkyvä pöytä jää paikalleen, seuraavat vaihtuvat siitä eteenpäin
    drawDots();
  }
  function ranking(list, late, valmis) { // juomisen jälkeen: nopeusjärjestys !juotu-kuittausten mukaan; valmis = myöhässä olevat on jo ratkaistu
    const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    pub.classList.add('ranked'); let box = $('rankBox'); if (!box) { box = node('div'); box.id = 'rankBox'; pub.append(box); }
    box.replaceChildren(node('h3', '', list.length ? 'Nopeusjärjestys' : valmis ? 'Kukaan ei kuitannut !juotu' : 'Odotetaan kuittauksia…'));
    const o = node('ol'); list.slice(0, 12).forEach((r, i) => { const li = node('li'); li.append(node('b', '', r.rank ? String(i + 1) : '–'), node('span', '', r.name), node('em', '', r.t != null ? r.t.toFixed(1).replace('.', ',') + ' s' : '✓')); o.append(li); }); box.append(o);
    const more = node('div', 'late', list.length > 3 ? '+ 99 muuta' : ''); box.append(more);
    if (late.length) box.append(node('div', 'late', 'Kuittaamatta: ' + late.slice(0, 8).join(', ') + (late.length > 8 ? '…' : '')));
    // TV-ruutu on oikeassa yläkulmassa: lista alkaa sen alta ja lyhennetään mahtumaan
    const tv = $('barTv').getBoundingClientRect(), pr = pub.getBoundingClientRect();
    if (innerWidth > 900 && tv.height) { const top = tv.bottom - pr.top + 12; Object.assign(box.style, { top: top + 'px', transform: 'none', maxHeight: Math.max(140, pr.height - top - 16) + 'px' }); }
    while (box.scrollHeight > box.clientHeight + 1 && o.children.length > 3) o.lastElementChild.remove();
    if (list.length > o.children.length) more.textContent = `+ ${list.length - o.children.length} muuta`; else more.remove();
  }
  function step(d) { if (el.classList.contains('out') || jp.tieto().pages < 2) return false; jp.seuraava(d); if (!grp) startAuto(); else jp.kierto(7000); return true; }
  function focus(u) { jp.nayta(u); }
  function repaint(u) { const p = byU.get(u); if (p) jp.paivita(u, row(p)); drawDots(); }
  function setDrink(id, name) { // !juoma kesken pöydän: lasi vaihtuu heti
    const key = String(id).toLowerCase(), p = people.find(x => x.id === key); if (!p) return false;
    const m = BiisiSeats.matchDrink(name);
    Object.assign(p, { drink: m.tuple, drinkName: m.name, drinkId: m.id, category: m.category, auto: false, unknown: m.reason === 'fallback' });
    jp.paivita(p.u, { drink: p.drink, drinkId: p.drinkId, drinkName: p.drinkName, label: label(p) });
    return true;
  }
  const map = list => list.map(r => byU.get(r.id)).filter(Boolean);
  function show(list, o = {}) {
    clearTimeout(hideT); stopAuto();
    grp = false; pub.classList.remove('grp', 'ranked'); $('rankBox')?.remove(); $('pubLine').dataset.tour = '';
    preview = !!o.preview; fin = !!o.final; round = o.round || 0; onPage = o.onPage || null; // valinnaiset: title = otsikko, sivuS(sivuja) = pöydän näyttöaika s, kierto = koko kierroksen enimmäisaika s
    sivuja = o.sivuS || null; kierto = o.kierto || 0; $('pubTitle').textContent = o.title || 'Väärin vastanneet';
    // juomat valitaan kerran kierrokselle (omat !juoma-valinnat, kierto, alkoholiton tila); pöytäjako ja sivut tekee JomaPoyta
    people = (list.length ? planTables(list.slice(), Math.max(1, PREFS.tMax || 6), round, true).flat() : []);
    byU = new Map(people.map(p => [p.u, p]));
    el.classList.toggle('plain', !PREFS.bar); el.classList.toggle('preview', preview);
    pub.classList.remove('timing'); $('pubTimer').className = 'pub-timer hidden';
    $('pubLine').textContent = peli + (fin ? ' · finaali' : '');
    $('pubInfo').textContent = o.info || ''; $('pubDone').classList.add('hidden');
    $('bonusArea').replaceChildren(); $('feed').replaceChildren(); $('pubSay').replaceChildren(); $('pubSay').className = 'hidden'; delete $('pubSay').dataset.k;
    el.classList.remove('out', 'show', 'lit'); el.classList.add('on');
    jp.aseta(people.map(row), { cap: PREFS.bar ? Math.max(1, PREFS.tMax || 6) : 12, round });
    startAuto(settleMs(jp.tieto().current.length));
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!el.classList.contains('on') || el.classList.contains('out')) return; el.classList.add('show'); hideT = setTimeout(() => el.classList.add('lit'), 450); }));
    return people.length;
  }
  function hide(instant) {
    stopAuto();
    if (!el.classList.contains('on')) return;
    preview = false; grp = false; el.classList.remove('show', 'lit'); el.classList.add('out');
    clearTimeout(hideT); hideT = setTimeout(() => { el.classList.remove('on', 'out', 'preview'); jp.tyhjenna(); people = []; byU = new Map(); }, instant ? 0 : 800);
  }
  const settleMs = n => 1300 + Math.max(0, Math.min(n, 18) - 1) * 90 + 600;
  $('barClose').onclick = () => hide();
  return { show, hide, sivuS, step, focus, repaint, setDrink, group, ranking, isGroup: () => grp,
    current: () => map(jp.tieto().current), tables: () => jp.tieto().tables.map(map), people: () => people, page: () => jp.tieto().page, pages: () => jp.tieto().pages,
    visible: () => el.classList.contains('on') && !el.classList.contains('out'), isPreview: () => preview && el.classList.contains('on') && !el.classList.contains('out'),
    settleMs,
    info: html => { $('pubInfo').innerHTML = html; }, // vain pelin omia vakiotekstejä
    done: on => $('pubDone').classList.toggle('hidden', !on) };
}
