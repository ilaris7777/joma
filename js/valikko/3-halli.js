/* JOMA ARENA – alkuvalikko, osa 3: Hall of Fame -nauha kanavan tilastoista (juomapelit_v1, Ilari 2026-12-19).
   Illan juomat, kaikkien aikojen juojat, nopein kippis, pelikohtaiset tietäjät (vaihtuvat) ja baarin !juoma-tilaukset. */
const Halli = (() => {
  const box = document.getElementById('hofIn'), { esc } = Areena, KEY = 'juomapelit_v1';
  const GAMES = [['biisivisa', 'Biisivisa', '#ff72be'], ['wikivisa', 'Wiki-visa', '#ffc94a'], ['ristinolla', 'Ristinolla', '#42f3ff'], ['megaruksi', 'Megaruksi', '#42f3ff'],
    ['labyrintti', 'Labyrintti', '#aa83ff'], ['zoomikuva', 'Zoomikuva', '#42f3ff'], ['hinta', 'Hinta oikein', '#ffc94a'], ['nirmopelit', 'Nirmopelit', '#ffb238']];
  const db = () => JomaKausi.lue();
  const night = () => { const d = new Date(Date.now() - 6 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  let ch = '', gi = 0, rot = 0;
  const top = (o, f, n = 3, asc = false) => Object.entries(o || {}).filter(([, v]) => f(v) > 0 && f(v) < Infinity).sort((a, b) => asc ? f(a[1]) - f(b[1]) : f(b[1]) - f(a[1])).slice(0, n);
  // visat tallentavat juontajan nimellä "nimi (juontaja)", muut pelit pelkällä nimellä: sama ihminen, yksi rivi (kuten liigassa)
  const yhdista = o => { const m = {}, r = Object.create(null); for (const [n, v] of Object.entries(o || {})) { if (!v) continue; const k = JomaKausi.avain(n), nm = m['_' + k] ??= JomaKausi.paljas(n), e = r[nm];
    if (!e) { r[nm] = { ...v }; continue; } for (const f of ['d', 'p']) e[f] = (e[f] || 0) + (v[f] || 0); e.f = Math.min(e.f || Infinity, v.f || Infinity); } return r; };
  const list = (rows, fmt, sija = (v, i) => i + 1) => rows.length ? '<ol>' + rows.map(([n, v], i) => `<li><i${sija(v, i) === 1 ? ' class="y"' : ''}>${sija(v, i)}</i><span>${esc(n)}</span><b>${fmt(v)}</b></li>`).join('') + '</ol>' : '';
  const card = (t, c, body, empty, small = '') => `<div class="hcard" style="--hc:${c}"><h3>${t}${small ? `<small>${small}</small>` : ''}</h3>${body || `<p class="empty">${empty}</p>`}</div>`;
  function knowers(c) {
    const have = GAMES.filter(([g]) => top(c.games?.[g]?.all, v => v.p || 0, 1).length);
    if (!have.length) return card('Tietäjät', '#5dffb0', '', 'Pelin parhaat vastaajat ilmestyvät tähän.');
    const [g, n, col] = have[gi % have.length];
    return card('Tietäjät', col, '<div class="fade">' + list(top(yhdista(c.games[g].all), v => v.p || 0), v => v.p) + '</div>', '', n);
  }
  // kauden liigataulukon kärki (js/yhteiset/kausi.js); koko taulukko liiga.html
  function liiga() {
    const K = window.JomaKausi; if (!K) return '';
    const tab = K.taulukko(ch).slice(0, 4), champ = K.hallitsevat(ch), d = K.jaljella();
    return `<a class="hcard hlink" href="liiga.html" style="--hc:var(--gold)"><h3>Kausi<small>${esc(K.nimi(K.nyt()))} · ${d <= 1 ? 'viimeinen ilta' : d + ' pv'}</small></h3>`
      + (tab.length ? list(tab.map(r => [r.name + (champ.includes(r.name) ? ' 👑' : ''), r]), r => r.lp + ' LP', r => r.sija) : '<p class="empty">Liigapisteet kertyvät kaikista peleistä.</p>') + '</a>';
  }
  let views = 0, vi = 0;
  function draw(channel) {
    if (channel != null) ch = channel;
    const c = db()[ch] || {}, n = yhdista(c.nights?.[night()]), all = yhdista(c.all);
    const tot = Object.values(n).reduce((s, v) => s + (v.d || 0), 0), who = Object.values(n).filter(v => v.d).length;
    const now = Date.now(), picks = Object.values(c.picks || {}).filter(p => p && p.d && now - (p.t || 0) < 16 * 3600e3).sort((a, b) => b.t - a.t).slice(0, 3);
    const v = [
      `<div class="hcard" style="--hc:var(--gold)"><h3>Illan juomat${ch ? `<small>#${esc(ch)}</small>` : ''}</h3><div class="tot"><b>${tot}</b><span>${tot ? `${who} ${who === 1 ? 'juoja' : 'juojaa'} tänä iltana` : ch ? 'Ilta on vielä nuori' : 'Valitse kanava Studiosta'}</span></div></div>`,
      card('Eniten juoneet', '#ff72be', list(top(all, v => v.d || 0), v => v.d), 'Kaikkien aikojen juojat näkyvät tässä.', 'kaikki ajat'),
      card('Nopein kippis', '#42f3ff', list(top(all, v => v.f || Infinity, 3, true), v => String(v.f).replace('.', ',') + ' s'), 'Nopeimmat kuittaukset näkyvät tässä.'),
      knowers(c),
      liiga(),
      card('Baarin tilaukset', '#ffc94a', picks.length ? '<ol>' + picks.map(p => `<li><img src="baari/${encodeURI(p.file)}.webp" alt=""><span>${esc(p.n)}</span><b>${esc(p.d)}</b></li>`).join('') + '</ol>' : '', 'Chat tilaa juoman: <b>!juoma lonkero</b>')
    ];
    views = v.length; vi %= views;
    box.innerHTML = v[vi] + '<div class="hdots">' + v.map((_, i) => `<i class="${i === vi ? 'on' : ''}"></i>`).join('') + '</div>';
  }
  function resetNight() { const d = db(); if (d[ch]?.nights) { delete d[ch].nights[night()]; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} } draw(); }
  clearInterval(rot); rot = setInterval(() => { vi = (vi + 1) % (views || 1); if (vi === 3) gi++; draw(); }, 6500);
  addEventListener('storage', e => { if (e.key === KEY) draw(); });
  return { draw, resetNight };
})();
