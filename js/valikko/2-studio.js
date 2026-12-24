/* JOMA ARENA – alkuvalikko, osa 2: Studio (kanava, chat-tilit, viive, valikon asetukset), chat-yhteys,
   LIVE-rivi, chatin pelin äänestys ja !juoma (Ilari 2026-12-19). Valikko ei jaa juomia. */
const Studio = (() => {
  const $ = id => document.getElementById(id), { esc, ls } = Areena;
  const el = $('studio'), inp = $('channel');
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  function toggle(on = el.hidden) {
    clearTimeout(toggle.t);
    if (!on && el.contains(document.activeElement)) document.activeElement.blur(); // muuten piilotettu kanavakenttä nielee näppäimet 1–7, nuolet ja Enterin
    el.hidden = !on; $('studioBtn').classList.toggle('on', on);
    if (on) toggle.t = setTimeout(() => { if (!inp.value && !el.hidden) inp.focus(); }, 50);
  }
  $('studioBtn').onclick = () => toggle(); $('studioX').onclick = () => toggle(false);
  document.addEventListener('pointerdown', e => {
    if (el.hidden || el.contains(e.target) || e.target.closest('#studioBtn,#live')) return;
    toggle(false);
    if (!e.target.closest('.arena')) return; // Studion sulkeva klikkaus ei saa samalla käynnistää korttia tai Pelaa-nappia
    const eat = ev => { ev.preventDefault(); ev.stopPropagation(); };
    addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 700);
  });

  /* pikanapit samassa järjestyksessä kuin peleissä */
  $('streamers').innerHTML = (JomaChat.STREAMERS || ['ilaris', 'omaquu', 'nirmo']).map(s => `<button type="button" class="stream" data-c="${esc(s)}">${esc(s)}</button>`).join('');
  $('streamers').onclick = e => { const b = e.target.closest('.stream'); if (!b) return; inp.value = b.dataset.c; inp.dispatchEvent(new Event('input')); Chat.connect(); };
  $('connectBtn').onclick = () => Chat.connect();
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); Chat.connect(); } });
  const markStream = ch => document.querySelectorAll('#streamers .stream').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === ch));

  /* striimin viive ja valikon asetukset */
  $('stDelay').value = ls('joma_viive', '8'); if (!$('stDelay').value) $('stDelay').value = '8';
  $('stDelay').onchange = () => { set('joma_viive', $('stDelay').value); Areena.drawCfg(); };
  $('stVote').checked = ls('joma_valikko_aanestys', '1') === '1';
  $('stVote').onchange = () => { set('joma_valikko_aanestys', $('stVote').checked ? '1' : '0'); Votes.enable($('stVote').checked); };
  $('stIntro').checked = ls('joma_valikko_intro', '1') === '1';
  $('stIntro').onchange = () => { set('joma_valikko_intro', $('stIntro').checked ? '1' : '0'); if ($('stIntro').checked) Areena.Intro.play(); };
  const rb = $('stReset'); let rbT = 0; rb.disabled = true; // ei kanavaa = ei nollattavaa; Chat.connect avaa napin
  rb.onclick = () => {
    if (!rb.classList.contains('sure')) { rb.classList.add('sure'); rb.textContent = 'Varmasti? Klikkaa uudelleen'; clearTimeout(rbT); rbT = setTimeout(() => { rb.classList.remove('sure'); rb.textContent = 'Nollaa illan tilastot'; }, 3500); return; }
    clearTimeout(rbT); rb.classList.remove('sure'); rb.textContent = 'Illan tilastot nollattu'; Halli.resetNight(); rbT = setTimeout(() => { rb.textContent = 'Nollaa illan tilastot'; }, 2500);
  };
  /* itsestään avautunut Studio väistyy, kun chat on yhdistetty: kortit, Pelaa-nappi ja näppäimet 1–7 ovat heti käytössä */
  let itse = false;
  function valmis() { if (!itse) return; itse = false; setTimeout(() => { if (!document.activeElement?.closest?.('.jomaTilit')) toggle(false); }, 900); }
  return { toggle, markStream, valmis, avaaItse() { itse = true; toggle(true); }, open: () => !el.hidden };
})();

