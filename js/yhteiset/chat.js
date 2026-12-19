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
      let alive = Date.now(), dog;
      ws.addEventListener('message', () => { alive = Date.now(); });
      ws.addEventListener('close', () => clearInterval(dog));
      dog = setInterval(() => { // vahtikoira: hiljaa kuollut yhteys avataan uudelleen, ettei viestejä katoa kesken pelin
        if (ws.readyState !== 1) return;
        if (Date.now() - alive > 75000) { h.log?.('Twitch-yhteys ei vastannut 75 s, avataan uudelleen'); try { ws.close(); } catch {} return; }
        try { ws.send('PING :joma'); } catch {}
      }, 30000);
      ws.onopen = () => { ws.send('CAP REQ :twitch.tv/tags'); ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + ch.replace(/-/g, '_')); };
      ws.onmessage = e => e.data.split('\r\n').forEach(line => {
        if (!line) return;
        if (line.startsWith('PING')) return ws.send('PONG :tmi.twitch.tv');
        if (/ 366 /.test(line)) return h.ok();
        if (/ NOTICE /.test(line) || / RECONNECT/.test(line)) { h.log?.('Twitch: ' + line.replace(/^@\S+ /, '').slice(0, 160)); if (/ RECONNECT/.test(line)) try { ws.close(); } catch {} return; }
        const m = line.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/);
        if (!m) return;
        const tags = Object.fromEntries((m[1] || '').split(';').map(t => t.split('=')));
        h.chat(m[2].toLowerCase(), (tags['display-name'] || '').replace(/\\s/g, ' ') || m[2], m[3], /^\d+$/.test(tags['user-id'] || '') ? tags['user-id'] : '',
          { emotes: tags.emotes || '', reply: tags['reply-parent-user-login'] || '', badges: tags.badges || '' });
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
      let alive = Date.now(), dog;
      ws.addEventListener('close', () => clearInterval(dog));
      dog = setInterval(() => {
        if (ws.readyState !== 1) return;
        if (Date.now() - alive > 75000) { h.log?.('Kick-yhteys ei vastannut 75 s, avataan uudelleen'); try { ws.close(); } catch {} return; }
        try { ws.send(JSON.stringify({ event: 'pusher:ping', data: {} })); } catch {}
      }, 30000);
      ws.onmessage = e => {
        alive = Date.now();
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
        const content = String(d.content || ''), noEm = content.replace(/\[emote:\d+:[^\]]*\]/g, ' ').trim();
        const text = (noEm || content.replace(/\[emote:\d+:([^\]]*)\]/g, '$1')).trim(); // emojit/emotet pois vastauksen tieltä
        if (!text) return h.log?.('Kick: tyhjä viesti käyttäjältä ' + (s.username || s.slug || '?'));
        h.chat(owner ? ch : String(s.slug || s.username || '').toLowerCase(), String(s.username || s.slug || ''), text, owner ? '' : 'k' + s.id, { kick: 1, raw: content });
      };
      ws.onclose = () => { if (stop) return; h.lost('yhdistetään uudelleen…'); later(go, 3000); };
    };
    go();
    return () => { stop = true; clearTimeout(retry); if (ws) { ws.onclose = null; try { ws.close(); } catch {} } };
  }

  /* Chat-loki ja diagnostiikka (Ilari 2026-12-18): jokainen saapunut viesti kirjataan, ja peli kertoo, mihin se käytettiin
     tai miksi sitä ei laskettu. Ei näy pelissä. Avaa: osoitteen perään ?debug, tai Ctrl+Shift+L, tai konsolissa JomaChat.debug().
     Konsoliin rivit tulevat aina (console.debug, näkyy "Verbose"-tasolla; ?debug näyttää ne tavallisina). Loki säilyy selaimessa (joma_chatloki). */
  const Log = (() => {
    const KEY = 'joma_chatloki', MAX = 1500, DBG = /[?&]debug\b/.test(location.search);
    let list = [], cur = null, n = 0, saveT = 0, panel = null, drawT = 0, filt = '';
    try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(list)) list = []; } catch { list = []; }
    const game = (location.pathname.match(/([^/]+)\.html$/i) || [, 'peli'])[1];
    const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch {} }, 1500); };
    const push = e => { list.push(e); if (list.length > MAX + 200) list = list.slice(-MAX); save(); if (panel) { clearTimeout(drawT); drawT = setTimeout(draw, 120); } };
    const hhmmss = t => new Date(t).toLocaleTimeString('fi-FI', { hour12: false });
    // Siivous: näkymättömät merkit (7TV/Chatterino lisää niitä toistuviin viesteihin), /me, vastausviestin @nimi alusta,
    // Twitch-emotet ja emojit alusta, leveät merkit (Ａ → A), keycap-numerot (1️⃣ → 1), 🅰/🅱 → a/b, ylimääräiset välit.
    function clean(text, meta) {
      let t = String(text ?? '');
      const act = t.match(/^\u0001ACTION (.*?)\u0001?$/); if (act) t = act[1];
      if (meta?.emotes && !meta.kick) { // Twitch: emote-sanat pois (paikat koodipisteinä), jos jotain muuta jää
        const cp = [...t], cut = new Set();
        meta.emotes.split('/').forEach(e => (e.split(':')[1] || '').split(',').forEach(r => { const [a, b] = r.split('-').map(Number); if (b >= a) for (let i = a; i <= b; i++) cut.add(i); }));
        const rest = cp.filter((_, i) => !cut.has(i)).join('').trim(); if (rest) t = rest;
      }
      t = t.normalize('NFKC').replace(/[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufeff\uffa0]|[\u{E0000}-\u{E007F}]/gu, '');
      t = t.replace(/\ud83c\udd70/g, 'a').replace(/\ud83c\udd71/g, 'b').replace(/([0-9#*])\ufe0f?\u20e3/g, '$1').replace(/[\ud83c][\udde6-\uddff]/g, c => String.fromCharCode(97 + c.codePointAt(0) - 0x1f1e6)).replace(/[\ufe0e\ufe0f]/g, '');
      if (meta?.reply) t = t.replace(new RegExp('^@' + meta.reply.replace(/[^\w]/g, '') + '\\b[,:]?\\s*', 'i'), '');
      t = t.replace(/^(?:@\w+[,:]?\s+)+(?=\S)/, ''); // "@kaveri b" → "b"
      t = t.replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f\u200d\s]+(?=[\p{L}\p{N}!])/u, ''); // huom. ei Emoji_Component: siihen kuuluvat numerot // "🍺 b" → "b"
      return t.replace(/\s+/g, ' ').trim();
    }
    function msg(p, ch, user, name, text, uid, meta, g) {
      const host = String(user) === String(ch), t = clean(text, meta);
      let ph = ''; try { ph = String(g.phase?.() ?? '') } catch {}
      const e = cur = { n: ++n, t: Date.now(), g: game, p: p === 'kick' ? 'K' : 'T', u: user, nm: name, h: host ? 1 : 0, x: t, ph, r: [] };
      if (t !== String(text)) e.raw = String(text).slice(0, 200);
      try {
        if (window.JomaDuel?.chat(ch, user, name, t, uid)) { if (!e.r.length) e.r.push('✓ !valitus-kaksintaistelu käsitteli viestin'); }
        else if (!t) e.r.push('✗ tyhjä viesti siivouksen jälkeen');
        else g.chat(user, name, t, uid);
      } catch (err) { e.r.push('✗ VIRHE pelin koodissa: ' + (err && err.message || err)); console.error(err); }
      cur = null;
      if (!e.r.length) e.r.push('– ei pelikomento tässä vaiheessa' + (ph ? ' (' + ph + ')' : ''));
      push(e);
      const line = `[chat ${e.p}${e.h ? ' JUONTAJA' : ''}] ${name || user}: ${t}  →  ${e.r.join(' | ')}`;
      if (DBG || e.h || /✗/.test(e.r.join(''))) console.info(line); else console.debug(line);
    }
    function sys(text) { push({ n: ++n, t: Date.now(), g: game, s: 1, x: String(text) }); console.info('[chat] ' + text); }
    function mark(r) { if (cur) cur.r.push(String(r)); }
    const css = `#jomaLog{position:fixed;right:10px;bottom:10px;z-index:2147483600;width:min(760px,96vw);height:min(70vh,640px);display:flex;flex-direction:column;
  background:rgba(6,9,18,.96);color:#e8eef8;border:1px solid #42f3ff;border-radius:12px;font:12px/1.35 ui-monospace,Consolas,monospace;box-shadow:0 10px 40px #000}
#jomaLog header{display:flex;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid #263248;font:700 13px Inter,system-ui,sans-serif}
#jomaLog header b{flex:1}#jomaLog input{background:#111a2c;border:1px solid #31405c;color:inherit;border-radius:6px;padding:4px 8px;font:inherit;width:160px}
#jomaLog button{background:#1b2740;border:1px solid #31405c;color:inherit;border-radius:6px;padding:4px 9px;cursor:pointer;font:inherit}
#jomaLog .rows{flex:1;overflow:auto;padding:4px 8px}#jomaLog .row{padding:4px 0;border-bottom:1px solid #151d2e;word-break:break-word;text-align:left}
#jomaLog .row span,#jomaLog .row div{all:unset;display:inline;font:inherit;color:inherit}#jomaLog .row div{display:block}#jomaLog .row .l2{padding-left:14px}
#jomaLog .row span.h{color:#ffcf4a;font-weight:700}#jomaLog .row span.ok{color:#6dff9c}#jomaLog .row span.no{color:#ff7a7a}#jomaLog .row span.mu{color:#7d8aa3}#jomaLog .row.sys{color:#42f3ff}`;
    const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function draw() {
      if (!panel) return; const f = filt.toLowerCase();
      const rows = list.slice(-600).filter(e => !f || (e.u + ' ' + e.nm + ' ' + e.x + ' ' + (e.r || []).join(' ')).toLowerCase().includes(f)).reverse();
      panel.querySelector('.rows').innerHTML = rows.map(e => e.s ? `<div class="row sys">${hhmmss(e.t)} · ${escH(e.g)} · ${escH(e.x)}</div>`
        : `<div class="row"><div class="l1">${hhmmss(e.t)} <span class="mu">${escH(e.g)} ${e.p === 'K' ? 'Kick' : 'Twitch'}${e.ph ? ' · ' + escH(e.ph) : ''}</span> <span class="${e.h ? 'h' : ''}">${escH(e.nm || e.u)}${e.h ? ' (juontaja)' : ''}</span>: ${escH(e.x)}${e.raw ? ` <span class="mu">[alkup. ${escH(e.raw)}]</span>` : ''}</div><div class="l2">${(e.r || []).map(r => `<span class="${r[0] === '✓' ? 'ok' : r[0] === '✗' ? 'no' : 'mu'}">${escH(r)}</span>`).join(' · ')}</div></div>`).join('');
      const c = list.filter(e => !e.s).length, bad = list.filter(e => !e.s && (e.r || []).some(r => r[0] === '✗')).length;
      panel.querySelector('b').textContent = `Chat-loki · ${c} viestiä · ${bad} ei laskettu`;
    }
    function open(on) {
      if (on === false || (on == null && panel)) { panel?.remove(); panel = null; return; }
      if (panel) return;
      if (!document.getElementById('jomaLogCss')) { const st = document.createElement('style'); st.id = 'jomaLogCss'; st.textContent = css; document.head.append(st); }
      panel = document.createElement('div'); panel.id = 'jomaLog';
      panel.innerHTML = '<header><b>Chat-loki</b><input placeholder="suodata (nimi, teksti)"><button data-a="copy">Kopioi</button><button data-a="clear">Tyhjennä</button><button data-a="x">✕</button></header><div class="rows"></div>';
      panel.querySelector('input').oninput = e => { filt = e.target.value; draw(); };
      panel.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'x') open(false);
        if (a === 'clear') { list = []; save(); draw(); }
        if (a === 'copy') { const txt = list.map(e => e.s ? `${hhmmss(e.t)} ${e.g} ${e.x}` : `${hhmmss(e.t)} ${e.g} ${e.p} ${e.ph || ''} ${e.nm || e.u}${e.h ? ' (juontaja)' : ''}: ${e.x}  →  ${(e.r || []).join(' | ')}`).join('\n'); navigator.clipboard?.writeText(txt).catch(() => {}); } };
      panel.addEventListener('keydown', e => e.stopPropagation()); // pelin pikanäppäimet eivät laukea suodatinkentässä
      document.body.append(panel); draw();
    }
    addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && (e.key === 'L' || e.key === 'l')) { e.preventDefault(); e.stopPropagation(); open(); } }, true);
    if (DBG) { const go = () => open(true); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); }
    sys('Sivu avattu');
    return { clean, msg, sys, mark, panel: open, all: () => list.slice() };
  })();

  function open(ch, g) {
    const plat = platform(), want = plat === 'both' ? ['twitch', 'kick'] : [plat], st = {}, stops = [];
    let first = true;
    const where = () => plat === 'both' ? 'Twitch- ja Kick-chattiin' : LABEL[plat] + '-chattiin';
    const show = () => {
      if (want.every(p => st[p] === true)) return g.status?.('Yhdistetty ' + where() + ' #' + ch, true);
      g.status?.(want.map(p => LABEL[p] + ': ' + (st[p] === true ? 'yhdistetty' : st[p] || 'yhdistetään…')).join(' · ') + ' (#' + ch + ')', want.some(p => st[p] === true));
    };
    const hooks = p => ({
      chat: (user, name, text, uid, meta) => Log.msg(p, ch, user, name, text, uid, meta || {}, g),
      ok: () => { st[p] = true; show(); Log.sys(LABEL[p] + ': yhdistetty #' + ch); if (first) { first = false; g.joined?.(); } },
      lost: why => { st[p] = why; show(); Log.sys(LABEL[p] + ': ' + why); },
      log: t => Log.sys(t)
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
  window.JomaChat = { open, parse, platform, setPlatform, label: () => LABEL[platform()], onPlatform: f => listeners.add(f),
    clean: Log.clean, mark: Log.mark, ok: r => Log.mark('✓ ' + r), no: r => Log.mark('✗ ' + r), log: () => Log.all(), debug: on => Log.panel(on) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountPicker); else mountPicker();
})();
