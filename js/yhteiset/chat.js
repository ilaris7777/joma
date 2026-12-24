/* Joma: chat Twitchistä, Kickistä ja YouTubesta (Ilari 2026-12-18 / 2026-12-19).
   Pääkanavan nimi (esim. ilaris) on pelin "kanava". Sen vieressä on kolme tilikenttää: Twitch, Kick, YouTube.
   Tyhjä kenttä = sieltä ei seurata. Oletus: Twitch ja Kick = kanavan nimi, YouTube tyhjä. Muutokset muistetaan kanavakohtaisesti (joma_tilit).
   JomaChat.open(kanava, { chat(user, name, text, uid), status(teksti, ok), joined() }) → { close(), onclose }
   Kick: kanavan chatroom-id haetaan kick.com/api/v2/channels/<nimi>, viestit tulevat Pusherin kautta (julkinen, ei kirjautumista).
   Jos Kick vaihtaa Pusher-avaimen, päivitä KICK_KEY (löytyy POST web.kick.com/api/v1/realtime/channels/<id>/chat/connection, provider pusher).
   YouTube: virallinen YouTube Data API v3 (liveChat/messages/stream). Tarvitsee API-avaimen (joma_yt_avain), ks. README. */
(() => {
  const KICK_KEY = '34bf7a0ff419a2a775b9', KICK_CLUSTER = 'us2';
  const KICK_ROOMS = { ilaris: 25416821, omaquu: 605983, nirmo: 5760873 }; // varalla, jos kick.com-haku ei onnistu
  const LABEL = { twitch: 'Twitch', kick: 'Kick', youtube: 'YouTube' }, PLATS = ['twitch', 'kick', 'youtube'];
  // Pikanappien striimaajat (kaikki pelit). Näytetään tällä kirjoitusasulla, kanava itse on pienillä kirjaimilla.
  const STREAMERS = ['ilaris', 'omaquu', 'nirmo', 'OfficialPappaPelaa'];
  const PRESET = { officialpappapelaa: { youtube: '@OfficialPappaPelaa' } }; // kanavakohtaiset oletustilit
  const TK = 'joma_tilit', YK = 'joma_yt_avain', YT_KEY = ''; // YT_KEY: halutessa repoon (rajaa avain Googlessa sivuston osoitteeseen)
  const listeners = new Set();
  const ovAll = () => { try { const o = JSON.parse(localStorage.getItem(TK) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
  const defaults = ch => ({ twitch: ch, kick: ch, youtube: '', ...(PRESET[ch] || {}) });
  function accounts(ch) { // { twitch, kick, youtube }, tyhjä = ei seurata
    ch = String(ch || '').toLowerCase(); const d = defaults(ch), o = ovAll()[ch] || {}, r = {};
    for (const p of PLATS) r[p] = String(typeof o[p] === 'string' ? o[p] : d[p]).trim();
    return r;
  }
  function setAccount(ch, p, v) {
    ch = String(ch || '').toLowerCase(); if (!ch || !LABEL[p]) return;
    const all = ovAll(), o = all[ch] || {}; v = String(v ?? '').trim();
    if (v === defaults(ch)[p]) delete o[p]; else o[p] = v;
    if (Object.keys(o).length) all[ch] = o; else delete all[ch];
    try { localStorage.setItem(TK, JSON.stringify(all)); } catch {}
    listeners.forEach(f => { try { f(ch); } catch {} });
  }
  function resetAccounts(ch) { const all = ovAll(); delete all[String(ch || '').toLowerCase()]; try { localStorage.setItem(TK, JSON.stringify(all)); } catch {} listeners.forEach(f => { try { f(ch); } catch {} }); }
  const ytKey = () => { try { return (localStorage.getItem(YK) || '').trim() || YT_KEY; } catch { return YT_KEY; } };
  const active = ch => { const a = accounts(ch); return PLATS.filter(p => a[p]); };
  const labelOf = ch => active(ch).map(p => LABEL[p]).join(' + ') || 'Ei chattia';
  const slug = v => String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^(www\.|m\.)/, '').replace(/^(?:twitch\.tv|kick\.com)\//, '').replace(/^[#@]/, '').replace(/[^a-z0-9_-].*$/, '');
  const ytName = raw => { const y = String(raw || '').match(/youtube\.com\/@([\w.-]+)/i); return y ? [y[1].toLowerCase().replace(/[^a-z0-9_-]/g, ''), y[1]] : null; };
  const chOf = v => { const y = ytName(v); return y ? y[0] : slug(v); }; // sama kanava kuin parse(), ilman tallennusta (Chat-tilit-laatikko)
  function parse(v) { // kanavakenttä: nimi tai twitch.tv-, kick.com- tai youtube.com/@-osoite
    const raw = String(v || '').trim();
    const y = ytName(raw);
    if (y) { const n = y[0]; if (n) setAccount(n, 'youtube', '@' + y[1]); return n; }
    return slug(raw);
  }

  const vieras = (u, ch) => u === ch ? u + '_' : u; // katsoja, jonka nimi on sama kuin pelin kanava, ei ole juontaja (juontajan tili tunnistetaan erikseen)
  // kuollut yhteys: selain odottaisi sulkemisen vahvistusta vielä jopa minuutin ennen close-tapahtumaa, joten uusi yhteys avataan heti
  function katkaise(ws, dog) { clearInterval(dog); const f = ws.onclose; ws.onclose = ws.onmessage = null; try { ws.close(); } catch {} f?.(); }
  function twitch(acct, ch, h) { // acct = Twitch-tili, ch = pelin kanava (juontajan viestit kirjataan sillä nimellä)
    let ws, retry, stop = false;
    const go = () => {
      ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
      let alive = Date.now(), dog;
      ws.addEventListener('message', () => { alive = Date.now(); });
      ws.addEventListener('close', () => clearInterval(dog));
      dog = setInterval(() => { // vahtikoira: hiljaa kuollut yhteys avataan uudelleen, ettei viestejä katoa kesken pelin
        if (ws.readyState !== 1) return;
        if (Date.now() - alive > 75000) { h.log?.('Twitch-yhteys ei vastannut 75 s, avataan uudelleen'); return katkaise(ws, dog); }
        try { ws.send('PING :joma'); } catch {}
      }, 30000);
      ws.onopen = () => { ws.send('CAP REQ :twitch.tv/tags'); ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + acct.replace(/-/g, '_')); };
      ws.onmessage = e => e.data.split('\r\n').forEach(line => {
        if (!line) return;
        if (line.startsWith('PING')) return ws.send('PONG :tmi.twitch.tv');
        const cmd = (line.match(/^(?:@\S+ )?(?::\S+ )?([A-Z]+|\d{3})(?= |$)/) || [])[1]; // komento vain rivin alusta: katsojan teksti "RECONNECT" tai " 366 " ei saa katkaista yhteyttä
        if (cmd === '366') return h.ok();
        if (cmd === 'NOTICE' || cmd === 'RECONNECT') { h.log?.('Twitch: ' + line.replace(/^@\S+ /, '').slice(0, 160)); if (cmd === 'RECONNECT') try { ws.close(); } catch {} return; }
        const m = line.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\S+ :([^]*)$/); // [^]: piste ei kelpaa rivinvaihtomerkille U+2028, ja viesti katoaisi
        if (!m) return;
        const tags = Object.fromEntries((m[1] || '').split(';').map(t => t.split('=')));
        const login = m[2].toLowerCase(), own = login === acct.replace(/-/g, '_') || /(?:^|,)broadcaster\//.test(tags.badges || '');
        h.chat(own ? ch : vieras(login, ch), (tags['display-name'] || '').replace(/\\s/g, ' ') || m[2], m[3], /^\d+$/.test(tags['user-id'] || '') ? tags['user-id'] : '',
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
    let c = KICK_ROOMS[ch]; try { c ||= +(localStorage.getItem(ck) || 0); } catch {} // selainmuisti voi olla estetty
    return c ? { id: c, owner: '' } : undefined;
  }
  function kick(acct, ch, h) {
    let ws, retry, stop = false;
    const later = (f, ms) => { if (!stop) retry = setTimeout(f, ms); };
    const go = async () => {
      const room = await kickRoom(acct);
      if (stop) return;
      if (room === null) { h.lost('kanavaa ei löydy Kickistä'); return later(go, 30000); }
      if (!room) { h.lost('kick.com ei vastaa, yritetään uudelleen…'); return later(go, 8000); }
      ws = new WebSocket(`wss://ws-${KICK_CLUSTER}.pusher.com/app/${KICK_KEY}?protocol=7&client=js&version=8.4.0&flash=false`);
      let alive = Date.now(), dog;
      ws.addEventListener('close', () => clearInterval(dog));
      dog = setInterval(() => {
        if (ws.readyState !== 1) return;
        if (Date.now() - alive > 75000) { h.log?.('Kick-yhteys ei vastannut 75 s, avataan uudelleen'); return katkaise(ws, dog); }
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
        const owner = badges.some(b => b.type === 'broadcaster') || (room.owner && String(s.id) === room.owner) || String(s.slug || '').toLowerCase() === acct;
        const content = String(d.content || ''), noEm = content.replace(/\[emote:\d+:[^\]]*\]/g, ' ').trim();
        const text = (noEm || content.replace(/\[emote:\d+:([^\]]*)\]/g, '$1')).trim(); // emojit/emotet pois vastauksen tieltä
        if (!text) return h.log?.('Kick: tyhjä viesti käyttäjältä ' + (s.username || s.slug || '?'));
        h.chat(owner ? ch : vieras(String(s.slug || s.username || '').toLowerCase(), ch), String(s.username || s.slug || ''), text, owner ? '' : 'k' + s.id, { kick: 1, raw: content });
      };
      ws.onclose = () => { if (stop) return; h.lost('yhdistetään uudelleen…'); later(go, 3000); };
    };
    go();
    return () => { stop = true; clearTimeout(retry); if (ws) { ws.onclose = null; try { ws.close(); } catch {} } };
  }


  /* YouTube-livechat (Ilari 2026-12-19). Tili voi olla @kahva, kanavan UC-tunnus tai livelähetyksen osoite / videotunnus.
     Haku: kanava → uusimmat lataukset → käynnissä oleva lähetys → liveChatId. Viestit: liveChat/messages/stream (palvelin pitää
     yhteyttä ~10 s, avataan heti uudelleen nextPageTokenilla). Kiintiö: 5 yksikköä / avaus → n. 1 800 / tunti, oletuskiintiö 10 000 / päivä. */
  const YT_API = 'https://youtube.googleapis.com/youtube/v3/';
  async function ytGet(path, key, signal) {
    const r = await fetch(YT_API + path + (path.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(key), { signal });
    let j = null; try { j = await r.json(); } catch {}
    if (!r.ok) { const e = new Error(j?.error?.message || ('HTTP ' + r.status)); e.status = r.status; e.reason = j?.error?.errors?.[0]?.reason || ''; throw e; }
    return j;
  }
  function ytVideoId(a) {
    const m = String(a).match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/) || String(a).match(/^([\w-]{11})$/);
    return m && !/^UC[\w-]{22}$/.test(a) && !/^@/.test(a) ? m[1] : '';
  }
  async function ytChannelId(a, key, signal) {
    const s = String(a).trim(), uc = s.match(/(UC[\w-]{22})/);
    if (uc) return uc[1];
    const handle = (s.match(/@([\w.-]+)/) || [, s.replace(/^https?:\/\/\S*\//, '')])[1];
    const j = await ytGet('channels?part=id&forHandle=' + encodeURIComponent('@' + handle), key, signal);
    return j?.items?.[0]?.id || null;
  }
  async function ytFindChat(a, key, signal) { // → { chat, video } | { none: syy }
    let ids = [];
    const vid = ytVideoId(a);
    if (vid) ids = [vid];
    else {
      const cid = await ytChannelId(a, key, signal);
      if (!cid) return { none: 'kanavaa ei löydy YouTubesta' };
      const pl = await ytGet('playlistItems?part=contentDetails&maxResults=8&playlistId=UU' + cid.slice(2), key, signal).catch(() => null);
      ids = (pl?.items || []).map(i => i.contentDetails?.videoId).filter(Boolean);
      const hit = await ytPick(ids, key, signal);
      if (hit) return hit;
      const sr = await ytGet('search?part=id&type=video&eventType=live&maxResults=3&channelId=' + cid, key, signal).catch(() => null); // varalla
      ids = (sr?.items || []).map(i => i.id?.videoId).filter(Boolean);
    }
    return await ytPick(ids, key, signal) || { none: 'kanavalla ei ole livelähetystä käynnissä' };
  }
  async function ytPick(ids, key, signal) {
    if (!ids.length) return null;
    const v = await ytGet('videos?part=liveStreamingDetails,snippet&id=' + ids.join(','), key, signal);
    const it = (v?.items || []).find(i => i.liveStreamingDetails?.activeLiveChatId && !i.liveStreamingDetails?.actualEndTime);
    return it ? { chat: it.liveStreamingDetails.activeLiveChatId, video: it.id, title: it.snippet?.title || '' } : null;
  }
  // Poimii JSON-oliot virrasta (JSON-taulukko, rivit tai SSE "data:" -rivit käyvät kaikki)
  function jsonObjects() {
    let buf = '', depth = 0, inS = false, esc = false, start = -1, i = 0;
    return chunk => {
      buf += chunk; const out = [];
      for (; i < buf.length; i++) {
        const c = buf[i];
        if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue; }
        if (c === '"') { if (depth) inS = true; continue; }
        if (c === '{') { if (!depth++) start = i; }
        else if (c === '}' && depth && !--depth) { try { out.push(JSON.parse(buf.slice(start, i + 1))); } catch {} buf = buf.slice(i + 1); i = -1; start = -1; }
      }
      if (!depth && buf.length > 4096) { buf = ''; i = 0; }
      return out;
    };
  }
  function youtube(acct, ch, h) {
    let stop = false, retry, ctl = null, chatId = null, token = '', since = Date.now() - 4000, seen = new Set(), okNow = false, quiet = 0;
    const lost = t => { okNow = false; h.lost(t); };
    const later = (f, ms) => { clearTimeout(retry); if (!stop) retry = setTimeout(f, ms); };
    const handle = o => {
      if (o.offlineAt) { chatId = null; token = ''; lost('lähetys päättyi, odotetaan uutta…'); return 'end'; }
      if (o.nextPageToken) token = o.nextPageToken;
      for (const m of o.items || []) {
        if (!m || seen.has(m.id)) continue; seen.add(m.id); if (seen.size > 5000) seen = new Set([...seen].slice(-2000));
        const sn = m.snippet || {}, au = m.authorDetails || {};
        if (Date.parse(sn.publishedAt || '') < since) continue; // vanhat viestit ennen yhdistämistä eivät ole vastauksia
        const text = String(sn.textMessageDetails?.messageText ?? sn.superChatDetails?.userComment ?? sn.superStickerDetails?.userComment ?? sn.displayMessage ?? '').trim();
        if (!text || !/^(textMessageEvent|superChatEvent|memberMilestoneChatEvent)$/.test(sn.type || 'textMessageEvent')) continue;
        const name = String(au.displayName || '').replace(/^@/, '');
        const own = !!au.isChatOwner;
        const user = own ? ch : vieras(name.toLowerCase().replace(/[^\p{L}\p{N}_.-]/gu, '') || 'yt' + String(au.channelId || '').slice(-6).toLowerCase(), ch);
        h.chat(user, name || user, text.replace(/^(?::[\w-]+:\s*)+(?=\S)/, ''), own ? '' : 'y' + (au.channelId || ''), { youtube: 1, raw: text });
      }
    };
    const find = async () => {
      if (stop) return;
      const key = ytKey();
      if (!key) { lost('YouTube-API-avain puuttuu (kirjoita se Chat-tilit-laatikkoon)'); return later(find, 5000); }
      try {
        ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
        const r = await ytFindChat(acct, key, ctl.signal); clearTimeout(t);
        if (stop) return;
        if (r.none) { lost(r.none + ', tarkistetaan 30 s välein'); return later(find, 30000); }
        chatId = r.chat; token = ''; h.log?.('YouTube: lähetys ' + r.video + (r.title ? ' "' + r.title + '"' : ''));
        pull();
      } catch (e) { if (stop) return; lost(ytErr(e)); later(find, e.reason === 'quotaExceeded' || e.status === 403 ? 120000 : 10000); }
    };
    const ytErr = e => e.reason === 'quotaExceeded' ? 'YouTube-kiintiö loppui tältä päivältä' : /key/i.test(e.reason + e.message) ? 'YouTube-API-avain ei kelpaa' : 'YouTube: ' + (e.message || 'yhteysvirhe');
    const pull = async () => { // yksi stream-avaus; palvelin sulkee sen n. 10 s päästä
      if (stop || !chatId) return;
      const key = ytKey(), q = 'liveChat/messages/stream?part=snippet&part=authorDetails&maxResults=500&liveChatId=' + encodeURIComponent(chatId) + (token ? '&pageToken=' + encodeURIComponent(token) : '') + '&key=' + encodeURIComponent(key);
      ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 40000), t0 = Date.now();
      let ended = false;
      try {
        const r = await fetch(YT_API + q, { signal: ctl.signal });
        if (!r.ok) { let j = null; try { j = await r.json(); } catch {} const e = new Error(j?.error?.message || 'HTTP ' + r.status); e.status = r.status; e.reason = j?.error?.errors?.[0]?.reason || ''; throw e; }
        quiet = 0; if (!okNow) { okNow = true; h.ok(); }
        const feed = jsonObjects(), dec = new TextDecoder();
        if (r.body?.getReader) { const rd = r.body.getReader(); for (;;) { const { value, done } = await rd.read(); if (done) break; for (const o of feed(dec.decode(value, { stream: true }))) if (handle(o) === 'end') ended = true; } }
        else for (const o of feed(await r.text())) if (handle(o) === 'end') ended = true;
        clearTimeout(t);
        if (ended) return later(find, 30000);
        later(pull, Date.now() - t0 < 1500 ? 2000 : 0); // jos palvelin sulki heti, ei pommiteta
      } catch (e) {
        clearTimeout(t); if (stop) return;
        if (e.status === 403 || e.status === 404 || e.reason === 'liveChatEnded' || e.reason === 'liveChatNotFound') {
          if (/ended|notfound|disabled/i.test(e.reason)) { chatId = null; lost('lähetyksen chat ei ole auki, etsitään uudelleen…'); return later(find, 20000); }
          lost(ytErr(e)); return later(find, e.reason === 'quotaExceeded' ? 300000 : 30000);
        }
        quiet++; lost('yhdistetään uudelleen…'); later(pull, Math.min(30000, 2000 * quiet));
      }
    };
    find();
    return () => { stop = true; clearTimeout(retry); try { ctl?.abort(); } catch {} };
  }


  /* Chat-loki ja diagnostiikka (Ilari 2026-12-18): jokainen saapunut viesti kirjataan, ja peli kertoo, mihin se käytettiin
     tai miksi sitä ei laskettu. Ei näy pelissä. Avaa: osoitteen perään ?debug, tai Ctrl+Shift+L, tai konsolissa JomaChat.debug().
     Konsoliin rivit tulevat aina (console.debug, näkyy "Verbose"-tasolla; ?debug näyttää ne tavallisina). Loki säilyy selaimessa (joma_chatloki). */
  const Log = (() => {
    const KEY = 'joma_chatloki', MAX = 1500, DBG = /[?&]debug\b/.test(location.search);
    let list = [], cur = null, n = 0, saveT = 0, panel = null, drawT = 0, filt = '';
    try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); list = Array.isArray(list) ? list.filter(e => e && typeof e === 'object') : []; } catch { list = []; }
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
      t = t.replace(/\ud83c\udd70/g, 'a').replace(/\ud83c\udd71/g, 'b').replace(/([0-9#*])\ufe0f?\u20e3/g, '$1').replace(/(?:[\u{1F1E6}-\u{1F1FF}]{2})+/gu, ' ').replace(/[\ud83c][\udde6-\uddff]/g, c => String.fromCharCode(97 + c.codePointAt(0) - 0x1f1e6)).replace(/[\ufe0e\ufe0f]/g, '');
      if (meta?.reply) t = t.replace(new RegExp('^@' + meta.reply.replace(/[^\w]/g, '') + '\\b[,:]?\\s*', 'i'), '');
      t = t.replace(/^(?:@[^\s,:]+[,:]?\s+)+(?=\S)/, ''); // "@kaveri b" → "b", myös "@liisa-k b", "@Äijä b" (YouTube) ja "@リサ b"
      t = t.replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f\u200d\s]+(?=[\p{L}\p{N}!])/u, ''); // huom. ei Emoji_Component: siihen kuuluvat numerot // "🍺 b" → "b"
      t = t.replace(/^!\s*(juoma|drink)(?:\s*[:=]\s*|\s+)(?=\S)/i, '!$1 '); // "!juoma: lonkero", "! juoma lonkero"
      return t.replace(/\s+/g, ' ').trim();
    }
    const oliossa = s => s in {} ? s + '_' : s; // nimi "constructor", "toString", "__proto__"… osuisi olion valmiiseen kenttään ja kaataisi tilastot
    function msg(p, ch, user, name, text, uid, meta, g) {
      user = oliossa(String(user)); if (name) name = oliossa(String(name));
      const host = String(user) === String(ch), t = clean(text, meta);
      let ph = ''; try { ph = String(g.phase?.() ?? '') } catch {}
      const e = cur = { n: ++n, t: Date.now(), g: game, p: p === 'kick' ? 'K' : p === 'youtube' ? 'Y' : p === 'hiiri' ? 'H' : 'T', u: user, nm: name, h: host ? 1 : 0, x: t, ph, r: [] };
      if (t !== String(text)) e.raw = String(text).slice(0, 200);
      try {
        if (!host && BOTIT.has(user)) e.r.push('✗ botti, ei pelaaja');
        else if (window.JomaKausi?.chat(ch, user, name, t)) e.r.push('✓ !sija / !liiga: liigatilanne näytetty');
        else if (window.JomaDuel?.chat(ch, user, name, t, uid)) { if (!e.r.length) e.r.push('✓ !valitus-kaksintaistelu käsitteli viestin'); }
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
#jomaLog header{display:flex;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid #263248;font:700 13px var(--font)}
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
        : `<div class="row"><div class="l1">${hhmmss(e.t)} <span class="mu">${escH(e.g)} ${e.p === 'K' ? 'Kick' : e.p === 'Y' ? 'YouTube' : 'Twitch'}${e.ph ? ' · ' + escH(e.ph) : ''}</span> <span class="${e.h ? 'h' : ''}">${escH(e.nm || e.u)}${e.h ? ' (juontaja)' : ''}</span>: ${escH(e.x)}${e.raw ? ` <span class="mu">[alkup. ${escH(e.raw)}]</span>` : ''}</div><div class="l2">${(e.r || []).map(r => `<span class="${r[0] === '✓' ? 'ok' : r[0] === '✗' ? 'no' : 'mu'}">${escH(r)}</span>`).join(' · ')}</div></div>`).join('');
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


  let lastCh = '', redraw = null, live = null; // live = { ch, g, nm }: avoin pelin chat (juontajan hiirivastauksia varten)
  function open(ch, g) {
    ch = String(ch || '').toLowerCase(); lastCh = ch; redraw?.();
    const me = live = { ch, g, nm: '' };
    const acc = accounts(ch), want = active(ch), st = {}, stops = [];
    const tag = p => acc[p] === ch ? '' : ' (' + acc[p] + ')';
    if (!want.length) { g.status?.('Kaikki chat-tilit ovat tyhjiä: kirjoita vähintään yksi tili (Twitch, Kick tai YouTube)'); return { platform: '', onclose: null, close() {} }; }
    let first = true;
    const where = () => want.map(p => LABEL[p]).join(' + ') + (want.length > 1 ? ' -chatteihin' : '-chattiin');
    const show = () => {
      if (want.every(p => st[p] === true)) return g.status?.('Yhdistetty ' + where() + ' #' + ch, true, true); // kolmas: kaikki tilit yhdistetty
      g.status?.(want.map(p => LABEL[p] + tag(p) + ': ' + (st[p] === true ? 'yhdistetty' : st[p] || 'yhdistetään…')).join(' · ') + ' (#' + ch + ')', want.some(p => st[p] === true));
    };
    const hooks = p => ({
      chat: (user, name, text, uid, meta) => { if (user === ch && name) me.nm = name; Log.msg(p, ch, user, name, text, uid, meta || {}, g); },
      ok: () => { st[p] = true; show(); Log.sys(LABEL[p] + ': yhdistetty ' + acc[p] + ' (#' + ch + ')'); if (first) { first = false; g.joined?.(); } },
      lost: why => { st[p] = why; show(); Log.sys(LABEL[p] + ': ' + why); },
      log: t => Log.sys(t)
    });
    g.status?.('Yhdistetään ' + where() + ' #' + ch + '…');
    const fn = { twitch, kick, youtube };
    for (const p of want) stops.push(fn[p](p === 'youtube' ? acc[p] : slug(acc[p]), ch, hooks(p)));
    return { platform: want.join('+'), onclose: null, close() { if (live === me) live = null; stops.forEach(f => f()); } };
  }
  /* Juontajan hiirivastaus (Ilari 2026-12-19): klikkaus pelissä = sama kuin juontaja kirjoittaisi tekstin chattiin.
     Juontaja on aina se kanava, jonka chattia luetaan; nimenä juontajan oma chatnimi (oletus Twitch-tili). */
  function host(text) {
    if (!live) return false;
    const nm = live.nm || accounts(live.ch).twitch || live.ch;
    Log.msg('hiiri', live.ch, live.ch, nm, String(text), '', { mouse: 1 }, live.g);
    return true;
  }

  /* Chat-tilit kanavakentän alle kaikissa peleissä: Twitch, Kick, YouTube (tyhjä = ei seurata) */
  const css = `.jomaTilit{margin:10px 0 4px;padding:10px 12px;border:1px solid rgba(255,255,255,.16);border-radius:14px;background:rgba(255,255,255,.04);font:600 13px/1.2 var(--font);text-align:left}
.jomaTilit .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}.jomaTilit .hd b{font-weight:800}.jomaTilit .hd small{opacity:.6;flex:1;font-weight:500}
.jomaTilit .hd button{all:unset;cursor:pointer;font:600 12px var(--font);opacity:.7;padding:3px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.2)}.jomaTilit .hd button:hover{opacity:1}
.jomaTilit label{display:flex;align-items:center;gap:8px;margin:5px 0}.jomaTilit [hidden]{display:none!important}.jomaTilit label i{font-style:normal;width:74px;flex:none;display:flex;align-items:center;gap:6px}
.jomaTilit label i:before{content:'';width:9px;height:9px;border-radius:50%;background:var(--c)}
.jomaTilit input{flex:1;min-width:0;box-sizing:border-box;padding:7px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.28);color:inherit;font:500 14px var(--font)}
.jomaTilit input:focus{outline:none;border-color:var(--c)}.jomaTilit label.off input{opacity:.55}
.jomaTilit label[data-p=twitch]{--c:#a970ff}.jomaTilit label[data-p=kick]{--c:#53fc18}.jomaTilit label[data-p=youtube],.jomaTilit label[data-p=key]{--c:#ff4e45}
.jomaTilit label[data-p=key] i:before{display:none}.jomaTilit .note{opacity:.6;font-weight:500;font-size:12px;margin:2px 0 0 82px}.jomaTilit .note a{color:inherit}`;
  const PH = { twitch: 'ei seurata', kick: 'ei seurata', youtube: 'ei seurata (@kanava tai lähetyksen osoite)' };
  function mountPanel() {
    const inp = document.getElementById('channel'); if (!inp || document.querySelector('.jomaTilit')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const box = document.createElement('div'); box.className = 'jomaTilit'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Chat-tilit');
    box.innerHTML = '<div class="hd"><b>Chat-tilit</b><small>tyhjä ruutu = sieltä ei seurata</small><button type="button" data-a="reset" title="Twitch ja Kick = kanavan nimi">Oletukset</button></div>'
      + PLATS.map(p => `<label data-p="${p}"><i>${LABEL[p]}</i><input data-p="${p}" autocomplete="off" spellcheck="false"></label>`).join('')
      + '<label data-p="key" hidden><i>API-avain</i><input data-p="key" type="password" autocomplete="off" placeholder="YouTube Data API -avain (tarvitaan kerran)"></label>'
      + '<div class="note" data-n="key" hidden>YouTube-chatin lukeminen vaatii ilmaisen avaimen, ks. <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">Google Cloud</a>. Avain tallentuu vain tähän selaimeen.</div>';
    const cur = () => chOf(inp.value) || lastCh;
    const draw = () => {
      const ch = cur(), a = accounts(ch), y = ytName(inp.value);
      if (y && y[0] === ch && typeof ovAll()[ch]?.youtube !== 'string') a.youtube = '@' + y[1]; // youtube.com/@-osoite kentässä: näytetään jo ennen yhdistämistä
      for (const p of PLATS) {
        const el = box.querySelector(`input[data-p=${p}]`);
        if (document.activeElement !== el) el.value = ch ? a[p] : '';
        el.placeholder = ch ? PH[p] : 'kirjoita ensin kanava'; el.disabled = !ch; el.parentNode.classList.toggle('off', !el.value.trim());
      }
      const needKey = !!(ch && a.youtube) && !YT_KEY, k = box.querySelector('input[data-p=key]');
      k.parentNode.hidden = !needKey; box.querySelector('[data-n=key]').hidden = !needKey || !!ytKey();
      if (document.activeElement !== k) k.value = ytKey() === YT_KEY ? '' : ytKey();
    };
    box.addEventListener('input', e => {
      const p = e.target.dataset.p; if (!p) return;
      if (p === 'key') { try { localStorage.setItem(YK, e.target.value.trim()); } catch {} return draw(); }
      const ch = cur(); if (ch) setAccount(ch, p, e.target.value);
    });
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); const b = document.getElementById('connectBtn'); if (b) b.click(); else inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } });
    box.addEventListener('focusout', () => setTimeout(draw, 0));
    box.onclick = e => { if (e.target.closest('button')?.dataset.a === 'reset') { resetAccounts(cur()); draw(); } };
    inp.addEventListener('input', draw);
    listeners.add(draw); redraw = draw; draw();
    // pikanapit (#streamers) ennen tilejä, jos ne ovat kentän alla samassa laatikossa: kenttä → pikanapit → tilit kaikissa peleissä
    let row = inp.closest('.row') || inp; const sm = document.getElementById('streamers');
    if (sm && sm.parentNode === row.parentNode && (row.compareDocumentPosition(sm) & Node.DOCUMENT_POSITION_FOLLOWING)) row = sm;
    row.parentNode.insertBefore(box, row.nextSibling);
  }
  const BOTIT = new Set(['nightbot', 'streamelements', 'streamlabs', 'moobot', 'fossabot', 'wizebot', 'sery_bot', 'soundalerts', 'streamlootsbot', 'kickbot', 'botrix', 'botrixoficial', 'pokemoncommunitygame', 'own3d']);
  /* Yhteinen vastausten tulkinta. kirjain('b') → 1; -1 = ei vastaus. Kelpaa: a, !a, A), (a), aa, "a varma", 1–8 (5–8 = 1–4: Twitch estää saman viestin toiston).
     Ei kelpaa tavallinen puhe: "bändi", "a-ha", "c'mon", "3 min", "2,50 €", "d:". */
  function kirjain(t) {
    t = String(t ?? '').trim().toLowerCase();
    let m = t.match(/^[!(]*([a-d])\1*(?![\p{L}\p{N}_'’´`:-])/u); if (m) return 'abcd'.indexOf(m[1]);
    m = t.match(/^[!(]*([1-8])\s*[).!]*$/); return m ? (+m[1] - 1) % 4 : -1;
  }
  /* Kuittasiko viesti juoman? "ei juotu vielä" ja "joko juotu?" eivät kuittaa, !juotu kuittaa aina. */
  function juotu(t) {
    t = String(t ?? '').trim();
    if (/^!\s*(?:juotu|juottu|kippis|sk[åa]l|skool|done)(?![\p{L}\p{N}])/iu.test(t)) return true;
    if (/^[🍺🍻🥂🥃🍷🍸🍹\s]+$/u.test(t) && t) return true;
    if (/(?<![\p{L}\p{N}])(?:en|ei|eikä|enkä|emmä|ennen)(?![\p{L}\p{N}])/iu.test(t) || /\?\s*$/.test(t)) return false;
    return /(?<![\p{L}\p{N}])(?:juotu|juottu|juotiin|kippis|skål|skaal|skool|skal|done|tyhjä|tyhja|cheers|hölkyn|holkyn)(?![\p{L}\p{N}])/iu.test(t);
  }
  window.JomaChat = { kirjain, juotu, open, host, hostName: () => live ? live.nm || accounts(live.ch).twitch || live.ch : '', channel: () => live?.ch || '', parse, accounts, setAccount, STREAMERS, label: ch => labelOf(ch || lastCh), onAccounts: f => listeners.add(f),
    clean: Log.clean, mark: Log.mark, ok: r => Log.mark('✓ ' + r), no: r => Log.mark('✗ ' + r), log: () => Log.all(), debug: on => Log.panel(on) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountPanel); else mountPanel();
})();
