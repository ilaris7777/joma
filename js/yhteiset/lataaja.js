/* JomaLataa: kaikkien pelien yhteinen lataaja (Ilari 2026-12-22: "peli ei pysähdy" latausten takia).
   - Jono: enintään RINNAN latausta kerralla, tärkein (pienin prio) ensin. Kesken pelin haetaan aina seuraavia kierroksia valmiiksi.
   - Jos palvelin rajoittaa (429/503) tai ei vastaa, sen kuvat odottavat hetken ja yritetään uudelleen. Tauko on localStoragessa,
     joten kaikki samalla koneella auki olevat pelit hidastavat yhdessä.
   - Kuva puretaan (decode) ennen kuin se on "valmis", joten kuvan vaihto ei nykäise peliä.
   JomaLataa.kuva([osoitteet], { prio })  → rec { ok, fail, img, src, cbs, valmis }   osoitteita kokeillaan järjestyksessä
   JomaLataa.wiki(tiedosto, leveys, { w })      → Wikimedia Commons -osoitteet (vain Wikimedian sallimat leveydet, ks. PORTAAT)
   JomaLataa.sarja(kohteet, varalla, i, hae)    → vaihtaa paikalle i jo ladatun kohteen, jos oma ei ole valmis; true = valmis
   JomaLataa.kuvasarja({ ... })                → kuvapelien (Zoomikuva, Humalazoom) sarjan esilataus, varakuvat ja odotus
   JomaLataa.vapauta(rec) · peru(rec)           → muisti / jono vapaaksi
   JomaLataa.taustalla([paikalliset osoitteet]) → pelin omat kuvat rauhassa välimuistiin */
