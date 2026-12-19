// Kerää ntfy.sh-jonosta pelien lähettämät tuntemattomat juomapyynnöt (js/yhteiset/juomakeruu.js) ja päivittää
// yhteenvedon kansioon <kohde> (juomapyynnot.json + juomapyynnot.md). Ajetaan GitHub Actionsissa (juomakeruu.yml).
// Käyttö: node tyokalut/juomakeruu.cjs <kohdekansio> [--testi <juoma>]
// Vain juomien nimet, ei nimimerkkejä tai kanavia. Juomat, jotka peli nyt jo tunnistaa, siirtyvät "jo lisätty" -listaan.
const fs = require('fs'), path = require('path');
const lataa = require('./lataa.cjs');
lataa.sivu('biisivisa.html', /yhteiset\/juomat|juomakeruu/);
const BiisiSeats = lataa.arvo('BiisiSeats'), Keruu = lataa.arvo('JomaJuomaKeruu');
const kohde = process.argv[2] || 'juomapyynnot', ti = process.argv.indexOf('--testi'), testi = ti > 0 ? process.argv[ti + 1] : '';
const URL = 'https://ntfy.sh/' + Keruu.TOPIC;
const JS = path.join(kohde, 'juomapyynnot.json'), MD = path.join(kohde, 'juomapyynnot.md');

(async () => {
  fs.mkdirSync(kohde, { recursive: true });
  let st = { juomat: {}, nahdyt: [] };
  try { st = { ...st, ...JSON.parse(fs.readFileSync(JS, 'utf8')) }; } catch {}
  if (testi) {
    const r = await fetch(URL, { method: 'POST', body: JSON.stringify({ v: 1, p: 'testi', j: [testi] }) });
    console.log('Testiviesti lähetetty:', r.status);
    await new Promise(ok => setTimeout(ok, 6000)); // ntfy.sh kirjoittaa välimuistiin viiveellä
  }
  const res = await fetch(URL + '/json?poll=1&since=all');
  if (!res.ok) throw new Error('ntfy ' + res.status);
  const rivit = (await res.text()).split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(m => m && m.event === 'message');
  const nahdyt = new Set(st.nahdyt); let uudet = 0, testiOk = false;
  for (const m of rivit) {
    let o; try { o = JSON.parse(m.message); } catch { continue; }
    if (!o || o.v !== 1 || !Array.isArray(o.j)) continue;
    const peli = String(o.p || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 20) || '?';
    if (peli === 'testi') { if (o.j.includes(testi)) testiOk = true; continue; }
    if (nahdyt.has(m.id)) continue;
    nahdyt.add(m.id); uudet++;
    const pv = new Date(m.time * 1000).toISOString().slice(0, 10);
    for (const raw of o.j.slice(0, 25)) {
      const t = Keruu.siivoa(raw); if (!t) continue;
      const k = t.toLowerCase(), e = st.juomat[k] || (st.juomat[k] = { nimi: t, kpl: 0, eka: pv, viim: pv, pelit: {} });
      e.kpl++; e.viim = pv > e.viim ? pv : e.viim; e.pelit[peli] = (e.pelit[peli] || 0) + 1;
    }
  }
  st.nahdyt = [...nahdyt].slice(-2000);
  const kaikki = Object.values(st.juomat).map(e => { const m = BiisiSeats.matchDrink(e.nimi); return { ...e, tunnettu: m.reason === 'fallback' ? '' : m.label || m.name }; })
    .sort((a, b) => b.kpl - a.kpl || b.viim.localeCompare(a.viim));
  const puuttuu = kaikki.filter(e => !e.tunnettu), lisatty = kaikki.filter(e => e.tunnettu);
  const md = ['# Pyydetyt juomat, joita peli ei tunne', '',
    'Kerätty automaattisesti pelien `!juoma`-komennoista (vain juoman nimi, ei nimimerkkejä). Päivittyy tunnin välein.', '',
    `Puuttuvia: **${puuttuu.length}**`, '', '| Juoma | Pyyntöjä | Pelit | Ensimmäinen | Viimeisin |', '|---|---:|---|---|---|',
    ...puuttuu.map(e => `| ${e.nimi.replace(/\|/g, '/')} | ${e.kpl} | ${Object.keys(e.pelit).join(', ')} | ${e.eka} | ${e.viim} |`), '',
    '## Jo tunnistetut (peli osaa nämä nyt)', '', ...lisatty.map(e => `- ${e.nimi} → ${e.tunnettu} (${e.kpl})`), ''].join('\n');
  const ennen = fs.existsSync(JS) ? fs.readFileSync(JS, 'utf8') : '';
  const uusi = JSON.stringify({ juomat: st.juomat, nahdyt: st.nahdyt }, null, 1);
  if (uusi !== ennen) { fs.writeFileSync(JS, uusi); fs.writeFileSync(MD, md); }
  else if (!fs.existsSync(MD)) fs.writeFileSync(MD, md);
  console.log(`Viestejä jonossa ${rivit.length}, uusia ${uudet}, puuttuvia juomia ${puuttuu.length}, jo tunnistettuja ${lisatty.length}`);
  if (testi && !testiOk) { console.error('Testiviestiä ei löytynyt jonosta!'); process.exit(1); }
  if (testi) console.log('Testi OK: viesti kulki pelistä jonoon ja keruuseen.');
})().catch(e => { console.error(e); process.exit(1); });
