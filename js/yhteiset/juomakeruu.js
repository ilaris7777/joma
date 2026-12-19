// Tuntemattomien juomien keruu (Ilari 2026-12-19): kun chatissa pyydetään juomaa, jota peli ei tunne (vesilasi),
// pelkkä juoman nimi lähetetään nimettömänä ntfy.sh-jonoon. GitHub Action (.github/workflows/juomakeruu.yml)
// kerää jonon tunnin välein juomapyynnot-haaraan (juomapyynnot.md / .json), josta juomat lisätään peliin.
// Yksityisyys: EI nimimerkkejä, kanavaa, käyttäjä-id:tä eikä aikaleimaa tarkemmin kuin päivä. Tekstistä, jossa on
// @-mainintoja, osoitteita, sähköposteja tai pitkiä numerosarjoja, ei lähetetä mitään. Ei avaimia selaimessa.
(function (scope) {
  'use strict';
  const TOPIC = 'joma-juomapyynnot-k7q3vx9m', URL = 'https://ntfy.sh/' + TOPIC;
  const LS_Q = 'joma_juomakeruu_jono', LS_SENT = 'joma_juomakeruu_lahetetty';
  let timer = null;
  const ok = () => typeof window !== 'undefined' && typeof fetch === 'function' && typeof localStorage !== 'undefined'
    && !/[?&]testi\b/.test(location.search || '') && /^(https?|file):$/.test(location.protocol || '');
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const peli = () => { try { return (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/, '') || 'index'; } catch { return ''; } };
  function siivoa(t) {
    t = String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/^!(?:juoma|drink)\s+/i, '').replace(/\s+/g, ' ').trim();
    if (t.length < 2 || t.length > 40) return '';
    if (/@|https?:|www\.|\.(?:com|fi|net|org|tv)\b|\d{5,}|\d[\d\s-]{7,}\d/i.test(t)) return ''; // ei henkilö- tai yhteystietoja
    return t;
  }
  function laheta() {
    timer = null;
    const q = ld(LS_Q, []); if (!q.length) return;
    const body = JSON.stringify({ v: 1, p: peli(), j: q.slice(0, 25) });
    fetch(URL, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, mode: 'cors' })
      .then(r => { if (r.ok) sv(LS_Q, ld(LS_Q, []).filter(x => !q.slice(0, 25).includes(x))); })
      .catch(() => {}); // epäonnistuu hiljaa, yritetään seuraavalla kerralla
  }
  function kirjaa(nimi) {
    if (!ok()) return;
    const t = siivoa(nimi); if (!t) return;
    const pv = new Date().toISOString().slice(0, 10), key = t.toLowerCase();
    const sent = ld(LS_SENT, {}); if (sent[key] === pv) return; // sama juoma kerran päivässä tältä koneelta
    sent[key] = pv; const ks = Object.keys(sent); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete sent[k]);
    sv(LS_SENT, sent);
    const q = ld(LS_Q, []); if (!q.includes(t) && q.length < 100) { q.push(t); sv(LS_Q, q); }
    clearTimeout(timer); timer = setTimeout(laheta, 8000); // niputus: yksi lähetys useammalle pyynnölle
  }
  scope.JomaJuomaKeruu = { kirjaa, siivoa, TOPIC };
  if (ok()) setTimeout(laheta, 15000); // edellisellä kerralla lähettämättä jääneet
})(globalThis);
