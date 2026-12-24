/* Kausi ja liigataulukko (Ilari 2026-12-19: "kausi ja liigataulukko eli pitkän ajan pisteet").
   Kausi = kalenterikuukausi (yö kuuluu edelliseen päivään, kuten muissakin tilastoissa: raja klo 06).
   Kaikki pelit kerryttävät samaa liigaa kanavittain: juomapelit_v1 → kanava → kausi → 'YYYY-MM' → nimi.
   Liigapisteet (LP) lasketaan jokaisesta kierroksesta, jotta pelien eri pisteasteikot ovat reiluja:
     vastasi = 1 LP, pisteitä sai = 3–10 LP lisää sen mukaan, kuinka lähelle kierroksen parasta pääsi.
   Ristinolla ja Megaruksi: matsivoitto 10 LP, hävinnyt pelaaja 2, turnauksen mestari +10, oikea veikkaus 4, väärä 1.
   Sama ihminen on yksi rivi: "ilaris", "Ilaris" ja "ilaris (juontaja)" lasketaan yhteen. Edellisen kauden kolme parasta ovat mitalisteja, ykkönen on Kauden mestari.
   Chat: !sija näyttää kirjoittajan sijoituksen hetkeksi ruudulla, !liiga kauden kärkikolmikon. */
window.JomaKausi = (() => {
  const KEY = 'juomapelit_v1';
  const KK = ['tammikuu', 'helmikuu', 'maaliskuu', 'huhtikuu', 'toukokuu', 'kesäkuu', 'heinäkuu', 'elokuu', 'syyskuu', 'lokakuu', 'marraskuu', 'joulukuu'];
  const day = () => new Date(Date.now() - 6 * 3600e3);
  const p2 = n => String(n).padStart(2, '0');
  const ilta = () => { const d = day(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const nyt = () => ilta().slice(0, 7);
  const edellinen = k => { let [y, m] = k.split('-').map(Number); m--; if (!m) { m = 12; y--; } return y + '-' + p2(m); };
  const nimi = k => { const [y, m] = k.split('-').map(Number); return KK[m - 1] + ' ' + y; };
  const jaljella = () => { const d = day(), end = new Date(d.getFullYear(), d.getMonth() + 1, 1); return Math.max(0, Math.ceil((end - d) / 864e5)); };
  /* rikkinäinen tai vanhanmuotoinen kohta (null-rivi, puuttuva g, luku tekstinä) korjataan luettaessa: muuten joka kierroksen kirjaus kaatuisi eikä mitään tallentuisi */
  const olio = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const pois = o => { for (const k in o) if (!olio(o[k])) delete o[k]; };
  const luvut = (x, kentat) => { for (const f of kentat) if (!Number.isFinite(x[f])) x[f] = +x[f] || 0; };
  const nimin = o => Object.setPrototypeOf(o, null); // nimimerkki avaimena: "constructor" ei saa osua perittyyn kenttään
  function siisti(d) {
    pois(d);
    for (const ch in d) {
      const c = d[ch], rivit = o => { nimin(o); pois(o); for (const n in o) luvut(o[n], PDA); };
      for (const f of ['all', 'nights', 'games', 'kausi', 'picks']) if (f in c) { if (olio(c[f])) pois(c[f]); else delete c[f]; }
      if ('played' in c && !Array.isArray(c.played)) delete c.played;
      if (c.all) rivit(c.all); for (const i in c.nights) rivit(c.nights[i]);
      for (const g in c.games) { const x = c.games[g]; if (olio(x.all)) rivit(x.all); else x.all = nimin({}); }
      for (const k in c.kausi) { const s = nimin(c.kausi[k]); pois(s); for (const n in s) { const x = s[n]; luvut(x, LAC); for (const f of ['g', 'n']) if (olio(x[f])) luvut(x[f], Object.keys(x[f])); else x[f] = {}; } }
    }
    return d;
  }
  const PDA = ['p', 'd', 'a'], LAC = ['lp', 'a', 'c'];
  // koko tietokanta: vioittunut sisältö kopioidaan talteen ennen kuin peli tallentaa sen päälle
  const db = () => {
    let raw = null; try { raw = localStorage.getItem(KEY); if (raw == null) return {}; const d = JSON.parse(raw); if (!olio(d)) throw 0; return siisti(d); }
    catch { try { if (raw && localStorage.getItem(KEY + '_rikki') !== raw) localStorage.setItem(KEY + '_rikki', raw); } catch {} return {}; }
  };
  // kanavan tietue kaikkine kenttineen: valikko tai toinen peli on voinut luoda sen vajaana
  const kanava = (d, ch) => { const c = d[ch] ??= {}; c.all ??= nimin({}); c.nights ??= {}; c.played ??= []; c.games ??= {}; return c; };
  // juontaja on visoissa "nimi (juontaja)", muualla pelkkä nimi, ja kirjainkoko vaihtelee: sama ihminen, yksi rivi
  const paljas = s => String(s).replace(/ \(juontaja\)$/, ''), avain = s => paljas(s).toLowerCase();
  function yhdista(s) {
    const o = new Map();
    for (const [n, x] of Object.entries(s)) {
      const k = avain(n), e = o.get(k);
      if (!e) { o.set(k, { ...x, name: paljas(n), g: { ...x.g }, n: { ...x.n } }); continue; }
      e.lp += x.lp || 0; e.a += x.a || 0; e.c += x.c || 0;
      for (const f of ['g', 'n']) for (const [q, v] of Object.entries(x[f] || {})) e[f][q] = (e[f][q] || 0) + v;
    }
    return [...o.values()];
  }

  // c = kanavan tietue (pelin record() antaa sen ennen tallennusta), rows = [{name,p,a,c}] tai [{name,lp}]
  function lisaa(c, peli, rows) {
    if (!c || !rows?.length) return;
    const s = (c.kausi ??= {})[nyt()] ??= nimin({}), i = ilta();
    const nimet = new Map(Object.keys(s).map(n => [avain(n), n]));
    const max = Math.max(0, ...rows.map(r => +r.p || 0));
    for (const r of rows) {
      if (!r?.name) continue;
      const lp = r.lp != null ? +r.lp : (r.a ? 1 : 0) + (r.p > 0 && max > 0 ? Math.round(3 + 7 * r.p / max) : 0);
      if (!lp) continue;
      const k = avain(r.name), nm = nimet.get(k) ?? paljas(r.name); nimet.set(k, nm);
      if (!Object.hasOwn(s, nm)) s[nm] = { lp: 0, a: 0, c: 0, g: {}, n: {} };
      const x = s[nm];
      x.lp += lp; x.a += r.a ? 1 : 0; x.c += r.c ? 1 : 0;
      x.g[peli] = (x.g[peli] || 0) + lp; x.n[i] = (x.n[i] || 0) + lp;
    }
  }
  // järjestys: LP, sitten oikeat vastaukset; täysin tasan = jaettu sija (aakkoset vain rivien järjestys). ilman = jätä illan pisteet pois (sijoitusmuutosta varten)
  function taulukko(ch, kausi = nyt(), ilman = '') {
    const s = db()[ch]?.kausi?.[kausi] || {};
    return yhdista(s).map(x => ({ ...x, lp: x.lp - (ilman ? x.n?.[ilman] || 0 : 0), illat: Object.keys(x.n || {}).length, tanaan: x.n?.[ilta()] || 0 }))
      .filter(r => r.lp > 0).sort((a, b) => b.lp - a.lp || b.c - a.c || a.name.localeCompare(b.name, 'fi'))
      .map((r, k, a) => { const e = a[k - 1]; r.sija = e && e.lp === r.lp && e.c === r.c ? e.sija : k + 1; return r; }); // tasapisteet = sama sija
  }
  // kaikki kanavan päättyneet kaudet uusimmasta vanhimpaan: [{kausi, mitalit:[{name, lp}]}]
  function mestarit(ch) {
    const k = db()[ch]?.kausi || {}, cur = nyt();
    return Object.keys(k).filter(x => x < cur).sort().reverse().map(kausi => ({ kausi, mitalit: taulukko(ch, kausi).filter(r => r.sija <= 3) })).filter(x => x.mitalit.length);
  }
  const hallitsevat = ch => { const m = mestarit(ch)[0]; return m && m.kausi === edellinen(nyt()) ? m.mitalit.filter(r => r.sija === 1).map(r => r.name) : []; }; // jaettu mestaruus: monta nimeä
  const hallitseva = ch => hallitsevat(ch).join(' ja ');
  // viimeksi pelattu kanava ensin (uusin ilta, jolta on liigapisteitä)
  const uusin = c => { let u = ''; for (const s of Object.values(c.kausi)) for (const x of Object.values(s || {})) for (const i of Object.keys(x?.n || {})) if (i > u) u = i; return u; };
  const kanavat = () => Object.entries(db()).filter(([, c]) => c && c.kausi && Object.keys(c.kausi).length).map(([ch, c]) => [ch, uusin(c)]).sort((a, b) => a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0).map(([ch]) => ch);

  /* ---------- !sija ja !liiga chatissa: lyhyt ilmoitus yläpalkin tyhjässä kohdassa, ei pelin päällä ---------- */
  let box = null, last = new Map(), q = [], busy = false;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = `#jomaKausi{position:fixed;left:0;top:0;z-index:2147482000;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .3s,visibility .3s;box-sizing:border-box;width:max-content;
  display:flex;align-items:center;gap:9px;padding:2px 12px 2px 10px;color:#fff;font:600 14px/16px var(--font,system-ui);
  border:1px solid rgba(255,201,74,.45);border-radius:9px 3px;corner-shape:bevel;background:linear-gradient(110deg,rgba(255,201,74,.2),transparent 40%),#0a0c18}
#jomaKausi.on{opacity:1;visibility:visible}
#jomaKausi .k{flex:none;font:800 12px/1 var(--fd,system-ui);letter-spacing:.16em;text-transform:uppercase;color:#ffc94a}
#jomaKausi .t{min-width:0;display:flex;flex-wrap:wrap;gap:0 12px}
#jomaKausi .t span{display:flex;gap:4px;min-width:0;max-width:100%;white-space:nowrap}
#jomaKausi i{font-style:normal;min-width:0;max-width:13em;overflow:hidden;text-overflow:ellipsis}
#jomaKausi b{font-family:var(--fd,system-ui);font-weight:800;font-size:16px;font-variant-numeric:tabular-nums}`;
  // paikka: palkin vapaa väli (.jb-sp) !valitus-sirun jommallakummalla puolella; jos mikään väli ei riitä, palkin alle oikeaan reunaan sirun viereen
  function paikka() {
    if (!box) return;
    const bar = document.getElementById('jbar'), sp = bar?.querySelector('.jb-sp'), B = bar?.getBoundingClientRect(), W = document.documentElement.clientWidth;
    const chip = document.querySelector('#jdChip.on')?.getBoundingClientRect(), st = box.style;
    const sovi = (w, h) => { st.maxWidth = Math.floor(w) + 'px'; return box.offsetWidth <= w + 1 && box.offsetHeight <= h && [...box.querySelectorAll('.t span')].every(e => e.scrollWidth <= e.clientWidth + 1); };
    if (sp && B.height) {
      const r = sp.getBoundingClientRect(), siru = chip && chip.top < B.bottom - 4 ? chip : null;
      const valit = siru ? [[siru.right, r.right], [r.left, siru.left]] : [[r.left, r.right]];
      for (const [a, b] of valit.map(([a, b]) => [a + 8, b - 8]).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])))
        if (b - a > 140 && sovi(b - a, B.height - 2)) { st.left = (siru ? a : a + (b - a - box.offsetWidth) / 2) + 'px'; st.top = B.top + (B.height - box.offsetHeight) / 2 + 'px'; return; }
    }
    const y = (B?.bottom || 0) + 6, alla = chip && chip.bottom > y;
    sovi(alla ? Math.max(180, W - chip.right - 20) : Math.min(560, W - 24), 99);
    st.left = Math.max(12, W - 12 - box.offsetWidth) + 'px'; st.top = (alla && W - 12 - box.offsetWidth < chip.right + 8 ? chip.bottom + 6 : y) + 'px';
  }
  function nayta(html) { q.push(html); if (q.length > 3) q.shift(); if (!busy) seuraava(); }
  function seuraava() {
    const h = q.shift(); if (!h) { busy = false; return; } busy = true;
    if (!box) { const st = document.createElement('style'); st.textContent = css; document.head.append(st); box = document.createElement('div'); box.id = 'jomaKausi'; box.setAttribute('role', 'status'); document.body.append(box); }
    box.innerHTML = '<span class="k">Liiga</span><div class="t">' + h + '</div>'; paikka();
    const vahti = setInterval(paikka, 500); // !valitus-siru voi tulla tai kasvaa kesken: ilmoitus väistää
    requestAnimationFrame(() => box.classList.add('on'));
    setTimeout(() => { clearInterval(vahti); box.classList.remove('on'); setTimeout(seuraava, 400); }, 5200);
  }
  function chat(ch, user, name, text) {
    const m = /^!(sija|liiga)\b/i.exec(String(text || '').trim()); if (!m || !ch) return false;
    const cmd = m[1].toLowerCase(), u = String(user || '').toLowerCase(), t = Date.now();
    if (t - (last.get(cmd + u) || 0) < 30e3) return true; last.set(cmd + u, t);
    const tab = taulukko(ch);
    if (cmd === 'liiga') {
      nayta(tab.length ? tab.slice(0, 3).map(r => `<span>${r.sija}. <i>${esc(r.name)}</i> <b>${r.lp}</b></span>`).join('') : `<span>Kausi alkaa ensimmäisestä vastauksesta</span>`);
      return true;
    }
    const want = [String(name || ''), u, u === ch ? ch : ''].filter(Boolean).map(s => s.toLowerCase());
    const r = tab.find(x => want.includes(x.name.toLowerCase()));
    nayta(r ? `<span><i>${esc(r.name)}</i></span><span><b>${r.sija}.</b> / ${tab.length}</span><span><b>${r.lp}</b> LP</span>` : `<span><i>${esc(name || user)}</i></span><span>ei vielä liigapisteitä</span>`);
    return true;
  }
  return { lue: db, kanava, lisaa, taulukko, mestarit, hallitseva, hallitsevat, paljas, avain, kanavat, chat, nyt, ilta, nimi, edellinen, jaljella };
})();
