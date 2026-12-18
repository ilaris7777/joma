'use strict';
window.createNirmoHost=function({phase,roundIndex,bar,isTest}){
  const el=id=>document.getElementById(id);
  const voice=NirmoVoice, mode=el('nMode'), muted=el('nMute');
  let game=NirmoStreak.create(), player=false, chatAt=0, spoken=0, controller, pending, pageTimer, currentId;
  let services={}, currentChannel='',connected=false;
  const optedOut=new Set(), seen=new Set();
  const active=()=>NirmoRules.active({channel:currentChannel,connected,mode:mode.value,
    player:player?'nirmo':'',off:mode.value==='off'}) && !muted.checked && !document.hidden;
  const inBar=()=>phase()==='drinkers' && bar().visible() && !bar().isPreview();
  const quiet=()=>['setup','board','end','mentions','drinkdone','pre','gdone'].includes(phase()) || inBar();
  const model=async(data,signal)=>{
    const res=await fetch('/nirmo/line',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal});
    return res.ok?(await res.json()).text:null;
  };
  if(location.origin==='http://127.0.0.1:8643'){
    fetch('/nirmo/status').then(r=>r.json()).then(info=>{
      services=info;
      el('nChatChoice').hidden=!info.chat;
      el('nStatus').textContent=(info.model?'Kielimalli käytössä':'Paikalliset vitsit')+
        (info.piper?' · Piper valittu':' · laitteen suomiääni tai tekstitys');
    }).catch(()=>{});
  }
  function interrupt(){
    controller?.abort();controller=null;currentId=null;clearTimeout(pageTimer);voice.stop();
  }
  function clear(){
    interrupt();pending=null;spoken=0;chatAt=0;game=NirmoStreak.create();player=false;seen.clear();
  }
  function connect(channel,online){
    if(channel!==currentChannel){clear();optedOut.clear()}
    currentChannel=channel;connected=online;
    if(!online){interrupt();pending=null}
  }
  function speak(text,label,ctrl){
    if(!text || !active() || ctrl.signal.aborted || !NirmoStreak.safe(text))return;
    spoken=Date.now();
    void voice.say(text,label,ctrl.signal,services.piper);
  }
  function remark(text,label='Biisivisa'){
    if(!active() || label==='Biisivisa' && !el('nEvents').checked)return;
    interrupt();controller=new AbortController();
    speak(text,label,controller);
  }
  function reveal(round,seats,hasNirmo,hasVotes){
    if(hasNirmo)player=true;
    if(!game.resolve(round,seats))return;
    game.anonymous=false;
    if(!seats.length && hasVotes)remark('Kaikki oikein! Baarimikko voi lähteä tänään aikaisin kotiin.');
  }
  function onPage(){
    interrupt();
    if(!active() || !inBar() || !el('nEvents').checked)return;
    const round=roundIndex(),page=bar().page();
    const valid=()=>active() && inBar() && round===roundIndex() && page===bar().page();
    pageTimer=setTimeout(async()=>{
      if(!valid())return;
      const seats=bar().current();
      const cue=game.pick(round,page,seats.map(v=>v.host?{...v,name:currentChannel||'Juontaja'}:v),v=>el('nNames').checked && !optedOut.has(v.id));
      if(!cue){
        if(!el('nNames').checked && page===0 && !game.anonymous){
          game.anonymous=true;
          remark('Pöytä on katettu. Seuraava biisi voi muuttaa koko istumajärjestyksen.');
        }
        return;
      }
      currentId=cue.key;
      const ctrl=controller=new AbortController();
      const line=await game.line(cue,services.model?model:null,ctrl.signal);
      if(!valid() || !line || optedOut.has(cue.key) || !el('nNames').checked)return;
      speak(line.text,cue.count>1?'Baariputki × '+cue.count:'Baaripöytä',ctrl);
    },950);
  }
  function chat(id,text,messageId){
    if(!isTest() && !connected)return;
    id=String(id).toLowerCase();
    if(/^!nirmo (pois|päälle)$/i.test(text)){
      if(/pois$/i.test(text)){
        optedOut.add(id);
        if(pending?.id===id)pending=null;
        if(currentId===id)interrupt();
      }else optedOut.delete(id);
      return;
    }
    if(!active() || optedOut.has(id) || text.length>240 || Date.now()-chatAt<6000 ||
       (messageId && seen.has(messageId)) || NirmoRules.classify({text})!=='direct')return;
    if(messageId){seen.add(messageId);if(seen.size>500)seen.delete(seen.values().next().value)}
    chatAt=Date.now();pending={text,id,at:chatAt};void pump();
  }
  async function pump(){
    if(!pending)return;
    if(!active() || Date.now()-pending.at>15000){pending=null;return}
    if(!quiet() || voice.busy() || Date.now()-spoken<4500 || inBar() && controller)return;
    const {text,id}=pending;pending=null;
    if(/kuka (?:sä |sie |sinä )?(?:oot|olet|ootkaan)|mikä (?:on )?(?:sun |siun |sinun )?nime?s?i?\b|nimes|nimeltä|esittele/i.test(text))
      return remark(NirmoStreak.identity,'Chatti');
    if(!services.chat || !el('nChat').checked)
      return remark(/biisi|vastaus|vihje/i.test(text)?'Sitä mie en paljasta. Kokeile korvakuulolta!':
        'Kuulolla ollaan. Tunturin päällä on hyvä vastaanotto!','Chatti');
    currentId=id;
    const ctrl=controller=new AbortController();
    try{
      const answer=await model({kind:'chat',question:text},ctrl.signal);
      if(quiet() && el('nChat').checked)speak(answer,'Chatti',ctrl);
    }catch{}
  }
  setInterval(()=>{if(pending)void pump()},500);
  function update(){
    interrupt();pending=null;
    el('nCard').dataset.side=el('nSide').value;
    el('nExample').disabled=mode.value==='off' || muted.checked;
  }
  for(const node of [mode,muted,el('nSide'),el('nChat'),el('nNames'),el('nEvents')])node.addEventListener('change',update);
  el('nExample').onclick=()=>{
    voice.unlock();if(!active()){mode.value='nirmo';update()}
    remark(NirmoStreak.identity,'Esittely');
  };
  el('nClose').onclick=()=>{muted.checked=true;update()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)update()});
  update();
  return {connect,chat,reveal,onPage,interrupt,clear,remark,
    start(){clear();voice.unlock()},count:id=>game.count(id)};
};
