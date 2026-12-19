// YouTube-chat (JomaChat): kanavahaku + liveChat/messages/stream valeversiona, tilikentät ja juontajan tunnistus.
// Aja: python3 -m http.server 8650 (repojuuressa) ja node tyokalut/yhteiset/youtube_testi.cjs
const { chromium } = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); let fails = 0;
  const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) fails++; };
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const now = Date.now(), iso = d => new Date(now + d).toISOString(); let opens = 0, calls = [];
  await pg.route('https://youtube.googleapis.com/**', async r => {
    const u = new URL(r.request().url()); calls.push(u.pathname.split('/').pop() + (u.searchParams.get('pageToken') ? '+t' : ''));
    if (u.searchParams.get('key') !== 'AVAIN') return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { message: 'API key not valid', errors: [{ reason: 'badRequest' }] } }) });
    const j = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname.endsWith('/channels')) return j({ items: u.searchParams.get('forHandle') === '@OfficialPappaPelaa' ? [{ id: 'UC' + 'x'.repeat(22) }] : [] });
    if (u.pathname.endsWith('/playlistItems')) return j({ items: [{ contentDetails: { videoId: 'vanhavideo1' } }, { contentDetails: { videoId: 'livevideo11' } }] });
    if (u.pathname.endsWith('/videos')) return j({ items: [{ id: 'vanhavideo1', liveStreamingDetails: { actualEndTime: iso(-9e6) } }, { id: 'livevideo11', snippet: { title: 'Juomapelit' }, liveStreamingDetails: { activeLiveChatId: 'CHAT1' } }] });
    if (u.pathname.endsWith('/stream')) {
      opens++;
      const m = (id, name, text, own, d = 0) => ({ id, snippet: { type: 'textMessageEvent', publishedAt: iso(d), displayMessage: text, textMessageDetails: { messageText: text } }, authorDetails: { displayName: '@' + name, channelId: 'UC' + name, isChatOwner: !!own } });
      const items = opens === 1 ? [m('old', 'vanha', 'b', 0, -60000), m('a1', 'OfficialPappaPelaa', 'moi', 1, 1000), m('a2', 'Kalle_K', ':face-blue-smiling: b', 0, 1000)] : opens === 2 ? [m('a3', 'Ville', '!juotu', 0, 2000)] : [];
      // virta JSON-taulukkona kuten gRPC-transkoodaus
      return r.fulfill({ contentType: 'application/json', body: '[' + JSON.stringify({ nextPageToken: 'T' + opens, items }) + '\n]' });
    }
    r.abort();
  });
  await pg.route(u => !u.href.startsWith('http://localhost') && !u.href.includes('googleapis'), r => r.abort());
  await pg.goto('http://localhost:8650/ristinolla.html?debug'); await sleep(500);
  const btn = await pg.evaluate("[...document.querySelectorAll('#streamers button')].map(b=>b.textContent)");
  ok(btn.includes('OfficialPappaPelaa'), 'pikanappi OfficialPappaPelaa: ' + btn.join(', '));
  await pg.fill('#channel', 'kanava1'); await sleep(50);
  const vals = () => pg.evaluate("[...document.querySelectorAll('.jomaTilit input')].map(i=>i.value)");
  let v = await vals(); ok(v[0] === 'kanava1' && v[1] === 'kanava1' && v[2] === '', 'oletukset Twitch/Kick = nimi, YouTube tyhjä: ' + v.join('|'));
  await pg.fill('.jomaTilit input[data-p=kick]', 'toinen'); await pg.fill('.jomaTilit input[data-p=twitch]', '');
  await pg.fill('#channel', 'muu'); await sleep(50); v = await vals(); ok(v[0] === 'muu' && v[1] === 'muu', 'toinen kanava ei peri muutoksia');
  await pg.fill('#channel', 'kanava1'); await sleep(50); v = await vals(); ok(v[0] === '' && v[1] === 'toinen', 'muutokset muistetaan kanavakohtaisesti: ' + v.join('|'));
  ok(await pg.evaluate("JSON.stringify(JomaChat.accounts('kanava1'))") === '{"twitch":"","kick":"toinen","youtube":""}', 'accounts()');
  // YouTube: avain puuttuu → ilmoitus
  await pg.fill('#channel', 'OfficialPappaPelaa'); await sleep(50); v = await vals();
  ok(v[2] === '@OfficialPappaPelaa', 'PappaPelaa: YouTube valmiina ' + v[2]);
  ok(await pg.evaluate("!document.querySelector('.jomaTilit label[data-p=key]').hidden"), 'API-avainkenttä näkyy kun YouTube on täytetty');
  await pg.fill('.jomaTilit input[data-p=twitch]', ''); await pg.fill('.jomaTilit input[data-p=kick]', '');
  await pg.fill('.jomaTilit input[data-p=key]', 'AVAIN');
  await pg.evaluate("__peli.connect()"); await sleep(2500);
  const st = await pg.evaluate("document.getElementById('status').textContent"); ok(/YouTube/.test(st) && /Yhdistetty/.test(st), 'tila: ' + st);
  ok(await pg.evaluate("window.__irc === undefined"), 'tyhjät Twitch/Kick eivät avanneet yhteyttä');
  await sleep(1500);
  const log = await pg.evaluate("JomaChat.log().filter(e=>!e.s).map(e=>e.p+':'+e.u+(e.h?'(J)':'')+':'+e.x)");
  console.log('  loki', JSON.stringify(log), 'kutsut', calls.slice(0, 8).join(','));
  ok(!log.some(x => /vanha/.test(x)), 'vanha viesti ennen yhdistämistä ohitettiin');
  ok(log.includes('Y:officialpappapelaa(J):moi'), 'kanavan omistaja = juontaja');
  ok(log.includes('Y:kalle_k:b'), 'katsojan viesti, emoji-koodi pois');
  ok(log.includes('Y:ville:!juotu'), 'jatkovirta pageTokenilla');
  ok(calls.includes('stream+t'), 'stream avattiin uudelleen tokenilla');
  ok(!errs.length, 'ei virheitä ' + errs.join('; '));
  await b.close(); console.log(fails ? fails + ' VIRHETTÄ' : 'KAIKKI OK'); process.exit(fails ? 1 : 0);
})();
