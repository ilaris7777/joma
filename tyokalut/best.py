# template3 -> template4: biisin paras kohta soi juomisen ajan, tiukat feidit
src='/tmp/bv/template3.html'; dst='/tmp/bv/template4.html'
t=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global t
    assert t.count(a)==cnt,(a[:60],t.count(a)); t=t.replace(a,b)
rep("// 10 s varoitusaika: juoma käteen, numero sykkii soivan biisin tahtiin\nfunction drinkWarn() {",
"""// juomisen ajaksi biisin paras kohta (kertosäe noin 55 % kohdalla), tiukka feidaus sisään ja ulos
function bestPart() {
  if (!player?.seekTo) return;
  const dur = player.getDuration?.() || 0, id = S.song?.id;
  let t = S.song?.hp ?? (dur ? Math.round(dur * .55) : 60);
  if (dur) t = Math.max(20, Math.min(t, dur - 40));
  fade(player.getVolume?.() ?? 35, 0, .35, () => {
    try { player.seekTo(t, true); player.playVideo(); } catch {}
    let k = 0; const iv = setInterval(() => {
      k++; const ok = player.getPlayerState?.() === 1 && Math.abs((player.getCurrentTime?.() || 0) - t) < 3;
      if (ok || k > 60) { clearInterval(iv); if (S.song?.id === id && ['drinkwarn', 'drinking'].includes(S.phase)) { V.t0 = performance.now(); fade(0, 100, .6); } }
    }, 50); S.timers.push(iv);
  });
}
function partOut() { fade(player?.getVolume?.() ?? 100, 0, .8, () => { try { player.pauseVideo(); } catch {} }); }
// 10 s varoitusaika: juoma käteen, numero sykkii soivan biisin tahtiin
function drinkWarn() {""")
rep("  S.phase = 'drinkwarn'; if (!$('pubTimer')) return;\n",
    "  S.phase = 'drinkwarn'; if (!$('pubTimer')) return;\n  bestPart();\n")
rep("    if (el >= sec * 1000) { clearInterval(iv); S.phase = 'drinkdone'; sfx('buzz'); $('ptLbl').textContent = 'Aika loppui!';",
    "    if (el >= sec * 1000) { clearInterval(iv); S.phase = 'drinkdone'; sfx('buzz'); partOut(); $('ptLbl').textContent = 'Aika loppui!';")
# BUGI: seuraavan biisin ääni kuului hetken. next2:n feidi jatkoi äänenvoimakkuuden nostamista uudelle videolle.
rep("  if (player) { if (player.loadVideoById) { player.setVolume(0); player.loadVideoById(id, 0); } return; }",
    "  if (player) { if (player.loadVideoById) { clearInterval(fadeIv); player.mute?.(); player.setVolume(0); player.loadVideoById(id, 0); } return; }")
rep("onReady: e => { e.target.setVolume(S.phase === 'listen' ? 100 : 0);",
    "onReady: e => { e.target.setVolume(S.phase === 'listen' ? 100 : 0); if (S.phase !== 'listen') e.target.mute?.();")
rep("    try { player.seekTo(0, true); player.playVideo(); } catch {}\n    fade(0, 100, 1.5);",
    "    try { player.setVolume(0); player.unMute?.(); player.seekTo(0, true); player.playVideo(); } catch {}\n    fade(0, 100, 1.5);")
rep("function next2() { if (S.qi + 1 >= S.total) return end(); fade(player?.getVolume?.() ?? 25, 0, 1.5, () => { try { player.pauseVideo(); } catch {} }); S.qi++; loadSong(); }",
"""function next2() {
  if (S.qi + 1 >= S.total) return end();
  const v = player?.getVolume?.() ?? 0, on = player?.getPlayerState?.() === 1 && v > 0 && !player?.isMuted?.();
  const go2 = () => { try { player.pauseVideo(); } catch {} S.qi++; loadSong(); };
  if (on) { S.phase = 'out'; fade(v, 0, .9, go2); } else { clearInterval(fadeIv); go2(); } // vanha biisi hiljenee ensin, vasta sitten uusi latautuu mykistettynä
}""")
# ajastin otsikon paikalle (ei päällekkäin ohjetekstin kanssa)
rep("""<h2>Väärin vastanneet</h2><p id="pubInfo">""", """<h2>Väärin vastanneet</h2><div class="pub-timer hidden" id="pubTimer"><div class="pt-lbl" id="ptLbl"></div><div class="pt-num" id="dtNum"></div><div id="dtTrack"><b id="dtBar"></b></div></div><p id="pubInfo">""")
rep("""    <div class="pub-timer hidden" id="pubTimer"><div class="pt-lbl" id="ptLbl"></div><div class="pt-num" id="dtNum"></div><div id="dtTrack"><b id="dtBar"></b></div></div>\n""", "")
rep("  $('pubTimer').classList.remove('hidden'); $('pubTimer').classList.add('warn');",
    "  $('pubTimer').classList.remove('hidden'); $('pubTimer').classList.add('warn'); $('pubTimer').closest('.pub')?.classList.add('timing');")
# testipaneeli juontajan palkkiin, ei peitä pelin osia
rep("""<label class="row" style="gap:8px">Simuloituja katsojia <input id="bots" """, """<label class="row" style="gap:8px" title="Simuloituja katsojia">Botit <input id="bots" """)
rep("""<input id="testIn" placeholder="nimi vastaus, esim. Pekka b" autocomplete="off">""", """<input id="testIn" placeholder="Testiviesti chattiin, esim. Pekka b (Enter)" autocomplete="off">""")
rep("</style>", """
/* viimeistely: ajastin otsikon paikalla, testipaneeli juontajan palkissa */
.pub-title .pub-timer{position:static;transform:none;margin:.2em auto .35em;min-width:0}
.pub.timing .pub-title h2{display:none}
.pub.timing .pub-title p{font-size:clamp(16px,1.6cqw,26px);margin-top:.2em}
.pub.two .pt-num{font-size:clamp(44px,9cqh,110px)}
#host #test{position:static;width:auto;flex-direction:row;align-items:center;padding:6px 10px;gap:10px;border-radius:10px;font-size:13px;border-color:rgba(255,201,74,.45)}
#host #test.hidden{display:none}
#host #test #testMin,#host #test>.mute{display:none}
#host #test label{white-space:nowrap}
#host #test #bots{width:58px!important;padding:6px 8px}
#host #test #testIn{flex:1;min-width:120px;padding:7px 10px}
@media(max-width:900px){
  #ov.table #feed{display:flex;left:1.5%;top:30%;width:30vw;font-size:12px}
  #ov.table #feed .bub:nth-child(n+3){display:none}
}
</style>""",1)
rep("$('testMin').onclick =", "$('host').prepend($('test'));\n$('testMin').onclick =")
# ORDER oli määritelty vasta GENRES-rivin jälkeen (TDZ-virhe)
import re
m=re.search(r"const ORDER = \[.*?\];\n", t); line=m.group(0); t=t.replace(line,'',1)
rep("const GENRES = [", line+"const GENRES = [")
open(dst,'w',encoding='utf-8').write(t); print('ok',len(t))
