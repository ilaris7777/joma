/* Liigataulukko (Ilari 2026-12-19): kauden (kuukauden) liigapisteet kaikista peleistä, illan nousut ja mestarit.
   Tiedot: JomaKausi (js/yhteiset/kausi.js). Kanava: ?kanava=, muistettu kanava tai viimeksi pelattu. Chat yhdistetään, jotta !sija toimii. */
(() => {
  const K = window.JomaKausi, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GN = { biisivisa: 'Biisivisa', wikivisa: 'Wiki-visa', ristinolla: 'Ristinolla', megaruksi: 'Megaruksi', labyrintti: 'Labyrintti', zoomikuva: 'Zoomikuva', hinta: 'Hinta oikein', nirmopelit: 'Nirmopelit' };
  const MED = ['m1', 'm2', 'm3'];
  const qs = new URLSearchParams(location.search).get('kanava');
  let ch = (qs || window.JomaNav?.channel() || '').toLowerCase(), kausi = K.nyt(), chat = null;
  const kaudet = () => { const s = new Set([K.nyt()]); K.mestarit(ch).forEach(m => s.add(m.kausi)); return [...s].sort(); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function pickCh() {
    const all = K.kanavat();
    if (!ch || (!all.includes(ch) && all.length && !qs && !window.JomaNav?.channel())) ch = all[0] || ch; // uusin ilta ensin (kausi.js)
    const list = [...new Set([ch, ...all].filter(Boolean))];
    $('chs').innerHTML = list.length > 1 ? list.map(c => `<button type="button" class="ch ${c === ch ? 'on' : ''}" data-c="${esc(c)}">#${esc(c)}</button>`).join('') : '';
  }
  function draw() {
    pickCh();
    const cur = kausi === K.nyt(), ks = kaudet(), i = ks.indexOf(kausi);
    $('prev').disabled = i <= 0; $('next').disabled = i < 0 || i >= ks.length - 1;
    $('kick').textContent = cur ? 'Kausi käynnissä' : 'Päättynyt kausi';
    $('title').textContent = cap(K.nimi(kausi));
    const left = K.jaljella();
    $('sub').innerHTML = (ch ? `#${esc(ch)} · ` : '') + (cur ? (left <= 1 ? 'Viimeinen ilta' : `${left} päivää jäljellä`) : 'Lopputulos');
    const champ = K.hallitsevat(ch), tonight = K.ilta();
    const tab = K.taulukko(ch, kausi), before = cur ? new Map(K.taulukko(ch, kausi, tonight).map(r => [r.name, r.sija])) : new Map();
    if (!tab.length) { $('tab').innerHTML = `<p class="empty">${ch ? 'Kausi alkaa ensimmäisestä vastauksesta.' : 'Pelaa peli kanavalla, niin liiga alkaa.'}</p>`; }
    else $('tab').innerHTML = `<table><thead><tr><th class="r">#</th><th></th><th class="n">Pelaaja</th><th>Illat</th><th>Oikein</th><th class="lp">LP</th></tr></thead><tbody>${tab.map(r => {
      const b = before.get(r.name), mv = !cur || !r.tanaan ? '' : b == null ? '<em class="up">uusi</em>' : b > r.sija ? `<em class="up">▲${b - r.sija}</em>` : b < r.sija ? `<em class="dn">▼${r.sija - b}</em>` : '';
      const best = Object.entries(r.g || {}).sort((a, b) => b[1] - a[1])[0];
      return `<tr class="${MED[r.sija - 1] || ''}"><td class="r">${r.sija}</td><td class="mv">${mv}</td><td class="n"><span>${esc(r.name)}</span>${champ.includes(r.name) ? '<i class="crown" title="Hallitseva mestari">👑</i>' : ''}${best ? `<small>${esc(GN[best[0]] || best[0])}</small>` : ''}</td><td>${r.illat}</td><td>${r.c}</td><td class="lp">${r.lp}</td></tr>`; }).join('')}</tbody></table>`;
    const ms = K.mestarit(ch);
    $('champs').hidden = !ms.length;
    $('champList').innerHTML = ms.slice(0, 6).map(m => `<div class="cs"><b>${esc(cap(K.nimi(m.kausi)))}</b><ol>${m.mitalit.map(x => `<li class="${MED[x.sija - 1]}"><i></i><span>${esc(x.name)}</span><em>${x.lp}</em></li>`).join('')}</ol></div>`).join('');
    const nt = cur ? tab.filter(r => r.tanaan > 0).sort((a, b) => b.tanaan - a.tanaan).slice(0, 5) : [];
    $('night').hidden = !nt.length;
    $('nightList').innerHTML = '<ol>' + nt.map(r => `<li><span>${esc(r.name)}</span><em>+${r.tanaan}</em></li>`).join('') + '</ol>';
  }
  function connect() {
    chat?.close?.(); chat = null;
    if (ch && window.JomaChat) try { chat = JomaChat.open(ch, { chat() {}, status() {}, phase: () => 'liiga' }); } catch {}
  }
  $('prev').onclick = () => { const ks = kaudet(), i = ks.indexOf(kausi); if (i > 0) { kausi = ks[i - 1]; draw(); } };
  $('next').onclick = () => { const ks = kaudet(), i = ks.indexOf(kausi); if (i >= 0 && i < ks.length - 1) { kausi = ks[i + 1]; draw(); } };
  $('chs').onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c && c !== ch) { ch = c; kausi = K.nyt(); draw(); connect(); } };
  addEventListener('keydown', e => { if (e.key === 'ArrowLeft') $('prev').click(); if (e.key === 'ArrowRight') $('next').click(); });
  addEventListener('storage', e => { if (e.key === 'juomapelit_v1') draw(); });
  setInterval(draw, 60e3); // kauden vaihtuminen ja päivälaskuri
  draw(); connect();
})();
