/* JomaPoyta: yhteinen modulaarinen baaripöytä kaikkiin peleihin (Ilari 2026-12-19).
   Pohja: ChatGPT:n esimerkki poyta/index.html (sali, messinkireunainen tammipöytä päädyistä ja peilatuista keskiosista,
   lasinalunen, nimikyltti, kuittaus). Lataa kerran juomat*.js-tiedostojen jälkeen. Tavallinen skripti, ei moduuli.

   const p = JomaPoyta.luo(elementti, { title, line, hero, onToggle(id, done), onPage(tieto), hahmo(pelaaja, laatikko) })
   p.aseta(pelaajat, { cap, round })   pelaajat: [{ id, name, drink (valmis kuvarivi) | drinkId | drinkName, done, host,
                                        token, n (juomakerroin), label (juomarivin teksti), why, rank, t, late, bonus, said }]
   p.kuittaa(id, true)                  kuittausmerkki, ei muuta pelin laskureita
   p.paivita(id, muutokset)             päivittää yhden paikan (esim. juoman vaihto, sijoitus) ilman uutta saapumisanimaatiota
   p.sivulle(n), p.seuraava(), p.kierto(ms), p.tieto(), p.sivuJolla(id), p.otsikko({ line, title, sub }), p.tuhoa()

   Peli omistaa tilan: sivunvaihto, koon muutos tai uudelleenpiirto ei koskaan valitse uutta juomaa, lisää pisteitä
   eikä kirjaa mitään. Juomat valitaan kerran aseta-kutsussa. Hahmo-kutsu vain piirtää valmiin tilan. */
