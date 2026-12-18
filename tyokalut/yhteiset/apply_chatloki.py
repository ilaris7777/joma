#!/usr/bin/env python3
"""Chat-loki ja juontajan viestit (Ilari 2026-12-18): jokainen chattiviesti rekisteröidään ja peli kertoo
JomaChat-lokiin (joma-yhteinen.js), mihin viesti käytettiin tai miksi sitä ei laskettu. Juontajan chattivastaus
hyväksytään kaikissa vastausmuodoissa koko vastausajan. Aja repojuuresta: python3 tyokalut/yhteiset/apply_chatloki.py"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MARK = 'JomaChat-loki'

def patch(fn, pairs, optional=False):
    p = os.path.join(ROOT, fn)
    if not os.path.exists(p): print(fn, 'puuttuu'); return
    s = open(p, encoding='utf8').read()
    if MARK in s: print(fn, 'jo tehty'); return
    for a, b in pairs:
        if s.count(a) != 1:
            if optional: print(fn, 'ohitettu:', a[:70].replace('\n', ' ')); continue
            sys.exit(f'{fn}: kohtaa ei löytynyt / useita: {a[:90]!r}')
        s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s); print(fn, 'ok')

# ---------- Wiki-visa ----------
WV_ON_OLD = """function onChat(user, name, text, uid) {
  const hostU = S.channel && user === S.channel, raw = text.trim();
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.*))?$/i); // !juoma ei koskaan ole ääni
  if (dm) { S.tipSeen?.add(uid || user); return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || ''); }
  if (!hostU && !user.startsWith('__')) noteNew(uid || user, name);
  const am = raw.match(/^!(?:vastaa|answer|v)\\s+(.+)/i);
  if (am) return askAnswer(user, name, am[1]);
  const nmm = raw.match(/^!nimi\\s+(pois|päälle|paalle|on|off)\\s*$/i); // Nirmon nimikuittausten esto omalle nimelle
  if (nmm) return Nirmo.nameOpt(uid || user, /pois|off/i.test(nmm[1]));
  if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone', 'reveal'].includes(S.phase)) { if (S.phase !== 'reveal') drinkChat(user, name, text); return; }
  if (saboCmd(user, name, raw)) return;
  if (hostU && !['gvote', 'rvote'].includes(S.phase)) { hostChat(raw); return; } // juontaja: chattivastaus = juontajan vastaus; aihe- ja kilpajuoksuäänestys kuten muilla
  const t = text.trim().toLowerCase();
  if (S.phase === 'gvote') { const m = t.match(/^!?([123])(?![\\w])/); if (m && !S.gvotes.has(user)) { S.gvotes.set(user, +m[1] - 1); drawGVote(); } return; }
  if (S.phase === 'rvote') { raceVote(user, t); return; }
  if (S.phase !== 'vote' && S.phase !== 'grace') return;
  if (wikiChat(user, name, raw, uid)) return;
  const m = t.match(/^!?([abcd1234])(?![\\w])/); if (!m || S.votes.has(user)) return;
  const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.q?.opts?.length || 4)) return;
  S.votes.set(user, { name, i, t: (performance.now() - S.voteStart) / 1000, id: uid || user });
  drawVoters();
}"""
WV_ON_NEW = """// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
const ordP = t => { const s = String(t).toLowerCase().replace(/^!/, '').replace(/[\\s,.;:>\\-–→/|]+/g, '').replace(/[1-4]/g, d => 'abcd'[+d - 1]); return /^[abcd]{4}$/.test(s) && new Set(s).size === 4 ? s : null; };
function onChat(user, name, text, uid) {
  const hostU = S.channel && user === S.channel, raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim();
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.*))?$/i); // !juoma ei koskaan ole ääni
  if (dm) { S.tipSeen?.add(uid || user); JOK('!juoma'); return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || ''); }
  if (!hostU && !user.startsWith('__')) noteNew(uid || user, name);
  const am = raw.match(/^!(?:vastaa|answer|v)\\s+(.+)/i);
  if (am) { JOK('!vastaa (Nirmon kysymys)'); return askAnswer(user, name, am[1]); }
  const nmm = raw.match(/^!nimi\\s+(pois|päälle|paalle|on|off)\\s*$/i); // Nirmon nimikuittausten esto omalle nimelle
  if (nmm) { JOK('!nimi'); return Nirmo.nameOpt(uid || user, /pois|off/i.test(nmm[1])); }
  if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone', 'reveal'].includes(S.phase)) {
    if (S.phase === 'reveal') return JNO('vastausaika on jo päättynyt (paljastus)');
    JOK('juomapöydän viesti (!juotu / kommentti)'); drinkChat(user, name, raw); return;
  }
  if (saboCmd(user, name, raw)) return JOK('sabotaasikomento');
  if (hostU && !['gvote', 'rvote'].includes(S.phase)) { hostChat(raw); return; } // juontaja: chattivastaus = juontajan vastaus; aihe- ja kilpajuoksuäänestys kuten muilla
  const t = raw.toLowerCase();
  if (S.phase === 'gvote') { const m = t.match(/^!?([123])(?![\\w])/); if (!m) return JNO('aiheäänestyksessä vain 1, 2 tai 3'); if (S.gvotes.has(user)) return JNO('on jo äänestänyt aihetta'); S.gvotes.set(user, +m[1] - 1); drawGVote(); return JOK('aiheääni ' + m[1]); }
  if (S.phase === 'rvote') { raceVote(user, t); return; }
  const early = S.phase === 'read' && S.q && S.q.kind !== 'race'; // vastaus jo kysymyksen luvun aikana (pieni striimiviive): lasketaan, aika 0
  if (!early && S.phase !== 'vote' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')');
  if (wikiChat(user, name, raw, uid)) { if (early && S.votes.get(user)) S.votes.get(user).t = 0; return; }
  const m = t.match(/^!?([abcd1234])(?![\\w])/); if (!m) return JNO('ei A–D-vastaus'); if (S.votes.has(user)) return JNO('vain ensimmäinen vastaus lasketaan (oli ' + 'ABCD'[S.votes.get(user).i] + ')');
  const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.q?.opts?.length || 4)) return JNO('vaihtoehtoa ' + 'ABCD'[i] + ' ei ole tässä kysymyksessä');
  S.votes.set(user, { name, i, t: early ? 0 : Math.max(0, (performance.now() - S.voteStart) / 1000), id: uid || user });
  drawVoters(); JOK('vastaus ' + 'ABCD'[i]);
}"""

WV_HOST_OLD = """function hostChat(raw) {
  const q = S.q, t = raw.trim(), lt = t.toLowerCase();
  if (!q || !['read', 'vote', 'grace'].includes(S.phase) || S.host !== null || rushOver()) return;
  const now = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000;
  const lock = (v, txt) => { S.host = v; S.hostT = now; $('lock').textContent = '✓ ' + txt + ' (chat)'; $('lock').classList.add('on'); drawVoters(); };
  if (q.kind === 'abc') { const m = lt.match(/^!?([abcd1234])(?![\\w])/); if (!m) return; const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i < q.opts.length) lock(i, 'Juontajan vastaus lukittu'); return; }
  if (q.kind === 'year') {
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return; }
    else { const ym = t.match(/(?:^|[^\\d])(\\d{1,4})(?!\\d)\\s*(eaa|ekr|bc|eKr)?/i); if (!ym || (!ym[2] && ym[1].length < 3)) return; y = +ym[1] * (ym[2] ? -1 : 1); }
    S.hostY = String(y); lock(y, `Juontajan ${q.num ? 'luku' : 'vuosi'} lukittu (piilossa)`); return;
  }
  if (q.kind === 'order') { const m = lt.replace(/[\\s,\\-]/g, '').match(/^!?([abcd]{4})$/); if (!m || new Set(m[1]).size < 4) return; S.hostY = m[1]; lock(m[1], 'Juontajan järjestys lukittu (piilossa)'); return; }
  if (q.kind === 'free') { if (q.alts.some(a => fuzzy(t.replace(/^!/, ''), a))) { S.hostOk = true; S.hostChatOk = true; lock(1, `Juontaja arvasi oikein chatissa (${now.toFixed(1)} s)`); sfx('ok'); } return; }
}"""
WV_HOST_NEW = """function hostChat(raw) {
  const q = S.q, t = raw.trim(), lt = t.toLowerCase();
  if (!q) return JNO('juontaja: ei kysymystä käynnissä (' + (S.phase || '–') + ')');
  if (!['read', 'vote', 'grace'].includes(S.phase)) return JNO('juontaja: ei vastausaikaa nyt (' + S.phase + ')');
  if (S.host !== null && q.kind !== 'free') return JNO('juontaja on jo vastannut tähän kysymykseen');
  if (rushOver()) return JNO('juontaja: KIIRE-sabotaasi, 6 s aika loppui');
  const now = S.phase === 'read' || !S.voteStart || S.voteStart < S.readAt ? 0 : (performance.now() - S.voteStart) / 1000;
  const lock = (v, txt) => { S.host = v; S.hostT = now; $('lock').textContent = '✓ ' + txt + ' (chat)'; $('lock').classList.add('on'); drawVoters(); JOK('JUONTAJAN vastaus: ' + txt); };
  if (q.kind === 'abc') { const m = lt.match(/^!?([abcd1234])(?![\\w])/); if (!m) return JNO('juontaja: ei A–D-vastaus'); const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i < q.opts.length) lock(i, 'Juontajan vastaus lukittu: ' + 'ABCD'[i]); else JNO('juontaja: vaihtoehtoa ' + 'ABCD'[i] + ' ei ole'); return; }
  if (q.kind === 'year') {
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return JNO('juontaja: viestissä ei ole lukua'); }
    else { const ym = t.match(/(?:^|[^\\d])(\\d{1,4})(?!\\d)\\s*(eaa|ekr|bc|eKr)?/i); if (!ym || (!ym[2] && ym[1].length < 3)) return JNO('juontaja: viestissä ei ole vuosilukua'); y = +ym[1] * (ym[2] ? -1 : 1); }
    S.hostY = String(y); lock(y, `Juontajan ${q.num ? 'luku' : 'vuosi'} lukittu (piilossa)`); return;
  }
  if (q.kind === 'order') { const o = ordP(lt); if (!o) return JNO('juontaja: järjestys pitää olla neljä eri kirjainta a–d tai numeroa 1–4'); S.hostY = o; lock(o, 'Juontajan järjestys lukittu (piilossa)'); return; }
  if (q.kind === 'free') {
    if (S.hostChatOk) return JNO('juontaja arvasi jo oikein');
    if (q.alts.some(a => fuzzy(t.replace(/^!/, ''), a))) { S.hostOk = true; S.hostChatOk = true; lock(1, `Juontaja arvasi oikein chatissa (${now.toFixed(1)} s)`); sfx('ok'); return; }
    S.hostGuess = (S.hostGuess || 0) + 1; if (S.host === null) $('lock').textContent = `Juontajan arvaus ${S.hostGuess}: ”${t.slice(0, 30)}” ei osunut, arvaa uudelleen`;
    return JOK('JUONTAJAN arvaus kirjattu, ei osunut');
  }
  JNO('juontaja: tämän kierroksen vastausta ei voi antaa chatissa');
}"""

WV_WIKI = [
("""    if (S.votes.has(user)) return true;
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return true; }
    else { const ym = t.match(/(?:^|[^\\d])(\\d{1,4})(?!\\d)\\s*(eaa|ekr|bc|eKr)?/i); if (!ym) return true; y = +ym[1] * (ym[2] ? -1 : 1); if (!ym[2] && ym[1].length < 3) return true; }
    S.votes.set(user, { name, y, t: now, id: uid || user }); drawVoters(); return true;""",
"""    if (S.votes.has(user)) return JNO('vain ensimmäinen luku lasketaan (oli ' + S.votes.get(user).y + ')'), true;
    let y;
    if (q.num) { y = parseNum(t); if (y == null) return JNO('viestissä ei ole lukua'), true; }
    else { const ym = t.match(/(?:^|[^\\d])(\\d{1,4})(?!\\d)\\s*(eaa|ekr|bc|eKr)?/i); if (!ym) return JNO('viestissä ei ole vuosilukua'), true; y = +ym[1] * (ym[2] ? -1 : 1); if (!ym[2] && ym[1].length < 3) return JNO('vuosiluvussa alle 3 numeroa'), true; }
    S.votes.set(user, { name, y, t: Math.max(0, now), id: uid || user }); drawVoters(); JOK('vastaus ' + y); return true;"""),
("""    if (S.votes.has(user)) return true; const m = t.replace(/[\\s,\\-]/g, '').match(/^!?([abcd]{4})$/); if (!m || new Set(m[1]).size < 4) return true;
    S.votes.set(user, { name, o: m[1], t: now, id: uid || user }); drawVoters(); return true;""",
"""    if (S.votes.has(user)) return JNO('vain ensimmäinen järjestys lasketaan'), true; const o = ordP(t); if (!o) return JNO('järjestys pitää olla neljä eri kirjainta a–d (tai 1–4)'), true;
    S.votes.set(user, { name, o, t: Math.max(0, now), id: uid || user }); drawVoters(); JOK('järjestys ' + o); return true;"""),
("""    if (v.ok) return true; v.n++; v.g = t.slice(0, 40);""", """    if (v.ok) return JNO('arvasi jo oikein'), true; v.n++; v.g = t.slice(0, 40); JOK('arvaus ' + v.n);"""),
]
WV_RACE = [("""function raceVote(user, t) { const m = t.match(/^!?([123])(?![\\w])/); if (!m || S.rv.has(user) || +m[1] > S.race.opts.length) return; S.rv.set(user, +m[1] - 1); S.raceDraw?.(); }""",
"""function raceVote(user, t) { const m = t.match(/^!?([123])(?![\\w])/); if (!m) return JNO('kilpajuoksussa vain !1, !2 tai !3'); if (S.rv.has(user)) return JNO('on jo äänestänyt tällä askeleella'); if (+m[1] > S.race.opts.length) return JNO('linkkiä ' + m[1] + ' ei ole'); S.rv.set(user, +m[1] - 1); S.raceDraw?.(); JOK('kilpajuoksuääni ' + m[1]); }""")]
WV_OPEN = [("ws = JomaChat.open(ch, { chat: onChat, status, joined:", "ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase, joined:")]
# juontajan ohjeet: chatti kelpaa kaikissa muodoissa
WV_HINTS = [
("""$('lock').textContent = q.kind === 'year' ? `Juontaja: näppäile ${q.num ? 'luku' : 'vuosi'} ja paina Enter (voit lukita jo nyt)` : q.kind === 'order' ? 'Juontaja: näppäile järjestys numeroilla 1–4, vanhin ensin' : q.kind === 'free' ? 'Juontaja: sano vastauksesi ääneen ja paina heti Enter' :""",
 """$('lock').textContent = q.kind === 'year' ? `Juontaja: kirjoita ${q.num ? 'luku' : 'vuosi'} chattiin kuten muut (voit vastata jo nyt)` : q.kind === 'order' ? 'Juontaja: kirjoita järjestys chattiin kuten muut (esim. bdac)' : q.kind === 'free' ? 'Juontaja: kirjoita arvauksesi chattiin kuten muut' :"""),
("""$('lock').textContent = q.kind === 'year' ? `Juontaja: näppäile ${q.num ? 'luku' : 'vuosi'} ja paina Enter` : q.kind === 'order' ? 'Juontaja: näppäile järjestys 1–4' : q.kind === 'free' ? 'Juontaja: sano vastaus ääneen ja paina Enter' :""",
 """$('lock').textContent = q.kind === 'year' ? `Juontaja: kirjoita ${q.num ? 'luku' : 'vuosi'} chattiin` : q.kind === 'order' ? 'Juontaja: kirjoita järjestys chattiin' : q.kind === 'free' ? 'Juontaja: kirjoita arvaus chattiin' :"""),
]
WV_READ = [("hideOv(); const q = S.q; S.phase = 'read'; S.readAt = performance.now();", "hideOv(); const q = S.q; S.phase = 'read'; S.readAt = S.voteStart = performance.now();")]
WV_RESET = [("S.hostOk = null; S.hostChatOk = false; S.readAt = 0; S.race = null;", "S.hostOk = null; S.hostChatOk = false; S.hostGuess = 0; S.readAt = 0; S.race = null; S.voteStart = 0;")]

patch('wikivisa.html', [(WV_ON_OLD, WV_ON_NEW), (WV_HOST_OLD, WV_HOST_NEW)] + WV_WIKI + WV_RACE + WV_OPEN + WV_HINTS + WV_RESET + WV_READ)

# ---------- Biisivisa ----------
BV_ON_OLD = """function onChat(user, name, text, uid) {
  const hostU = S.channel && user === S.channel, raw = text.trim();
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.*))?$/i); // !juoma ei koskaan ole ääni
  if (dm) { S.tipSeen?.add(uid || user); return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || ''); }
  if (!hostU && !user.startsWith('__')) noteNew(uid || user, name);
  const am = raw.match(/^!(?:vastaa|answer|v)\\s+(.+)/i);
  if (am) return askAnswer(user, name, am[1]);
  const nmm = raw.match(/^!nimi\\s+(pois|päälle|paalle|on|off)\\s*$/i); // Nirmon nimikuittausten esto omalle nimelle
  if (nmm) return Nirmo.nameOpt(uid || user, /pois|off/i.test(nmm[1]));
  if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone', 'reveal'].includes(S.phase)) { if (S.phase !== 'reveal') drinkChat(user, name, text); return; }
  if (hostU && !['gvote', 'rvote'].includes(S.phase)) { hostChat(raw); return; } // juontaja: chattivastaus = juontajan vastaus; aihe- ja kilpajuoksuäänestys kuten muilla
  const t = text.trim().toLowerCase();
  if (S.phase === 'gvote') { const m = t.match(/^!?([123])(?![\\w])/); if (m && !S.gvotes.has(user)) { S.gvotes.set(user, +m[1] - 1); drawGVote(); } return; }
  if (S.phase !== 'vote' && S.phase !== 'grace') return;
  const m = t.match(/^!?([abcd1234])(?![\\w])/); if (!m || S.votes.has(user)) return;
  const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.opts?.length || 4)) return;
  S.votes.set(user, { name, i, t: (performance.now() - S.voteStart) / 1000, id: uid || user });
  drawVoters();
}"""
BV_ON_NEW = """// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu
const JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);
function onChat(user, name, text, uid) {
  const hostU = S.channel && user === S.channel, raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim();
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.*))?$/i); // !juoma ei koskaan ole ääni
  if (dm) { S.tipSeen?.add(uid || user); JOK('!juoma'); return drinkCmd(hostU ? '__host' : (uid || user), hostU ? hostName() : name, dm[1] || ''); }
  if (!hostU && !user.startsWith('__')) noteNew(uid || user, name);
  const am = raw.match(/^!(?:vastaa|answer|v)\\s+(.+)/i);
  if (am) { JOK('!vastaa (Nirmon kysymys)'); return askAnswer(user, name, am[1]); }
  const nmm = raw.match(/^!nimi\\s+(pois|päälle|paalle|on|off)\\s*$/i); // Nirmon nimikuittausten esto omalle nimelle
  if (nmm) { JOK('!nimi'); return Nirmo.nameOpt(uid || user, /pois|off/i.test(nmm[1])); }
  if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone', 'reveal'].includes(S.phase)) {
    if (S.phase === 'reveal') return JNO('vastausaika on jo päättynyt (paljastus)');
    JOK('juomapöydän viesti (!juotu / kommentti)'); drinkChat(user, name, raw); return;
  }
  if (hostU && !['gvote', 'rvote'].includes(S.phase)) { hostChat(raw); return; } // juontaja: chattivastaus = juontajan vastaus; aihe- ja kilpajuoksuäänestys kuten muilla
  const t = raw.toLowerCase();
  if (S.phase === 'gvote') { const m = t.match(/^!?([123])(?![\\w])/); if (!m) return JNO('genreäänestyksessä vain 1, 2 tai 3'); if (S.gvotes.has(user)) return JNO('on jo äänestänyt genreä'); S.gvotes.set(user, +m[1] - 1); drawGVote(); return JOK('genreääni ' + m[1]); }
  if (S.phase !== 'vote' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'fade', 'countdown'].includes(S.phase) ? ': vaihtoehdot eivät ole vielä näkyvissä' : ''));
  const m = t.match(/^!?([abcd1234])(?![\\w])/); if (!m) return JNO('ei A–D-vastaus'); if (S.votes.has(user)) return JNO('vain ensimmäinen vastaus lasketaan (oli ' + 'ABCD'[S.votes.get(user).i] + ')');
  const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1; if (i >= (S.opts?.length || 4)) return JNO('vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');
  S.votes.set(user, { name, i, t: (performance.now() - S.voteStart) / 1000, id: uid || user });
  drawVoters(); JOK('vastaus ' + 'ABCD'[i]);
}"""
BV_HOST_OLD = """function hostChat(raw) {
  const m = raw.toLowerCase().match(/^!?([abcd1234])(?![\\w])/); if (!m) return;
  const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1;
  if (!['vote', 'grace'].includes(S.phase) || S.host !== null || i >= S.opts.length) return;
  S.host = i; S.hostT = (performance.now() - S.voteStart) / 1000;
  $('lock').textContent = '✓ Juontajan vastaus lukittu (chat)'; $('lock').classList.add('on'); drawVoters();
}"""
BV_HOST_NEW = """function hostChat(raw) {
  const m = raw.toLowerCase().match(/^!?([abcd1234])(?![\\w])/);
  if (!['vote', 'grace'].includes(S.phase)) return JNO('juontaja: ei vastausaikaa nyt (' + (S.phase || '–') + ')' + (['listen', 'fade', 'countdown'].includes(S.phase) ? ', vaihtoehdot tulevat STOPin jälkeen' : ''));
  if (!m) return JNO('juontaja: ei A–D-vastaus');
  const i = 'abcd'.includes(m[1]) ? 'abcd'.indexOf(m[1]) : +m[1] - 1;
  if (S.host !== null) return JNO('juontaja on jo vastannut (' + 'ABCD'[S.host] + ')');
  if (i >= S.opts.length) return JNO('juontaja: vaihtoehtoa ' + 'ABCD'[i] + ' ei ole');
  S.host = i; S.hostT = (performance.now() - S.voteStart) / 1000;
  $('lock').textContent = '✓ Juontajan vastaus lukittu (chat)'; $('lock').classList.add('on'); drawVoters(); JOK('JUONTAJAN vastaus ' + 'ABCD'[i]);
}"""
patch('biisivisa.html', [(BV_ON_OLD, BV_ON_NEW), (BV_HOST_OLD, BV_HOST_NEW),
  ("ws = JomaChat.open(ch, { chat: onChat, status, joined:", "ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase, joined:")])

# ---------- Ristinolla ----------
JDEF = "// JomaChat-loki: jokainen viesti kirjataan (Ctrl+Shift+L tai ?debug), ja tässä kerrotaan mihin se meni tai miksi sitä ei laskettu\nconst JOK = r => window.JomaChat?.ok?.(r), JNO = r => window.JomaChat?.no?.(r);\n"
RN_ON_OLD = """function onChat(user, name, text, uid) {
  if (uid) UIDS.set(user, uid);
  const raw = text.trim(), t = raw.toLowerCase();
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.{1,30}))?$/i);
  if (dm) { const v = (dm[1] || '').trim(); if (!v) return; if (/^(?:pois|reset|auto)$/i.test(v)) S.juomat.delete(user); else S.juomat.set(user, v, name); return; }
  if (/^!?(?:juotu|juotu!|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)) return drank(user, name);
  if (S.phase === 'lobby') {
    if (/^!pelaa ?1?$/i.test(raw) || /^!join$/i.test(raw)) return join(user, name);
    if (/^!pois$/i.test(raw)) return leave(user);
    return;
  }
  if (/^!pelaa ?1?$/i.test(raw) && !S.players.has(user) && S.phase !== 'connect') return toast(`${esc(name)}: turnaus on jo alkanut, seuraavaan pääsee mukaan`);
  if (S.phase === 'bet') {
    const m = t.match(/^!?(\\d)(?!\\d)/); // Twitch estää saman viestin kahdesti putkeen: numerot vaihtuvat otteluittain
    if (!m || !S.cur) return;
    const pick = S.betPair.indexOf(+m[1]); if (pick < 0) return;
    if (user === S.cur.a || user === S.cur.b) return; // ottelijat eivät veikkaa omaa otteluaan
    S.bets.set(user, { name, pick }); drawBets(); return;
  }
  if (S.phase === 'play') {
    const who = [S.cur.a, S.cur.b][S.turn]; if (user !== who) return;
    const mv = parseMove(t); if (!mv) return;
    tryMove(mv[0], mv[1]);
  }
}"""
RN_ON_NEW = JDEF + """function onChat(user, name, text, uid) {
  if (uid) UIDS.set(user, uid);
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(), t = raw.toLowerCase();
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.{1,30}))?$/i);
  if (dm) { const v = (dm[1] || '').trim(); if (!v) return JNO('!juoma ilman juoman nimeä'); if (/^(?:pois|reset|auto)$/i.test(v)) S.juomat.delete(user); else S.juomat.set(user, v, name); return JOK('!juoma ' + v); }
  if (/^!?(?:juotu|juotu!|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)) { JOK('juomakuittaus'); return drank(user, name); }
  if (S.phase === 'lobby') {
    if (/^!pelaa ?1?$/i.test(raw) || /^!join$/i.test(raw)) { JOK('!pelaa'); return join(user, name); }
    if (/^!pois$/i.test(raw)) { JOK('!pois'); return leave(user); }
    return;
  }
  if (/^!pelaa ?1?$/i.test(raw) && !S.players.has(user) && S.phase !== 'connect') { JNO('turnaus on jo alkanut'); return toast(`${esc(name)}: turnaus on jo alkanut, seuraavaan pääsee mukaan`); }
  if (S.phase === 'bet') {
    const m = t.match(/^!?(\\d)(?!\\d)/); // Twitch estää saman viestin kahdesti putkeen: numerot vaihtuvat otteluittain
    if (!m || !S.cur) return JNO('veikkauksessa vain numero');
    const pick = S.betPair.indexOf(+m[1]); if (pick < 0) return JNO('numero ' + m[1] + ' ei ole tämän ottelun veikkausnumero (' + S.betPair.join('/') + ')');
    if (user === S.cur.a || user === S.cur.b) return JNO('ottelija ei veikkaa omaa otteluaan'); // ottelijat eivät veikkaa omaa otteluaan
    S.bets.set(user, { name, pick }); drawBets(); return JOK('veikkaus ' + m[1]);
  }
  if (S.phase === 'play') {
    const who = [S.cur.a, S.cur.b][S.turn]; if (user !== who) return JNO(S.cur.a === user || S.cur.b === user ? 'ei ole sinun vuorosi' : 'ei pelaa tätä ottelua');
    const mv = parseMove(t); if (!mv) return JNO('ei ruutu (esim. c3)');
    JOK('siirto ' + COLS[mv[0]] + (mv[1] + 1)); tryMove(mv[0], mv[1]);
  }
}"""
patch('ristinolla.html', [(RN_ON_OLD, RN_ON_NEW),
  ("function drank(user, name) {\n  if (S.phase !== 'result') return;\n  const d = S.drinkers.find(x => x.id === user && !x.done); if (!d) return;",
   "function drank(user, name) {\n  if (S.phase !== 'result') return JNO('ei juomisvaihe nyt');\n  const d = S.drinkers.find(x => x.id === user && !x.done); if (!d) return JNO('ei juotavaa (ei pöydässä tai jo kuitattu)');"),
  ("  if (S.board[k]) { $('feed').textContent = `${COLS[x]}${y + 1} on jo varattu. Valitse toinen ruutu.`; return; }",
   "  if (S.board[k]) { JNO('ruutu on jo varattu'); $('feed').textContent = `${COLS[x]}${y + 1} on jo varattu. Valitse toinen ruutu.`; return; }"),
  ("ws = JomaChat.open(ch, { chat: onChat, status });", "ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });")])

# ---------- Megaruksi ----------
MR_ON_OLD = """  const raw = text.trim().replace(/[\\u{E0000}-\\u{E007F}\\u200b-\\u200d]/gu, '').trim(), t = raw.toLowerCase();
  S.names.set(user, name);
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.{1,30}))?$/i);
  if (dm) { const v = (dm[1] || '').trim(); if (!v) return; if (/^(?:pois|reset|auto)$/i.test(v)) S.juomat.delete(user); else S.juomat.set(user, v, name); return; }
  if (/^!?(?:juotu|juotu!|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)) return drank(user, name);
  const jm = t.match(/^!(?:pelaa|join)\\s*([12])?\\b/);
  if (jm) return join(user, name, jm[1] ? +jm[1] - 1 : -1);
  if (/^!pois\\b/.test(t)) return leave(user);
  const cm = t.match(/^!tsemppaa\\s*([12])/);
  if (cm) return cheer(user, +cm[1] - 1);
  if (S.choice) { const n = firstNum(t); if (n != null && choiceVote(user, n)) return; }
  if (S.phase === 'bet') {
    const n = firstNum(t); if (n == null || inMatch(user)) return;
    const i = S.betNums.indexOf(n); if (i < 0) return;
    S.bets.set(user, { name, pick: i }); drawBets(); return;
  }
  if (S.phase === 'play' && !S.choice && !S.ended) {
    if (user !== curPlayer()) return;
    command(t);
  }
}"""
MR_ON_NEW = """  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim().replace(/[\\u{E0000}-\\u{E007F}\\u200b-\\u200d]/gu, '').trim(), t = raw.toLowerCase();
  S.names.set(user, name);
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.{1,30}))?$/i);
  if (dm) { const v = (dm[1] || '').trim(); if (!v) return JNO('!juoma ilman juoman nimeä'); if (/^(?:pois|reset|auto)$/i.test(v)) S.juomat.delete(user); else S.juomat.set(user, v, name); return JOK('!juoma ' + v); }
  if (/^!?(?:juotu|juotu!|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)) { JOK('juomakuittaus'); return drank(user, name); }
  const jm = t.match(/^!(?:pelaa|join)\\s*([12])?\\b/);
  if (jm) { JOK('!pelaa'); return join(user, name, jm[1] ? +jm[1] - 1 : -1); }
  if (/^!pois\\b/.test(t)) { JOK('!pois'); return leave(user); }
  const cm = t.match(/^!tsemppaa\\s*([12])/);
  if (cm) { JOK('!tsemppaa ' + cm[1]); return cheer(user, +cm[1] - 1); }
  if (S.choice) { const n = firstNum(t); if (n != null && choiceVote(user, n)) return JOK('valintaääni ' + n); }
  if (S.phase === 'bet') {
    const n = firstNum(t); if (n == null) return JNO('veikkauksessa vain numero'); if (inMatch(user)) return JNO('pelaaja ei veikkaa omaa matsiaan');
    const i = S.betNums.indexOf(n); if (i < 0) return JNO('numero ' + n + ' ei ole veikkausnumero (' + S.betNums.join('/') + ')');
    S.bets.set(user, { name, pick: i }); drawBets(); return JOK('veikkaus ' + n);
  }
  if (S.phase === 'play' && !S.choice && !S.ended) {
    if (user !== curPlayer()) return JNO(inMatch(user) ? 'ei ole sinun vuorosi' : 'ei pelaa tätä matsia');
    JOK('pelikomento'); command(t);
  }
}"""
patch('megaruksi.html', [(MR_ON_OLD, MR_ON_NEW), ("function onChat(user, name, text, uid) {", JDEF + "function onChat(user, name, text, uid) {"),
  ("function drank(user, name) {\n  const mine = S.drinkers.filter(x => x.id === user && !x.done); if (!mine.length) return;",
   "function drank(user, name) {\n  const mine = S.drinkers.filter(x => x.id === user && !x.done); if (!mine.length) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');"),
  ("ws = JomaChat.open(ch, { chat: onChat, status });", "ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });")])

# ---------- Labyrintti (valmis HTML + lähde) ----------
LB_ON_OLD = """function onChat(user, name, text, uid) {
  const raw = String(text).trim(); if (uid) UIDS.set(user, uid);
  if (!S.seen.has(user)) { S.seen.set(user, name); if (S.phase === 'lobby') drawHere(); }
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.*))?$/i);
  if (dm) return drinkCmd(user, name, (dm[1] || '').trim());
  if (/^!?(?:juotu|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)) return drank(user);
  if (/^!sumu\\b/i.test(raw)) return sabotage(user, name);
  if (S.phase !== 'play' && S.phase !== 'grace') return; // grace: striimin viiveellä tulevat vastaukset
  const p = parseAnswer(raw); if (p < 0) return;
  answer(user, name, p);
}"""
LB_ON_NEW = JDEF + """function onChat(user, name, text, uid) {
  const raw = (window.JomaChat?.clean ? JomaChat.clean(text) : String(text)).trim(); if (uid) UIDS.set(user, uid);
  if (!S.seen.has(user)) { S.seen.set(user, name); if (S.phase === 'lobby') drawHere(); }
  const dm = raw.match(/^!(?:drink|juoma)(?:\\s+(.*))?$/i);
  if (dm) { JOK('!juoma'); return drinkCmd(user, name, (dm[1] || '').trim()); }
  if (/^!?(?:juotu|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)) { JOK('juomakuittaus'); return drank(user); }
  if (/^!sumu\\b/i.test(raw)) { JOK('!sumu'); return sabotage(user, name); }
  if (S.phase !== 'play' && S.phase !== 'grace') return JNO('ei vastausaikaa nyt (' + (S.phase || '–') + ')'); // grace: striimin viiveellä tulevat vastaukset
  const p = parseAnswer(raw); if (p < 0) return JNO('ei reittivastaus A–D');
  answer(user, name, p); JOK((isHost(user) ? 'JUONTAJAN ' : '') + 'reitti ' + 'ABCD'[p]);
}"""
for fn in ['labyrintti.html', 'tyokalut/labyrintti/lab_game.js']:
    patch(fn, [(LB_ON_OLD, LB_ON_NEW)] + ([("ws = JomaChat.open(ch, { chat: onChat, status });", "ws = JomaChat.open(ch, { chat: onChat, status, phase: () => S.phase });")]))

# ---------- !juotu ennen juomisen alkua (Ilari 2026-12-18: "peli väittää että kukaan ei juonut") ----------
# Aikainen kuittaus ei enää katoa: se kirjataan odottamaan ja merkitään juoduksi heti, kun juominen alkaa
# (Twitch ei päästä samaa viestiä uudelleen 30 s sisällä, joten uusintakuittaus ei usein edes onnistu).
MARK2 = 'kuittaus odottaa'
def patch2(fn, pairs):
    p = os.path.join(ROOT, fn)
    if not os.path.exists(p): print(fn, 'puuttuu'); return
    s = open(p, encoding='utf8').read()
    if MARK2 in s: print(fn, '!juotu jo tehty'); return
    for a, b in pairs:
        if s.count(a) != 1: sys.exit(f'{fn}: kohtaa ei löytynyt / useita: {a[:90]!r}')
        s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s); print(fn, '!juotu ok')

VISA_KIP = [("""    if (!card.done && (!['drinking', 'drinkdone'].includes(S.phase) || (at0 && performance.now() - at0 < KIP_EARLY * 1000))) return feed(name, text.slice(0, 80), pick(R.early, name), 'late');""",
"""    if (!card.done && (!['drinking', 'drinkdone'].includes(S.phase) || (at0 && performance.now() - at0 < KIP_EARLY * 1000))) { // liian aikaisin: kirjataan, ei hukata (kuittaus odottaa)
      if (card.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua');
      card.pend = true; Bar.repaint(isHost ? '__host' : user); JOK('juomakuittaus kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa');
      return feed(name, text.slice(0, 80), `${name}: kuittaus kirjattu ⏳ Merkitään juoduksi, kun juomisaika alkaa.`, 'late');
    }
    if (card.done) JNO('on jo kuitannut juoman'); else JOK('juomakuittaus ✓');"""),
("const KIP_EARLY = 2;", """setInterval(() => { // etuajassa kuitatut merkitään juoduiksi, kun juomisen ajastin on käynyt KIP_EARLY s (ei aikaa, ei ennätystä)
  if (!['drinking', 'drinkdone'].includes(S.phase) || !S.dk) return; const now = performance.now();
  S.dk.forEach((c, u) => { const at = S.dkAt?.get(u); if (!c.pend || c.done || !at || now - at < KIP_EARLY * 1000) return;
    c.pend = false; c.done = true; c.late = false; c.rank = (S.dkN = (S.dkN || 0) + 1); c.t = null; Bar.repaint(u);
    if (u !== '__host') { const w = S.drinkers?.wrong?.find(x => x.u === u), nm = w?.name || u, r = kipRow(u, nm); r.n++; r.streak++; r.maxStreak = Math.max(r.maxStreak, r.streak); recordKip(nm, null); feed(nm, '!juotu', `✓ ${nm}: etuajassa tullut kuittaus merkitty juoduksi`); } });
}, 400);
const KIP_EARLY = 2;"""),
]
patch2('wikivisa.html', VISA_KIP)
patch2('biisivisa.html', VISA_KIP)

KIP_RE_OLD1 = "/^!?(?:juotu|juotu!|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)"
KIP_RE_OLD2 = "/^!?(?:juotu|kippis|skål|skool|done|tyhjä|tyhja)\\b/i.test(raw)"
KIP_RE = "/(?:^|[\\s!.,:;])(?:juotu|juottu|juotiin|kippis|skål|skaal|skool|done|tyhjä|tyhja|cheers)(?![a-zåäö])|^[🍺🍻\\s]+$/iu.test(raw)"
patch2('ristinolla.html', [(KIP_RE_OLD1, KIP_RE),
  ("  if (!S.drinkStart || performance.now() - S.drinkStart < 2000) return early(user, name); // kuittaus vasta juomisen alettua: alle 2 s on kirjoitettu ennen tätä vaihetta",
   "  if (!S.drinkStart || performance.now() - S.drinkStart < 2000) { if (d.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua'); d.pend = true; JOK('kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa'); return toast(`⏳ ${esc(name || user)}: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu`, 3000); } // kuittaus odottaa: ei hukata"),
  ("const earlyNag = new Map();", """setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s KIPPIS!-merkin jälkeen (ei aikaa, ei ennätystä)
  if (S.phase !== 'result' || !S.drinkStart || performance.now() - S.drinkStart < 2000 || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); toast(`🍻 ${esc(d.name)}: etuajassa tullut kuittaus merkitty juoduksi`, 2500); } }); drawDrinkers();
}, 400);
const earlyNag = new Map();""")])
patch2('megaruksi.html', [(KIP_RE_OLD1, KIP_RE),
  ("  const d = mine.find(x => performance.now() - x.t0 >= 2000); if (!d) return early(user, name);",
   "  const d = mine.find(x => performance.now() - x.t0 >= 2000); if (!d) { const p = mine.find(x => !x.pend); if (!p) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua'); p.pend = true; JOK('kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa'); return toast(`⏳ ${esc(name || user)}: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu`, 3000); } // kuittaus odottaa: ei hukata"),
  ("const earlyNag = new Map();", """setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s lähtölaskennan jälkeen (ei aikaa, ei ennätystä)
  const now = performance.now(), due = (S.drinkers || []).filter(d => d.pend && !d.done && now - d.t0 >= 2000); if (!due.length) return;
  due.forEach(d => { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); toast(`🍻 ${esc(d.name)}: etuajassa tullut kuittaus merkitty juoduksi`, 2500); }); if (S.phase === 'result') drawDrinkers();
}, 400);
const earlyNag = new Map();""")])
LAB_KIP = [(KIP_RE_OLD2, KIP_RE),
  ("""  const d = S.drinkers.find(x => x.user === user && !x.done); if (!d) return;
  if (S.phase !== 'bar' || !S.drinkStart || performance.now() - S.drinkStart < 2000 / SP) { // vasta kun juominen on alkanut (alle 2 s = kirjoitettu ennen tätä vaihetta)
    const t = performance.now(); if (S.phase === 'bar' && t - (d.nag || -1e9) > 8000) { d.nag = t; feed(`⏳ <b>${esc(d.name)}</b>, malta! Juominen ei ole vielä alkanut. Kirjoita <code>!juotu</code> vasta KIPPIS!-merkin jälkeen.`); }
    return;
  }""", """  const d = S.drinkers.find(x => x.user === user && !x.done); if (!d) return JNO('ei juotavaa (ei juojissa tai jo kuitattu)');
  if (S.phase !== 'bar') return JNO('ei juomisvaihe nyt (' + S.phase + ')');
  if (!S.drinkStart || performance.now() - S.drinkStart < 2000 / SP) { // ennen KIPPIS!-merkkiä: kuittaus odottaa, ei hukata
    if (d.pend) return JNO('kuittaus jo kirjattu, odottaa juomisen alkua');
    d.pend = true; JOK('kirjattu etuajassa: merkitään juoduksi, kun juominen alkaa');
    return feed(`⏳ <b>${esc(d.name)}</b>: kuittaus kirjattu, merkitään juoduksi kun KIPPIS! on annettu.`);
  }"""),
  ("function drank(user) {", """setInterval(() => { // etuajassa kuitatut merkitään juoduiksi 2 s KIPPIS!-merkin jälkeen (ei aikaa, ei ennätystä)
  if (S.phase !== 'bar' || !S.drinkStart || performance.now() - S.drinkStart < 2000 / SP || !S.drinkers?.some(d => d.pend && !d.done)) return;
  S.drinkers.forEach(d => { if (d.pend && !d.done) { d.pend = false; d.done = true; d.f = null; recordKip(d.name, null); feed(`🍻 <b>${esc(d.name)}</b>: etuajassa tullut kuittaus merkitty juoduksi`); } });
  drawSeats(false); if (S.drinkers.every(x => x.done)) feed('✅ Kaikki lasit tyhjinä. Hyvin juotu!');
}, 400);
function drank(user) {""")]
patch2('labyrintti.html', LAB_KIP)
patch2('tyokalut/labyrintti/lab_game.js', LAB_KIP)

# ---------- testikahva vain ?debug-osoitteella (chatloki_testi2.cjs) ----------
HOOK = "if (/[?&]debug\\b/.test(location.search)) window.__peli = { S, connect }; // vain ?debug: chat-lokin testit\n})();"
for fn in ['ristinolla.html', 'megaruksi.html', 'tyokalut/labyrintti/lab_game.js']:
    p = os.path.join(ROOT, fn); s = open(p, encoding='utf8').read()
    if 'window.__peli' in s: print(fn, 'kahva jo'); continue
    i = s.rfind('})();'); assert i > 0
    s = s[:i] + HOOK + s[i + 5:]; open(p, 'w', encoding='utf8').write(s); print(fn, 'kahva ok')

# ---------- Ristinolla: !pelaa / !pois sallii perään mitä tahansa (esim. "!pelaa 🍺") ----------
p = os.path.join(ROOT, 'ristinolla.html'); s = open(p, encoding='utf8').read()
if 'pelaa|join)(?![a-zåäö])' not in s:
    for a, b in [("if (/^!pelaa ?1?$/i.test(raw) || /^!join$/i.test(raw)) { JOK('!pelaa');", "if (/^!(?:pelaa|join)(?![a-zåäö])/i.test(raw)) { JOK('!pelaa');"),
                 ("if (/^!pois$/i.test(raw)) { JOK('!pois'); return leave(user); }\n    return;", "if (/^!pois(?![a-zåäö])/i.test(raw)) { JOK('!pois'); return leave(user); }\n    return JNO('aulassa vain !pelaa, !pois, !juoma');"),
                 ("if (/^!pelaa ?1?$/i.test(raw) && !S.players.has(user)", "if (/^!(?:pelaa|join)(?![a-zåäö])/i.test(raw) && !S.players.has(user)")]:
        assert s.count(a) == 1, a; s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s); print('ristinolla !pelaa ok')

# ---------- lokin sanamuodot: tavallinen juttelu ei ole "ei laskettu", kuittauksen tulos kerrotaan ----------
for fn in ['ristinolla.html', 'megaruksi.html', 'labyrintti.html', 'tyokalut/labyrintti/lab_game.js']:
    p = os.path.join(ROOT, fn); s = open(p, encoding='utf8').read()
    if 'juomakuittaus ✓ aika' in s: print(fn, 'sanat jo'); continue
    s = s.replace("{ JOK('juomakuittaus'); return drank(", "{ return drank(")
    s = s.replace("return JNO('aulassa vain !pelaa, !pois, !juoma');", "return window.JomaChat?.mark?.('– tavallinen chattiviesti (aulassa komennot !pelaa, !pois, !juoma)');")
    for a in ["d.done = true; const f = Math.round((performance.now() - S.drinkStart) / 100) / 10; d.f = f; sfx.drink();",
              "d.done = true; const f = Math.round((performance.now() - (d.t0 || S.drinkStart)) / 100) / 10; d.f = f; sfx.drink();",
              "d.done = true; d.f = Math.round((performance.now() - S.drinkStart) / 100) / 10; sfx.drink();"]:
        if s.count(a) == 1: s = s.replace(a, a + " JOK('juomakuittaus ✓ aika ' + d.f + ' s');")
    assert 'juomakuittaus ✓ aika' in s, fn
    open(p, 'w', encoding='utf8').write(s); print(fn, 'sanat ok')
