# template4 -> template5: !drink, juomamaininnat, harvinaiset kysymykset (!vastaa), chat-ohjeet, asettelukorjaukset
src='/tmp/bv/template4.html'; dst='/tmp/bv/template5.html'
t=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global t
    assert t.count(a)==cnt,(a[:70],t.count(a)); t=t.replace(a,b)

# ---------- asettelu ----------
t=t.replace('.pub-timer.warn','.pub-timer.wtime')
rep("$('pubTimer').classList.add('warn');","$('pubTimer').classList.add('wtime');")
rep("$('pubTimer')?.classList.remove('warn');","$('pubTimer')?.classList.remove('wtime');")
rep("""<div class="pub-line">Juomapöytä${fin ? ' · tupla' : ''}</div>""","""<div class="pub-line">Biisivisa${fin ? ' · finaali' : ''}</div>""")
rep("  $('setup').classList.add('hidden'); $('game').classList.remove('hidden');","  scrollTo(0, 0); $('setup').classList.add('hidden'); $('game').classList.remove('hidden');")
rep("function toSetup() { $('connect').classList.add('hidden');","function toSetup() { scrollTo(0, 0); document.body.classList.toggle('testing', isTest()); S.picks = loadPicks(); $('connect').classList.add('hidden');")
# testiviesti: ensimmäinen sana on nimi, loput viesti
rep("const sp = v.lastIndexOf(' ');","const sp = v.indexOf(' ');")

CSS=r"""
/* chat-ohjeet alkuruudussa */
.chathelp{margin-top:6px;background:rgba(5,8,15,.72);border:1px solid rgba(62,240,255,.28);border-radius:16px;padding:14px 16px;display:grid;gap:8px;max-width:560px;backdrop-filter:blur(6px)}
.chathelp .ch-h{font-size:12px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:var(--cy)}
.chathelp .ch-r{display:grid;grid-template-columns:minmax(120px,auto) 1fr;gap:12px;align-items:center;font-size:15px;font-weight:600}
.chathelp code{font:800 15px Inter,sans-serif;color:#05080f;background:var(--cy);padding:3px 9px;border-radius:8px;white-space:nowrap;justify-self:start}
.chathelp span{color:#dfe8f5}
#ov .tip{margin-top:18px;font-size:16px;font-weight:600;color:#dfe8f5;opacity:.9}#ov .tip b{color:var(--cy)}
/* !drink-ilmoitus */
#picks{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:45;display:flex;flex-direction:column;gap:8px;width:min(420px,92vw);pointer-events:none}
.pick{display:flex;gap:10px;align-items:center;background:rgba(24,14,6,.94);border:1px solid rgba(255,201,74,.6);border-radius:14px;padding:6px 14px 6px 6px;color:#ffe4bc;box-shadow:0 10px 30px rgba(0,0,0,.5);animation:pickIn .5s cubic-bezier(.2,.8,.2,1);font-size:15px;font-weight:600}
.pick img{width:40px;height:40px;object-fit:contain}.pick b{color:#fff}
.pick.out{opacity:0;transform:translateY(-10px);transition:.5s}
@keyframes pickIn{from{opacity:0;transform:translateY(-16px) scale(.96)}}
/* erikoismaininta / kysymys juomapöydän alla */
#pubSay{position:absolute;left:2%;bottom:14px;width:min(46%,640px);max-height:104px;overflow:hidden;z-index:4;background:linear-gradient(115deg,rgba(39,18,7,.96),rgba(60,30,10,.94));border:1px solid rgba(255,205,131,.7);border-radius:14px;padding:9px 16px;color:#fff1d2;box-shadow:0 10px 30px rgba(0,0,0,.55);animation:pickIn .6s cubic-bezier(.2,.8,.2,1)}
#pubSay small{display:block;font:800 11px Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#ffcd83;margin-bottom:2px}
#pubSay .say{font:italic 700 clamp(16px,1.35vw,21px)/1.25 Georgia,serif}
#pubSay .hint{display:block;font-size:13px;font-weight:600;color:#ffcd83;margin-top:3px}#pubSay .hint b{color:#fff}
#pubSay .ans{font-size:15px;font-weight:600;margin-top:3px}#pubSay .ans b{color:#ffcd83}
#pubSay .rep{font-size:14px;font-weight:700;color:#3ef0ff}
.pub-seat.said .pub-plate{box-shadow:0 0 0 2px #ffcd83,0 6px 18px #080301b8,inset 0 0 0 4px #271207}
/* ajastin ja chat-syöte pöydässä */
#ov.table #feed{top:4%;max-height:38%;overflow:hidden}
body.testing #ov.table .pub{bottom:160px}
body.testing #side{padding-bottom:230px}
/* 700–900 px: pelinäkymä pysyy kaksipalstaisena, ei vierittämistä */
@media(min-width:700px) and (max-width:900px){
  #game{grid-template-columns:minmax(0,1fr) minmax(0,1fr);height:100vh;min-height:0}
  #media{min-height:0}#discIn{max-height:min(46vh,44vw)}
  #side{padding-bottom:190px;overflow:auto}#host{width:50%}
  body.testing #side{padding-bottom:240px}
}
@media(max-width:900px){
  #ov.table .pub-tv.tvslot{width:min(24vw,180px)}
  #ov.table .pub-title{left:2%;right:calc(min(24vw,180px) + 4%)}
  #pubSay{width:min(48%,420px)}#pubSay .say{font-size:15px}
}
@media(max-width:900px){.hrow kbd{display:none}#ov.table .pub{bottom:150px}body.testing #ov.table .pub{bottom:200px}#picks{width:min(340px,80vw)}}
@media(max-width:699px){body.testing #ov.table .pub{bottom:190px}#pubSay{position:static;width:auto;margin:8px}}
"""
rep("</style>", CSS+"</style>")

