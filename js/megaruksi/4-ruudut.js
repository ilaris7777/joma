'use strict';
/* Megaruksi: 4-ruudut.js (ladataan 1–3:n jälkeen). Ruutujen kuvakkeet, uudet erikoisruudut (Magneetti, Pyörre, Siemen, Aikapommi),
   vaikutuksen näyttäminen laudan luona ja vuoron jälkeen tapahtuvat asiat (siemenet, pommit, chatin merkki, chatin tapahtuma). */
Object.assign(FX, {
  Mg: { n: 'Magneetti', f: 't', s: 'm', d: 'vetää kaukaisemman oman merkin viereen' },
  Py: { n: 'Pyörre', f: 'v', s: 'm', d: 'viereiset merkit kiertävät askeleen myötäpäivään' },
  Si: { n: 'Siemen', f: 't', s: 'm', d: 'nuolen ruutuun kasvaa oma merkki 3 vuoron päästä', dir: 1 },
  Ap: { n: 'Aikapommi', f: 'v', s: 'm', d: 'viereiset vastustajan merkit räjähtävät 3 vuoron päästä' }
});
const SIEMEN_V = 3, POMMI_V = 3, ISKU_MATKA = 4;

/* ---------- kuvakkeet (24×24, yksi väri) ---------- */
const VIIVA = 'fill="none" stroke="#C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const KUVAKE = {
  Ko: `<circle cx="12" cy="12" r="8.5" ${VIIVA}/><path d="M12 8v8" ${VIIVA}/>`,
  Ki: '<path fill="#C" d="M12 2l8.5 3v6.500c0 5.500-3.600 8.800-8.500 10.500-4.900-1.700-8.500-5-8.500-10.500V5z"/>',
  Kr: `<circle cx="12" cy="12" r="9" ${VIIVA}/><path d="M12 7v5.500l3.500 2" ${VIIVA}/>`,
  Va: `<rect x="4" y="10.500" width="16" height="11" rx="2" fill="#C"/><path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" ${VIIVA}/>`,
  Kv: '<path fill="#C" d="M2 20l3.500-10L11 4l6 3 5 13z"/>',
  To: `<path d="M3 12h11M9.500 6.500L15 12l-5.500 5.500M20.500 4v16" ${VIIVA}/>`,
  Is: '<path fill="#C" d="M14 1L4 14h6l-1.500 9L20 9h-7z"/>',
  Ha: `<path d="M12 22v-8M12 14L5 6M12 14l7-8" ${VIIVA}/><circle cx="5" cy="5" r="3" fill="#C"/><circle cx="19" cy="5" r="3" fill="#C"/>`,
  Ar: '<path fill="#C" d="M3 10V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2h-6.500v-1h-5v1zM3 12h6.500v3h5v-3H21v8H3z"/>',
  Po: `<ellipse cx="12" cy="12" rx="7" ry="9.500" ${VIIVA}/><ellipse cx="12" cy="12" rx="2.200" ry="4.500" fill="#C"/>`,
  Ba: `<path fill="#C" d="M4 7a3 3 0 0 1 4-3 4 4 0 0 1 6 0 3 3 0 0 1 2 5v12H5V9.500A3 3 0 0 1 4 7z"/><path d="M17 11h1.500a2.500 2.500 0 0 1 2.500 2.500v2a2.500 2.500 0 0 1-2.500 2.500H17" ${VIIVA}/>`,
  Ku: '<path fill="#C" fill-rule="evenodd" d="M12 2a9 9 0 0 0-9 9c0 3.300 1.700 5.700 4 7v4h10v-4c2.300-1.300 4-3.700 4-7a9 9 0 0 0-9-9zM8.500 9a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zm7 0a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600z"/>',
  Rä: '<path fill="#C" d="M12 0l2.600 6.700L21 3l-3 6.500 6 2.500-6 2.600 3 6.400-6.400-3.500L12 24l-2.600-6.500L3 21l3-6.400L0 12l6-2.500L3 3l6.400 3.700z"/>',
  Kä: `<path d="M4 9a8.500 8.500 0 0 1 15-1.500M20 15a8.500 8.500 0 0 1-15 1.500M19.500 2.500v5.500H14M4.500 21.500V16H10" ${VIIVA}/>`,
  Li: '<path fill="#C" d="M2 4l10 8-10 8zM12 4l10 8-10 8z"/>',
  Ja: '<path fill="#C" d="M12 1l3.300 7.200 7.700.900-5.700 5.300 1.500 7.700L12 18.300l-6.800 3.800 1.500-7.700L1 9.100l7.700-.900z"/>',
  Mg: '<path fill="#C" fill-rule="evenodd" d="M3 3h6v9a3 3 0 0 0 6 0V3h6v9a9 9 0 0 1-18 0zm0 4.500h6V6H3zm12 0h6V6h-6z"/>',
  Py: `<path d="M12.500 12.500a1.800 1.800 0 1 1 1.500-2.500c1.300 3-1 6-4 5.800C6.500 15.500 5 12 6 9c1.300-4 6-5.500 9.800-3.800C20 7 21.500 12 19.800 16c-1 2.500-3 4.300-5.300 5" ${VIIVA}/>`,
  Si: `<path d="M12 22v-9" ${VIIVA}/><path fill="#C" d="M12 14C12 8 8 5 1.500 5 2 11 6 14 12 14zM12 12c0-5 3.500-9 10.500-9.500C22.500 9 18.500 12 12 12z"/>`,
  Ap: `<circle cx="10.500" cy="14.500" r="8" fill="#C"/><path d="M16 8.500l2-2c1-1 2.500-.500 3-3" ${VIIVA}/>`,
  chat: '<path fill="#C" d="M3 3h18v13H11l-5.500 5.500V16H3z"/>', aarre: '<path fill="#C" d="M6 3h12l5 6-11 13L1 9z"/>'
};
{ // kuvakkeet taustakuvina: 400 ruutua piirtyy kevyesti, väri ruudun lajin mukaan
  const url = (k, c) => `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + KUVAKE[k].replaceAll('#C', c) + '</svg>')}")`;
  const vari = { v: '#ff6b7d', t: '#6db4ff', o: '#ffc94a' };
  const st = document.createElement('style');
  st.textContent = Object.keys(KUVAKE).map(k => `.mi.i-${k}{background-image:${url(k, vari[FX[k]?.f || 'o'])}}.ic.m .mi.i-${k},.ic.b .mi.i-${k}{background-image:${url(k, '#0a1024')}}`).join('');
  document.head.append(st);
}
const kuva = k => `<i class="mi i-${k}"></i>`;

