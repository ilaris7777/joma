/* Chat äänestää: yhteinen äänestys kaikkiin peleihin ja alkuvalikkoon (Ilari 2026-12-24).
   Säännöt ovat joka paikassa samat:
   - Katsojan viimeisin ääni on voimassa, joten mielensä saa muuttaa loppuun asti.
   - Ääneksi kelpaa numero (1, !1, 1!, 11, eka) tai vaihtoehdon nimi koko viestinä. Tavallinen puhe ("3 min", "kaikki juo") ei ole ääni.
   - Ruudun kello näyttää vain äänestysajan. Sen jälkeen odotetaan vielä striimin viive + kirjoitusvara (JomaPisteet.vara),
     jotta viiveellä katsova ehtii äänestää oman kellonsa loppuun asti. Sen ajan luvut ovat piilossa: voittaja selviää vasta lopussa.
   - Tasatilanteen ratkaisee näkyvä arvonta, ja ruutu kertoo sen.
   Aika lasketaan kellosta (performance.now), ei tikeistä: taustalla oleva välilehti ei venytä äänestystä.

   Käyttö (tyylit css/aanestys.css):
     const a = JomaAani.avaa(el, { otsikko: 'Chat valitsee genren', vaihdot: [{ nimi, sanat, kuva, ikoni, vari }], kesto: 15, viive: 8,
       elossa: () => S.phase === 'gvote',       // epätosi = peli lopetettiin, äänestys peruuntuu itsestään
       tulos: t => { ... } })                   // t = { voittaja, n: [äänet], yht, tasan: [i], tapa: 'aanet' | 'tasan' | 'arpa', jako }
     a.chat(user, name, raw) -> { i, syy }      // i < 0: ei ääni, syy chat-lokiin
     JomaAani.paina()                           // juontajan välilyönti: sulkee kellon, toinen näyttää tuloksen; true = käytettiin
   Muut optiot: ohje, ylaHtml (rivi otsikon alle), nimella (oletus true: myös nimi kelpaa ääneksi), peite (oletus true: luvut piiloon loppuodotuksessa),
   nopeus (testit), jako(n) -> [osuudet] ja nauha(i, t) -> teksti (Hinta oikein: ei voittajaa vaan jako), onAani({ user, name, i, vanha }), onTila(tila).
   Tilat: auki -> viive -> (arvonta) -> tulos, tai peruttu. */
