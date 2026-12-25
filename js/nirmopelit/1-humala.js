/* Humalazoom: humalanäkymä (Ilari 2026-12-22: "ikäänkuin kuvaa katsoisi humalassa", "tee se niin hyvin kuin mahdollista").
   Kuva piirretään canvakselle. Sumeat kerrokset lasketaan KERRAN kuvan latautuessa (ei animoitua CSS-filteriä), ja joka ruudulla
   vain sekoitetaan valmiita kerroksia: näin efektit pyörivät sulavasti myös striimatessa.
   Efektit tasoittain (taso = Hiprakka 1, Humala 2, Kännissä 3):
     1: sumeusaallot, heilunta, selvät hetket 5–7 s välein, tarkennuksen haku, horjuva zoomi
     2: kaksoiskuva, tunnelinäkö, hikka, värien hajoaminen, valojen hehku, viiveinen katse
     3: jälkikuva, oluttuoppi-aaltoilu, silmien lupsahdus, nuokahdus, pyörrytys
   Venyminen ja aaltoilu (Ilari 2026-12-22): kuva venyy vuorotellen leveäksi ja kapeaksi ja aaltoilee vaaka- ja pystysuunnassa.
   Vain välillä: noin 3 s:n kohtaus 6–10 s välein. Humalassa lievänä, Kännissä voimakkaana.
   Viimeisellä viidenneksellä efektit hellittävät, jotta kuva ehtii näkyä. !kippis antaa kuvalle ylimääräisen heilahduksen.
   Chatin !huikka-mittari (fx.huikka): efektit vahvistuvat 5 s:ksi, sen jälkeen tulee aina selvä hetki. Humalassa venytys pysyy silloinkin lievänä.
   Erikoiskuvat (o.era, js/nirmopelit/1-erikoiset.js): kaksoiskuva, silmät kiinni, väärin päin, baarin peili ja tuopin pohja samalla kankaalla.
   Käyttö: const fx = HumalaFX.create(canvas); fx.set(img, { focus:[x,y], light, z0, pari, pariFocus }); fx.frame(sek, osuus, { level, easy, era }); fx.kick(); fx.huikka(sek, kesto). */