# ---------- chat-ohjeet alkuruutuun ----------
rep("""      <p class="abc">Kuuntele biisi ja äänestä chatissa <b>A</b>, <b>B</b> tai <b>C</b>.</p>""",
"""      <div class="chathelp">
        <div class="ch-h">Chatin komennot</div>
        <div class="ch-r"><code>a · b · c</code><span>Vastaa, kun äänestys on auki</span></div>
        <div class="ch-r"><code>!drink lonkero</code><span>Kerro juomasi, se näkyy juomapöydässä</span></div>
        <div class="ch-r"><code>!juotu</code><span>Kun lasi on tyhjä. Nopein kuittaus palkitaan</span></div>
        <div class="ch-r"><code>!vastaa …</code><span>Jos peli kysyy sinulta jotain</span></div>
      </div>""")
rep("""<div class="sub">${final ? 'Väärin vastanneet juovat tuplasti' : (S.qi + 1) + ' / ' + S.total}</div>`);""",
"""<div class="sub">${final ? 'Väärin vastanneet juovat tuplasti' : (S.qi + 1) + ' / ' + S.total}</div>${S.qi === 0 ? '<div class="tip">Chat: kirjoita <b>!drink</b> ja juomasi, esim. <b>!drink lonkero</b>, niin se näkyy juomapöydässä.</div>' : ''}`);""")

# ---------- juomapöydän paikat: oma juoma jos !drink ----------
rep("const seat = (p, k) => { const [file, title, size, foot] = DRINKS[(k + off) % DRINKS.length];",
    "const seat = (p, k) => { const pk = S.picks.get(p.u), [file, t0, size, foot] = DRINKS[pk ? pk.k : (k + off) % DRINKS.length], title = esc(pk ? pk.d : t0); p.drink = pk ? pk.d : t0; p.picked = !!pk;")
rep("  const ready = () => { $('pubInfo').innerHTML =","  const ready = () => { later(() => tableSay(people), 1400); $('pubInfo').innerHTML =")
rep("  </div><div id=\"feed\"></div>`);\n  setLvl(1);","  </div><div id=\"feed\"></div><div id=\"pubSay\" class=\"hidden\"></div>`);\n  setLvl(1);")