window.JomaAani = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const JARJ = [['eka', 'ekan', 'ensimmäinen', 'ykkönen', 'yks', 'yksi'], ['toka', 'tokan', 'toinen', 'kakkonen', 'kaks', 'kaksi'], ['kolmas', 'kolmosen', 'kolmonen', 'kolme'],
    ['neljäs', 'nelonen', 'neljä'], ['viides', 'vitonen', 'viis', 'viisi'], ['kuudes', 'kutonen', 'kuus', 'kuusi'], ['seitsemäs', 'seiska', 'seittemän', 'seitsemän']];
  const puhdas = s => String(s).normalize('NFKC').toLowerCase().replace(/['’`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  /* viesti -> vaihtoehdon järjestysnumero tai -1 */
  function tulkitse(raw, vaihdot, { nimella = true } = {}) {
    let t = String(raw).normalize('NFKC').toLowerCase().trim(); const N = vaihdot.length;
    const nimet = vaihdot.map(v => [v.nimi, ...(v.sanat || [])].map(puhdas).filter(Boolean));
    const nimi = s => { const p = puhdas(s); if (!p) return -1; return nimet.findIndex(a => a.includes(p)); };
    if (/^!\s*[\p{L}]/u.test(t)) { const m = /^!\s*(?:peli|vote|ääni|äänestä|äänestän)\s+(.+)$/u.exec(t); if (m) t = m[1]; else { const i = nimella ? nimi(t) : -1; return i; } } // muut !komennot eivät ole ääniä
    else t = t.replace(/^(?:äänestän|ääni)\s*:?\s+/u, '');
    if (nimella) { const i = nimi(t); if (i >= 0) return i; }
    const m = /^!?\s*[(#]?\s*([1-9])\1{0,4}\s*[).!#]*(?:\s+(\p{L}.*))?$/u.exec(t); // 1, !1, (1), 1!!, 111 ja "1 pop"
    if (m) { const i = +m[1] - 1; return i < N && (!m[2] || nimella && nimet[i].some(a => a.startsWith(puhdas(m[2])))) ? i : -1; }
    const p = puhdas(t), j = JARJ.findIndex(a => a.includes(p)); if (j >= 0) return j < N ? j : -1;
    if (nimella && p.length >= 3 && !/[?]/.test(t)) { const o = nimet.map((a, i) => a.some(x => x.startsWith(p)) ? i : -1).filter(i => i >= 0); if (o.length === 1) return o[0]; } // yksiselitteinen alku
    return -1;
  }
  const laske = (aanet, N) => { const n = Array(N).fill(0); for (const i of aanet.values()) if (i < N) n[i]++; return n; };
  function ratkaisu(n, arvo = Math.random) { // eniten ääniä; tasatilanteessa ja ilman ääniä arpa
    const max = Math.max(0, ...n), tasan = n.map((_, i) => i).filter(i => n[i] === max);
    return { voittaja: tasan[Math.floor(arvo() * tasan.length)], tasan, tapa: !max ? 'arpa' : tasan.length > 1 ? 'tasan' : 'aanet' };
  }

  /* äänestys ilman piirtoa: alkuvalikko käyttää tätä suoraan. kesto Infinity = ei kelloa */
  function luo(o) {
    const N = o.vaihdot.length, SP = o.nopeus || 1, now = () => performance.now(), elossa = () => !o.elossa || o.elossa();
    const vara = () => Math.max(0, window.JomaPisteet ? JomaPisteet.vara(+o.viive || 0) : o.viive > 0 ? +o.viive + 2 : 0) * 1000 / SP;
    const a = { tila: 'auki', aanet: new Map(), nimet: new Map(), o, t: null };
    let loppu = now() + o.kesto * 1000 / SP, iv = 0;
    const tila = s => { a.tila = s; o.onTila?.(s); };
    const stop = () => { clearInterval(iv); iv = 0; };
    function tikki() {
      if (!elossa()) return a.peru();
      if (a.tila === 'auki' && now() >= loppu) a.sulje(); else if (a.tila === 'viive' && now() >= loppu || a.tila === 'arvonta' && now() >= loppu) a.ratkaise();
      if (iv) o.onTikki?.();
    }
    a.auki = () => a.tila === 'auki' || a.tila === 'viive';
    a.jaljella = () => a.tila === 'auki' ? Math.max(0, (loppu - now()) / 1000 * SP) : 0;
    a.laske = () => laske(a.aanet, N);
    a.tulkitse = raw => tulkitse(raw, o.vaihdot, { nimella: o.nimella !== false });
    a.chat = (user, name, raw) => {
      if (iv) tikki(); // hidastettu välilehti: myöhässä tullut ääni ei livahda mukaan
      if (!a.auki()) return { i: -1, syy: 'äänestys on jo päättynyt' };
      const i = a.tulkitse(raw); if (i < 0) return { i, syy: `ei ääni (1–${N}${o.nimella === false ? '' : ' tai nimi'})` };
      return a.aseta(user, name, i) ? { i, syy: '' } : { i, syy: 'sama ääni kuin ennen' };
    };
    a.aseta = (user, name, i) => { const vanha = a.aanet.get(user); if (!a.auki() || !(i >= 0 && i < N) || vanha === i) return false;
      a.aanet.delete(user); a.aanet.set(user, i); a.nimet.set(user, name || user); o.onAani?.({ user, name: name || user, i, vanha }); return true; };
    a.poista = user => { const vanha = a.aanet.get(user); if (vanha == null) return; a.aanet.delete(user); o.onAani?.({ user, name: a.nimet.get(user), i: -1, vanha }); };
    a.kello = (kesto, viive = o.viive) => { o.viive = viive; o.kesto = kesto; loppu = now() + kesto * 1000 / SP; if (a.tila !== 'auki') tila('auki'); if (!iv && kesto !== Infinity) iv = setInterval(tikki, 200); };
    a.sulje = () => { if (a.tila !== 'auki') return; const v = vara(); if (!v) return a.ratkaise(); loppu = now() + v; tila('viive'); if (!iv) iv = setInterval(tikki, 200); };
    a.ratkaise = () => { // viive -> tulos; tasatilanteessa välissä arvonta, jonka toinen kutsu ohittaa
      if (a.tila === 'arvonta') { stop(); tila('tulos'); return o.tulos?.(a.t); }
      if (!a.auki()) return;
      const n = a.laske(); a.t = { n, yht: a.aanet.size, aanet: a.aanet, jako: o.jako ? o.jako(n) : null, ...ratkaisu(n) };
      if (!a.t.jako && a.t.tasan.length > 1) { loppu = now() + (o.arvonta ?? 1600) / SP; if (!iv) iv = setInterval(tikki, 100); return tila('arvonta'); }
      stop(); tila('tulos'); o.tulos?.(a.t);
    };
    a.peru = () => { if (a.tila === 'peruttu') return; stop(); a.tila = 'peruttu'; o.onTila?.('peruttu'); };
    a.nollaa = () => { a.aanet.clear(); a.nimet.clear(); };
    if (o.kesto !== Infinity) iv = setInterval(tikki, 200);
    return a;
  }

  /* koko äänestysnäyttämö elementtiin el */
  let nyt = null, painettu = 0, saannot = false;
  const aanta = k => k + (k === 1 ? ' ääni' : ' ääntä');
  const osuusHtml = p => window.JomaNum ? JomaNum.html(p + '%') : p + ' %';
  function numerot(N) { return N > 3 ? `1–${N}` : N === 3 ? '1, 2 tai 3' : N === 2 ? '1 tai 2' : '1'; }
  function avaa(el, o) {
    nyt?.peru(); const V = o.vaihdot, N = V.length, muoto = V.some(v => v.kuva) ? 'kuva' : V.some(v => v.ikoni) ? 'ikoni' : 'teksti';
    el.innerHTML = `<section class="jav" data-n="${N}" data-muoto="${muoto}" data-tila="auki">
      <header class="jav-yla"><div class="jav-aika" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="k" cx="50" cy="50" r="44" pathLength="100"/></svg><b></b></div>
        <div class="jav-ots"><h2>${esc(o.otsikko || '')}</h2><p>${o.ohje ?? `Kirjoita chattiin <b>${numerot(N)}</b>`}</p></div></header>
      ${o.ylaHtml ? `<div class="jav-lisa">${o.ylaHtml}</div>` : ''}
      <div class="jav-rivi">${V.map((v, i) => `<article class="jav-k" data-i="${i}" style="--i:${i}${v.vari ? ';--c:' + esc(v.vari) : ''}"><i class="jav-hehku"></i><div class="jav-runko"><i class="jav-valo"></i>
        ${v.kuva ? `<div class="jav-kuva"><img src="${esc(v.kuva)}" alt="" draggable="false"></div>` : v.ikoni ? `<div class="jav-kuva ik">${v.ikoni}</div>` : ''}
        <b class="jav-nro">${i + 1}</b><h3 data-sovita>${esc(v.nimi)}</h3><div class="jav-luku"><div class="jav-pros"></div><small></small></div><ul class="jav-nimet"></ul></div><em class="jav-nauha" hidden></em></article>`).join('')}</div></section>`;
    const J = el.firstElementChild, $1 = s => J.querySelector(s), K = [...J.querySelectorAll('.jav-k')].map(k => ({ k, valo: k.querySelector('.jav-valo'), pros: k.querySelector('.jav-pros'), kpl: k.querySelector('small'), nimet: k.querySelector('.jav-nimet'), nauha: k.querySelector('.jav-nauha'), v: null }));
    const kello = $1('.jav-aika b'), kaari = $1('.jav-aika .k'), p = $1('.jav-ots p'), h = $1('.jav-ots h2'), LI = new Map();
    let ajastin = 0, hyppy = 0, viimeSek = -1;
    const elossa = () => J.isConnected;
    function nimi(user, name, i) { let li = LI.get(user); if (!li) { li = document.createElement('li'); li.textContent = name; li.dataset.sovita = ''; LI.set(user, li); } else { li.classList.remove('uusi'); void li.offsetWidth; } li.classList.add('uusi'); K[i].nimet.prepend(li); }
    function mahtuuko(x) { // kaikki, jotka eivät mahdu kokonaan näkyviin, kootaan lappuun "+4"
      const u = x.nimet, L = [...u.children].filter(l => !l.classList.contains('lisaa')); let lap = u.querySelector('.lisaa');
      for (const l of L) l.hidden = false; lap?.remove(); if (!L.length) return;
      const raja = u.getBoundingClientRect().bottom + 1, yli = () => u.lastElementChild.getBoundingClientRect().bottom > raja; if (!yli()) return;
      lap ??= Object.assign(document.createElement('li'), { className: 'lisaa' }); u.append(lap); let k = L.length;
      while (k > 0 && (lap.textContent = '+' + (L.length - k), k === L.length || lap.getBoundingClientRect().bottom > raja)) L[--k].hidden = true;
      lap.textContent = '+' + (L.length - k);
    }
    function piirra(pakko) {
      ajastin = 0; if (!elossa()) return; const n = a.laske(), yht = a.aanet.size, max = Math.max(...n), karki = n.filter(x => x === max).length === 1, piilo = a.tila === 'viive' && o.peite !== false;
      J.classList.toggle('peite', piilo);
      K.forEach((x, i) => {
        if (!piilo) {
          const os = yht ? n[i] / yht : 0; x.valo.style.setProperty('--p', yht ? Math.min(.94, os / Math.max(.5, max / yht)).toFixed(3) : 0);
          const v = Math.round(os * 100) + '|' + n[i]; if (x.v !== v) { x.pros.innerHTML = osuusHtml(Math.round(os * 100)); x.kpl.textContent = aanta(n[i]); if (x.v != null && !pakko) window.JomaNum?.efekti(x.pros, 'pomppu'); x.v = v; }
          x.k.classList.toggle('nolla', !n[i]); if (a.auki()) x.k.classList.toggle('johtaa', karki && max > 0 && n[i] === max && !o.jako);
        }
        mahtuuko(x);
      });
    }
    const pian = () => { ajastin ||= setTimeout(piirra, 80); }; // ääniryöppy piirretään kerralla
    function aika() { const s = Math.ceil(a.jaljella() - .05); if (s !== viimeSek) { viimeSek = s; kello.textContent = s; J.classList.toggle('loppu', s <= 5 && a.tila === 'auki'); if (s <= 5) { kello.classList.remove('syke'); void kello.offsetWidth; kello.classList.add('syke'); } } kaari.style.strokeDashoffset = 100 - 100 * a.jaljella() / o.kesto; }
    const teksti = s => { p.textContent = s; };
    const a = luo({ ...o, elossa: () => elossa() && (!o.elossa || o.elossa()), onTikki: aika,
      onAani: e => { if (e.i >= 0) nimi(e.user, e.name, e.i); else LI.get(e.user)?.remove(); pian(); o.onAani?.(e); },
      onTila: s => {
        J.dataset.tila = s; clearInterval(hyppy); painettu = performance.now();
        if (s === 'viive') { kello.textContent = ''; kaari.style.strokeDashoffset = 100; J.classList.remove('loppu'); teksti('Viimeiset äänet…'); piirra(); }
        if (s === 'arvonta') { piirra(true); arvonta(); }
        if (s === 'tulos') { clearTimeout(ajastin); piirra(true); loppu(); }
        if (s === 'peruttu') { clearTimeout(ajastin); if (nyt === a) nyt = null; }
        o.onTila?.(s);
      } });
    function arvonta() { // valo hyppii tasoissa olevien välillä ja pysähtyy voittajaan
      const T = a.t.tasan, ms = (o.arvonta ?? 1600) / (o.nopeus || 1), ASK = 9, w = T.indexOf(a.t.voittaja); let k = 0;
      teksti(a.t.yht ? 'Tasan! Arpa ratkaisee' : 'Ei ääniä, arpa valitsee'); K.forEach((x, i) => { x.k.classList.remove('johtaa'); x.k.classList.toggle('ulkona', !T.includes(i)); });
      const t0 = performance.now(), hyppaa = () => { const e = Math.min(1, (performance.now() - t0) / (ms * .88)), s = Math.min(ASK, Math.floor(ASK * (1 - Math.pow(1 - e, 1.8)))); if (s === k && k) return; k = s; const on = T[((w - (ASK - s)) % T.length + T.length) % T.length]; K.forEach((x, i) => x.k.classList.toggle('arpa', i === on)); };
      hyppaa(); hyppy = setInterval(hyppaa, 40);
    }
    function loppu() {
      const t = a.t; J.classList.remove('loppu', 'peite'); K.forEach(x => x.k.classList.remove('johtaa', 'arpa', 'ulkona'));
      if (t.jako) { K.forEach((x, i) => { x.k.classList.add(t.jako[i] ? 'mukana' : 'havisi'); if (t.jako[i] && o.nauha) { x.nauha.textContent = o.nauha(i, t); x.nauha.hidden = false; } }); teksti(o.jakoTeksti?.(t) ?? ''); return; }
      K.forEach((x, i) => x.k.classList.add(i === t.voittaja ? 'voitti' : 'havisi'));
      const R = $1('.jav-rivi').getBoundingClientRect(), r = K[t.voittaja].k, x0 = r.offsetLeft + r.offsetWidth / 2; r.style.setProperty('--dx', (R.width / 2 - x0).toFixed(1) + 'px');
      h.textContent = V[t.voittaja].nimi; const eka = [...t.aanet.keys()][0];
      teksti(t.tapa === 'arpa' ? 'Ei ääniä, arpa valitsi' : t.tapa === 'tasan' ? 'Tasan, arpa ratkaisi' : t.yht === 1 ? `${a.nimet.get(eka)} valitsi` : 'Chat valitsi');
    }
    nyt = a; a.el = J; a.piirra = piirra; painettu = performance.now(); aika(); piirra(true); document.fonts?.ready.then(() => a.tila !== 'peruttu' && pian());
    if (!saannot && window.JomaHiiri) { saannot = true; JomaHiiri.on('.jav-k', k => nyt?.auki() && nyt.el.contains(k) ? String(+k.dataset.i + 1) : null); } // juontajan klikkaus = ääni numerona chattiin
    return a;
  }
  /* juontajan välilyönti tai Enter: 1. painallus sulkee kellon, 2. näyttää tuloksen, 3. ohittaa arvonnan */
  function paina() {
    if (!nyt || !(nyt.auki() || nyt.tila === 'arvonta')) return false;
    if (performance.now() - painettu >= 400) { painettu = performance.now(); nyt.tila === 'auki' ? nyt.sulje() : nyt.ratkaise(); }
    return true;
  }
  addEventListener('keydown', e => { // juontajan numeronäppäin = oma ääni
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || !nyt?.auki() || !nyt.el.isConnected || e.target.closest?.('input:not([type=checkbox],[type=range]),select,textarea,dialog')) return;
    const np = /^Numpad([1-9])$/.exec(e.code || ''), k = np ? np[1] : e.key; if (/^[1-9]$/.test(k) && +k <= nyt.o.vaihdot.length && window.JomaHiiri?.send(k)) e.preventDefault();
  });
  addEventListener('resize', () => nyt?.piirra(true));
  return { tulkitse, laske, ratkaisu, luo, avaa, paina, get nyt() { return nyt; } };
})();
