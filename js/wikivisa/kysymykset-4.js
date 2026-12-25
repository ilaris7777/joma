/* Wiki-visa: kysymysgeneraattori, kysymykset-4.js. Faktat: data/wiki/*.js. */
  // [id, kategoria, aiheet, pankki, arvo, nimi-indeksi, qid-indeksi, kuva-indeksi, muotoilu, ero, [isoin, pienin, isompi, pienempi], kolmen teksti, kahden teksti, vuosimittari?]
  const M = [
    ['joki', 'pisin', ['Maantiede'], () => wqTop(W.joet, 60), j => j[1], 0, 5, 4, v => fmtN(v) + ' km', 1.15, ['pisin', 'lyhyin', 'pidempi', 'lyhyempi'], s => `Mikä näistä joista on ${s}?`, c => `Kumpi joki on ${c}?`],
    ['vuori', 'korkein', ['Maantiede'], () => wqTop(W.vuoret, 60), v => v[1], 0, 5, 4, v => fmtN(v) + ' m', 1.06, ['korkein', 'matalin', 'korkeampi', 'matalampi'], s => `Mikä näistä vuorista on ${s}?`, c => `Kumpi vuori on ${c}?`],
    ['rakennus', 'korkein', ['Maantiede', 'Kulttuuri', 'Historia'], () => wqTop(W.rakennukset.filter(b => b[3] > 15), 50), b => b[3], 0, 7, 4, v => fmtN(v) + ' m', 1.12, ['korkein', 'matalin', 'korkeampi', 'matalampi'], s => `Mikä näistä rakennuksista on ${s}?`, c => `Kumpi rakennus on ${c}?`],
    ['rakennus v', 'vanhin', ['Historia', 'Kulttuuri'], () => wqTop(W.rakennukset.filter(b => b[5]), 50), b => b[5], 0, 7, 4, yrF, 15, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä rakennuksista on ${s}?`, c => `Kumpi on ${c}?`, 1],
    ['järvi', 'suurin', ['Maantiede'], () => wqTop(W.jarvet, 50), j => j[1], 0, 5, 4, km2, 1.2, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä järvistä on pinta-alaltaan ${s}?`, c => `Kumpi järvi on pinta-alaltaan ${c}?`],
    ['saari', 'suurin', ['Maantiede'], () => wqTop(W.saaret, 60), j => j[1], 0, 4, -1, km2, 1.3, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä saarista on pinta-alaltaan ${s}?`, c => `Kumpi saari on pinta-alaltaan ${c}?`],
    ['maa ala', 'suurin', ['Maantiede'], () => wqTop(W.maat.filter(c => c[4] > 200), 60), c => c[4], 0, 9, -1, km2, 1.25, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä maista on pinta-alaltaan ${s}?`, c => `Kumpi maa on pinta-alaltaan ${c}?`],
    ['maa as', 'eniten', ['Maantiede'], () => wqTop(W.maat.filter(c => c[3] > 2e5), 60), c => c[3], 0, 9, -1, v => fmtN(v) + ' asukasta', 1.2, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Missä näistä maista asuu ${s} ihmisiä?`, c => `Kummassa maassa asuu ${c} ihmisiä?`],
    ['kaupunki as', 'eniten', ['Maantiede'], () => wqTop(W.kaupungit, 120), k => k[2], 0, 5, 4, v => fmtN(v) + ' asukasta', 1.15, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Missä näistä kaupungeista asuu ${s} ihmisiä?`, c => `Kummassa kaupungissa asuu ${c} ihmisiä?`],
    ['kunta as', 'eniten', ['Suomi', 'Suomen kunnat'], () => W.kunnat.slice(0, [0, 40, 90, 200][DIFF]), k => k[2], 0, 5, -1, v => fmtN(v) + ' asukasta', 1.12, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Missä näistä kunnista asuu ${s} ihmisiä?`, c => `Kummassa kunnassa asuu ${c} ihmisiä?`],
    ['kunta ala', 'suurin', ['Suomi', 'Suomen kunnat'], () => W.kunnat.slice(0, [0, 60, 120, 250][DIFF]).filter(k => k[3]), k => k[3], 0, 5, -1, km2, 1.25, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä kunnista on pinta-alaltaan ${s}?`, c => `Kumpi kunta on pinta-alaltaan ${c}?`],
    ['sjärvi', 'suurin', ['Suomi'], () => W.sjarvet.slice(0, [0, 25, 50, 110][DIFF]), j => j[1], 0, 3, -1, km2, 1.2, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä Suomen järvistä on ${s}?`, c => `Kumpi järvi on ${c}?`],
    ['eläin', 'painavin', ['Eläimet'], () => wqTop(W.elaimet.filter(e => e[7] > 0), 60), e => e[7], 0, 6, 3, kg, 1.5, ['painavin', 'kevyin', 'painavampi', 'kevyempi'], s => `Mikä näistä eläimistä on ${s}?`, c => `Kumpi eläin on ${c}?`],
    ['ihminen', 'vanhin', ['Musiikki', 'Elokuvat', 'Urheilu', 'Historia', 'Kulttuuri'], (t) => people(WQ_PF[t] || (() => true), 60).filter(p => p[1] > 1000), p => p[1], 0, 11, 4, yrF, 3, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Kuka näistä on ${s}?`, c => `Kumpi on ${c}?`, 1],
    ['elinikä', 'pisin', ['Historia', 'Kulttuuri'], (t) => people(p => p[2] && p[1] > 1000 && p[2] - p[1] > 15 && (WQ_PF[t] || (() => true))(p), 60), p => p[2] - p[1], 0, 11, 4, (v, p) => ys(p[1]) + '–' + ys(p[2]), 1.12, ['pisimpään', 'lyhimmän ajan', 'pidempään', 'lyhyemmän ajan'], s => `Kuka näistä eli ${s}?`, c => `Kumpi eli ${c}?`],
    ['elokuva', 'vanhin', ['Elokuvat'], () => films(), f => f[1], 0, 5, -1, yrF, 2, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä elokuvista on ${s}?`, c => `Kumpi elokuva on ${c}?`, 1],
    ['suomifilmi', 'vanhin', ['Suomi', 'Elokuvat'], () => wqTop(W.selokuvat, 40), f => f[1], 0, 5, -1, yrF, 3, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä kotimaisista elokuvista on ${s}?`, c => `Kumpi elokuva on ${c}?`, 1],
    ['bändi', 'vanhin', ['Musiikki'], () => wqTop(W.bandit, 60), b => b[1], 0, 5, 4, yrF, 3, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä yhtyeistä on ${s}?`, c => `Kumpi yhtye on ${c}?`, 1],
    ['suomibändi', 'vanhin', ['Suomi', 'Musiikki'], () => wqTop(W.sbandit, 50), b => b[1], 0, 4, 3, yrF, 3, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä yhtyeistä on ${s}?`, c => `Kumpi yhtye on ${c}?`, 1],
    ['albumi', 'vanhin', ['Musiikki'], () => wqTop(W.albumit, 60), a => a[2], 0, 4, -1, yrF, 3, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä albumeista on ${s}?`, c => `Kumpi albumi on ${c}?`, 1],
    ['yritys', 'vanhin', ['Tiede', 'Historia'], () => wqTop(W.yritykset.filter(y => y[1]), 60), y => y[1], 0, 5, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä yrityksistä on ${s}?`, c => `Kumpi yritys on ${c}?`, 1],
    ['suomiyritys', 'vanhin', ['Suomi', 'Suomalainen arki'], () => wqTop(W.syritykset.filter(y => y[1]), 40), y => y[1], 0, 3, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä suomalaisista yrityksistä on ${s}?`, c => `Kumpi yritys on ${c}?`, 1],
    ['seura', 'vanhin', ['Urheilu'], () => wqTop(W.seurat.filter(s => s[3]), 80), s => s[3], 0, 6, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä seuroista on ${s}?`, c => `Kumpi seura on ${c}?`, 1],
    ['kirja', 'vanhin', ['Kulttuuri', 'Kirjat'], () => wqTop(W.kirjat, 60), k => k[2], 0, 4, -1, yrF, 8, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä kirjoista on ${s}?`, c => `Kumpi kirja on ${c}?`, 1],
    ['keksintö', 'vanhin', ['Tiede', 'Historia', 'Keksinnöt'], () => wqTop(W.keksinnot.filter(k => k[2]), 60), k => k[2], 0, 4, -1, yrF, 8, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä keksittiin tai löydettiin ${s}?`, c => `Kumpi keksittiin ${c}?`, 1],
    ['alkuaine', 'vanhin', ['Tiede'], () => W.alkuaineet.filter(a => a[4] > 1500), a => a[4], 0, 5, -1, yrF, 8, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä alkuaineista löydettiin ${s}?`, c => `Kumpi alkuaine löydettiin ${c}?`, 1],
    ['tapahtuma', 'vanhin', ['Historia'], () => wqTop(W.tapahtumat.filter(t => !digits(t[0])), 60), t => t[1], 0, 4, -1, yrF, 3, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä alkoi ${s}?`, c => `Kumpi alkoi ${c}?`, 1],
    ['planeetta massa', 'painavin', ['Avaruus'], () => W.planeetat.filter(p => p[1] > 0), p => p[1], 0, 9, 6, v => sci(v) + ' kg', 2, ['massiivisin', 'kevyin', 'massiivisempi', 'kevyempi'], s => `Mikä näistä taivaankappaleista on ${s}?`, c => `Kumpi on ${c}?`],
    ['planeetta etäisyys', 'kauimpana', ['Avaruus'], () => W.planeetat.filter(p => p[8] === 'p' && p[2] > 0), p => p[2], 0, 9, 6, v => fmtN(v / 1e9) + ' milj. km', 1.3, ['kauimpana Auringosta', 'lähimpänä Aurinkoa', 'kauempana Auringosta', 'lähempänä Aurinkoa'], s => `Mikä näistä on ${s}?`, c => `Kumpi on ${c}?`],
    ['planeetta koko', 'suurin', ['Avaruus'], () => W.planeetat.filter(p => p[3] > 0), p => p[3], 0, 9, 6, v => fmtN(v / 500) + ' km (halkaisija)', 1.3, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä taivaankappaleista on halkaisijaltaan ${s}?`, c => `Kumpi on halkaisijaltaan ${c}?`],
    ['planeetta lämpö', 'kuumin', ['Avaruus'], () => W.planeetat.filter(p => p[4] > 0), p => p[4], 0, 9, 6, v => fmtN(v - 273.15) + ' °C', 1.25, ['kuumin', 'kylmin', 'kuumempi', 'kylmempi'], s => `Mikä näistä on pinnaltaan ${s}?`, c => `Kumpi on pinnaltaan ${c}?`],
    ['järvi syvyys', 'syvin', ['Maantiede'], () => wqTop(W.jarvet.filter(j => j[6] > 0), 40), j => j[6], 0, 5, 4, v => fmtN(v) + ' m', 1.3, ['syvin', 'matalin', 'syvempi', 'matalampi'], s => `Mikä näistä järvistä on ${s}?`, c => `Kumpi järvi on ${c}?`],
    ['sjärvi syvyys', 'syvin', ['Suomi', 'Suomen kunnat'], () => W.sjarvet.filter(j => j[4] > 0), j => j[4], 0, 3, -1, v => fmtN(v) + ' m', 1.25, ['syvin', 'matalin', 'syvempi', 'matalampi'], s => `Mikä näistä Suomen järvistä on ${s}?`, c => `Kumpi järvi on ${c}?`],
    ['meri syvyys', 'syvin', ['Maantiede'], () => W.meret.filter(m => m[2] > 0), m => m[2], 0, 4, -1, v => fmtN(v) + ' m', 1.3, ['syvin', 'matalin', 'syvempi', 'matalampi'], s => `Mikä näistä meristä on ${s}?`, c => `Kumpi meri on ${c}?`],
    ['meri ala', 'suurin', ['Maantiede'], () => W.meret.filter(m => m[1] > 0), m => m[1], 0, 4, -1, km2, 1.3, ['suurin', 'pienin', 'suurempi', 'pienempi'], s => `Mikä näistä meristä on pinta-alaltaan ${s}?`, c => `Kumpi meri on pinta-alaltaan ${c}?`],
    ['lipputulot', 'lipputulot', ['Elokuvat'], () => wqTop(W.elokuvat.filter(f => f[6] > 0), 60), f => f[6], 0, 5, -1, v => money(v), 1.3, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Mikä näistä elokuvista tuotti ${s} lipputuloja?`, c => `Kumpi elokuva tuotti ${c} lipputuloja?`],
    ['budjetti', 'kallein', ['Elokuvat'], () => wqTop(W.elokuvat.filter(f => f[7] > 0), 60), f => f[7], 0, 5, -1, v => money(v), 1.3, ['kallein', 'halvin', 'kalliimpi', 'halvempi'], s => `Mikä näistä elokuvista oli ${s} tehdä?`, c => `Kumpi elokuva oli ${c} tehdä?`],
    ['auto nopeus', 'nopein', ['Autot'], () => W.automallit.filter(a => a[3] > 60), a => a[3], 0, 6, 5, v => v + ' km/h', 1.08, ['nopein', 'hitain', 'nopeampi', 'hitaampi'], s => `Mikä näistä autoista on huippunopeudeltaan ${s}?`, c => `Kumpi auto on huippunopeudeltaan ${c}?`],
    ['etäisyys', 'kauimpana', ['Maantiede'], () => wqTop(W.kaupungit.filter(k => k[6]?.length && k[0] !== 'Helsinki'), 120), k => hki(k[6]), 0, 5, 4, v => fmtN(v) + ' km Helsingistä', 1.25, ['kauimpana Helsingistä', 'lähimpänä Helsinkiä', 'kauempana Helsingistä', 'lähempänä Helsinkiä'], s => `Mikä näistä kaupungeista on ${s}?`, c => `Kumpi kaupunki on ${c}?`],
    ['sulamispiste', 'kuumin', ['Tiede'], () => W.alkuaineet.filter(a => a[6] > 0), a => a[6], 0, 5, -1, v => fmtN(v - 273.15) + ' °C', 1.25, ['korkein sulamispiste', 'matalin sulamispiste', 'korkeampi sulamispiste', 'matalampi sulamispiste'], s => `Millä näistä alkuaineista on ${s}?`, c => `Kummalla on ${c}?`],
    ['kieli puhujat', 'eniten', ['Kielet'], () => W.kielet.filter(k => k[1] > 0), k => k[1], 0, 5, -1, v => (v < 1 ? 'noin ' + fmtN(Math.max(1000, Math.round(v * 1000) * 1000)) : (v < 10 ? String(Math.round(v * 10) / 10).replace('.', ',') : fmtN(v)) + ' miljoonaa') + ' puhujaa', 1.6, ['eniten', 'vähiten', 'enemmän', 'vähemmän'], s => `Mitä näistä kielistä puhuu äidinkielenään ${s} ihmisiä?`, c => `Kumpaa kieltä puhuu ${c} ihmisiä?`],
    ['automerkki', 'vanhin', ['Autot'], () => W.automerkit.filter(a => a[2]), a => a[2], 0, 7, -1, yrF, 5, ['nuorin', 'vanhin', 'nuorempi', 'vanhempi'], s => `Mikä näistä automerkeistä on ${s}?`, c => `Kumpi automerkki on ${c}?`, 1],
    ['videopeli', 'vanhin', ['Pelit'], () => W.videopelit.filter(g => g[2]), g => g[2], 0, 5, -1, yrF, 2, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä peleistä on ${s}?`, c => `Kumpi peli on ${c}?`, 1],
    ['lautapeli', 'vanhin', ['Pelit'], () => W.lautapelit.filter(g => g[1] > 1500), g => g[1], 0, -1, -1, yrF, 15, ['uusin', 'vanhin', 'uudempi', 'vanhempi'], s => `Mikä näistä peleistä on ${s}?`, c => `Kumpi peli on ${c}?`, 1],
    ['hallitsija', 'vanhin', ['Kuninkaalliset ja presidentit'], () => wqTop(W.kuninkaalliset.filter(k => k[1] > 0), 80), k => k[1], 0, 6, 5, yrF, 5, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Kuka näistä hallitsijoista syntyi ${s}?`, c => `Kumpi syntyi ${c}?`, 1],
    ['hallitsija elinikä', 'pisin', ['Kuninkaalliset ja presidentit'], () => wqTop(W.kuninkaalliset.filter(k => k[1] > 0 && k[2] && k[2] - k[1] > 15), 80), k => k[2] - k[1], 0, 6, 5, (v, k) => ys(k[1]) + '–' + ys(k[2]), 1.12, ['pisimpään', 'lyhimmän ajan', 'pidempään', 'lyhyemmän ajan'], s => `Kuka näistä hallitsijoista eli ${s}?`, c => `Kumpi eli ${c}?`],
    ['avaruuslento', 'vanhin', ['Avaruus'], () => wqTop(W.avaruuslennot, 60), m => m[1], 0, 4, -1, yrF, 3, ['viimeisenä', 'ensimmäisenä', 'myöhemmin', 'ensin'], s => `Mikä näistä avaruuslennoista laukaistiin ${s}?`, c => `Kumpi laukaistiin ${c}?`, 1],
  ];
  const sci = v => { const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(1).replace('.', ',') + ' × 10^' + e; };
  const money = v => v >= 1e9 ? (v / 1e9).toFixed(1).replace('.', ',') + ' mrd. $' : v < 1e6 ? fmtN(v) + ' $' : v < 1e7 ? (v / 1e6).toFixed(1).replace('.', ',') + ' milj. $' : fmtN(v / 1e6) + ' milj. $'; // alle miljoona ei näy "0 milj. $"
  const hki = ([la, lo]) => { const R = 6371, r = x => x * Math.PI / 180, a = r(60.17), b = r(la), dl = r(lo - 24.94); return Math.round(R * Math.acos(Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dl)))); };
  const WQ_PF = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri|säveltäjä/.test(o)), Elokuvat: p => p[8].some(o => /näyttelijä|elokuvaohjaaja/.test(o)), Urheilu: p => !!p[7], Historia: p => p[8].some(o => /poliitikko|tutkimusmatkailija|filosofi|keksijä/.test(o)), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi|säveltäjä/.test(o)) };
  function pickCmp(pool, val, n, gap, isYear) {
    for (let k = 0; k < 80; k++) {
      const p = shuf(pool).slice(0, n);
      if (p.length < n || p.some(x => !val(x))) continue;
      const v = p.map(val).sort((a, b) => a - b);
      let ok = true;
      for (let i = 1; i < n; i++) if (isYear ? v[i] - v[i - 1] < gap : v[i] / v[i - 1] < gap) ok = false;
      if (isYear && v[n - 1] - v[0] > Math.max(60, gap * 16)) ok = false; // vuodet lähekkäin, ettei vastaus ole ilmiselvä
      if (!ok || new Set(p.map(x => nz(x[0]))).size < n) continue;
      return p;
    }
    return null;
  }
  const lisaaVrt = m => {
    const [id, cat, topics, pool, val, ni, qi, ii, fmt, gap, w, t3, t2, isYear] = m;
    for (const n of [4]) add('vrt ' + id, topics, 1, (topic) => { // aina neljä (Ilari 2026-12-18), Kumpi?-muoto pois
      const p = pickCmp(pool(topic), val, n, gap, isYear); if (!p) return null;
      const big = Math.random() < .5; // kysytäänkö isointa vai pienintä
      const best = p.slice().sort((a, b) => big ? val(b) - val(a) : val(a) - val(b))[0], opts = p.map(x => x[ni]);
      const word = n >= 3 ? w[big ? 0 : 1] : w[big ? 2 : 3];
      return { cmp: cat, cmpName: CMP[cat], text: n >= 3 ? t3(word) : t2(word), sub: n === 2 ? `${opts[0]} vai ${opts[1]}?` : '', opts, correct: opts.indexOf(best[ni]), ans: best[ni],
        facts: p.map(x => [x[ni], fmt(val(x), x)]), q: best[qi], wiki: best[ni], img2: ii >= 0 ? img(best[ii]) : '' };
    });
  };
  M.forEach(lisaaVrt);
  // vanhat yhden suunnan vertailut korvautuvat yllä olevilla
  for (const t of T) if (['asukkaat eniten', 'asukkaat vähiten', 'pinta-ala suurin', 'pinta-ala pienin', 'kaupunki asukkaat', 'vuori', 'joki pisin', 'joki lyhyin', 'järvi', 'saari', 'kunta asukkaat', 'kunta pinta-ala', 'suomen järvi', 'kuka vanhin', 'vanhin elokuva', 'ensin tapahtui'].includes(t.id)) t.w = 0;

  tagNow();

  /* ===== ERIKOISKIERROKSET ===== */
  // Suosiotaisto: mistä on kirjoitettu eniten eri kielillä (Wikipedian kieliversiot)
  const POPS = [['kunnat', 0, 4, 5, 'kunnista'], ['planeetat', 0, 7, 9, 'taivaankappaleista'], ['ruoat', 0, 2, 4, 'ruoista'], ['automerkit', 0, 6, 7, 'automerkeistä'], ['videopelit', 0, 4, 5, 'peleistä'], ['kielet', 0, 4, 5, 'kielistä'], ['kuninkaalliset', 0, 4, 6, 'hallitsijoista'], ['kirjat', 0, 3, 4, 'kirjoista'], ['keksinnot', 0, 3, 4, 'keksinnöistä'], ['maat', 0, 8, 9, 'maista'], ['kaupungit', 0, 3, 5, 'kaupungeista'], ['ihmiset', 0, 9, 11, 'henkilöistä'], ['elokuvat', 0, 4, 5, 'elokuvista'], ['bandit', 0, 3, 5, 'yhtyeistä'], ['elaimet', 0, 5, 6, 'eläimistä'], ['seurat', 0, 5, 6, 'seuroista'], ['yritykset', 0, 4, 5, 'yrityksistä'], ['vuoret', 0, 3, 5, 'vuorista'], ['syritykset', 0, 2, 3, 'suomalaisista yrityksistä'], ['pelit2', 0, 4, 3, 'peleistä']];
  add('suosio', ['Sekalainen'], 0, (topic) => {
    const fit = { Maantiede: ['maat', 'kaupungit', 'vuoret'], Musiikki: ['bandit', 'ihmiset'], Elokuvat: ['elokuvat'], Urheilu: ['seurat'], Eläimet: ['elaimet'], Historia: ['ihmiset'], Tiede: ['yritykset'], Kulttuuri: ['ihmiset'], Suomi: ['ihmiset'], Avaruus: ['planeetat'], 'Ruoka ja juoma': ['ruoat'], Autot: ['automerkit'], Pelit: ['videopelit'], Kielet: ['kielet'], 'Kuninkaalliset ja presidentit': ['kuninkaalliset'], Kirjat: ['kirjat'], Keksinnöt: ['keksinnot'], 'Liput ja vaakunat': ['maat'], 'Suomen kunnat': ['kunnat'], 'Suomalainen arki': ['syritykset'], 'Pelit ja striimit': ['pelit2'] }[topic];
    const def = wqRnd(POPS.filter(p => fit ? fit.includes(p[0]) : !/syritykset|pelit2/.test(p[0])));
    // näiden kielimäärä pankissa on väärästä Wikidata-kohteesta (Tanskan kuningaskunta, Alankomaiden kuningaskunta, flaamin kieli)
    const sopii = def[0] !== 'ihmiset' ? r => !['Tanska', 'Alankomaat', 'hollanti'].includes(r[0]) : topic === 'Suomi' ? p => p[10] : topic === 'Musiikki' ? p => p[8].some(o => /laulaja|muusikko/.test(o)) : () => true;
    const pool = wqTop(W[def[0]].filter(sopii), def[0] === 'maat' ? 120 : 60); // ensin aiheen mukaan, sitten tunnetuimmat
    const p = compare(pool, x => x[def[2]], 1.18) || compare(pool, x => x[def[2]], 1.1) || compare(pool, x => x[def[2]], 1.04); /* tunnetuimpien, varsinkin maiden, erot ovat pieniä */ if (!p) return null;
    const best = p.slice().sort((a, b) => b[def[2]] - a[def[2]])[0], opts = p.map(x => x[0]);
    return { special: 'suosio', text: `Mistä näistä ${def[4]} on kirjoitettu Wikipediaan useimmalla kielellä?`, sub: 'Suosiotaisto: mikä on maailmalla tunnetuin?', opts, correct: opts.indexOf(best[0]), ans: best[0], facts: p.map(x => [x[0], x[def[2]] + ' kieltä']), q: best[def[3]], wiki: best[0] };
  });
  // ammatit vihjeisiin: vain kuvauksessakin mainitut (Jessica Alba ei ole "liikemies"), laji perään jos se ei jo näy ammatista
  const paaAmmatit = p => p[8].slice(0, Math.max(1, Math.min(2, p[12])));
  const ammattiTxt = p => { const a = paaAmmatit(p).join(', '); return a + (p[7] && !nz(a).includes(nz(p[7]).slice(0, 6)) ? ` (${p[7]})` : ''); };
  // Kuka olen? Vihjeet paljastuvat yksi kerrallaan äänestyksen aikana
  const KUKA = { Musiikki: p => p[8].some(o => /laulaja|muusikko|räppäri/.test(o)), Elokuvat: p => p[8].some(o => /näyttelijä|ohjaaja/.test(o)), Urheilu: p => !!p[7], Historia: p => p[8].some(o => /poliitikko|tutkimusmatkailija/.test(o)), Kulttuuri: p => p[8].some(o => /kirjailija|taidemaalari|filosofi|säveltäjä/.test(o)), Tiede: p => p[8].some(o => /fyysikko|kemisti|matemaatikko|keksijä|astronautti/.test(o)), Suomi: p => p[10] && p[6] === 'Suomi', Maantiede: p => p[8].some(o => /tutkimusmatkailija|astronautti|poliitikko/.test(o)),
    Keksinnöt: p => p[8].some(o => /keksijä|insinööri|fyysikko/.test(o)), Avaruus: p => p[8].some(o => /astronautti|kosmonautti|tähtitieteilijä/.test(o)), Kirjat: p => p[8].some(o => /kirjailija|runoilija/.test(o)), 'Kuninkaalliset ja presidentit': p => p[8].some(o => /poliitikko|monarkki|hallitsija/.test(o)), Autot: p => /autourheilu|ralli/.test(p[7] || ''), 'Suomalainen arki': p => p[10] && p[6] === 'Suomi' && p[1] > 1930, 'Suomen historia': p => p[10] && p[6] === 'Suomi' && p[1] < 1930 };
  add('kuka olen', ['Sekalainen'], 0, (topic) => {
    const f = KUKA[topic] || (() => true);
    const p = wqRnd(people(p => f(p) && p[6] && p[8].length && p[1] > 0, 60));
    if (!p) return null;
    const he = p[3] === 'f' ? 'Olen nainen' : p[3] === 'm' ? 'Olen mies' : 'Olen ihminen';
    const decade = Math.floor(p[1] / 10) * 10;
    const clues = [`${he}, ja synnyin ${p[1] < 1000 ? 'ennen vuotta 1000' : p[1] < 1800 ? Math.floor(p[1] / 100) * 100 + '-luvulla' : decade + '-luvulla'}.`, `Kansalaisuuteni: ${p[6]}.`, `Ammattini: ${ammattiTxt(p)}.`, p[2] ? `Kuolin vuonna ${p[2]}.` : 'Olen yhä elossa.'];
    // kukaan vaihtoehdoista ei saa sopia samoihin vihjeisiin (sama vuosikymmen, maa, ammatti ja kuolinvuosi)
    const sopii = W.ihmiset.filter(x => x !== p && x[3] === p[3] && Math.floor(x[1] / 10) === Math.floor(p[1] / 10) && x[6] === p[6] && (x[2] || 0) === (p[2] || 0)).map(x => x[0]);
    const same = W.ihmiset.filter(x => x !== p && f(x) && x[3] === p[3] && Math.abs(x[1] - p[1]) < 30 && paaAmmatit(x).some(o => paaAmmatit(p).includes(o)));
    const r = three(p[0], (same.length >= 4 ? same : W.ihmiset.filter(x => x !== p && f(x) && x[3] === p[3] && Math.abs(x[1] - p[1]) < 25)).slice(0, 80).map(x => x[0]), sopii); if (!r) return null;
    return { special: 'kuka', text: 'Kuka olen?', sub: 'Vihjeet paljastuvat yksi kerrallaan. Mitä aiemmin vastaat, sitä enemmän pisteitä.', clues, ...r, ans: p[0], fact: cap(p[5] || ''), q: p[11], wiki: p[0], img2: img(p[4]) };
  });
  const LISAVUODET = []; // [aihe, () => rivit], täytetään tiedostossa kysymykset-6.js
  // Vuosilukuarvaus: chat kirjoittaa vuoden, lähin voittaa
  add('vuosiluku', ['Sekalainen'], 0, (topic) => {
    const src = [];
    const T2 = topic && topic !== 'Sekalainen' ? topic : null;
    const want = t => !T2 || t === T2;
    if (want('Historia')) wqTop(W.tapahtumat, 50).filter(t => !digits(t[0]) && t[1] > 1000).forEach(t => src.push([`Minä vuonna tämä alkoi: ${t[0]}?`, t[1], t[0], t[4], `${t[0]}: ${ys(t[1])}${t[2] && t[2] !== t[1] ? '–' + ys(t[2]) : ''}.`]));
    if (want('Elokuvat')) films().filter(f => !digits(f[0])).forEach(f => src.push([`Minä vuonna elokuva ${elokuva(f)} sai ensi-iltansa?`, f[1], f[0], f[5], `${f[0]}: ${f[1]}.`]));
    if (want('Musiikki')) wqTop(W.bandit, 60).filter(b => b[1] > 1940).forEach(b => src.push([`Minä vuonna yhtye ${b[0]} perustettiin?`, b[1], b[0], b[5], `${b[0]} perustettiin ${b[1]}.`]));
    if (want('Tiede') || want('Historia')) wqTop(W.yritykset, 60).filter(c => c[1] && c[1] > 1700 && !hasYearIn(c[0], c[1])).forEach(c => src.push([`Minä vuonna ${c[0]} perustettiin?`, c[1], c[0], c[5], `${c[0]} perustettiin ${c[1]}.`]));
    if (want('Suomi')) W.syritykset.slice(0, 50).filter(c => !hasYearIn(c[0], c[1])).forEach(c => src.push([`Minä vuonna ${c[0]} perustettiin?`, c[1], c[0], c[3], `${c[0]} perustettiin ${c[1]}.`]));
    if (want('Urheilu')) W.olympialaiset.filter(o => W.olympialaiset.filter(x => x[2] === o[2] && x[1] === o[1]).length === 1).forEach(o => src.push([`Minä vuonna ${o[2]} isännöi ${o[1] === 'k' ? 'kesäolympialaisia' : 'talviolympialaisia'}?`, o[0], o[2], '', `${o[2]}: ${o[0]}.`]));
    if (want('Tiede')) ELS().filter(e => e[4] > 1600).forEach(e => src.push([`Minä vuonna alkuaine ${e[0]} löydettiin?`, e[4], e[0], e[5], `${cap(e[0])} löydettiin ${e[4]}.`]));
    if (want('Kulttuuri')) wqTop(W.kirjat, 60).filter(b => b[2] > 1500 && !digits(b[0])).forEach(b => src.push([`Minä vuonna ilmestyi teos ${b[0]} (${b[1]})?`, b[2], b[0], b[4], `${b[0]} ilmestyi ${b[2]}.`]));
    if (want('Avaruus')) wqTop(W.avaruuslennot, 60).forEach(m => src.push([`Minä vuonna avaruuslento ${m[0]} laukaistiin?`, m[1], m[0], m[4], `${m[0]} laukaistiin ${m[1]}.`]));
    if (want('Keksinnöt')) wqTop(W.keksinnot.filter(k => k[2] > 1400 && !digits(k[0])), 60).forEach(k => src.push([`Minä vuonna keksittiin tai löydettiin: ${k[0]}?`, k[2], k[0], k[4], `${cap(k[0])}: ${k[1]}, ${k[2]}.`]));
    if (want('Pelit')) W.videopelit.filter(g => g[2] && !hasYearIn(g[0], g[2])).forEach(g => src.push([`Minä vuonna peli ${g[0]} julkaistiin?`, g[2], g[0], g[5], `${g[0]} julkaistiin ${g[2]}.`]));
    if (want('Kirjat')) wqTop(W.kirjat, 60).filter(b => b[2] > 1500 && !digits(b[0])).forEach(b => src.push([`Minä vuonna ilmestyi teos ${b[0]} (${b[1]})?`, b[2], b[0], b[4], `${b[0]} ilmestyi ${b[2]}.`]));
    if (want('Euroviisut')) W.euroviisut.filter(e => e[0] >= 1960).forEach(e => src.push([`Minä vuonna ${e[2]} voitti Euroviisut (${e[1]}, ${e[3]})?`, e[0], e[1], '', `${e[1]}: ${e[2]} (${e[3]}) voitti ${e[0]}.`]));
    if (want('Kuninkaalliset ja presidentit')) wqTop(W.kuninkaalliset.filter(k => k[1] > 1000), 60).forEach(k => src.push([`Minä vuonna ${k[0]} syntyi?`, k[1], k[0], k[6], `${k[0]} syntyi ${k[1]}.`]));
    if (want('Autot')) W.automerkit.filter(a => a[2] && !hasYearIn(a[0], a[2])).forEach(a => src.push([`Minä vuonna automerkki ${a[0]} perustettiin?`, a[2], a[0], a[7], `${a[0]} perustettiin ${a[2]}.`]));
    for (const [t, f] of LISAVUODET) if (want(t)) src.push(...f());
    if (!src.length || T2 === 'Maantiede' || T2 === 'Eläimet') wqTop(W.tapahtumat, 50).filter(t => !digits(t[0]) && t[1] > 1500).forEach(t => src.push([`Minä vuonna tämä alkoi: ${t[0]}?`, t[1], t[0], t[4], `${t[0]}: ${t[1]}.`]));
    const s = wqRnd(src); if (!s) return null;
    const tol = s[1] >= 1900 ? 3 : s[1] >= 1700 ? 10 : 25;
    return { special: 'vuosi', text: s[0], sub: `Kirjoita vuosiluku chattiin. Lähin voittaa, yli ${tol} vuotta pieleen mennyt kerää huikan.`, opts: [], correct: -1, y: s[1], tol, ans: String(s[1]), fact: s[4], q: s[3], wiki: s[2] };
  }, 'year');
