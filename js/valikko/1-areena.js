/* JOMA ARENA – päävalikko, osa 1: julisteet, tietopaneeli, näppäimet, valot, intro (Ilari 2026-12-19).
   Valittu juliste nousee ja hehkuu, valokeila siirtyy sen taakse, tietopaneeli vaihtuu ja areenan valot saavat pelin värin.
   Näppäimet: 1–7 käynnistää, ←/→ selaa, Enter pelaa, S Studio, V chatin valinta. Muistaa joma_viimeisin_peli. */
const Areena = (() => {
  const $ = id => document.getElementById(id), H = document.documentElement, B = document.body;
  const cards = [...document.querySelectorAll('.card')], LAST = 'joma_viimeisin_peli';
  const ls = (k, d = '') => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
  const lsj = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  cards.forEach((c, i) => c.style.setProperty('--i', i));

  /* pelin tallennetut asetukset paneeliin */
  const CFG = {
    biisivisa: () => [['Vastausaika', ls('joma_aika_biisivisa', '30') + ' s'], ['Tila', ls('joma_bv_moodi') === 'esittaja' ? 'Vain esittäjä' : 'Biisi']],
    wikivisa: () => { const p = lsj('wikivisa_asetukset'); return [['Vastausaika', ls('joma_aika_wikivisa', '30') + ' s'], ['Vaikeus', ['', 'Helppo', 'Normaali', 'Vaikea'][p.diff || 2] || 'Normaali'], ['Sabotaasi', p.sabo === false ? 'pois' : 'päällä']]; },
    ristinolla: () => { const p = lsj('ristinolla_asetukset'); return [['Siirtoaika', (p.v >= 2 && p.turn || 25) + ' s'], ['Veikkausaika', (p.v >= 2 && p.bet || 25) + ' s']]; },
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
  const last = ls(LAST);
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
  function select(i, focus) {
    const was = sel; sel = (i + cards.length) % cards.length;
    cards.forEach((c, j) => c.classList.toggle('sel', j === sel));
    const c = cards[sel];
    H.style.setProperty('--a', c.style.getPropertyValue('--a')); H.style.setProperty('--b', c.style.getPropertyValue('--b'));
    const g = $('bgGame'); g.classList.add('swap'); clearTimeout(select.t);
    select.t = setTimeout(() => { g.style.setProperty('--gimg', `url("${new URL(c.querySelector('.poster img').getAttribute('src').replace('.webp', '-sumea.webp'), location.href).href}")`); g.classList.remove('swap'); }, 260);
    panel(c, was !== sel); aim();
    if (focus === true) c.focus({ preventScroll: true });
    if (was !== sel) Sfx.tick();
  }
  let hoverT = 0;
  cards.forEach((c, i) => {
    c.addEventListener('mouseenter', () => { clearTimeout(hoverT); hoverT = setTimeout(() => { if (sel !== i) select(i); }, 70); });
    c.addEventListener('mouseleave', () => { clearTimeout(hoverT); c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); });
    c.addEventListener('focus', () => { if (sel !== i) select(i); });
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
    if (leaving) return; leaving = true;
    try { localStorage.setItem(LAST, c.getAttribute('href')); } catch {}
    Sfx.go(); c.classList.add('launch'); B.classList.add('leaving');
    setTimeout(() => { location.href = c.getAttribute('href'); }, still ? 0 : 380);
  }
  addEventListener('pageshow', e => { if (e.persisted) { leaving = false; B.classList.remove('leaving'); cards.forEach(c => c.classList.remove('launch')); } });

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target, typing = t.matches?.('input,select,textarea');
    if (!$('intro').hidden) { e.preventDefault(); Intro.skip(); return; } // intro peittää kaiken: Studion kanavakenttä voi olla jo fokuksessa sen alla
    if (e.key === 'Escape') return Studio.toggle(false);
    if (typing) return;
    if (/^[1-9]$/.test(e.key) && cards[+e.key - 1]) { e.preventDefault(); select(+e.key - 1); go(cards[sel]); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(sel - 1, true); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(sel + 1, true); }
    else if (e.key === 'Enter' && (t === B || t.classList?.contains('card'))) { e.preventDefault(); go(cards[sel]); }
    else if (e.key === 's' || e.key === 'S') { e.preventDefault(); Studio.toggle(); }
    else if (e.key === 'v' || e.key === 'V') { const w = Votes.leader(); if (w != null) { e.preventDefault(); select(w); go(cards[w]); } }
  });
  addEventListener('resize', () => aim());

  /* äänet: lyhyet syntetisoidut efektit, kulkevat yläpalkin äänenvoimakkuuden kautta */
  const Sfx = (() => {
    let ctx = null;
    const ac = () => { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx.state === 'running' ? ctx : null; } catch { return null; } };
    function tone(f, d, type = 'sine', v = .08, at = 0, f2) {
      const c = ac(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05);
    }
    let lt = 0;
    return {
      unlock: () => ac(),
      tick() { const n = performance.now(); if (n - lt < 60) return; lt = n; tone(1800, .05, 'triangle', .025); },
      go() { tone(220, .35, 'sawtooth', .05, 0, 880); tone(660, .25, 'triangle', .05, .06, 1320); },
      vote() { tone(1320, .08, 'sine', .03); },
      sting() { tone(55, 1.4, 'sine', .35, 0, 38); tone(110, .9, 'sawtooth', .06, 0, 70); [523, 659, 784, 1046].forEach((f, i) => tone(f, 1.2, 'triangle', .035, .25 + i * .06)); }
    };
  })();
  addEventListener('pointerdown', () => Sfx.unlock(), { once: true });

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
    function play() { el.hidden = false; B.classList.add('wait', 'boot'); Sfx.sting(); t = setTimeout(skip, 4200); }
    el.addEventListener('pointerdown', skip);
    let seen = false; try { seen = sessionStorage.getItem('joma_intro_nahty') === '1'; sessionStorage.setItem('joma_intro_nahty', '1'); } catch {}
    if (ls('joma_valikko_intro', '1') === '1' && !seen && !still) play(); else reveal(.05);
    return { skip, play };
  })();

  select(sel);
  requestAnimationFrame(aim);
  addEventListener('storage', () => panel(cards[sel]));
  return { cards, select, go: i => go(cards[i]), sel: () => sel, Sfx, drawCfg: () => panel(cards[sel]), esc, ls, Intro };
})();