# ---------- chat: !drink ja !vastaa ----------
rep("function onChat(user, name, text) {\n","""function onChat(user, name, text) {
  const hostU = S.channel && user === S.channel, raw = text.trim();
  const dm = raw.match(/^!(?:drink|juoma)\\s+(.+)/i);
  if (dm) return drinkPick(hostU ? '__host' : user, hostU ? hostName() : name, dm[1]);
  const am = raw.match(/^!(?:vastaa|answer|v)\\s+(.+)/i);
  if (am) return askAnswer(user, name, am[1]);
""")
rep("function bots(kind) {\n  if (!isTest()) return;\n","""function bots(kind) {
  if (!isTest()) return;
  if (kind === 'pick') { const ds = ['lonkero', 'Karhu', 'jallu', 'Salmari', 'vesi', 'Guinness', 'B52', 'minttu', 'gin tonic', 'vehnäolut', 'siideri', 'Jäger', 'kossu', 'Lapin Kulta', 'mojito', 'kahvi']; shuffle(BOTS).slice(0, 7).forEach((b, i) => setTimeout(() => onChat('b_' + b, b, '!drink ' + ds[Math.floor(Math.random() * ds.length)]), 2500 + i * 2200)); return; }
""")
rep("  S.total = +$('count').value; S.game = {}; S.kip = new Map(); S.qi = -1; stopLoop();",
    "  S.total = +$('count').value; S.game = {}; S.kip = new Map(); S.qi = -1; S.said = new Set(); S.qUsed = new Set(); S.lastAsk = -9; S.answers = []; S.ask = null; stopLoop(); bots('pick');")
rep("  S.song = s; S.phase = 'intro';","  S.ask = null; S.song = s; S.phase = 'intro';")

