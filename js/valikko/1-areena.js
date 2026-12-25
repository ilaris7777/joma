/* JOMA ARENA – päävalikko, osa 1: julisteet, tietopaneeli, näppäimet, valot, intro (Ilari 2026-12-19).
   Valittu juliste nousee ja hehkuu, valokeila siirtyy sen taakse, tietopaneeli vaihtuu ja areenan valot saavat pelin värin.
   Näppäimet: 1–7 käynnistää, ←/→ selaa, Enter pelaa, S Studio, V chat päättää (4-aanestys.js), Esc keskeyttää sen. Muistaa joma_viimeisin_peli. */
const Areena = (() => {
  const $ = id => document.getElementById(id), H = document.documentElement, B = document.body;
  const cards = [...document.querySelectorAll('.card')], LAST = 'joma_viimeisin_peli';
  const ls = (k, d = '') => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
  const lsj = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  cards.forEach((c, i) => c.style.setProperty('--i', i));

  /* pelin tallennetut asetukset paneeliin */
  // visojen vastausaika lyheni 10 s (lyhennaAika, js/visa/yhteiset.js): vanha oma aika näytetään niin kuin peli sen seuraavaksi avaa
  const visaAika = (vanha, uusi, oletus, a) => { const u = ls(uusi), v = +ls(vanha); return (u || (v ? Math.max(a[0], ...a.filter(x => x <= v - 10)) : oletus)) + ' s'; };
  const AJAT = [10, 15, 20, 25, 30, 40, 45, 60, 90];
  const CFG = {
    biisivisa: () => [['Vastausaika', visaAika('joma_aika_biisivisa2', 'joma_aika_biisivisa3', 5, [5, ...AJAT])], ['Tila', ls('joma_bv_moodi') === 'esittaja' ? 'Vain esittäjä' : 'Biisi']],
    wikivisa: () => { const p = lsj('wikivisa_asetukset'); return [['Vastausaika', visaAika('joma_aika_wikivisa', 'joma_aika_wikivisa2', 20, AJAT)], ['Vaikeus', ['', 'Helppo', 'Normaali', 'Vaikea'][p.diff || 2] || 'Normaali'], ['Sabotaasi', p.sabo === false ? 'pois' : 'päällä']]; },
    ristinolla: () => { const p = lsj('ristinolla_asetukset'); const k = p.v >= 3 && p.koko != null ? p.koko : 180; return [['Vuoroaika', (p.v >= 3 || p.v === 2 && +p.turn !== 25 ? +p.turn || 20 : 20) + ' s'], ['Kokonaisaika', k ? Math.floor(k / 60) + (k % 60 ? ':' + String(k % 60).padStart(2, '0') : '') + ' min' : 'ei rajaa'], ['Veikkausaika', (p.v >= 2 && p.bet || 25) + ' s']]; },
    labyrintti: () => [['Vastausaika', ls('joma_aika_labyrintti', '25') + ' s'], ['Kierroksia', '15']],
    zoomikuva: () => [['Aikaa', ls('joma_aika_zoomikuva', '40') + ' s'], ['Kuvia', ls('zoomikuva_kuvia', '10')], ['Aihe', { elaimet: 'Eläimet', ruoka: 'Ruoka ja juoma', esineet: 'Esineet', kulkuneuvot: 'Kulkuneuvot', nahtavyydet: 'Nähtävyydet', suomi: 'Suomi', kasvit: 'Kasvit ja sienet', liput: 'Liput', logot: 'Logot', julkkikset: 'Julkkikset' }[ls('zoomikuva_aihe')] || 'Sekoitus']],
    nirmopelit: () => [['Aikaa', ls('joma_aika_humalazoom', '25') + ' s'], ['Kuvia', ls('humalazoom_kuvia', '10')], ['Humalataso', { 1: 'Hiprakka', 2: 'Humala', 3: 'Kännissä' }[ls('humalazoom_taso', '2')] || 'Humala']],
    hinta: () => [['Vastausaika', ls('joma_aika_hinta', '20') + ' s'], ['Tuotteet', { alko: 'Alko', ruoka: 'Ruokakauppa', elektro: 'Elektroniikka', ikea: 'IKEA', steam: 'Steam-pelit', tori: 'Tori.fi', mix: 'Sekoitus', chat: 'Chat äänestää' }[ls('joma_hinta_moodi', 'mix')] || 'Sekoitus']]
  };
  function cfgHtml(c) {
    let rows = []; try { rows = CFG[c.dataset.g]?.() || []; } catch {}
    rows.push(['Viive', ls('joma_viive', '8') + ' s']);
    return rows.map(([k, v]) => `<span>${esc(k)} <b>${esc(v)}</b></span>`).join('');
  }

  /* valinta */
  const last = ls(LAST).replace('megaruksi.html', 'ristinolla.html'); // Megaruksi on Ristinollan pelimuoto
  let sel = Math.max(0, cards.findIndex(c => c.getAttribute('href') === last));
  cards.forEach(c => { if (c.getAttribute('href') === last) c.querySelector('.last').hidden = false; });
  function panel(c, anim) {
    const p = $('panel'), d = c.dataset;
    $('pnNum').textContent = String(+d.k).padStart(2, '0'); $('pnKind').textContent = d.kind;
    $('pnName').textContent = c.querySelector('h2').textContent; $('pnTag').textContent = d.tag; $('pnDesc').textContent = d.desc;
    $('pnChips').innerHTML = d.chips.split('|').map(x => `<li>${esc(x)}</li>`).join('');
    $('pnCfg').innerHTML = cfgHtml(c); $('pnGo').href = c.getAttribute('href');
    if (anim) { p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); }
  }
  function aim() { // valokeila valitun kortin taakse
    const c = cards[sel], d = $('deck').getBoundingClientRect(), r = c.getBoundingClientRect();
    const s = $('spot'); s.style.setProperty('--cw', r.width + 'px'); s.style.setProperty('--sx', (r.left - d.left + r.width / 2) + 'px');
  }
  /* valittu peli haetaan selaimen välimuistiin, kun valinta pysyy hetken paikallaan: peli aukeaa heti Pelaa-napista */
  const haettu = new Set();
  async function valmiiksi(c) {
    const href = c.getAttribute('href'); if (haettu.has(href) || !/^http/.test(location.protocol) || navigator.connection?.saveData) return;
    haettu.add(href);
    try {
      const doc = new DOMParser().parseFromString(await (await fetch(href)).text(), 'text/html');
      doc.querySelectorAll('script[src],link[rel="stylesheet"]').forEach(e => {
        const u = e.getAttribute('src') || e.getAttribute('href'); if (/^(https?:)?\/\//.test(u) || haettu.has(u)) return; haettu.add(u);
        const l = document.createElement('link'); l.rel = 'prefetch'; l.as = e.tagName === 'SCRIPT' ? 'script' : 'style'; l.href = u; document.head.append(l);
      });
    } catch {}
  }
  function select(i, focus) {
    const was = sel; sel = (i + cards.length) % cards.length;
    cards.forEach((c, j) => c.classList.toggle('sel', j === sel));
    const c = cards[sel];
    H.style.setProperty('--a', c.style.getPropertyValue('--a')); H.style.setProperty('--b', c.style.getPropertyValue('--b'));
    clearTimeout(select.t); select.t = setTimeout(() => Tausta.vari(c.querySelector('.poster img').getAttribute('src').replace('.webp', '-sumea.webp')), 160);
    clearTimeout(select.p); select.p = setTimeout(() => valmiiksi(c), 600);
    panel(c, was !== sel); aim();
    if (focus === true) c.focus({ preventScroll: true });
  }
  let hoverT = 0;
  cards.forEach((c, i) => {
    c.addEventListener('mouseenter', () => { clearTimeout(hoverT); hoverT = setTimeout(() => { if (sel !== i && !Votes.lukittu()) select(i); }, 70); });
    c.addEventListener('mouseleave', () => { clearTimeout(hoverT); c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); });
    c.addEventListener('focus', () => { if (sel !== i && !Votes.lukittu()) select(i); });
    c.addEventListener('pointermove', e => { // hienovarainen 3D-kallistus
      if (still || e.pointerType !== 'mouse' || !c.classList.contains('sel')) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
    });
    c.addEventListener('click', e => { e.preventDefault(); if (sel !== i && matchMedia('(hover:none)').matches) return select(i); select(i); go(c); });
  });
  $('pnGo').addEventListener('click', e => { e.preventDefault(); go(cards[sel]); });
  let leaving = false;
  function go(c) {
    if (leaving) return; leaving = true; Votes.lahto();
    try { localStorage.setItem(LAST, c.getAttribute('href')); } catch {}
    c.classList.add('launch'); B.classList.add('leaving');
    setTimeout(() => { location.href = c.getAttribute('href'); }, still ? 0 : 260);
  }
  addEventListener('pageshow', e => { if (e.persisted) { leaving = false; B.classList.remove('leaving'); cards.forEach(c => { c.classList.remove('launch'); c.querySelector('.last').hidden = c.getAttribute('href') !== ls(LAST).replace('megaruksi.html', 'ristinolla.html'); }); Votes.reset(); } }); // takaisin pelistä: uusi valinta alkaa puhtaalta pöydältä

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target, typing = t.matches?.('input:not([type=checkbox]),select,textarea');
    if (!$('intro').hidden) { e.preventDefault(); Intro.skip(); return; } // intro peittää kaiken: Studion kanavakenttä voi olla jo fokuksessa sen alla
    if (e.key === 'Escape') return Studio.open() ? Studio.toggle(false) : Votes.keskeyta();
    if (typing) return;
    if (e.repeat && !/^Arrow/.test(e.key)) return; // pohjassa pidetty näppäin ei käynnistä eikä ohita mitään
    if (/^[1-9]$/.test(e.key) && cards[+e.key - 1]) { e.preventDefault(); select(+e.key - 1); go(cards[sel]); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); if (!Votes.lukittu()) select(sel - 1, true); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); if (!Votes.lukittu()) select(sel + 1, true); }
    else if (e.key === 'Enter' && (t === B || t.classList?.contains('card'))) { e.preventDefault(); if (Votes.lukittu()) Votes.start(); else go(cards[sel]); }
    else if (e.key === 's' || e.key === 'S') { e.preventDefault(); Studio.toggle(); }
    else if (e.key === 'v' || e.key === 'V') { e.preventDefault(); Votes.start(); }
  });
  addEventListener('resize', () => aim());

  /* intro: kansikuva + logo kerran istunnossa; valikko avautuu sen alta */
  const Intro = (() => {
    const el = $('intro'); let t = 0;
    function reveal(delay) { // avautumiskoreografia: valot, logo, kortit porrastettuna, paneeli
      B.classList.add('boot'); H.style.setProperty('--d0', delay + 's'); document.querySelector('.panel').style.setProperty('--d1', (delay + .55) + 's');
      setTimeout(() => { B.classList.remove('boot'); aim(); }, (delay + 2.2) * 1000);
    }
    function skip() {
      if (el.hidden || el.classList.contains('out')) return; clearTimeout(t);
      el.classList.add('out'); B.classList.remove('wait'); reveal(.15); setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 800);
    }
    function play() { el.hidden = false; B.classList.add('wait', 'boot'); t = setTimeout(skip, 4200); }
    el.addEventListener('pointerdown', skip);
    let seen = false; try { seen = sessionStorage.getItem('joma_intro_nahty') === '1'; sessionStorage.setItem('joma_intro_nahty', '1'); } catch {}
    if (ls('joma_valikko_intro', '1') === '1' && !seen && !still) play(); else reveal(.05);
    return { skip, play };
  })();

  select(sel);
  requestAnimationFrame(aim);
  addEventListener('storage', () => panel(cards[sel]));
  return { cards, select, go: i => go(cards[i]), sel: () => sel, drawCfg: () => panel(cards[sel]), esc, ls, Intro };
})();
