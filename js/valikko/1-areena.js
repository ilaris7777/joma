/* JOMA ARENA – alkuvalikko, osa 1: kortit, näppäimet, tausta, avausintro (Ilari 2026-12-19).
   Valittu kortti levenee ja areenan valot vaihtuvat sen väriin. Kortti näyttää pelin tallennetut asetukset. */
const Areena = (() => {
  const $ = id => document.getElementById(id), H = document.documentElement;
  const cards = [...document.querySelectorAll('.card')], LAST = 'joma_viimeisin_peli';
  const ls = (k, d = '') => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
  const lsj = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  cards.forEach((c, i) => c.style.setProperty('--i', i));

  /* pelin tallennetut asetukset kortille */
  const CFG = {
    biisivisa: () => [['Vastausaika', ls('joma_aika_biisivisa', '30') + ' s'], ['Tila', ls('joma_bv_moodi') === 'esittaja' ? 'Vain esittäjä' : 'Biisi']],
    wikivisa: () => { const p = lsj('wikivisa_asetukset'); return [['Vastausaika', ls('joma_aika_wikivisa', '30') + ' s'], ['Vaikeus', ['', 'Helppo', 'Normaali', 'Vaikea'][p.diff || 2] || 'Normaali'], ['Sabotaasi', p.sabo === false ? 'pois' : 'päällä']]; },
    ristinolla: () => { const p = lsj('ristinolla_asetukset'); return [['Siirtoaika', (p.v >= 2 && p.turn || 25) + ' s'], ['Veikkausaika', (p.v >= 2 && p.bet || 25) + ' s']]; },
    labyrintti: () => [['Vastausaika', ls('joma_aika_labyrintti', '25') + ' s'], ['Kierroksia', '15']],
    zoomikuva: () => [['Aikaa', ls('joma_aika_zoomikuva', '40') + ' s'], ['Kuvia', ls('zoomikuva_kuvia', '10')], ['Aihe', { elaimet: 'Eläimet', ruoka: 'Ruoka ja juoma', esineet: 'Esineet', kulkuneuvot: 'Kulkuneuvot', nahtavyydet: 'Nähtävyydet', suomi: 'Suomi', kasvit: 'Kasvit ja sienet', liput: 'Liput', logot: 'Logot', julkkikset: 'Julkkikset' }[ls('zoomikuva_aihe')] || 'Sekoitus']],
    hinta: () => [['Vastausaika', ls('joma_aika_hinta', '20') + ' s'], ['Tuotteet', { alko: 'Alko', ruoka: 'Ruokakauppa', elektro: 'Elektroniikka', ikea: 'IKEA', steam: 'Steam-pelit', tori: 'Tori.fi', mix: 'Sekoitus', chat: 'Chat äänestää' }[ls('joma_hinta_moodi', 'mix')] || 'Sekoitus']]
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function drawCfg() {
    const viive = ls('joma_viive', '8');
    cards.forEach(c => { let rows = []; try { rows = CFG[c.dataset.g]?.() || []; } catch {}
      rows.push(['Viive', viive + ' s']);
      c.querySelector('.cfg').innerHTML = rows.map(([k, v]) => `<span>${esc(k)} <b>${esc(v)}</b></span>`).join(''); });
  }

  /* valinta */
  const last = ls(LAST);
  let sel = Math.max(0, cards.findIndex(c => c.getAttribute('href') === last));
  cards.forEach(c => { if (c.getAttribute('href') === last) c.querySelector('.last').hidden = false; });
  function setBg(c) {
    const st = H.style, img = c.querySelector('.poster img');
    st.setProperty('--a', c.style.getPropertyValue('--a')); st.setProperty('--b', c.style.getPropertyValue('--b'));
    const g = $('bgGame'); g.classList.add('swap');
    clearTimeout(setBg.t); setBg.t = setTimeout(() => { g.style.setProperty('--gimg', img ? `url("${img.currentSrc || img.src}")` : 'none'); g.classList.remove('swap'); }, 260);
  }
  function select(i, focus) {
    sel = (i + cards.length) % cards.length;
    cards.forEach((c, j) => c.classList.toggle('sel', j === sel));
    setBg(cards[sel]); if (focus) cards[sel].focus({ preventScroll: true });
    Sfx.tick();
  }
  let hoverT = 0;
  cards.forEach((c, i) => {
    c.addEventListener('mouseenter', () => { clearTimeout(hoverT); hoverT = setTimeout(() => { if (sel !== i) select(i); }, 90); });
    c.addEventListener('mouseleave', () => clearTimeout(hoverT));
    c.addEventListener('focus', () => { if (sel !== i) select(i); });
    c.addEventListener('click', e => { if (sel !== i && matchMedia('(hover:none)').matches) { e.preventDefault(); return select(i); } go(c, e); });
  });
  function go(c, e) {
    e?.preventDefault(); try { localStorage.setItem(LAST, c.getAttribute('href')); } catch {}
    Sfx.go(); document.body.classList.add('leaving'); c.classList.add('sel');
    setTimeout(() => { location.href = c.getAttribute('href'); }, 220);
  }

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target, typing = t.matches?.('input,select,textarea');
    if (e.key === 'Escape') { if (!$('intro').hidden) return Intro.skip(); return Studio.toggle(false); }
    if (typing) return;
    if (!$('intro').hidden) { e.preventDefault(); return Intro.skip(); }
    if (/^[1-9]$/.test(e.key) && cards[+e.key - 1]) { e.preventDefault(); select(+e.key - 1); go(cards[sel]); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(sel - 1, true); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(sel + 1, true); }
    else if (e.key === 'Enter' && (t === document.body || t.classList?.contains('card'))) { e.preventDefault(); go(cards[sel]); }
    else if (e.key === 's' || e.key === 'S') { e.preventDefault(); Studio.toggle(); }
    else if (e.key === 'v' || e.key === 'V') { const w = Votes.leader(); if (w != null) { e.preventDefault(); select(w); go(cards[w]); } }
  });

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

  /* avausintro: kerran istunnossa, ohitetaan millä tahansa painalluksella */
  const Intro = (() => {
    const el = $('intro'); let t = 0;
    function skip() { if (el.hidden || el.classList.contains('out')) return; clearTimeout(t); el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 600); }
    function play() { el.hidden = false; Sfx.sting(); t = setTimeout(skip, 2600); }
    el.addEventListener('pointerdown', skip);
    let seen = false; try { seen = sessionStorage.getItem('joma_intro_nahty') === '1'; sessionStorage.setItem('joma_intro_nahty', '1'); } catch {}
    if (ls('joma_valikko_intro', '1') === '1' && !seen && !matchMedia('(prefers-reduced-motion:reduce)').matches) play();
    return { skip, play };
  })();

  drawCfg(); select(sel);
  addEventListener('storage', drawCfg);
  return { cards, select, go: i => go(cards[i]), sel: () => sel, Sfx, drawCfg, esc, ls, Intro };
})();