/* ---------- vaikutus näkyviin: iso rivi laudan alla, osumaruudut kehystettyinä ja viiva ruudusta kohteeseen ---------- */
const SAVY = { v: 'red', t: 'blue', o: 'gold' };
function vaikutus(k, p, txt, kohteet = []) {
  const fx = FX[k], from = p ? p.cells[0] : -1, cells = kohteet.map(q => typeof q === 'number' ? q : q.cells[0]);
  S.vaik = { from, cells, f: fx ? fx.f : 'o', id: (S.vaik?.id || 0) + 1 };
  feed(`${p ? `<b class="vr">${cname(from)}</b>` : ''}${kuva(k)}<b style="color:var(--${SAVY[S.vaik.f]})">${fx ? fx.n : k === 'chat' ? 'Chat' : 'Aarre'}</b> ${txt}`);
  viivat();
}
function viivat() {
  const v = S.vaik, el = $('viiva'); if (!el) return; el.innerHTML = '';
  if (!v || v.from < 0 || !v.cells.length) return;
  const at = k => { const c = $('c' + k); return [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2]; };
  const [x, y] = at(v.from), col = `var(--${SAVY[v.f]})`;
  el.innerHTML = v.cells.filter(k => k !== v.from).map(k => { const [a, b] = at(k); return `<line x1="${x}" y1="${y}" x2="${x + (a - x) * .7}" y2="${y + (b - y) * .7}" stroke="${col}"/>`; }).join('');
}
const laske = (at, max) => Math.max(1, Math.min(max, at - S.turnNo));
/* drawBoardin lisät: laskurit (siemen, aikapommi), aarre ja osumakehys */
function ruutuLisa(p, k, cls) {
  if (S.vaik && (S.vaik.cells.includes(k) || S.vaik.from === k)) cls.push('osui', 'f' + S.vaik.f);
  if (p.cells[0] !== k) return '';
  if (p.aarre && isEmpty(p)) { cls.push('aarre'); return ''; }
  if (p.siemen && isEmpty(p)) { cls.push('siemen' + p.siemen.team); return `<div class="lask">${laske(p.siemen.at, SIEMEN_V)}</div>`; }
  if (p.pommi && p.owner) return `<div class="lask pm">${laske(p.pommi, POMMI_V)}</div>`;
  return '';
}

