/* JomaBaari: sama kuvallinen baaripöytä kuin Biisivisassa ja Wiki-visassa, muille peleille (Ilari 2026-12-18).
   const bar = JomaBaari.create(elementti, { bare, line, title, sub })
   bar.set(juojat, { round })   juojat: [{ id, name, drink (oma !juoma-teksti tai ''), why, token, tokBg, host, n, done, f }]
   bar.update(juojat)           päivittää ✓-tilat ilman animaatiota
   bar.text({ line, title, sub }), bar.stop()
   Pöytäjako ja automaattiset juomat: BiisiSeats.plan (oma !juoma ensin, muille kiertävät juomat ilman toistoa pöydässä).
   Jos juojia on enemmän kuin yhteen pöytään mahtuu, pöydät kierretään ensin yksi kerrallaan ja sitten näytetään yhteiskuva. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const cap1 = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  const fi = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
  const FALLBACK = ['03-Keskiolut', 'Vaalea lager', 1, .018];
  function mountCss() {
    if (document.getElementById('jbCss')) return;
    const st = document.createElement('style'); st.id = 'jbCss'; st.textContent = CSS; document.head.append(st);
  }
  function drink(text) { // yksittäisen juoman kuva ja nimi (esim. Megaruksin "juo huikan" -ilmoitukseen)
    try { const m = BiisiSeats.matchDrink(String(text || '')); return { file: m.file || m.tuple?.[0], name: cap1(m.name || m.label), fallback: m.reason === 'fallback' }; } catch { return { file: FALLBACK[0], name: FALLBACK[1] }; }
  }
  function merge(list) { // sama henkilö vain yhteen paikkaan: useampi juoma = ×n, valmis vasta kun kaikki on juotu
    const by = new Map();
    for (const p of list) {
      const k = String(p.id); const o = by.get(k);
      if (!o) { by.set(k, { ...p, n: p.n || 1, _w: [p.why].filter(Boolean) }); continue; }
      o.n += p.n || 1; o.done = o.done && p.done; o.f = p.f ?? o.f; o.host ||= p.host; o.drink ||= p.drink;
      if (p.why && !o._w.includes(p.why)) o._w.push(p.why);
    }
    return [...by.values()].map(o => { o.why = o._w.join(' · '); delete o._w; return o; });
  }
  function create(host, opt = {}) {
    mountCss();
    const root = document.createElement('div'); root.className = 'jb' + (opt.bare ? ' bare' : '');
    root.innerHTML = (opt.bare ? '' : '<div class="jb-title"><div class="jb-line"></div><h2></h2><p></p></div>') +
      '<img class="jb-ash" src="baari/13-Savu.webp" alt=""><img class="jb-shots" src="baari/14-Shottirivi.webp" alt="">' +
      '<div class="jb-row"></div><div class="jb-pager" hidden></div>';
    host.append(root);
    const row = root.querySelector('.jb-row'), pager = root.querySelector('.jb-pager');
    let people = [], tables = [], seatOf = new Map(), T = 0, txt = { line: opt.line || '', title: opt.title || 'Juomaan!', sub: opt.sub || '' };
    const stop = () => { clearTimeout(T); T = 0; };
    function counter() {
      if (opt.bare || !people.length) return '';
      const d = people.filter(p => p.done).length;
      return ` <span class="jb-done">✓ ${d} / ${people.length} juonut</span>`;
    }
    function text(t) {
      Object.assign(txt, t || {}); if (opt.bare) return;
      root.querySelector('.jb-line').textContent = txt.line;
      root.querySelector('.jb-line').style.display = txt.line ? '' : 'none';
      root.querySelector('h2').textContent = txt.title;
      root.querySelector('p').innerHTML = txt.sub + counter();
    }
    function label(p, s) {
      const base = s.own ? cap1(s.name) : s.name;
      return (p.host ? 'Juontaja · ' : '') + base + (p.done && p.f != null ? ' · ' + fi(p.f) + ' s' : '');
    }
    function seat(p, i, anim, step = 160) {
      const s = seatOf.get(p.id) || { tuple: FALLBACK, name: FALLBACK[1] }, [file, , scale, foot] = s.tuple;
      const tok = p.token ?? (String(p.name || '?').trim().charAt(0).toUpperCase() || '?');
      return `<li class="jb-seat${p.host ? ' host' : ''}${p.done ? ' done' : ''}" data-id="${esc(p.id)}" style="--d:${anim ? 200 + i * step : 0}ms${anim ? '' : ';animation:none'}">
<div class="jb-pad"><img class="jb-glass" src="baari/${encodeURI(file)}.webp" alt="" decoding="async" style="--scale:${scale};--foot:${foot}">${p.n > 1 ? `<span class="jb-x">×${p.n}</span>` : ''}</div>
<div class="jb-plate"><span class="jb-token"${p.tokBg ? ` style="--tok:${esc(p.tokBg)}"` : ''}>${esc(tok)}</span><b class="jb-name" dir="auto" title="${esc(p.name)}">${esc(p.name)}</b><small class="jb-drink" dir="auto">${esc(label(p, s))}</small>${p.why ? `<small class="jb-why">${esc(p.why)}</small>` : ''}</div></li>`;
    }
    function draw(list, anim, rows) { // list = taulukko pöytiä (rivejä)
      root.classList.toggle('rows', rows > 1); root.style.setProperty('--rows', rows);
      let k = 0;
      row.innerHTML = list.map(tb => `<ol style="--seats:${Math.max(1, Math.max(...list.map(t => t.length)))}">${tb.map(p => seat(p, k++, anim, rows > 1 ? 60 : 160)).join('')}</ol>`).join('');
    }
    function capacity() { const w = root.clientWidth || host.clientWidth || innerWidth; return Math.max(2, Math.min(7, Math.floor(w / 175))); }
    function plan(list, round) { // juomat valitaan kerran kierrokselle
      const fresh = list.filter(p => !seatOf.has(p.id));
      if (fresh.length) {
        let t = [];
        try { t = BiisiSeats.plan(fresh.map(p => ({ id: p.id, name: p.name, drinkName: p.drink || undefined })), 99, round || 0)[0] || []; } catch {}
        fresh.forEach((p, i) => { const r = t[i]; seatOf.set(p.id, Object.assign(r ? { tuple: r.drink, name: r.drinkName, own: r.reason !== 'rotation' } : { tuple: FALLBACK, name: FALLBACK[1] }, { src: p.drink || '' })); });
      }
    }
    function split(list, cap) { // 7 = 4+3 … tasaiset pöydät
      const n = Math.ceil(list.length / cap), base = Math.floor(list.length / n), out = []; let st = 0;
      for (let i = 0; i < n; i++) { const c = base + (i < list.length % n ? 1 : 0); out.push(list.slice(st, st + c)); st += c; }
      return out;
    }
    function dots(i, n, lbl) {
      pager.hidden = n < 2; root.classList.toggle('paged', n > 1); if (n < 2) return;
      pager.innerHTML = `<span>${esc(lbl)}</span>` + Array.from({ length: n }, (_, j) => `<i class="${j === i ? 'cur' : ''}"></i>`).join('');
    }
    let view = { mode: 'one', page: 0 };
    let shownCb = null, shownT = 0, cdT = [];
    const settle = n => 200 + n * 160 + 900;
    function shown(ms) { clearTimeout(shownT); if (!shownCb) return; const cb = shownCb; shownCb = null; shownT = setTimeout(cb, ms); }
    function group(page, anim) { // yhteiskuva: enintään 4 riviä kerrallaan, isommat ryhmät vaihtuvat itsestään
      const pages = []; for (let i = 0; i < tables.length; i += 4) pages.push(tables.slice(i, i + 4));
      page = page % pages.length; view = { mode: 'group', page };
      draw(pages[page], anim, pages[page].length); dots(page, pages.length, pages.length > 1 ? 'Kaikki juojat' : '');
      shown(200 + pages[page].flat().length * 60 + 900);
      if (pages.length > 1) T = setTimeout(() => group(page + 1, true), 7000);
    }
    function tour(i) {
      if (i >= tables.length) return group(0, true);
      view = { mode: 'tour', page: i };
      draw([tables[i]], true, 1); dots(i, tables.length, 'Pöytä ' + (i + 1) + ' / ' + tables.length);
      T = setTimeout(() => tour(i + 1), 1300 + tables[i].length * 420);
    }
    // o.onShown: kutsutaan kerran, kun kaikki pöydät on esitelty (pöytäkierros + yhteiskuva). Juominen alkaa vasta sen jälkeen.
    function set(list, o = {}) {
      stop(); if (o.onShown) { clearTimeout(shownT); shownCb = o.onShown; }
      people = merge(list); seatOf = new Map(); plan(people, o.round);
      const cap = capacity(); tables = people.length ? split(people, cap) : [];
      text();
      if (!people.length) { row.innerHTML = ''; dots(0, 1); shown(0); return; }
      if (tables.length === 1) { view = { mode: 'one', page: 0 }; draw(tables, o.anim !== false, 1); dots(0, 1); shown(o.anim !== false ? settle(people.length) : 0); }
      else tour(0);
    }
    // lähtölaskenta 3–2–1–KIPPIS! pöydän keskellä (ei bare-tilassa: Labyrintilla on oma), sitten cb()
    function countdown(cb, tick) {
      cdT.forEach(clearTimeout); cdT = [];
      let el = root.querySelector('.jb-count'); if (!el) { el = document.createElement('div'); el.className = 'jb-count'; root.append(el); }
      ['3', '2', '1', 'KIPPIS!'].forEach((t, i) => cdT.push(setTimeout(() => {
        el.textContent = t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); tick?.(i);
        if (i === 3) cb?.();
      }, i * 850)));
    }
    function update(list) {
      list = merge(list);
      const same = list.length === people.length && list.every(p => seatOf.has(p.id) && (seatOf.get(p.id).src || '') === (p.drink || ''));
      if (!same) return set(list, { anim: false });
      people = list; const byId = new Map(people.map(p => [String(p.id), p]));
      tables = tables.map(tb => tb.map(p => byId.get(String(p.id)) || p));
      root.querySelectorAll('.jb-seat').forEach(li => {
        const p = byId.get(li.dataset.id); if (!p) return; const was = li.classList.contains('done');
        li.classList.toggle('done', !!p.done); if (p.done !== was) li.querySelector('.jb-drink').textContent = label(p, seatOf.get(p.id) || { name: '' });
      });
      text();
    }
    return { el: root, set, update, text, countdown, stop() { stop(); clearTimeout(shownT); shownCb = null; cdT.forEach(clearTimeout); }, destroy() { stop(); clearTimeout(shownT); cdT.forEach(clearTimeout); root.remove(); } };
  }
  const CSS = /*CSS*/'';
  window.JomaBaari = { create, drink };
})();
