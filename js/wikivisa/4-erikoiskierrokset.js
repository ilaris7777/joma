/* Wiki-visa: 4-erikoiskierrokset.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- uudet kierrokset (Ilari 2026-12-18): Järjestä, Arvaa artikkeli, Lähimmäs, kartta, zoomaus, Wiki-kilpajuoksu, chatin sabotaasi ---------- */
const SIMG = { 'vuosiluku': ['tiimalasi', 'tiimalasi'], 'vuosi': ['tiimalasi', 'tiimalasi'], 'kuka olen': ['suurennuslasi', 'suurennuslasi'], 'kuka': ['suurennuslasi', 'suurennuslasi'], 'suosio': ['suosiotaisto', 'maapallo'], 'lause': ['lause', 'kysymys'],
  'jarjesta': ['jarjesta', 'kysymys'], 'valhe': ['valhe', 'kysymys'], 'kartta': ['kartta', 'maapallo'], 'zoom': ['zoomaus', 'suurennuslasi'], 'lahimmas': ['lahimmas', 'tiimalasi'], 'nimittaja': ['nimittaja', 'kysymys'], 'arvaa': ['arvaa', 'tietokirja'], 'kilpa': ['kilpajuoksu', 'maapallo'],
  'finaali': ['finaali', 'pokaali'] };