/* ---------- apurit ---------- */
// nuolen suunta ensin, sitten muut myötäpäivään: ruutu ei jää tyhjän päälle vain siksi, että nuolen kohta on varattu
function suuntaan(p, ok) { for (let i = 0; i < 4; i++) { const q = neighborDir(p, (p.d + i) % 4); if (q && ok(q)) return q; } return null; }
const vapaa1 = q => q.kind === 'one' && isEmpty(q) && !q.siemen;
function siirraMerkki(a, b) { for (const x of ['owner', 'shield', 'shUntil', 'pommi']) { b[x] = a[x]; a[x] = 0; } b.siemen = null; flash(b, 'fx'); }
function iskulinja(p, team, montako) { // nuolen suunnassa lähimmät vastustajan merkit
  const osui = []; let q = p;
  for (let i = 0; i < ISKU_MATKA && osui.length < montako; i++) { q = neighborDir(q, p.d); if (!q) break; if (osuu(q, team, 'square')) osui.push(q); }
  return osui;
}
const lohdutus = (team, k, p, txt, n = 1) => { gainXP(team, n); vaikutus(k, p, `${txt}, +${n} XP`); };

/* ---------- uudet ruudut ---------- */
function uusiRuutu(code, p, team, dbl) {
  if (code === 'Mg') {
    const [x, y] = [p.cells[0] % N, Math.floor(p.cells[0] / N)], et = q => Math.max(Math.abs(q.cells[0] % N - x), Math.abs(Math.floor(q.cells[0] / N) - y));
    const omat = S.pieces.filter(q => q !== p && q.kind === 'one' && q.owner === team + 1 && !neighbors(p).includes(q)).sort((a, b) => et(a) - et(b));
    const a = omat[0], b = a && neighbors(p).filter(q => vapaa1(q) && !varattu(q, team)).sort((m, n) => matka(m, a) - matka(n, a))[0];
    if (!b) return lohdutus(team, code, p, 'ei vedettävää');
    const vanha = cname(a.cells[0]); siirraMerkki(a, b); return vaikutus(code, p, `veti oman merkin ${vanha} → ${cname(b.cells[0])}`, [a, b]);
  }
  if (code === 'Py') {
    let kerrat = 0, osui = new Set();
    for (let r = 0; r < dbl; r++) {
      const [x, y] = [p.cells[0] % N, Math.floor(p.cells[0] / N)];
      const keha = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([a, b]) => pieceAt(x + a, y + b)).filter(q => q && q !== p && q.kind === 'one' && !(q.owner && protectedP(q, 'square')));
      if (!keha.some(q => q.owner)) break;
      const nyt = keha.map(q => ({ owner: q.owner, shield: q.shield, shUntil: q.shUntil, pommi: q.pommi }));
      if (keha.length < 2) break;
      keha.forEach((q, i) => { Object.assign(q, nyt[(i + keha.length - 1) % keha.length]); if (q.owner) { q.siemen = null; osui.add(q); flash(q, 'fx'); } }); kerrat++;
    }
    return kerrat ? vaikutus(code, p, 'viereiset merkit kiersivät myötäpäivään', [...osui]) : lohdutus(team, code, p, 'ei kierrettävää');
  }
  if (code === 'Si') {
    const q = suuntaan(p, q => vapaa1(q) && !varattu(q, team)); if (!q) return lohdutus(team, code, p, 'ei tilaa kasvaa');
    q.siemen = { team, at: S.turnNo + SIEMEN_V + 1 }; return vaikutus(code, p, `${cname(q.cells[0])} kasvaa omaksi ${SIEMEN_V} vuorossa`, [q]);
  }
  if (code === 'Ap') { p.pommi = S.turnNo + POMMI_V + 1; return vaikutus(code, p, `räjähtää ${POMMI_V} vuoron päästä`); }
}
const matka = (a, b) => Math.hypot(a.cells[0] % N - b.cells[0] % N, Math.floor(a.cells[0] / N) - Math.floor(b.cells[0] / N));
const varattu = (q, team) => { const r = S.reserved.get(q.id); return !!r && r.team !== team && r.until > S.turnNo; };

