// The scoreboard owns the count. Seat creation and animation are read-only.
(function(root) {
  'use strict';
  // Julkaisussa tiedosto on niputettu (nippu/…js), joten kansio päätellään vain, jos skripti on oma omaquu.js.
  const base = typeof document === 'undefined' ? '' : /omaquu\.js(\?|$)/.test(document.currentScript?.src || '') ? new URL('.', document.currentScript.src).href : new URL('omaquu/', document.baseURI).href;
  const level = n => Number.isFinite(n) ? Math.min(20, Math.max(0, Math.floor(n))) : 0;
  const file = n => 'kuvat/omaquu-' + String(level(n)*5).padStart(3,'0') + '.webp';
  function host(channel, p) {
    return String(channel).trim().toLowerCase().replace(/^[@#]/,'') === 'omaquu' &&
      !!p?.host && p.u === '__host' && p.id === '__host';
  }
  function steps(total, units=1) {
    const count=Number.isFinite(total)?total:0;
    const end=level(count), start=level(count-Math.min(2,Math.max(0,Number(units)||0)));
    return Array.from({length:Math.max(1,end-start+1)},(_,i)=>Math.min(end,start+i));
  }
  // The host may be repainted or re-paginated many times for one result.
  function create() {
    const seen=new WeakSet();
    function visit(channel, person, result, total) {
      if(!result || !result.host || !host(channel,person))return null;
      const path=steps(total, seen.has(result) ? 0 : result.final ? 2 : 1);
      seen.add(result);
      return path;
    }
    return {visit};
  }
  const motion=()=>typeof matchMedia!=='undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let job=0, timer=0, frame=0, renderer, previous, epoch=0;
  const cache=new Map();
  function load(n){
    const src=base+file(n);
    if(!cache.has(src)){
      const img=new Image();
      img.src=root.OmaquuLocal?.[file(n)]||src;
      cache.set(src,img.decode().then(()=>img).catch(()=>{cache.delete(src);return null}));
    }
    return cache.get(src);
  }
  function stop(){
    ++job;clearTimeout(timer);cancelAnimationFrame(frame);
  }
  function mount(pad, sequence) {
    if(!sequence?.length||!pad?.querySelector('.pub-glass'))return;
    stop();
    const ticket=job;
    const seq=motion()?sequence:[sequence.at(-1)];
    const glass=pad.querySelector('.pub-glass');
    pad.querySelector('.oq-seat')?.remove();
    const seat=document.createElement('div'), still=document.createElement('img');
    seat.className='oq-seat';still.className='oq-still';still.alt='Omaquu';
    seat.append(still,glass);pad.append(seat);
    const alive=()=>ticket===job && seat.isConnected;
    const preload=seq.map(load);
    const install=async i=>{
      const img=await preload[i];
      if(!alive())return;
      if(img){
        const n=seq[i];
        seat.dataset.stage=String(n);
        still.src=img.src;
        still.alt='Omaquu · hahmovaihe '+n+'/20';
        if(motion() && root.OmaquuRig){
          try{
            renderer ||= root.OmaquuRig();
            if(renderer && renderer.ready()){
              previous=-100;epoch=performance.now();
              renderer.set(img,n);
              seat.insertBefore(renderer.canvas,glass);
              const tick=t=>{
                if(!alive() || !motion() || !renderer.ready()){
                  seat.classList.remove('oq-active');
                  return;
                }
                if(t-previous>=1000/30-1){
                  renderer.draw(t*.001,(t-epoch)*.001);
                  previous=t;
                }
                frame=requestAnimationFrame(tick);
              };
              cancelAnimationFrame(frame);tick(epoch);
              seat.classList.add('oq-active');
            }
          }catch{seat.classList.remove('oq-active')}
        } else seat.classList.remove('oq-active');
        seat.classList.remove('oq-next');
        if(i>0){void seat.offsetWidth;seat.classList.add('oq-next')}
      }else if(!still.getAttribute('src')&&i===seq.length-1){
        pad.append(glass);seat.remove();return;
      }
      if(i+1<seq.length)timer=setTimeout(()=>install(i+1),i===0?2450:1000);
    };
    void install(0);
  }
  const api=Object.freeze({create,host,steps,file,level,mount,stop});
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  root.Omaquu=api;
})(globalThis);
