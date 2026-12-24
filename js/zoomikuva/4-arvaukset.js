/* Zoomikuva: hudit näkyviin ja "Matti on lähellä" kesken kuvan (ladataan 1-tunnistus.js:n jälkeen, ennen 2-peli.js:ää).
   Mitä ruudulla saa näkyä:
   1. Vain sanapankin oma kirjoitusasu (kohteiden nimet ja ZK_SANAT), ei koskaan katsojan omaa tekstiä. Näin asiaton teksti ei pääse ruudulle.
   2. Henkilöiden, lippujen ja logojen nimet näkyvät vain oman aiheensa kuvissa: henkilöä ei verrata eläimeen eikä maata ruokaan.
   3. Oikean nimen osaa, kirjoitusvirhettä tai samankaltaista sanaa ei näytetä.
   4. Puuttuminen ei kerro mitään: joka kuvassa puolet vääristäkin sanoista jää arvalla näyttämättä (sama sana koko kuvan ajan, sanoipa sen kuinka moni tahansa).
   5. "On lähellä" sanotaan vain yläkäsitteestä ("lintu"). Viesti näkyy chatissa, joten melkein oikein kirjoitettu nimi tai nimen osa + ilmoitus olisi valmis vastaus.
   6. Jo oikein arvanneen hudit näkyvät kuten muidenkin: peli kutsuu huti() myös niistä (2-peli.js, tarkista). */
const ZArvaukset = (() => {
  const N = s => ZMatch.norm(s), OMAT = new Set(['julkkikset', 'liput', 'logot']), ryhma = c => OMAT.has(c) ? c : 'muu';
  let SANAT = new Map(), YLA = new Map(), suola = '', lista = [], lahella = [], sanottu = new Set(), ajastin = 0;
  function alusta(items) {
    SANAT = new Map(); const lisaa = (nimi, r, sana = nimi) => { const k = N(sana); if (k.length < 3) return; const e = SANAT.get(k) || { nimi, r: new Set() }; e.r.add(r); SANAT.set(k, e); };
    for (const it of items) for (const a of it.alts) lisaa(it.cat === 'liput' ? it.name : a, ryhma(it.cat), a); for (const s of globalThis.ZK_SANAT || []) lisaa(s, 'muu');
    YLA = new Map(Object.entries(globalThis.ZK_YLA || {}).map(([k, v]) => [N(k), new Set(v.split(',').map(N))]));
  }
  // viestin peräkkäiset 1–3 sanaa, pisin ensin (yli neljän sanan viesti on juttelua)
  function palat(raw) { const w = ZMatch.words(raw), P = []; if (w.length > 4) return P; for (let k = Math.min(3, w.length); k > 0; k--) for (let i = 0; i + k <= w.length; i++) P.push(N(w.slice(i, i + k).join(''))); if (w.length === 4) P.unshift(N(w.join(''))); return P.filter(p => p.length > 2); }
  function yhteinen(a, b) { let m = 0, p = new Array(b.length + 1).fill(0); for (let i = 1; i <= a.length; i++) { const c = [0]; for (let j = 1; j <= b.length; j++) { c[j] = a[i - 1] === b[j - 1] ? p[j - 1] + 1 : 0; if (c[j] > m) m = c[j]; } p = c; } return m; } // pisin yhteinen pätkä
  function muistuttaa(k, item) { // oikea nimi, sen osa, kirjoitusvirhe tai muuten samaa kantaa
    for (const alt of item.alts) for (const a of [N(alt), ...ZMatch.words(alt).map(N)]) { if (a.length < 3) continue;
      if (k.includes(a) || a.includes(k) || yhteinen(k, a) >= 4 || ZMatch.dist(k, a, ZMatch.allow(a.length) + 1) <= Math.min(ZMatch.allow(a.length) + 1, Math.floor(a.length / 2))) return true; }
    return false;
  }
  function naytettava(raw, item) { // sana, jonka saa näyttää huteina, tai null
    const P = palat(raw); if (!P.length || P.some(k => muistuttaa(k, item)) || etaisyys(raw, item)) return null;
    for (const k of P) { const e = SANAT.get(k); if (e?.r.has(ryhma(item.cat))) return e.nimi; } return null;
  }
  /* 'yla' = oikea mutta liian yleinen sana (ei huikkaa), 'lahella' = yksi virhe liikaa tai osa nimestä, null = muuta */
  function etaisyys(raw, item) {
    const P = palat(raw), A = item.alts.map(N), oma = N(item.name); let l = null;
    for (const k of P) {
      if (YLA.get(k)?.has(oma) || k.length > 3 && (YLA.has(k) || SANAT.has(k)) && A.some(a => a.length > k.length + 1 && a.endsWith(k))) return 'yla';
      if (k.length > 3 && item.alts.some(a => { const w = ZMatch.words(a.replace(/-/g, ' ')); return w.length > 1 && w.some(x => N(x) === k); })) l = 'lahella'; // "eiffel", "golden"
      else if (!SANAT.has(k) && !YLA.has(k) && A.some(a => { const n = ZMatch.allow(a.length) + 1; return n > 1 && n / a.length < .38 && ZMatch.dist(k, a, n) === n; })) l = 'lahella';
    }
    return l;
  }
  const arpa = s => { let h = 2166136261; for (const c of suola + s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 13) >>> 0) % 100; };
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function piirra() {
    const h = $('hudit'); if (!h) return; h.classList.toggle('hidden', !lista.length);
    h.querySelector('ol').innerHTML = lista.map(x => `<li${x.uusi ? ' class="uusi"' : ''}><b>${esc(x.sana)}</b><span>${esc(x.kuka)}${x.n > 1 ? ` ×${x.n}` : ''}</span></li>`).join(''); lista.forEach(x => x.uusi = false);
  }
  function uusiKuva() { suola = Math.random().toString(36).slice(2); lista = []; lahella = []; sanottu = new Set(); clearTimeout(ajastin); $('lahella')?.classList.add('hidden'); piirra(); }
  /* väärä arvaus: palauttaa etäisyyden, jotta peli tietää kertyykö huikka */
  function huti(user, name, raw, item) {
    const e = etaisyys(raw, item);
    if (e) { if (e === 'yla' && !sanottu.has(user)) { sanottu.add(user); if (name.length > 15) name = name.slice(0, 14) + '…'; lahella = [...lahella, name].slice(-9); const b = $('lahella'), n = lahella.length; // nimi kerran kuvassa, peräkkäiset samalle riville
        b.textContent = n === 1 ? `${name} on lähellä` : n === 2 ? `${lahella[0]} ja ${name} ovat lähellä` : `${name} ja ${n - 1} muuta ovat lähellä`; b.classList.remove('hidden', 'pop'); void b.offsetWidth; b.classList.add('pop'); clearTimeout(ajastin); ajastin = setTimeout(() => { b.classList.add('hidden'); lahella = []; }, 6000); }
      return e; }
    const s = naytettava(raw, item); if (!s || arpa(N(s)) < 50) return null;
    const v = lista.find(x => x.sana === s); lista = [{ sana: s, kuka: name, n: (v?.n || 0) + 1, uusi: true }, ...lista.filter(x => x !== v)].slice(0, 5); piirra(); return null;
  }
  function paljastus() { clearTimeout(ajastin); $('lahella')?.classList.add('hidden'); $('hudit')?.classList.add('hidden'); }
  return { alusta, uusiKuva, huti, paljastus, naytettava, etaisyys, muistuttaa, get lista() { return lista; }, set suola(s) { suola = s; } };
})();
if (typeof module !== 'undefined') module.exports = ZArvaukset;
