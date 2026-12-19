/* Biisivisa: 7-genretieto.js – genren esikuuntelu ja tietoruutu (Ilari 2026-12-19).
   Kun juontaja valitsee genren, ylhäällä pienessä ruudussa alkaa soida hiljaa genren tunnusbiisi.
   303:lle (ja muille, joilla on GENRETIETO-merkintä) avautuu tietoruutu. */
const GenreInfo = (() => {
  const INFO = globalThis.GENRETIETO || {}, SIG = globalThis.GENRE_TUNNUS || {};
  const PREV_VOL = 12, PREV_START = 45;
  let yp = null, ready = null, cur = null, off = false;
  const box = document.createElement('div'); box.id = 'gprev'; box.className = 'hidden';
  box.innerHTML = `<div class="gp-vid"><div id="gpYt"></div></div><div class="gp-meta"><small>Genren esimakua</small><b class="gp-t"></b></div>
    <button type="button" class="gp-x" title="Lopeta esikuuntelu" aria-label="Lopeta esikuuntelu">✕</button>`;
  $('setup').append(box);
  box.querySelector('.gp-x').addEventListener('click', () => { off = true; stop(); });
  // Tunnusmerkintä voi sisältää oman videon (esim. 303: Bladen Blood Rave -kohtaus, Ilari 2026-12-19); jos se ei toimi, käytetään listan biisiä.
  const sig = g => { const s = SIG[g], v = s && s[2]; if (v && !BAD.has(v.id)) return v; const L = SONGS.filter(o => g === 'Suomi' ? o.fi : o.g === g).filter(o => !BAD.has(o.id));
    return (s && L.find(o => nz(mainA(o.a)) === nz(s[0]) && nz(o.t) === nz(s[1]))) || L[0] || null; };
  async function playSig(g) {
    const s = sig(g); if (!s) return stop(); const st = s.alku ?? PREV_START;
    cur = s; S.prevId = s.id;
    box.querySelector('.gp-t').textContent = disp(s); box.classList.remove('hidden');
    await ytApi;
    if (cur !== s) return;
    if (!yp) { ready = new Promise(r => { yp = new YT.Player('gpYt', { videoId: s.id, playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, rel: 0, playsinline: 1, start: st },
      events: { onReady: e => { JomaVol.wrapYT(e.target); e.target.setVolume(PREV_VOL); e.target.playVideo(); r(); }, onError: () => { markBad(cur ? cur.id : s.id); const g2 = S.genre; stop(); if (sig(g2)) playSig(g2); } } }); }); return; }
    await ready; if (cur !== s) return;
    try { yp.setVolume(PREV_VOL); yp.loadVideoById({ videoId: s.id, startSeconds: st }); } catch {}
  }
  function stop() { cur = null; box.classList.add('hidden'); try { yp?.stopVideo?.(); } catch {} }
  // tietoruutu
  const esc2 = t => esc(String(t));
  const dlg = document.createElement('dialog'); dlg.id = 'ginfo'; dlg.className = 'popup'; document.body.append(dlg);
  function render(g) {
    const d = INFO[g]; if (!d) return '';
    const list = l => `<dl class="gi-list">${l.map(([a, b]) => `<dt>${esc2(a)}</dt><dd>${esc2(b)}</dd>`).join('')}</dl>`;
    const tab = t => `<table class="gi-tab"><thead><tr>${t.otsikot.map(h => `<th>${esc2(h)}</th>`).join('')}</tr></thead><tbody>${t.rivit.map(r => `<tr>${r.map(c => `<td>${esc2(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return `<div class="gi-head"><div><small>${esc2(d.kicker || g)}</small><h2>${esc2(d.otsikko)}</h2></div><button type="button" class="icon gi-x" aria-label="Sulje" title="Sulje (Esc)">✕</button></div>
      <div class="gi-body">${(d.ingressi || []).map(p => `<p class="gi-lead">${esc2(p)}</p>`).join('')}
      ${d.ryhmat.map(r => `<section class="gi-sec"><h3>${esc2(r.h)}</h3>${(r.p || []).map(p => `<p>${esc2(p)}</p>`).join('')}${r.lista ? list(r.lista) : ''}${r.taulu ? tab(r.taulu) : ''}
        ${r.sanat ? `<div class="gi-words">${r.sanat.map(([a, b]) => `<span><b>${esc2(a)}</b>${esc2(b)}</span>`).join('')}</div>` : ''}${r.huom ? `<p class="gi-note">${esc2(r.huom)}</p>` : ''}</section>`).join('')}</div>
      <div class="gi-foot"><button type="button" class="cta gi-ok">Selvä</button></div>`;
  }
  function openInfo(g) { const h = render(g); if (!h) return; dlg.innerHTML = h; dlg.querySelectorAll('.gi-x,.gi-ok').forEach(b => b.addEventListener('click', () => dlg.close()));
    try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } dlg.querySelector('.gi-body').scrollTop = 0; }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  // "Mikä on 303?" -nappi genren otsikon alle
  // Lyhyt kuvaus genren otsikon alla + "Lisätietoa"-nappi avaa koko tietoruudun (Ilari 2026-12-19)
  const ib = document.createElement('div'); ib.id = 'ginfoBtn'; ib.className = 'hidden';
  ib.innerHTML = '<p class="gi-short"></p><button type="button" class="sec2 gi-more">ⓘ Lisätietoa</button>'; $('gtitle').after(ib);
  ib.querySelector('.gi-more').addEventListener('click', () => openInfo(S.genre));
  function onGenre(g, user) {
    const d = INFO[g]; ib.classList.toggle('hidden', !d);
    if (d) { ib.querySelector('.gi-short').textContent = d.lyhyt || d.otsikko; ib.querySelector('.gi-more').textContent = 'ⓘ Lisätietoa: ' + d.otsikko; }
    if (!user) return;
    if (!off && g !== MIX && g !== CHATVOTE) playSig(g); else stop();
  }
  onGenre(S.genre, false);
  return { onGenre, stop, openInfo };
})();
window.GenreInfoValmis = true;
