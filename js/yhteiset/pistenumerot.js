'use strict';
/* Pistenumerot (JomaNum): pisteet ja muut luvut hienoina kuvanumeroina kaikissa peleissä.
   Kuvat: kuvat/pistenumerot/<vari>/<merkki>.webp, värit neon (normaalit pisteet), kulta (ennätykset, voitot)
   ja punainen (miinukset, juomat). Merkit 0–9 + − × ! % (x ja * tulkitaan kertomerkiksi, - miinukseksi).
   Muut merkit (kirjaimet, välilyönnit) näytetään tavallisena tekstinä, joten "+250 p" tai "3 juomaa" toimii suoraan.

   Käyttö (lataa sivulle <script src="js/yhteiset/pistenumerot.js"></script>, ei riippuvuuksia):
     JomaNum.html(1250, { vari: 'kulta', koko: '64px', efekti: 'pomppu' })  -> HTML-merkkijono
     JomaNum.aseta(el, '+250', { efekti: 'veny' })                          -> kirjoittaa elementin sisällöksi
     JomaNum.laskuri(el, 1250, { from: 0, ms: 1200, efekti: 'pomppu' })      -> laskee luvun ylös, palauttaa Promisen
     JomaNum.efekti(el, 'hehku')                                             -> käynnistää efektin uudelleen
     JomaNum.lenna('+250', { x, y } tai { el }, { vari: 'neon', koko: '72px' }) -> lentävä pistepomppu ruudulle
   Efektit (voi yhdistää välilyönnillä): pomppu, veny, litsa, sisaan, aalto, heilu, hehku, sykki, kiilto, tarina, rajahdys.
   Koko on numeron korkeus (CSS-pituus); oletus 1em eli ympäröivän tekstin fonttikoko. */
