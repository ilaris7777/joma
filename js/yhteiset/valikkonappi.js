/* Joma: yhteinen alkuvalikkonappi kaikkiin peleihin + kanava muistiin pelien välillä (Ilari 2026-12-18).
   Juomat, juomavalinnat (!juoma) ja tilastot ovat jo yhteisessä localStorage-avaimessa juomapelit_v1 kanavittain,
   joten kun sama kanava jatkuu pelistä toiseen, pelaajien juomat pysyvät muistissa.
   Peli voi kertoa, onko peli kesken: JomaNav.busy = () => true/false → valikkonappi kysyy varmistuksen. */
(() => {
  const CK = 'joma_kanava', TTL = 16 * 3600e3; // sama 16 h kuin juomavalinnoilla
  const channel = () => { try { const o = JSON.parse(localStorage.getItem(CK) || 'null'); return o && o.c && Date.now() - o.t < TTL ? String(o.c) : ''; } catch { return ''; } };
  const setChannel = c => { try { c = String(c || '').trim().toLowerCase(); if (c && /^[a-z0-9_-]{2,25}$/.test(c)) localStorage.setItem(CK, JSON.stringify({ c, t: Date.now() })); } catch {} };
  const TEST = /[?&]testi\b/.test(location.search);
  const nav = { channel, setChannel, busy: null, test: TEST, arm: a => arm(a) };
  window.JomaNav = nav;

  const css = `
#jomaMenu{position:fixed;top:7px;left:12px;z-index:2147483000;display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 12px 0 10px;border-radius:999px;
  background:rgba(8,12,24,.78);border:1px solid rgba(255,255,255,.18);color:#eef4ff;font:800 13px/1 var(--font);letter-spacing:.01em;text-decoration:none;
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 20px rgba(0,0,0,.45);cursor:pointer;transition:background .15s,border-color .15s,transform .15s;user-select:none}
#jomaMenu:hover,#jomaMenu:focus-visible{background:rgba(20,30,52,.92);border-color:#42f3ff;outline:none;transform:translateY(-1px)}
#jomaMenu svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
#jomaMenu.sure,[data-joma-menu].sure{background:#ffcf4a!important;border-color:#ffcf4a!important;color:#111!important}
body:has(#setup:not(.hidden)) #jomaMenu{display:none} /* genrevalikossa Valikko on jo yläpalkissa */
@media print{#jomaMenu{display:none}}`;
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>';

  function arm(a) { // kesken olevan pelin aikana ensimmäinen klikkaus kysyy varmistuksen
    a.addEventListener('click', e => {
      let busy = false; try { busy = !!nav.busy?.(); } catch {}
      if (!busy || a.classList.contains('sure')) return;
      e.preventDefault();
      const t = a.querySelector('span') || a, old = t.textContent;
      a.classList.add('sure'); t.textContent = 'Peli kesken – klikkaa uudelleen';
      clearTimeout(a.__jt); a.__jt = setTimeout(() => { a.classList.remove('sure'); t.textContent = old; }, 3500);
    });
  }
  // välilyönti tai Enter pohjassa: selaimen automaattitoisto ei saa ohittaa pelin vaiheita
  addEventListener('keydown', e => {
    if (e.repeat && (e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,select')) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  function mount() {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    document.querySelectorAll('[data-joma-menu]').forEach(arm); // pelin oma yläpalkki (Ristinolla, Megaruksi)
    if (!document.getElementById('jbar') && !document.documentElement.classList.contains('jbar-on') && !document.querySelector('[data-joma-menu]') && !/(^|\/)(index\.html)?$/i.test(location.pathname)) {
      const a = document.createElement('a'); a.id = 'jomaMenu'; a.href = 'index.html'; a.title = 'Alkuvalikkoon: vaihda peliä (juomat pysyvät muistissa)';
      a.innerHTML = ICON + '<span>Valikko</span>'; document.body.append(a); arm(a);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
