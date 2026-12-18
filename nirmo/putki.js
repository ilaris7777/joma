// One instance per game. Only finalized seats may advance the counter.
(function (scope) {
  'use strict';
  const id = v => String(v ?? '').trim().toLowerCase();
  const identity = 'Mie oon nirmoAIsketsipukki, Biisivisan tekoälyjuontaja.';
  const themes = [
    ['pöytävaraus', 'Sait pöytävarauksen. Varaajana sun oma vastaus.'],
    ['tuolin muisti', 'Sun tuoli kysyi, otetaanko taas se tuttu istuma-asento?'],
    ['kaiverrus', 'Tonttu vaihtoi sun nimikyltin tarran kahteen puuruuviin.'],
    ['kadonnut kahvilusikka', 'Baarimikko kysyi jo sulta, missä täällä pidetään kahvilusikoita.'],
    ['postinkanto', 'Posteljooni jätti sulle paketin. Tiesi kuulemma mistä löytää.'],
    ['navigaattori', 'Sun navigaattori ehdottaa tätä pöytää kotiosoitteeksi.'],
    ['kiertue', 'Tää on pisin kiertue, jonka oon nähnyt yhden pöydän ympärillä.'],
    ['vuokrasopimus', 'Tonttu toi vuokrasopimuksen. Mä ruksasin valmiiksi kalustettu.'],
    ['bändin jäsen', 'Bändi laski sut jo mukaan. Yks, kaks, kol, sinä!'],
    ['kahvitauko', 'Tuu huomenna vartti aiemmin. Saat avata paikan.'],
    ['matkamuisto', 'Laitoin sulle jääkaappimagneetin. Koko pöytä tarttui mukaan.'],
    ['historiankirjoitus', 'Museovirasto soitti. Tätä istumajärjestystä ei saa enää muuttaa.'],
    ['joulupukin työvuoro', 'Mie lähen jakamaan lahjat. Pidä sie tätä tunturia pystyssä.'],
    ['levyraati', 'Levy vaihtuu, mutta raati on näköjään saanut vakituisen jäsenen.'],
    ['nimipäivä', 'Kalenterissa on jo oma päivä tälle pöydälle. Kaikki päivät.'],
    ['asemakuulutus', 'Seuraava pysäkki on päätepysäkki. Sä oot jo siellä.']
  ];
  const clean = s => s.toLowerCase().replace(/[^\p{L} ]/gu, ' ').trim().split(/\s+/);
  function similar(a,b) {
    const x = new Set(clean(a)), y = new Set(clean(b));
    const common = [...x].filter(w=>y.has(w)).length;
    return common >= .7 * Math.min(x.size, y.size);
  }
  function safe(s) {
    return typeof s === 'string' && s.length >= 5 && s.length <= 130 &&
      /^[\p{L}\d .,!?…–'-]+$/u.test(s) &&
      !/www\.|[\p{L}]\.[\p{L}]|\bjuo(?:kaa|daan|t|da|n)?\b|ryypp|kippaa|pohjanmaa[n ]kautta|humala|känni|alkoholi|ääliö|idioot|tyhm|luuser|vittu|perkele|paska|tapa it|kuole|häpeä|surkea|säälittä|kusipää/iu.test(s);
  }
  function alias(name) {
    const text=String(name ?? '').replace(/_/g,' ').trim();
    return /^[\p{L}][\p{L}\d -]{0,20}$/u.test(text) && safe('Hei '+text+'!') ? text : '';
  }
  function create() {
    let last=-1, counts=new Map(), pageUsed=new Set(), recent=[], turn=0;
    const history=new Map(), named=new Map(), selected=new Set();
    function resolve(round, seats) {
      if (!Number.isSafeInteger(round) || round<=last || !Array.isArray(seats)) return false;
      const next=new Map();
      for (const seat of seats) {
        const key=id(seat?.id);
        if (!key || !/^[ABC]$/i.test(seat.answer)) continue;
        next.set(key, (counts.get(key) || 0)+1);
      }
      counts=next; last=round; pageUsed.clear(); selected.clear();
      return true;
    }
    const count=key=>counts.get(id(key)) || 0;
    function pick(round, page, visible, permitted=()=>true) {
      if (last<0 || round!==last || pageUsed.has(page)) return null;
      const options=visible.filter(v=>count(v.id) && !selected.has(id(v.id)) && alias(v.name) && permitted(v));
      options.sort((a,b)=>count(b.id)-count(a.id) ||
        (named.get(id(a.id)) || 0)-(named.get(id(b.id)) || 0));
      if (!options.length) return null;
      const target=options[0], key=id(target.id);
      pageUsed.add(page); selected.add(key); named.set(key,++turn);
      return {round, key, name:alias(target.name), count:count(key)};
    }
    async function line(cue, generate, signal) {
      if (!cue || signal?.aborted || cue.round!==last) return null;
      const {key, name, count:n}=cue, past=history.get(key)||[];
      const prefix=name+', '+(n>1?n+' putkeen! ':'');
      const used=[...new Set([...recent,...past])];
      const fresh=s=>!used.some(p=>similar(s,p));
      const start=(n-1)%themes.length;
      const topics=themes.slice(start).concat(themes.slice(0,start)).filter(([,s])=>fresh(s));
      let body, ai=false;
      const pending=new AbortController();
      const cancel=()=>pending.abort();
      signal?.addEventListener('abort',cancel,{once:true});
      const deadline=setTimeout(cancel,4200);
      const timeout=new Promise(r=>pending.signal.addEventListener('abort',()=>r(null),{once:true}));
      try {
        for(let i=0;generate && i<2 && !pending.signal.aborted;i++){
          const request={count:n,topic:topics[i]?.[0] || 'keksi uusi yllättävä vertaus',previous:used.slice(-6)};
          const s=await Promise.race([generate(request,pending.signal),timeout]);
          if(!s) break;
          if(safe(s) && s.length<=88 && !/\d/.test(s) && fresh(s)) {body=s;ai=true;break}
        }
      } catch { /* Offline games use the same local game history. */ }
      finally { clearTimeout(deadline); signal?.removeEventListener('abort',cancel) }
      if(signal?.aborted || last!==cue.round)return null;
      body ||= topics[0]?.[1] || themes.find(([,s])=>!past.includes(s))?.[1];
      if(!body) return null;
      history.set(key,[...past,body]); recent=[...recent,body].slice(-6);
      return {text:prefix+body,ai};
    }
    return {resolve,count,pick,line};
  }
  scope.NirmoStreak={create,identity,safe,alias,similar};
  if(typeof module!=='undefined') module.exports=scope.NirmoStreak;
})(globalThis);
