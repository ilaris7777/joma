/* Chat äänestää: yhteinen äänestys kaikkiin peleihin ja alkuvalikkoon (Ilari 2026-12-24).
   Säännöt ovat joka paikassa samat:
   - Katsojan viimeisin ääni on voimassa, joten mielensä saa muuttaa loppuun asti.
   - Ääneksi kelpaa numero (1, !1, 1!, 11, eka) tai vaihtoehdon nimi koko viestinä: isot kirjaimet, ääkköset, välit ja välimerkit eivät ratkaise,
     ja yksiselitteinen alku riittää (vähintään 4 merkkiä tai nimen ensimmäinen sana). Tavallinen puhe ("3 min", "kaikki juo", "pop?") ei ole ääni.
   - Ruudun kello näyttää vain äänestysajan. Sen jälkeen odotetaan vielä striimin viive + kirjoitusvara (JomaPisteet.vara),
     jotta viiveellä katsova ehtii äänestää oman kellonsa loppuun asti. Sen ajan luvut ovat piilossa: voittaja selviää vasta lopussa.
   - Tasatilanteen ratkaisee näkyvä arvonta, ja ruutu kertoo sen.
   Aika lasketaan kellosta (performance.now), ei tikeistä: taustalla oleva välilehti ei venytä äänestystä.

   Käyttö (tyylit css/aanestys.css):
     const a = JomaAani.avaa(el, { otsikko: 'Chat valitsee genren', vaihdot: [{ nimi, sanat, kuva, ikoni, vari }], kesto: 15, viive: 8,
       elossa: () => S.phase === 'gvote',       // epätosi = peli lopetettiin, äänestys peruuntuu itsestään
       tulos: t => { ... } })                   // t = { voittaja, n: [äänet], yht, tasan: [i], tapa: 'aanet' | 'tasan' | 'arpa', jako }
     a.chat(user, name, raw) -> { i, syy }      // syy '' = ääni kirjattiin; muuten syy chat-lokiin (i < 0: ei ääni, i >= 0: sama ääni kuin ennen)
     JomaAani.paina()                           // juontajan välilyönti: sulkee kellon, toinen näyttää tuloksen; true = käytettiin
   Muut optiot: ohje, ylaHtml (rivi otsikon alle), nimella (oletus true: myös nimi kelpaa ääneksi), peite (oletus true: luvut piiloon loppuodotuksessa),
   nopeus (testit), jako(n) -> [osuudet] ja nauha(i, t) -> teksti (Hinta oikein: ei voittajaa vaan jako), onAani({ user, name, i, vanha }), onTila(tila),
   arvottavat(tasan) -> [i]: ketkä kärjessä olevista (0 äänellä kaikki) pääsevät arvontaan; tyhjä tai muu kuin lista = kaikki. Jos jäljelle jää yksi, hän voittaa ilman arvontaa.
   Tilat: auki -> viive -> (arvonta) -> tulos, tai peruttu (lopullinen; tulos-kutsua ei tule).

   Alkuvalikko: sama äänestys ilman piirtoa, auki ilman kelloa ja aina uudelleen avattavissa. Äänet säilyvät kaikissa siirtymissä:
     const a = JomaAani.luo({ vaihdot, kesto: Infinity, viive, arvottavat, tulos, onAani, onTila, onTikki })   // onTikki: 5 kertaa sekunnissa, kun kello käy
     a.kello(kesto, viive)   // laskuri käyntiin (tai uusi aika) mistä tilasta tahansa: tila auki; viive jää ennalleen, jos sitä ei anneta. false = äänestys on peruttu
     a.avoimeksi()           // takaisin avoimeen mistä tilasta tahansa: kello, viive tai arvonta keskeytyy ilman tulos-kutsua; a.t tyhjenee, onTila('auki')
     a.paina()               // kuten JomaAani.paina(), tälle äänestykselle; false myös, kun kello ei käy (juontajan painallus käynnistää silloin kellon: a.kello)
     a.avoin()               // true = auki ilman kelloa
     a.auki()                // true = ääniä otetaan vastaan (auki tai viive)
     a.jaljella()            // kellon sekunnit (Infinity avoimena, 0 viiveessä)
     a.laske() -> [äänet], a.aanet (Map user -> i), a.nimet (Map user -> nimi), a.t (viimeisin tulos), a.tila
     a.aseta(user, name, i) -> true/false, a.poista(user), a.nollaa() (tyhjentää äänet hiljaa, ei onAani-kutsuja), a.peru() */
