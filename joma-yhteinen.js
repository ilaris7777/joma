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
      chat: (...a) => { try { g.chat(...a); } catch (e) { console.error(e); } },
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
