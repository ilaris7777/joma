/* ---------- Nirmo AI -juontaja (Nirmo-Baaripoyta-paketti, Ilari 18.12.) ----------
   Kultamaskinen pukki yläkulmassa: peliselostus ja baaripöydän nimikuittaukset valmiista repliikeistä (ei kielimallia).
   Ääni: paikallinen Piper-palvelu (nirmo/puhe/nirmo_puhe.py, 127.0.0.1:8643). Ilman sitä vain paketin ääninäytteet tai pelkkä teksti.
   Ei koskaan puhetta arvattavan biisin tai äänestyksen päälle. Yksi puhejono pelille. */
const Nirmo = (() => {
  const DATA = /*NIRMO_LINES*/null, LINES = DATA.lines, WAV = DATA.wav;
  const TTS = 'http://127.0.0.1:8643';
  const QUIET = new Set(['countdown', 'listen', 'fade', 'pre', 'vote', 'grace', 'gvote']);
  const TABLE = new Set(['named', 'solo', 'general', 'group']);
  const BAG_KEY = 'nirmo_pussit', NONAME_KEY = 'nirmo_einimea', GAP = 6000;
  const BADW = /(vittu|perkel|saatan|helvet|paska|huora|homo|neek|nig+|fag|fuck|shit|cunt|bitch|kyrp|mulk|pillu|kikkel|natsi|nazi|hitler|porn|sex)/i;
  const GL = (() => { const PINNAT = ['nirmo/tausta.webp', 'nirmo/pukki.webp']; /*NIRMO_GL*/ return landscape; })();
  let ui = null, cur = null, queue = [], epoch = 0, lastEnd = 0, voice = null, voiceAt = 0, warned = false;
  let actx = null, gain = null, an = null, abuf = null, scene = null, out = null, rafH = 0, clock = 0, level = 0, hideT = 0;
  const G = { streak: 0, said: new Set(), last: new Map(), round: 0, samples: new Set(), lastRes: -9 };
  const noName = new Set((() => { try { return JSON.parse(localStorage.getItem(NONAME_KEY) || '[]').map(k => String(k).toLowerCase()); } catch { return []; } })());
  const named = p => ![p.id, p.u].some(k => k != null && noName.has(String(k).toLowerCase())); // !nimi pois -esto, kirjainkoosta riippumatta
  const inGame = () => !$('game').classList.contains('hidden');
  const active = () => !PREFS.nirmoOff && (!!PREFS.nirmoPick || S.joined === 'nirmo');
  const canSpeak = () => active() && inGame() && !QUIET.has(S.phase) && PREFS.nirmoTalk !== false;

  /* repliikit: sekoitettu pussi per tyyppi, muistetaan selaimessa, joten sama lause tulee vasta kun kaikki on käytetty */
  function draw(cat, ok = () => true) {
    const L = LINES[cat]; if (!L?.length) return null;
    let bags = {}; try { bags = JSON.parse(localStorage.getItem(BAG_KEY)) || {}; } catch {}
    let bag = (bags[cat] || []).filter(i => i < L.length);
    if (!bag.some(i => ok(L[i]))) bag = shuffle(L.map((_, i) => i));
    const j = bag.findIndex(i => ok(L[i])); if (j < 0) return null;
    const s = L[bag.splice(j, 1)[0]]; bags[cat] = bag; try { localStorage.setItem(BAG_KEY, JSON.stringify(bags)); } catch {}
    return s;
  }
  const sampleOnly = () => voice === false && !PREFS.nirmoMute;
  function line(cat, name) { // ilman puhepalvelua käytetään valmista ääninäytettä, jos sitä ei ole vielä kuultu tässä pelissä
    const fit = s => !name || s.length - 6 + name.length <= 128;
    const smp = sampleOnly() && LINES[cat].find(s => WAV[s] && fit(s) && !G.samples.has(s));
    if (smp) G.samples.add(smp);
    const s = smp || draw(cat, s => fit(s) && !(sampleOnly() && WAV[s]));
    return s && (name ? s.replace('{nimi}', name) : s);
  }
  function speechName(n) { // vain siisti, lausuttava nimimerkki: Pekka_92 -> Pekka, TuopinTeemu -> Tuopin Teemu
    if (!n || BADW.test(n)) return null;
    const s = String(n).replace(/[_.]+/g, ' ').replace(/\d+/g, ' ').replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').replace(/\s+/g, ' ').trim();
    return /^\p{L}[\p{L}\d -]{0,20}$/u.test(s) && !BADW.test(s) && s.split(' ').some(w => w.length >= 3) ? s.replace(/(^|\s)(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase()) : null; // hevi heikki -> Hevi Heikki
  }

  /* käyttöliittymä */
  function build() {
    if (ui) return ui;
    ui = document.createElement('div'); ui.id = 'nirmo'; ui.hidden = true; ui.dataset.side = 'right';
    ui.innerHTML = '<div class="nm-face"><img src="nirmo/kasvo.webp" alt=""><canvas width="320" height="180" aria-hidden="true"></canvas></div>'
      + '<div class="nm-voice"><b><i class="nm-led"></i>Nirmo AI</b><span class="nm-say"></span></div>'
      + '<button type="button" class="nm-mute" title="Mykistä Nirmo (M)" aria-label="Mykistä Nirmo"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="spk" d="M4 9h4l5-4v14l-5-4H4z"/><path class="on" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/><path class="off" d="M16 9l6 6M22 9l-6 6"/></svg></button>';
    document.body.append(ui);
    ui.querySelector('.nm-mute').onclick = () => mute(!PREFS.nirmoMute);
    syncMute();
    const cv = ui.querySelector('canvas');
    try { out = cv.getContext('2d', { alpha: false }); GL(cv).then(f => { scene = f; ui.classList.add('gl'); loop(); }).catch(() => {}); } catch {}
    return ui;
  }
  function syncMute() { if (!ui) return; const m = !!PREFS.nirmoMute; ui.classList.toggle('muted', m); const b = ui.querySelector('.nm-mute'); b.setAttribute('aria-pressed', m); b.title = m ? 'Nirmon ääni on mykistetty – paina palauttaaksesi (M)' : 'Mykistä Nirmo (M)'; b.setAttribute('aria-label', m ? 'Palauta Nirmon ääni' : 'Mykistä Nirmo'); }
  function mute(m) { PREFS.nirmoMute = !!m; savePrefs(); syncMute(); if (m && cur?.src) { try { cur.src.onended = null; cur.src.stop(); } catch {} cur.src = null; cur.timer = setTimeout(() => finish(epoch), 2500); } const c = $('nMute'); if (c) c.checked = !!m; }
  function place() {
    if (!ui || ui.hidden) return;
    let side = PREFS.nirmoSide || 'auto';
    if (side === 'auto') side = Bar.visible() ? 'left' : !$('ov').classList.contains('hidden') ? 'right' : 'mid';
    ui.dataset.side = side;
    // kapeammilla näytöillä hahmo pidetään kapeana otsikoiden vieressä; baaripöydässä (video oikealla) otsikko siirtyy hahmon ja videon väliin
    const inBar = Bar.visible(), cap = innerWidth < 1700 && (inBar || !$('ov').classList.contains('hidden')), st = cap && innerWidth <= 1100;
    ui.classList.toggle('cap', cap); ui.classList.toggle('stack', st); document.body.classList.toggle('nm-bar', cap && inBar && side === 'left');
    if (cap) document.body.style.setProperty('--nmw', st ? '214px' : '380px');
    if (side === 'mid') { const m = $('media')?.getBoundingClientRect(); const x = m && m.width > 200 ? Math.max(12, m.right - ui.offsetWidth - 16) : innerWidth - ui.offsetWidth - 16; ui.style.left = Math.round(x) + 'px'; }
    else ui.style.left = '';
  }
  function loop() { cancelAnimationFrame(rafH); rafH = requestAnimationFrame(frame); }
  function frame(now) {
    rafH = 0; if (!scene || !ui || ui.hidden || document.hidden) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (now - clock > 40) {
      let lv = 0;
      if (an && cur?.src) { an.getFloatTimeDomainData(abuf); let s = 0; for (let i = 0; i < abuf.length; i++) s += abuf[i] * abuf[i]; lv = Math.min(1, Math.sqrt(s / abuf.length) * 5); }
      else if (cur && !cur.src) lv = .25 + .25 * Math.sin(now / 90); // tekstirepliikki: kevyt nyökkäily
      level += (lv - level) * .45;
      const read = cur ? Math.max(0, 1 - (now - cur.t0) / 650) : 0;
      try { out.drawImage(scene(calm ? 1 : now / 1000, { read: calm ? 0 : read, level: calm ? 0 : level }), 0, 0); } catch { scene = null; ui.classList.remove('gl'); return; }
      clock = now;
    }
    if (!calm || cur) rafH = requestAnimationFrame(frame);
  }
  function bubble(text) { if (!ui) return; clearTimeout(hideT); ui.querySelector('.nm-say').textContent = text; ui.classList.add('talk', 'speaking'); place(); }
  function unbubble(ms = 1400) { if (!ui) return; ui.classList.remove('speaking'); clearTimeout(hideT); hideT = setTimeout(() => { ui.classList.remove('talk'); place(); }, ms); }
  function hl(u, on) { document.querySelectorAll('#bar .pub-seat.nirmo-hl').forEach(li => li.classList.remove('nirmo-hl')); if (on && u) [...document.querySelectorAll('#bar .pub-seat')].find(li => li.dataset.u === u)?.classList.add('nirmo-hl'); }
  const seatVisible = u => Bar.visible() && Bar.current().some(p => p.u === u);

  /* ääni */
  function unlock() {
    try {
      actx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (!gain) { gain = actx.createGain(); an = actx.createAnalyser(); an.fftSize = 1024; abuf = new Float32Array(an.fftSize); gain.connect(an); an.connect(actx.destination); }
      gain.gain.value = (PREFS.nirmoVol ?? 85) / 100; if (actx.state === 'suspended') actx.resume();
    } catch {}
  }
  async function check(force) { // onko puhepalvelu käynnissä
    if (!force && voice !== null && Date.now() - voiceAt < 60000) return voice;
    voiceAt = Date.now();
    try { const r = await fetch(TTS + '/tila', { signal: AbortSignal.timeout(2500) }); voice = r.ok; } catch { voice = false; }
    const st = $('nStat'); if (st) st.textContent = voice ? 'Ääni: Nirmon miesääni (Piper) on käytössä ✓' : 'Ääni: puhepalvelu ei ole käynnissä. Nirmo käyttää valmiita ääninäytteitä ja näyttää muut repliikit tekstinä. Asenna ääni kerran: nirmo/puhe/Asenna-aani.bat';
    return voice;
  }
  const spoken = s => { const t = s.replace(/!juoma\b/g, 'huutomerkki juoma'); return t.length <= 130 ? t : s; };
  async function audioFor(text) {
    if (PREFS.nirmoMute || !actx) return null;
    if (voice !== false) {
      try {
        const r = await fetch(TTS + '/puhu', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: spoken(text), signal: AbortSignal.timeout(9000) });
        if (r.ok) { voice = true; return await actx.decodeAudioData(await r.arrayBuffer()); }
        if (r.status >= 500) throw 0;
      } catch { voice = false; voiceAt = Date.now(); }
    }
    if (WAV[text]) { try { const r = await fetch('nirmo/aani/' + WAV[text] + '.ogg'); return await actx.decodeAudioData(await r.arrayBuffer()); } catch {} }
    if (!warned && !PREFS.nirmoMute) { warned = true; check(true); }
    return null;
  }

  /* puhejono: pelin julkiset tapahtumat ja pöytäkuittaukset; vanhentuneet hylätään */
  function want(it) {
    if (!active() || PREFS.nirmoTalk === false || !it.text) return false;
    it.at = Date.now(); it.ttl ??= 15000; it.prio ??= 1;
    if (TABLE.has(it.cat)) queue = queue.filter(q => !TABLE.has(q.cat)); // vain uusin pöytä
    queue.push(it); queue.sort((a, b) => b.prio - a.prio || a.at - b.at); queue.length = Math.min(queue.length, 3);
    pump(); return true;
  }
  function pump() {
    if (cur || !canSpeak() || !queue.length) return;
    queue = queue.filter(q => Date.now() - q.at < q.ttl && (!q.u || seatVisible(q.u)) && (!TABLE.has(q.cat) || Bar.visible()));
    if (!queue.length) return;
    const gap = queue[0].prio >= 3 ? 1200 : GAP; if (Date.now() - lastEnd < gap) return;
    speak(queue.shift());
  }
  async function speak(it) {
    const my = ++epoch; cur = it; it.t0 = performance.now(); build(); bubble(it.text); hl(it.u, true); loop();
    const buf = await audioFor(it.text);
    if (my !== epoch) return;
    if (!canSpeak() || (it.u && !seatVisible(it.u)) || (TABLE.has(it.cat) && !Bar.visible())) return finish(my);
    it.t0 = performance.now();
    if (buf && actx) {
      try { const src = actx.createBufferSource(); src.buffer = buf; src.connect(gain); gain.gain.value = (PREFS.nirmoVol ?? 85) / 100; src.onended = () => finish(my); it.src = src; src.start(); loop(); return; } catch {}
    }
    it.timer = setTimeout(() => finish(my), 1600 + it.text.length * 60);
  }
  function finish(my) {
    if (my !== epoch || !cur) return;
    clearTimeout(cur.timer); cur = null; hl(null); unbubble(); lastEnd = Date.now(); setTimeout(pump, 1300);
  }
  function halt(clear = true) {
    epoch++; if (cur) { clearTimeout(cur.timer); try { if (cur.src) { cur.src.onended = null; cur.src.stop(); } } catch {} cur = null; lastEnd = Date.now(); }
    hl(null); unbubble(200); if (clear) queue = [];
  }

  /* tila: näkyvyys, paikka, suojatut vaiheet */
  setInterval(() => {
    const show = active() && inGame();
    if (show) build();
    if (ui && ui.hidden === show) { ui.hidden = !show; if (show) { loop(); check(); } }
    if (!show) { document.body.classList.remove('nm-bar'); if (cur || queue.length) halt(); return; }
    if (cur && (QUIET.has(S.phase) || PREFS.nirmoTalk === false)) halt();
    if (cur && TABLE.has(cur.cat) && !Bar.visible()) halt(false);
    if (cur?.u && seatVisible(cur.u) && !document.querySelector('#bar .pub-seat.nirmo-hl')) hl(cur.u, true); // sivun vaihto rakensi paikat uudelleen
    place(); pump();
  }, 250);
  addEventListener('resize', () => place());
  addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !e.target.matches('input,select,textarea') && !document.querySelector('dialog[open]') && active() && inGame()) mute(!PREFS.nirmoMute); });

  /* pelin tapahtumat */
  function gameStart() { halt(); G.streak = 0; G.said = new Set(); G.round = 0; G.samples = new Set(); G.lastRes = -9; unlock(); check(true); if (active()) want({ cat: 'welcome', text: line('welcome'), prio: 2, ttl: 70000 }); }
  function tip() { if (active()) want({ cat: 'drinkTip', text: line('drinkTip'), prio: 1, ttl: 30000 }); }
  function newPlayers(names) {
    if (!active() || PREFS.nirmoNames === false) return;
    const n = names.map(speechName).find(Boolean); if (n) want({ cat: 'newPlayer', text: line('newPlayer', n), prio: 1, ttl: 40000 });
  }
  function result() { // julkinen tulos paljastuksen jälkeen: kaikki oikein, kukaan ei oikein, yhden äänen ero tai kolmen putki
    if (!active()) return;
    const votes = [...S.votes.values()]; if (!votes.length) return;
    const c = [0, 0, 0]; votes.forEach(v => c[v.i]++);
    const right = c[S.correct], top = Math.max(...c), sorted = [...c].sort((a, b) => b - a);
    G.streak = c[S.correct] === top && c.filter(x => x === top).length === 1 ? G.streak + 1 : 0;
    let cat = null;
    if (right === votes.length) cat = 'all';
    else if (!right) cat = 'none';
    else if (G.streak === 3) cat = 'streak';
    else if (votes.length >= 4 && sorted[1] > 0 && sorted[0] - sorted[1] === 1 && right >= sorted[1] && S.qi - G.lastRes > 1) cat = 'close'; // oikea kärkikaksikossa, ei joka kierros
    if (cat) { G.lastRes = S.qi; want({ cat, text: line(cat), prio: 2, ttl: 9000 }); }
  }
  function table() { // uusi pöytäsivu näkyviin: yksi kuittaus per pöytä, mieluiten nimellä yhdelle väärin vastanneelle
    if (!active() || !Bar.visible() || Bar.isPreview()) return;
    const key = S.qi + ':' + Bar.page(); if (G.said.has(key)) return; G.said.add(key);
    if (cur && TABLE.has(cur.cat)) halt(false);
    G.round++;
    const wrong = new Set((S.drinkers?.wrong || []).map(w => w.u)), seats = Bar.current().filter(p => !p.host && wrong.has(p.u));
    if (!seats.length) return;
    let it = null;
    if (PREFS.nirmoNames !== false) {
      const c = seats.map(p => ({ p, n: named(p) && speechName(p.name), at: G.last.get(p.u) ?? -99 }))
        .filter(x => x.n && G.round - x.at > 2).sort((a, b) => a.at - b.at || Math.random() - .5)[0];
      if (c) { G.last.set(c.p.u, G.round); it = { cat: 'named', text: line('named', c.n), u: c.p.u }; }
    }
    if (!it) { const cat = seats.length === 1 ? 'solo' : seats.length >= 4 ? 'group' : 'general'; it = { cat, text: line(cat) }; }
    want(Object.assign(it, { prio: 3, ttl: Math.max(5000, (PREFS.tSecs || 8) * 1000) }));
  }
  function finishGame() { if (active()) { halt(); want({ cat: 'finish', text: line('finish'), prio: 2, ttl: 40000 }); } }
  function nameOpt(id, off) { const k = String(id).toLowerCase(); off ? noName.add(k) : noName.delete(k); try { localStorage.setItem(NONAME_KEY, JSON.stringify([...noName].slice(-500))); } catch {} }
  function hello() { unlock(); if (!actx) return; fetch('nirmo/aani/terve.ogg').then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)).then(buf => { if (PREFS.nirmoMute) return; const s = actx.createBufferSource(); s.buffer = buf; s.connect(gain); s.start(); }).catch(() => {}); }

  /* alkuvalikon valinta, asetukset ja chatin ohje */
  function setupUi() {
    const fc = document.querySelector('.fcards'); if (!fc || $('nirmoCard')) return;
    const b = document.createElement('button'); b.className = 'info nirmo'; b.id = 'nirmoCard'; b.type = 'button';
    b.innerHTML = '<img src="nirmo/kasvo.webp" alt=""><span><small>Suomeksi puhuva AI-juontaja</small><b>Nirmo <em id="nirmoState"></em></b></span><i class="nsw" aria-hidden="true"></i>';
    fc.append(b);
    b.onclick = () => { PREFS.nirmoPick = !PREFS.nirmoPick; if (PREFS.nirmoPick) PREFS.nirmoOff = false; savePrefs(); sync(); if (active()) { hello(); check(true); } };
    const help = document.querySelector('.chathelp');
    if (help) { const r = document.createElement('div'); r.className = 'ch-r nm-help'; r.innerHTML = '<code>!nimi pois</code><span>Nirmo ei sano nimeäsi baaripöydässä (!nimi päälle palauttaa)</span>'; help.append(r); }
    const done = $('setDone');
    if (done) {
      const box = document.createElement('div'); box.className = 'pcol pnirmo';
      box.innerHTML = '<h3><img src="nirmo/kasvo.webp" alt="">Nirmo AI</h3><div class="ngrid">'
        + '<label>Nirmo mukana <input type="checkbox" id="nPick" role="switch"></label>'
        + '<label>Nirmo pois (myös kanavalla #nirmo) <input type="checkbox" id="nOff" role="switch"></label>'
        + '<label>Peliselostus <input type="checkbox" id="nTalk" role="switch"></label>'
        + '<label>Kuittaukset nimellä <input type="checkbox" id="nNames" role="switch"></label>'
        + '<label>Mykistä ääni (M) <input type="checkbox" id="nMute" role="switch"></label>'
        + '<label>Hahmon paikka <select id="nSide"><option value="auto">Automaattinen</option><option value="left">Ylävasen</option><option value="right">Yläoikea</option></select></label>'
        + '<label>Äänenvoimakkuus <input type="range" id="nVol" min="0" max="100" step="5"></label>'
        + '</div><p class="mute" id="nStat">Ääni: tarkistetaan…</p><button type="button" id="nTest">Kokeile Nirmon ääntä</button>';
      done.before(box);
      const P = { nPick: 'nirmoPick', nOff: 'nirmoOff', nTalk: 'nirmoTalk', nNames: 'nirmoNames', nMute: 'nirmoMute', nSide: 'nirmoSide', nVol: 'nirmoVol' };
      const def = { nirmoTalk: true, nirmoNames: true, nirmoSide: 'auto', nirmoVol: 85 };
      for (const [id, k] of Object.entries(P)) {
        const el = $(id), v = PREFS[k] ?? def[k];
        if (el.type === 'checkbox') el.checked = !!v; else el.value = String(v);
        el.addEventListener(el.type === 'range' ? 'input' : 'change', () => { PREFS[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; savePrefs(); if (k === 'nirmoVol' && gain) gain.gain.value = PREFS.nirmoVol / 100; if (k === 'nirmoMute') syncMute(); sync(); if ((k === 'nirmoPick' || k === 'nirmoOff') && active()) check(true); });
      }
      $('nTest').onclick = async () => { unlock(); const ok = await check(true); const s = ok ? line('welcome') : LINES.hello[0]; const buf = await audioFor(s); if (buf && !PREFS.nirmoMute) { const src = actx.createBufferSource(); src.buffer = buf; src.connect(gain); src.start(); } $('nStat').textContent = (ok ? 'Ääni toimii ✓ ' : 'Puhepalvelu ei käynnissä – soitettiin ääninäyte. ') + '“' + s + '”'; };
      $('setBtn').addEventListener('click', () => { for (const [id, k] of Object.entries(P)) { const el = $(id), v = PREFS[k] ?? def[k]; if (el.type === 'checkbox') el.checked = !!v; else el.value = String(v); } if (active()) check(true); else $('nStat').textContent = 'Ääni tarkistetaan, kun Nirmo on mukana.'; });
    }
    sync();
  }
  function sync() {
    const b = $('nirmoCard'); if (!b) return; const on = active();
    b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
    $('nirmoState').textContent = PREFS.nirmoOff ? '· pois' : on ? (S.joined === 'nirmo' && !PREFS.nirmoPick ? '· mukana (#nirmo)' : '· mukana') : '';
    document.querySelectorAll('.nm-help').forEach(r => r.hidden = !on);
    const p = $('nPick'); if (p) p.checked = !!PREFS.nirmoPick;
  }
  setupUi(); setInterval(sync, 1000);
  return { active, gameStart, tip, newPlayers, result, table, finishGame, nameOpt, halt, mute, unlock, speechName, check, sync,
    _q: () => ({ cur: cur && { cat: cur.cat, text: cur.text, u: cur.u, audio: !!cur.src }, queue: queue.map(q => q.cat), voice, streak: G.streak }) };
})();
