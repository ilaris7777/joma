/* JOMA ARENA – alkuvalikko, osa 4: chat äänestää seuraavan pelin (Ilari 2026-12-24). Säännöt ja ajastus: js/yhteiset/aanestys.js.
   Avoin äänestys on aina taustalla. V tai nappi "Chat päättää" antaa 15 s, sitten odotetaan viiveellä katsovat, tasatilanne arvotaan ja voittaja avautuu itsestään.
   Vaiheet (vaihe): avoin -> kello -> viive -> (arvonta) -> voitto -> peli, tai viive -> tyhja -> avoin. Esc palaa avoimeen ja äänet jäävät. */
const Votes = (() => {
  const { cards, ls } = Areena, $ = id => document.getElementById(id), deck = $('deck'), btn = $('voteGo'), pick = document.querySelector('.pick'), brand = pick.parentNode;
  const SANAT = [['biisi', 'biisi visa', 'musa', 'musavisa'], ['wiki', 'wikivisa'], ['risti', 'risti nolla', 'ruksi', 'megaruksi'], ['laby', 'sokkelo'], ['zoomi', 'zoom', 'zoomi kuva'], ['hinta', 'hintaoikein'], ['nirmo', 'nirmo pelit', 'humala', 'humalazoom']];
  const nimi = i => cards[i].querySelector('h2').textContent;
  const SP = +window.JOMA_AANI_NOPEUS || 1, KESTO = 15, VOITTO = 3000, TYHJA = 2000, SUOJA = 400, VANHA = 15 * 60e3; // nopeus: testit
  const K = cards.map(c => { const v = c.querySelector('.votes'); return { c, valo: v.querySelector('i'), luku: v.querySelector('b'), nimet: v.querySelector('ul'), n: '' }; });
  let on = ls('joma_valikko_aanestys', '1') === '1', vaihe = 'avoin', painettu = -1e9, ajastin = 0, piirto = 0, hyppy = 0, sek = -1;
  const viesti = new Map(), laput = new Map(); // katsojan viimeisin viesti ja näkyvä nimilappu
  const live = () => $('live').classList.contains('on');
  const a = JomaAani.luo({ vaihdot: SANAT.map((sanat, i) => ({ nimi: nimi(i), sanat })), kesto: Infinity, nopeus: SP, arvottavat, onAani: () => pian(), onTikki: aika,
    onTila: s => { if (s === 'viive') { aseta('viive'); draw(); } if (s === 'arvonta') arvonta(); }, tulos: t => { if (t.yht) voitto(t); else { aseta('tyhja'); draw(); } } });

  /* ---------- äänet ---------- */
  function chat(user, name, raw) {
    if (!on) return null; if (vaihe === 'tyhja' && a.tulkitse(raw) >= 0) keskeyta();
    const { i, syy } = a.chat(user, name, raw); if (i < 0) return null;
    JomaChat.ok?.('ääni: ' + nimi(i)); if (!syy) lappu(user, name, i); return i;
  }
  function elossa(user) { viesti.set(user, Date.now()); }
  setInterval(() => { // ääni vanhenee, kun katsoja on ollut 15 min hiljaa; käynnissä olevaan ratkaisuun ei kosketa
    if (vaihe === 'avoin') siivoa();
  }, 20000);
  function siivoa() { const raja = Date.now() - VANHA; for (const u of [...a.aanet.keys()]) if ((viesti.get(u) || 0) < raja) a.poista(u); }
  let mitta = null;
  function lappu(user, name, i) { // enintään kolme uusinta nimeä kortilla; pitkä nimi pienenee niin, että se mahtuu kokonaan
    laput.get(user)?.remove(); const x = K[i], li = document.createElement('li'); li.textContent = name;
    if (!mitta) { mitta = document.createElement('canvas').getContext('2d'); mitta.font = '700 100px "Barlow Condensed","Arial Narrow",sans-serif'; }
    const em = mitta.measureText(name).width / 100 + 1.1; if (em * .062 > .59) li.style.fontSize = `calc(var(--h) * ${(.59 / em).toFixed(4)})`; // kortin leveys on 2/3 korkeudesta
    laput.set(user, li); x.nimet.prepend(li); while (x.nimet.children.length > 3) x.nimet.lastChild.remove();
    setTimeout(() => { li.remove(); if (laput.get(user) === li) laput.delete(user); }, 4000);
  }
  function johdossa() { const n = a.laske(), m = Math.max(...n); return on && m ? n.map((_, i) => i).filter(i => n[i] === m) : []; }
  const leader = () => johdossa()[0] ?? null;

  /* ---------- piirto ---------- */
  const pian = () => { piirto ||= setTimeout(draw, 80); }; // ääniryöppy piirretään kerralla
  function draw() {
    clearTimeout(piirto); piirto = 0; const n = a.laske(), yht = a.aanet.size, max = Math.max(...n), l = johdossa(), piilo = vaihe === 'viive';
    deck.classList.toggle('voting', on && (yht > 0 || vaihe !== 'avoin')); deck.classList.toggle('peite', piilo);
    if (!piilo) K.forEach((x, i) => {
      x.valo.style.setProperty('--p', yht ? Math.min(.82, n[i] / Math.max(yht / 2, max)).toFixed(3) : 0);
      const lead = l.length === 1 && l[0] === i, kulta = vaihe === 'voitto' ? i === a.t.voittaja : lead, v = n[i] + (kulta ? 'k' : ''); x.c.classList.toggle('lead', lead);
      if (x.n !== v) { x.n = v; if (n[i]) JomaNum.aseta(x.luku, n[i], { vari: kulta ? 'kulta' : 'neon', efekti: 'pomppu' }); else x.luku.textContent = ''; }
    });
    nappi(l);
  }
  function nappi(l = johdossa()) { // teksti kertoo, mitä painallus tekee juuri nyt
    btn.hidden = !on || !live() && vaihe !== 'arvonta' && vaihe !== 'voitto'; if (btn.hidden) return;
    const [pieni, iso] = { kello: ['Äänestys käynnissä', 'Sulje äänestys'], viive: ['Viimeiset äänet', 'Näytä tulos'], arvonta: ['Tasan', 'Ohita arvonta'], voitto: ['Chat valitsi', 'Avaa peli'] }[vaihe]
      || [!l.length ? '' : l.length > 1 ? `Tasan ${l.length} peliä` : 'Johdossa ' + nimi(l[0]), 'Chat päättää'];
    const s = btn.querySelector('small'), b = btn.querySelector('b'); if (s.textContent === pieni && b.textContent === iso && btn.offsetParent) return;
    s.textContent = pieni; s.hidden = !pieni; b.textContent = iso; btn.style.setProperty('--vc', l.length === 1 && vaihe === 'avoin' ? cards[l[0]].style.getPropertyValue('--a') : 'var(--gold)');
    btn.parentNode.style.setProperty('--vgw', btn.offsetWidth + 'px');
  }
  /* otsikkorivi: avoimena yksi rivi, ratkaisun aikana laskuri ja teksti logon alla */
  function otsikko(html, luokka = '') { brand.classList.toggle('paattaa', !!html); if (html) pick.innerHTML = `<span class="pt ${luokka}">${html}</span>`; else pick.textContent = on && live() ? `Chat: äänestä peli 1–${cards.length}` : 'Valitse pelimuoto'; }
  function aseta(v) {
    vaihe = v; clearTimeout(ajastin); clearInterval(hyppy); painettu = performance.now(); sek = -1;
    deck.classList.toggle('arvonta', v === 'arvonta'); deck.classList.toggle('ratkesi', v === 'voitto');
    if (v !== 'arvonta') cards.forEach(c => c.classList.remove('arpa', 'ulkona')); if (v !== 'voitto') cards.forEach(c => c.classList.remove('voitti'));
    if (v === 'avoin') otsikko('');
    if (v === 'kello') { otsikko(`<span class="luku"></span><div><b>Chat päättää</b><small>Kirjoita chattiin 1–${cards.length}</small></div>`); aika(); }
    if (v === 'viive') otsikko('<div><b>Viimeiset äänet…</b></div>', 'yksi');
    if (v === 'tyhja') { otsikko('<div><b>Ei ääniä</b></div>', 'yksi'); ajastin = setTimeout(keskeyta, TYHJA / SP); }
    nappi();
  }
  function aika() { if (vaihe !== 'kello' || a.tila !== 'auki') return; const s = Math.ceil(a.jaljella() - .05), e = pick.querySelector('.luku'); if (s === sek || !e) return; sek = s; JomaNum.aseta(e, s, { efekti: s <= 5 ? 'pomppu' : '' }); }

  /* ---------- ratkaisu ---------- */
  function start() { // V, nappi: käynnistä -> sulje laskuri -> näytä tulos -> ohita arvonta -> avaa peli
    if (!on || performance.now() - painettu < SUOJA) return;
    if (vaihe === 'avoin' || vaihe === 'tyhja') {
      if (!live()) return; siivoa(); a.kello(KESTO, Math.max(0, +$('stDelay').value || 0)); aseta('kello'); draw();
    } else if (vaihe === 'voitto') avaa(); else a.paina();
  }
  function arvottavat(tasan) { // juuri pelattu peli jää arvonnasta pois, jos muitakin on tasoissa; ilman ääniä ei arvota mitään
    if (!a.aanet.size) return [tasan[0]];
    const ed = cards.findIndex(c => c.getAttribute('href') === ls('joma_viimeisin_peli').replace('megaruksi.html', 'ristinolla.html')); return tasan.filter(i => i !== ed);
  }
  function arvonta() { // valo hyppii tasoissa olevilla ja pysähtyy voittajaan
    const t = a.t, T = t.tasan;
    aseta('arvonta'); draw(); otsikko('<div><b>Tasan!</b><small>Arpa ratkaisee</small></div>', 'yksi');
    cards.forEach((c, i) => c.classList.toggle('ulkona', !T.includes(i)));
    const w = T.indexOf(t.voittaja), ASK = 9, ms = 1600 * .88 / SP, t0 = performance.now(); let k = -1;
    const hyppaa = () => { const s = Math.min(ASK, Math.floor(ASK * (1 - Math.pow(1 - Math.min(1, (performance.now() - t0) / ms), 1.8)))); if (s === k) return; k = s; const nyt = T[((w - ASK + s) % T.length + T.length) % T.length]; cards.forEach((c, i) => c.classList.toggle('arpa', i === nyt)); };
    hyppaa(); hyppy = setInterval(hyppaa, 40);
  }
  function voitto(t) {
    const w = t.voittaja, eka = t.tapa === 'tasan' ? 'Tasan, arpa ratkaisi:' : t.n.filter(x => x === t.n[w]).length > 1 ? 'Tasan, vaihteeksi:' : 'Chat valitsi:'; aseta('voitto'); cards[w].classList.add('voitti'); draw(); Areena.select(w);
    otsikko(`<div><small>${eka}</small> <b>${Areena.esc(nimi(w))}</b></div>`, 'yksi voitto');
    ajastin = setTimeout(avaa, VOITTO / SP);
  }
  const avaa = () => { if (vaihe === 'voitto') Areena.go(a.t.voittaja); };
  function keskeyta() { if (vaihe === 'avoin') return; a.avoimeksi(); aseta('avoin'); draw(); } // äänet jäävät
  let katko = 0;
  function kehote() { // yhteyden tila vaihtui: lyhyt katko ei peru laskuria
    if (live()) { clearTimeout(katko); katko = 0; } else if ((vaihe === 'kello' || vaihe === 'viive') && !katko) katko = setTimeout(() => { katko = 0; if (!live() && (vaihe === 'kello' || vaihe === 'viive')) keskeyta(); }, 5000);
    if (vaihe === 'avoin') otsikko(''); nappi();
  }
  function reset() { keskeyta(); a.nollaa(); viesti.clear(); laput.forEach(l => l.remove()); laput.clear(); draw(); kehote(); }

  btn.innerHTML = '<span><small></small><b></b></span><kbd>V</kbd>';
  btn.onclick = () => { btn.blur(); start(); }; // blur: Enter avaa sen jälkeen pelin eikä paina nappia uudelleen
  return { chat, elossa, leader, start, kehote, reset, keskeyta, lukittu: () => vaihe === 'arvonta' || vaihe === 'voitto', lahto() { clearTimeout(ajastin); clearInterval(hyppy); a.avoimeksi(); },
    enable(v) { on = v; if (!v) reset(); draw(); kehote(); }, get vaihe() { return vaihe; }, get aanet() { return a; } };
})();
