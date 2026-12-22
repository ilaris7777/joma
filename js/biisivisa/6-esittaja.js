// Esittäjämoodi (Ilari 2026-12-19): arvataan vain esittäjä. Neljä esittäjää A–D, kolme harhautusta.
// Lähteet: ESITTAJAT (käsin kirjoitetut ovelat: samalta kuulostavat, saman skenen ja aikakauden,
// sooloura/yhtye, "~" = nimeltään sekoittuva), biisin omat x-harhautusten artistit ja saman genren aikalaiset.
// Rakenne ei saa paljastaa oikeaa: nimeltään sekoittuvia pareja tehdään myös pelkistä harhautuksista,
// joten "kaksi samannäköistä nimeä = toinen niistä" ei toimi.
const artSplit = a => String(a).split(/\s*(?:&|\/\\|,| and | ja | ft\. | feat\. | x | vs\.? )\s*/i).map(nz).filter(Boolean);
function artistDecoys(s) {
  const E = globalThis.ESITTAJAT || {}, True = mainA(s.a), A = nz(True), toks = new Set(artSplit(True));
  const fiS = !!s.fi;
  const ok = (a, have) => { const k = nz(a); if (!k || k === A || have.some(h => nz(h) === k)) return false;
    if (artSplit(a).some(t => toks.has(t))) return false; // ei "Excision" kun oikea on "Excision & Datsik"
    return !have.some(h => artSplit(h).some(t => artSplit(a).includes(t))); };
  const hand = (E[True] || []).filter(d => !d.startsWith('~')), alike = (E[True] || []).filter(d => d.startsWith('~')).map(d => d.slice(1));
  const XW = { sw: 1.6, ft: 1.4, nm: 1.3, sd: 1.2, ex: 1.2, ka: 1.2, ra: .9, pr: .8, rm: .8 }; // esittäjäkysymykseen sopivat biisikohtaiset tavat
  const xw = new Map(); for (const [c, a] of s.x || []) if (XW[c] && nz(a) !== A) xw.set(a, Math.max(xw.get(a) || 0, XW[c]));
  const xa = [...xw.keys()];
  const era = o => !s.y || !o.y || Math.abs(o.y - s.y) <= 7;
  const peers = [...new Set(SONGS.filter(o => o.g === s.g && !!o.fi === fiS && era(o)).map(o => mainA(o.a)))];
  const out = [];
  const add = a => { if (out.length < 3 && a && ok(a, out)) { out.push(a); return true; } return false; };
  const r = Math.random();
  if (alike.length && r < .27) add(shuffle(alike)[0]); // oikean nimen kaltainen nimi
  else if (r < .57) { // ansa: kaksi toisiinsa sekoittuvaa harhautusta (oikea ei ole niistä kumpikaan)
    for (const d of shuffle([...hand, ...xa])) { const al = (E[d] || []).filter(x => x.startsWith('~')).map(x => x.slice(1)).filter(x => ok(x, [d]));
      if (al.length && ok(d, out)) { add(d); add(shuffle(al)[0]); break; } }
  }
  const pool = [...hand.map(a => [a, 1.4]), ...xa.map(a => [a, xw.get(a)]), ...shuffle(peers).slice(0, 10).map(a => [a, .3])];
  for (let tries = 0; out.length < 3 && tries < 60; tries++) { const p = wpick(pool, ([a]) => ok(a, out) ? pool.find(q => q[0] === a)[1] : 0); if (!p) break; add(p[0]); }
  for (const a of shuffle(peers)) if (out.length < 3) add(a);
  for (const o of shuffle(SONGS)) if (out.length < 3 && !o.n && !!o.fi === fiS) add(mainA(o.a));
  return out;
}
