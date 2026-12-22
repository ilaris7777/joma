/* Joma: illan kooste -kortti (Ilari 2026-12-19). Pelin lopussa juontaja saa yhden kuvan (1600×900 PNG), jossa näkyy
   voittaja, kärkikolmikko, illan parhaat hetket ja luvut. Kuvan voi kopioida leikepöydälle ja liittää Discordiin (Ctrl+V) tai tallentaa.
   Pelit kutsuvat:
     JomaKooste.nollaa()            uuden pelin alussa (hetket tyhjiksi, nappi piiloon)
     JomaKooste.hetki({ key, ic, t, n, s, w })   pelin aikana: ikoni, otsikko, nimi, selite, painoarvo (isompi = tärkeämpi);
                                    sama key pitää vain painavimman
     JomaKooste.kierros(rows, kohde, juontaja)   kierroksen jälkeen (rows kuten record(): {name,p,d,a,c}): huippuhetket itsestään
     JomaKooste.ennatys(nimi, s)    uusi kaikkien aikojen nopein kippis (recordKip kutsuu)
     JomaKooste.valmis({ voittaja: { n, v, s }, top: [{ n, v }], palkinnot: [{ ic, t, n, s }], luvut: [[arvo, nimi]], ala, kanava })
                                    loppuruudussa: Kooste-nappi näkyviin
     JomaKooste.piilota()           nappi pois (uusi peli alkaa)
   Kaksintaistelut (valitus.js, tapahtuma joma:kaksintaistelu) kirjautuvat hetkiksi itsestään. */