(() => {
  const RINNAN = 2, AIKA = 20000, YRITYKSET = 4, KEY = 'joma_lataustauko';
  // Wikimedia antaa pienoiskuvia vain näillä leveyksillä (muut: virhe 400)
  const PORTAAT = [250, 330, 500, 960, 1280, 1920, 3840], CB = 'https://upload.wikimedia.org/wikipedia/commons/';
  const jono = []; let kesken = 0, ajastin = 0;

  /* ---------- palvelinkohtainen tauko, yhteinen kaikille auki oleville peleille ---------- */
  const omat = {}; // jos localStorage ei ole käytössä
  const palvelin = u => { try { const x = new URL(u, document.baseURI); return /^https?:$/.test(x.protocol) && x.host !== location.host ? x.host : ''; } catch { return ''; } };
  const lue = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const tauolla = h => { if (!h) return 0; const now = Date.now(), t = Math.max(+lue()[h]?.t || 0, omat[h]?.t || 0); return t > now && t < now + 120000 ? t - now : 0; };
  function tauko(h) { // 5 s, 10 s, 20 s … enintään 40 s; laskuri nollautuu, kun palvelin on ollut kunnossa 2 min
    if (!h || tauolla(h)) return;
    const now = Date.now(), d = lue(), v = d[h] || omat[h], n = v && now - v.t < 120000 ? Math.min(v.n + 1, 3) : 0;
    d[h] = omat[h] = { t: now + 5000 * 2 ** n * (1 + Math.random() * .3), n }; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
  }

  /* ---------- yksi lataus ---------- */
  const virhe = (laji, m) => Object.assign(new Error(m || laji), { laji }); // 'puuttuu' = seuraava osoite, 'hidas' = pienempi koko, 'ruuhka' = odota ja yritä uudelleen
  function kuvaksi(src, signal) {
    return new Promise((ok, ei) => {
      const im = new Image(); im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
      signal?.addEventListener('abort', () => { im.onload = im.onerror = null; im.src = ''; ei(virhe('hidas', 'aikaraja')); });
      im.onload = () => { const v = () => ok(im); im.decode ? im.decode().then(v, v) : v(); };
      im.onerror = () => ei(virhe('puuttuu')); im.src = src;
    });
  }
  async function hae(u, signal) { // Wikimedialta haetaan fetchillä, jotta rajoitus (429) erottuu puuttuvasta tiedostosta ja kuvan voi lukea canvasista
    if (palvelin(u) !== 'upload.wikimedia.org') return { img: await kuvaksi(u, signal), src: u };
    let r; try { r = await fetch(u, { signal, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch { throw signal.aborted ? virhe('hidas', 'aikaraja') : virhe('ruuhka', 'verkko'); }
    if (r.status === 429 || r.status >= 500) throw virhe('ruuhka', 'HTTP ' + r.status);
    if (!r.ok) throw virhe('puuttuu', 'HTTP ' + r.status);
    let b; try { b = await r.blob(); } catch { throw signal.aborted ? virhe('hidas', 'aikaraja') : virhe('ruuhka', 'yhteys katkesi'); }
    const src = URL.createObjectURL(b);
    try { return { img: await kuvaksi(src, signal), src, blob: true }; } catch (e) { URL.revokeObjectURL(src); throw e; }
  }
  function valmis(j, tulos) {
    const r = j.rec; if (r.ok || r.fail) return;
    if (tulos) Object.assign(r, tulos, { ok: true }); else r.fail = true;
    const c = r.cbs; r.cbs = []; c.forEach(f => { try { f(r); } catch (e) { console.error(e); } }); j.ok(r);
  }
  const ohittaa = j => j.prio < 0 && !palvelin(j.osoitteet[j.k]); // pelin oma varakuva ei jää jonoon, kun hidas palvelin pitää molemmat paikat
  async function aja(j) {
    const u = j.osoitteet[j.k], ohi = ohittaa(j); if (!ohi) kesken++; j.ajossa = true; const ctl = j.ctl = new AbortController(), t = setTimeout(() => ctl.abort(), j.aika);
    try {
      const x = await hae(u, ctl.signal);
      if (j.peruttu) { if (x.blob) URL.revokeObjectURL(x.src); } else valmis(j, x);
    } catch (e) {
      if (j.peruttu) { /* ei enää tarpeen */ } else if (e.laji === 'puuttuu') { if (++j.k >= j.osoitteet.length) valmis(j); else jono.push(j); }
      else { // ruuhka: palvelin saa tauon; hidas yhteys: kokeillaan pienempää kokoa
        if (e.laji === 'ruuhka') tauko(palvelin(u)); else if (!j.k && j.osoitteet.length > 1) j.k = 1; if (++j.n >= j.yritykset) valmis(j); else jono.push(j);
      }
    } finally { clearTimeout(t); if (!ohi) kesken--; j.ajossa = false; pumppaa(); }
  }
  function pumppaa() {
    clearTimeout(ajastin); if (!jono.length) return;
    jono.sort((a, b) => a.prio - b.prio || a.nro - b.nro); let odota = Infinity;
    for (let i = 0; i < jono.length;) {
      if (kesken >= RINNAN && !ohittaa(jono[i])) { i++; continue; }
      const ms = tauolla(palvelin(jono[i].osoitteet[jono[i].k])); if (ms) { odota = Math.min(odota, ms); i++; continue; }
      aja(jono.splice(i, 1)[0]);
    }
    if (odota < Infinity) ajastin = setTimeout(pumppaa, Math.min(odota + 50, 5000));
  }

  /* ---------- rajapinta ---------- */
  let nro = 0;
  function kuva(osoitteet, { prio = 5, aika = AIKA, yritykset = YRITYKSET } = {}) {
    const rec = { ok: false, fail: false, img: null, src: '', cbs: [] };
    const j = { rec, osoitteet: [].concat(osoitteet).filter(Boolean), k: 0, n: 0, prio, aika, yritykset, nro: nro++ };
    rec.valmis = new Promise(r => { j.ok = r; }); Object.defineProperty(rec, 'j', { value: j });
    if (j.osoitteet.length) { jono.push(j); queueMicrotask(pumppaa); } else queueMicrotask(() => valmis(j));
    return rec;
  }
  function kiire(rec, prio = 0) { if (rec && !rec.ok && !rec.fail && prio !== rec.j.prio) { rec.j.prio = prio; queueMicrotask(pumppaa); } }
  function peru(rec) { if (!rec || rec.ok || rec.fail) return; const j = rec.j, i = jono.indexOf(j); j.peruttu = true; if (i >= 0) jono.splice(i, 1); if (j.ajossa) j.ctl.abort(); rec.cbs = []; rec.fail = true; j.ok(rec); }
  function vapauta(rec) { if (!rec) return; peru(rec); if (rec.blob) URL.revokeObjectURL(rec.src); rec.img = null; }
  // kaikki osoitteet yhdelle Commons-tiedostolle: haluttu leveys, pienempi, alkuperäinen (jos kuva on pienempi kuin pienoiskuva), Special:FilePath (uudelleen nimetyt)
  function wiki(tiedosto, leveys = 1280, { w = 0 } = {}) {
    const f = tiedosto.replace(/ /g, '_'), h = md5(f), n = encodeURIComponent(f), d = `${h[0]}/${h.slice(0, 2)}/`, svg = /\.svg$/i.test(f), alku = CB + d + n;
    const i = Math.max(0, PORTAAT.findIndex(p => p >= leveys)), p = PORTAAT[i], paate = svg || /\.(tiff?|webp)$/i.test(f) ? '.png' : '';
    const pieni = x => `${CB}thumb/${d}${n}/${x}px-${n}${paate}`, fp = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(tiedosto)}?width=${p}`;
    if (w && w <= p && !svg && !paate) return [alku, fp];
    return [pieni(p), ...(i ? [pieni(PORTAAT[i - 1])] : []), ...(svg || paate ? [] : [alku]), fp];
  }
  // sarjan seuraava kohde: jos oma kuva ei ole valmis, paikalle vaihdetaan sarjasta tai varalta jo ladattu kohde
  function sarja(kohteet, varalla, i, hae) {
    if (hae(kohteet[i])?.ok) return true;
    for (let k = i + 1; k < kohteet.length; k++) if (hae(kohteet[k])?.ok) { [kohteet[i], kohteet[k]] = [kohteet[k], kohteet[i]]; return true; }
    const v = varalla.findIndex(x => hae(x)?.ok); if (v < 0) return false;
    const oma = kohteet[i]; kohteet[i] = varalla.splice(v, 1)[0]; if (!hae(oma)?.fail) varalla.push(oma); return true;
  }
  /* Kuvapelin sarja: avain(it), osoitteet(it), valmistele(rec, it) kun kuva on ladattu, varakohteet = pelin omia kuvia (data/varakuvat.js). */
  function kuvasarja({ avain, osoitteet, valmistele, varakohteet = [] }) {
    const M = new Map(), naytetyt = new Set(); let vuoro = 0; const hae = it => it && M.get(avain(it));
    const uusi = (it, prio) => { const r = kuva(osoitteet(it), { prio }); M.set(avain(it), r); r.cbs.push(() => { if (r.ok) valmistele?.(r, it); }); return r; };
    const lataa = (it, prio) => { const r = hae(it); if (r) { kiire(r, prio); return r; } return uusi(it, prio); };
    // koko sarja järjestyksessä, varalla olevat neljän seuraavan kuvan jälkeen; tarpeettomat pois muistista
    function esilataa(sarjassa, i, varalla) {
      const pida = new Set([...sarjassa.slice(i), ...varalla].map(avain)); for (const [k, r] of M) if (!pida.has(k)) { vapauta(r); M.delete(k); }
      sarjassa.slice(i).forEach((it, k) => lataa(it, k < 4 ? k : k + 4)); varalla.forEach((it, k) => lataa(it, 4 + k));
      // alle kaksi valmista (tämä ja seuraava): varmistetaan jatko pelin omalla kuvalla; aulassa annetaan ensin hetki aikaa
      const varmista = () => { if (nyt === vuoro && [...sarjassa.slice(i), ...varalla].filter(it => hae(it)?.ok).length < 2) varakuva(varalla); }, nyt = ++vuoro;
      if (i) varmista(); else setTimeout(varmista, 1500);
    }
    function varakuva(varalla) {
      const vapaat = varakohteet.filter(it => !hae(it) && !naytetyt.has(it)), it = vapaat[Math.floor(Math.random() * vapaat.length)]; if (!it) return;
      uusi(it, -1).valmis.then(r => { if (r.ok) { naytetyt.add(it); if (naytetyt.size >= varakohteet.length) naytetyt.clear(); varalla.push(it); } else M.delete(avain(it)); });
    }
    /* Kutsuu valmis(), kun paikalla i on ladattu kuva. Ellei mitään ole valmiina, 2 s:n kuluttua otetaan varakuva.
       Jos sekään ei lataudu (verkko poikki), ongelma() kerran ja yritetään uudelleen, kunnes yhteys palaa. */
    function odota(sarjassa, i, varalla, { elossa, valmis, ongelma }) {
      if (sarja(sarjassa, varalla, i, hae)) return valmis();
      const t0 = performance.now(); let vk = 0, ilm = false;
      const iv = setInterval(() => {
        if (!elossa()) return clearInterval(iv);
        if (sarja(sarjassa, varalla, i, hae)) { clearInterval(iv); return valmis(); }
        const s = (performance.now() - t0) / 1000;
        if (s > 2 + vk * 6) { vk++; varakuva(varalla); if (vk > 1) yritaUudelleen(sarjassa, i); }
        if (s > 14 && !ilm) { ilm = true; ongelma(); }
      }, 120);
    }
    function yritaUudelleen(sarjassa, i) { sarjassa.slice(i, i + 4).forEach((it, k) => { if (hae(it)?.fail) uusi(it, k); }); }
    return { hae, esilataa, odota, yritaUudelleen };
  }
  const haetut = new Set();
  function taustalla(lista) { for (const u of lista) if (!haetut.has(u)) { haetut.add(u); kuva([u], { prio: 50, yritykset: 2 }).valmis.then(r => { const ei = r.fail; vapauta(r); if (ei) haetut.delete(u); }); } }
  // baaripöydän osat ennen ensimmäistä juomataukoa
  const poyta = () => taustalla(['sali', 'tiski-vasen', 'tiski-keski', 'tiski-oikea', 'lasinalunen'].map(f => `poyta/osat/${f}.webp`).concat('baari/13-Savu.webp', 'baari/14-Shottirivi.webp'));

  /* ---------- md5 (Commonsin kansio on tiedostonimen md5:n alku) ---------- */
  function md5(s) {
    const b = new TextEncoder().encode(s), n = b.length, W = new Uint32Array(((n + 8 >> 6) + 1) * 16);
    for (let i = 0; i < n; i++) W[i >> 2] |= b[i] << i % 4 * 8;
    W[n >> 2] |= 128 << n % 4 * 8; W[W.length - 2] = n * 8;
    const R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]; let H = [1732584193, 4023233417, 2562383102, 271733878];
    for (let o = 0; o < W.length; o += 16) {
      let [a, x, c, d] = H;
      for (let i = 0; i < 64; i++) {
        const q = i >> 4, f = [x & c | ~x & d, d & x | ~d & c, x ^ c ^ d, c ^ (x | ~d)][q], g = [i, 5 * i + 1, 3 * i + 5, 7 * i][q] % 16;
        const t = a + f + Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) + W[o + g] | 0, r = R[q * 4 + i % 4];
        a = d; d = c; c = x; x = x + (t << r | t >>> 32 - r) | 0;
      }
      H = [H[0] + a, H[1] + x, H[2] + c, H[3] + d].map(v => v >>> 0);
    }
    return H.map(v => [0, 8, 16, 24].map(k => (v >>> k & 255).toString(16).padStart(2, '0')).join('')).join('');
  }

  window.JomaLataa = { kuva, kiire, peru, vapauta, wiki, sarja, kuvasarja, taustalla, poyta, md5, tila: () => ({ jonossa: jono.length, kesken, tauot: lue() }) };
})();
