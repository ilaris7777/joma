/* Joma: !valitus → kaksintaistelu juontajaa vastaan (Ilari 2026-12-18), kaikissa peleissä.
   Katsoja kirjoittaa !valitus. Kun valittajia on yli puolet pelaajista (= eri katsojat, jotka ovat kirjoittaneet chattiin viimeisen 10 min aikana,
   juontajaa ei lasketa), chat haastaa juontajan kaksintaisteluun. Valittajista arvotaan haastaja. Juontaja aloittaa kaksintaistelun napista,
   kun peli sen sallii (tai siirtää sen myöhemmäksi). Numerokisa: ruudulle tulee arvauskysymys (data/kaksintaistelu.js) tai päässälasku,
   molemmat vastaavat chattiin pelkällä numerolla, lähempänä oikeaa voittaa,
   häviäjä juo (tasapeli: molemmat juovat). Valitukset vanhenevat 5 min:ssa, kaksintaistelun jälkeen 3 min tauko.
   Kaksintaistelun vastausaikana haastajan ja juontajan numeroviestit eivät mene peliin. Testit: JomaDuel.chat(kanava, käyttäjä, nimi, teksti). */
(() => {
  const PLAY_WIN = 10 * 60e3, COMP_TTL = 5 * 60e3, COOL = 3 * 60e3, ANSWER_S = 30, READY_S = 30;
  const S = { ch: '', seen: new Map(), comp: new Map(), cool: 0, phase: '', d: null, timer: 0, tick: 0 };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  const QS = [
    () => { const a = R(13, 49), b = R(12, 39); return { q: `${a} × ${b}`, a: a * b }; },
    () => { const a = R(120, 890), b = R(120, 890), c = R(120, 890); return { q: `${a} + ${b} + ${c}`, a: a + b + c }; },
    () => { const p = pick([15, 35, 45, 65, 75, 85]), n = R(8, 60) * 20; return { q: `${p} % luvusta ${n}`, a: p * n / 100 }; },
    () => { const a = R(14, 39); return { q: `${a}²`, a: a * a }; },
    () => { const a = R(12, 29), b = R(11, 19), c = R(40, 300); return { q: `${a} × ${b} − ${c}`, a: a * b - c }; },
    () => { const a = R(1200, 4800), b = R(300, 1100); return { q: `${a} − ${b}`, a: a - b }; },
  ];

  // Noin kolme neljästä on arvauskysymyksiä: niissä taskulaskin ei auta. Sama kysymys palaa vasta, kun kaikki on käyty läpi (myös eri iltoina).
  const TIETO = globalThis.KAKSINTAISTELU || [], KAYTETYT = 'joma_kaksintaistelu';
  function uusiKysymys() {
    if (!TIETO.length || Math.random() < .25) return pick(QS)();
    let ed = []; try { ed = JSON.parse(localStorage.getItem(KAYTETYT)) || []; } catch {}
    if (!Array.isArray(ed)) ed = [];
    let vapaat = TIETO.filter(k => !ed.includes(k[0])); if (!vapaat.length) { ed = []; vapaat = TIETO; }
    const [q, a, y] = pick(vapaat); try { localStorage.setItem(KAYTETYT, JSON.stringify([...ed, q])); } catch {}
    return { q, a, tieto: true, vuosi: y === 'vuosi', y: y === 'vuosi' ? '' : y };
  }
  const luku = (v, q, yks) => (q.vuosi ? String(v) : fmt(v)) + (yks && q.y ? ' ' + q.y : ''); // vuosiluku ilman tuhaterotinta

  const css = `
#jdChip{position:fixed;top:7px;left:50%;transform:translateX(-50%);z-index:2147483001;display:none;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;
  background:rgba(40,8,14,.88);border:1px solid #ff4d6d;color:#ffe9ee;font:800 14px/1.1 var(--font);box-shadow:0 6px 24px rgba(255,40,80,.35);backdrop-filter:blur(8px);cursor:default;user-select:none}
#jdChip.on{display:inline-flex}#jdChip.cmp .lng,#jdChip.cmp2 .lng2{display:none}#jdChip b{color:#fff;font-size:16px}#jdChip .bar{width:90px;height:7px;border-radius:9px;background:rgba(255,255,255,.15);overflow:hidden}
#jdChip .bar i{display:block;height:100%;background:linear-gradient(90deg,#ff9a3c,#ff2d55);transition:width .4s}
#jdChip.wait{cursor:pointer;background:#ff2d55;color:#fff;animation:jdPulse 1.2s infinite}
@keyframes jdPulse{50%{box-shadow:0 0 0 6px rgba(255,45,85,.25),0 6px 24px rgba(255,40,80,.5)}}
#jdOv{position:fixed;inset:var(--jbh,0px) 0 0;z-index:2147483100;display:none;place-items:center;background:radial-gradient(ellipse at 50% 40%,rgba(80,6,20,.985),rgba(4,4,10,.995));backdrop-filter:blur(10px);color:#fff;font-family:var(--font);text-align:center;padding:4vh 4vw;box-sizing:border-box}
#jdOv.on{display:grid}#jdOv *{box-sizing:border-box}
#jdOv .k{font:900 clamp(14px,1.6vw,20px)/1 var(--fd);letter-spacing:.28em;color:#ff7a90;text-transform:uppercase}
#jdOv h2{margin:.25em 0 .2em;font:900 clamp(36px,6.4vw,92px)/1 var(--fd);letter-spacing:.005em;text-shadow:0 0 30px rgba(255,45,85,.6)}
#jdOv p{margin:.4em auto;max-width:900px;font-size:clamp(16px,1.7vw,23px);line-height:1.4;color:#ffdce3}
#jdOv .vs{display:flex;align-items:stretch;justify-content:center;gap:clamp(12px,3vw,48px);margin:3vh 0}
#jdOv .pl{min-width:min(36vw,380px);padding:2.4vh 2vw;border-radius:22px;background:rgba(255,255,255,.06);border:2px solid rgba(255,255,255,.14);transition:all .35s}
#jdOv .pl .r{font-size:clamp(12px,1.2vw,16px);font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#ff9fb0}
#jdOv .pl .n{margin-top:.25em;font:900 clamp(24px,3.4vw,48px)/1.05 var(--font);word-break:break-word}
#jdOv .pl .s{margin-top:.5em;font-size:clamp(16px,1.8vw,24px);font-weight:700;color:#cfd6e6;min-height:1.3em}
#jdOv .pl.ok{border-color:#3dff9a;background:rgba(61,255,154,.08)}#jdOv .pl.ok .s{color:#3dff9a}
#jdOv .pl.win{border-color:#3dff9a;background:rgba(61,255,154,.14);transform:scale(1.04)}
#jdOv .pl.lose{border-color:#ff2d55;background:rgba(255,45,85,.16)}
#jdOv .pl .dr{display:none;margin-top:.35em;font:900 clamp(26px,3.6vw,52px)/1 var(--fd);color:#ff2d55;animation:jdPulse2 .9s infinite}
#jdOv .pl.lose .dr{display:block}@keyframes jdPulse2{50%{transform:scale(1.1)}}
#jdOv .x{align-self:center;font:900 clamp(30px,4vw,60px)/1 var(--fd);color:#ff2d55}
#jdOv .q{margin:1vh 0;font:900 clamp(52px,9vw,140px)/1 var(--fd);letter-spacing:.005em;color:#fff;text-shadow:0 0 40px rgba(255,140,160,.5)}
#jdOv .q.tieto{margin:1vh auto;max-width:1100px;font-size:clamp(34px,5vw,80px);line-height:1.05;text-wrap:balance}
#jdOv .how{display:inline-block;margin-top:.6em;padding:.55em 1.1em;border-radius:14px;background:rgba(255,255,255,.08);border:1px dashed rgba(255,255,255,.35);font-size:clamp(15px,1.6vw,22px);font-weight:700}
#jdOv .how code{font:900 1.1em ui-monospace,Consolas,monospace;color:#ffcf4a}
#jdOv .tm{width:min(70vw,700px);height:12px;margin:2vh auto 0;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden}
#jdOv .tm i{display:block;height:100%;background:linear-gradient(90deg,#ffcf4a,#ff2d55);transform-origin:left}
#jdOv .sec{margin-top:.5em;font:900 clamp(20px,2.4vw,32px)/1 var(--fd);color:#ffcf4a}
#jdOv .btns{display:flex;gap:12px;justify-content:center;margin-top:3vh;flex-wrap:wrap}
#jdOv button{all:unset;cursor:pointer;padding:14px 28px;border-radius:999px;font:900 clamp(16px,1.6vw,21px)/1 var(--font);background:#ff2d55;color:#fff;box-shadow:0 8px 30px rgba(255,45,85,.45)}
#jdOv button.sec2{background:rgba(255,255,255,.1);box-shadow:none;border:1px solid rgba(255,255,255,.3)}
#jdOv button:hover,#jdOv button:focus-visible{filter:brightness(1.15);outline:2px solid #fff;outline-offset:3px}
#jdOv .roll{display:inline-block;min-width:8ch;padding:.1em .4em;border-radius:12px;background:rgba(255,255,255,.08);color:#ffcf4a}
#jdOv .ans{font:900 clamp(22px,2.6vw,36px)/1.1 var(--font);color:#fff}`;

  let chip, ov;
  function mount() {
    if (chip) return;
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    chip = document.createElement('div'); chip.id = 'jdChip'; chip.setAttribute('role', 'status');
    ov = document.createElement('div'); ov.id = 'jdOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Kaksintaistelu');
    document.body.append(chip, ov);
    chip.addEventListener('click', () => { if (S.phase !== 'later') return; if (!estetty()) showReady(); else if (!S.d.odota) { S.d.odota = true; drawChip(); } }); // kierros kesken: aukeaa itsestään, kun peli sallii
    ov.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b) act(b.dataset.a); });
    addEventListener('keydown', e => {
      if (!ov.classList.contains('on') || e.target.closest?.('input,textarea,select,#jomaLog')) return;
      // kaksintaistelu on ruudun päällä: pelin pikanäppäimet (välilyönti, Enter, 1–4, A–D) eivät saa mennä taustalla olevaan peliin
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
        const b = document.activeElement?.closest?.('#jdOv button[data-a]');
        act(b ? b.dataset.a : S.phase === 'ready' ? 'start' : S.phase === 'res' ? 'close' : ''); }
      else if (e.key === 'Escape' && S.phase === 'ready') { e.preventDefault(); e.stopPropagation(); act('later'); }
      else if (e.key === 'Escape' && S.phase === 'res') { e.preventDefault(); e.stopPropagation(); act('close'); }
      else if (e.key !== 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d+$/.test(e.key)) e.stopPropagation();
    }, true);
  }
  const now = () => Date.now();
  function players() {
    const t = now();
    for (const [u, v] of S.seen) if (t - v.t > PLAY_WIN) S.seen.delete(u);
    for (const [u, v] of S.comp) if (t - v.t > COMP_TTL) S.comp.delete(u);
    return Math.max(S.seen.size, S.comp.size);
  }
  const need = () => Math.max(2, Math.floor(players() / 2) + 1); // yli 50 %, kuitenkin vähintään kaksi valittajaa
  function drawChip() {
    if (!chip) mount();
    if (S.phase === 'later' && S.d.odota) { chip.className = 'on'; chip.innerHTML = `⚔️ <span class="lng">Kaksintaistelu alkaa kohta: </span><b>${esc(S.d.name)}</b> vs juontaja`; return place(); }
    if (S.phase === 'later') { chip.className = 'on wait'; chip.innerHTML = `⚔️ <span class="lng">Kaksintaistelu odottaa: </span><b>${esc(S.d.name)}</b><span class="lng2"> vs juontaja</span> · <span class="lng">klikkaa ja </span>aloita`; return place(); }
    const n = S.comp.size;
    if (S.phase || !n) { chip.className = ''; return place(); }
    const p = players(), k = need();
    chip.className = 'on';
    chip.innerHTML = `⚔️ <span>!valitus</span> <b>${n} / ${k}</b> <span class="bar"><i style="width:${Math.min(100, n / k * 100)}%"></i></span> <span class="lng" style="opacity:.8;font-weight:700">${p < 3 ? 'kaksi valittajaa' : `yli puolet ${p} pelaajasta`} → kaksintaistelu juontajaa vastaan</span>`;
    place();
  }
  // siru yläpalkin (#jbar) tyhjään keskikohtaan, ettei se peitä pelin otsikoita; kapealla ruudulla lyhyt muoto, muuten palkin alle
  function place() {
    if (!chip) return;
    chip.classList.remove('cmp', 'cmp2'); chip.style.left = chip.style.top = '';
    const sp = document.querySelector('#jbar .jb-sp'), bar = document.getElementById('jbar');
    if (!sp || !bar || !chip.classList.contains('on')) return;
    for (const k of [0, 1, 2]) {
      chip.classList.toggle('cmp', k > 0); chip.classList.toggle('cmp2', k > 1);
      const r = sp.getBoundingClientRect(), b = bar.getBoundingClientRect(), w = chip.offsetWidth, h = chip.offsetHeight;
      if (r.width >= w + 16 && h <= b.height) { chip.style.left = (r.left + r.width / 2) + 'px'; chip.style.top = (b.top + (b.height - h) / 2) + 'px'; return; }
    }
    chip.classList.remove('cmp', 'cmp2');
  }
  function reset(ch) { clearInterval(S.tick); clearTimeout(S.timer); Object.assign(S, { ch, seen: new Map(), comp: new Map(), cool: 0, phase: '', d: null }); if (ov) ov.classList.remove('on'); drawChip(); }

  function trigger() {
    const list = [...S.comp.entries()].map(([u, v]) => ({ u, name: v.name }));
    const c = pick(list), q = uusiKysymys();
    S.d = { u: c.u, name: c.name, list, p: players(), q, host: null, chal: null };
    S.comp.clear();
    if (!estetty()) return showReady(true);
    S.phase = 'later'; S.d.odota = true; drawChip(); // kierros kesken: kaksintaistelu avautuu heti, kun peli sallii sen
  }
  const estetty = () => { try { return !!window.JomaDuel.esta?.(); } catch { return false; } }; // peli voi asettaa: JomaDuel.esta = () => kierros kesken
  setInterval(() => { if (S.phase === 'later' && S.d?.odota && !estetty()) showReady(true); }, 300);
  function showReady(roll) {
    if (!ov) mount();
    S.phase = 'ready'; S.d.odota = false; drawChip();
    const d = S.d;
    ov.innerHTML = `<div><div class="k">Valitus hyväksytty · ${d.list.length} / ${d.p} pelaajaa valitti</div>
      <h2>Chat haastaa juontajan!</h2>
      <p>Haastaja arvotaan valittajista: <span class="roll" id="jdRoll">${roll ? '…' : esc(d.name)}</span></p>
      <div class="vs"><div class="pl"><div class="r">Haastaja</div><div class="n" id="jdCh">${roll ? '?' : esc(d.name)}</div></div><div class="x">VS</div><div class="pl"><div class="r">Juontaja</div><div class="n">${esc(S.ch)}</div></div></div>
      <p><b>Numerokisa:</b> haastaja ja juontaja vastaavat chattiin pelkällä numerolla, ${ANSWER_S} s aikaa. Lähempänä oikeaa voittaa. <b>Häviäjä juo!</b></p>
      <div class="btns"><button data-a="start">Aloita kaksintaistelu</button><button data-a="later" class="sec2">Myöhemmin</button></div></div>`;
    ov.classList.add('on');
    if (roll && d.list.length > 1) {
      let i = 0; const el = ov.querySelector('#jdRoll'), t0 = now();
      const spin = () => { if (S.phase !== 'ready' || S.d !== d) return; const dt = now() - t0;
        if (dt > 2200) { el.textContent = d.name; ov.querySelector('#jdCh').textContent = d.name; return; }
        el.textContent = d.list[i++ % d.list.length].name; setTimeout(spin, 60 + dt / 18); };
      spin();
    } else if (roll) { ov.querySelector('#jdRoll').textContent = d.name; ov.querySelector('#jdCh').textContent = d.name; }
    setTimeout(() => ov.querySelector('button[data-a=start]')?.focus(), 50);
    clearTimeout(S.timer); S.timer = setTimeout(() => { if (S.d === d) act('later'); }, READY_S * 1000); // juontaja ei paikalla: peli ei jää odottamaan, kaksintaistelun voi aloittaa yläpalkista
  }
  function act(a) {
    if (a === 'start' && S.phase === 'ready') startQ();
    else if (a === 'later' && S.phase === 'ready') { clearTimeout(S.timer); S.phase = 'later'; ov.classList.remove('on'); drawChip(); }
    else if (a === 'close' && S.phase === 'res') { clearTimeout(S.timer); S.phase = ''; S.d = null; ov.classList.remove('on'); drawChip(); }
  }
  function startQ() {
    clearTimeout(S.timer); const d = S.d; S.phase = 'q'; d.t0 = now(); d.end = d.t0 + ANSWER_S * 1000; d.viive = (window.JomaPisteet?.viive() || 0) * 1000; d.vara = (window.JomaPisteet?.vara(d.viive / 1000) || 0) * 1000; drawChip();
    ov.innerHTML = `<div><div class="k">Kaksintaistelu · ${d.q.tieto ? 'arvaa luku' : 'laske päässä'}</div>
      <div class="q${d.q.tieto ? ' tieto' : ''}">${esc(d.q.q)}${d.q.tieto ? '' : ' = ?'}</div>
      <div class="how">Vastaa chattiin pelkällä numerolla, esim. <code>123</code> · vain ensimmäinen vastaus lasketaan</div>
      <div class="tm"><i id="jdBar"></i></div><div class="sec" id="jdSec">${ANSWER_S}</div>
      <div class="vs"><div class="pl" id="jdPc"><div class="r">Haastaja</div><div class="n">${esc(d.name)}</div><div class="s">odottaa vastausta…</div></div><div class="x">VS</div>
      <div class="pl" id="jdPh"><div class="r">Juontaja</div><div class="n">${esc(S.ch)}</div><div class="s">odottaa vastausta…</div></div></div></div>`;
    ov.classList.add('on');
    const bar = ov.querySelector('#jdBar'), sec = ov.querySelector('#jdSec');
    clearInterval(S.tick);
    S.tick = setInterval(() => {
      const left = Math.max(0, d.end - now());
      bar.style.transform = `scaleX(${left / (ANSWER_S * 1000)})`; { const t = left ? String(Math.ceil(left / 1000)) : 'Odotetaan haastajaa…'; if (sec.textContent !== t) sec.textContent = t; }
      if (!left && (d.chal != null || now() >= d.end + d.vara)) finish(); // haastaja näkee laskun viiveellä: häntä odotetaan sen verran
    }, 100);
  }
  function answered(who) { const el = ov.querySelector(who === 'host' ? '#jdPh' : '#jdPc'); if (el) { el.classList.add('ok'); el.querySelector('.s').textContent = '✓ vastasi'; } }
  function finish() {
    clearInterval(S.tick); if (S.phase !== 'q') return;
    const d = S.d, A = d.q.a; S.phase = 'res'; S.cool = now() + COOL;
    const dist = v => v == null ? Infinity : Math.abs(v - A), dh = dist(d.host), dc = dist(d.chal);
    const hostLoses = dh >= dc, chalLoses = dc >= dh; // tasan: molemmat juovat
    const line = (v, dd) => v == null ? 'ei vastausta' : `<span class="ans">${luku(v, d.q)}</span><br>${dd === 0 ? 'täsmälleen oikein!' : 'heittoa ' + fmt(dd)}`;
    const head = hostLoses && chalLoses ? 'Tasapeli – molemmat juovat!' : hostLoses ? 'Juontaja hävisi ja juo!' : `${esc(d.name)} hävisi ja juo!`;
    ov.innerHTML = `<div><div class="k">Kaksintaistelu · ${esc(d.q.q)}</div>
      ${d.q.tieto ? '' : '<p style="margin:.2em auto">Oikea vastaus</p>'}<div class="q" style="font-size:clamp(48px,7vw,110px)">${esc(luku(A, d.q, true))}</div>
      <div class="vs"><div class="pl ${chalLoses ? 'lose' : 'win'}"><div class="r">Haastaja</div><div class="n">${esc(d.name)}</div><div class="s">${line(d.chal, dc)}</div><div class="dr">JUO!</div></div><div class="x">VS</div>
      <div class="pl ${hostLoses ? 'lose' : 'win'}"><div class="r">Juontaja</div><div class="n">${esc(S.ch)}</div><div class="s">${line(d.host, dh)}</div><div class="dr">JUO!</div></div></div>
      <h2 style="font-size:clamp(30px,4.6vw,66px)">${head}</h2>
      <div class="btns"><button data-a="close">Jatka peliä</button></div></div>`;
    setTimeout(() => ov.querySelector('button[data-a=close]')?.focus(), 50);
    clearTimeout(S.timer); S.timer = setTimeout(() => act('close'), 23000);
    try { window.dispatchEvent(new CustomEvent('joma:kaksintaistelu', { detail: { haastaja: d.u, nimi: d.name, juontajaJuo: hostLoses, haastajaJuo: chalLoses } })); } catch {}
  }

  /* Palauttaa true, jos viesti käytettiin tässä eikä sitä anneta pelille. */
  function chat(ch, user, name, text) {
    ch = String(ch || '').toLowerCase(); user = String(user || '').toLowerCase();
    if (!ch || !user) return false;
    if (ch !== S.ch) reset(ch);
    const host = user === ch, t = String(text || '').trim();
    if (!host) S.seen.set(user, { name: name || user, t: now() });
    if (S.phase === 'q' && (host || user === S.d.u)) {
      const m = t.match(/^[-−–]?\d[\d\s.\u202f]*$/);
      if (m) {
        const v = parseInt(t.replace(/^[−–]/, '-').replace(/[\s.\u202f]/g, ''), 10), k = host ? 'host' : 'chal';
        if (host ? now() > S.d.end : now() < S.d.t0 + S.d.viive / 2) return true; // juontajan aika loppui, tai numero on lähetetty ennen kuin lasku näkyi haastajalle
        if (Math.abs(v) < 1e12 && S.d[k] == null) { S.d[k] = v; answered(k); if (S.d.host != null && S.d.chal != null) setTimeout(finish, 900); }
        return true;
      }
    }
    if (!/^!valitus\b/i.test(t)) return false;
    if (host || S.phase || now() < S.cool) return true;
    S.comp.set(user, { name: name || user, t: now() });
    if (S.comp.size >= need()) trigger(); else drawChip();
    return true;
  }
  setInterval(() => { if (!S.phase && S.comp.size) drawChip(); else place(); }, 5000);
  addEventListener('resize', () => place());
  if (window.ResizeObserver) addEventListener('load', () => { const sp = document.querySelector('#jbar .jb-sp'); if (sp) new ResizeObserver(() => place()).observe(sp); }); // palkin sisältö muuttui (ottelutilanne, Kooste-nappi): siru ei jää sen päälle
  window.JomaDuel = { chat, auki: () => !!ov?.classList.contains('on'), state: () => S, players, need };
})();
