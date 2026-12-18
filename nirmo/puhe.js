// Transient upper-corner portrait. Audio and captions share the same lifetime.
(function(){
  'use strict';
  const el=id=>document.getElementById(id);
  const card=el('nCard'), canvas=el('nCanvas'), out=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame, raf, loading, last=0, timer, audio, objectURL, speaking, context, analyser;
  const samples=new Uint8Array(256);
  function paint(now){
    if(card.hidden || !frame)return;
    if(now-last>50 || reduced.matches){
      let level=0;
      if(analyser && audio && !audio.paused){
        analyser.getByteTimeDomainData(samples);
        level=Math.min(1,Math.sqrt(samples.reduce((v,s)=>v+(s-128)**2,0)/samples.length)/22);
      }else if(speaking)level=.26+.19*Math.sin(now/63);
      out.drawImage(frame(reduced.matches?1:now/1000,{level:reduced.matches?0:level,read:0}),0,0);
      canvas.hidden=false; last=now;
    }
    if(!reduced.matches)raf=requestAnimationFrame(paint);
  }
  function portrait(){
    if(!loading)loading=window.nirmoPortrait(canvas).then(fn=>{frame=fn}).catch(()=>{canvas.hidden=true});
    loading.then(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)});
  }
  function unlock(){
    try{
      context ||= new AudioContext();
      context.resume().catch(()=>{});
    }catch{}
  }
  function stop(){
    clearTimeout(timer);cancelAnimationFrame(raf);
    card.hidden=true;
    if(audio){audio.pause();audio=null}
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
    if(analyser){analyser.disconnect();analyser=null}
    if(speaking){window.speechSynthesis?.cancel();speaking=null}
  }
  async function say(text, label, signal, piper){
    if(signal.aborted)return;
    stop();
    signal.addEventListener('abort',stop,{once:true});
    el('nText').textContent=text;
    el('nLabel').textContent=label;
    card.hidden=false;portrait();
    const expire=ms=>{clearTimeout(timer);timer=setTimeout(stop,ms)};
    expire(14500);
    const spoken=text.replaceAll('nirmoAIsketsipukki','Nirmo aa ii sketsipukki');
    if(piper){
      try{
        const res=await fetch('/nirmo/voice',{method:'POST',headers:{'Content-Type':'application/json'},
          signal,body:JSON.stringify({text:spoken})});
        if(signal.aborted)return;
        if(res.status===200){
          const blob=await res.blob();
          if(signal.aborted)return;
          objectURL=URL.createObjectURL(blob);
          const sound=audio=new Audio(objectURL);
          if(context?.state==='running'){
            analyser=context.createAnalyser();analyser.fftSize=256;
            context.createMediaElementSource(sound).connect(analyser).connect(context.destination);
          }
          sound.onended=()=>{if(audio===sound)expire(1300)};
          await sound.play();return;
        }
      }catch{ /* Try a Finnish system voice, otherwise leave captions visible. */ }
    }
    if(signal.aborted)return;
    expire(Math.min(11000,4300+text.length*48));
    const voices=window.speechSynthesis?.getVoices().filter(v=>/^fi\b/i.test(v.lang)&&v.localService);
    if(!voices?.length)return;
    const voice=speaking=new SpeechSynthesisUtterance(spoken);
    voice.voice=voices.find(v=>/harri|onni|male\b/i.test(v.name)&&!/female/i.test(v.name))||voices[0];
    voice.lang='fi-FI';voice.pitch=.77;voice.rate=.98;
    voice.onend=()=>{if(speaking===voice){speaking=null;expire(1400)}};
    speechSynthesis.speak(voice);
  }
  window.NirmoVoice={say,stop,unlock,busy:()=>!card.hidden};
})();
