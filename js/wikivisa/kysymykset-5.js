/* Wiki-visa: kysymysgeneraattori, kysymykset-5.js. Faktat: data/wiki/*.js. */
  // Mihin artikkeliin lause kuuluu? Lause haetaan pelin aikana Wikipediasta (vaatii verkon)
  add('lause', ['Sekalainen'], 0, (topic) => {
    const fit = { Maantiede: 'maat', Musiikki: 'bandit', Elokuvat: 'elokuvat', Urheilu: 'seurat', Eläimet: 'elaimet', Tiede: 'alkuaineet', Kulttuuri: 'kirjat', Suomi: 'kunnat', Historia: 'tapahtumat', Avaruus: 'planeetat', 'Ruoka ja juoma': 'ruoat', Autot: 'automerkit', Pelit: 'videopelit', Kirjat: 'kirjat', Kielet: 'kielet', 'Kuninkaalliset ja presidentit': 'kuninkaalliset', 'Suomen kunnat': 'kunnat', Keksinnöt: 'keksinnot', 'Liput ja vaakunat': 'maat', Euroviisut: 'bandit', 'Suomalainen arki': 'syritykset', 'Pelit ja striimit': 'videopelit' }[topic] || wqRnd(['maat', 'elokuvat', 'bandit', 'elaimet', 'tapahtumat']);
    const pool = wqTop(W[fit], 40); const a = wqRnd(pool);
    const r = three(a[0], pool.filter(x => x !== a).map(x => x[0])); if (!r) return null;
    return { special: 'lause', text: 'Mihin artikkeliin tämä Wikipedia-lause kuuluu?', ...r, ans: a[0], wiki: a[0], needLause: 1 };
  });

  const WQ_TOPICS = ['Sekalainen', 'Maantiede', 'Suomi', 'Musiikki', 'Elokuvat', 'Urheilu', 'Historia', 'Eläimet', 'Tiede', 'Kulttuuri', 'Keksinnöt', 'Avaruus', 'Ruoka ja juoma', 'Liput ja vaakunat', 'Ihmiskeho', 'Kielet', 'Autot', 'Pelit', 'Kirjat', 'Euroviisut', 'Kuninkaalliset ja presidentit', 'Suomen kunnat', 'Suomalainen arki', 'Pelit ja striimit', 'Uudet Euroviisut', 'Suomen historia'];
  /* ===== UUDET ERIKOISKIERROKSET (Ilari 2026-12-18) ===== */
  // Järjestä: neljä asiaa vanhimmasta uusimpaan, chat vastaa esim. "bdac"
  add('järjestä', ['Sekalainen'], 0, (topic) => {
    const rows = M.filter(m => m[13] && (topic === 'Sekalainen' || !topic || m[2].includes(topic)));
    for (let k = 0; k < 30; k++) {
      const m = wqRnd(rows.length ? rows : M.filter(m => m[13])); const [id, , , pool, val, ni, qi, , fmt, gap] = m;
      const p = pickCmp(pool(topic), val, 4, Math.max(2, gap), 1); if (!p) continue;
      const items = p.map(x => x[ni]); const order = p.map((x, i) => [val(x), 'abcd'[i]]).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
      return { special: 'jarjesta', text: ['ihminen', 'hallitsija'].includes(id) ? 'Järjestä syntymävuoden mukaan, vanhin ensin' : 'Järjestä vanhimmasta uusimpaan', sub: 'Kirjoita chattiin neljä kirjainta, esim. bdac. Ensimmäinen on vanhin.', items, order, ans: order.toUpperCase(), opts: [], correct: -1,
        facts: p.slice().sort((a, b) => val(a) - val(b)).map(x => [x[ni], fmt(val(x))]), q: p[0][qi], wiki: p[0][ni] };
    }
    return null;
  }, 'order');
  // Valhe joukossa: kolme väitettä, joista yksi on keksitty
  const CLAIMS = [
    () => { const c = wqRnd(maat().filter(c => c[1])); const f = wqRnd(W.maat.filter(x => x[2] === c[2] && x[1] && x !== c)); return f && [`${c[10]} pääkaupunki on ${c[1]}.`, `${c[10]} pääkaupunki on ${f[1]}.`]; },
    () => { const f = wqRnd(films().filter(f => f[2]?.length)); const o = wqRnd(films().filter(x => x[2]?.length && !f[2].includes(x[2][0]) && Math.abs(x[1] - f[1]) < 20)); return o && [`Elokuvan ${f[0]} ohjasi ${f[2][0]}.`, `Elokuvan ${f[0]} ohjasi ${o[2][0]}.`]; },
    () => { const b = wqRnd(wqTop(W.kirjat, 60)); const o = wqRnd(W.kirjat.filter(x => x[1] !== b[1] && Math.abs(x[2] - b[2]) < 60)); return o && [`Teoksen ${b[0]} kirjoitti ${b[1]}.`, `Teoksen ${b[0]} kirjoitti ${o[1]}.`]; },
    () => { const e = wqRnd(ELS()); const o = wqRnd(W.alkuaineet.slice(0, 60).filter(x => x !== e && x[1][0] === e[1][0])) || wqRnd(W.alkuaineet.slice(0, 60).filter(x => x !== e)); return [`Alkuaineen ${e[0]} kemiallinen merkki on ${e[1]}.`, `Alkuaineen ${e[0]} kemiallinen merkki on ${o[1]}.`]; },
    () => { const b = wqRnd(wqTop(W.bandit, 60).filter(b => b[1] > 1950)); const d = wqRnd([-1, 1]) * (3 + Math.floor(Math.random() * 6)); return [`Yhtye ${b[0]} perustettiin vuonna ${b[1]}.`, `Yhtye ${b[0]} perustettiin vuonna ${b[1] + d}.`]; },
    () => { const v = wqRnd(wqTop(W.vuoret, 50).filter(v => v[6].length === 1 && !nz(v[0]).includes(nz(v[2]).slice(0, 4)))); const o = wqRnd(W.maat.filter(c => c[0] !== v[2] && c[3] > 5e6)); return [v[2], o[0]].map(m => `Vuoren ${v[0]} sijaintimaa on ${m}.`); },
    () => { const k = wqRnd(wqTop(W.keksinnot, 60)); const o = wqRnd(W.keksinnot.filter(x => x[1] !== k[1])); return [`${cap(k[0])}: keksijä tai löytäjä on ${k[1]}.`, `${cap(k[0])}: keksijä tai löytäjä on ${o[1]}.`]; },
    () => { const p = wqRnd(people(p => p[1] > 1800 && varmaSynty(p), 80)); const d = wqRnd(p[1] > 2000 ? [-1] : [-1, 1]) * (4 + Math.floor(Math.random() * 9)); return [`${p[0]} syntyi vuonna ${p[1]}.`, `${p[0]} syntyi vuonna ${p[1] + d}.`]; },
    () => { const e = wqRnd(W.euroviisut); const o = wqRnd(W.euroviisut.filter(x => x[3] !== e[3])); return o && [e[3], o[3]].map(m => `Vuoden ${e[0]} Euroviisujen voittajamaa oli ${m}.`); },
    () => { const k = wqRnd(W.kunnat.slice(0, 120).filter(k => k[1])); const o = wqRnd([...new Set(W.kunnat.map(x => x[1]))].filter(x => x && x !== k[1])); return [`${k[6]} maakunta on ${k[1]}.`, `${k[6]} maakunta on ${o}.`]; },
    () => { const b = wqRnd(W.automerkit.filter(b => b[1])); const o = wqRnd([...new Set(W.automerkit.map(x => x[1]).filter(x => x && x !== b[1]))]); return [`Automerkin ${b[0]} kotimaa on ${b[1]}.`, `Automerkin ${b[0]} kotimaa on ${o}.`]; },
    () => { const i = Math.floor(Math.random() * KEHO.length), k = KEHO[i], f = KEHO_S[i]; if (!f) return null; return [f.replace('%', k[1]), f.replace('%', wqRnd(k[2]))]; },
  ];
  // aiheen omat generaattorit, kun niitä on (fn.t = aiheet, merkitään tiedostossa kysymykset-6.js), muuten kaikki
  const omat = (L, topic) => { const o = L.filter(g => g.t?.includes(topic)); return o.length ? o : L; };
  add('valhe', ['Sekalainen'], 0, (topic) => {
    const oma = omat(CLAIMS, topic), gens = oma === CLAIMS || oma.length >= 4 ? shuf(oma).slice(0, 4) : [0, 1, 2, 3].map(() => wqRnd(oma)); const pairs = gens.map(g => { try { return g(); } catch { return null; } });
    if (pairs.some(p => !p || p[0] === p[1]) || new Set(pairs.map(p => p[0].slice(0, 24))).size < 4) return null; // ei kahta väitettä samasta asiasta
    const lie = Math.floor(Math.random() * 4);
    const opts = pairs.map((p, i) => i === lie ? p[1] : p[0]);
    return { special: 'valhe', text: 'Mikä näistä väitteistä on valhe?', sub: 'Kolme väitettä on totta, yksi on keksitty.', opts, correct: lie, ans: opts[lie], fact: 'Totuus: ' + pairs[lie][0], wiki: '' };
  });
  // Kartta-arvaus: kaupunki merkitty maailmankartalle
  const dist = (a, b) => { const r = x => x * Math.PI / 180; return 6371 * Math.acos(Math.min(1, Math.sin(r(a[0])) * Math.sin(r(b[0])) + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.cos(r(b[1] - a[1])))); };
  add('kartta', ['Sekalainen'], 0, () => {
    const L = wqTop(W.kaupungit.filter(k => k[6]?.length), 120); const k = wqRnd(L);
    const c = W.maat.find(c => c[0] === k[1]); const near = W.kaupungit.filter(x => x !== k && x[6]?.length && dist(x[6], k[6]) > 900 && (c ? W.maat.find(m => m[0] === x[1])?.[2] === c[2] : true));
    const r = three(k[0], (near.length >= 3 ? near : W.kaupungit.filter(x => x !== k && x[6]?.length && dist(x[6], k[6]) > 900)).slice(0, 120).map(x => x[0])); if (!r) return null;
    return { special: 'kartta', text: 'Mikä kaupunki on merkitty kartalle?', ...r, ans: k[0], map: k[6], fact: `${k[0]} (${k[1]}), ${fmtN(k[2])} asukasta.`, q: k[5], wiki: k[0], img2: img(k[4]) };
  });
  // Kuvan zoomaus: kuva tarkentuu ja loitontuu pikkuhiljaa
  const ZOOMT = ['eläinkuva', 'lippu', 'kasvot', 'maalaus', 'vaakuna maa', 'auto kuva', 'ruoka kuva', 'hallitsija kuva', 'planeetta kuva', 'automerkki logo', 'juoma kuva'];
  add('zoom', ['Sekalainen'], 0, (topic) => {
    const c = T.filter(t => ZOOMT.includes(t.id) && (topic === 'Sekalainen' || t.topics.includes(topic)));
    for (let k = 0; k < 8; k++) { const t = wqRnd(c.length ? c : T.filter(t => ZOOMT.includes(t.id))); const q = t.make(topic); if (q?.img) return Object.assign(q, { special: 'zoom', zoom: [20 + Math.random() * 60, 20 + Math.random() * 60], sub: 'Kuva loitontuu pikkuhiljaa. Mitä aiemmin vastaat, sitä enemmän pisteitä.' }); }
    return null;
  });
  // Lähimmäs: chat arvaa luvun, lähin voittaa
  const TAIVAAN = { Maa: 'Maan', Kuu: 'Kuun', Mars: 'Marsin', Venus: 'Venuksen', Merkurius: 'Merkuriuksen', Jupiter: 'Jupiterin', Uranus: 'Uranuksen', Saturnus: 'Saturnuksen', Neptunus: 'Neptunuksen', Pluto: 'Pluton' };
  const LUVUT = [
    () => { const b = wqRnd(wqTop(W.rakennukset.filter(b => b[3] > 20), 50)); return [`Kuinka korkea on ${b[0]} (metreinä)?`, b[3], 'm', b[0], b[7], img(b[4])]; },
    () => { const v = wqRnd(wqTop(W.vuoret, 50)); return [`Kuinka korkea on ${vuori(v[0])} (metreinä)?`, v[1], 'm', v[0], v[5], img(v[4])]; },
    () => { const j = wqRnd(wqTop(W.joet, 50)); return [`Kuinka pitkä on ${joki(j[0])} (kilometreinä)?`, j[1], 'km', j[0], j[5], img(j[4])]; },
    () => { const k = wqRnd(W.kunnat.slice(0, 60)); return [`Paljonko on ${k[6]} asukasluku?`, k[2], 'asukasta', k[0], k[5], '']; },
    () => { const c = wqRnd(maat().filter(c => c[3] > 1e6)); return [`Paljonko on ${c[10]} asukasluku (miljoonina)?`, Math.round(c[3] / 1e5) / 10, 'milj.', c[0], c[9], img(c[5])]; },
    () => { const j = wqRnd(W.jarvet.filter(j => j[6] > 0)); return [`Kuinka syvä on ${j[0]} syvimmästä kohdastaan (metreinä)?`, j[6], 'm', j[0], j[5], img(j[4])]; },
    () => { const a = wqRnd(W.automallit.filter(a => a[3] > 100)); return [`Mikä on auton ${a[0]} huippunopeus (km/h)?`, a[3], 'km/h', a[0], a[6], img(a[5])]; },
    () => { const e = wqRnd(W.alkuaineet.filter(e => e[2] <= 92)); return [`Mikä on alkuaineen ${e[0]} järjestysluku?`, e[2], '', e[0], e[5], '']; },
    () => { const p = wqRnd(W.planeetat.filter(p => p[8] === 'p' && p[3])); return [`Mikä on ${TAIVAAN[p[0]] || 'taivaankappaleen ' + p[0]} halkaisija (kilometreinä)?`, Math.round(p[3] / 500), 'km', p[0], p[9], img(p[6])]; },
  ];
  add('lahimmas', ['Sekalainen'], 0, (topic) => {
    const s = wqRnd(omat(LUVUT, topic))(); if (!s || !s[1]) return null;
    const v = s[1] >= 100 ? Math.round(s[1]) : s[1], tol = Math.max(v < 50 ? 2 : 0, v * .15);
    return { special: 'lahimmas', num: 1, unit: s[2], text: s[0], sub: `Kirjoita luku chattiin. Lähin voittaa, yli 15 % pieleen mennyt kerää huikan.`, opts: [], correct: -1, y: v, tol, ans: (v < 100 ? String(v).replace('.', ',') : fmtN(v)) + (s[2] ? ' ' + s[2] : ''), fact: piste(`${s[3]}: ${v < 100 ? String(v).replace('.', ',') : fmtN(v)}${s[2] ? ' ' + s[2] : ''}.`), q: s[4], wiki: s[3], img2: s[5] };
  }, 'year');
  // Yhteinen nimittäjä: mikä yhdistää nämä kolme?
  const GROUPS = [
    () => { const by = {}; wqTop(W.kaupungit, 200).forEach(k => (by[k[1]] ??= []).push(k[0])); return ['maa', by, x => `Kaupunkien maa on ${x}`]; },
    () => { const by = {}; W.elokuvat.forEach(f => f[2]?.length === 1 && (by[f[2][0]] ??= []).push(f[0])); return ['ohjaaja', by, x => `Ohjaaja on ${x}`]; },
    () => { const by = {}; W.kirjat.forEach(b => (by[b[1]] ??= []).push(b[0])); return ['kirjailija', by, x => `Kirjoittaja on ${x}`]; },
    () => { const by = {}; W.albumit.concat(W.salbumit).forEach(a => (by[a[1]] ??= []).push(a[0])); return ['artisti', by, x => `Albumien tekijä on ${x}`]; },
    () => { const by = {}; W.kunnat.forEach(k => k[1] && (by[k[1]] ??= []).push(k[0])); return ['maakunta', by, x => `Kuntien maakunta on ${x}`]; },
    () => { const by = {}; people(p => p[7], 300).forEach(p => (by[p[7]] ??= []).push(p[0])); return ['laji', by, x => `Laji: ${x}`]; },
    () => { const by = {}; W.ruoat.forEach(f => (by[f[1]] ??= []).push(f[0])); return ['ruoka', by, x => `Ruokien kotimaa on ${x}`]; },
    () => { const by = {}; W.automallit.forEach(a => (by[a[1]] ??= []).push(a[7])); return ['auto', by, x => `Automerkki on ${x}`]; },
    () => { const by = {}; W.elaimet.forEach(e => e[4] && (by[e[4]] ??= []).push(e[0])); return ['eläin', by, x => `Ne kuuluvat ryhmään ${x}`]; },
  ];
  add('nimittaja', ['Sekalainen'], 0, (topic) => {
    const [, by, fmt] = wqRnd(omat(GROUPS, topic))(); const keys = Object.keys(by).filter(k => k && by[k].length >= 3); if (keys.length < 4) return null;
    const key = wqRnd(keys); const items = shuf(by[key]).slice(0, 3);
    // vastaus ei saa lukea vihjeissä ("uuttukyyhky, sepelkyyhky" -> kyyhkyt, "Mazda RX-8" -> Mazda)
    const osat = String(key).split(/[\s-]+/).map(nz).filter(o => o.length >= 4).map(o => o.slice(0, Math.max(4, o.length - 2)));
    if (new Set(items.map(nz)).size < 3 || items.some(i => osat.some(o => nz(i).includes(o)))) return null;
    const muut = keys.filter(k => k !== key && items.every(i => by[k].includes(i))); // toinen ryhmä, johon kaikki kolme sopivat
    const r = three(key, keys, muut); if (!r) return null;
    return { special: 'nimittaja', text: 'Mikä yhdistää nämä kolme?', sub: items.join(' · '), clues: items, ...r, opts: r.opts.map(fmt), ans: fmt(key), fact: `${items.join(', ')}. ${fmt(key)}.`.replace(/(?<!\.)\.\.(?!\.)/g, '.'), wiki: key };
  });
  // arkinimet ja leffan nimen puolikas ("Pulp Fiction", "Kuninkaan paluu") kelpaavat, jos ne tarkoittavat vain yhtä kohdetta
  const MAA_MUU = { 'Yhdysvallat': ['USA', 'Amerikan yhdysvallat', 'Amerikka'], 'Iso-Britannia': ['Britannia', 'UK', 'Yhdistynyt kuningaskunta'], 'Alankomaat': ['Hollanti'], 'Myanmar': ['Burma'], 'Eswatini': ['Swazimaa'], 'Yhdistyneet arabiemiirikunnat': ['Arabiemiraatit', 'Arabiemiirikunnat', 'Emiraatit'], 'Pohjois-Makedonia': ['Makedonia'], 'Kongon demokraattinen tasavalta': ['Kongo-Kinshasa'], 'Kongon tasavalta': ['Kongo-Brazzaville'], 'Vatikaani': ['Vatikaanivaltio'], 'Valko-Venäjä': ['Belarus'], 'Kiina': ['Kiinan kansantasavalta'], 'Norsunluurannikko': ['Côte d’Ivoire'], 'Bosnia ja Hertsegovina': ['Bosnia'], 'Tšekki': ['Tšekin tasavalta'] };
  const elokuvanOsat = n => n.split(/ – |: /).slice(0, 9).filter((o, i, L) => L.length > 1 && nz(o).length >= 4 && W.elokuvat.filter(x => nz(x[0]).includes(nz(o))).length === 1);
  // Arvaa artikkeli: johdanto paljastuu lause kerrallaan (Wikipediasta pelin aikana; ilman verkkoa vihjeet Wikidatasta)
  const ARTIKKELIT = [
    (topic) => { const kuka = KUKA[topic] || (() => true); const p = wqRnd(people(p => kuka(p) && p[6] && p[8].length, 40)); return p && [p[0], [p[0].split(' ').pop()], [`Henkilö, ${p[2] ? 'eli ' + ys(p[1]) + '–' + ys(p[2]) : 'syntynyt ' + ys(p[1])}`.replace(/\.?$/, '.'), `Kansalaisuus: ${p[6]}.`, `Ammatti: ${ammattiTxt(p)}.`, cap(p[5] || '')], p[11], img(p[4])]; },
    () => { const c = wqRnd(maat()); return [c[0], MAA_MUU[c[0]] || [], [`Valtio maanosassa ${c[2]}.`, `Asukkaita noin ${c[3] < 1e6 ? fmtN(Math.round(c[3] / 1000) * 1000) : fmtN(c[3] / 1e6) + (c[3] < 1.5e6 ? ' miljoona' : ' miljoonaa')}.`, c[6] ? `Valuutta: ${c[6]}.` : '', c[7] ? `Korkein kohta: ${c[7]}.` : '', c[1] ? `Pääkaupunki: ${c[1]}.` : ''], c[9], img(c[5])]; },
    () => { const f = wqRnd(films()); return [f[0], elokuvanOsat(f[0]), [`Elokuva vuodelta ${f[1]}.`, f[3] ? `Tuotantomaa: ${f[3]}.` : '', f[2]?.length ? `Ohjaaja: ${f[2].join(', ')}.` : ''], f[5], '']; },
    () => { const b = wqRnd(wqTop(W.bandit, 60)); return [b[0], [], [b[1] ? `Yhtye, perustettu ${b[1]}.` : 'Yhtye.', b[2] ? `Kotimaa: ${b[2]}.` : '', W.albumit.find(a => a[1] === b[0]) ? `Kuuluisa albumi: ${W.albumit.find(a => a[1] === b[0])[0].replace(/\.$/, '')}.` : ''], b[5], img(b[4])]; },
    () => { const k = wqRnd(wqTop(W.kaupungit, 80)); return [k[0], [], [`Kaupunki, jossa asuu noin ${k[2] < 1e6 ? fmtN(Math.round(k[2] / 1e4) * 1e4) : String(Math.round(k[2] / 1e5) / 10).replace('.', ',') + ' miljoonaa'} ihmistä.`, `Maa: ${k[1]}.`], k[5], img(k[4])]; },
  ];
  add('arvaa', ['Sekalainen'], 0, (topic) => {
    const pick = wqRnd(omat(ARTIKKELIT, topic))(topic);
    if (!pick) return null;
    const [ans, alts, clues, q, im] = pick;
    return { special: 'arvaa', text: 'Arvaa artikkeli', sub: 'Wikipedia-artikkelin johdanto paljastuu lause kerrallaan. Ei vaihtoehtoja a–d: kirjoita artikkelin nimi chattiin. Jos chat ehtii ennen juontajaa, juontaja kerää huikan.', ans, alts: [ans, ...alts].filter((a, i) => a && (!i || (a.length >= 2 && !/^(?:[IVXL]+|Jr\.)$/.test(a)))), clues: clues.filter(c => c && !(nz(ans).length >= 3 && nz(c).includes(nz(ans)))), opts: [], correct: -1, q, wiki: ans, img2: im, needIntro: 1 };
  }, 'free');
  // Wiki-kilpajuoksu: peli hoitaa kulun (linkit haetaan Wikipediasta)
  const HUBS = ['Suomi', 'Yhdysvallat', 'Toinen maailmansota', 'Eurooppa', 'Jalkapallo', 'Olympialaiset', 'Kuu', 'Rooman valtakunta', 'Elokuva', 'Rock', 'Kristinusko', 'Japani', 'Napoleon I', 'Internet', 'Aurinko', 'Saksa', 'Ranska', 'Venäjä', 'Kiina', 'Englannin kieli'];
  const LAHDOT = [() => wqTop(W.elaimet, 80), () => wqTop(W.keksinnot, 60), () => wqTop(W.elokuvat, 80), () => people(p => p[10], 80), () => wqTop(W.ruoat, 50), () => wqTop(W.kaupungit, 120)];
  add('kilpa', ['Sekalainen'], 0, (topic) => {
    const pool = wqRnd(omat(LAHDOT, topic))(topic);
    const a = wqRnd(pool); const target = wqRnd(HUBS);
    if (!a || nz(a[0]) === nz(target)) return null;
    return { special: 'kilpa', text: `Wiki-kilpajuoksu: ${cap(a[0])} → ${target}`, start: cap(a[0]), target, ans: target, opts: [], correct: -1, wiki: target };
  }, 'race');

  const byTopic = t => T.filter(x => x.w > 0 && (t === 'Sekalainen' || x.topics.includes(t)));
  const lastTypes = [];
  const lw = s => ' ' + String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  const leaks = q => { const t = nz(q.text), a = nz(q.ans), tw = lw(q.text); if (q.optImgs) return false;
    return (a.length >= 4 && t.includes(a)) || q.opts.some((o, i) => i !== q.correct && nz(o).length >= 4 && tw.includes(lw(o))) || q.opts.some((o, i) => i !== q.correct && twin(o, q.ans)); };
  const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
  const twin = (x, y) => { [x, y] = [String(x).toLowerCase(), String(y).toLowerCase()].sort((a, b) => a.length - b.length); const rest = y.slice(x.length); // Stellantis / Stellantis North America, Neuvostoliitto / Neuvostoliiton avaruusohjelma: molemmat kävisivät
    return (y.startsWith(x) && /^[\s\-–]/.test(rest) && !/^[\s\-–]*[\divxlc]+$/.test(rest)) || (!x.includes(' ') && x.length >= 5 && y.includes(' ') && x[0] === y[0] && y.split(' ')[0] !== x && lev(x, y.split(' ')[0]) <= 2); };
  // Muisti pelien välillä: viimeiset 300 kysymystä selaimen muistissa, jotta saman illan pelit eivät toista toisiaan
  const MUISTI = 'wikivisa_muisti', MUISTIA = 300;
  let muisti = null; // vanhin ensin
  const lueMuisti = () => { if (!muisti) { try { const m = JSON.parse(globalThis.localStorage?.getItem(MUISTI) || '[]'); muisti = Array.isArray(m) ? m.map(String).slice(-MUISTIA) : []; } catch { muisti = []; } } return muisti; };
  const muista = key => { const i = lueMuisti().indexOf(key); if (i >= 0) muisti.splice(i, 1); muisti.push(key); muisti.splice(0, muisti.length - MUISTIA); try { globalThis.localStorage?.setItem(MUISTI, JSON.stringify(muisti)); } catch { /* muisti täynnä tai estetty: peli jatkuu ilman */ } };
  const pieni = o => /^\p{Ll}[\p{Ll}\d-]*(?![\p{L}.])/u.test(o), isoksi = o => pieni(o) ? cap(o) : o; // t.A.T.u. ja maNga pysyvät
  function make(topic, special) {
    let vanha = null; // muistissa oleva varakysymys: otetaan kauimmin sitten kysytty, jos uutta ei löydy
    const valmis = ({ q, ty, tp, key, jalki }) => { used.add(key); used.add(jalki); lastTypes.push(ty.id); muista(key); return Object.assign({ type: ty.id, kind: ty.kind, topic: tp }, q); };
    for (let k = 0; k < 80; k++) {
      let ty;
      if (special) ty = T.find(x => x.id === special);
      else {
        const all = byTopic(topic), back = Math.min(3, all.length - 2);
        const list = all.filter(x => back < 1 || !lastTypes.slice(-back).includes(x.id)); // sama tyyppi ei heti uudestaan
        let sum = 0; const ws = list.map(x => (sum += x.w)); const r = Math.random() * sum; ty = list[ws.findIndex(v => v >= r)];
      }
      if (!ty) return null;
      const tp = topic === 'Sekalainen' && !special ? wqRnd(ty.topics) : topic;
      let q = null; try { q = ty.make(tp); } catch (e) { q = null; }
      if (!q || (!['year', 'order', 'free', 'race'].includes(ty.kind) && (!q.opts || q.opts.length !== 4 || q.correct < 0))) continue;
      if (ty.kind === 'abc' && leaks(q)) continue; // vastaus tai harhautus näkyy jo kysymyksessä (esim. Queen II -> Queen)
      if (q.opts && q.opts.some(o => /^\p{Lu}/u.test(o)) && q.opts.some(pieni)) { // isot ja pienet sekaisin (Tetris, insuliini): kaikki isolla, ettei ainoa isolla alkava paljasta vastausta
        q.opts = q.opts.map(isoksi); q.ans = q.opts[q.correct]; if (q.facts) q.facts = q.facts.map(f => Array.isArray(f) ? [isoksi(f[0]), ...f.slice(1)] : f);
      }
      if (q.nums && q.opts) q.ans = q.opts[q.correct]; // vuosivaihtoehdot: vastaus samassa muodossa kuin vaihtoehto (650 eaa.)
      if (DIFF === 1 && k < 40 && q.q && vierasLista().has(q.q)) continue; // helpolla ei kysytä tuntemattomista
      const oma = q.items ? [...q.items].sort().join() : ty.kind === 'race' ? 'reitti' : ''; // vakiotekstiset kierrokset tunnistetaan sisällöstä, ei vastauksesta
      const key = q.text + '|' + (oma || q.ans), jalki = oma ? key : 'a|' + nz(q.ans) + '|' + ty.id;
      if (used.has(key) || used.has(jalki)) continue;
      const ehdokas = { q, ty, tp, key, jalki }, i = lueMuisti().indexOf(key);
      if (i < 0) return valmis(ehdokas);
      if (!vanha || i < vanha.i) vanha = { ...ehdokas, i };
    }
    return vanha ? valmis(vanha) : null;
  }
  const used = new Set();
const WQ = { make, TOPICS: WQ_TOPICS, types: T, setDiff: d => { DIFF = d; }, reset: () => { used.clear(); lastTypes.length = 0; }, nz };