JS=r"""
/* ---------- !drink: oma juoma juomapöytään, juomamaininnat ja harvinaiset kysymykset ---------- */
// [tunnistus, kuva (DRINKS-indeksi), maininnat, kysymys, vaihtoehdot ('num' = numero 1–10)]
const DK = [
  [/alkoholiton|0[,.]0|nolla|\bzero\b/, 0, ['{d}, pitkän pelin pelaaja! 🧠', '{d} – huominen kiittää 💪'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/\bvesi\b|vett|vissy|kivennäis/, 3, ['Vesi – illan viisain valinta 💧', 'Vettä! Nesteytys kunniassa 💧'], 'Kuski vai illan fiksuin?', ['kuski', 'fiks']],
  [/kahvi|espresso|latte|cappu/, 3, ['Kahvi – suomalaiset juovat sitä eniten maailmassa ☕'], 'Musta vai maidolla?', ['must', 'maito']],
  [/maito|maitoa/, 3, ['Maitoa! Suomi on maidonjuonnin kärkimaita 🥛'], 'Rasvaton vai täysmaito?', ['rasvat', 'täys']],
  [/energia|energy|battery|red ?bull|monster/, 3, ['{d} – virtaa finaaliin asti ⚡'], 'Montako tuntia vielä jaksat?', 'num'],
  [/limu|kokis|cola|pepsi|jaffa|fanta|sprite|mehu|\btee\b|limonadi/, 3, ['{d}, selvin päin ja silti mukana! 🥤'], 'Mikä on paras limu ikinä?'],
  [/lonkero|lonkku|long ?drink/, 3, ['Lonkero – vuodesta 1952! 🍋', 'Lonkero, klassikko! 🍋', 'Lonkero – keksitty Helsingin olympialaisiin 1952 🍋'], 'Greippi vai karpalo?', ['greip', 'karpalo']],
  [/\bgin|g ?& ?t|\bgt\b|tonic/, 3, ['Gin tonic – alun perin lääkettä malariaan 🍸', '{d}, raikas ja tyylikäs 🍸'], 'Kurkku vai sitruuna?', ['kurk', 'sitru']],
  [/siideri|cider|golden cap|somersby/, 3, ['{d}, makea kuin 80-luvun disco 🍏'], 'Päärynä vai omena?', ['päärynä', 'omena']],
  [/glögi|glogi/, 3, ['Glögi – joulun virallinen juoma 🎄'], 'Rusinat ja mantelit mukaan?', ['kyllä', 'ei']],
  [/kuohu|skumppa|samppanja|shampanja|cava|prosecco|champagne/, 3, ['Kuplia! Juhla alkoi jo 🥂'], 'Mitä juhlitaan tänään?'],
  [/viini|wine|rosé|\brose\b/, 3, ['{d}, tyylikäs valinta 🍷'], 'Puna vai valko?', ['puna', 'valko']],
  [/mojito/, 3, ['Mojito – Hemingwayn suosikki, kuulemma 🍹'], 'Mikä on paras cocktail ikinä?'],
  [/cocktail|drinkki|margarita|spritz|aperol|sangria|colada|cosmo|daiquiri|negroni|martini|caipi|sex on|long island|russian|venäläinen/, 3, ['{d} – cocktailbaari olohuoneessa 🍹'], 'Mikä on paras cocktail ikinä?'],
  [/guinness/, 4, ['Guinness – Dublinista vuodesta 1759 🍺'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/sahti/, 4, ['Sahti – suomalaista olutta satojen vuosien takaa 🍺'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/tumma|stout|porter|dark|bock/, 4, ['{d}, tummaa kuin heavy-balladi 🤘'], 'Tumma vai vaalea, kumpi voittaa?', ['tumm', 'vaale']],
  [/vehnä|vehna|weiss|weizen|wheat|hefe|blanche|witbier|hoegaarden/, 6, ['{d} – iso tuoppi, iso ilta 🍺'], 'Sitruunaviipale lasiin vai ei?', ['kyllä', 'ei']],
  [/\bipa\b|\bapa\b|pale ale|craft|pienpanimo/, 0, ['IPA – keksitty kestämään laivamatka Intiaan ⛵'], 'IPA vai lager, kumpi voittaa?', ['ipa', 'lager']],
  [/karhu/, 0, ['Karhu – vahva kuin nimensä 🐻'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/lapin kulta/, 0, ['Lapin Kulta, pohjoisen kultaa 🍺'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/olut|kalja|bisse|keppana|lager|pils|beer|keskari|kolmonen|nelonen|koff|olvi|sandels|karjala|heineken|carlsberg|corona|tuoppi|tölkki|tolkki/, 0, ['{d}, klassikko! 🍺', 'Olut – ihmiskunta on pannut sitä yli 5000 vuotta 🍺'], 'Tuopista vai tölkistä?', ['tuop', 'tölk']],
  [/jallu|jaloviina/, 2, ['Jallu – suomalainen klassikko vuodesta 1932 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/viski|whisk|bourbon|scotch/, 2, ['{d}, herrasmiehen valinta 🥃', 'Viski – gaeliksi "elämän vesi" 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/konjak|cognac|brandy|rommi|\brum\b|calvados|armagnac/, 2, ['{d}, jalo valinta 🥃'], 'Jäillä vai ilman?', ['jäi', 'ilman']],
  [/salmari|salmiak/, 5, ['Salmari – 90-luvun legenda 🖤', 'Salmari, rohkea valinta! 🖤'], 'Irvistys asteikolla 1–10?', 'num'],
  [/fisu|fisherman/, 5, ['Fisu – kurkku kiittää myöhemmin 🐟'], 'Irvistys asteikolla 1–10?', 'num'],
  [/jäger|jager/, 5, ['Jägermeister – 56 yrttiä, yksi kulaus 🦌'], 'Irvistys asteikolla 1–10?', 'num'],
  [/minttu|mint|pepe|vihreä|vihrea|absint/, 9, ['{d} – raikas henkäys juomapöytään 🌿'], 'Minttu vai salmari?', ['mint', 'salm']],
  [/sininen|blue|curacao|curaçao/, 1, ['{d} – puhdasta eurodancea 💙'], 'Mikä on paras 90-luvun dance-biisi?'],
  [/kerros|b-?52|layer/, 7, ['{d} – taidetta lasissa 🎨'], 'Mikä on paras 90-luvun dance-biisi?'],
  [/kossu|koskenkorva|koskis/, 8, ['Kossu – Koskenkorvan kylästä vuodesta 1953 🌾'], 'Irvistys asteikolla 1–10?', 'num'],
  [/vodka|votka/, 8, ['Vodka – venäjäksi "pikku vesi" 💧'], 'Irvistys asteikolla 1–10?', 'num'],
  [/tequila|mezcal/, 8, ['Tequila – suola, lime ja rohkeus 🍋'], 'Suola ja lime, vai suoraan?', ['suola', 'suoraan']],
  [/viina|lime|limetti|sitruuna|kirkas/, 8, ['{d}, suomalainen sisu kädessä 💪'], 'Irvistys asteikolla 1–10?', 'num'],
  [/shot|shotti|huikka|paukku|ryyppy|snapsi|likööri|likoori|marja|mansikka|vadelma|karpalo|puolukka|kirsikka/, 5, ['{d} – lyhyt ja ytimekäs ⚡', '{d}, vitamiineja, melkein 🍓'], 'Irvistys asteikolla 1–10?', 'num'],
];
const DK_DEF = { 'Vaalea lager': 'Vaalea lager, klassikko! 🍺', 'Sininen shotti': 'Sininen shotti – puhdasta eurodancea 💙', 'Viski jäillä': 'Viski jäillä, herrasmiehen valinta 🥃', 'Karpalolimu': 'Karpalolimu – vitamiineja, melkein 🍒', 'Tumma olut': 'Tumma olut, tummaa kuin heavy-balladi 🤘', 'Marjashotti': 'Marjashotti – lyhyt ja ytimekäs 🍓', 'Vehnäolut': 'Vehnäolut – iso tuoppi, iso ilta 🍺', 'Kerrosshotti': 'Kerrosshotti – taidetta lasissa 🎨', 'Limettishotti': 'Limettishotti – suola valmiina? 🍋', 'Minttushotti': 'Minttushotti – raikas henkäys juomapöytään 🌿' };
const GENQ = [['Kenelle omistat tämän kulauksen?'], ['Mikä on illan paras biisi tähän mennessä?'], ['Kuka chatissa juo seuraavaksi?'], ['Arvosana tälle biisille 1–10?', 'num'], ['Tiesitkö biisin, mutta vastasit silti väärin?', ['kyl', 'en']], ['Mikä biisi pitää soittaa seuraavaksi?']];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const dkFind = d => DK.find(e => e[0].test(d.toLowerCase()));
function loadPicks() { const c = chanDb(db()).picks || {}, now = Date.now(), m = new Map(); for (const [u, p] of Object.entries(c)) if (now - p.t < 16 * 3600e3) m.set(u, p); return m; }
function drinkPick(u, name, raw) {
  let d = raw.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); if (!d) return;
  d = d[0].toUpperCase() + d.slice(1);
  const e = dkFind(d), k = e ? e[1] : [...d.toLowerCase()].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % DRINKS.length;
  const P = { n: name, d, k, t: Date.now() };
  S.picks ??= new Map(); S.picks.set(u, P); S.said?.delete(u);
  const x = db(); const c = chanDb(x); c.picks ??= {}; c.picks[u] = P; dbSave(x);
  const seat = S.dk?.get(u);
  if (seat && document.contains(seat)) { // istuu jo pöydässä: lasi vaihtuu heti
    const [file, , size, foot] = DRINKS[k], g = seat.querySelector('.pub-glass');
    g.src = 'baari/' + file + '.webp'; g.style.setProperty('--scale', size); g.style.setProperty('--foot', foot);
    seat.querySelector('.pub-drink').textContent = (u === '__host' ? 'Juontaja · ' : '') + d + (S.drinkers?.final ? ' ×2' : '');
  }
  let box = $('picks'); if (!box) { box = document.createElement('div'); box.id = 'picks'; document.body.append(box); }
  const el = document.createElement('div'); el.className = 'pick';
  el.innerHTML = `<img src="baari/${DRINKS[k][0]}.webp" alt=""><div><b>${esc(name)}</b> · ${esc(d)}</div>`;
  box.prepend(el); while (box.children.length > 3) box.lastElementChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 6000);
}
// enintään yksi maininta per pöytä; ensisijaisesti !drink-juoman kertoneille; kysymys vain harvoin
function tableSay(people) {
  const box = $('pubSay'); if (!box || S.phase === 'next') return;
  S.said ??= new Set();
  const seated = people.filter(p => S.dk?.get(p.u)), fresh = seated.filter(p => !S.said.has(p.u));
  const picked = fresh.filter(p => p.picked);
  let p = null, line = '', e = null;
  if (picked.length && Math.random() < .85) { p = rnd(picked); e = dkFind(p.drink); line = (e ? rnd(e[2]) : '{d}? Peli ei tunne tätä, mutta kuulostaa hyvältä! 🍻').replaceAll('{d}', p.drink); }
  else if (fresh.length && Math.random() < .35) { p = rnd(fresh); line = DK_DEF[p.drink] || ''; e = dkFind(p.drink); if (!line) p = null; }
  const canAsk = window.__ask ?? (S.qi - (S.lastAsk ?? -9) >= 2 && Math.random() < .3);
  let q = null;
  if (canAsk) {
    const target = p && !p.host ? p : rnd(seated.filter(x => !x.host));
    if (target) {
      const own = p === target && p.picked && e && e[3] && !S.qUsed.has(e[3]) ? [e[3], e[4]] : null;
      const gen = GENQ.filter(x => !S.qUsed.has(x[0]));
      q = own || (gen.length ? rnd(gen) : null);
      if (q && target !== p) { p = target; line = ''; }
    }
  }
  if (!p || (!line && !q)) return;
  S.said.add(p.u); S.dk.get(p.u)?.classList.add('said');
  if (q) { S.lastAsk = S.qi; S.qUsed?.add(q[0]); S.ask = { u: p.u, name: p.name, q: q[0], o: q[1], done: false }; }
  box.innerHTML = `<small>${q ? 'Kysymys · @' + esc(p.name) : 'Erikoismaininta · ' + esc(p.name)}</small><div class="say">${esc(line)}${q ? (line ? ' ' : '') + esc(q[0]) : ''}</div>${q ? `<span class="hint">${esc(p.name)}, vastaa chattiin: <b>!vastaa</b> ja vastauksesi</span>` : ''}`;
  box.classList.remove('hidden'); sfx('tick');
  if (q && isTest() && p.u.startsWith('b_')) setTimeout(() => {
    if (S.ask?.u !== p.u) return;
    const o = q[1], a = o === 'num' ? String(1 + Math.floor(Math.random() * 10)) : Array.isArray(o) ? rnd(o) + (Math.random() < .5 ? '!' : ', ehdottomasti') : rnd(['Mirjalle!', 'Ei ollut mun päivä', 'Kari seuraavaksi', 'Darude – Sandstorm', 'Hyvä kysymys']);
    onChat(p.u, p.name, '!vastaa ' + a);
  }, 3500 + Math.random() * 4000);
}
function askAnswer(u, name, v) {
  const A2 = S.ask, box = $('pubSay');
  if (!A2 || !box || !document.contains(box)) return;
  if (u !== A2.u) { if (['drinkers', 'drinkwarn', 'drinking', 'drinkdone'].includes(S.phase)) feed(name, '!vastaa ' + v.slice(0, 60), `Kysymys oli osoitettu: ${A2.name} 😉`); return; }
  if (A2.done) return; A2.done = true;
  v = v.replace(/\s+/g, ' ').trim().slice(0, 80);
  const lv = v.toLowerCase(); let r = '';
  if (A2.o === 'num') { const m = lv.match(/\d+/); const n = m ? +m[0] : NaN;
    r = isNaN(n) ? `Ei numeroa, mutta hyvä vastaus, ${name}!` : n > 10 ? `${n}/10? Asteikko ylittyi, ${name}! 😂` : n <= 3 ? `Vain ${n}/10? ${name} on kova kuin kivi 💪` : n <= 7 ? `${n}/10, kunnon suoritus, ${name}!` : `${n}/10! Se oli tunteella, ${name} 😵`; }
  else if (Array.isArray(A2.o)) { const hit = A2.o.filter(o => lv.includes(o));
    r = hit.length === 1 ? rnd([`Selvä valinta, ${name}! 👏`, `Hyvä valinta, ${name}. Chat, oletteko samaa mieltä?`, `Kirjattu illan pöytäkirjaan, ${name}.`]) : hit.length > 1 ? `Molemmat? Diplomaatti, ${name}! 😄` : `Yllättävä vastaus, ${name}! Peli arvostaa.`; }
  else r = rnd([`Hyvä vastaus, ${name}! 👏`, `Kirjattu, ${name}. Peli muistaa tämän.`, `${name} vastasi. Chat, oletteko samaa mieltä?`, `Rehellinen vastaus, ${name}. Arvostetaan.`]);
  box.querySelector('.hint')?.remove();
  box.insertAdjacentHTML('beforeend', `<div class="ans"><b>${esc(name)}:</b> ${esc(v)}</div><div class="rep">${esc(r)}</div>`);
  box.querySelector('.say').style.fontSize = '15px'; sfx('ok');
  (S.answers ??= []).push({ name, q: A2.q, v });
}
"""
rep("/* ---------- visualisointi biisin tempon (BPM) mukaan ---------- */", JS + "\n/* ---------- visualisointi biisin tempon (BPM) mukaan ---------- */")
# lopun erityismaininnoissa haastateltava
rep("  return { list, honor: rows.filter(r => r.owed > 0 && r.n >= r.owed).map(r => r.name) };",
    "  if (S.answers?.length) { const a = rnd(S.answers); list.push({ n: a.name, ic: '🎤', t: 'Illan haastateltava', s: a.q, q: a.v }); }\n  return { list, honor: rows.filter(r => r.owed > 0 && r.n >= r.owed).map(r => r.name) };")
# alustus
rep("const hostName = () =>","S.picks = new Map(); S.said = new Set(); S.qUsed = new Set(); S.answers = [];\nconst hostName = () =>")
open(dst,'w',encoding='utf-8').write(t); print('ok',len(t))