window.JomaAani = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const puhdas = s => String(s).normalize('NFKC').toLowerCase().normalize('NFD').replace(/\p{M}|['’`´]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); // "Eläimet" = "elaimet", "80's" = "80s"
  const tiivis = s => puhdas(String(s).replace(/&/g, ' n ')).replace(/(?<= )(?:n|and|ja) /g, '').replace(/ /g, ''); // "Hip hop" = "hiphop", "R&B" = "r and b" = "rb"
  const JARJ = ['eka ekan ensimmäinen ykkönen ykköstä yks yksi', 'toka tokan toinen kakkonen kakkosta kaks kaksi', 'kolmas kolmosen kolmonen kolmosta kolme', 'neljäs nelonen nelosta neljä',
    'viides vitonen vitosta viis viisi', 'kuudes kutonen kutosta kuus kuusi', 'seitsemäs seiska seiskaa seittemän seitsemän'].map(r => puhdas(r).split(' '));

  /* viesti -> vaihtoehdon järjestysnumero tai -1 */
  function tulkitse(raw, vaihdot, { nimella = true } = {}) {
    let t = String(raw).normalize('NFKC').toLowerCase().trim(); const N = vaihdot.length;
    const nimet = vaihdot.map(v => [v.nimi, ...(v.sanat || [])].map(x => ({ p: puhdas(x), v: tiivis(x), y: puhdas(x).replace(/ /g, ''), rnb: /^\S&\S$/.test(x) ? puhdas(x.replace('&', 'n')) : null })).filter(x => x.p));
    const yksi = f => { const o = nimet.map((a, i) => f(a) ? i : -1).filter(i => i >= 0); return o.length === 1 ? o[0] : -1; }; // kahteen sopiva nimi ei ole ääni kummallekaan
    const sama = (x, p, v) => !!p && (x.p === p || x.v === v || x.y === p || x.rnb === p);
    const nimi = s => { const p = puhdas(s), v = tiivis(s); if (!p || /\?$/.test(s) && !vaihdot.some(x => /\?$/.test(x.nimi))) return -1; const i = yksi(a => a[0] && sama(a[0], p, v)); return i >= 0 ? i : yksi(a => a.some(x => sama(x, p, v))); };
    const alku = (x, s) => { const p = puhdas(s), v = tiivis(s); return p.length >= 4 && (x.p.startsWith(p) || x.v.startsWith(v)) || p.length >= 3 && x.p.startsWith(p + ' '); }; // "kun" ja "tie" ovat puhetta, "hip" ja "90s" nimen alkuja
    const komento = /^!\s*\p{L}/u.test(t), m0 = /^!?\s*(?:peli|vote|(?:ää|aa)nest(?:än|ä|an|a)|(?:ää|aa)ni|numero|nro|vaihtoehto)(?:\s*:\s*|\s+)(.+)$/u.exec(t), alkup = t; if (m0) t = m0[1];
    const m = /^!?\s*[(#]?\s*([1-9])\1{0,4}\s*[).!#:]*(?:\s+(\S.*))?$/u.exec(t), k = m ? +m[1] - 1 : -1; // 1, !1, (1), 1!!, 111 ja "1 pop"
    if (m && k < N && (!m[2] || /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s!.]|[:;=]['-]?[()dp]+|<3)+$/u.test(m[2]))) return k; // pelkkä numero voittaa aina nimen, perässä saa olla hymiö
    if (nimella) { let i = nimi(alkup); if (i < 0 && m0) i = nimi(t); if (i >= 0) return i; }
    if (m) { // "1 pop": nimen on oltava saman kortin; "1 suomi" ei kelpaa Suomirockille, jos Suomi on toinen kortti
      const s = m[2] || '', i = nimella ? nimi(s) : -1; return k < N && nimella && (i < 0 ? !/\?$/.test(s) && nimet[k].some(x => alku(x, s)) : i === k) ? k : -1;
    }
    if (/\?$/.test(t)) return -1;
    const p = puhdas(t), j = JARJ.findIndex(a => a.includes(p)); if (j >= 0) return j < N ? j : -1;
    return nimella && !(komento && !m0) ? yksi(a => a.some(x => alku(x, t))) : -1; // yksiselitteinen alku; muut !komennot eivät ole ääniä
  }
  const laske = (aanet, N) => { const n = Array(N).fill(0); for (const i of aanet.values()) if (i < N) n[i]++; return n; };
  function ratkaisu(n, arvo = Math.random, arvottavat) { // eniten ääniä; tasatilanteessa ja ilman ääniä arpa
    const max = Math.max(0, ...n), karki = n.map((_, i) => i).filter(i => n[i] === max), sallitut = karki.length > 1 ? arvottavat?.([...karki]) : null;
    const rajattu = Array.isArray(sallitut) ? karki.filter(i => sallitut.includes(i)) : [], tasan = rajattu.length ? rajattu : karki;
    return { voittaja: tasan[Math.floor(arvo() * tasan.length)], tasan, tapa: !max ? 'arpa' : tasan.length > 1 ? 'tasan' : 'aanet' };
  }

  /* äänestys ilman piirtoa: alkuvalikko käyttää tätä suoraan. kesto Infinity = ei kelloa */
  function luo(optiot) {
    const o = { ...optiot }, N = o.vaihdot.length, SP = o.nopeus || 1, now = () => performance.now(), elossa = () => !o.elossa || !!o.elossa();
    const vara = () => Math.max(0, window.JomaPisteet ? JomaPisteet.vara(+o.viive || 0) : o.viive > 0 ? +o.viive + 2 : 0) * 1000 / SP;
    const a = { tila: 'auki', aanet: new Map(), nimet: new Map(), o, t: null };
    let loppu = now() + o.kesto * 1000 / SP, iv = 0, vaihtui = now();
    const tila = s => { a.tila = s; vaihtui = now(); o.onTila?.(s); };
    const stop = () => { clearInterval(iv); iv = 0; }, kay = () => { iv ||= setInterval(tikki, 200); }; // ajastin aina ennen tila-kutsua: kutsuttu peli voi perua äänestyksen
    function tikki() { // sama tikki voi sulkea kellon ja viiveen, jos välilehti on nukkunut molempien yli
      if (!elossa()) return a.peru();
      if (a.tila === 'auki' && now() >= loppu) a.sulje();
      if ((a.tila === 'viive' || a.tila === 'arvonta') && now() >= loppu) a.ratkaise();
      if (iv) o.onTikki?.();
    }
    const ajan = () => { if (a.auki()) tikki(); return a.auki(); }; // hidastettu välilehti: myöhässä tullut ääni ei livahda mukaan
    a.auki = () => a.tila === 'auki' || a.tila === 'viive';
    a.avoin = () => a.tila === 'auki' && loppu === Infinity;
    a.elossa = elossa;
    a.jaljella = () => a.tila === 'auki' ? Math.max(0, (loppu - now()) / 1000 * SP) : 0;
    a.laske = () => laske(a.aanet, N);
    a.tulkitse = raw => tulkitse(raw, o.vaihdot, { nimella: o.nimella !== false });
    a.chat = (user, name, raw) => {
      if (!ajan()) return { i: -1, syy: 'äänestys on jo päättynyt' };
      const i = a.tulkitse(raw); if (i < 0) return { i, syy: `ei ääni (1–${N}${o.nimella === false ? '' : ' tai nimi'})` };
      return a.aseta(user, name, i) ? { i, syy: '' } : { i, syy: 'sama ääni kuin ennen' };
    };
    a.aseta = (user, name, i) => { if (!ajan() || !(i >= 0 && i < N)) return false; const vanha = a.aanet.get(user); if (vanha === i) return false;
      a.aanet.delete(user); a.aanet.set(user, i); a.nimet.set(user, name || user); o.onAani?.({ user, name: name || user, i, vanha }); return true; };
    a.poista = user => { const vanha = a.aanet.get(user); if (vanha == null || !a.auki()) return; a.aanet.delete(user); o.onAani?.({ user, name: a.nimet.get(user), i: -1, vanha }); };
    a.kello = (kesto, viive = o.viive) => { if (a.tila === 'peruttu') return false; o.viive = viive; o.kesto = kesto; loppu = now() + kesto * 1000 / SP; a.t = null; if (kesto === Infinity) stop(); else kay(); tila('auki'); return true; };
    a.avoimeksi = () => a.kello(Infinity);
    a.sulje = () => { if (a.tila !== 'auki') return; if (!elossa()) return a.peru(); const v = vara(); if (!v) return a.ratkaise(); loppu = Math.min(now(), loppu) + v; kay(); tila('viive'); }; // viive alkaa kellon lopusta, ei myöhästyneestä tikistä
    a.ratkaise = () => { // viive -> tulos; tasatilanteessa välissä arvonta, jonka toinen kutsu ohittaa
      if (!a.auki() && a.tila !== 'arvonta') return; if (!elossa()) return a.peru();
      if (a.tila !== 'arvonta') {
        const n = a.laske(); a.t = { n, yht: a.aanet.size, aanet: new Map(a.aanet), jako: o.jako ? o.jako(n) : null, ...ratkaisu(n, Math.random, o.arvottavat) };
        if (!a.t.jako && a.t.tasan.length > 1) { loppu = now() + (o.arvonta ?? 1600) / SP; kay(); return tila('arvonta'); }
      }
      const t = a.t; stop(); tila('tulos'); if (a.tila !== 'peruttu') o.tulos?.(t);
    };
    a.paina = () => { // 400 ms suoja: tuplapainallus ei hyppää kahden vaiheen yli eikä edellisen vaiheen painallus sulje uutta äänestystä
      if (a.tila === 'tulos' && now() - vaihtui < 400) return true; // juuri selvinnyt tulos ehtii näkyä
      if (!a.auki() && a.tila !== 'arvonta' || a.avoin()) return false; if (!elossa()) { a.peru(); return false; }
      if (now() - vaihtui >= 400) a.tila === 'auki' ? a.sulje() : a.ratkaise();
      return true;
    };
    a.peru = () => { if (a.tila === 'peruttu' || a.tila === 'tulos') return; stop(); tila('peruttu'); }; // valmista tulosta ei voi enää perua
    a.nollaa = () => { a.aanet.clear(); a.nimet.clear(); };
    if (o.kesto !== Infinity) kay();
    return a;
  }

  /* koko äänestysnäyttämö elementtiin el */
  let nyt = null, saannot = false;
  const aanta = k => k + (k === 1 ? ' ääni' : ' ääntä');
  const NUM = () => typeof JomaNum === 'undefined' ? null : JomaNum; // const, ei window-ominaisuus
  const osuusHtml = (p, vari) => NUM()?.html(p + '%', { vari }) ?? p + ' %';
  function numerot(N) { return N > 3 ? `1–${N}` : N === 3 ? '1, 2 tai 3' : N === 2 ? '1 tai 2' : '1'; }
  function avaa(el, o) {
    nyt?.peru(); const V = o.vaihdot, N = V.length, ohje = o.ohje ?? `Kirjoita chattiin <b>${numerot(N)}</b>`, muoto = V.some(v => v.kuva) ? 'kuva' : V.some(v => v.ikoni) ? 'ikoni' : 'teksti';
    el.innerHTML = `<section class="jav" data-n="${N}" data-muoto="${muoto}" data-tila="auki">
      <header class="jav-yla"><div class="jav-aika" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="k" cx="50" cy="50" r="44" pathLength="100"/></svg><b></b></div>
        <div class="jav-ots"><h2>${esc(o.otsikko || '')}</h2><p>${ohje}</p></div></header>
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
      const y0 = L[0].offsetParent === u ? 0 : u.offsetTop, raja = u.clientHeight + 1, pohja = l => l.offsetTop - y0 + l.offsetHeight; // offset-mitat: animaatiot eivät vaikuta
      let k = L.findIndex(l => pohja(l) > raja); if (k < 0) return; // mitataan kerralla, ei lappu kerrallaan: 200 äänen ryöppy ei saa jumittaa
      for (let i = k; i < L.length; i++) L[i].hidden = true;
      lap ??= Object.assign(document.createElement('li'), { className: 'lisaa' }); u.append(lap);
      while (lap.textContent = '+' + (L.length - k), k > 0 && pohja(lap) > raja) L[--k].hidden = true;
    }
    function piirra(pakko) {
      ajastin = 0; if (!elossa()) return; const n = a.laske(), yht = a.aanet.size, max = Math.max(...n), karki = n.filter(x => x === max).length === 1, piilo = a.tila === 'viive' && o.peite !== false;
      J.classList.toggle('peite', piilo);
      K.forEach((x, i) => {
        if (!piilo) {
          const os = yht ? n[i] / yht : 0; x.valo.style.setProperty('--p', yht ? Math.min(.94, os / Math.max(.5, max / yht)).toFixed(3) : 0);
          const v = Math.round(os * 100) + '|' + n[i]; if (x.v !== v) { x.pros.innerHTML = osuusHtml(Math.round(os * 100)); x.kpl.textContent = aanta(n[i]); if (x.v != null && !pakko) NUM()?.efekti(x.pros, 'pomppu'); x.v = v; }
          x.k.classList.toggle('nolla', !n[i]); if (a.auki()) x.k.classList.toggle('johtaa', karki && max > 0 && n[i] === max && !o.jako);
        } else x.k.classList.remove('johtaa'); // korostus ei saa paljastaa kärkeä loppuodotuksessa
        mahtuuko(x);
      });
    }
    const pian = () => { ajastin ||= setTimeout(piirra, 80); }; // ääniryöppy piirretään kerralla
    function aika() { if (a.tila !== 'auki' || a.avoin()) return; const s = Math.ceil(a.jaljella() - .05); if (s !== viimeSek) { viimeSek = s; kello.textContent = s; J.classList.toggle('loppu', s <= 5 && a.tila === 'auki'); if (s <= 5) { kello.classList.remove('syke'); void kello.offsetWidth; kello.classList.add('syke'); } } kaari.style.strokeDashoffset = 100 - 100 * a.jaljella() / a.o.kesto; }
    const teksti = s => { p.textContent = s; };
    const a = luo({ ...o, elossa: () => elossa() && (!o.elossa || o.elossa()), onTikki: aika,
      onAani: e => { if (e.i >= 0) nimi(e.user, e.name, e.i); else LI.get(e.user)?.remove(); pian(); o.onAani?.(e); },
      onTila: s => {
        J.dataset.tila = s; clearInterval(hyppy);
        if (s === 'auki') { h.textContent = o.otsikko || ''; p.innerHTML = ohje; viimeSek = -1; K.forEach(x => { x.k.classList.remove('voitti', 'havisi', 'mukana', 'ulkona', 'arpa'); x.nauha.hidden = true; }); aika(); piirra(true); } // a.kello() uudelleen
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
    function keskita() { // voittaja liukuu rivin keskelle
      const R = $1('.jav-rivi'), r = K[a.t.voittaja].k; r.style.setProperty('--dx', ((r.offsetParent === R ? 0 : R.offsetLeft) + R.offsetWidth / 2 - r.offsetLeft - r.offsetWidth / 2).toFixed(1) + 'px');
    }
    function loppu() {
      const t = a.t; J.classList.remove('loppu', 'peite'); K.forEach(x => x.k.classList.remove('johtaa', 'arpa', 'ulkona'));
      if (t.jako) { K.forEach((x, i) => { x.k.classList.add(t.jako[i] ? 'mukana' : 'havisi'); if (t.jako[i] && o.nauha) { x.nauha.textContent = o.nauha(i, t); x.nauha.hidden = false; } }); teksti(o.jakoTeksti?.(t) ?? ''); if (o.jakoOtsikko) h.textContent = o.jakoOtsikko; K.forEach(mahtuuko); return; } // nauha vei tilaa nimiltä
      K.forEach((x, i) => x.k.classList.add(i === t.voittaja ? 'voitti' : 'havisi'));
      keskita(); K[t.voittaja].pros.innerHTML = osuusHtml(t.yht ? Math.round(100 * t.n[t.voittaja] / t.yht) : 0, 'kulta');
      h.textContent = V[t.voittaja].nimi; const eka = [...t.aanet.keys()][0];
      teksti(t.tapa === 'arpa' ? t.tasan.length > 1 ? 'Ei ääniä, arpa valitsi' : 'Ei ääniä' : t.tapa === 'tasan' ? 'Tasan, arpa ratkaisi' : t.yht === 1 ? `${a.nimet.get(eka)} valitsi` : 'Chat valitsi');
    }
    nyt = a; a.el = J; a.piirra = piirra; a.mitat = () => { piirra(true); if (a.tila === 'tulos' && !a.t.jako) keskita(); }; aika(); piirra(true); document.fonts?.ready.then(() => a.tila !== 'peruttu' && pian());
    if (!saannot && window.JomaHiiri) { saannot = true; JomaHiiri.on('.jav-k', k => nyt?.auki() && nyt.elossa() && nyt.el.contains(k) ? String(+k.dataset.i + 1) : null); } // juontajan klikkaus = ääni numerona chattiin
    return a;
  }
  /* juontajan välilyönti tai Enter: 1. painallus sulkee kellon, 2. näyttää tuloksen, 3. ohittaa arvonnan */
  const paina = () => !!nyt?.paina();
  addEventListener('keydown', e => { // juontajan numeronäppäin = oma ääni
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || !nyt?.auki() || !nyt.elossa() || e.target.closest?.('input:not([type=checkbox],[type=range]),select,textarea,dialog')) return;
    const np = /^Numpad([1-9])$/.exec(e.code || ''), k = np ? np[1] : e.key; if (/^[1-9]$/.test(k) && +k <= nyt.o.vaihdot.length && window.JomaHiiri?.send(k)) e.preventDefault();
  });
  addEventListener('resize', () => nyt?.elossa() && nyt.mitat());
  return { tulkitse, laske, ratkaisu, luo, avaa, paina, get nyt() { return nyt; } };
})();