const JomaNum = (() => {
  const BASE = (typeof window !== 'undefined' && window.JOMANUM_BASE) || 'kuvat/pistenumerot/', VARIT = ['neon', 'kulta', 'punainen'];
  const MERKIT = { '+': 'plus', '-': 'miinus', '−': 'miinus', '–': 'miinus', '×': 'kerroin', 'x': 'kerroin', 'X': 'kerroin', '*': 'kerroin', '!': 'huutomerkki', '%': 'prosentti' };
  for (let d = 0; d < 10; d++) MERKIT[d] = String(d);
  const EFEKTIT = ['pomppu', 'veny', 'litsa', 'sisaan', 'aalto', 'heilu', 'hehku', 'sykki', 'kiilto', 'tarina', 'rajahdys'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // kerrokset: .jnum (sisääntulo: pomppu, veny, litsa, rajahdys, tarina) > .jw (jatkuva: heilu, sykki)
  // > .jc yksi merkki (sisaan, aalto) > img (hehku, kiilto), joten efektit voi yhdistää vapaasti
  const CSS = `
.jnum{display:inline-block;line-height:1;white-space:nowrap;vertical-align:-.16em;--jg:#38d8ff;transform-origin:50% 70%}
.jnum.jn-kulta{--jg:#ffc83a}.jnum.jn-punainen{--jg:#ff3b3b}
.jnum .jw{display:inline-flex;align-items:flex-end;transform-origin:50% 70%;filter:drop-shadow(0 .035em .05em rgba(0,0,0,.6))}
.jnum .jc{display:inline-block;font-style:normal;margin:0 -.012em;transform-origin:50% 90%}
.jnum .jc img{display:block;height:1em;width:auto;pointer-events:none;user-select:none}
.jnum .jt{display:inline-block;font-style:normal;font-weight:900;font-size:.5em;line-height:1;margin:0 .06em .2em;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.45)}
.jnum .js{display:inline-block;width:.22em}
.jnum.fx-pomppu{animation:jnPomppu .7s cubic-bezier(.2,1.6,.4,1) both}
.jnum.fx-veny{animation:jnVeny .9s cubic-bezier(.3,1.4,.5,1) both}
.jnum.fx-litsa{animation:jnLitsa .8s ease-out both}
.jnum.fx-rajahdys{animation:jnRajahdys .75s ease-in both}
.jnum.fx-tarina{animation:jnTarina .5s linear both}
.jnum.fx-heilu .jw{animation:jnHeilu 2.4s ease-in-out infinite}
.jnum.fx-sykki .jw{animation:jnSykki 1.1s ease-in-out infinite}
.jnum.fx-sisaan .jc{animation:jnSisaan .6s cubic-bezier(.2,1.5,.4,1) both;animation-delay:calc(var(--i) * 70ms)}
.jnum.fx-aalto .jc{animation:jnAalto 1.3s ease-in-out infinite;animation-delay:calc(var(--i) * 110ms)}
.jnum.fx-sisaan.fx-aalto .jc{animation:jnSisaan .6s cubic-bezier(.2,1.5,.4,1) both,jnAalto 1.3s ease-in-out infinite;animation-delay:calc(var(--i) * 70ms),calc(.6s + var(--i) * 110ms)}
.jnum.fx-hehku .jc img{animation:jnHehku 1.6s ease-in-out infinite}
.jnum.fx-kiilto .jc img{animation:jnKiilto 2.6s ease-in-out infinite;animation-delay:calc(var(--i) * 120ms)}
.jnum.fx-hehku.fx-kiilto .jc img{animation:jnHehku 1.6s ease-in-out infinite,jnKiilto 2.6s ease-in-out infinite;animation-delay:0s,calc(var(--i) * 120ms)}
@keyframes jnPomppu{0%{transform:scale(0)}55%{transform:scale(1.28)}75%{transform:scale(.92)}100%{transform:scale(1)}}
@keyframes jnVeny{0%{transform:scale(.2,1.6)}35%{transform:scale(1.45,.7)}60%{transform:scale(.88,1.14)}80%{transform:scale(1.06,.96)}100%{transform:scale(1)}}
@keyframes jnLitsa{0%{transform:translateY(-1.4em) scale(.8,1.2);opacity:0}45%{transform:translateY(0) scale(1.3,.65);opacity:1}70%{transform:scale(.9,1.12)}100%{transform:none}}
@keyframes jnRajahdys{0%{transform:scale(1);opacity:1}40%{transform:scale(1.35)}100%{transform:scale(2.4);opacity:0;filter:blur(6px)}}
@keyframes jnTarina{0%,100%{transform:none}15%{transform:translateX(-.08em) rotate(-4deg)}30%{transform:translateX(.08em) rotate(4deg)}45%{transform:translateX(-.06em) rotate(-3deg)}60%{transform:translateX(.05em) rotate(2deg)}80%{transform:translateX(-.02em)}}
@keyframes jnHeilu{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@keyframes jnSykki{0%,100%{transform:scale(1)}15%{transform:scale(1.14)}30%{transform:scale(.97)}45%{transform:scale(1.08)}}
@keyframes jnHehku{0%,100%{filter:drop-shadow(0 0 .03em var(--jg))}50%{filter:drop-shadow(0 0 .2em var(--jg)) brightness(1.15)}}
@keyframes jnSisaan{0%{transform:translateY(-.9em) scale(.4);opacity:0}60%{transform:translateY(.06em) scale(1.12,.9);opacity:1}100%{transform:none}}
@keyframes jnAalto{0%,100%{transform:translateY(0)}30%{transform:translateY(-.16em) scale(1.06)}60%{transform:translateY(.03em)}}
@keyframes jnKiilto{0%,70%,100%{filter:none}80%{filter:brightness(1.6) saturate(1.2)}}
.jnum-lento{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;transform:translate(-50%,-50%)}
.jnum-lento>.jnum{animation:jnLento var(--jms,1.6s) cubic-bezier(.2,.9,.3,1) both}
@keyframes jnLento{0%{transform:scale(0) rotate(-8deg);opacity:0}18%{transform:scale(1.3) rotate(3deg);opacity:1}30%{transform:scale(.95,1.05)}42%{transform:scale(1)}75%{transform:translateY(-.6em);opacity:1}100%{transform:translateY(-1.5em) scale(.85);opacity:0}}
@media (prefers-reduced-motion:reduce){.jnum,.jnum *,.jnum-lento>.jnum{animation-duration:.01s!important;animation-iteration-count:1!important}}`;
  function tyyli() {
    if (typeof document === 'undefined' || document.getElementById('jnum-css')) return;
    const s = document.createElement('style'); s.id = 'jnum-css'; s.textContent = CSS; (document.head || document.documentElement).append(s);
  }
  tyyli();

  const vari = v => VARIT.includes(v) ? v : 'neon';
  const fx = e => String(e || '').split(/\s+/).filter(x => EFEKTIT.includes(x)).map(x => ' fx-' + x).join('');
  // yksi merkki kuvaksi; kerroinmerkki x vain numeroiden vieressä (esim. "x2"), muuten tekstiä
  function merkit(str, v) {
    const s = String(str); let out = '', i = 0;
    [...s].forEach((ch, k, a) => {
      let f = MERKIT[ch];
      if ((ch === 'x' || ch === 'X') && !(/\d/.test(a[k - 1] || '') || /\d/.test(a[k + 1] || ''))) f = null;
      if (ch === '-' && !/\d/.test(a[k + 1] || '')) f = null;
      if (f) out += `<i class="jc" style="--i:${i++}"><img src="${BASE}${v}/${f}.webp" alt="" draggable="false"></i>`;
      else if (ch === ' ' || ch === '\u00a0' || ch === '\u202f') out += '<i class="js"></i>';
      else out += `<i class="jt">${esc(ch)}</i>`;
    });
    return out;
  }
  function html(arvo, o = {}) {
    if (arvo == null || (typeof arvo === 'number' && !Number.isFinite(arvo))) arvo = 0; // puuttuva tilasto ei näy ruudulla "undefined"/"NaN"
    const v = vari(o.vari), st = (o.koko ? `font-size:${o.koko};` : '') + (o.viive ? `animation-delay:${o.viive}s;` : '');
    return `<span class="jnum jn-${v}${fx(o.efekti)}${o.luokka ? ' ' + esc(o.luokka) : ''}" role="img" aria-label="${esc(arvo)}"${st ? ` style="${st}"` : ''}><span class="jw">${merkit(arvo, v)}</span></span>`;
  }
  function el(arvo, o) { const t = document.createElement('template'); t.innerHTML = html(arvo, o); return t.content.firstElementChild; }
  function aseta(kohde, arvo, o) { if (kohde) kohde.innerHTML = html(arvo, o); return kohde?.firstElementChild || null; }
  function efekti(kohde, e) {
    const n = kohde?.classList?.contains('jnum') ? kohde : kohde?.querySelector?.('.jnum'); if (!n) return;
    EFEKTIT.forEach(x => n.classList.remove('fx-' + x)); void n.offsetWidth; fx(e).split(' ').filter(Boolean).forEach(c => n.classList.add(c));
  }
  // laskuri: luku vaihtuu from -> to (pyöristettynä), lopuksi efekti; etuliite/jälkiliite esim. '+' / ' p'
  const ajossa = new WeakMap();
  function laskuri(kohde, to, o = {}) {
    if (!kohde) return Promise.resolve();
    cancelAnimationFrame(ajossa.get(kohde)); const from = +(o.from ?? 0), ms = o.ms ?? 1200, pre = o.etu || '', post = o.taka || '';
    const kirj = x => { kohde.innerHTML = html(pre + x + post, { vari: o.vari, koko: o.koko }); };
    return new Promise(res => {
      const t0 = performance.now();
      const step = now => {
        const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
        if (p < 1) { kirj(Math.round(from + (to - from) * e)); ajossa.set(kohde, requestAnimationFrame(step)); }
        else { kohde.innerHTML = html(pre + to + post, { vari: o.vari, koko: o.koko, efekti: o.efekti ?? 'pomppu' }); res(); }
      };
      if (ms <= 0) step(t0 + 1); else { kirj(from); ajossa.set(kohde, requestAnimationFrame(step)); }
    });
  }
  // lentävä pistepomppu: paikka { x, y } (näytön pikselit) tai { el } (elementin keskelle)
  function lenna(arvo, paikka = {}, o = {}) {
    if (typeof document === 'undefined' || !document.body) return;
    let x = paikka.x, y = paikka.y;
    if (paikka.el) { const r = paikka.el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    if (x == null) { x = innerWidth / 2; y = innerHeight / 2; }
    const ms = o.ms ?? 1600, d = document.createElement('div'); d.className = 'jnum-lento';
    d.style.cssText = `left:${x}px;top:${y}px;--jms:${ms}ms`; d.innerHTML = html(arvo, { vari: o.vari, koko: o.koko || 'clamp(48px,7vw,110px)', efekti: o.efekti || 'hehku' });
    document.body.append(d); setTimeout(() => d.remove(), ms + 100);
    // koko numero ruudulla myös reunan lähellä (lentää 1,5 em ylöspäin)
    const h = d.offsetHeight, w = Math.max(d.offsetWidth, h * .75 * String(arvo).length), cl = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
    if (w && h) { d.style.left = cl(x, w / 2 + 8, innerWidth - w / 2 - 8) + 'px'; d.style.top = cl(y, h * 2 + 8, innerHeight - h / 2 - 8) + 'px'; }
  }
  function esilataa(v) { (v ? [vari(v)] : VARIT).forEach(c => [...new Set(Object.values(MERKIT))].forEach(f => { const i = new Image(); i.src = `${BASE}${c}/${f}.webp`; })); }
  return { html, el, aseta, efekti, laskuri, lenna, esilataa, EFEKTIT, VARIT };
})();
