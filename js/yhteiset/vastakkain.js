/* Chat vastaan juontaja (JomaVastakkain): sama leikkimielinen ottelu kaikissa visa- ja arvauspeleissä.
   Jokaisesta kierroksesta piste sille, kumpi osui: juontaja omalla vastauksellaan, chat yhteisellä vastauksellaan.
   Tilanne näkyy yläpalkissa. Pelin lopussa häviäjäpuoli juo yhden huikan viimeisellä juomatauolla (peli lisää sen itse, ks. havisi()).
   Peli kutsuu: alku() pelin alussa, kierros({ chat, juontaja }) paljastuksessa, havisi() ennen viimeistä juomataukoa, piiloon() kun peli loppuu tai lopetetaan. */
window.JomaVastakkain = (() => {
  const T = { chat: 0, juontaja: 0, nimi: '' }; let el = null;
  const css = `#jvs{display:inline-flex;align-items:center;gap:8px;margin-left:14px;font-weight:800;font-size:14px;white-space:nowrap;color:#dfe9ff}
#jvs[hidden]{display:none}#jvs b{display:inline-block;min-width:1.1em;text-align:center;font-size:18px;font-variant-numeric:tabular-nums}
#jvs .c b{color:var(--cyan,#4ff0ff)}#jvs .j b{color:var(--gold,#ffce54)}#jvs i{font-style:normal;opacity:.55}#jvs .j span{display:inline-block;max-width:9em;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
#jvs .osui b{animation:jvsOsui .7s cubic-bezier(.2,1.6,.4,1)}@keyframes jvsOsui{0%{transform:scale(1)}40%{transform:scale(1.9)}100%{transform:scale(1)}}
@media (max-width:1100px){#jvs{margin-left:8px;font-size:12px}}@media (prefers-reduced-motion:reduce){#jvs .osui b{animation:none}}`;
  function luo() {
    if (el?.isConnected) return el; const info = document.querySelector('#jbar .jb-info'); if (!info) return null;
    if (!document.getElementById('jvsCss')) { const s = document.createElement('style'); s.id = 'jvsCss'; s.textContent = css; document.head.append(s); }
    el = document.createElement('span'); el.id = 'jvs'; el.hidden = true;
    el.innerHTML = '<span class="c">Chat <b>0</b></span><i>–</i><span class="j"><b>0</b> <span></span></span>'; info.append(el); return el;
  }
  function piirra(osui = []) {
    if (!luo()) return; el.hidden = false; el.querySelector('.c b').textContent = T.chat; el.querySelector('.j b').textContent = T.juontaja; el.querySelector('.j span').textContent = T.nimi;
    for (const [k, o] of [['.c', osui[0]], ['.j', osui[1]]]) { const e = el.querySelector(k); e.classList.remove('osui'); if (o) { void e.offsetWidth; e.classList.add('osui'); } }
  }
  const alku = nimi => { T.chat = T.juontaja = 0; T.nimi = nimi || 'Juontaja'; piiloon(); };
  const piiloon = () => { if (el) el.hidden = true; };
  // chat, juontaja: true = osui, false = ei osunut, null = ei vastannut (ei pistettä)
  const kierros = ({ chat, juontaja }) => { if (chat) T.chat++; if (juontaja) T.juontaja++; piirra([chat === true, juontaja === true]); };
  /* Chatin yhteinen vastaus: eniten ääniä saanut vaihtoehto. Tasatilanteessa ei yhteistä vastausta (null). picks = katsojien valinnat ilman juontajaa. */
  const enemmisto = picks => { const n = new Map(); for (const p of picks) n.set(p, (n.get(p) || 0) + 1); let paras = null, m = 0, tasan = false;
    for (const [p, k] of n) if (k > m) { m = k; paras = p; tasan = false; } else if (k === m) tasan = true; return tasan ? null : paras; };
  const havisi = () => T.chat === T.juontaja ? null : T.chat < T.juontaja ? 'chat' : 'juontaja';
  return { alku, kierros, enemmisto, havisi, piiloon, tilanne: () => ({ ...T }) };
})();
