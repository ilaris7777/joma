/* Wiki-visa: 3-wikipedia.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- Wikipedia: tiivistelmä paljastukseen ja lausekysymykseen (haetaan pelin aikana, toimii ilman avaimia) ---------- */
const SUMC = new Map();
async function wikiSummary(q) {
  const key = q.q || q.wiki; if (!key) return null;
  if (SUMC.has(key)) return SUMC.get(key);
  const p = (async () => {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 6000);
    try {
      let title = q.wiki;
      if (q.q) {
        const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(q.q)}&props=sitelinks&sitefilter=fiwiki&format=json&origin=*`, { signal: ctl.signal }).then(r => r.json());
        title = r?.entities?.[q.q]?.sitelinks?.fiwiki?.title || title;
      }
      const s = await fetch('https://fi.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(String(title).replace(/ /g, '_')), { signal: ctl.signal }).then(r => r.ok ? r.json() : null);
      if (!s || s.type === 'disambiguation' || !s.extract) return null;
      return { title: s.title, extract: s.extract, img: s.thumbnail?.source || '', url: s.content_urls?.desktop?.page || '' };
    } finally { clearTimeout(tm); }
  })().catch(() => { SUMC.delete(key); return null; }); // verkkovirhe: uusi yritys sallitaan
  SUMC.set(key, p); return p;
}
// lauseiksi vain pisteestä, jota seuraa iso alkukirjain: "15. elokuuta", "n. 300" ja "mm. Suomi" eivät katkaise; vuosiluku ("1987. Hän") saa päättää lauseen
const lauseet = t => t.split(/(?<=(?:[^\d\s.]{2}|\d{3})[.!?][”"]?)(?<!(?<!\p{L})(?:esim|mm|eaa|jaa|ent|synt|vrt|ns|ts|os|tri|prof|St|Dr|Mr|Mrs|Jr)\.)\s+(?=[”"]?\p{Lu})/u).map(s => s.trim()).filter(Boolean);
// vastaus peittoon: ensin koko nimi sellaisenaan (myös U2, 8½, IU), sitten sen sanat taivutettuina
function peita(s, ans) {
  const e = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), sanat = String(ans).split(/[\s\-–,:]+/).filter(w => w.length >= 3);
  s = s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${e(String(ans))}(?:[:’']?\\p{L}{0,3})(?![\\p{L}\\p{N}])`, sanat.length ? 'giu' : 'gu'), '▇▇▇');
  for (const w of sanat) { const stem = w.slice(0, Math.max(3, w.length - (w.length > 8 ? 3 : 2))); s = s.replace(new RegExp((stem.length < 5 ? '(?<![\\p{L}\\p{N}])' : '') + (/^uusi$/i.test(w) ? 'uu[sd]' : e(stem)) + // Yhdysvallat – Yhdysvaltain, Uusi- – Uuden-
    (w.length > 3 ? '\\p{L}*' : '\\p{L}{0,3}(?!\\p{L})'), 'giu'), '▇▇▇'); } // lyhyt vartalo vain sanan alusta
  return s;
}
const nakyy = (s, ans) => new RegExp(`(?<![\\p{L}\\p{N}])${String(ans).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(s);
function maskLause(text, ans) {
  if (!text) return null;
  let t = text.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const sents = lauseet(t);
  t = sents.slice(0, 2).join(' ').trim(); if (t.length > 260) t = sents[0].trim();
  if (t.length < 40 || t.length > 300) return null;
  t = peita(t, ans);
  if (!t.includes('▇▇▇') || nakyy(t, ans)) return null;
  return t;
}
function factHtml(q, sum) {
  const im = sum?.img || q.img2 || q.img || '';
  const list = q.facts ? `<ul class="flist">${q.facts.map(([n, v]) => `<li class="${n === q.ans || String(q.ans).startsWith(n + ' (') /* "Måneskin (Italia)" */ ? 'ok' : ''}"><span>${esc(n)}</span><b>${esc(v)}</b></li>`).join('')}</ul>` : '';
  let txt = sum?.extract || q.fact || '';
  if (txt.length > 330) txt = txt.slice(0, 330).replace(/\s+\S*$/, '') + '…';
  return `<div class="fcard${q.map ? ' kartalla' : ''}">${q.map ? `<div class="fimg fmap">${karttaPalj(q)}</div>` : im ? `<div class="fimg${q.flag ? ' flag' : ''}"><img src="${esc(im)}" alt=""></div>` : ''}<div class="ftxt"><small>${sum ? 'Wikipedia · ' + esc(sum.title) : 'Wikidata'}</small>${list}<p>${esc(txt)}</p></div></div>`;
}
/* Nimilaput eivät saa valua juontajan palkin alle: ylimenevät piiloon ja "+N muuta" tilalle. Lasketaan aina alusta, joten saa kutsua kun asettelu muuttuu.
   Piilotetulta lapulta otetaan data-u pois, ettei baaripöydän siirtymä lähde näkymättömästä paikasta. */
function puraTiivistys(box) { const m = box.querySelector('.chip.more'); if (m?.dataset.n) box.dataset.yli = m.dataset.n; m?.remove(); /* addChip on jättänyt nimiä kokonaan pois: määrä talteen */ box.querySelectorAll('.chip[data-pu]').forEach(c => { c.style.display = ''; c.dataset.u = c.dataset.pu; delete c.dataset.pu; }); }
function tiivista(...boxit) {
  for (const box of boxit) {
    if (!box) continue; puraTiivistys(box);
    const raja = Math.min($('host').getBoundingClientRect().top - 8, innerHeight - 150), y0 = box.getBoundingClientRect().top - box.offsetTop, C = [...box.querySelectorAll('.chip')], mahtuu = c => y0 + c.offsetTop + c.offsetHeight <= raja, yli = +box.dataset.yli || 0; // offsetTop: tuloanimaation siirto ei sotke
    if (!C.length || (!yli && mahtuu(C[C.length - 1]))) continue;
    const m = document.createElement('span'); m.className = 'chip more'; box.append(m); let k = yli; if (yli) { m.textContent = `+${yli} muuta`; if (mahtuu(m)) continue; }
    while (C.length) { const c = C.pop(); c.style.display = 'none'; c.dataset.pu = c.dataset.u; delete c.dataset.u; m.textContent = `+${++k} ${k === 1 ? 'muu' : 'muuta'}`; if (mahtuu(m)) break; }
    if (!C.length) m.remove(); // yksikään nimi ei mahdu: pelkkä "+50 muuta" ei kerro mitään
  }
}
function showTally() {
  S.phase = 'counting'; $('afmt').classList.add('hidden');
  const cols = S.opts.map(() => []);
  [...S.votes.entries()].sort((a, b) => a[1].t - b[1].t).forEach(([u, v]) => cols[v.i].push({ u, name: v.name }));
  if (S.host !== null) cols[S.host].unshift({ u: '__host', name: hostName(), host: 1 });
  showOv('tally', `<div class="thead"><div><div class="kick">Äänten laskenta</div><h2>${esc(S.q.text)}</h2><div class="sub" id="tsub">Nimet tulevat yksi kerrallaan…</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="tcols c${S.opts.length}" style="--tc:${S.opts.length}">${S.opts.map((o, i) => `<div class="tcol" data-i="${i}"><div class="th"><div class="l">${'ABCD'[i]}</div><span>${esc(o)}</span><span class="n">0</span></div><div class="stamp">${S.q.special === 'valhe' ? 'VALHE LÖYTYI ✓' : 'OIKEIN ✓'}</div><div class="chips"></div></div>`).join('')}</div>`);
  const total = cols.reduce((n, c) => n + c.length, 0);
  const step = total ? Math.max(60, Math.min(240, 3500 / total)) : 0; // nimet yksi kerrallaan, yhteensä enintään noin 3,5 s
  let t = 500;
  cols.forEach((c, i) => {
    later(() => document.querySelectorAll('.tcol').forEach((el, k) => el.classList.toggle('on', k === i)), t); t += 180;
    if (!c.length) { later(() => colEl(i).querySelector('.chips').insertAdjacentHTML('beforeend', '<span class="chip none">ei ääniä</span>'), t); t += 150; }
    let n = 0;
    c.forEach(p => { const k = p.host ? n : ++n; later(() => { addChip(i, `<span class="chip ${p.host ? 'host' : ''}" data-u="${esc(p.u)}">${p.host ? '🎙 ' : ''}${esc(p.name)}</span>`); colEl(i).querySelector('.n').textContent = k; }, t); t += step; });
    t += 220;
  });
  later(() => { document.querySelectorAll('.tcol').forEach(el => el.classList.remove('on')); $('tsub').textContent = `Äänet laskettu! ${S.votes.size} vastasi chatissa.`; setP('Laskenta', null, 'Äänet laskettu!'); wait(2, revealTally, 'Paljasta oikea vastaus'); }, t + 200);
}
// vuosilukuarvaus: arvaukset aikajanalle, lähin voittaa
function showTallyYear() {
  S.phase = 'counting'; $('afmt').classList.add('hidden'); const q = S.q;
  const gs = [...S.votes.entries()].map(([u, v]) => ({ u, name: v.name, y: v.y, t: v.t }));
  if (S.host !== null) gs.push({ u: '__host', name: hostName(), y: S.host, host: 1 });
  // asteikko oikean vastauksen ympäriltä: yksi villi arvaus ei litistä muita, vaan jää janan reunaan (lapussa lukee silti oikea arvaus)
  const E = gs.map(g => Math.abs(g.y - q.y)).sort((a, b) => a - b), sade = Math.max(60, 3 * (E[Math.floor(E.length / 2)] || 0)), ala = q.num ? q.y / 30 : q.y - sade, yla = q.num ? q.y * 30 : q.y + sade;
  const raj = v => Math.min(yla, Math.max(ala, v)), ys2 = gs.map(g => raj(g.y)).concat([q.y]), lo = Math.min(...ys2), hi = Math.max(...ys2);
  const lg = q.num && hi / lo > 30; const f = v => lg ? Math.log10(raj(v)) : raj(v); // suurille eroille logaritminen asteikko
  const pad = Math.max(q.num ? (f(hi) - f(lo)) * .06 || (lg ? .1 : 1) : 3, (f(hi) - f(lo)) * .08);
  S.yr = { lo: f(lo) - pad, hi: f(hi) + pad, lg };
  const pos = y => (100 * (f(y) - S.yr.lo) / (S.yr.hi - S.yr.lo)).toFixed(2) + '%';
  const axl = v => q.num ? fmtNum(lg ? 10 ** v : Math.max(0, v)) : Math.round(v);
  showOv('tally ytally', `<div class="thead"><div><div class="kick">${q.num ? 'Lähimmäs' : 'Vuosilukuarvaus'}</div><h2>${esc(q.text)}</h2><div class="sub" id="tsub">Arvaukset aikajanalle…</div></div><div class="tvslot" id="tvSlot"></div></div>
    <div class="yline"><div class="yaxis"><span>${axl(S.yr.lo)}</span><span>${axl(S.yr.hi)}</span></div><div class="ypins${gs.length > 20 ? ' tiivis' : ''}" id="ypins"></div><div class="ytrue hidden" id="ytrue" style="left:${pos(q.y)}"><b>${esc(q.ans)}</b></div></div>
    <div class="ychips" id="ychips"></div>`);
  const sorted = gs.slice().sort((a, b) => a.y - b.y);
  const step = sorted.length ? Math.max(60, Math.min(260, 3500 / sorted.length)) : 0; let t = 500;
  sorted.forEach((g, k) => later(() => { $('ypins').insertAdjacentHTML('beforeend', `<i class="${g.host ? 'host' : ''}" data-u="${esc(g.u)}" style="left:${pos(g.y)};--row:${k % 4}"><em>${esc(g.name)} ${yfmt(g.y)}</em></i>`); }, t += step));
  const cg = gs.filter(g => !g.host).map(g => g.y).sort((a, b) => a - b);
  const avg = cg.length ? cg[Math.floor(cg.length / 2)] : null; // mediaani: yksi villi arvaus ei vie chatin tulosta
  S.yAvg = avg;
  later(() => { if (avg != null) $('ypins').insertAdjacentHTML('beforeend', `<i class="avg" style="left:${pos(avg)}"><em>Chatin mediaani ${yfmt(avg)}</em></i>`); $('tsub').textContent = `${S.votes.size} arvausta. ${avg != null ? 'Chatin mediaani: ' + yfmt(avg) + '.' : ''}`; setP('Laskenta', null, 'Arvaukset laskettu!'); wait(2, revealYear, q.num ? 'Paljasta oikea luku' : 'Paljasta oikea vuosi'); }, t + 600);
}
// pisteet ja juomat lasketaan ja tallennetaan
function results() {
  const final = S.qi + 1 === S.total;
  const counts = S.opts.map(() => 0); S.votes.forEach(v => counts[v.i]++);
  const n = S.votes.size, right = counts[S.correct];
  const rows = [], wrong = [];
  S.votes.forEach((v, u) => { const ok = v.i === S.correct; rows.push({ name: v.name, p: ok ? pts(v.t) : 0, d: 0, a: 1, c: ok ? 1 : 0 }); if (!ok) wrong.push({ u, name: v.name }); });
  const hostOk = S.host === S.correct;
  rows.push({ name: hostName(), p: hostOk ? pts(S.hostT, true) : 0, d: 0, a: S.host === null ? 0 : 1, c: hostOk ? 1 : 0 });
  let bonus = null;
  if (hostOk && n > 0 && right / n < .2 && wrong.length) { bonus = shuffle(wrong)[0].name; }
  record(rows); bank(rows);
  S.drinkers = kerays({ wrong, host: !hostOk, hostNone: S.host === null, bonus, final });
  return { counts, n, hostOk };
}
function resultsYear() {
  const q = S.q, final = S.qi + 1 === S.total, rows = [], wrong = [];
  // tarkkuus: täsmälleen 130, rajalla noin 100, siitä tasaisesti nollaan kolminkertaisella rajalla; lähin (myös juontaja) +20
  const hd = S.host === null ? Infinity : Math.abs(S.host - q.y);
  const tark = d => { const p = d <= q.tol ? 100 + Math.round(30 * (1 - d / (q.tol + 1))) : Math.round(100 * Math.max(0, 1 - (d - q.tol) / (2 * q.tol + 1))); return p && p + (d === best ? 20 : 0); };
  let best = hd; S.votes.forEach(v => { best = Math.min(best, Math.abs(v.y - q.y)); });
  let within = 0;
  let lahin = Infinity; S.votes.forEach(v => { lahin = Math.min(lahin, Math.abs(v.y - q.y)); });
  S.votes.forEach((v, u) => { const d = Math.abs(v.y - q.y), lahella = d <= q.tol, ok = lahella || d === lahin; if (lahella) within++; // chatin lähin ei juo, vaikka raja ylittyisi
    rows.push({ name: v.name, p: tark(d), d: 0, a: 1, c: lahella ? 1 : 0 }); if (!ok) wrong.push({ u, name: v.name, d }); });
  const hostOk = S.host !== null && (S.yAvg != null ? hd <= Math.abs(S.yAvg - q.y) : hd <= q.tol);
  rows.push({ name: hostName(), p: tark(hd), d: 0, a: S.host === null ? 0 : 1, c: hd <= q.tol ? 1 : 0 });
  let bonus = null;
  if (hostOk && hd <= q.tol && S.votes.size > 0 && within / S.votes.size < .2 && wrong.length) { bonus = shuffle(wrong)[0].name; }
  record(rows); bank(rows);
  const winners = [...S.votes.values()].filter(v => Math.abs(v.y - q.y) === best).map(v => v.name); if (hd === best && hd < Infinity) winners.unshift(hostName());
  S.drinkers = kerays({ wrong, host: !hostOk, hostNone: S.host === null, bonus, final });
  return { hostOk, winners, best, lahin, within, hd };
}
function revealTally() {
  S.phase = 'reveal'; const R = results();
  $('tsub').textContent = 'Ja oikea vastaus on…'; setP('Paljastus', null, 'Ja oikea vastaus on…');
  const wrongIdx = shuffle(S.opts.map((_, i) => i).filter(i => i !== S.correct));
  wrongIdx.forEach((i, j) => later(() => { colEl(i).classList.add('wrong'); }, 1200 + j * 700));
  later(() => {
    colEl(S.correct).classList.add('right'); Nirmo.result();
    { const e = JomaVastakkain.enemmisto([...S.votes.values()].map(v => v.i)); ottelu(e === null ? null : e === S.correct, S.host === null ? null : R.hostOk); }
    S.opts.forEach((_, i) => { const p = R.n ? Math.round(100 * R.counts[i] / R.n) : 0; colEl(i).querySelector('.n').innerHTML = `${R.counts[i]} <span class="pc">${p} %</span>`; });
    const valhe = S.q.special === 'valhe'; // valhetta ei näytetä oikeana tietona: totuus heti alle samankokoisena
    $('tsub').innerHTML = valhe ? `<div class="valhe">Valhe: ${esc(S.q.ans)}</div><div class="totuus">${esc(S.q.fact)}</div>` : `<span id="tsong">${esc(S.q.ans)}</span>`;
    revealStage(R); later(() => tvTo(valhe ? null : $('tvSlot')), 300);
    afterReveal('Kaikki osasivat!');
  }, 1200 + wrongIdx.length * 700 + 500);
}
function revealYear() {
  S.phase = 'reveal'; const q = S.q, R = resultsYear();
  $('tsub').textContent = q.num ? 'Ja oikea luku on…' : 'Ja oikea vuosi on…'; setP('Paljastus', null, q.num ? 'Ja oikea luku on…' : 'Ja oikea vuosi on…');
  later(() => {
    $('ytrue').classList.remove('hidden'); $('ypins').classList.add('ohi'); Nirmo.result(); // nimet näkyvät alla lappuina, joten janan kyltit väistävät tekstiä
    { const c = S.yAvg == null ? null : Math.abs(S.yAvg - q.y), h = S.host === null ? null : R.hd; ottelu(c === null ? null : h === null ? c <= q.tol : c <= h, h === null ? null : c === null ? h <= q.tol : h <= c); } // piste sille, joka oli lähempänä (chatin yhteinen arvaus tai juontaja)
    document.querySelectorAll('#ypins i[data-u]').forEach(el => { const u = el.dataset.u, v = u === '__host' ? { y: S.host } : S.votes.get(u); if (!v) return; const d = Math.abs(v.y - q.y); el.classList.add((u === '__host' ? R.hostOk : d <= q.tol || d === R.lahin) ? 'ok' : 'bad'); /* vihreä = ei juo */ if (d === R.best) el.classList.add('best'); });
    const tops = R.winners.length ? `Lähimpänä: <b>${esc(joinNames(R.winners.slice(0, 4)))}</b> (${R.best ? '±' + yfmt(R.best) : 'täsmälleen oikein!'})` : 'Kukaan ei arvannut.';
    $('tsub').innerHTML = `<span id="tsong">${esc(q.ans)}</span><div>${tops} · ${q.num ? rajaNum(q) : `yli ${q.tol} vuotta`} pieleen mennyt kerää huikan${S.yAvg != null && S.host !== null ? ` · juontaja ${R.hostOk ? 'voitti chatin mediaanin' : 'hävisi chatin mediaanille'}` : ''}</div>`;
    $('ychips').innerHTML = [...S.votes.entries()].map(([u, v]) => ({ u, v, d: Math.abs(v.y - q.y) })).sort((a, b) => a.d - b.d).map(x => `<span class="chip ${x.d <= q.tol || x.d === R.lahin ? 'okc' : ''}" data-u="${esc(x.u)}">${esc(x.v.name)} <small>${yfmt(x.v.y)}</small></span>`).join('');
    tiivista($('ychips'));
    $('opts').innerHTML = `<div class="yearbox right"><span>${q.num ? 'Oikea luku' : 'Oikea vuosi'}</span><b${q.num ? ' class="txt"' : ''}>${esc(q.ans)}</b></div>`;
    setP('Oikea vastaus', q.ans, q.fact || '');
    $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : `Juontaja: ${yfmt(S.host)} (${S.yAvg == null ? (R.hostOk ? 'riittävän lähellä' : 'liian kaukana') : R.hostOk ? 'voitti chatin' : 'chat oli lähempänä'})`; $('lock').classList.toggle('on', R.hostOk);
    showFact(); later(() => { tvTo($('tvSlot')); tiivista($('ychips')); }, 300);
    afterReveal('Kaikki osuivat lähelle!');
  }, 1500);
}
function revealStage(R) {
  const els = [...$('opts').children];
  els.forEach((el, i) => { el.classList.add(i === S.correct ? 'right' : 'wrong'); if (S.q.optImgs) el.querySelector('.wt').insertAdjacentHTML('beforeend', `<small>${esc(S.opts[i])}</small>`); // kuvavaihtoehtojen nimet vasta nyt
    const p = R.n ? Math.round(100 * R.counts[i] / R.n) : 0; el.querySelector('.pct').textContent = p + ' %'; el.querySelector('.fill').style.width = p + '%';
    if (S.host === i) el.querySelector('.wt').insertAdjacentHTML('beforeend', '<span class="tag">JUONTAJA</span>'); });
  if (S.q.special === 'valhe') setP('Oikea vastaus', 'Valhe: ' + S.q.ans, S.q.fact); else setP('Oikea vastaus', S.q.ans, 'Oikea vastaus oli ' + 'ABCD'[S.correct] + '.');
  showFact();
  $('lock').textContent = S.host === null ? 'Juontaja ei vastannut' : R.hostOk ? 'Juontaja oikein' : 'Juontaja väärin'; $('lock').classList.toggle('on', R.hostOk);
}
// paljastuksessa mediaruutuun Wikipedia-kortti: kuva + tiivistelmä (tai Wikidatan fakta, jos verkko ei vastaa)
function showFact() {
  const q = S.q;
  const draw = sum => { S.factHtml = factHtml(q, sum); $('fact').innerHTML = S.factHtml; $('fact').classList.remove('hidden'); ['qpic', 'clues', 'lause', 'qmap'].forEach(id => $(id).classList.add('hidden')); $('disc').classList.add('hidden'); $('cover').classList.remove('img');
    const im = sum?.img || q.img2; if (im) document.documentElement.style.setProperty('--scene', `url("${im}")`);
    if (S.tvSlot && document.contains(S.tvSlot)) { S.tvSlot.innerHTML = S.factHtml; mahduta(); } };
  draw(S.sum);
  if (!S.sum) Promise.race([wikiSummary(q), new Promise(r => setTimeout(r, 2500))]).then(s => { if (s && S.q === q) { S.sum = s; draw(s); } });
}
function showVideo() {}
function tvTo(slot) { if (!slot) return; S.tvSlot = slot; slot.innerHTML = S.factHtml || ''; slot.classList.toggle('filled', !!S.factHtml); mahduta(); }
// tietokortti ja sen kuva kasvattavat otsikkoa ja työntävät sarakkeita alas: nimet mahdutetaan uudelleen, ettei ne jää juontajan palkin alle
const mahduta = () => { if (S.phase === 'reveal' && $('ov').classList.contains('tally')) tiivista(...document.querySelectorAll('#ov .chips, #ov .ychips')); };
document.addEventListener('load', e => { if (e.target.tagName === 'IMG' && e.target.closest('.tvslot')) mahduta(); }, true);
function tvOff() { S.tvSlot = null; }