/* ---------- vuoron jälkeen: mitä tapahtuu itsestään. Jokainen tapahtuma odottaa hetken, että edellinen ehtii näkyä ---------- */
const HETKI = 1700;
function siemenetJaPommit() {
  const kypsa = S.pieces.filter(p => p.siemen && S.turnNo >= p.siemen.at || p.pommi && S.turnNo >= p.pommi); if (!kypsa.length) return null;
  const p = kypsa.find(q => q.siemen && isEmpty(q)) || kypsa.find(q => q.pommi && q.owner);
  if (!p) { kypsa.forEach(q => { q.siemen = null; q.pommi = 0; }); return null; }
  return () => {
    if (p.siemen && isEmpty(p)) { const t = p.siemen.team; p.siemen = null; p.owner = t + 1; flash(p, 'fx'); return vaikutus('Si', p, `kasvoi: merkki ${TEAM[t] === 'Ristit' ? 'Risteille' : 'Nollille'}`, [p]); }
    const t = p.owner - 1; p.pommi = 0; const kohde = area3(p.cells[0]).filter(q => osuu(q, t, 'square')), pois = kohde.length && mirrorBlock(t ^ 1) ? [] : kohde.filter(q => removeMark(q, t, 'square')); // peili kuluu vain, jos jokin osuisi
    flash(p, 'boom'); vaikutus('Ap', p, pois.length ? `räjähti, ${pois.length} merkki${pois.length > 1 ? 'ä' : ''} pois` : 'räjähti tyhjään', pois);
  };
}
function odottanut() { // valinnan tai tapahtuman aikana kirjoitettu siirto pelataan heti vuoron alettua
  const o = S.odottaa; S.odottaa = null; if (o && S.phase === 'play' && !S.ended && !S.choice && !S.valissa && o.u === curPlayer()) command(o.t);
}
function vuoronJalkeen(then) {
  const m = S.matchNo; S.valissa = 1;
  const ok = () => S.matchNo === m && S.phase === 'play' && !S.ended;
  let kierros = 0;
  const seuraava = () => {
    if (!ok()) return;
    const teko = kierros++ < 8 ? siemenetJaPommit() || chatinMerkki() || tapahtumaRatkeaa() : null;
    if (!teko) { S.valissa = 0; then(); return odottanut(); }
    later(() => { if (!ok()) return; teko(); drawAll(); if (!checkWin()) seuraava(); }, HETKI);
  };
  seuraava();
}
