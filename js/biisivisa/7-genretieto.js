/* Biisivisa: 7-genretieto.js – genren esikuuntelu ja tietoruutu (Ilari 2026-12-19).
   Kun juontaja valitsee genren, ylhäällä pienessä ruudussa alkaa soida hiljaa genren tunnusbiisi.
   303:lle (ja muille, joilla on GENRETIETO-merkintä) avautuu tietoruutu. */
const GenreInfo = (() => {
  const INFO = globalThis.GENRETIETO || {}, SIG = globalThis.GENRE_TUNNUS || {};
  const PREV_VOL = 12, PREV_START = 45;
  const HUTI_MAX = 3; // näin monta toimimatonta biisiä peräkkäin: syy on YouTubessa, esikuuntelu luovuttaa
  // Jokainen ladattu video voi tuoda mainoksen, joten selailu ei lataa: esikuuntelu alkaa vasta, kun genressä pysytään hetki (Ilari 2026-12-24).
  const SELAUS_MS = 1500; let viive = 0;
  let yp = null, ready = null, cur = null, off = false, hudit = [];
  const box = document.createElement('div'); box.id = 'gprev'; box.className = 'hidden';
  box.innerHTML = `<div class="gp-vid"><div id="gpYt"></div></div><div class="gp-meta"><small>Genren esimakua</small><b class="gp-t"></b></div>
    <button type="button" class="gp-x" title="Lopeta esikuuntelu" aria-label="Lopeta esikuuntelu"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12"/></svg></button>`;
  $('setup').append(box);
  box.querySelector('.gp-x').addEventListener('click', () => { off = true; stop(); });
  // Tunnusmerkintä voi sisältää oman videon (esim. 303: Bladen Blood Rave -kohtaus, Ilari 2026-12-19); jos se ei toimi, käytetään listan biisiä.
  const sig = g => { const s = SIG[g], v = s && s[2]; if (v && typeof v === 'object' && !BAD.has(v.id)) return v; const kaikki = SONGS.filter(o => g === 'Suomi' ? o.fi : o.g === g), ehjat = kaikki.filter(o => !BAD.has(o.id)), L = ehjat.length ? ehjat : kaikki;
    const o = s && L.find(o => nz(mainA(o.a)) === nz(s[0]) && nz(o.t) === nz(s[1])); if (o && typeof v === 'number') return { ...o, alku: v }; return o || L[0] || null; }; // 3. kenttä numerona = aloituskohta sekunteina
  // Soitin luodaan ensimmäisestä pyydetystä pätkästä. Jos se on ehditty pysäyttää tai vaihtaa ennen kuin soitin on valmis, se ei saa alkaa soida.
  function luo(s, vol, vars) {
    ready = new Promise(r => { yp = new YT.Player('gpYt', { videoId: s.id, playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, rel: 0, playsinline: 1, ...vars },
      events: { onReady: e => { JomaVol.wrapYT(e.target); r(); if (cur !== s) return e.target.stopVideo(); e.target.setVolume(vol); e.target.playVideo(); },
        onStateChange: e => { if (e.data === 1) hudit = []; }, onError: e => virhe(e?.data) } }); });
  }
  function virhe(koodi) {
    if (!cur) return; if (clipBtn) return endClip(true); // tietoruudun näyte ei toimi: vain se lopetetaan
    markBad(cur.id, koodi); hudit.push(cur); stop();
    if (hudit.length >= HUTI_MAX) { vapauta(hudit); hudit = []; return; }
    playSig(S.genre);
  }
  async function playSig(g) {
    const s = sig(g); if (!s) return stop(); const st = s.alku ?? PREV_START;
    cur = s; S.prevId = s.id;
    box.querySelector('.gp-t').textContent = disp(s); box.classList.remove('hidden');
    await ytApi;
    if (cur !== s) return;
    if (!yp) return luo(s, PREV_VOL, { start: st });
    await ready; if (cur !== s) return;
    try { yp.setVolume(PREV_VOL); yp.loadVideoById({ videoId: s.id, startSeconds: st }); } catch {}
  }
  function stop() { clearTimeout(viive); cur = null; box.classList.add('hidden'); try { yp?.stopVideo?.(); } catch {} }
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
        ${r.sanat ? `<div class="gi-words">${r.sanat.map(([a, b, x]) => x
          ? `<button type="button" class="gi-ex" data-ex="${esc2(JSON.stringify(x))}" title="Kuuntele esimerkki: ${esc2(x.a + ' – ' + x.t)}"><b>${esc2(a)}</b>${esc2(b)}<small><i class="gi-pl" aria-hidden="true"></i>${esc2(x.a + ' – ' + x.t)}</small></button>`
          : `<span><b>${esc2(a)}</b>${esc2(b)}</span>`).join('')}</div>` : ''}${r.huom ? `<p class="gi-note">${esc2(r.huom)}</p>` : ''}</section>`).join('')}</div>
      <div class="gi-foot"><button type="button" class="cta gi-ok">Selvä</button></div>`;
  }
  // Soundisanojen esimerkit: lyhyt pätkä (CLIP s) esikuunteluruudun soittimella (Ilari 2026-12-19)
  const CLIP = 12; let clipT = 0, clipBtn = null, clipUsed = false;
  async function playClip(btn) {
    const x = JSON.parse(btn.dataset.ex); clearTimeout(clipT);
    if (clipBtn === btn) return endClip(true);
    clipBtn?.classList.remove('on'); clipBtn = btn; btn.classList.add('on'); clipUsed = true;
    cur = x; box.querySelector('.gp-t').textContent = x.a + ' – ' + x.t; box.classList.remove('hidden');
    await ytApi; if (clipBtn !== btn) return;
    const go = () => { try { yp.setVolume(40); yp.loadVideoById({ videoId: x.id, startSeconds: x.alku, endSeconds: x.alku + CLIP }); } catch {} };
    if (!yp) luo(x, 40, { start: x.alku, end: x.alku + CLIP });
    else { await ready; if (clipBtn === btn) go(); }
    clipT = setTimeout(() => endClip(false), (CLIP + 2.5) * 1000);
  }
  function endClip(stopNow) { clearTimeout(clipT); clipBtn?.classList.remove('on'); clipBtn = null; if (stopNow) { try { yp?.stopVideo?.(); } catch {} } }
  dlg.addEventListener('close', () => { if (!clipUsed) return; clipUsed = false; endClip(true); if (!off && S.genre !== MIX && S.genre !== CHATVOTE) playSig(S.genre); else stop(); }); // takaisin genren esikuunteluun
  function openInfo(g) { const h = render(g); if (!h) return; dlg.innerHTML = h; dlg.querySelectorAll('.gi-x,.gi-ok').forEach(b => b.addEventListener('click', () => dlg.close()));
    dlg.querySelectorAll('.gi-ex').forEach(b => b.addEventListener('click', () => playClip(b)));
    try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } dlg.querySelector('.gi-body').scrollTop = 0; }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  // "Mikä on 303?" -nappi genren otsikon alle
  // Lyhyt kuvaus genren otsikon alla + "Lisätietoa"-nappi avaa koko tietoruudun (Ilari 2026-12-19)
  const ib = document.createElement('div'); ib.id = 'ginfoBtn'; ib.className = 'hidden';
  ib.innerHTML = '<p class="gi-short"></p><button type="button" class="sec2 gi-more">ⓘ Lisätietoa</button>'; $('gtitle').after(ib);
  ib.querySelector('.gi-more').addEventListener('click', () => openInfo(S.genre));
  // 303: happoinen kuvaotsikko, numerot pulputtavat erikseen Acid Tracksin tahdissa (Ilarin kuvat 2026-12-19)
  function acidTitle(g) { const t = $('gtitle'); t.classList.toggle('acid', g === '303'); if (g !== '303') return;
    const n = (f, i) => `<img src="kuvat/genret/303/${f}.webp" alt="" style="--i:${i}" draggable="false">`;
    t.innerHTML = n('kolmonen', 0) + n('nolla', 1) + n('kolmonen', 2); t.setAttribute('aria-label', '303'); }
  function onGenre(g, user) {
    acidTitle(g);
    const d = INFO[g]; ib.classList.toggle('hidden', !d);
    if (d) { ib.querySelector('.gi-short').textContent = d.lyhyt || d.otsikko; ib.querySelector('.gi-more').textContent = 'ⓘ Lisätietoa: ' + d.otsikko; }
    if (!user) return;
    hudit = []; stop(); if (!off && g !== MIX && g !== CHATVOTE) viive = setTimeout(() => playSig(g), SELAUS_MS);
  }
  onGenre(S.genre, false);
  return { onGenre, stop, openInfo };
})();
window.GenreInfoValmis = true;