/* ---------- chat: yhteys, LIVE-rivi, tervehdykset, !juoma ---------- */
const Chat = (() => {
  const $ = id => document.getElementById(id), { esc } = Areena;
  let ws = null, ch = '', key = '', tila = null, kaikki = false;
  const tilit = c => c + JSON.stringify(JomaChat.accounts(c));
  const seen = new Set(), PICK_T = new Map();
  const COLORS = ['#42f3ff', '#ff72be', '#aa83ff', '#ffc94a', '#5dffb0', '#ff9b5c', '#7fb2ff'];
  const color = u => { let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) | 0; return COLORS[Math.abs(h) % COLORS.length]; };
  function line(html, cls = '') {
    const t = $('ticker'), li = document.createElement('li'); li.className = cls; li.innerHTML = html;
    t.append(li); while (t.children.length > 6) t.firstChild.remove();
  }
  function state(text, mode) { // mode: 'on' | 'wait' | ''
    const l = $('live'); l.classList.toggle('on', mode === 'on'); l.classList.toggle('wait', mode === 'wait');
    $('lvState').textContent = text; Votes.kehote();
  }
  function avatar() {
    document.querySelector('.lv-av')?.remove();
    const src = ch === 'nirmo' ? 'nirmo/kasvo.webp' : ch === 'omaquu' ? 'omaquu/kuvat/omaquu-000.webp' : ''; // striimaajakohtaiset vain omalla kanavallaan
    if (!src) return; const im = document.createElement('img'); im.className = 'lv-av'; im.src = src; im.alt = '';
    document.querySelector('.lv-top').prepend(im);
  }
  function connect(name) {
    const v = JomaChat.parse ? JomaChat.parse(name ?? $('channel').value) : String(name ?? $('channel').value);
    const c = String((v && v.ch) || v || '').trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,25}$/.test(c)) { $('stStatus').textContent = 'Kirjoita kanavan nimi (esim. ilaris) tai valitse pikanapista.'; $('stStatus').className = 'st-status'; Studio.toggle(true); return; }
    if (ws && tilit(c) === key && kaikki) { $('channel').value = c; return naytaTila(); } // jo yhdistetty samoihin tileihin; jos jokin on poikki, Yhdistä yrittää heti uudelleen
    const uusi = c !== ch; ws?.close(); ch = c; kaikki = false; key = tilit(c); $('stReset').disabled = false; $('channel').value = c; JomaNav.setChannel(c); Studio.markStream(c);
    $('lvCh').textContent = '#' + c; avatar(); if (uusi) { seen.clear(); Votes.reset(); $('ticker').innerHTML = ''; } // saman kanavan tilien vaihto ei hävitä ääniä
    if (Object.values(JomaChat.accounts(c)).some(Boolean)) line(`Yhdistetään kanavaan <b>#${esc(c)}</b>…`, 'sys'); state('Yhdistetään', 'wait');
    ws = JomaChat.open(c, {
      chat: onChat,
      status: (text, ok, kaik) => {
        tila = [text, ok]; kaikki = !!kaik; naytaTila();
        if (ok) state('Live', 'on'); else if (Object.values(JomaChat.accounts(c)).some(Boolean)) state('Yhdistetään', 'wait'); else state('Ei yhdistetty', ''); // yhteys poikki: LIVE ei saa jäädä palamaan
      },
      joined: () => { state('Live', 'on'); Studio.valmis(); line(`Chat yhdistetty: <b>#${esc(c)}</b>. Areena on auki.`, 'sys'); },
      phase: () => 'lobby'
    });
    Halli.draw(c);
  }
  function naytaTila() { // Studion tilarivi: muutetut chat-tilit tulevat voimaan vasta Yhdistä-napista
    const uusi = ws && ch && tilit(ch) !== key, s = $('stStatus'); if (!tila) return;
    s.textContent = uusi ? 'Chat-tilit muuttuivat. Ota ne käyttöön painamalla Yhdistä.' : tila[0]; s.className = 'st-status' + (tila[1] && !uusi ? ' ok' : '');
  }
  JomaChat.onAccounts(naytaTila);
  function onChat(user, name, text, uid) {
    const raw = (JomaChat.clean ? JomaChat.clean(text) : String(text)).trim(); if (!raw) return;
    const nm = name || user;
    if (!seen.has(user)) { seen.add(user); if (user !== ch) line(`<b>${esc(nm)}</b> tuli areenalle`, 'hi'); }
    const dm = raw.match(/^!(?:drink|juoma)(?:\s+(.*))?$/i);
    if (dm) { JomaChat.ok?.('!juoma'); return drink(user, nm, (dm[1] || '').trim(), uid); }
    const v = Votes.chat(user, nm, raw);
    line(`<b style="--c:${color(user)}">${esc(nm)}</b> ${esc(raw.slice(0, 120))}${v != null ? `<span class="v" style="--vc:${Areena.cards[v].style.getPropertyValue('--a')}">${esc(Areena.cards[v].querySelector('h2').textContent)}</span>` : ''}`);
  }

  /* !juoma: sama tallennus kuin peleissä (juomapelit_v1 → kanava → picks, 16 h) */
  const KEY = 'juomapelit_v1';
  const db = () => JomaKausi.lue();
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
  function pop(html) { const d = document.createElement('div'); d.innerHTML = html; $('pop').append(d); setTimeout(() => d.remove(), 3600); while ($('pop').children.length > 3) $('pop').firstChild.remove(); }
  function drink(user, name, rest, uid) {
    const now = Date.now(); if (now - (PICK_T.get(user) || 0) < 1500) return; PICK_T.set(user, now);
    rest = rest.replace(/\s+/g, ' ').slice(0, 40);
    const d = db(), c = JomaKausi.kanava(d, ch); c.picks ??= {}; const k = uid || user;
    const mine = () => c.picks[k] || Object.values(c.picks).find(p => String(p?.u || '').toLowerCase() === user);
    if (!rest) { const p = mine(); return pop(p && now - (p.t || 0) < 16 * 3600e3 ? `${esc(name)}: juomasi on <b>${esc(p.d)}</b>` : `${esc(name)}: kirjoita <b>!juoma</b> ja juoman nimi, esim. !juoma lonkero`); }
    for (const [id, p] of Object.entries(c.picks)) if (id !== k && String(p?.u || '').toLowerCase() === user) delete c.picks[id];
    if (/^(?:pois|reset|auto)$/i.test(rest)) { delete c.picks[k]; save(d); Halli.draw(ch); return pop(`${esc(name)}: oma juoma poistettu, peli valitsee juoman`); }
    const m = globalThis.BiisiSeats?.matchDrink(rest); if (!m) return;
    c.picks[k] = { n: name, u: user, d: m.name.charAt(0).toUpperCase() + m.name.slice(1), id: m.id, file: m.file, t: now }; save(d);
    pop(`<img src="baari/${encodeURI(m.file)}.webp" alt="">${esc(name)}: <b>${esc(c.picks[k].d)}</b>${m.reason === 'fallback' ? ' · tuntematon juoma, saat vesilasin' : ''}`);
    line(`<b style="--c:${color(user)}">${esc(name)}</b> tilasi: ${esc(c.picks[k].d)}`, 'hi');
    Halli.draw(ch);
  }
  return { connect, channel: () => ch };
})();

