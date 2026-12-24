// Paljastustapojen vaikeus: missä kohdassa kuvan aikaa kuvantunnistin (MobileNet v2) tunnistaa kuvan, kun se avautuu kullakin tavalla.
// Vertailukohta on loitontuminen. Oikea vastaus = mallin oma arvio koko kuvasta, tunnistettu = se pysyy kolmen todennäköisimmän joukossa.
// node tyokalut/zoomikuva/vaikeus.cjs <kuvakansio> <mallikansio (model.json + painot)> <node_modules/@tensorflow> [kuvakaappausten kansio]
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const [KUVAT, MALLI, TF, ULOS] = process.argv.slice(2), ROOT = path.join(__dirname, '..', '..');
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = u.startsWith('/tf/') ? path.join(TF, u.slice(4)) : u.startsWith('/m/') ? path.join(MALLI, u.slice(3)) : u.startsWith('/k/') ? path.join(KUVAT, u.slice(3)) : path.join(ROOT, u); if (u === '/') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<body></body>'); } if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200); r.end(fs.readFileSync(p)); }).listen(0);
  await new Promise(r => srv.once('listening', r)); const b = await chromium.launch(), pg = await b.newPage(); pg.on('pageerror', e => console.log(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`); for (const u of ['tfjs/dist/tf.min.js', 'tfjs-backend-wasm/dist/tf-backend-wasm.min.js']) await pg.addScriptTag({ url: '/tf/' + u }); await pg.addScriptTag({ path: path.join(ROOT, 'js/zoomikuva/3-paljastustavat.js') });
  await pg.evaluate(async () => { tf.wasm.setWasmPaths('/tf/tfjs-backend-wasm/dist/'); await tf.setBackend('wasm'); window.M = await tf.loadGraphModel('/m/model.json'); });
  const T = ['zoomi', 'pikselit', 'laatat', 'valokeila', 'kehat'], S = Object.fromEntries(T.map(t => [t, []]));
  for (const f of fs.readdirSync(KUVAT).filter(f => /\.(png|jpe?g|webp)$/i.test(f))) {
    const r = await pg.evaluate(async ([f, T]) => {
      const im = new Image(); im.src = '/k/' + encodeURIComponent(f); await im.decode(); const ar = im.naturalWidth / im.naturalHeight, W = 640, H = Math.round(W / ar), out = {}, kuvat = {};
      const K = document.createElement('canvas'); K.width = K.height = 224; const kx = K.getContext('2d');
      const arvio = c => { kx.fillStyle = '#0a1020'; kx.fillRect(0, 0, 224, 224); kx.drawImage(c, 0, 0, 224, 224); const p = tf.tidy(() => M.predict(tf.browser.fromPixels(K).toFloat().div(255).expandDims()).dataSync()); return [...p].map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]); };
      const koko = document.createElement('canvas'); koko.width = W; koko.height = H; koko.getContext('2d').drawImage(im, 0, 0, W, H); const oikea = arvio(koko)[0], kart = ZTavat.kartta(koko, 12, 8); let paras = { i: 40 }; kart.forEach((v, i) => { const x = i % 12, y = Math.floor(i / 12); if (x > 2 && x < 9 && y > 1 && y < 6 && v > (kart[paras.i] || 0)) paras = { i }; }); const fx = (paras.i % 12 + .5) / 12, fy = (Math.floor(paras.i / 12) + .5) / 8;
      for (const t of T) {
        const kan = document.createElement('canvas'), osui = []; let muisti = null;
        if (t !== 'zoomi' && ZTavat.aloita(t, { kan, img: im, item: { cat: 'x', w: im.naturalWidth, h: im.naturalHeight }, aika: 40, w: W, h: H, siemen: [.31, .77, .52, .1] }) !== t) { out[t] = null; continue; }
        const kuvia = []; let v = kan;
        for (let q = 0; q <= 20; q++) { const aika = q / 20, p = Math.min(1, aika / .85);
          if (t === 'zoomi') { v = document.createElement('canvas'); v.width = W; v.height = H; const s = Math.pow(9, 1 - p), k = (9 - s) / 8, e = k * k * (3 - 2 * k), w = W / s, h = H / s, x = Math.max(0, Math.min(W - w, (fx + (.5 - fx) * e) * W - w / 2)), y = Math.max(0, Math.min(H - h, (fy + (.5 - fy) * e) * H - h / 2)), n = im.naturalWidth / W; v.getContext('2d').drawImage(im, x * n, y * n, w * n, h * n, 0, 0, W, H); }
          else { if (t === 'valokeila') { muisti ??= (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').fillStyle = '#0a1020'; c.getContext('2d').fillRect(0, 0, W, H); return c; })(); // katsoja muistaa viime sekuntien näkymän
              const mx = muisti.getContext('2d'); mx.globalAlpha = .35; mx.fillRect(0, 0, W, H); for (let z = 7; z >= 0; z--) { const pp = Math.max(0, Math.min(1, (aika - z * .0065) / .85)); ZTavat.piirra(pp, 0); mx.globalAlpha = 1; mx.globalCompositeOperation = 'lighten'; mx.drawImage(kan, 0, 0); mx.globalCompositeOperation = 'source-over'; } v = muisti; }
            else { ZTavat.piirra(p, aika * 40); ZTavat.piirra(p, aika * 40 + .9); } }
          osui.push(arvio(v).includes(oikea)); if (q % 2 === 0 && q > 2 && q < 18) { const s = document.createElement('canvas'); s.width = 220; s.height = Math.round(220 / ar); s.getContext('2d').drawImage(v, 0, 0, s.width, s.height); kuvia.push(s); } }
        ZTavat.lopeta(kan); let i = 20; while (i > 0 && osui[i - 1]) i--; out[t] = i / 20; kuvat[t] = kuvia;
      }
      const s = document.createElement('canvas'), hh = Math.round(220 / ar), tt = Object.keys(kuvat); s.width = 220 * 7; s.height = hh * tt.length; tt.forEach((t, j) => kuvat[t].forEach((c, i) => s.getContext('2d').drawImage(c, i * 220, j * hh))); return { out, kuva: s.toDataURL('image/jpeg', .8) };
    }, [f, T]);
    if (ULOS) { fs.mkdirSync(ULOS, { recursive: true }); fs.writeFileSync(path.join(ULOS, f.replace(/\W/g, '_') + '.jpg'), Buffer.from(r.kuva.split(',')[1], 'base64')); }
    console.log(f.padEnd(26), JSON.stringify(r.out)); for (const t of T) if (r.out[t] != null) S[t].push(r.out[t]);
  }
  const m = a => { a = [...a].sort((x, y) => x - y); return a.length ? `mediaani ${Math.round(a[a.length >> 1] * 100)} % · neljännekset ${Math.round(a[a.length >> 2] * 100)}–${Math.round(a[Math.floor(a.length * .75)] * 100)} % (${a.length} kuvaa)` : '–'; };
  for (const t of T) console.log(t.padEnd(10), m(S[t])); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
