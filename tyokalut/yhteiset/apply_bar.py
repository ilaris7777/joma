import sys
CSS = r'''
/* yhteiskuva: kaikki juojat kerralla juomisen ajan, !juotu-nopeusjärjestys (Ilari 2026-12-18) */
.pub.grp .pub-title{top:3%}.pub.grp .pub-title h2{font-size:clamp(26px,min(3.6cqw,7cqh),72px);margin:.1em 0}
.pub.grp .pub-row{inset:auto 2% 4%;top:calc(var(--gtop,30) * 1%);align-items:center}
.pub.grp .pub-ash,.pub.grp .pub-shots{display:none}
.pub.grp ol{grid-template-columns:repeat(var(--gc),minmax(0,1fr));gap:3.2cqh .9cqw;width:min(54%,calc(var(--gc) * 16cqw));align-content:center;margin:0 auto}
.pub.grp .pub-pad{height:calc(var(--ph) * 1cqh);margin-bottom:1.2cqh}
.pub.grp .pub-plate{min-height:0;padding:.3em .35em;gap:.1em}
.pub.grp .pub-name{font-size:clamp(12px,min(1.2cqw,2.6cqh),24px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;overflow-wrap:normal}.pub.grp .pub-drink{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.pub.grp .pub-drink{font-size:clamp(10px,min(.85cqw,1.9cqh),17px)}
.pub.grp .pub-token{display:none}
.pub-rank{position:absolute;z-index:3;bottom:-1.25em;left:50%;transform:translateX(-50%);padding:.15em .6em;border-radius:999px;background:#ffc94a;color:#241300;font:900 clamp(11px,1cqw,18px)/1.2 var(--font);white-space:nowrap;box-shadow:0 4px 12px #0008;animation:pop .4s both}
.pub-rank.r1{background:linear-gradient(135deg,#fff1a8,#ffc21a);font-size:clamp(13px,1.2cqw,22px)}.pub-rank.r2{background:#e3e9f2}.pub-rank.r3{background:#f0b07a}
.pub-tour{display:inline-block;margin-left:.6em;padding:.1em .7em;border-radius:999px;background:#0008;border:1px solid #ffd68466;color:var(--gold);font-size:.85em;font-weight:800}
#rankBox{position:absolute;z-index:6;right:2%;top:50%;transform:translateY(-50%);width:min(320px,30%);max-height:76%;overflow:auto;padding:14px 16px;border-radius:18px;background:#120a05ee;border:1px solid #ffd68466;box-shadow:0 18px 50px #000c;animation:pop .5s both}
#rankBox h3{margin:0 0 8px;font:italic 700 clamp(20px,1.8cqw,32px) Georgia,serif;color:var(--paper)}
#rankBox ol{display:block;margin:0;padding:0;list-style:none;width:auto}
#rankBox li{display:flex;align-items:center;gap:10px;padding:5px 2px;border-bottom:1px solid #ffffff14;font-weight:700;color:#ffe4bc}
#rankBox li b{width:1.8em;height:1.8em;flex:none;display:grid;place-items:center;border-radius:50%;background:#ffffff1a;color:#fff;font-size:.9em}
#rankBox li:nth-child(1) b{background:#ffc21a;color:#241300}#rankBox li:nth-child(2) b{background:#e3e9f2;color:#111}#rankBox li:nth-child(3) b{background:#f0b07a;color:#241300}
#rankBox li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rankBox li em{font-style:normal;color:var(--gold);font-variant-numeric:tabular-nums}
#rankBox .late{margin-top:8px;font-size:.85em;color:#ffb3a8}
.pub.grp.ranked ol{width:min(50%,calc(var(--gc) * 15cqw))}
@media(max-width:900px){#rankBox{top:auto;bottom:2%;transform:none;width:46%;max-height:40%}.pub.grp ol,.pub.grp.ranked ol{width:96%}}
'''
EDITS = [
 # Bar-tila
 ("let people = [], tables = [], idx = 0, cap = 0, round = 0, fin = false, preview = false, from = null, auto = null, swT = null, hideT = null, onPage = null;",
  "let people = [], tables = [], idx = 0, cap = 0, round = 0, fin = false, preview = false, from = null, auto = null, swT = null, hideT = null, onPage = null, grp = false;"),
 ("function paint(li) { const s = stateOf(li.dataset.u); for (const k of ['done', 'late', 'bonus', 'said']) li.classList.toggle(k, !!s[k]); }",
  "function paint(li) { const s = stateOf(li.dataset.u); for (const k of ['done', 'late', 'bonus', 'said']) li.classList.toggle(k, !!s[k]);\n    let rb = li.querySelector('.pub-rank'); if (s.rank) { if (!rb) { rb = node('em', 'pub-rank'); li.append(rb); } rb.className = 'pub-rank' + (s.rank <= 3 ? ' r' + s.rank : ''); rb.textContent = s.rank + '.' + (s.t != null ? ' · ' + s.t.toFixed(1).replace('.', ',') + ' s' : ''); } else rb?.remove(); }"),
 ("  function drawDots() {\n    pager.hidden = tables.length < 2;",
  "  function drawDots() {\n    pager.hidden = tables.length < 2 || grp;"),
 ("    $('pgLbl').textContent = 'Pöytä ' + (idx + 1) + ' / ' + tables.length;",
  "    $('pgLbl').textContent = 'Pöytä ' + (idx + 1) + ' / ' + tables.length; $('pubLine').dataset.tour = !grp && tables.length > 1 ? `Pöytä ${idx + 1} / ${tables.length}` : '';"),
 ("  function layout(force) {\n    if (!people.length) return draw(0);",
  "  function layout(force) {\n    if (grp) return;\n    if (!people.length) return draw(0);"),
 ("  function step(d) { if (tables.length < 2 || el.classList.contains('out')) return false;",
  "  function step(d) { if (grp || tables.length < 2 || el.classList.contains('out')) return false;"),
 ("  function focus(u) { const i =", "  function focus(u) { if (grp) return; const i ="),
 # yhteiskuva-funktio
 ("  function stopAuto() { clearTimeout(auto); auto = null; }",
  """  function stopAuto() { clearTimeout(auto); auto = null; }
  // yhteiskuva: kaikki juojat yhdessä kuvassa (pöytäkierroksen jälkeen, kun juominen alkaa)
  function group() {
    if (!people.length || grp) return; stopAuto(); clearTimeout(swT); grp = true;
    const n = people.length, w = pub.clientWidth || innerWidth, h = pub.clientHeight || innerHeight;
    const narrow = w < 900, top = narrow ? 30 : 40; let best = [n, 1, 0]; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(w * (narrow ? .94 : .54) / c / 1.05, h * (96 - top) / 100 / r / 1.25); if (s > best[2]) best = [c, r, s]; }
    const ph = Math.max(4, (96 - top) / best[1] - 11);
    pub.style.setProperty('--gc', best[0]); pub.style.setProperty('--gr', best[1]); pub.style.setProperty('--gtop', top); pub.style.setProperty('--ph', ph.toFixed(1)); pub.style.setProperty('--seats', best[0]);
    pager.hidden = true; $('pubLine').dataset.tour = '';
    const go = () => { ol.classList.remove('leave'); pub.classList.add('grp'); pub.classList.remove('two'); ol.replaceChildren(...people.map((p, i) => seatEl(p, 80 + i * Math.min(90, 1400 / n)))); drawDots(); };
    if (ol.children.length) { ol.classList.add('leave'); swT = setTimeout(go, 400); } else go();
  }
  function ranking(list, late) { // juomisen jälkeen: nopeusjärjestys !juotu-kuittausten mukaan
    pub.classList.add('ranked'); let box = $('rankBox'); if (!box) { box = node('div'); box.id = 'rankBox'; pub.append(box); }
    box.replaceChildren(node('h3', '', list.length ? 'Nopeusjärjestys' : 'Kukaan ei kuitannut !juotu'));
    const o = node('ol'); list.slice(0, 12).forEach((r, i) => { const li = node('li'); li.append(node('b', '', String(i + 1)), node('span', '', r.name), node('em', '', r.t != null ? r.t.toFixed(1).replace('.', ',') + ' s' : '✓')); o.append(li); }); box.append(o);
    if (list.length > 12) box.append(node('div', 'late', `+ ${list.length - 12} muuta`));
    if (late.length) box.append(node('div', 'late', 'Kuittaamatta: ' + late.slice(0, 8).join(', ') + (late.length > 8 ? '…' : '')));
  }"""),
 ("    preview = !!o.preview; fin = !!o.final;", "    grp = false; pub.classList.remove('grp', 'ranked'); $('rankBox')?.remove(); $('pubLine').dataset.tour = '';\n    preview = !!o.preview; fin = !!o.final;"),
 ("    preview = false; el.classList.remove('show', 'lit'); el.classList.add('out');", "    preview = false; grp = false; el.classList.remove('show', 'lit'); el.classList.add('out');"),
 ("  return { show, hide, step, focus, repaint, setDrink,", "  return { show, hide, step, focus, repaint, setDrink, group, ranking, isGroup: () => grp,"),
 # pöytäkierros: kaikki pöydät näytetään ennen juomista, Juokaa-nappi odottaa kierroksen loppuun
 ("  const ready = () => { later(planSays, 900); Bar.info(`${people.length} juo${fin ? ' tuplasti' : ''} · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>`); wait(10, drinkWarn, 'Juokaa!'); };",
  "  const ready = () => { later(planSays, 900); const nt = Bar.tables().length, tour = nt > 1 ? Math.round((nt - 1) * (Math.max(3, PREFS.tSecs) + .9) + Math.max(3, PREFS.tSecs)) : 0;\n    Bar.info(`${people.length} juo${fin ? ' tuplasti' : ''}${nt > 1 ? ` · ${nt} pöytää, kierretään kaikki` : ''} · kun lasi on tyhjä, kirjoita chattiin <b>!juotu</b>`); wait(Math.max(10, tour + 2), drinkWarn, 'Juokaa!'); };"),
 # juominen alkaa: yhteiskuva
 ("  if (S.phase !== 'drinkers') return; S.phase = 'drinkwarn';\n", "  if (S.phase !== 'drinkers') return; S.phase = 'drinkwarn'; Bar.group(); S.dkN = 0;\n"),
 # aika loppui: nopeusjärjestys
 ("      $('pubInfo').textContent = all ? 'Kaikki lasit tyhjiä. Hienoa työtä!' : 'Kuittaamattomat, me näimme kyllä…';",
  "      $('pubInfo').textContent = all ? 'Kaikki lasit tyhjiä. Hienoa työtä!' : 'Kuittaamattomat, me näimme kyllä…';\n      { const ppl = Bar.people(), nm = u => ppl.find(p => p.u === u)?.name || u; const done = [...S.dk.entries()].filter(([, c]) => c.rank).sort((a, b) => a[1].rank - b[1].rank).map(([u, c]) => ({ name: nm(u), t: c.t })); Bar.ranking(done, [...S.dk.entries()].filter(([, c]) => !c.done).map(([u]) => nm(u))); }"),
 # !juotu: järjestysnumero ja aika
 ("      card.done = true; card.late = false; Bar.repaint(isHost ? '__host' : user); sfx('ok');",
  "      card.done = true; card.late = false;\n      if (['drinking', 'drinkdone'].includes(S.phase)) { const at = S.dkAt?.get(isHost ? '__host' : user); card.rank = (S.dkN = (S.dkN || 0) + 1); card.t = at ? Math.max(0, Math.round(((performance.now() - at) / 1000 - (isHost ? 0 : streamDelay())) * 10) / 10) : null; }\n      Bar.repaint(isHost ? '__host' : user); sfx('ok');"),
]
for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read()
    if 'yhteiskuva: kaikki juojat' in s: print('already', p); continue
    for a, b in EDITS:
        assert s.count(a) == 1, (p, a[:90], s.count(a)); s = s.replace(a, b)
    i = s.index('</style>'); s = s[:i] + CSS + s[i:]
    open(p, 'w', encoding='utf-8').write(s); print('ok', p)