window.JomaKooste = (() => {
  const W = 1600, H = 900;
  const PELIT = { biisivisa: 'Biisivisa', wikivisa: 'Wiki-visa', ristinolla: 'Ristinolla', megaruksi: 'Megaruksi', labyrintti: 'Labyrintti', zoomikuva: 'Zoomikuva', hinta: 'Hinta oikein', nirmopelit: 'Nirmopelit' };
  const POKAALI = { biisivisa: 'kuvat/pokaali.webp', wikivisa: 'kuvat/wiki/pokaali.webp', zoomikuva: 'kuvat/zoomikuva/pokaali.webp', hinta: 'kuvat/hinta/pokaali.webp' };
  const JULISTE = { biisivisa: '04-biisivisa', wikivisa: '05-wikivisa', ristinolla: '06-ristinolla', megaruksi: '06-ristinolla', labyrintti: '07-labyrintti', zoomikuva: '08-zoomikuva', hinta: '09-hinta', nirmopelit: '17-nirmopelit' };
  const FD = '"Barlow Condensed","Arial Narrow",sans-serif', FB = '"Barlow","Segoe UI",sans-serif', EMO = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  let hetket = [], data = null, btn = null, ov = null, url = '', blob = null;
  const peli = () => document.documentElement.dataset.peli || (location.pathname.split('/').pop() || '').replace(/\.html$/, '');

  function nollaa() { hetket = []; data = null; piilota(); }
  function hetki(o) {
    if (!o || !o.n && !o.t) return;
    const h = { key: o.key || '', ic: o.ic || '⭐', t: String(o.t || ''), n: String(o.n || ''), s: String(o.s || ''), w: +o.w || 10, at: Date.now() };
    if (h.key) { const i = hetket.findIndex(x => x.key === h.key); if (i >= 0) { if (hetket[i].w >= h.w) return; hetket.splice(i, 1); } }
    hetket.push(h); if (hetket.length > 60) { hetket.sort((a, b) => b.w - a.w); hetket.length = 40; }
  }
  const fi = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
  function ennatys(nimi, s) { if (s == null || !isFinite(s)) return; hetki({ key: 'ennatys', ic: '🏆', t: 'Uusi kaikkien aikojen ennätys', n: nimi, s: `kippis ${fi(s)} sekunnissa`, w: 100 + Math.max(0, 60 - s) }); }
  function kierros(rows, kohde, juontaja) { // yksi oikea, kukaan ei tiennyt, koko chat tiesi, juontaja mokasi / tiesi yksin
    if (!rows?.some(r => r.a)) return; kohde = String(kohde || '');
    const chat = rows.filter(r => r.a && r.name !== juontaja), n = chat.length, ok = chat.filter(r => r.c), host = juontaja && rows.find(r => r.a && r.name === juontaja);
    if (n >= 4 && ok.length === 1) hetki({ key: 'yksin', ic: '🦉', t: 'Ainoa oikea vastaus', n: ok[0].name, s: kohde, w: 75 + n });
    if (n >= 3 && !ok.length) hetki({ key: 'kukaan', ic: '🫣', t: 'Kukaan ei tiennyt', n: `0/${n} oikein`, s: kohde, w: 45 + n });
    if (n >= 3 && ok.length === n) hetki({ key: 'kaikki', ic: '🎯', t: 'Koko chat tiesi', n: `${n}/${n} oikein`, s: kohde, w: 35 + n });
    if (host && !host.c && n >= 3 && ok.length / n >= .6) hetki({ key: 'juontaja', ic: '🎙️', t: 'Juontaja mokasi', n: juontaja, s: `${Math.round(100 * ok.length / n)} % chatista tiesi: ${kohde}`, w: 70 });
    if (host && host.c && n >= 3 && ok.length / n < .2) hetki({ key: 'juontaja', ic: '🧠', t: 'Juontaja tiesi, chat ei', n: juontaja, s: kohde, w: 60 });
  }
  addEventListener('joma:kaksintaistelu', e => { const d = e.detail || {}; if (!d.nimi) return;
    if (d.juontajaJuo && !d.haastajaJuo) hetki({ key: 'duel-' + d.nimi, ic: '⚔️', t: 'Kaatoi juontajan', n: d.nimi, s: 'voitti kaksintaistelun, juontaja joi', w: 90 });
    else if (d.haastajaJuo && !d.juontajaJuo) hetki({ key: 'duel-' + d.nimi, ic: '⚔️', t: 'Haastoi juontajan', n: d.nimi, s: 'hävisi kaksintaistelun ja joi', w: 55 });
    else hetki({ key: 'duel-' + d.nimi, ic: '⚔️', t: 'Kaksintaistelu tasan', n: d.nimi, s: 'molemmat joivat', w: 65 }); });

  /* ---------- nappi ja esikatselu ---------- */
  const CSS = `
html #jkBtn{position:fixed;left:22px;bottom:22px;z-index:2147483050;display:inline-flex;align-items:center;gap:10px;padding:12px 20px;font-size:16px}
html #jbar #jkBtn{position:static;padding:7px 14px;font-size:13px;gap:8px;flex:none}
html #jbar #jkBtn svg{width:17px;height:17px}
html #jkBtn[hidden]{display:none}
html #jkBtn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#jkOv{position:fixed;inset:0;z-index:2147483200;display:none;place-items:center;background:rgba(3,5,12,.86);backdrop-filter:blur(8px);padding:3vh 3vw;box-sizing:border-box}
#jkOv.on{display:grid}
#jkOv .jk-in{display:grid;gap:16px;justify-items:center;max-width:94vw}
#jkOv img{display:block;max-width:min(92vw,1600px);max-height:calc(94vh - 90px);width:auto;height:auto;box-shadow:0 20px 80px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.14)}
#jkOv .jk-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center}
#jkOv .jk-ok{font:700 17px/1.2 var(--font,sans-serif);color:#5dffb0;min-width:1px}
#jkOv .jk-x{position:fixed;top:14px;right:18px;width:46px;height:46px;padding:0;font-size:24px;line-height:1}`;
  const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 8"/></svg>';
  function ui() {
    if (btn) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    btn = document.createElement('button'); btn.type = 'button'; btn.id = 'jkBtn'; btn.className = 'btn'; btn.hidden = true;
    btn.innerHTML = ICO + '<span>Kooste</span>'; btn.title = 'Illan kooste kuvana Discordiin';
    btn.addEventListener('click', e => { e.stopPropagation(); btn.blur(); avaa(); });
    ov = document.createElement('div'); ov.id = 'jkOv';
    ov.innerHTML = `<div class="jk-in"><img alt="Illan kooste"><div class="jk-row"><button type="button" class="btn pri" data-a="kopioi">Kopioi kuva</button><button type="button" class="btn" data-a="tallenna">Tallenna kuva</button><span class="jk-ok"></span></div></div><button type="button" class="btn jk-x" data-a="sulje" aria-label="Sulje">✕</button>`;
    ov.addEventListener('click', e => { e.stopPropagation(); const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'kopioi') kopioi(); else if (a === 'tallenna') tallenna(); else if (a === 'sulje' || e.target === ov) sulje(); });
    addEventListener('keydown', e => { if (!ov.classList.contains('on')) return; e.stopImmediatePropagation(); if (e.key === 'Escape') sulje(); }, true); // peli ei etene taustalla
    const oma = document.querySelector('#jbar .jb-oma'); // yläpalkkiin pelin omien tietojen viereen, ei peitä loppuruutua
    if (oma) oma.prepend(btn); else document.body.append(btn);
    document.body.append(ov);
  }
  function valmis(d) { data = d || {}; ui(); btn.hidden = false; }
  function piilota() { if (btn) btn.hidden = true; sulje(); }
  function sulje() { ov?.classList.remove('on'); }
  async function avaa() {
    if (!data) return; ui(); const ok = ov.querySelector('.jk-ok'); ok.textContent = '';
    try { blob = await kuva(data); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); ov.querySelector('img').src = url; ov.classList.add('on'); }
    catch (e) { console.warn('kooste', e); }
  }
  async function kopioi() {
    const ok = ov.querySelector('.jk-ok');
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); ok.textContent = 'Kopioitu! Liitä Discordiin: Ctrl+V'; }
    catch { tallenna(); ok.textContent = 'Kopiointi estetty, kuva tallennettiin'; }
  }
  function tallenna() {
    const a = document.createElement('a'), p = new Date();
    a.href = url; a.download = `joma-kooste-${peli()}-${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}-${String(p.getDate()).padStart(2, '0')}.png`;
    document.body.append(a); a.click(); a.remove(); const ok = ov.querySelector('.jk-ok'); if (!ok.textContent) ok.textContent = 'Tallennettu';
  }

  /* ---------- kuvan piirto ---------- */
  const kuvat = new Map();
  const lataa = src => { if (!src) return Promise.resolve(null); if (!kuvat.has(src)) kuvat.set(src, new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { kuvat.delete(src); r(null); }; setTimeout(() => r(null), 8000); i.src = src; })); return kuvat.get(src); };
  const vari = (k, d) => (getComputedStyle(document.documentElement).getPropertyValue(k) || '').trim() || d;
  function cover(c, im, x, y, w, h, a = 1) { if (!im) return; const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s; c.save(); c.globalAlpha = a; c.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); c.restore(); }
  function bevel(c, x, y, w, h, k) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - k); c.lineTo(x + w - k, y + h); c.lineTo(x, y + h); c.lineTo(x, y + k); c.closePath(); }
  function paneeli(c, x, y, w, h, ga, gb, k = 22, voima = 1) {
    bevel(c, x, y, w, h, k);
    const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, 'rgba(16,20,40,.86)'); g.addColorStop(1, 'rgba(7,9,20,.9)'); c.fillStyle = g; c.fill();
    const e = c.createLinearGradient(x, y, x + w, y + h); e.addColorStop(0, ga); e.addColorStop(.5, 'rgba(255,255,255,.18)'); e.addColorStop(1, gb);
    c.save(); c.globalAlpha = .55 * voima; c.lineWidth = 2; c.strokeStyle = e; c.stroke(); c.restore();
  }
  function fontti(c, paino, koko, perhe) { c.font = `${paino} ${koko}px ${perhe}`; }
  function sovita(c, teksti, maxW, koko, min, paino, perhe) { // pienennä kunnes mahtuu, lopuksi katkaise kolmella pisteellä
    let k = koko; fontti(c, paino, k, perhe); while (k > min && c.measureText(teksti).width > maxW) { k -= 2; fontti(c, paino, k, perhe); }
    let t = teksti; if (c.measureText(t).width > maxW) { while (t.length > 1 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1); t += '…'; }
    return { t, k };
  }
  function rivita(c, teksti, maxW, rivit) {
    const sanat = String(teksti).split(/\s+/).filter(Boolean), out = []; let r = '';
    for (const s of sanat) { const koe = r ? r + ' ' + s : s; if (c.measureText(koe).width <= maxW || !r) r = koe; else { out.push(r); r = s; } }
    if (r) out.push(r);
    if (out.length > rivit) { out.length = rivit; let l = out[rivit - 1]; while (l.length > 1 && c.measureText(l + '…').width > maxW) l = l.slice(0, -1); out[rivit - 1] = l + '…'; }
    return out.map(l => { if (c.measureText(l).width <= maxW) return l; while (l.length > 1 && c.measureText(l + '…').width > maxW) l = l.slice(0, -1); return l + '…'; });
  }
  function harva(c, teksti, x, y, vali, kohdistus = 'left') { // kirjainväli (tunnisteet)
    const lev = [...teksti].reduce((s, m) => s + c.measureText(m).width + vali, -vali);
    let px = kohdistus === 'center' ? x - lev / 2 : kohdistus === 'right' ? x - lev : x; const al = c.textAlign; c.textAlign = 'left';
    for (const m of teksti) { c.fillText(m, px, y); px += c.measureText(m).width + vali; } c.textAlign = al; return lev;
  }
  const kulta = (c, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff6cf'); g.addColorStop(.45, '#ffd45a'); g.addColorStop(1, '#e79a1c'); return g; };

  async function kuva(d) {
    const id = peli(), ga = vari('--ga', '#ff72be'), gb = vari('--gb', '#aa83ff');
    try { await Promise.all([`900 40px ${FD}`, `800 40px ${FD}`, `700 40px ${FD}`, `600 20px ${FB}`, `700 20px ${FB}`].map(f => document.fonts.load(f, 'ÄÖåJOMA'))); } catch {}
    const ikonit = [...(d.palkinnot || []), ...hetket].map(h => h.ic).filter(i => /^kuvat\//.test(i || ''));
    const [bg, kip, logo, juliste, pok, valo, ...ik] = await Promise.all(['kuvat/index/03-areena.webp', 'kuvat/index/15-kipinat.webp', 'kuvat/index/01-logo.webp',
      `kuvat/index/${JULISTE[id] || '04-biisivisa'}-pieni.webp`, POKAALI[id] || '', 'kuvat/index/14-valokeila.webp', ...ikonit].map(lataa));
    const ikonikuva = new Map(ikonit.map((s, i) => [s, ik[i]]));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.textBaseline = 'alphabetic';

    // tausta: areena, pelin värit, kipinät, reunojen tummennus
    c.fillStyle = '#05070f'; c.fillRect(0, 0, W, H);
    cover(c, bg, 0, 0, W, H, .62);
    let g = c.createRadialGradient(W * .26, H * .2, 0, W * .26, H * .2, W * .55); g.addColorStop(0, ga + '55'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .9, H * .95, 0, W * .9, H * .95, W * .5); g.addColorStop(0, gb + '44'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (kip) { c.save(); c.globalCompositeOperation = 'screen'; cover(c, kip, 0, 0, W, H, .75); c.restore(); }
    g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); c.fillStyle = g; c.fillRect(0, 0, W, H);

    // ylärivi: logo vasemmalla, peli, päivä ja kanava oikealla
    if (logo) c.drawImage(logo, 44, 26, 190, 190 * logo.height / logo.width);
    const nyt = new Date(), pvm = `${nyt.getDate()}.${nyt.getMonth() + 1}.${nyt.getFullYear()}`;
    const jx = W - 44 - 74; if (juliste) { c.save(); bevel(c, jx, 26, 74, 111, 10); c.clip(); c.drawImage(juliste, jx, 26, 74, 111); c.restore(); bevel(c, jx, 26, 74, 111, 10); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke(); }
    c.textAlign = 'right'; const nimi = (PELIT[id] || 'Joma').toUpperCase();
    const pn = sovita(c, nimi, 640, 64, 36, 900, FD); g = c.createLinearGradient(jx - 20 - c.measureText(pn.t).width, 0, jx - 20, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, ga); g.addColorStop(1, gb);
    c.fillStyle = g; c.shadowColor = ga + '99'; c.shadowBlur = 24; c.fillText(pn.t, jx - 20, 84); c.shadowBlur = 0;
    fontti(c, 700, 17, FD); c.fillStyle = 'rgba(235,240,255,.72)';
    const ala = ['ILLAN KOOSTE', d.ala, pvm, d.kanava ? '#' + d.kanava : ''].filter(Boolean).join('  ·  ').toUpperCase();
    harva(c, sovita(c, ala, 640, 17, 13, 700, FD).t, jx - 20, 120, 3, 'right');

    // vasen: voittaja
    const VX = 44, VY = 160, VW = 560, VH = 696;
    paneeli(c, VX, VY, VW, VH, ga, gb, 26, 1.4);
    if (valo) { c.save(); bevel(c, VX, VY, VW, VH, 26); c.clip(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .55; c.drawImage(valo, VX + VW / 2 - 200, VY - 30, 400, 600); c.restore(); }
    const cx = VX + VW / 2, V = d.voittaja;
    c.textAlign = 'center'; fontti(c, 800, 22, FD); c.fillStyle = '#ffd45a'; harva(c, V ? 'ILLAN VOITTAJA' : 'PELI PÄÄTTYI', cx, VY + 54, 9, 'center');
    c.save(); c.shadowColor = 'rgba(255,200,80,.55)'; c.shadowBlur = 60;
    if (pok) c.drawImage(pok, cx - 120, VY + 70, 240, 240); else { c.font = `190px ${EMO}`; c.fillStyle = '#fff'; c.fillText('🏆', cx, VY + 270); }
    c.restore();
    if (V && V.n) {
      const vn = sovita(c, V.n, VW - 70, 92, 40, 900, FD);
      c.save(); c.fillStyle = kulta(c, VY + 330, VY + 400); c.shadowColor = 'rgba(255,190,60,.6)'; c.shadowBlur = 30; c.fillText(vn.t, cx, VY + 330 + vn.k * .78); c.restore();
      let yy = VY + 330 + vn.k * .78 + 50;
      if (V.v) { fontti(c, 800, 36, FD); c.fillStyle = '#fff'; c.fillText(sovita(c, String(V.v), VW - 70, 36, 24, 800, FD).t, cx, yy); yy += 36; }
      if (V.s) { fontti(c, 600, 22, FB); c.fillStyle = 'rgba(230,236,255,.75)'; c.fillText(sovita(c, String(V.s), VW - 70, 22, 16, 600, FB).t, cx, yy); }
    } else { const t = sovita(c, 'Ei voittajaa tällä kertaa', VW - 70, 48, 30, 800, FD); c.fillStyle = '#fff'; c.fillText(t.t, cx, VY + 380); }
    // 2. ja 3. sija
    const top = (d.top || []).filter(t => t && t.n && t.n !== V?.n).slice(0, 2);
    top.forEach((t, i) => {
      const y = VY + VH - 150 + i * 70, x = VX + 30, w = VW - 60;
      bevel(c, x, y, w, 58, 12); c.fillStyle = 'rgba(255,255,255,.06)'; c.fill(); c.strokeStyle = i ? 'rgba(214,140,80,.55)' : 'rgba(210,220,240,.55)'; c.lineWidth = 1.5; c.stroke();
      c.textAlign = 'left'; fontti(c, 900, 34, FD); c.fillStyle = i ? '#e2a06a' : '#dfe6f5'; c.fillText((i + 2) + '.', x + 18, y + 41);
      c.textAlign = 'right'; fontti(c, 800, 26, FD); c.fillStyle = '#fff'; const vv = t.v ? String(t.v) : ''; const vw = vv ? c.measureText(vv).width : 0; if (vv) c.fillText(vv, x + w - 18, y + 39);
      c.textAlign = 'left'; const tn = sovita(c, t.n, w - 90 - vw - 20, 30, 18, 800, FD); c.fillStyle = '#fff'; c.fillText(tn.t, x + 66, y + 40);
    });

    // oikea: parhaat hetket
    const RX = 640, RY = 160, RW = W - 44 - RX, RH = 600;
    c.textAlign = 'left'; fontti(c, 800, 22, FD); c.fillStyle = ga; harva(c, 'ILLAN PARHAAT HETKET', RX + 4, RY + 22, 9);
    const enn = hetket.find(h => h.key === 'ennatys'); // ennätys kertoo saman kuin nopein juoja -palkinto
    const pal = (d.palkinnot || []).filter(p => p && p.n && !(enn && enn.n === p.n && /party drinker/i.test(p.t))).slice(0, 4);
    const het = hetket.slice().sort((a, b) => b.w - a.w).filter(h => !pal.some(p => p.n === h.n && p.t === h.t));
    const kortit = [...pal, ...het.slice(0, Math.max(2, 6 - pal.length))].slice(0, 6);
    const n = kortit.length, cols = n <= 2 ? Math.max(1, n) : n <= 4 ? 2 : 3, rows = Math.max(1, Math.ceil(n / cols)), gap = 18;
    const kw = (RW - gap * (cols - 1)) / cols, kh = (RH - 44 - gap * (rows - 1)) / rows;
    if (!n) { paneeli(c, RX, RY + 44, RW, RH - 44, ga, gb); c.textAlign = 'center'; fontti(c, 800, 40, FD); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText('Rauhallinen ilta', RX + RW / 2, RY + 44 + (RH - 44) / 2 + 14); }
    kortit.forEach((h, i) => {
      const x = RX + (i % cols) * (kw + gap), y = RY + 44 + Math.floor(i / cols) * (kh + gap);
      paneeli(c, x, y, kw, kh, ga, gb, 16);
      const ik = Math.min(n <= 2 ? 96 : 64, kh * .26), nk = Math.min(n <= 2 ? 58 : 44, kh * .2);
      fontti(c, 600, 19, FB); const rv = h.s ? rivita(c, h.s, kw - 36, kh > 230 ? 2 : 1) : [];
      const kork = ik + 26 + 16 + 18 + nk + (rv.length ? 14 + rv.length * 25 : 0); // sisältö keskelle korttia
      let yy = y + Math.max(14, (kh - kork) / 2);
      c.textAlign = 'center';
      const im = ikonikuva.get(h.ic);
      if (im) c.drawImage(im, x + kw / 2 - ik / 2, yy, ik, ik);
      else { c.font = `${Math.round(ik * .82)}px ${EMO}`; c.fillStyle = '#fff'; c.fillText(h.ic || '⭐', x + kw / 2, yy + ik * .8); }
      yy += ik + 26 + 14;
      fontti(c, 800, 16, FD); c.fillStyle = i < pal.length ? '#ffd45a' : gb; harva(c, sovita(c, String(h.t || '').toUpperCase(), kw - 40, 16, 12, 800, FD).t, x + kw / 2, yy, 3, 'center');
      yy += 18 + nk * .82;
      const hn = sovita(c, h.n, kw - 36, nk, 22, 900, FD); c.fillStyle = '#fff'; c.fillText(hn.t, x + kw / 2, yy);
      fontti(c, 600, 19, FB); c.fillStyle = 'rgba(225,232,255,.78)'; rv.forEach((r, j) => c.fillText(r, x + kw / 2, yy + 34 + j * 25));
    });

    // alarivi: illan luvut
    const L = (d.luvut || []).filter(l => l && l[0] != null && l[0] !== '' && l[0] !== 0).slice(0, 5);
    if (L.length) {
      const y = RY + RH + 18, h = H - 44 - y, lw = (RW - gap * (L.length - 1)) / L.length;
      L.forEach(([v, k], i) => { const x = RX + i * (lw + gap); paneeli(c, x, y, lw, h, ga, gb, 12, .7);
        c.textAlign = 'center'; const vv = sovita(c, String(v), lw - 20, 40, 22, 900, FD); c.fillStyle = kulta(c, y + 14, y + 52); c.fillText(vv.t, x + lw / 2, y + h / 2 + 2);
        fontti(c, 700, 14, FD); c.fillStyle = 'rgba(225,232,255,.7)'; harva(c, sovita(c, String(k).toUpperCase(), lw - 24, 14, 11, 700, FD).t, x + lw / 2, y + h / 2 + 26, 2.5, 'center'); });
    }
    return await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/png'));
  }

  return { nollaa, hetki, kierros, ennatys, valmis, piilota, kuva: d => kuva(d || data || {}), get data() { return data; }, get hetket() { return hetket.slice(); } };
})();