// kuvat: ensin kierroksen oma kuva (kuvat/wiki/kierrokset), muuten yleinen esine (kuvat/wiki)
function roundImg(q, final) {
  const k = final ? 'finaali' : q?.special || (q?.cmp ? 'cmp' : '');
  if (k === 'cmp') return `<img src="kuvat/wiki/kierrokset/${q.cmp}.webp" alt="" data-fb="kuvat/wiki/kysymys.webp">`;
  const s = SIMG[k]; return s ? `<img src="kuvat/wiki/kierrokset/${s[0]}.webp" alt="" data-fb="kuvat/wiki/${s[1]}.webp">` : '';
}
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.fb && t.src.indexOf(t.dataset.fb) < 0) { t.src = t.dataset.fb; t.removeAttribute('data-fb'); } }, true);
const SPECIALS_ALL = ['vuosiluku', 'kuka olen', 'suosio', 'lause', 'järjestä', 'valhe', 'kartta', 'zoom', 'lahimmas', 'nimittaja', 'arvaa', 'kilpa'];
const SPN2 = { 'järjestä': 'Järjestä', 'jarjesta': 'Järjestä', 'valhe': 'Valhe joukossa', 'kartta': 'Kartta-arvaus', 'zoom': 'Kuvan zoomaus', 'lahimmas': 'Lähimmäs', 'nimittaja': 'Yhteinen nimittäjä', 'arvaa': 'Arvaa artikkeli', 'kilpa': 'Wiki-kilpajuoksu' };
const SPD2 = { 'järjestä': 'Neljä asiaa oikeaan järjestykseen', 'valhe': 'Kolme väitettä on totta, yksi keksitty', 'kartta': 'Mikä kaupunki on kartalla?', 'zoom': 'Kuva loitontuu pikkuhiljaa', 'lahimmas': 'Arvaa luku. Lähin voittaa', 'nimittaja': 'Mikä yhdistää nämä kolme?', 'arvaa': 'Johdanto paljastuu lause kerrallaan', 'kilpa': 'Chat ohjaa linkistä toiseen. Pääseekö maaliin?' };
Object.assign(SPN, SPN2); Object.assign(SPD, SPD2);
const spName = q => q?.special ? (SPN[{ vuosi: 'vuosiluku', kuka: 'kuka olen', jarjesta: 'järjestä' }[q.special] || q.special] || '') : '';
// luvut: suomalainen muoto
const fmtNum = n => { const r = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10; return String(r).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
const yfmt = v => S.q?.num ? fmtNum(v) : String(v);
// chat: luvut, järjestys ja vapaat arvaukset
// luku chatista: tuhaterottimet ("150 000", "150.000", "1,500,000"), "150k", "1,5 milj." ja kysymyksen oma yksikkö; mahdottomat luvut hylätään
function parseNum(t, yks = '') {
  const milj = yks === 'milj.', s = String(t).toLowerCase().replace(/(\d)[\s\u00a0\u202f'’](?=\d{3}(?!\d))/g, '$1');
  const m = s.match(/-?\d+(?:[.,]\d+)*/); if (!m) return null;
  let n = m[0]; const osat = n.replace('-', '').split(/[.,]/); // "1.234": miljoonina kysyttäessä desimaali, muuten tuhaterotin
  if (osat.length > 1 && osat.slice(1).every(o => o.length === 3) && (!milj || osat.length > 2) && osat[0] !== '0') n = n.replace(/[.,]/g, '');
  let y = parseFloat(n.replace(',', '.')); const k = s.slice(m.index + m[0].length).match(/^\s*(k|tuhatta|tuhat|milj\p{L}*|m|mrd|miljardi\p{L}*|km)(?!\p{L}|\/)/u)?.[1] || '';
  const iso = /^(mrd|miljardi)/.test(k) ? 1e9 : /^milj/.test(k) || (k === 'm' && yks === 'asukasta') ? 1e6 : /^tuhat/.test(k) || (k === 'k' && ['asukasta', 'm', 'km', 'milj.'].includes(yks)) || (k === 'km' && yks === 'm') ? 1e3 : 0;
  if (milj) y = iso ? y * iso / 1e6 : y >= 1e5 ? y / 1e6 : y; else if (iso) y *= iso; // "5500000" miljoonina kysyttäessä = 5,5
  return isFinite(y) && y >= 0 && y <= 1e12 ? Math.round(y * 1000) / 1000 : null;
}
// vuosi chatista: ensimmäinen 3–4-numeroinen luku ("1.5.1987", "5 veikkaan 1987"), "500 eaa" ja "-500"; tulevat vuodet eivät kelpaa
function parseYear(t) {
  const s = String(t), e = s.match(/(?<!\d)(\d{1,4})\s*(?:eaa|ekr|e\.\s?kr|bc)/i); if (e) return -e[1];
  const m = s.match(/((?:^|\s)[-−])?(?<!\d)(\d{3,4})(?!\d)/); if (!m) return null;
  const y = m[1] ? -m[2] : +m[2]; return y <= new Date().getFullYear() ? y : null;
}
/* Arvaa artikkeli: mikä chat-viesti on arvaus? Varovainen sääntö: tavallinen juttelu ei saa viedä ketään juomapöytään.
   Oikea vastaus kelpaa täytesanojen kanssa ("onko Iran?"). Vääräksi arvaukseksi lasketaan vain nimi, jonka peli tuntee (maa, kaupunki, henkilö, elokuva, yhtye),
   tai vähintään kaksiosainen isolla kirjoitettu nimi. Komennot, tervehdykset, emojit ja yli 6 sanan viestit eivät ole arvauksia. */
const TAYTE = new Set('onko oisko olisko oliskohan onkohan se on ois olis olisi vois voisi voiskohan varmaan varmaa veikkaan veikkaisin arvaan arvaus arvaisin ehka luulen luulisin etta no eiku siis taa tama tuo sano sanon vastaus vastaan eikos eiko sehan taahan artikkeli joku lol xd'.split(' '));
const JUTTELU = new Set('moi moikka moro hei heippa terve tere iltaa huomenta hello hi hey kiitos kiitti ole hyva hyvaa hyvin helppo helppoa vaikea vaikee vaikeeta vaikeaa tiedan tieda tiia tiija tiennyt tiesin en ei et mina ma sina sa mita mika mikas kuka kukas ketka missa milloin miksi mun mulla sun sulla kaikki kaikille jee jes joo juu kylla okei okay ok nice haha hehe heh hah wow ohho ohhoh hups hitto vittu vitsi paska siisti hauska kiva joku jotain ihan taas nyt viela heti kohta juo juoma juon juotu juokaa kippis skal kappa kekw lul lulw pog pogchamp gg f rip peli pelia pelaa chat juontaja ilaris nirmo omaquu seuraava vihje vihjeet lisaa apua hyi huh hmm hmmm aa niin joo-o game kiss tool yes rush blue the'.split(' '));
let NIMET = null;
function nimet() { // pelin tuntemat nimet; henkilöistä myös sukunimi
  if (NIMET) return NIMET; const W = globalThis.WIKI, kaikki = new Set(), lisaa = n => { const k = WQ.nz(n); if (k.length > 2) kaikki.add(k); };
  const maat = new Set(W.maat.map(x => WQ.nz(x[0])));
  for (const p of ['maat', 'kaupungit', 'elokuvat', 'bandit', 'ihmiset']) W[p].forEach(x => { lisaa(x[0]); if (p === 'ihmiset' && x[0].includes(' ')) lisaa(x[0].split(' ').pop()); });
  return NIMET = { kaikki, maat };
}
const sanat = t => String(t).split(/\s+/).filter(w => WQ.nz(w)), taytteetPois = t => sanat(t).filter(w => !TAYTE.has(WQ.nz(w)) && !JUTTELU.has(WQ.nz(w)));
// kirjoitusvirhe sallitaan vain vähintään 6 merkin nimissä (Irak ei ole Iran), numeroiden pitää täsmätä (Iron Man 2 / 3) eikä arvaus saa olla toisen kohteen nimi (Slovakia / Slovenia)
const fuzzy = (a, b) => { a = WQ.nz(a); b = WQ.nz(b); if (!a || !b) return false; if (a === b) return true; if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 2) return false;
  if (a.replace(/\D/g, '') !== b.replace(/\D/g, '') || nimet().kaikki.has(a)) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length] <= (a.length > 7 ? 2 : 1); };
function arvausOsuu(t, alts) {
  const koko = String(t).trim().replace(/^!\s*/, ''), ilman = x => /^the\s+\S{4}/i.test(x) ? x.replace(/^the\s+/i, '') : x, ok = x => !!x && alts.some(a => fuzzy(x, a) || fuzzy(ilman(x), ilman(a)));
  if (ok(koko)) return true; const w = sanat(koko); if (w.length > 6) return false;
  return ok(w.filter(x => !TAYTE.has(WQ.nz(x))).join(' ')) || ok(taytteetPois(koko).join(' '));
}
function onVeikkaus(t) {
  t = String(t).trim(); if (/^!|@|https?:/i.test(t)) return false;
  const w = sanat(t); if (!w.length || w.length > 6) return false; const koko = WQ.nz(t), N = nimet(); if (w.length > 1 && N.kaikki.has(koko)) return true;
  if (w.some(x => JUTTELU.has(WQ.nz(x)))) return false;
  const r = w.filter(x => !TAYTE.has(WQ.nz(x))); if (!r.length || r.length > 4) return false;
  const k = WQ.nz(r.join('')), iso = r.every(x => /^["”(]?\p{Lu}[\p{Ll}\p{Lu}'’-]*\p{Ll}/u.test(x));
  return N.maat.has(k) || (N.kaikki.has(k) && (k.length > 4 || iso)) || (iso && r.length > 1);
}
function wikiChat(user, name, t, uid) {
  const q = S.q; if (!q) return false; const now = S.phase === 'read' ? 0 : Math.max(0, (performance.now() - S.voteStart) / 1000); // lukuvaiheessa tullut vastaus: aika 0, kuten juontajalla
  if (q.kind === 'year') {
    if (S.votes.has(user)) return JNO('vain ensimmäinen luku lasketaan (oli ' + S.votes.get(user).y + ')'), true;
    const y = q.num ? parseNum(t, q.unit) : parseYear(t); if (y == null) return JNO('viestissä ei ole kelvollista ' + (q.num ? 'lukua' : 'vuosilukua')), true;
    S.votes.set(user, { name, y, t: Math.max(0, now), id: uid || user }); drawVoters(); JOK('vastaus ' + y); return true;
  }
  if (q.kind === 'order') {
    if (S.votes.has(user)) return JNO('vain ensimmäinen järjestys lasketaan'), true; const o = ordP(t); if (!o) return JNO('järjestys pitää olla neljä eri kirjainta a–d (tai 1–4)'), true;
    S.votes.set(user, { name, o, t: Math.max(0, now), id: uid || user }); drawVoters(); JOK('järjestys ' + o); return true;
  }
  if (q.kind === 'pika') {
    if (S.votes.has(user)) return JNO('vain ensimmäinen vastaus lasketaan'), true; const o = pikaP(t); if (!o) return JNO('kolme kirjainta t tai v, esim. tvt'), true;
    S.votes.set(user, { name, o, t: Math.max(0, now), id: uid || user }); drawVoters(); JOK('väitteet ' + o); return true;
  }
  if (q.kind === 'free') {
    const v = S.votes.get(user) || { name, n: 0, ok: false, t: now, id: uid || user, g: '' };
    if (v.ok) return JNO('arvasi jo oikein'), true;
    const ok = arvausOsuu(t, q.alts); if (!ok && !onVeikkaus(t)) return JNO('juttelua, ei arvaus'), true;
    v.n++; v.g = t.slice(0, 40); JOK('arvaus ' + v.n);
    if (ok) { v.ok = true; v.t = now; v.jno = ++S.jno; } else if (lampene(name, t)) JOK('lämpenee');
    S.votes.set(user, v); drawVoters(); return true;
  }
  return false;
}
// juontaja: järjestys numeroilla 1–4 (Arvaa artikkeli -kierroksella juontaja kirjoittaa chattiin kuten muut)
function hostWikiKey(k) {
  const q = S.q; if (!q) return false;
  if (!['read', 'vote'].includes(S.phase) || S.host !== null) return false;
  if (rushOver()) return false;
  if (q.kind === 'order') {
    if (/^[1-4]$/.test(k) && !S.hostY.includes('abcd'[+k - 1])) S.hostY += 'abcd'[+k - 1];
    else if (k === 'Backspace') S.hostY = S.hostY.slice(0, -1); else return false;
    if (S.hostY.length === 4) { S.host = S.hostY; S.hostT = S.phase === 'read' ? 0 : (performance.now() - S.voteStart) / 1000; $('lock').textContent = '✓ Juontajan järjestys lukittu'; $('lock').classList.add('on'); }
    else $('lock').textContent = 'Juontajan järjestys: ' + ('•'.repeat(S.hostY.length) || '_') + ' · näppäile 1–4';
    return true;
  }
  return false;
}
// järjestys: montako kuudesta parista on oikein päin (yksi väärään kohtaan siirtynyt ei vie kaikkea)
const orderScore = o => { if (!o) return 0; let n = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (S.q.order.indexOf(o[i]) < S.q.order.indexOf(o[j])) n++; return n; };
const orderPts = s => ({ 6: 150, 5: 100, 4: 50 })[s] || 0;
function showTallyOrder() {
  S.phase = 'counting'; $('afmt').classList.add('hidden'); const q = S.q;
  const all = [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t);
  showOv('tally otally', `<div class="thead"><div><div class="kick">Järjestä</div><h2>${esc(q.text)}</h2><div class="sub" id="tsub">Chatin järjestykset…</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="oitems">${q.items.map((it, i) => `<div class="oitem" data-c="${'abcd'[i]}"><b>${'ABCD'[i]}</b><span>${esc(it)}</span><em></em></div>`).join('')}</div>
    <div class="ychips" id="ychips"></div>`);
  const step = all.length ? Math.max(60, Math.min(240, 3200 / all.length)) : 0; let t = 500;
  if (S.host) all.unshift(['__host', { name: hostName(), o: S.host, host: 1 }]);
  all.forEach(([u, v]) => later(() => { $('ychips').insertAdjacentHTML('beforeend', `<span class="chip ${v.host ? 'host' : ''}" data-u="${esc(u)}">${v.host ? '🎙 ' : ''}${esc(v.name)} <small>${v.o.toUpperCase()}</small></span>`); tiivista($('ychips')); }, t += step));
  later(() => { $('tsub').textContent = `${S.votes.size} vastausta.`; setP('Laskenta', null, 'Vastaukset laskettu!'); wait(2, revealOrder, 'Paljasta oikea järjestys'); }, t + 600);
}
function resultsOrder() {
  const final = S.qi + 1 === S.total, rows = [], wrong = [];
  S.votes.forEach((v, u) => { const s = orderScore(v.o), ok = s >= 4; rows.push({ name: v.name, p: orderPts(s), d: 0, a: 1, c: s === 6 ? 1 : 0 }); if (!ok) wrong.push({ u, name: v.name }); });
  const hs = orderScore(S.host), hostOk = hs >= 4;
  rows.push({ name: hostName(), p: orderPts(hs), d: 0, a: S.host === null ? 0 : 1, c: hs === 6 ? 1 : 0 });
  record(rows); bank(rows);
  S.drinkers = kerays({ wrong, host: !hostOk, hostNone: S.host === null, bonus: null, final });
  return { hostOk, hs, perfect: [...S.votes.values()].filter(v => v.o === S.q.order).map(v => v.name) };
}
function revealOrder() {
  S.phase = 'reveal'; const q = S.q, R = resultsOrder();
  $('tsub').textContent = 'Oikea järjestys on…'; setP('Paljastus', null, 'Oikea järjestys on…');
  [...q.order].forEach((c, k) => later(() => { const el = document.querySelector(`.oitem[data-c="${c}"]`); if (!el) return; el.style.order = k; el.classList.add('on'); el.querySelector('em').textContent = (k + 1) + '. · ' + (q.facts[k]?.[1] || ''); }, 700 + k * 700));
  later(() => {
    Nirmo.result(); puraTiivistys($('ychips')); const yhd = chatJarjestys([...S.votes.values()].map(v => v.o)); otteluPisteet(yhd && orderScore(yhd), S.host === null ? null : R.hs, 4);
    document.querySelectorAll('#ychips .chip[data-u]').forEach(el => { const u = el.dataset.u, v = u === '__host' ? { o: S.host } : S.votes.get(u); const s = orderScore(v?.o); el.classList.add(s >= 4 ? 'okc' : 'badc'); el.insertAdjacentHTML('beforeend', ` <small>${s}/6</small>`); });
    $('tsub').innerHTML = `<span id="tsong">${esc(q.ans)}</span><div>${R.perfect.length ? 'Täysin oikein: <b>' + esc(joinNames(R.perfect.slice(0, 5))) + '</b>' : 'Kukaan ei saanut täysin oikein.'} · vähintään 4/6 paria oikein päin pelastaa${yhd ? ` · chat yhdessä ${orderScore(yhd)}/6` : ''}</div>`;
    $('opts').innerHTML = q.order.split('').map((c, k) => `<div class="opt right"><div class="l">${k + 1}</div><span>${esc(q.items['abcd'.indexOf(c)])}</span><span class="pct">${esc(q.facts[k]?.[1] || '')}</span></div>`).join('');
    setP('Oikea vastaus', q.ans, ''); $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : `Juontaja: ${R.hs}/6 paria oikein`; $('lock').classList.toggle('on', R.hostOk);
    tiivista($('ychips')); showFact(); later(() => { tvTo($('tvSlot')); tiivista($('ychips')); }, 300); afterReveal('Kaikki selvisivät!');
  }, 700 + 4 * 700 + 400);
}
// Arvaa artikkeli: johdanto lause kerrallaan, ensimmäiset oikeat chatissa ja juontajan aika
function introClues(text, ans, alts = [ans]) {
  if (!text) return null; const t = text.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const sents = lauseet(t).filter(s => s.length > 20).slice(0, 5); if (sents.length < 2) return null;
  const piilo = sents.map(s => alts.reduce((x, a) => peita(x, a), s)); // myös lyhyet nimet (U2) ja rinnakkaisnimet (USA)
  return piilo.some(s => alts.some(a => nakyy(s, a))) ? null : piilo;
}
function showTallyFree() {
  S.phase = 'counting'; $('afmt').classList.add('hidden'); const q = S.q;
  const ok = [...S.votes.entries()].filter(([, v]) => v.ok).sort((a, b) => a[1].t - b[1].t || a[1].jno - b[1].jno), bad = [...S.votes.entries()].filter(([, v]) => !v.ok);
  showOv('tally', `<div class="thead"><div><div class="kick">Arvaa artikkeli</div><h2>Kuka tai mikä oli oikea vastaus?</h2><div class="sub" id="tsub">${ok.length} arvasi oikein, ${bad.length} arvasi väärin.</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="tcols two"><div class="tcol"><div class="th" style="grid-template-columns:minmax(0,1fr) auto"><span>Oikein (nopein ensin)</span><span class="n">${ok.length}</span></div><div class="chips" id="okc"></div></div><div class="tcol"><div class="th" style="grid-template-columns:minmax(0,1fr) auto"><span>Väärin</span><span class="n">${bad.length}</span></div><div class="chips" id="badc"></div></div></div>`);
  let t = 600; const step = Math.max(60, Math.min(240, 3200 / Math.max(1, ok.length + bad.length)));
  ok.forEach(([u, v]) => later(() => { $('okc').insertAdjacentHTML('beforeend', `<span class="chip" data-u="${esc(u)}">${esc(v.name)} <small>${sek(omaAika(v.t))} s</small></span>`); tiivista($('okc')); }, t += step));
  bad.forEach(([u, v]) => later(() => { $('badc').insertAdjacentHTML('beforeend', `<span class="chip" data-u="${esc(u)}">${esc(v.name)} <small>${esc(v.g)}</small></span>`); tiivista($('badc')); }, t += step));
  later(() => wait(2, revealFree, 'Paljasta vastaus'), t + 500);
}
function revealFree() {
  S.phase = 'reveal'; const q = S.q, final = S.qi + 1 === S.total, rows = [], wrong = [];
  const first = [...S.votes.values()].filter(v => v.ok).map(v => ({ name: v.name, t: omaAika(v.t) })).sort((a, b) => a.t - b.t)[0]; const hostWin = S.host !== null && S.hostOk && (!first || S.hostT <= first.t);
  S.votes.forEach((v, u) => { rows.push({ name: v.name, p: v.ok ? pts(v.t) : 0, d: 0, a: 1, c: v.ok ? 1 : 0 }); if (!v.ok) wrong.push({ u, name: v.name }); });
  rows.push({ name: hostName(), p: S.host !== null && S.hostOk ? pts(S.hostT, true) : 0, d: 0, a: S.host !== null || S.hostGuess ? 1 : 0, c: S.hostOk ? 1 : 0 });
  record(rows); bank(rows);
  S.drinkers = kerays({ wrong, host: !hostWin, hostNone: S.host === null && !S.hostGuess, bonus: null, final });
  Nirmo.result(); ottelu(S.votes.size ? S.votes.size - wrong.length >= S.votes.size / 2 : null, S.host === null && !S.hostGuess ? null : !!S.hostOk);
  $('tsub').innerHTML = `<span id="tsong">${esc(q.ans)}</span><div>${first ? `Chatista nopein: <b>${esc(first.name)}</b> (${sek(first.t)} s)` : 'Kukaan chatissa ei arvannut.'} · ${hostWin ? 'juontaja ehti ensin!' : !S.hostOk ? (S.hostGuess ? 'juontaja ei arvannut oikein' : 'juontaja ei vastannut') : 'chat ehti ennen juontajaa'}</div>`;
  $('opts').innerHTML = `<div class="yearbox right"><span>Oikea vastaus</span><b class="txt">${esc(q.ans)}</b></div>`;
  setP('Oikea vastaus', q.ans, ''); $('lock').textContent = hostWin ? 'Juontaja voitti chatin' : 'Juontaja kerää huikan'; $('lock').classList.toggle('on', hostWin);
  tiivista($('okc'), $('badc')); showFact(); later(() => { tvTo($('tvSlot')); tiivista($('okc'), $('badc')); }, 300); afterReveal('Kaikki arvasivat!');
}
function afterReveal(allOk) {
  $('tsub').insertAdjacentHTML('beforeend', kerattyHtml(allOk)); jatka(8);
}
// chatin sabotaasi: oikeat vastaukset kartuttavat yhteistä pankkia, komennoilla voi kiusata juontajaa
const sek = t => t.toFixed(1).replace('.', ',');
const SABO = { tuplaa: [6, 'Tuplahuikka: jos juontaja vastaa väärin, hän kerää kaksi huikkaa'], piilota: [4, 'Piilotus: juontaja ei näe yhtä vaihtoehtoa ennen äänestystä'], kiire: [3, 'Kiire: juontajalla on 6 sekuntia aikaa lukita vastaus'] };
function bank(rows) { if (PREFS.sabo === false) return; const n = rows.filter(r => r.c && r.name !== hostName()).length; S.bank = Math.min(30, (S.bank || 0) + n); drawBank(); }
// sabotaasi osuu vain kysymykseen, johon se vaikuttaa: muuten se jää odottamaan seuraavaa sopivaa (chat on maksanut siitä). SABO_KAY: 4c-sabotaasit.js
function saboJako(q, uusi) { const kaikki = { ...(uusi ? S.saboNext : S.sabo) }, nyt = {}, myoh = uusi ? {} : { ...S.saboNext }; for (const k in kaikki) (SABO_KAY[k](q) ? nyt : myoh)[k] = 1;
  S.sabo = Object.keys(nyt).length ? nyt : null; S.saboNext = Object.keys(myoh).length ? myoh : null; if (!uusi) drawBank(); }
function saboCmd(user, name, raw) {
  const m = raw.toLowerCase().match(/^!([a-z]+)\b/); if (!m || !Object.hasOwn(SABO, m[1]) || PREFS.sabo === false || !S.total || ['setup', 'mentions', 'end', 'loop'].includes(S.phase)) return false;
  if (S.qi + 1 >= S.total) return toast('Finaalissa ei enää sabotoida'), true;
  if (m[1] === 'tuplaa' && S.qi + 2 >= S.total) return toast('Finaalissa kertyy jo kaksi huikkaa, !tuplaa ei enää auta'), true;
  const k = m[1], [cost, desc] = SABO[k]; S.saboVotes ??= {}; const set = S.saboVotes[k] ??= new Set(); set.add(user);
  const need = Math.max(2, Math.ceil(.15 * Math.max(1, S.votes?.size || 0)));
  if ((S.saboNext || {})[k]) return true;
  if (Object.keys(S.saboNext || {}).length > 1) { toast('Seuraavassa kysymyksessä on jo kaksi sabotaasia'); return true; }
  if ((S.bank || 0) < cost) { toast(`Chatin pankissa ${S.bank || 0} pistettä, !${k} maksaa ${cost}`); return true; }
  if (set.size < need) { toast(`!${k}: ${set.size}/${need} katsojaa mukana`); return true; }
  S.bank -= cost; (S.saboNext ??= {})[k] = 1; S.saboVotes[k] = new Set(); toast('Sabotaasi! ' + desc); drawBank(); return true;
}
const mul = final => (final ? 2 : 1) * (S.sabo?.tuplaa && !final ? 2 : 1);
const rushMs = () => 6000 + (['abc', 'order', 'pika'].includes(S.q?.kind) ? JomaVaihto.KESTO * 1000 : 0); // 6 s siitä, kun vaihtoehdot ovat kokonaan näkyvissä
const rushOver = () => S.sabo?.kiire && ['abc', 'order', 'pika', 'year'].includes(S.q?.kind) && S.readAt && performance.now() - S.readAt > rushMs();
// Wiki-kilpajuoksu: linkit haetaan suomenkielisestä Wikipediasta, chat äänestää !1/!2/!3
const WAPI = p => fetch('https://fi.wikipedia.org/w/api.php?' + new URLSearchParams(Object.assign({ format: 'json', origin: '*', formatversion: 2 }, p)), { signal: AbortSignal.timeout(7000) }).then(r => r.json());
async function wikiLinks(title) {
  const r = await WAPI({ action: 'query', prop: 'links', titles: title, plnamespace: 0, pllimit: 'max', redirects: 1 });
  const pg = r?.query?.pages?.[0]; return { title: pg?.title || title, links: (pg?.links || []).map(l => l.title).filter(t => !/^\d|\d{3,}|luettelo|^Luokka/i.test(t)) };
}
async function raceStart(q) { // palauttaa kilpajuoksun tilan tai null, jos Wikipedia ei vastaa
  try {
    const [a, maali, back] = await Promise.all([wikiLinks(q.start), WAPI({ action: 'query', titles: q.target, redirects: 1 }).then(r => r?.query?.pages?.[0]?.title).catch(() => null), WAPI({ action: 'query', list: 'backlinks', bltitle: q.target, blnamespace: 0, bllimit: 'max', blfilterredir: 'nonredirects' })]);
    if (!a.links.length) throw 0;
    return { goal: maali || q.target, at: a.title, links: a.links, near: new Set((back?.query?.backlinks || []).map(b => b.title)), path: [a.title], step: 0, max: 5, voters: new Map() };
  } catch { return null; }
}
function raceOpts() {
  const R = S.race, q = S.q; const L = R.links.filter(t => !R.path.includes(t));
  const pick = L.filter(t => t === q.target || t === R.goal).slice(0, 1);
  const near = shuffle(L.filter(t => R.near.has(t))); if (pick.length < 1 && near.length) pick.push(near[0]);
  for (const t of shuffle(L)) { if (pick.length >= 3) break; if (!pick.includes(t)) pick.push(t); }
  return shuffle(pick);
}
function raceStep() {
  const R = S.race, q = S.q; R.opts = raceOpts(); S.phase = 'rvote'; S.rv = new Map(); R.kiinni = false;
  if (!R.opts.length) return raceEnd(false, 'Umpikuja: artikkelista ei päässyt eteenpäin.'); // yksikin linkki riittää jatkamaan
  const vara = streamDelay(); let left = 8 + vara; // katsoja näkee kellon viiveellä: ääniä otetaan vastaan viiveen verran nollan jälkeen, joten askeleen viimeisetkin äänet ehtivät
  const draw = full => { const c = R.opts.map((_, i) => [...S.rv.values()].filter(v => v === i).length);
    if (!full && document.querySelector('#ov .rgo')) { [...document.querySelectorAll('#ov .rgo .opt')].forEach((el, i) => { el.querySelector('.fill').style.width = (S.rv.size ? 100 * c[i] / S.rv.size : 0) + '%'; el.querySelector('.pct').textContent = c[i]; }); return; } // äänet päivittyvät paikallaan, ettei liukuanimaatio ala alusta joka äänellä
    showOv('race', `<div class="kick">Wiki-kilpajuoksu · askel ${R.step + 1} / ${R.max}</div><h2>${esc(R.at)} <span class="arrow">→</span> <span class="tgt">${esc(q.target)}</span></h2>
      <div class="rpath">${R.path.map(p => `<span>${esc(p)}</span>`).join('<i>›</i>')}</div>
      <div class="sub">Mihin artikkeliin mennään? Kirjoita chattiin !1, !2 tai !3 · <b id="rtime">${Math.max(0, left - vara)}</b> s</div>
      <div class="gopts rgo" style="width:min(900px,100%)">${R.opts.map((o, i) => `<div class="opt"><div class="fill" style="width:${S.rv.size ? 100 * c[i] / S.rv.size : 0}%"></div><div class="l">${i + 1}</div><span>${esc(o)}</span><span class="pct">${c[i]}</span></div>`).join('')}</div>`); };
  S.raceDraw = () => draw(); draw(true); bots('rvote'); Beat.play(100, .5);
  clearInterval(S.gIv); const iv = S.gIv = setInterval(() => { left--; const el = $('rtime'); if (el) el.textContent = Math.max(0, left - vara); if (left > 0) return; clearInterval(iv); Beat.stop(); R.kiinni = true; // myöhässä tullut ääni ei enää muuta näkyvää tulosta
    const c = R.opts.map((_, i) => [...S.rv.values()].filter(v => v === i).length); const max = Math.max(...c); const win = shuffle(R.opts.map((_, i) => i).filter(i => c[i] === max))[0];
    S.rv.forEach((_, u) => { R.voters.set(u, (R.voters.get(u) || 0) + 1); if (u !== S.channel && u !== '__h') S.pelaajat.set(u, { u, id: R.ids?.get(u) || u, name: R.names?.get(u) || u }); });
    R.havinneet = [...S.rv].filter(([u, v]) => v !== win && u !== S.channel && u !== '__h').map(([u]) => ({ u, id: R.ids?.get(u), name: R.names?.get(u) || u })); // viimeisen askeleen hävinneet linkit
    [...document.querySelectorAll('#ov .gopts .opt')].forEach((el, i) => el.classList.add(i === win ? 'right' : 'wrong'));
    const go = R.opts[win]; R.path.push(go); R.step++;
    const maalissa = t => t === q.target || t === R.goal, loppui = () => S.race !== R || S.phase !== 'rvote'; // loppui: peli lopetettiin haun aikana
    if (maalissa(go)) return later(() => raceEnd(true), 1600);
    wikiLinks(go).then(r => { if (loppui()) return;
      if (maalissa(r.title)) { R.path[R.path.length - 1] = r.title; return later(() => raceEnd(true), 1600); } // linkki oli ohjaus maaliartikkeliin
      if (R.step >= R.max) return later(() => raceEnd(false), 1600);
      R.at = r.title; R.links = r.links; wait(2.5, raceStep, 'Seuraava askel');
    }).catch(() => { if (!loppui()) later(() => raceEnd(false, R.step >= R.max ? '' : 'Wikipedia ei vastannut.'), 800); });
  }, 1000);
}
function raceVote(user, t, name, uid) { if (S.race.kiinni) return JNO('askeleen äänestys on jo päättynyt'); if (name) (S.race.names ??= new Map()).set(user, name); if (uid) (S.race.ids ??= new Map()).set(user, uid); const v = aani123(t); if (v < 0) return JNO('kilpajuoksussa vain !1, !2 tai !3'); if (S.rv.has(user)) return JNO('on jo äänestänyt tällä askeleella'); if (v >= S.race.opts.length) return JNO('linkkiä ' + (v + 1) + ' ei ole'); S.rv.set(user, v); S.raceDraw?.(); JOK('kilpajuoksuääni ' + (v + 1)); }
function raceEnd(ok, why) {
  const R = S.race, q = S.q, final = S.qi + 1 === S.total;
  const osuus = n => ok ? Math.round(100 * n / Math.max(1, R.step)) : 0, ch = String(S.channel || '').toLowerCase(), hn = R.voters.get(ch) || 0; // pisteet sen mukaan, monellako askeleella äänesti
  const rows = [...R.voters].filter(([u]) => u !== ch).map(([u, n]) => ({ name: R.names?.get(u) || u.replace(/^[bt]_/, ''), p: osuus(n), d: 0, a: 1, c: ok ? 1 : 0 }));
  rows.push({ name: hostName(), p: osuus(hn), d: 0, a: hn ? 1 : 0, c: ok && hn ? 1 : 0 }); record(rows);
  S.votes = new Map(); S.drinkers = kerays({ wrong: ok || why ? [] : R.havinneet || [], host: ok, hostNone: false, bonus: null, final }); S.phase = 'reveal'; // maali = juontaja kerää, eksyminen = viimeisen risteyksen väärään äänestäneet (ei, jos Wikipedia petti)
  showOv('race', `<div class="kick">Wiki-kilpajuoksu</div><h2 class="${ok ? 'okt' : 'badt'}">${ok ? 'Maalissa!' : 'Ei päästy maaliin'}</h2><div class="rpath big">${R.path.map(p => `<span>${esc(p)}</span>`).join('<i>›</i>')}</div>
    <div class="sub">${ok ? `Chat pääsi kohteeseen ${esc(q.target)} ${R.step} askeleella.` : why || R.max + ' askelta ei riittänyt.'}</div><div class="sub" id="tsub"></div>`);
  Nirmo.result(); ottelu(ok, why ? null : !ok); $('tsub').insertAdjacentHTML('beforeend', kerattyHtml('')); jatka(7);
}
// juomapöytä: väärin vastanneet siirtyvät baaripöytään, kukin oman juomansa ääreen
const nextLbl = () => S.qi + 1 >= S.total ? 'Pelin päätös' : 'Seuraava kysymys';