/* ---------- chat äänestää seuraavan pelin: 1–7 tai pelin nimi, viimeisin ääni jää voimaan ---------- */
const Votes = (() => {
  const { cards } = Areena, deck = document.getElementById('deck'), btn = document.getElementById('voteGo');
  const NAMES = [/^(biisi|biisi[ -]?visa|musa|musavisa)$/, /^(wiki|wiki[ -]?visa)$/, /^(risti|risti[ -]?nolla|ruksi|megaruksi)$/, /^(laby|labyrintti|sokkelo)$/, /^(zoomi|zoomikuva|zoom)$/, /^(hinta|hinta oikein|hintaoikein)$/, /^(nirmo|nirmopelit|humala|humalazoom)$/];
  let on = Areena.ls('joma_valikko_aanestys', '1') === '1';
  const votes = new Map();
  function chat(user, name, raw) {
    if (!on) return null;
    const t = raw.toLowerCase().replace(/^!(peli|vote)\s*/, '').replace(/[\s.!]+$/, '');
    let i = /^[1-7]$/.test(t) ? +t - 1 : NAMES.findIndex(r => r.test(t));
    if (i < 0 || !cards[i]) return null;
    if (votes.get(user) === i) return i;
    votes.set(user, i); draw();
    const p = document.createElement('div'); p.className = 'vpop'; p.textContent = name; cards[i].append(p); setTimeout(() => p.remove(), 1900);
    return i;
  }
  function count() { const n = cards.map(() => 0); votes.forEach(i => n[i]++); return n; }
  function leaders() { if (!on || !votes.size) return []; const n = count(), m = Math.max(...n); return cards.map((_, i) => i).filter(i => m && n[i] === m); }
  const leader = () => leaders()[0] ?? null;
  function start() { const l = leaders(); if (!l.length) return; const w = l[Math.floor(Math.random() * l.length)]; Areena.select(w); Areena.go(w); } // tasatilanteessa peli arvotaan johtavista
  function kehote() { document.querySelector('.pick').textContent = on && document.getElementById('live').classList.contains('on') ? `Chat: äänestä peli 1–${cards.length}` : 'Valitse pelimuoto'; }
  function draw() {
    const n = count(), tot = votes.size, l = leaders(), w = l[0];
    deck.classList.toggle('voting', on && tot > 0);
    cards.forEach((c, i) => { c.querySelector('.votes b').textContent = n[i]; c.querySelector('.votes i').style.setProperty('--p', tot ? Math.round(n[i] / tot * 100) + '%' : '0%'); c.classList.toggle('lead', l.includes(i)); });
    btn.hidden = w == null;
    if (w != null) { btn.style.setProperty('--vc', cards[w].style.getPropertyValue('--a')); const nimi = i => cards[i].querySelector('h2').textContent;
      btn.querySelector('small').textContent = l.length > 1 ? 'Tasan · arvotaan' : 'Chatin valinta';
      btn.querySelector('b').textContent = l.length > 2 ? l.length + ' peliä' : l.length > 1 ? l.map(nimi).join(' / ') : nimi(w) + ' · ' + n[w] + (n[w] === 1 ? ' ääni' : ' ääntä'); btn.parentNode.style.setProperty('--vgw', btn.offsetWidth + 'px'); }
  }
  btn.innerHTML = '<span><small>Chatin valinta</small><b></b></span><kbd>V</kbd>';
  btn.onclick = start;
  return { chat, leader, start, kehote, reset() { votes.clear(); draw(); }, enable(v) { on = v; if (!v) votes.clear(); draw(); kehote(); } };
})();

/* käynnistys: muistettu kanava yhdistetään heti, muuten Studio auki */
/* DOMContentLoaded: 3-halli.js voi olla vielä latautumatta, kun tämä tiedosto ajetaan (setTimeout 0 ehti ennen sitä → Halli is not defined) */
((f) => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', f) : setTimeout(f, 0))(() => {
  const c = JomaNav.channel();
  if (c) Chat.connect(c); else { Studio.avaaItse(); Halli.draw(''); }
});