window.HumalaFX = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const canBlur = (() => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch { return false; } })();
  function layer(img, w, h, blur, tint, light) { // valmiiksi laskettu kerros (sumennus ja/tai värisävy)
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (light) { x.fillStyle = '#f4f5f7'; x.fillRect(0, 0, w, h); } // sama kuin canvasin tausta, ettei läpinäkyvän kuvan reuna erotu
    if (blur && canBlur) { x.filter = `blur(${blur}px)`; x.drawImage(img, 0, 0, w, h); x.filter = 'none'; }
    else if (blur) { // vanha selain: pienennys ja suurennus sumentaa ilman filteriä
      const s = Math.max(4, Math.round(w / (blur * 2.2))), t = document.createElement('canvas'); t.width = s; t.height = Math.max(3, Math.round(s * h / w));
      t.getContext('2d').drawImage(img, 0, 0, t.width, t.height); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, w, h);
    } else x.drawImage(img, 0, 0, w, h);
    if (tint) { x.globalCompositeOperation = 'multiply'; x.fillStyle = tint; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
    return c;
  }
  function create(cv) {
    const ctx = cv.getContext('2d'), comp = document.createElement('canvas'), cx = comp.getContext('2d'), wave = document.createElement('canvas'), wx = wave.getContext('2d');
    const F = { img: null, b1: null, b2: null, red: null, cyan: null, focus: [.5, .5], light: false, z0: 6, kickT: -99, kickD: 1, huT: -99, huD: 5, pari: null, pariFocus: [.5, .5], seed: 0, ev: {}, W: 0, H: 0, dpr: 1, last: -1 };
    function size() {
      const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1.7e6 / Math.max(1, r.width * r.height))); // enintään 1,7 Mpx: tarkallakin näytöllä sulava
      const W = Math.max(2, Math.round(r.width * d)), H = Math.max(2, Math.round(r.height * d));
      if (W !== F.W || H !== F.H) { F.W = cv.width = comp.width = wave.width = W; F.H = cv.height = comp.height = wave.height = H; }
      F.dpr = d;
    }
    function set(img, o = {}) {
      F.img = img; F.focus = o.focus || [.5, .5]; F.light = !!o.light; F.z0 = o.z0 || 6; F.seed = Math.random() * 100; F.kickT = -99; F.huT = -99; F.pari = o.pari || null; F.pariFocus = o.pariFocus || [.5, .5]; F.ev = {}; F.last = -1;
      const ar = img.naturalWidth / img.naturalHeight, w = ar >= 1 ? 640 : Math.round(640 * ar), h = ar >= 1 ? Math.round(640 / ar) : 640;
      F.b1 = layer(img, w, h, 3.5, 0, F.light); F.b2 = layer(img, w, h, 10, 0, F.light);
      const s = 2; F.red = layer(img, Math.round(w / s), Math.round(h / s), 1, '#ff2a2a', F.light); F.cyan = layer(img, Math.round(w / s), Math.round(h / s), 1, '#21e6ff', F.light);
      size();
    }
    function kick() { F.kickT = performance.now() / 1000; F.kickD = Math.random() < .5 ? -1 : 1; }
    function huikka(t, kesto = 5) { // chatin yhteinen humallutus: nyt venytyskohtaus, lopuksi selvä hetki
      F.huT = t; F.huD = kesto; F.ev.aalto = { at: t + .6 }; F.ev.selva = { at: t + kesto + .2 };
    }
    // tapahtumat (hikka, lupsahdus, nuokahdus, selvä hetki): satunnaiset ajat, jotka arvotaan uudelleen joka kuvalle
    function ev(name, t, every, spread) { const e = F.ev[name] ??= { at: every * (.5 + Math.random() * .6) }; if (t > e.at + 3) e.at = t + every + (Math.random() - .5) * spread; return t - e.at; }
    function fit(im = F.img) { const W = F.W, H = F.H, ar = im.naturalWidth / im.naturalHeight; let w = W, h = W / ar; if (h > H) { h = H; w = H * ar; } return { w, h, x: (W - w) / 2, y: (H - h) / 2 }; }
    /* t = sekunteja kuvan alusta, p = zoomin eteneminen 0–1 (1 = koko kuva), o.level 0–3, o.fade 0–1 (1 = efektit täysillä) */
    function frame(t, p, o = {}) {
      if (!F.img) return; size(); const W = F.W, H = F.H, L = o.level ?? 2, now = performance.now() / 1000;
      const z = Math.pow(F.z0, 1 - smooth(p) * .35 - p * .65); // hidas alku: zoomi lähtee liikkeelle rauhassa
      // voimakkuus: taso, alkuhelpotus, selvät hetket ja loppuhellitys
      let k = L ? [0, .55, .82, 1][L] * (o.easy ? .7 : 1) * (o.fade ?? 1) : 0;
      const cm = ev('selva', t, 6, 2), clear = cm > 0 && cm < 1.6 ? 1 - smooth(cm / .35) * (1 - smooth((cm - 1.1) / .5)) : 1; // selvä hetki: 1,6 s lähes terävää
      k *= .12 + .88 * clear; if (!Number.isFinite(k)) k = 0;
      const era = o.era ? HumalaErikois.tila(o.era, t, p, o.fade ?? 1) : {}; if (o.era === 'silmat') k *= .55;
      const ht = t - F.huT, hu = L && ht >= 0 && ht < F.huD ? smooth(ht / .5) * (1 - smooth((ht - F.huD + .9) / .9)) * (o.fade ?? 1) : 0; k = Math.min(1.25, k * (1 + .35 * hu)); // chatin huikka
      const T = t + F.seed, kd = now - F.kickT, kickA = kd >= 0 && kd < 1.6 ? Math.exp(-kd * 2.6) * Math.sin(kd * 9) * F.kickD : 0;
      // heilunta ja horjuva zoomi
      let sx = (Math.sin(T * .71) + .55 * Math.sin(T * 1.93 + 1.3) + .25 * Math.sin(T * 3.7)) * W * .028 * k + kickA * W * .09;
      let sy = (Math.sin(T * .53 + 2) + .5 * Math.sin(T * 1.61)) * H * .022 * k + Math.abs(kickA) * H * .03;
      sx *= 1 + 1.1 * hu; sy *= 1 + .9 * hu;
      let rot = (Math.sin(T * .47) * .03 + Math.sin(T * 1.3) * .008) * k + kickA * .06 + Math.sin(T * 2.2) * .07 * hu;
      let s = z * (1 + (.055 * Math.sin(T * 1.27) + .03 * Math.sin(T * 3.1 + 1)) * k);
      let dark = 0, lid = 0;
      if (L >= 2) { // hikka: nopea nykäisy ylös
        const h = ev('hikka', t, 8, 4); if (h > 0 && h < .6) { const e = Math.exp(-h * 7) * Math.sin(h * 32); sy -= e * H * .05 * k; s *= 1 + Math.abs(e) * .03 * k; }
      }
      if (L >= 3) {
        rot += Math.sin(T * .19) * .09 * k; // pyörrytys: hidas kallistus
        const n = ev('nuokahdus', t, 13, 5); // nuokahdus: katse valuu alas ja pimenee, sitten säpsähdys takaisin
        if (n > 0 && n < 1.6) { const d = n < 1.2 ? smooth(n / 1.2) : 1 - smooth((n - 1.2) / .25); sy += d * H * .09 * k; dark = Math.max(dark, d * .55 * k); lid = Math.max(lid, d * .45 * k); }
        const b = ev('lupsahdus', t, 7.5, 3); // silmien lupsahdus
        if (b > 0 && b < 1) lid = Math.max(lid, b < .35 ? smooth(b / .35) : b < .5 ? 1 : 1 - smooth((b - .5) / .5));
        lid *= clamp(k * 1.1, 0, 1);
      }
      rot += era.kierto || 0; if (era.lid) lid = Math.max(lid, era.lid);
      // tarkennuksen haku: sumeus aaltoilee ja välillä silmä yrittää tarkentaa
      const f = ev('tarkennus', t, 4.5, 2), hunt = f > 0 && f < .9 ? Math.sin(f / .9 * Math.PI) * .6 : 0;
      const blur = clamp((.42 + .4 * Math.sin(T * .9) + .22 * Math.sin(T * 2.3 + 2) + hunt) * k + Math.abs(kickA) * .5, 0, 1);
      const vd = L >= 2 ? ev('aalto', t, 8, 4) : -1, wv = vd > 0 && vd < 2.9 ? Math.pow(Math.sin(vd / 2.9 * Math.PI), .7) : 0; // venymis- ja aaltokohtaus vain välillä
      const st = L >= 2 ? (L >= 3 ? 1 : .45) * (k * wv * (.11 * Math.sin(vd * 2.1) + .04 * Math.sin(vd * 5.3 + 1)) + Math.abs(kickA) * .08) : 0; // venyminen: leveä ↔ kapea
      const fr = fit(), fc = F.focus, e = 1 - smooth(clamp((F.z0 - s) / (F.z0 - 1 || 1), 0, 1)); // katse liukuu tarkennuskohdasta keskelle
      let vx = fr.x + (fc[0] + (.5 - fc[0]) * (1 - e)) * fr.w, vy = fr.y + (fc[1] + (.5 - fc[1]) * (1 - e)) * fr.h;
      const hw = W / 2 / s, hh = H / 2 / s; // ei näytetä kuvan ulkopuolta, kun ollaan lähellä
      vx = hw * 2 >= fr.w ? fr.x + fr.w / 2 : clamp(vx, fr.x + hw, fr.x + fr.w - hw); vy = hh * 2 >= fr.h ? fr.y + fr.h / 2 : clamp(vy, fr.y + hh, fr.y + fr.h - hh);
      const g = cx, draw = (src, dx = 0, dy = 0, a = 1, op = 'source-over') => {
        if (a <= .003) return; g.globalAlpha = a; g.globalCompositeOperation = op;
        g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2 + sx + dx, H / 2 + sy + dy); g.rotate(rot); g.scale(s * (1 + st), s * (1 - st * .75)); g.translate(-vx, -vy);
        g.drawImage(src, fr.x, fr.y, fr.w, fr.h);
      };
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.fillStyle = F.light ? '#f4f5f7' : '#070b16'; g.fillRect(0, 0, W, H);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      if (blur < .56) draw(F.img); // muuten täysin peittävä sumea kerros tulee päälle, eikä isoa kuvaa tarvitse piirtää
      if (blur > .01) { draw(F.b1, 0, 0, blur < .56 ? Math.min(1, blur * 1.8) : 1); draw(F.b2, 0, 0, clamp(blur * 1.6 - .6, 0, 1)); }
      if (era.pari > .01 && F.pari) { // kaksoiskuva: toinen kohde omalla tarkennuksellaan samassa zoomissa
        const f2 = fit(F.pari), pf = F.pariFocus, hw2 = W / 2 / s, hh2 = H / 2 / s; let px = f2.x + (pf[0] + (.5 - pf[0]) * (1 - e)) * f2.w, py = f2.y + (pf[1] + (.5 - pf[1]) * (1 - e)) * f2.h;
        px = hw2 * 2 >= f2.w ? f2.x + f2.w / 2 : clamp(px, f2.x + hw2, f2.x + f2.w - hw2); py = hh2 * 2 >= f2.h ? f2.y + f2.h / 2 : clamp(py, f2.y + hh2, f2.y + f2.h - hh2);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = era.pari; g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2 - sx, H / 2 - sy); g.rotate(-rot); g.scale(s, s); g.translate(-px, -py);
        g.drawImage(F.pari, f2.x, f2.y, f2.w, f2.h);
      }
      if (L >= 2) {
        const d = W * .028 * k * (.55 + .45 * Math.sin(T * .63)) + Math.abs(kickA) * W * .03; // kaksoiskuva: toinen kuva erkanee ja palaa
        draw(blur > .5 ? F.b1 : F.img, d, d * .35, .42 * k);
        const c = W * .006 * k * (1 + Math.sin(T * 1.7)); // värien hajoaminen
        if (c > .5) { draw(F.red, c, 0, .32 * k, 'screen'); draw(F.cyan, -c, 0, .32 * k, 'screen'); }
        draw(F.b2, 0, 0, .22 * k * (.6 + .4 * Math.sin(T * .8)), F.light ? 'multiply' : 'screen'); // valojen hehku
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      if (era.akseli < .995) { // baarin peili: akselin toinen puoli on peilikuva
        const a = Math.round(W * era.akseli), w = W - a; wx.setTransform(1, 0, 0, 1, 0, 0); wx.globalAlpha = 1; wx.drawImage(comp, 0, 0);
        if (era.puoli) { g.setTransform(-1, 0, 0, 1, w, 0); g.drawImage(wave, w, 0, w, H, 0, 0, w, H); } else { g.setTransform(-1, 0, 0, 1, W, 0); g.drawImage(wave, a - w, 0, w, H, 0, 0, w, H); }
        g.setTransform(1, 0, 0, 1, 0, 0); const vx0 = era.puoli ? 0 : a, sauma = era.puoli ? w : a;
        g.fillStyle = 'rgba(255,190,110,.1)'; g.fillRect(vx0, 0, w, H); g.fillStyle = 'rgba(255,236,200,.75)'; g.fillRect(sauma - 1.5 * F.dpr, 0, 3 * F.dpr, H);
      }
      if (era.tuoppi) { // tuopin pohja: muualla hyvin sumea ja oluen sävyinen, pyöreän pohjan läpi tarkka
        const tp = era.tuoppi, x0 = W * tp.x, y0 = H * tp.y, r0 = Math.min(W, H) * tp.r; wx.setTransform(1, 0, 0, 1, 0, 0); wx.globalAlpha = 1; wx.drawImage(comp, 0, 0);
        g.imageSmoothingQuality = 'low'; const pw = Math.max(8, W / 26 | 0), ph = Math.max(6, H / 26 | 0); g.drawImage(wave, 0, 0, W, H, 0, 0, pw, ph); g.drawImage(comp, 0, 0, pw, ph, 0, 0, W, H); g.imageSmoothingQuality = 'high';
        g.fillStyle = 'rgba(150,84,8,.5)'; g.fillRect(0, 0, W, H);
        g.save(); g.beginPath(); g.arc(x0, y0, r0, 0, 7); g.clip(); g.drawImage(wave, 0, 0); g.restore();
        g.lineWidth = 9 * F.dpr; g.strokeStyle = 'rgba(255,232,180,.55)'; g.beginPath(); g.arc(x0, y0, r0, 0, 7); g.stroke();
        g.lineWidth = 2.5 * F.dpr; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x0, y0, r0 - 8 * F.dpr, 3.6, 5.1); g.stroke();
      }
      if (L >= 2) { // tunnelinäkö
        const r1 = Math.hypot(W, H) / 2, r0 = r1 * (.78 - .38 * k), gr = g.createRadialGradient(W / 2, H / 2, r0, W / 2, H / 2, r1);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${(.88 * k).toFixed(3)})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      }
      if (dark > .01) { g.fillStyle = `rgba(0,0,0,${dark.toFixed(3)})`; g.fillRect(0, 0, W, H); }
      // ruudulle: viiveinen katse ja jälkikuva (vanha ruutu jää näkyviin), Kännissä myös oluttuopin läpi katsottu aaltoilu
      const trail = L >= 3 ? .55 * k : L >= 2 ? .3 * k : 0, a = F.last < 0 || t < F.last ? 1 : 1 - Math.pow(trail, clamp(t - F.last, 0, .1) * 40); F.last = t; // sama häivytys ruudunpäivitysnopeudesta riippumatta
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
      const wa = (L >= 3 ? k : L >= 2 ? .35 * k : 0) * wv; // aaltoilu: vaakasuuntaiset aallot ja Kännissä myös pystysuuntaiset
      if (wa > .04) {
        const hs = Math.max(5, Math.round(H / 110)), vs = Math.max(5, Math.round(W / 140)), ax = W * .026 * wa, ay = H * .03 * wa, fq = 7 + 4 * Math.sin(T * .3);
        wx.setTransform(1, 0, 0, 1, 0, 0); wx.globalAlpha = 1; wx.drawImage(comp, 0, 0); // reunat pysyvät täytettyinä
        for (let y = 0; y < H; y += hs) wx.drawImage(comp, 0, y, W, hs, (Math.sin(y / H * fq + T * 2.6) + .4 * Math.sin(y / H * 23 - T * 4.1)) * ax, y, W, hs);
        if (L >= 3) { // pystyaallot takaisin comp-kankaalle, jotta jälkikuvan läpinäkyvyys pysyy samana
          cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.drawImage(wave, 0, 0);
          for (let x = 0; x < W; x += vs) cx.drawImage(wave, x, 0, vs, H, x, (Math.sin(x / W * 6 - T * 2.1) + .35 * Math.sin(x / W * 17 + T * 3.3)) * ay, vs, H);
          ctx.drawImage(comp, 0, 0);
        } else ctx.drawImage(wave, 0, 0);
      } else ctx.drawImage(comp, 0, 0);
      ctx.globalAlpha = 1;
      if (lid > .01) { // silmäluomet: pehmeät reunat ylhäältä ja alhaalta, vasta aaltoilun päälle
        const lh = H * .52 * lid;
        for (const [y0, dir] of [[0, 1], [H, -1]]) { const gr = ctx.createLinearGradient(0, y0, 0, y0 + dir * (lh + H * .08)); gr.addColorStop(0, '#000'); gr.addColorStop(clamp(lh / (lh + H * .08), 0, 1), '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, dir > 0 ? 0 : H - lh - H * .08, W, lh + H * .08); }
      }
      return { s, blur, clear };
    }
    function still() { if (F.img) { F.last = -1; frame(999, 1, { level: 0 }); } } // terävä koko kuva (paljastus)
    return { set, frame, kick, huikka, still, size, get ready() { return !!F.img; } };
  }
  return { create };
})();
