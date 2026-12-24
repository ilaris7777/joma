/* Kausi ja liigataulukko (Ilari 2026-12-19: "kausi ja liigataulukko eli pitkän ajan pisteet").
   Kausi = kalenterikuukausi (yö kuuluu edelliseen päivään, kuten muissakin tilastoissa: raja klo 06).
   Kaikki pelit kerryttävät samaa liigaa kanavittain: juomapelit_v1 → kanava → kausi → 'YYYY-MM' → nimi.
   Liigapisteet (LP) lasketaan jokaisesta kierroksesta, jotta pelien eri pisteasteikot ovat reiluja:
     vastasi = 1 LP, pisteitä sai = 3–10 LP lisää sen mukaan, kuinka lähelle kierroksen parasta pääsi.
   Ristinollan / Megaruksin matsivoitto = 10 LP. Edellisen kauden kolme parasta ovat mitalisteja, ykkönen on Kauden mestari.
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
  // koko tietokanta: vioittunut sisältö kopioidaan talteen ennen kuin peli tallentaa sen päälle
  const db = () => {
    let raw = null; try { raw = localStorage.getItem(KEY); const d = JSON.parse(raw); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; }
    catch { try { if (raw && localStorage.getItem(KEY + '_rikki') !== raw) localStorage.setItem(KEY + '_rikki', raw); } catch {} return {}; }
  };
  // kanavan tietue kaikkine kenttineen: valikko tai toinen peli on voinut luoda sen vajaana
  const kanava = (d, ch) => { const c = d[ch] ??= {}; c.all ??= {}; c.nights ??= {}; c.played ??= []; c.games ??= {}; return c; };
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
    const s = (c.kausi ??= {})[nyt()] ??= {}, i = ilta();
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
  const hallitseva = ch => { const m = mestarit(ch)[0]; return m && m.kausi === edellinen(nyt()) ? m.mitalit.filter(r => r.sija === 1).map(r => r.name).join(' ja ') : ''; }; // jaettu mestaruus: molemmat nimet
  const kanavat = () => Object.entries(db()).filter(([, c]) => c && c.kausi && Object.keys(c.kausi).length).map(([ch]) => ch);

  /* ---------- !sija ja !liiga chatissa: lyhyt ilmoitus ruudun alareunaan ---------- */
  let box = null, last = new Map(), q = [], busy = false;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = `#jomaKausi{position:fixed;left:50%;bottom:22px;z-index:2147482000;transform:translate(-50%,30px);opacity:0;pointer-events:none;transition:transform .35s,opacity .35s;
  display:flex;align-items:center;gap:14px;max-width:min(92vw,760px);padding:12px 22px 12px 16px;color:#fff;font:600 18px/1.2 var(--font,system-ui);
  border:1px solid rgba(255,255,255,.16);border-radius:14px 3px 14px 3px;corner-shape:bevel;background:linear-gradient(110deg,rgba(255,201,74,.2),rgba(8,10,22,.94) 40%);box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 30px -8px #ffc94a}
#jomaKausi.on{transform:translate(-50%,0);opacity:1}
#jomaKausi .k{flex:none;font:800 13px/1 var(--fd,system-ui);letter-spacing:.22em;text-transform:uppercase;color:#ffc94a}
#jomaKausi .t{min-width:0;overflow-wrap:anywhere}
#jomaKausi b{font-family:var(--fd,system-ui);font-weight:800;font-size:22px;font-variant-numeric:tabular-nums}`;
  function nayta(html) { q.push(html); if (q.length > 3) q.shift(); if (!busy) seuraava(); }
  function seuraava() {
    const h = q.shift(); if (!h) { busy = false; return; } busy = true;
    if (!box) { const st = document.createElement('style'); st.textContent = css; document.head.append(st); box = document.createElement('div'); box.id = 'jomaKausi'; document.body.append(box); }
    box.innerHTML = '<span class="k">Liiga</span><span class="t">' + h + '</span>';
    requestAnimationFrame(() => box.classList.add('on'));
    setTimeout(() => { box.classList.remove('on'); setTimeout(seuraava, 400); }, 5200);
  }
  function chat(ch, user, name, text) {
    const m = /^!(sija|liiga)\b/i.exec(String(text || '').trim()); if (!m || !ch) return false;
    const cmd = m[1].toLowerCase(), u = String(user || '').toLowerCase(), t = Date.now();
    if (t - (last.get(cmd + u) || 0) < 30e3) return true; last.set(cmd + u, t);
    const tab = taulukko(ch);
    if (cmd === 'liiga') {
      nayta(tab.length ? tab.slice(0, 3).map(r => `${r.sija}. ${esc(r.name)} <b>${r.lp}</b>`).join(' &nbsp;·&nbsp; ') : `Kausi ${esc(nimi(nyt()))} alkaa ensimmäisestä vastauksesta`);
      return true;
    }
    const want = [String(name || ''), u].filter(Boolean).map(s => s.toLowerCase());
    const r = tab.find(x => want.includes(x.name.toLowerCase()));
    nayta(r ? `${esc(r.name)}: <b>${r.sija}.</b> / ${tab.length} &nbsp;·&nbsp; <b>${r.lp}</b> LP` : `${esc(name || user)}: ei vielä liigapisteitä tällä kaudella`);
    return true;
  }
  return { lue: db, kanava, lisaa, taulukko, mestarit, hallitseva, kanavat, chat, nyt, ilta, nimi, edellinen, jaljella };
})();