(() => {
  'use strict';
  const src = document.currentScript?.src || '';
  // Julkaisussa skripti on niputettu (nippu/…js): kuvat haetaan silloin sivun juuresta.
  const base = /poyta\/poyta\.js(\?|$)/.test(src) ? new URL('../', src) : new URL('./', document.baseURI);
  const osa = f => new URL('poyta/osat/' + f, base).href;
  const kuva = f => new URL('baari/' + encodeURI(f) + '.webp', base).href;
  const FALLBACK = ['03-Keskiolut', 'Vaalea lager', 1, .018];
  const clamp = (lo, n, hi) => Math.max(lo, Math.min(n, hi));
  const cap1 = s => { s = String(s ?? ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  const fi = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls.split(' ').map(c => 'jp-' + c).join(' ');
    if (text != null) n.textContent = text;
    return n;
  };
  const img = (url, cls) => { const n = el('img', cls); n.alt = ''; n.decoding = 'async'; n.src = url; return n; };
  // Kuvat sivun CSS-muuttujiksi absoluuttisina osoitteina (toimii myös niputetussa julkaisussa).
  function vars(node) {
    const s = node.style;
    s.setProperty('--jp-sali', `url("${osa('sali.webp')}")`);
    s.setProperty('--jp-vasen', `url("${osa('tiski-vasen.webp')}")`);
    s.setProperty('--jp-keski', `url("${osa('tiski-keski.webp')}")`);
    s.setProperty('--jp-oikea', `url("${osa('tiski-oikea.webp')}")`);
    s.setProperty('--jp-alunen', `url("${osa('lasinalunen.webp')}")`);
  }
  // Pariton määrä keskiosia ja joka toinen peilattuna: alkuperäinen sauma osuu aina päätyjä vasten.
  function counter(width, height) {
    const rail = el('div', 'rail');
    rail.setAttribute('aria-hidden', 'true');
    const end = Math.min(Math.floor(width * .29), Math.round(height * 1.75));
    const count = 1 + 2 * Math.max(0, Math.floor((width - end * 2) / (height * 4.7)));
    const piece = (type, w, flip) => { const n = el('div', type); n.style.width = w + 'px'; if (flip) n.classList.add('jp-flip'); rail.append(n); };
    piece('left', end, false);
    const x = i => Math.round(i * (width - 2 * end) / count);
    for (let i = 0; i < count; i++) piece('mid', x(i + 1) - x(i), i % 2);
    piece('right', end, false);
    return rail;
  }
  const valmiit = new Map(); // lasikuvat valmiiksi purettuina: sivu vaihtuu ilman tyhjiä paikkoja
  function esilataa(list) {
    for (const p of list) { const u = kuva(p.drink[0]); if (valmiit.has(u)) continue;
      const n = new Image(); n.src = u; n.decode?.().catch(() => {}); valmiit.set(u, n);
      if (valmiit.size > 40) valmiit.delete(valmiit.keys().next().value); }
  }
  function luo(host, opt = {}) {
    const api = globalThis.BiisiSeats;
    if (!api) throw Error('Lataa juomatiedostot ennen pöytää.');
    let cap = 6, people = [], byId = new Map(), page = 0, groups = [], rows = 1, pageCount = 1, first = 0, shown = [];
    let lastW = 0, lastH = 0, tulo = false, tuloT = 0, lasit = new Map(), kiertoT = 0, kiertoMs = 0, lastKey = '';
    const ennen = new Map(); // pöytien paikat ennen koon muutosta
    const txt = { line: opt.line || '', title: opt.title ?? 'Baaripöytä', sub: opt.sub || '' };
    const room = el('section', 'room' + (opt.hero === false ? ' bare' : ''));
    vars(room);
    const fx = el('div', 'fx'); fx.setAttribute('aria-hidden', 'true');
    fx.append(el('i', 'smoke jp-s1'), el('i', 'smoke jp-s2'), el('i', 'smoke jp-s3'), el('i', 'beam jp-b1'), el('i', 'beam jp-b2'), el('i', 'warm'));
    const hero = el('header', 'hero'), meta = el('div', 'meta'), title = el('h2', 'title'), sub = el('p', 'sub');
    const tables = el('div', 'tables'), nav = el('nav', 'nav'), back = el('button', 'step', '‹'), next = el('button', 'step', '›'), pages = el('span', 'pages');
    back.type = next.type = 'button';
    back.setAttribute('aria-label', 'Edellinen sivu'); next.setAttribute('aria-label', 'Seuraava sivu');
    nav.setAttribute('aria-label', 'Pöytäsivut'); nav.append(back, pages, next);
    meta.setAttribute('aria-live', 'polite');
    hero.append(meta, title, sub);
    room.append(fx);
    if (opt.hero !== false) room.append(hero);
    room.append(tables, nav);
    host.append(room);

    function heroText() {
      if (opt.hero === false) return;
      const range = groups.length > 1 ? (shown.length > 1 ? 'Pöydät ' + (first + 1) + '–' + (first + shown.length) : 'Pöytä ' + (first + 1)) + ' / ' + groups.length : '';
      const count = people.length ? people.length + (people.length === 1 ? ' pelaaja' : ' pelaajaa') : '';
      meta.textContent = [txt.line || count, range].filter(Boolean).join('  ·  ') || ' ';
      title.textContent = txt.title;
      const d = people.filter(p => p.done).length;
      sub.innerHTML = txt.sub + (opt.laskuri && people.length ? ` <span class="jp-donecount">✓ ${d} / ${people.length} juonut</span>` : ''); // vain pelin omia vakiotekstejä
      sub.hidden = !sub.innerHTML.trim();
    }
    function caption(p) {
      if (p.label != null) return p.label;
      const name = p.drinkId === 76 ? p.drink[1] : cap1(p.drinkName || p.drink[1]);
      return (p.host ? 'Juontaja · ' : '') + name + (p.done && p.f != null ? ' · ' + fi(p.f) + ' s' : '');
    }
    function state(entry, p) {
      for (const k of ['done', 'late', 'bonus', 'said', 'host']) entry.classList.toggle('jp-' + k, !!p[k]);
      entry.classList.toggle('jp-finished', !!p.done);
      entry.setAttribute('aria-label', p.name + ' · ' + caption(p) + (p.done ? ', kuitattu' : ''));
      if (opt.onToggle) entry.setAttribute('aria-pressed', String(!!p.done));
      const r = entry.querySelector('.jp-rank');
      const rank = p.rank ? p.rank + '.' + (p.t != null ? ' · ' + fi(p.t) + ' s' : '') : (p.why || '');
      r.textContent = rank; r.hidden = !rank;
      r.classList.toggle('jp-r1', p.rank === 1); r.classList.toggle('jp-r2', p.rank === 2); r.classList.toggle('jp-r3', p.rank === 3);
      r.classList.toggle('jp-why', !p.rank && !!p.why);
      const x = entry.querySelector('.jp-x'); x.textContent = p.n > 1 ? '×' + p.n : ''; x.hidden = !(p.n > 1);
      entry.querySelector('.jp-drink').textContent = caption(p);
    }
    function glassSize(glass, p, size, deck) {
      const [, , scale, foot] = p.drink, h = Math.round(size * scale);
      glass.style.height = h + 'px';
      glass.style.bottom = Math.round(deck * .625 - foot * h) + 'px';
    }
    function seat(p, i, width, rowHeight, deck) {
      const entry = el(opt.onToggle ? 'button' : 'div', 'seat');
      entry.dataset.id = p.id;
      entry.dataset.drinkId = p.drinkId ?? '';
      entry.style.setProperty('--i', i);
      if (opt.onToggle) { entry.type = 'button'; entry.addEventListener('click', () => opt.onToggle(p.id, !p.done)); }
      const size = Math.min(.95 * width, (rowHeight - .66 * deck) * .81);
      entry.dataset.size = size; entry.dataset.deck = deck;
      const coaster = el('div', 'coaster');
      coaster.style.width = Math.round(Math.min(width * .80, size * .93, deck * 1.28)) + 'px';
      const glow = el('div', 'glow');
      const url = kuva(p.drink[0]), vanha = lasit.get(p.id);
      const glass = vanha?.src === url ? vanha : img(url, 'glass'); // koon muutoksessa sama kuva jatkaa, ettei lasi välähdä pois
      glassSize(glass, p, size, deck);
      entry.append(glow, coaster);
      if (opt.hahmo) { // Omaquun hahmo oikean pelaajan lasin taakse: vain piirto, tila on pelin
        const box = el('div', 'hahmo');
        box.style.cssText = `width:${Math.round(size * 1.15)}px;height:${Math.round(size * 1.15)}px;bottom:${Math.round(deck * .6)}px`;
        try { if (opt.hahmo(p, box)) entry.append(box); } catch {}
      }
      const plate = el('div', 'plate');
      const tok = p.token != null && p.token !== '' ? el('span', 'token', String(p.token)) : null;
      if (tok && p.tokBg) tok.style.setProperty('--tok', p.tokBg);
      const nm = el('strong', 'name', String(p.name ?? p.id)), dr = el('small', 'drink');
      nm.dir = dr.dir = 'auto';
      if (tok) plate.append(tok);
      plate.append(nm, dr);
      entry.title = String(p.name ?? p.id);
      plate.append(el('span', 'check', '✓'), el('em', 'rank'), el('span', 'x'));
      entry.append(glass, plate);
      state(entry, p);
      return entry;
    }
    function table(group, w, h, offset) {
      const row = el('section', 'row');
      const props = w >= 730 && group.length <= 4;
      const deck = Math.floor(Math.min(h * .415, Math.max(105, w * .185)));
      const width = Math.floor(Math.min(w * .975, Math.max(w * (group.length >= 4 ? .74 : .60), group.length * h * .65 + (props ? deck * 2 : 0))));
      const margin = Math.floor(Math.min(width * .22, props ? Math.min(deck * .92, width * .158) : Math.min(width * .055, deck * .58)));
      const perSeat = (width - 2 * margin) / group.length;
      row.style.cssText = '--deck:' + deck + 'px;--margin:' + margin + 'px;width:' + width + 'px;height:' + h + 'px;';
      row.append(counter(width, deck));
      if (props) row.append(img(kuva('13-Savu'), 'lamp'), img(kuva('14-Shottirivi'), 'shots'));
      const seats = el('div', 'seats');
      group.forEach((p, i) => seats.append(seat(p, offset + i, perSeat, h, deck)));
      row.append(seats);
      return row;
    }
    function split() { // tasaiset pöydät: 7 = 4 + 3, 13 = 5 + 4 + 4, 25 = 5 × 5
      const w = tables.clientWidth;
      const limit = Math.min(cap, Math.max(1, Math.floor(w / (w < 620 ? 123 : 152))));
      const total = Math.ceil(people.length / limit), per = total ? Math.floor(people.length / total) : 0;
      let start = 0;
      groups = Array.from({ length: total }, (_, i) => { const c = per + Number(i < people.length % total); const g = people.slice(start, start + c); start += c; return g; });
    }
    function draw(force) {
      const w = tables.clientWidth, H = tables.clientHeight;
      if (!w || !H) return;
      if (!force && w === lastW && H === lastH) return;
      const anchor = !force && shown[0]?.[0]?.id; // koon muutos: pysytään saman pöydän kohdalla
      lastW = w; lastH = H;
      split();
      const fitRows = hh => clamp(1, Math.floor(hh / (w < 620 ? 150 : 175)), 3);
      let h = H; rows = fitRows(h);
      pageCount = Math.max(1, Math.ceil(groups.length / rows));
      const navH = pageCount > 1 ? Math.round(clamp(40, H * .075, 60)) : 0; // sivunumero pöytien alle, ei kylttien päälle
      if (navH) { h = H - navH; rows = fitRows(h); pageCount = Math.max(1, Math.ceil(groups.length / rows)); }
      tables.style.paddingBottom = navH + 'px';
      nav.style.height = navH ? navH + 'px' : '';
      if (anchor != null) { const gi = groups.findIndex(g => g.some(p => p.id === anchor)); if (gi >= 0) page = pageOf(gi); }
      page = clamp(0, page, pageCount - 1);
      const n = Math.floor(groups.length / pageCount), extra = groups.length % pageCount;
      first = n * page + Math.min(page, extra);
      shown = groups.slice(first, first + n + Number(page < extra));
      room.classList.toggle('jp-anim', tulo);
      room.classList.toggle('jp-tyhja', !people.length);
      const box = Math.floor(h / Math.max(1, shown.length));
      const samat = !force && !tulo; lasit = new Map(); ennen.clear();
      if (!force) for (const e of tables.querySelectorAll('.jp-seat')) lasit.set(e.dataset.id, e.querySelector('.jp-glass'));
      if (samat) for (const row of tables.children) ennen.set(row.querySelector('.jp-seat')?.dataset.id, row.getBoundingClientRect());
      let k = 0;
      tables.replaceChildren(...shown.map((g, i) => { const row = table(g, w, box, k); k += g.length; row.style.setProperty('--r', i); row.setAttribute('aria-label', 'Pöytä ' + (first + i + 1)); return row; }));
      lasit = new Map();
      fit();
      if (samat) liu();
      nav.hidden = pageCount < 2;
      back.disabled = page === 0; next.disabled = page === pageCount - 1;
      pages.textContent = (page + 1) + ' / ' + pageCount;
      heroText();
      const key = page + ':' + groups.length + ':' + people.length;
      if (key !== lastKey) { lastKey = key; try { opt.onPage?.(tieto()); } catch {} }
    }
    function liu() { // tila pöydälle muuttui (esim. ajastin tuli otsikkoon): pöytä liukuu uuteen kokoonsa eikä hyppää
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (const row of tables.children) {
        const a = ennen.get(row.querySelector('.jp-seat')?.dataset.id), b = row.getBoundingClientRect();
        if (!a || !b.width || !b.height || Math.abs(a.height - b.height) + Math.abs(a.top - b.top) < 3) continue;
        row.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    function fit() { // pitkät nimet pienenevät mahtumaan kokonaan nimikylttiin; juoman nimi vain luettavaan kokoon asti, sitten …
      for (const n of tables.querySelectorAll('.jp-name,.jp-drink')) {
        if (n.scrollWidth > n.clientWidth + 1) n.style.fontSize = Math.max(n.classList.contains('jp-drink') ? 11 : 9, Math.floor(parseFloat(getComputedStyle(n).fontSize) * n.clientWidth / n.scrollWidth)) + 'px';
      }
    }
    function pageOf(gi) {
      const n = Math.floor(groups.length / pageCount), extra = groups.length % pageCount;
      for (let pg = 0; pg < pageCount; pg++) { const f = n * pg + Math.min(pg, extra), c = n + Number(pg < extra); if (gi < f + c) return pg; }
      return 0;
    }
    function arrive() { tulo = true; clearTimeout(tuloT); tuloT = setTimeout(() => { tulo = false; room.classList.remove('jp-anim'); }, 2600); }
    function sivulle(n, keep) {
      if (!Number.isInteger(n) || !pageCount) return false;
      const to = clamp(0, n, pageCount - 1); if (to === page && !keep) return false;
      page = to; arrive(); draw(true);
      if (kiertoMs && !keep) kierto(kiertoMs);
      return true;
    }
    function seuraava(d = 1) { if (pageCount < 2) return false; page = (page + d + pageCount) % pageCount; arrive(); draw(true); return true; }
    function kierto(ms) { // automaattinen sivujen vaihto (pöytäkierto); 0 pysäyttää
      clearInterval(kiertoT); kiertoT = 0; kiertoMs = ms > 0 ? ms : 0;
      if (kiertoMs) kiertoT = setInterval(() => { if (pageCount > 1) seuraava(1); }, kiertoMs);
    }
    function tieto() {
      return { page, pages: pageCount, first, rows, sizes: groups.map(g => g.length), tables: groups, current: shown.flat(), people };
    }
    function resolve(list, round) { // juoma valitaan vain tässä: annettu kuvarivi, tunnus tai teksti, muille kierto
      const seen = new Map();
      for (const p of list) {
        if (p == null || p.id == null) continue;
        const k = String(p.id), o = seen.get(k);
        if (o) { o.n = (o.n || 1) + (p.n || 1); o.done = o.done && p.done; o.host ||= p.host; continue; } // sama pelaaja vain kerran
        seen.set(k, { ...p, id: k });
      }
      const out = [...seen.values()], need = [];
      for (const p of out) {
        if (Array.isArray(p.drink)) continue;
        const ref = Number.isFinite(+p.drinkId) && p.drinkId !== '' ? api.catalog.find(x => x.id === +p.drinkId) : null;
        if (ref) { p.drink = ref.tuple; p.drinkId = ref.id; p.drinkName ||= ref.label; continue; }
        need.push(p);
      }
      if (need.length) {
        let t = [];
        try { t = api.plan(need.map(p => ({ id: p.id, name: p.name, drinkName: typeof p.drink === 'string' && p.drink ? p.drink : p.drinkName || undefined })), 99, round)[0] || []; } catch {}
        need.forEach((p, i) => { const r = t[i]; Object.assign(p, r ? { drink: r.drink, drinkName: r.drinkName, drinkId: r.drinkId, auto: r.reason === 'rotation' } : { drink: FALLBACK, drinkName: FALLBACK[1] }); });
      }
      return out;
    }
    back.onclick = () => sivulle(page - 1);
    next.onclick = () => sivulle(page + 1);
    const watch = new ResizeObserver(() => draw(false));
    watch.observe(tables);
    return {
      el: room,
      aseta(list, o = {}) {
        cap = clamp(1, Math.floor(Number(o.cap) || 6), 12);
        people = resolve(list || [], Math.trunc(Number(o.round) || 0));
        byId = new Map(people.map(p => [p.id, p])); esilataa(people);
        page = clamp(0, Math.floor(Number(o.page) || 0), 9999); lastKey = '';
        if (o.anim !== false) arrive(); else tulo = false;
        draw(true);
        return tieto();
      },
      kuittaa(id, done = true) { return this.paivita(id, { done: !!done }); },
      paivita(id, patch = {}) {
        const p = byId.get(String(id)); if (!p) return false;
        // sama juoma uudelleen (esim. kuittaus lähettää koko rivin) ei ole vaihto: lasi pysyy paikallaan
        const same = patch.drinkId != null && String(patch.drinkId) === String(p.drinkId) && (patch.drinkName ?? p.drinkName) === p.drinkName;
        const drinkChange = !same && (patch.drink || patch.drinkId != null || patch.drinkName != null);
        const was = !!p.done;
        Object.assign(p, patch);
        if (drinkChange && !Array.isArray(patch.drink)) { delete p.drink; Object.assign(p, resolve([p], 0)[0]); byId.set(p.id, p); people = people.map(x => x.id === p.id ? p : x); }
        const entry = [...tables.querySelectorAll('.jp-seat')].find(e => e.dataset.id === p.id);
        if (entry) {
          if (drinkChange) {
            const glass = entry.querySelector('.jp-glass'); glass.src = kuva(p.drink[0]); glassSize(glass, p, +entry.dataset.size, +entry.dataset.deck);
            entry.dataset.drinkId = p.drinkId ?? ''; entry.classList.remove('jp-swap'); void entry.offsetWidth; entry.classList.add('jp-swap');
          }
          state(entry, p);
          if (!was && p.done) { entry.classList.remove('jp-pop'); void entry.offsetWidth; entry.classList.add('jp-pop'); }
          fit();
        }
        heroText();
        return true;
      },
      otsikko(t) { Object.assign(txt, t || {}); heroText(); },
      sivulle, seuraava, kierto, tieto,
      sivuJolla(id) { const gi = groups.findIndex(g => g.some(p => p.id === String(id))); return gi < 0 ? -1 : pageOf(gi); },
      nayta(id) { const pg = this.sivuJolla(id); if (pg >= 0 && pg !== page) sivulle(pg); },
      tyhjenna() { kierto(0); people = []; byId = new Map(); groups = []; shown = []; tables.replaceChildren(); nav.hidden = true; lastKey = ''; heroText(); },
      tuhoa() { kierto(0); clearTimeout(tuloT); watch.disconnect(); room.remove(); }
    };
  }
  function juoma(text) { // yksittäisen juoman kuva ja nimi (esim. Megaruksin huikkailmoitus)
    try { const m = globalThis.BiisiSeats.matchDrink(String(text || '')); return { file: m.file || m.tuple?.[0], url: kuva(m.file || m.tuple?.[0]), name: cap1(m.name || m.label), id: m.id, fallback: m.reason === 'fallback' }; }
    catch { return { file: FALLBACK[0], url: kuva(FALLBACK[0]), name: FALLBACK[1] }; }
  }
  globalThis.JomaPoyta = Object.freeze({ luo, juoma });
})();
