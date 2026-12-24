/* JomaBaari: Ristinollan, Megaruksin, Labyrintin, Zoomikuvan ja Hinta oikein -pelin juomapöytä.
   Piirto on yhteinen JomaPoyta-moduuli (poyta/poyta.js + poyta/poyta.css, Ilari 2026-12-19); tämä tiedosto vain sovittaa pelien vanhan kutsun.
   const bar = JomaBaari.create(elementti, { bare, line, title, sub })
   bar.set(juojat, { round, onShown, anim })  juojat: [{ id, name, drink (oma !juoma-teksti tai ''), why, token, tokBg, host, n, done, f }]
   bar.update(juojat)           päivittää kuittaukset ilman animaatiota (ei valitse juomia uudelleen)
   bar.text({ line, title, sub }), bar.countdown(cb, tick), bar.stop(), bar.destroy()
   Juomat valitaan kerran set-kutsussa. Jos kaikki eivät mahdu yhdelle sivulle, sivut kierretään ensin kerran läpi (onShown sen jälkeen)
   ja sitten ne vaihtuvat itsestään juomisen ajan. Selaaminen ja koon muutos eivät kirjaa mitään. */
(() => {
  /* Juomisen kesto kaikissa peleissä (Ilari 2026-12-24): 5 s valmistautuminen (5-4-3-2-1-KIPPIS!) ja 10 s juoma-aika.
     Katsojat näkevät KIPPIS!-merkin striimin viiveellä, joten peli odottaa sen verran viimeisiä !juotu-kuittauksia ennen kuin jatkaa. */
  const VALMIS = 5, AIKA = 10, LASKU = [...Array(VALMIS)].map((_, i) => String(VALMIS - i)).concat('KIPPIS!');
  const viive = () => { let v = null; try { v = localStorage.getItem('joma_viive'); } catch {} return v == null || !Number.isFinite(+v) ? 8 : +v; };
  const jatko = () => Math.max(3, viive()) * 1000; // ms juoma-ajan jälkeen
  const jaljella = s => s < AIKA ? Math.ceil(AIKA - s) + ' s' : 'Aika!'; // s = sekunteja KIPPIS!-merkistä
  const FALLBACK = ['03-Keskiolut', 'Vaalea lager'];
  function drink(text) { // yksittäisen juoman kuva ja nimi (esim. Megaruksin "juo huikan" -ilmoitukseen)
    const d = window.JomaPoyta ? JomaPoyta.juoma(text) : null;
    return d ? { file: d.file, name: d.name, fallback: d.fallback } : { file: FALLBACK[0], name: FALLBACK[1] };
  }
  const row = p => ({ id: String(p.id), name: p.name, drinkName: p.drink || undefined, why: p.why || '', token: p.token ?? (String(p.name || '?').trim().charAt(0).toUpperCase() || '?'),
    tokBg: p.tokBg, host: !!p.host, n: p.n || 1, done: !!p.done, f: p.f });
  function merge(list) { // sama henkilö vain yhteen paikkaan: useampi juoma = ×n, valmis vasta kun kaikki on juotu
    const by = new Map();
    for (const p of list) {
      const k = String(p.id), o = by.get(k);
      if (!o) { by.set(k, { ...p, n: p.n || 1, _w: [p.why].filter(Boolean) }); continue; }
      o.n += p.n || 1; o.done = o.done && p.done; o.f = p.f ?? o.f; o.host ||= p.host; o.drink ||= p.drink;
      if (p.why && !o._w.includes(p.why)) o._w.push(p.why);
    }
    return [...by.values()].map(o => { o.why = o._w.join(' · '); delete o._w; return o; });
  }
  function create(host, opt = {}) {
    const jp = JomaPoyta.luo(host, { hero: !opt.bare, line: opt.line || '', title: opt.title || 'Juomaan!', sub: opt.sub || '', laskuri: !opt.bare });
    let ids = '', src = new Map(), kierros = 0, T = 0, shownT = 0, shownCb = null, cdT = [];
    const stop = () => { clearTimeout(T); T = 0; jp.kierto(0); };
    function shown(ms) { clearTimeout(shownT); if (!shownCb) return; shownT = setTimeout(() => { const cb = shownCb; shownCb = null; cb?.(); }, ms); } // cb säilyy, kunnes se ajetaan: kesken esittelyn tullut !juoma ei saa hukata sitä
    const settle = n => 1400 + Math.min(n, 18) * 90;
    function tour(i, pages, per) { // kaikki sivut kerran läpi, sitten juominen voi alkaa
      if (i >= pages) { jp.sivulle(0); shown(settle(per)); jp.kierto(7000); return; }
      jp.sivulle(i, true);
      T = setTimeout(() => tour(i + 1, pages, per), 1600 + per * 260);
    }
    function set(list, o = {}) {
      stop(); if (o.onShown) { clearTimeout(shownT); shownCb = o.onShown; }
      const people = merge(list || []);
      ids = people.map(p => String(p.id)).join('|'); src = new Map(people.map(p => [String(p.id), p.drink || ''])); kierros = o.round || 0;
      const info = jp.aseta(people.map(p => { const r = row(p), v = !p.drink && o.vanhat?.get(r.id); return v ? { ...r, drink: v.drink, drinkId: v.drinkId, drinkName: v.drinkName } : r; }), { cap: 6, round: kierros, anim: o.anim !== false });
      if (!people.length) return shown(0);
      if (info.pages < 2) return shown(o.anim !== false ? settle(info.current.length) : 0);
      if (o.anim === false) { shown(0); jp.kierto(7000); return; }
      tour(0, info.pages, Math.ceil(people.length / info.pages));
    }
    function update(list) {
      const people = merge(list || []);
      const same = people.map(p => String(p.id)).join('|') === ids && people.every(p => (src.get(String(p.id)) || '') === (p.drink || ''));
      if (!same) { const t = jp.tieto(); // muiden arvotut juomat pysyvät, vaikka yksi vaihtaa omansa tai tulee lisää juojia
        set(people, { anim: false, round: kierros, vanhat: new Map(t.people.filter(p => !src.get(p.id)).map(p => [p.id, p])) }); jp.sivulle(t.page, true); return; }
      const nyt = new Map(jp.tieto().people.map(p => [p.id, p]));
      for (const p of people) { // vain muuttuneet: jokainen kuittaus lähettää koko listan
        const v = nyt.get(String(p.id)), u = { done: !!p.done, f: p.f, n: p.n || 1, why: p.why || '', host: !!p.host };
        if (!v || Object.keys(u).some(k => u[k] !== v[k])) jp.paivita(String(p.id), u);
      }
    }
    // lähtölaskenta 5–4–3–2–1–KIPPIS! pöydän keskellä (ei bare-tilassa: Labyrintilla on oma), sitten cb()
    function countdown(cb, tick) {
      cdT.forEach(clearTimeout); cdT = [];
      let el = jp.el.querySelector('.jp-count'); if (!el) { el = document.createElement('div'); el.className = 'jp-count'; jp.el.append(el); }
      LASKU.forEach((t, i) => cdT.push(setTimeout(() => {
        el.textContent = t; el.classList.remove('jp-on'); void el.offsetWidth; el.classList.add('jp-on'); tick?.(i);
        if (i === VALMIS) cb?.();
      }, i * 1000)));
    }
    return { el: jp.el, poyta: jp, set, update, text: t => jp.otsikko(t), countdown,
      stop() { stop(); clearTimeout(shownT); shownCb = null; cdT.forEach(clearTimeout); },
      destroy() { stop(); clearTimeout(shownT); cdT.forEach(clearTimeout); jp.tuhoa(); } };
  }
  window.JomaBaari = { create, drink, VALMIS, AIKA, LASKU, jatko, jaljella };
})();
