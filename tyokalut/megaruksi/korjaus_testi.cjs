// Megaruksin regressiotesti (katselmus 2026-12-24): komennot, suojat, peili, ajan kelaus, kesken jäänyt matsi, jono, juomat.
// Aja repojuuresta: node tyokalut/megaruksi/korjaus_testi.cjs (oma palvelin, kestää alle minuutin)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), TYYPIT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYYPIT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(+process.env.PORTTI || 0);
  const osoite = 'http://localhost:' + srv.address().port, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await c.route(u => !u.href.startsWith(osoite), r => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(osoite + '/megaruksi.html?testi');
  await p.evaluate(() => {
    $('channel').value = 'ilaris'; connect();
    window.uusi = (e = 'Ko') => { clearTimers(); S.choice = null; S.choiceQ = []; S.ended = false; S.teams = [['aa', 'cc'], ['bb', 'dd']]; ['Aa', 'Bb', 'Cc', 'Dd'].forEach(n => S.names.set(n.toLowerCase(), n)); S.matchNo += S.matchNo % 2 ? 2 : 1; startMatch(); /* pariton matsi: Ristit aloittaa */
      S.pieces = []; S.cellP = []; for (let k = 0; k < 400; k++) { S.pieces.push({ id: k, kind: 'one', cells: [k], owner: 0, q: [0, 0, 0, 0], e, d: 0, mate: 399 - k }); S.cellP.push(k); } buildBoard(); };
    window.C = s => parseCell(s).k; window.R = s => S.pieces[C(s)]; window.put = (s, o, x = {}) => Object.assign(R(s), { owner: o }, x);
    window.jaettu = (s, q, e = ['Ko', 'Ko', 'Ko', 'Ko']) => Object.assign(R(s), { kind: 'split', q, e, owner: 0 });
    window.say = t => MR.chat(pname(curPlayer()), t); window.lv = (t, cls, l) => Object.assign(S.T[t], { cls, lvl: l, xp: LEVELS[l - 1] });
  });
  let virheita = 0;
  const T = async (nimi, f, odotus) => { let r; try { r = JSON.stringify(await p.evaluate(f)); } catch (e) { r = 'VIRHE ' + e.message.slice(0, 200); } const ok = r === JSON.stringify(odotus); if (!ok) virheita++; console.log(ok ? 'ok   ' : 'VIKA ', nimi, ok ? '' : r + ' ≠ ' + JSON.stringify(odotus)); };
  await T('komentojen muodot', () => ['!j10', 'j10.', 'j10!', 'j10 nyt', '10j', '!pommi d5', 'pommi 5d', 'laitan j10', 'moi'].map(t => { uusi(); S.T[0].bag = ['pommi']; say(t); return S.turnNo; }), [1, 1, 1, 1, 1, 1, 1, 0, 0]);
  await T('kaksi kohdetta', () => ['c4 c5', '4c 5c', 'c4c c5', 'c4a d5'].map(t => cellsIn(t).length), [2, 2, 2, 2]);
  await T('portaali ja lisävuoro eivät siirry matsista toiseen', () => { uusi(); lv(0, 'rakentaja', 3); say('kyky a1 t20'); const n = S.userPortals.length; S.extra = 1; uusi(); return [n, S.userPortals.length, S.extra]; }, [1, 0, 0]);
  await T('peili pysäyttää kaksoistönäisyn', () => { uusi('To'); lv(0, 'velho', 4); S.T[1].mirror = 1; put('d5', 2); say('c5'); return [R('d5').owner, S.T[1].mirror]; }, [2, 0]);
  await T('peili säilyy tyhjään iskussa, kuluu osuvassa', () => { uusi('Is'); S.T[1].mirror = 1; say('c5'); const a = S.T[1].mirror; uusi('Is'); S.T[1].mirror = 1; put('d5', 2); say('c5'); return [a, S.T[1].mirror, R('d5').owner]; }, [1, 0, 2]);
  await T('kaksoisisku poistaa molemmat', () => { uusi('Is'); lv(0, 'velho', 4); put('d5', 2); put('e5', 2); say('c5'); return [R('d5').owner, R('e5').owner]; }, [0, 0]);
  await T('ajan kelaus: vain viime siirron neljännes', () => { uusi(); jaettu('j10', [2, 0, 0, 0]); lv(0, 'ritari', 5); say('a1'); say('j10b'); say('kyky'); return R('j10').q; }, [2, 0, 0, 0]);
  await T('ajan kelaus: haara ja tupla', () => { uusi('Ha'); lv(0, 'ritari', 5); say('a1'); say('j10'); say('kyky'); const a = [R('j10').owner, R('k10').owner]; uusi(); lv(0, 'ritari', 5); say('a1'); S.T[1].bag = ['tupla']; say('tupla j10 k12'); while (S.choice) closeChoice(); say('kyky'); return [a, R('j10').owner, R('k12').owner]; }, [[0, 0], 0, 0]);
  await T('ajan kelaus vie myös kilven', () => { uusi('Ki'); lv(0, 'ritari', 5); say('a1'); say('j10'); say('kyky'); return [R('j10').owner, R('j10').shield]; }, [0, 0]);
  await T('kilpi seuraa työnnettyä merkkiä', () => { uusi(); put('c4', 1); S.T[0].bag = ['kilpi', 'tyonna']; say('kilpi c4'); say('t20'); say('tyonna c4 c5'); const s = protectedP(R('c5'), 'item'); put('c4', 2); return [s, protectedP(R('c4'), 'item')]; }, [true, false]);
  await T('kilpimuuri suojaa jaetun ruudun pommilta', () => { uusi(); lv(1, 'ritari', 2); ['a5', 'b5', 'c5'].forEach(c => put(c, 2)); jaettu('d5', [2, 2, 2, 0]); S.T[0].bag = ['pommi']; say('pommi e5'); return [R('d5').q, R('c5').owner]; }, [[2, 2, 2, 0], 2]);
  await T('neljänneksen kilpi suojaa vain oman merkin', () => { uusi(); jaettu('d5', [0, 2, 0, 0], ['Ki', 'Ko', 'Ko', 'Ko']); say('d5a'); return [protectedP(R('d5'), 'item', 0), protectedP(R('d5'), 'item', 1)]; }, [true, false]);
  await T('muuri ja portaali omilla sanoillaan', () => { uusi(); lv(0, 'rakentaja', 5); put('c4', 2); put('d4', 2); say('muuri c4 d4'); const a = [!!S.T[0].used.ult, S.turnNo]; say('muuri f4 h4'); const b = [S.T[0].used.ult, R('g4').kind, S.turnNo]; uusi(); lv(0, 'rakentaja', 5); say('kyky c4 c5'); return [a, b, S.userPortals.length]; }, [[false, 0], [1, 'rock', 1], 1]);
  await T('täysi lauta: vapaa neljännes jatkaa peliä', () => { uusi(); S.pieces.forEach((q, k) => { q.owner = (Math.floor(k / 2) + Math.floor(k / 20)) % 2 + 1; }); jaettu('j10', [1, 2, 1, 0]); S.line = null; const a = checkWin(); R('j10').q[3] = 2; const b = checkWin(); return [a, b]; }, [false, true]);
  await T('Kiire = 8 s, katsojan viive tulee ajan päälle', () => { uusi('Kr'); localStorage.setItem('joma_viive', '6'); say('a1'); const s = S.turnSec; localStorage.removeItem('joma_viive'); return s; }, 8);
  await T('kukaan ei pelaa: matsi keskeytyy, poissaolijat lähtevät', () => { uusi(); S.queue = [['q1'], []]; const juomat = S.drinkers.length; for (let i = 0; i < 5; i++) timeout(); const a = S.phase; timeout(); const r = [a, S.phase, S.teams.flat().length, S.drinkers.length - juomat]; S.queue = [[], []]; return r; }, ['play', 'lobby', 1, 0]);
  await T('siirto nollaa aikakatkaisut', () => { uusi(); for (let i = 0; i < 5; i++) timeout(); say('a1'); timeout(); return [S.phase, S.miss]; }, ['play', 1]);
  await T('Lopeta matsi kahdella painalluksella', () => { uusi(); $('stopMatch').click(); const a = S.phase; $('stopMatch').click(); return [a, S.phase, S.teams.flat().length]; }, ['play', 'lobby', 4]);
  await T('kaksintaistelu odottaa vuoroja', () => { uusi(); const a = JomaDuel.esta(); keskeyta('x'); return [a, JomaDuel.esta()]; }, [true, false]);
  await T('jono: jonottajat ennen häviäjiä', () => { uusi(); S.queue = [['q1', 'q2', 'q3'], []]; S.ended = true; toResult(0, 'testi'); return [S.teams, S.queue]; }, [[['aa', 'cc'], ['q1', 'q2']], [['q3'], ['bb', 'dd']]]);
  await T('aula: vajaa tiimi täyttyy, tiimin vaihto, !pois tuloksessa', () => { S.teams = [['aa', 'cc'], ['bb']]; S.queue = [['dd'], []]; MR.chat('Aa', '!pois'); const t = S.teams[0].length; toLobby(); S.teams = [['aa', 'cc'], ['bb']]; S.queue = [['dd'], []]; MR.chat('Cc', '!pelaa2'); const a = S.teams.map(x => x.join()); S.teams = [['aa', 'cc'], ['bb']]; S.queue = [['dd'], []]; fillFromQueue(true); return [t, a, S.teams[1]]; }, [1, ['aa,dd', 'bb,cc'], ['bb', 'dd']]);
  await T('vain oman matsin juomat pöydässä, yksi !juotu riittää', () => { S.queue = [[], []]; S.drinkers = []; uusi(); addDrink('bb', 'x'); addDrink('bb', 'y'); toResult(0, 't'); const a = S.resultDrinkers.length; S.drinkStart = performance.now(); S.drinkers.forEach(d => { d.t0 = performance.now() - 3000; }); MR.chat('Bb', '!juotu'); const jai = S.resultDrinkers.filter(d => !d.done).map(d => d.id); uusi(); toResult(0, 't'); return [a, jai, S.resultDrinkers.length]; }, [4, ['dd'], 2]);
  await T('tulos ohitettu ennen kippistä: !juotu kelpaa aulassa', () => { toLobby(); return S.drinkers.every(d => d.t0 < Infinity); }, true);
  await T('!juoma vahvistetaan', () => { MR.chat('Aa', '!juoma lonkero'); return /Aa:.*lonkero/i.test($('toast').lastChild.textContent); }, true);
  await T('piilossa oleva ikkuna: veikkaus, vuoro ja valinta etenevät ajastimella', async () => { const R = window.requestAnimationFrame, w = ms => new Promise(r => setTimeout(r, ms)); window.requestAnimationFrame = () => 0; clearTimers(); S.choice = null; S.choiceQ = [];
    S.teams = [['aa', 'cc'], ['bb', 'dd']]; S.phase = 'lobby'; toBet(); S.betEnd = 0; await w(700); const a = S.phase; const v = S.turnId; S.turnEnd = 0; await w(700); const b = S.turnId > v; classVote(0, 'aa'); S.choice.end = 0; await w(700); const c = S.choice; window.requestAnimationFrame = R; return [a, b, c]; }, ['play', true, null]);
  await T('valinta: ajan loputtua ei odoteta vain juontajaa, viiveestä kerrotaan', async () => { uusi(); S.teams[0] = ['ilaris', 'cc']; history.replaceState(0, '', '?testi&viive=8'); const w = ms => new Promise(r => setTimeout(r, ms)); classVote(0, 'cc'); S.choice.end = performance.now() - 1; await w(150); const a = /odotetaan striimin viivettä/.test($('choice').textContent), b = !!S.choice; MR.chat('ilaris', String(S.choice.nums[1])); const j = S.choice.votes.size; MR.chat('Cc', String(S.choice.nums[2])); await w(150); history.replaceState(0, '', '?testi'); return [a, b, j, S.choice, S.T[0].cls]; }, [true, true, 0, null, 'varas']);
  await T('tuplapainallus ei pyyhi iltaa, aulasta poistuminen varmistetaan', () => { clearTimers(); S.phase = 'lobby'; const busy = JomaNav.busy(); toEnd(); $('next').click(); return [busy, S.phase]; }, [true, 'end']);
  if (errs.length) { virheita++; console.log('JS-virheet', errs); }
  await b.close(); srv.close(); console.log(virheita ? virheita + ' vikaa' : 'kaikki kunnossa'); process.exit(virheita ? 1 : 0);
})();
