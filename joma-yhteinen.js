/* Joma: yhteinen alkuvalikkonappi kaikkiin peleihin + kanava muistiin pelien välillä (Ilari 2026-12-18).
   Juomat, juomavalinnat (!juoma) ja tilastot ovat jo yhteisessä localStorage-avaimessa juomapelit_v1 kanavittain,
   joten kun sama kanava jatkuu pelistä toiseen, pelaajien juomat pysyvät muistissa.
   Peli voi kertoa, onko peli kesken: JomaNav.busy = () => true/false → valikkonappi kysyy varmistuksen. */
(() => {
  const CK = 'joma_kanava', TTL = 16 * 3600e3; // sama 16 h kuin juomavalinnoilla
  const channel = () => { try { const o = JSON.parse(localStorage.getItem(CK) || 'null'); return o && o.c && Date.now() - o.t < TTL ? String(o.c) : ''; } catch { return ''; } };
  const setChannel = c => { try { c = String(c || '').trim().toLowerCase(); if (c && /^[a-z0-9_-]{2,25}$/.test(c)) localStorage.setItem(CK, JSON.stringify({ c, t: Date.now() })); } catch {} };
  const TEST = /[?&]testi\b/.test(location.search);
  const nav = { channel, setChannel, busy: null, test: TEST };
  window.JomaNav = nav;

  const css = `
#jomaMenu{position:fixed;top:7px;left:12px;z-index:2147483000;display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 12px 0 10px;border-radius:999px;
  background:rgba(8,12,24,.78);border:1px solid rgba(255,255,255,.18);color:#eef4ff;font:800 13px/1 Inter,system-ui,sans-serif;letter-spacing:.01em;text-decoration:none;
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 20px rgba(0,0,0,.45);cursor:pointer;transition:background .15s,border-color .15s,transform .15s;user-select:none}
#jomaMenu:hover,#jomaMenu:focus-visible{background:rgba(20,30,52,.92);border-color:#42f3ff;outline:none;transform:translateY(-1px)}
#jomaMenu svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
#jomaMenu.sure,[data-joma-menu].sure{background:#ffcf4a!important;border-color:#ffcf4a!important;color:#111!important}
body:has(#setup:not(.hidden)) #jomaMenu{display:none} /* genrevalikossa Valikko on jo yläpalkissa */
@media print{#jomaMenu{display:none}}`;
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>';

  function arm(a) { // kesken olevan pelin aikana ensimmäinen klikkaus kysyy varmistuksen
    a.addEventListener('click', e => {
      let busy = false; try { busy = !!nav.busy?.(); } catch {}
      if (!busy || a.classList.contains('sure')) return;
      e.preventDefault();
      const t = a.querySelector('span') || a, old = t.textContent;
      a.classList.add('sure'); t.textContent = 'Peli kesken – klikkaa uudelleen';
      clearTimeout(a.__jt); a.__jt = setTimeout(() => { a.classList.remove('sure'); t.textContent = old; }, 3500);
    });
  }
  function mount() {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    document.querySelectorAll('[data-joma-menu]').forEach(arm); // pelin oma yläpalkki (Ristinolla, Megaruksi)
    if (!document.querySelector('[data-joma-menu]') && !/(^|\/)(index\.html)?$/i.test(location.pathname)) {
      const a = document.createElement('a'); a.id = 'jomaMenu'; a.href = 'index.html'; a.title = 'Alkuvalikkoon: vaihda peliä (juomat pysyvät muistissa)';
      a.innerHTML = ICON + '<span>Valikko</span>'; document.body.append(a); arm(a);
    }
    document.querySelectorAll('.jgames a[href="index.html"]').forEach(arm);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();

/* Joma: chat Twitchistä, Kickistä tai molemmista (Ilari 2026-12-18). Sama kanavanimi molemmissa (ilaris, omaquu, nirmo).
   JomaChat.open(kanava, { chat(user, name, text, uid), status(teksti, ok), joined() }) → { close(), onclose }
   Kick: kanavan chatroom-id haetaan kick.com/api/v2/channels/<nimi>, viestit tulevat Pusherin kautta (julkinen, ei kirjautumista).
   Jos Kick vaihtaa Pusher-avaimen, päivitä KICK_KEY (löytyy POST web.kick.com/api/v1/realtime/channels/<id>/chat/connection, provider pusher). */
(() => {
  const PK = 'joma_alusta', KICK_KEY = '34bf7a0ff419a2a775b9', KICK_CLUSTER = 'us2';
  const KICK_ROOMS = { ilaris: 25416821, omaquu: 605983, nirmo: 5760873 }; // varalla, jos kick.com-haku ei onnistu
  const LABEL = { twitch: 'Twitch', kick: 'Kick', both: 'Twitch + Kick' };
  const platform = () => { try { const p = localStorage.getItem(PK); return LABEL[p] ? p : 'twitch'; } catch { return 'twitch'; } };
  const listeners = new Set();
  const setPlatform = p => { if (!LABEL[p]) return; try { localStorage.setItem(PK, p); } catch {} listeners.forEach(f => { try { f(p); } catch {} }); };
  function parse(v) {
    v = String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^(www\.|m\.)/, '');
    let m = v.match(/^kick\.com\/([^/?#\s]+)/);
    if (m) { if (platform() === 'twitch') setPlatform('kick'); v = m[1]; }
    else if ((m = v.match(/^twitch\.tv\/([^/?#\s]+)/))) { if (platform() === 'kick') setPlatform('twitch'); v = m[1]; }
    return v.replace(/^[#@]/, '').replace(/[^a-z0-9_-].*$/, '');
  }

  function twitch(ch, h) {
    let ws, retry, stop = false;
    const go = () => {
      ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
      ws.onopen = () => { ws.send('CAP REQ :twitch.tv/tags'); ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + ch.replace(/-/g, '_')); };
      ws.onmessage = e => e.data.split('\r\n').forEach(line => {
        if (!line) return;
        if (line.startsWith('PING')) return ws.send('PONG :tmi.twitch.tv');
        if (/ 366 /.test(line)) return h.ok();
        const m = line.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/);
        if (!m) return;
        const tags = Object.fromEntries((m[1] || '').split(';').map(t => t.split('=')));
        h.chat(m[2].toLowerCase(), (tags['display-name'] || '').replace(/\\s/g, ' ') || m[2], m[3], /^\d+$/.test(tags['user-id'] || '') ? tags['user-id'] : '');
      });
      ws.onclose = () => { if (stop) return; h.lost('yhdistetään uudelleen…'); retry = setTimeout(go, 3000); };
    };
    go();
    return () => { stop = true; clearTimeout(retry); if (ws) { ws.onclose = null; try { ws.close(); } catch {} } };
  }

  async function kickRoom(ch) {
    const ck = 'joma_kick_' + ch;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch('https://kick.com/api/v2/channels/' + encodeURIComponent(ch), { signal: ctl.signal }); clearTimeout(t);
      if (r.status === 404) return null;
      const j = await r.json(), id = j?.chatroom?.id;
      if (id) { try { localStorage.setItem(ck, String(id)); } catch {} return { id, owner: String(j?.user_id || '') }; }
    } catch {}
    const c = KICK_ROOMS[ch] || +(localStorage.getItem(ck) || 0);
    return c ? { id: c, owner: '' } : undefined;
  }
  function kick(ch, h) {
    let ws, retry, stop = false;
    const later = (f, ms) => { if (!stop) retry = setTimeout(f, ms); };
    const go = async () => {
      const room = await kickRoom(ch);
      if (stop) return;
      if (room === null) { h.lost('kanavaa ei löydy Kickistä'); return later(go, 30000); }
      if (!room) { h.lost('kick.com ei vastaa, yritetään uudelleen…'); return later(go, 8000); }
      ws = new WebSocket(`wss://ws-${KICK_CLUSTER}.pusher.com/app/${KICK_KEY}?protocol=7&client=js&version=8.4.0&flash=false`);
      ws.onmessage = e => {
        let o; try { o = JSON.parse(e.data); } catch { return; }
        if (o.event === 'pusher:connection_established') return ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel: `chatrooms.${room.id}.v2` } }));
        if (o.event === 'pusher:ping') return ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
        if (o.event === 'pusher_internal:subscription_succeeded') return h.ok();
        if (o.event === 'pusher:error') { const c = o.data?.code; if (c >= 4000 && c < 4100) h.lost('Kick-yhteys hylättiin (' + c + ')'); return; }
        if (o.event !== 'App\\Events\\ChatMessageEvent') return;
        let d; try { d = typeof o.data === 'string' ? JSON.parse(o.data) : o.data; } catch { return; }
        if (!d || !d.sender || (d.type && d.type !== 'message' && d.type !== 'reply')) return;
        const s = d.sender, badges = s.identity?.badges || [];
        const owner = badges.some(b => b.type === 'broadcaster') || (room.owner && String(s.id) === room.owner) || String(s.slug || '').toLowerCase() === ch;
        const text = String(d.content || '').replace(/\[emote:\d+:([^\]]*)\]/g, '$1').trim();
        if (!text) return;
        h.chat(owner ? ch : String(s.slug || s.username || '').toLowerCase(), String(s.username || s.slug || ''), text, owner ? '' : 'k' + s.id);
      };
      ws.onclose = () => { if (stop) return; h.lost('yhdistetään uudelleen…'); later(go, 3000); };
    };
    go();
    return () => { stop = true; clearTimeout(retry); if (ws) { ws.onclose = null; try { ws.close(); } catch {} } };
  }

  function open(ch, g) {
    const plat = platform(), want = plat === 'both' ? ['twitch', 'kick'] : [plat], st = {}, stops = [];
    let first = true;
    const where = () => plat === 'both' ? 'Twitch- ja Kick-chattiin' : LABEL[plat] + '-chattiin';
    const show = () => {
      if (want.every(p => st[p] === true)) return g.status?.('Yhdistetty ' + where() + ' #' + ch, true);
      g.status?.(want.map(p => LABEL[p] + ': ' + (st[p] === true ? 'yhdistetty' : st[p] || 'yhdistetään…')).join(' · ') + ' (#' + ch + ')', want.some(p => st[p] === true));
    };
    const hooks = p => ({
      chat: (...a) => { try { if (window.JomaDuel?.chat(ch, ...a)) return; } catch (e) { console.error(e); } try { g.chat(...a); } catch (e) { console.error(e); } },
      ok: () => { st[p] = true; show(); if (first) { first = false; g.joined?.(); } },
      lost: why => { st[p] = why; show(); }
    });
    g.status?.('Yhdistetään ' + where() + ' #' + ch + '…');
    for (const p of want) stops.push((p === 'kick' ? kick : twitch)(ch, hooks(p)));
    return { platform: plat, onclose: null, close() { stops.forEach(f => f()); } };
  }

  /* Alustan valinta kanavakentän yläpuolelle kaikissa peleissä */
  const css = `.jomaPlat{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px;font:700 14px/1 Inter,system-ui,sans-serif}
.jomaPlat>span{opacity:.75;margin-right:4px}
.jomaPlat button{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:inherit;font:inherit;transition:background .15s,border-color .15s,color .15s}
.jomaPlat button:hover,.jomaPlat button:focus-visible{border-color:rgba(255,255,255,.55)}
.jomaPlat button[aria-pressed=true]{color:#0b0f1a}
.jomaPlat button[data-p=twitch][aria-pressed=true]{background:#a970ff;border-color:#a970ff}
.jomaPlat button[data-p=kick][aria-pressed=true]{background:#53fc18;border-color:#53fc18}
.jomaPlat button[data-p=both][aria-pressed=true]{background:linear-gradient(90deg,#a970ff,#53fc18);border-color:transparent}`;
  function mountPicker() {
    const inp = document.getElementById('channel'); if (!inp || document.querySelector('.jomaPlat')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const box = document.createElement('div'); box.className = 'jomaPlat'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Chat-palvelu');
    box.innerHTML = '<span>Chat:</span>' + Object.entries(LABEL).map(([p, l]) => `<button type="button" data-p="${p}">${p === 'both' ? 'Molemmat' : l}</button>`).join('');
    const draw = () => { const p = platform(); box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === p))); };
    box.onclick = e => { const b = e.target.closest('button'); if (b) setPlatform(b.dataset.p); };
    listeners.add(draw); draw();
    const anchor = document.getElementById('streamers');
    const row = anchor && anchor.compareDocumentPosition(inp) & Node.DOCUMENT_POSITION_FOLLOWING ? anchor : (inp.closest('.row') || inp);
    row.parentNode.insertBefore(box, row);
  }
  window.JomaChat = { open, parse, platform, setPlatform, label: () => LABEL[platform()], onPlatform: f => listeners.add(f) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountPicker); else mountPicker();
})();

/* Joma: !valitus → kaksintaistelu juontajaa vastaan (Ilari 2026-12-18), kaikissa peleissä.
   Katsoja kirjoittaa !valitus. Kun valittajia on yli puolet pelaajista (= eri katsojat, jotka ovat kirjoittaneet chattiin viimeisen 10 min aikana,
   juontajaa ei lasketa), chat haastaa juontajan kaksintaisteluun. Valittajista arvotaan haastaja. Juontaja aloittaa kaksintaistelun napista,
   kun peli sen sallii (tai siirtää sen myöhemmäksi). Laskukisa: molemmat vastaavat chattiin pelkällä numerolla, lähempänä oikeaa voittaa,
   häviäjä juo (tasapeli: molemmat juovat). Valitukset vanhenevat 5 min:ssa, kaksintaistelun jälkeen 3 min tauko.
   Kaksintaistelun vastausaikana haastajan ja juontajan numeroviestit eivät mene peliin. Testit: JomaDuel.chat(kanava, käyttäjä, nimi, teksti). */
(() => {
  const PLAY_WIN = 10 * 60e3, COMP_TTL = 5 * 60e3, COOL = 3 * 60e3, ANSWER_S = 30;
  const S = { ch: '', seen: new Map(), comp: new Map(), cool: 0, phase: '', d: null, timer: 0, tick: 0 };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  const QS = [
    () => { const a = R(13, 49), b = R(12, 39); return { q: `${a} × ${b}`, a: a * b }; },
    () => { const a = R(120, 890), b = R(120, 890), c = R(120, 890); return { q: `${a} + ${b} + ${c}`, a: a + b + c }; },
    () => { const p = pick([15, 35, 45, 65, 75, 85]), n = R(8, 60) * 20; return { q: `${p} % luvusta ${n}`, a: p * n / 100 }; },
    () => { const a = R(14, 39); return { q: `${a}²`, a: a * a }; },
    () => { const a = R(12, 29), b = R(11, 19), c = R(40, 300); return { q: `${a} × ${b} − ${c}`, a: a * b - c }; },
    () => { const a = R(1200, 4800), b = R(300, 1100); return { q: `${a} − ${b}`, a: a - b }; },
  ];

  const css = `
#jdChip{position:fixed;top:7px;left:50%;transform:translateX(-50%);z-index:2147483001;display:none;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;
  background:rgba(40,8,14,.88);border:1px solid #ff4d6d;color:#ffe9ee;font:800 14px/1.1 Inter,system-ui,sans-serif;box-shadow:0 6px 24px rgba(255,40,80,.35);backdrop-filter:blur(8px);cursor:default;user-select:none}
#jdChip.on{display:inline-flex}#jdChip b{color:#fff;font-size:16px}#jdChip .bar{width:90px;height:7px;border-radius:9px;background:rgba(255,255,255,.15);overflow:hidden}
#jdChip .bar i{display:block;height:100%;background:linear-gradient(90deg,#ff9a3c,#ff2d55);transition:width .4s}
#jdChip.wait{cursor:pointer;background:#ff2d55;color:#fff;animation:jdPulse 1.2s infinite}
@keyframes jdPulse{50%{box-shadow:0 0 0 6px rgba(255,45,85,.25),0 6px 24px rgba(255,40,80,.5)}}
#jdOv{position:fixed;inset:0;z-index:2147483100;display:none;place-items:center;background:radial-gradient(ellipse at 50% 40%,rgba(80,6,20,.985),rgba(4,4,10,.995));backdrop-filter:blur(10px);color:#fff;font-family:Inter,system-ui,sans-serif;text-align:center;padding:4vh 4vw;box-sizing:border-box}
#jdOv.on{display:grid}#jdOv *{box-sizing:border-box}
#jdOv .k{font:900 clamp(14px,1.6vw,20px)/1 Inter,system-ui,sans-serif;letter-spacing:.28em;color:#ff7a90;text-transform:uppercase}
#jdOv h2{margin:.25em 0 .2em;font:900 italic clamp(36px,6.4vw,92px)/1 Inter,system-ui,sans-serif;letter-spacing:-.02em;text-shadow:0 0 30px rgba(255,45,85,.6)}
#jdOv p{margin:.4em auto;max-width:900px;font-size:clamp(16px,1.7vw,23px);line-height:1.4;color:#ffdce3}
#jdOv .vs{display:flex;align-items:stretch;justify-content:center;gap:clamp(12px,3vw,48px);margin:3vh 0}
#jdOv .pl{min-width:min(36vw,380px);padding:2.4vh 2vw;border-radius:22px;background:rgba(255,255,255,.06);border:2px solid rgba(255,255,255,.14);transition:all .35s}
#jdOv .pl .r{font-size:clamp(12px,1.2vw,16px);font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#ff9fb0}
#jdOv .pl .n{margin-top:.25em;font:900 clamp(24px,3.4vw,48px)/1.05 Inter,system-ui,sans-serif;word-break:break-word}
#jdOv .pl .s{margin-top:.5em;font-size:clamp(16px,1.8vw,24px);font-weight:700;color:#cfd6e6;min-height:1.3em}
#jdOv .pl.ok{border-color:#3dff9a;background:rgba(61,255,154,.08)}#jdOv .pl.ok .s{color:#3dff9a}
#jdOv .pl.win{border-color:#3dff9a;background:rgba(61,255,154,.14);transform:scale(1.04)}
#jdOv .pl.lose{border-color:#ff2d55;background:rgba(255,45,85,.16)}
#jdOv .pl .dr{display:none;margin-top:.35em;font:900 clamp(26px,3.6vw,52px)/1 Inter,system-ui,sans-serif;color:#ff2d55;animation:jdPulse2 .9s infinite}
#jdOv .pl.lose .dr{display:block}@keyframes jdPulse2{50%{transform:scale(1.1)}}
#jdOv .x{align-self:center;font:900 italic clamp(30px,4vw,60px)/1 Inter,system-ui,sans-serif;color:#ff2d55}
#jdOv .q{margin:1vh 0;font:900 clamp(52px,9vw,140px)/1 Inter,system-ui,sans-serif;letter-spacing:-.02em;color:#fff;text-shadow:0 0 40px rgba(255,140,160,.5)}
#jdOv .how{display:inline-block;margin-top:.6em;padding:.55em 1.1em;border-radius:14px;background:rgba(255,255,255,.08);border:1px dashed rgba(255,255,255,.35);font-size:clamp(15px,1.6vw,22px);font-weight:700}
#jdOv .how code{font:900 1.1em ui-monospace,Consolas,monospace;color:#ffcf4a}
#jdOv .tm{width:min(70vw,700px);height:12px;margin:2vh auto 0;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden}
#jdOv .tm i{display:block;height:100%;background:linear-gradient(90deg,#ffcf4a,#ff2d55);transform-origin:left}
#jdOv .sec{margin-top:.5em;font:900 clamp(20px,2.4vw,32px)/1 Inter,system-ui,sans-serif;color:#ffcf4a}
#jdOv .btns{display:flex;gap:12px;justify-content:center;margin-top:3vh;flex-wrap:wrap}
#jdOv button{all:unset;cursor:pointer;padding:14px 28px;border-radius:999px;font:900 clamp(16px,1.6vw,21px)/1 Inter,system-ui,sans-serif;background:#ff2d55;color:#fff;box-shadow:0 8px 30px rgba(255,45,85,.45)}
#jdOv button.sec2{background:rgba(255,255,255,.1);box-shadow:none;border:1px solid rgba(255,255,255,.3)}
#jdOv button:hover,#jdOv button:focus-visible{filter:brightness(1.15);outline:2px solid #fff;outline-offset:3px}
#jdOv .roll{display:inline-block;min-width:8ch;padding:.1em .4em;border-radius:12px;background:rgba(255,255,255,.08);color:#ffcf4a}
#jdOv .ans{font:900 clamp(22px,2.6vw,36px)/1.1 Inter,system-ui,sans-serif;color:#fff}`;

  let chip, ov;
  function mount() {
    if (chip) return;
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    chip = document.createElement('div'); chip.id = 'jdChip'; chip.setAttribute('role', 'status');
    ov = document.createElement('div'); ov.id = 'jdOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Kaksintaistelu');
    document.body.append(chip, ov);
    chip.addEventListener('click', () => { if (S.phase === 'later') showReady(); });
    ov.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b) act(b.dataset.a); });
    addEventListener('keydown', e => {
      if (!ov.classList.contains('on')) return;
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); act(S.phase === 'ready' ? 'start' : S.phase === 'res' ? 'close' : ''); }
      else if (e.key === 'Escape' && S.phase === 'ready') { e.preventDefault(); act('later'); }
      else if (e.key === 'Escape' && S.phase === 'res') { e.preventDefault(); act('close'); }
    }, true);
  }
  const now = () => Date.now();
  function players() {
    const t = now();
    for (const [u, v] of S.seen) if (t - v.t > PLAY_WIN) S.seen.delete(u);
    for (const [u, v] of S.comp) if (t - v.t > COMP_TTL) S.comp.delete(u);
    return Math.max(S.seen.size, S.comp.size);
  }
  const need = () => Math.floor(players() / 2) + 1; // yli 50 %
  function drawChip() {
    if (!chip) mount();
    if (S.phase === 'later') { chip.className = 'on wait'; chip.innerHTML = `⚔️ Kaksintaistelu odottaa: <b>${esc(S.d.name)}</b> vs juontaja · klikkaa ja aloita`; return; }
    const n = S.comp.size;
    if (S.phase || !n) { chip.className = ''; return; }
    const p = players(), k = Math.floor(p / 2) + 1;
    chip.className = 'on';
    chip.innerHTML = `⚔️ <span>!valitus</span> <b>${n} / ${k}</b> <span class="bar"><i style="width:${Math.min(100, n / k * 100)}%"></i></span> <span style="opacity:.8;font-weight:700">yli puolet ${p} pelaajasta → kaksintaistelu juontajaa vastaan</span>`;
  }
  function reset(ch) { clearInterval(S.tick); clearTimeout(S.timer); Object.assign(S, { ch, seen: new Map(), comp: new Map(), cool: 0, phase: '', d: null }); if (ov) ov.classList.remove('on'); drawChip(); }

  function trigger() {
    const list = [...S.comp.entries()].map(([u, v]) => ({ u, name: v.name }));
    const c = pick(list), q = pick(QS)();
    S.d = { u: c.u, name: c.name, list, p: players(), q, host: null, chal: null };
    S.comp.clear();
    showReady(true);
  }
  function showReady(roll) {
    if (!ov) mount();
    S.phase = 'ready'; drawChip();
    const d = S.d;
    ov.innerHTML = `<div><div class="k">Valitus hyväksytty · ${d.list.length} / ${d.p} pelaajaa valitti</div>
      <h2>Chat haastaa juontajan!</h2>
      <p>Haastaja arvotaan valittajista: <span class="roll" id="jdRoll">${roll ? '…' : esc(d.name)}</span></p>
      <div class="vs"><div class="pl"><div class="r">Haastaja</div><div class="n" id="jdCh">${roll ? '?' : esc(d.name)}</div></div><div class="x">VS</div><div class="pl"><div class="r">Juontaja</div><div class="n">${esc(S.ch)}</div></div></div>
      <p><b>Laskukisa:</b> ruudulle tulee lasku. Haastaja ja juontaja vastaavat chattiin pelkällä numerolla, ${ANSWER_S} s aikaa. Lähempänä oikeaa voittaa. <b>Häviäjä juo!</b></p>
      <div class="btns"><button data-a="start">Aloita kaksintaistelu</button><button data-a="later" class="sec2">Myöhemmin</button></div></div>`;
    ov.classList.add('on');
    if (roll && d.list.length > 1) {
      let i = 0; const el = ov.querySelector('#jdRoll'), t0 = now();
      const spin = () => { if (S.phase !== 'ready' || S.d !== d) return; const dt = now() - t0;
        if (dt > 2200) { el.textContent = d.name; ov.querySelector('#jdCh').textContent = d.name; return; }
        el.textContent = d.list[i++ % d.list.length].name; setTimeout(spin, 60 + dt / 18); };
      spin();
    } else if (roll) { ov.querySelector('#jdRoll').textContent = d.name; ov.querySelector('#jdCh').textContent = d.name; }
    setTimeout(() => ov.querySelector('button[data-a=start]')?.focus(), 50);
  }
  function act(a) {
    if (a === 'start' && S.phase === 'ready') startQ();
    else if (a === 'later' && S.phase === 'ready') { S.phase = 'later'; ov.classList.remove('on'); drawChip(); }
    else if (a === 'close' && S.phase === 'res') { clearTimeout(S.timer); S.phase = ''; S.d = null; ov.classList.remove('on'); drawChip(); }
  }
  function startQ() {
    const d = S.d; S.phase = 'q'; d.end = now() + ANSWER_S * 1000; drawChip();
    ov.innerHTML = `<div><div class="k">Kaksintaistelu · laske päässä</div>
      <div class="q">${esc(d.q.q)} = ?</div>
      <div class="how">Vastaa chattiin pelkällä numerolla, esim. <code>${fmt(d.q.a > 999 ? 1234 : 123).replace(/\u202f/g, '')}</code> · vain ensimmäinen vastaus lasketaan</div>
      <div class="tm"><i id="jdBar"></i></div><div class="sec" id="jdSec">${ANSWER_S}</div>
      <div class="vs"><div class="pl" id="jdPc"><div class="r">Haastaja</div><div class="n">${esc(d.name)}</div><div class="s">odottaa vastausta…</div></div><div class="x">VS</div>
      <div class="pl" id="jdPh"><div class="r">Juontaja</div><div class="n">${esc(S.ch)}</div><div class="s">odottaa vastausta…</div></div></div></div>`;
    ov.classList.add('on');
    const bar = ov.querySelector('#jdBar'), sec = ov.querySelector('#jdSec');
    clearInterval(S.tick);
    S.tick = setInterval(() => {
      const left = Math.max(0, d.end - now());
      bar.style.transform = `scaleX(${left / (ANSWER_S * 1000)})`; sec.textContent = Math.ceil(left / 1000);
      if (!left) finish();
    }, 100);
  }
  function answered(who) { const el = ov.querySelector(who === 'host' ? '#jdPh' : '#jdPc'); if (el) { el.classList.add('ok'); el.querySelector('.s').textContent = '✓ vastasi'; } }
  function finish() {
    clearInterval(S.tick); if (S.phase !== 'q') return;
    const d = S.d, A = d.q.a; S.phase = 'res'; S.cool = now() + COOL;
    const dist = v => v == null ? Infinity : Math.abs(v - A), dh = dist(d.host), dc = dist(d.chal);
    const hostLoses = dh >= dc, chalLoses = dc >= dh; // tasan: molemmat juovat
    const line = (v, dd) => v == null ? 'ei vastausta' : `<span class="ans">${fmt(v)}</span><br>${dd === 0 ? 'täsmälleen oikein!' : 'heittoa ' + fmt(dd)}`;
    const head = hostLoses && chalLoses ? 'Tasapeli – molemmat juovat!' : hostLoses ? 'Juontaja hävisi ja juo!' : `${esc(d.name)} hävisi ja juo!`;
    ov.innerHTML = `<div><div class="k">Kaksintaistelu · ${esc(d.q.q)}</div>
      <p style="margin:.2em auto">Oikea vastaus</p><div class="q" style="font-size:clamp(48px,7vw,110px)">${fmt(A)}</div>
      <div class="vs"><div class="pl ${chalLoses ? 'lose' : 'win'}"><div class="r">Haastaja</div><div class="n">${esc(d.name)}</div><div class="s">${line(d.chal, dc)}</div><div class="dr">JUO!</div></div><div class="x">VS</div>
      <div class="pl ${hostLoses ? 'lose' : 'win'}"><div class="r">Juontaja</div><div class="n">${esc(S.ch)}</div><div class="s">${line(d.host, dh)}</div><div class="dr">JUO!</div></div></div>
      <h2 style="font-size:clamp(30px,4.6vw,66px)">${head}</h2>
      <div class="btns"><button data-a="close">Jatka peliä</button></div></div>`;
    setTimeout(() => ov.querySelector('button[data-a=close]')?.focus(), 50);
    clearTimeout(S.timer); S.timer = setTimeout(() => act('close'), 45000);
    try { window.dispatchEvent(new CustomEvent('joma:kaksintaistelu', { detail: { haastaja: d.u, nimi: d.name, juontajaJuo: hostLoses, haastajaJuo: chalLoses } })); } catch {}
  }

  /* Palauttaa true, jos viesti käytettiin tässä eikä sitä anneta pelille. */
  function chat(ch, user, name, text) {
    ch = String(ch || '').toLowerCase(); user = String(user || '').toLowerCase();
    if (!ch || !user) return false;
    if (ch !== S.ch) reset(ch);
    const host = user === ch, t = String(text || '').trim();
    if (!host) S.seen.set(user, { name: name || user, t: now() });
    if (S.phase === 'q' && (host || user === S.d.u)) {
      const m = t.match(/^-?\d[\d\s.\u202f]*$/);
      if (m) {
        const v = parseInt(t.replace(/[\s.\u202f]/g, ''), 10), k = host ? 'host' : 'chal';
        if (Number.isFinite(v) && S.d[k] == null) { S.d[k] = v; answered(k); if (S.d.host != null && S.d.chal != null) setTimeout(finish, 900); }
        return true;
      }
    }
    if (!/^!valitus\b/i.test(t)) return false;
    if (host || S.phase || now() < S.cool) return true;
    S.comp.set(user, { name: name || user, t: now() });
    if (S.comp.size >= need()) trigger(); else drawChip();
    return true;
  }
  setInterval(() => { if (!S.phase && S.comp.size) drawChip(); }, 5000);
  window.JomaDuel = { chat, state: () => S, players, need };
})();
