/* Joma: kuvallinen baaripöytä Ristinollaan, Megaruksiin ja Labyrinttiin. Tarvitsee js/yhteiset/juomat*.js. */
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
      wrapLong();
    }
    // teksti ei saa leikkautua: jos nimi/juoma ei mahdu edes teeman pienennyksellä (JomaSovita), se rivitetään
    function wrapLong(scope = row) {
      scope.querySelectorAll('.jb-name,.jb-drink,.jb-why').forEach(el => {
        el.classList.remove('jb-fs', 'jb-wrap'); window.JomaSovita?.yksi(el);
        const r = document.createRange(); r.selectNodeContents(el);
        const w = el.clientWidth, tw = r.getBoundingClientRect().width, fs = parseFloat(getComputedStyle(el).fontSize); // tarkka leveys: scrollWidth pyöristää
        if (!w || tw <= w) return;
        const less = fs * w / tw * .98, small = less >= 9.5; // muutaman pikselin ylitys (… näkyisi): pienennetään hieman, muuten rivitetään luettavana
        el.style.setProperty('--jbw', (small ? less : Math.max(fs, 10)).toFixed(1) + 'px'); el.classList.add('jb-fs'); if (!small) el.classList.add('jb-wrap');
      });
    }
    // yhteiskuvan rivit eivät saa nousta otsikon päälle (matala ruutu, esim. 1280×720): montako px liikaa
    function over() {
      const head = opt.bare ? host.parentElement?.querySelector(':scope > .barHead') : root.querySelector('.jb-title'); // bare: pelin oma otsikko (Hinta, Zoomikuva, Labyrintti)
      const ol = row.querySelector('ol'), pad = row.querySelector('.jb-pad'); if (!ol || !head || !root.clientHeight) return 0;
      const top = ol.getBoundingClientRect().top - (pad ? pad.offsetHeight * .25 : 0); // lasit ulottuvat alustan yli
      return head.getBoundingClientRect().bottom + 2 - top;
    }
    function capacity() { const w = root.clientWidth || host.clientWidth || innerWidth; return Math.max(2, Math.min(7, Math.floor(w / 175))); }
    function plan(list, round) { // juomat valitaan kerran kierrokselle
      const fresh = list.filter(p => !seatOf.has(p.id));
      if (fresh.length) {
        let t = [];
        try { t = BiisiSeats.plan(fresh.map(p => ({ id: p.id, name: p.name, drinkName: p.drink || undefined })), 99, round || 0).flat(); } catch {} // yli 71 juojaa jakautuu useaan "pöytään": kaikki mukaan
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
    let per = 4;
    function group(page, anim) { // yhteiskuva: enintään 4 riviä kerrallaan (vähemmän, jos ei mahdu), isommat ryhmät vaihtuvat itsestään
      const pages = []; for (let i = 0; i < tables.length; i += per) pages.push(tables.slice(i, i + per));
      page = page % pages.length; view = { mode: 'group', page };
      root.style.removeProperty('--jbfit'); draw(pages[page], anim, pages[page].length); dots(page, pages.length, pages.length > 1 ? 'Kaikki juojat' : '');
      const n = pages[page].length, d = n > 1 ? over() : 0;
      if (d > 0) { // ensin pienemmät lasit, vasta sitten vähemmän rivejä sivulle
        const fit = row.querySelector('.jb-pad').offsetHeight - d / (n + .25);
        if (fit < 48) { per = n - 1; return group(0, anim); }
        root.style.setProperty('--jbfit', fit.toFixed(1) + 'px');
      }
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
      people = merge(list); seatOf = new Map(); per = 4; plan(people, o.round);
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
        li.classList.toggle('done', !!p.done); if (p.done !== was) { li.querySelector('.jb-drink').textContent = label(p, seatOf.get(p.id) || { name: '' }); wrapLong(li); }
      });
      text();
    }
    return { el: root, set, update, text, countdown, stop() { stop(); clearTimeout(shownT); shownCb = null; cdT.forEach(clearTimeout); }, destroy() { stop(); clearTimeout(shownT); cdT.forEach(clearTimeout); root.remove(); } };
  }
  const CSS = "/* JomaBaari: Biisivisan Baari-70-juomapöytä muille peleille (Ristinolla, Megaruksi, Labyrintti) */\n.jb,.jb *{box-sizing:border-box}\n.jb{--gold:#ffcd83;--paper:#fff1d2;--acc:#ffc94a;--unit:clamp(15px,1.3vw,30px);\n  position:relative;isolation:isolate;overflow:hidden;container-type:size;width:100%;\n  background:#130b06;color:var(--paper);font:500 var(--unit)/1.3 \"Segoe UI\",var(--font);border-radius:18px;\n  box-shadow:0 24px 60px rgba(0,0,0,.55),inset 0 0 0 1px #8e653b70}\n.jb:before,.jb:after{content:\"\";position:absolute;inset:0;z-index:-2;pointer-events:none}\n.jb:before{background:radial-gradient(ellipse at 50% 11%,#0d0605d6,transparent 58%),\n  linear-gradient(180deg,#0d060544,transparent 48%,transparent 77%,#100902d9),url(\"baari/01-Savubaari.webp\") center center/cover no-repeat}\n.jb:after{inset:72% 0 0;background:linear-gradient(180deg,#28150c00,#1b0904ae 76%,#0f0805 100%),\n  url(\"baari/02-Tammipöytä.webp\") center 35%/max(650px,50%) 250% repeat-x;\n  -webkit-mask-image:linear-gradient(transparent,#000 46%);mask-image:linear-gradient(transparent,#000 46%);z-index:-1}\n.jb.bare{background:transparent;box-shadow:none;border-radius:0}\n.jb.bare:before{display:none}\n.jb-title{text-align:center;position:absolute;inset:5% 3% auto;text-shadow:0 2px 6px #0e0504c9,0 6px 26px #090300;z-index:2}\n.jb-line{display:flex;justify-content:center;align-items:center;gap:1em;font-size:.78em;letter-spacing:.28em;\n  text-indent:.28em;font-weight:800;text-transform:uppercase;color:var(--gold)}\n.jb-line:before,.jb-line:after{content:\"\";width:3.2em;height:1px;background:var(--gold);flex:none}\n.jb-title h2{color:var(--paper);font:700 clamp(30px,min(5.2cqw,9.5cqh),104px)/1.08 var(--fd);letter-spacing:.01em;margin:.16em 0 .12em}\n.jb-title p{margin:0;font-weight:650;letter-spacing:.015em;word-spacing:.15em;color:#ffe4bc;font-size:clamp(15px,1.25cqw,26px)}\n.jb-title p code{color:var(--acc);font-weight:900;font-size:1.1em;font-family:inherit}\n.jb-title .jb-done{display:inline-block;margin-left:.6em;padding:.1em .6em;border-radius:999px;background:#0b2e1ccc;border:1px solid #2ee88f;color:#bff7d8;font-weight:800}\n.jb-row{position:absolute;inset:auto 0 8%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:1.6cqh}\n.jb ol{display:grid;grid-template-columns:repeat(var(--seats),minmax(0,1fr));gap:1cqw;width:min(84%,calc(var(--seats) * 26cqw));padding:0;margin:0;list-style:none}\n.jb-seat{position:relative;min-width:0;display:grid;grid-template-rows:1fr auto;align-content:end;animation:jbseat .5s cubic-bezier(.15,.88,.25,1.1) var(--d,0ms) both}\n@keyframes jbseat{from{opacity:0;transform:translateY(-34px)}}\n.jb-pad{position:relative;height:min(var(--padh,30cqh),calc(82cqw / var(--seats)));margin-bottom:2.6cqh}\n.jb-pad:before,.jb-pad:after{content:\"\";position:absolute;left:50%;bottom:-1.7cqh;transform:translateX(-50%);border-radius:100%}\n.jb-pad:before{height:4.4cqh;width:min(85%,24cqh);border:1px solid #ffd68482;\n  background:linear-gradient(#1a0d06a8,#51280c42),url(\"baari/02-Tammipöytä.webp\") 50% 50%/220% auto;\n  box-shadow:0 .3cqh #2a1209,0 .55cqh 0 #9c5e22,0 .9cqh .7cqh .18cqh #090403cd,inset 0 0 0 2px #170804}\n.jb-pad:after{height:4.4cqh;width:min(88%,25cqh);background:radial-gradient(ellipse,#000e 4%,#0e050481 46%,transparent 72%)}\n.jb-glass{z-index:1;position:absolute;left:50%;bottom:0;height:calc(100% * var(--scale));width:auto;max-width:none;\n  transform:translate(-50%,calc(100% * var(--foot)));filter:drop-shadow(.3em .16em .18em #170702b8);transition:transform .6s,filter .6s,opacity .6s}\n.jb-x{position:absolute;z-index:2;right:4%;top:2%;padding:.1em .45em;border-radius:999px;background:#ff3b5c;color:#fff;font-weight:900;font-size:.8em;box-shadow:0 4px 12px #0008}\n.jb-plate{display:flex;flex-direction:column;justify-content:center;align-items:center;align-self:stretch;min-height:clamp(74px,12cqh,170px);\n  padding:.55em .4em .6em;text-align:center;isolation:isolate;gap:.22em;position:relative;\n  border-radius:8px;background:linear-gradient(115deg,#100b07e8,#2a170be5 48%,#100805ef);\n  box-shadow:0 6px 12px #080301b8,inset 0 0 0 1px #eebe73aa,inset 0 0 0 4px #271207,inset 0 0 0 5px #bf8d493f}\n.jb-name{font-size:clamp(14px,1.4cqw,30px);max-width:100%;font-weight:750;line-height:1.04;letter-spacing:.005em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.jb-drink{color:var(--gold);line-height:1.15;font-size:clamp(12px,.95cqw,21px);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.jb-why{color:#d9b98e;opacity:.85;line-height:1.1;font-size:clamp(10px,.8cqw,17px);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.jb .jb-fs{font-size:var(--jbw)!important}.jb .jb-wrap{white-space:normal;overflow-wrap:anywhere;text-overflow:clip}\n.jb-token{position:absolute;top:-.9em;left:50%;transform:translateX(-50%);width:1.75em;height:1.75em;display:grid;place-items:center;overflow:hidden;font-weight:900;font-size:.78em;color:#251203;\n  background:var(--tok,linear-gradient(130deg,#ffe4a6,#d69a55));box-shadow:0 1px 5px black,inset 0 0 0 2px #2b110771;border-radius:50%}\n.jb-seat.host .jb-plate{box-shadow:0 0 18px #ffc94a66,0 6px 12px #080301b8,inset 0 0 0 1px var(--acc),inset 0 0 0 4px #271207}\n.jb-seat.host .jb-token{background:linear-gradient(130deg,#fff1c2,var(--acc))}\n.jb-seat.done .jb-glass{transform:translate(-50%,calc(100% * var(--foot))) rotate(-13deg);filter:grayscale(.75) brightness(.62) drop-shadow(.3em .16em .18em #170702b8);opacity:.85}\n.jb-seat.done .jb-plate{background:linear-gradient(115deg,#0b2e1c,#14633c 50%,#0b2e1c);box-shadow:0 6px 12px #080301b8,inset 0 0 0 1px #2ee88f,inset 0 0 0 4px #0b2e1c}\n.jb-seat.done .jb-plate:after{content:\"✓\";position:absolute;top:-14px;right:-10px;width:30px;height:30px;border-radius:50%;background:#2ee88f;color:#03140b;display:grid;place-items:center;font:900 17px var(--font);animation:jbpop .4s both}\n@keyframes jbpop{from{transform:scale(0)}}\n.jb-seat.done .jb-drink,.jb-seat.done .jb-why{color:#bff7d8}\n.jb-ash,.jb-shots{display:none;position:absolute;bottom:22cqh;max-height:22cqh;z-index:-1;filter:drop-shadow(0 .3em .3em #110501b9)}\n.jb-ash{left:-3%;width:16%}.jb-shots{right:-1%;width:16%}\n.jb-pager{position:absolute;bottom:1.4%;inset-inline:0;display:flex;justify-content:center;align-items:center;gap:.5em;font-size:.8em;font-weight:800;color:var(--gold);letter-spacing:.08em}\n.jb-pager i{width:.6em;height:.6em;border-radius:50%;background:#ffcd8355}\n.jb-pager i.cur{background:var(--gold);box-shadow:0 0 8px var(--gold)}\n.jb-pager[hidden]{display:none}\n/* yhteiskuva: kaikki juojat kerralla monessa rivissä */\n.jb.rows .jb-pad{--padh:var(--jbfit,calc(47cqh / var(--rows) - 4cqh));margin-bottom:1.8cqh}\n.jb.rows .jb-plate{min-height:0;padding:.32em .3em .36em 2.1em;gap:.1em;align-items:flex-start;text-align:left}\n.jb.rows .jb-token{top:50%;left:.35em;transform:translateY(-50%);font-size:.7em}\n.jb.rows .jb-name{font-size:clamp(12px,1.2cqw,24px)}\n.jb.rows .jb-why{display:none}\n.jb.rows .jb-row{bottom:4%}\n.jb.rows .jb-title h2{font-size:clamp(24px,min(4cqw,7cqh),80px)}\n.jb.bare .jb-row{bottom:var(--jb-bottom,9%)}\n/* pöytien kierto: rivit ylemmäs, ettei sivunumero osu kyltteihin */\n.jb.paged .jb-row{bottom:max(9%,40px)}\n@container(max-aspect-ratio: 3/2){ .jb-ash,.jb-shots{display:block} }\n@container(max-height:520px){ .jb-title{top:3%} .jb-title h2{font-size:clamp(24px,8cqh,60px)} .jb:not(.paged) .jb-row{bottom:5%} .jb-pad{--padh:24cqh} .jb-plate{min-height:0;padding-block:.4em} }\n.jb-count{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);z-index:4;pointer-events:none;opacity:0;font:900 clamp(70px,22cqh,230px)/1 var(--fd);color:var(--acc);text-shadow:0 0 60px #ffc94ab3,0 10px 40px #000}\n.jb-count.pop{animation:jbcnt .85s cubic-bezier(.2,1.4,.4,1) both}\n@keyframes jbcnt{0%{transform:translate(-50%,-50%) scale(2.1);opacity:0}25%{opacity:1}75%{opacity:1}100%{transform:translate(-50%,-50%) scale(1);opacity:0}}\n.jb-title .jb-wait{display:inline-block;margin-left:.6em;padding:.1em .6em;border-radius:999px;background:#2e1d0bcc;border:1px solid var(--acc);color:#ffe4bc;font-weight:800}\n@media(prefers-reduced-motion:reduce){.jb *{animation:none!important;transition:none!important}}\n";
  window.JomaBaari = { create, drink };
})();
