/* Baari/tunnistus.js */
// Local visual matcher. Does not determine ingredients or alcohol content.
(function(scope){
  'use strict';
  const display = text => Array.from(String(text??'').slice(0,240)
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ')
    .trim().replace(/^!(?:juoma|drink)\s+/i,'').replace(/\s+/g,' ')).slice(0,60).join('');
  const fold = value => String(value).normalize('NFKD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/ø/g,'o').replace(/ß/g,'ss').replace(/æ/g,'ae');
  const compact = value => fold(value).replace(/[^a-z0-9]/g,'');
  const emoji = value => fold(value).replace(/[^\p{Extended_Pictographic}\u26a1]/gu,'');
  const keyOf = value => compact(value)||emoji(value);
  // Bounded typo matching with adjacent transpositions. Never guess short abbreviations.
  function distance(a,b,limit){
    let before,prev=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){
      const row=[i]; let min=i;
      for(let j=1;j<=b.length;j++){
        let x=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]!==b[j-1]));
        if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1])x=Math.min(x,before[j-2]+1);
        row.push(x); min=Math.min(min,x);
      }
      if(min>limit)return limit+1;
      before=prev; prev=row;
    }
    return prev[b.length];
  }
  function create(drinks){
    const {rules,mixers,spirits,families}=scope.JuomaRules;
    const asset=new Map(),index=new Map(),sizes=new Map();
    for(const tuple of drinks){
      const [file,label,scale,foot]=tuple,id=parseInt(file,10);
      const {category,tags}=scope.JuomaTags[id];
      const terms=new Map();
      for(const tag of [label,...tags]){
        const key=keyOf(tag);
        if(!key||terms.has(key))continue;
        if(index.has(key))throw Error('Duplicate tag '+tag+' for '+index.get(key)+' and '+id);
        index.set(key,id);terms.set(key,tag);
        if(key.length>=5){
          if(!sizes.has(key.length))sizes.set(key.length,[]);
          sizes.get(key.length).push([key,id]);
        }
      }
      asset.set(id,{id,file,label,category,scale,foot,tags:[...terms.values()],tuple});
    }
    function fuzzy(key){
      if(key.length<5||key.length>30)return;
      const limit=key.length>9?2:1;
      let best=limit+1,hit;
      for(let n=key.length-limit;n<=key.length+limit;n++){
        for(const [term,id] of sizes.get(n)||[]){
          const score=distance(key,term,limit);
          if(score<best){best=score;hit=id}
          else if(score===best && id!==hit)hit=undefined;
        }
      }
      return hit;
    }
    function matchDrink(value){
      const name=display(value),words=fold(name).replace(/[^a-z0-9]+/g,' ').trim();
      const raw=keyOf(name);
      const pack=(id,reason)=>({...asset.get(id),name:name||asset.get(id).label,reason});
      if(index.has(raw))return pack(index.get(raw),'tag');
      const key=raw.replace(/^(?:alkoholiton|alkoholitonta|holiton|alcoholfree|nonalcoholic|virgin|lasillinen|yksi|yks|tuopillinen|pullo|tolkki|00)/,'')
        .replace(/(?:kiitos|please|kiitti|alkoholiton|holiton|0[0]|[0-9]+(?:cl|ml))$/,'');
      if(index.has(key))return pack(index.get(key),'tag');
      const spirit=spirits.find(row=>row[2].test(key));
      const mix=mixers.findIndex(pattern=>pattern.test(key));
      if(mix!==-1 && /jaloviina|jallu/.test(key))return pack(mix===0?27:47+mix,'mix');
      if(mix!==-1 && /jaeger|jager|jekku|fernet/.test(key))return pack(47+mix,'mix');
      if(/cubalibre|kuubalibre/.test(key))return pack(19,'recipe');
      if(/pinacolada/.test(key))return pack(30,'recipe');
      if(spirit&&mix!==-1)return pack(spirit[1]+mix,'mix');
      if(/siide|siduk|siduu?|siidu|cider|cidre|perry|somersby|upcider|kopparberg|crowmoor|rekorderlig|happyjoe|goldencap/.test(key)){
        if(/paaryn|pear|paron/.test(key))return pack(65,'family');
        if(/mansik|marja|kirsik|mustik|vadel|berr|cran|hallon|karpalo|heruk|straw|red|rose|puna|jordgubb|mets/.test(key))return pack(66,'family');
        return pack(25,'family');
      }
      for(const [id,re] of rules)if(re.test(key))return pack(id,'recipe');
      for(const [word,id] of [['tipa',42],['dipa',41],['neipa',37],['wcipa',40],['ipa',36],['gt',22]]){
        if(words.split(' ').includes(word))return pack(id,'family');
      }
      if(spirit&&spirit[0]===21 && /toni|tonic|schweppes/.test(key))return pack(22,'mix');
      if(spirit&&spirit[0]===16 && /sooda|soda|gingerale|viss|highball/.test(key))return pack(52,'mix');
      if(spirit&&spirit[0]===18 && /ananas|passion|appelsiin|pineapple/.test(key))return pack(54,'mix');
      if(spirit&&spirit[0]===16 && /jaill|jaapal|rocks|withice/.test(key))return pack(9,'mix');
      if(spirit&&spirit[0]===35 && /viss|vich|sooda|soda|kivennais/.test(key))return pack(26,'mix');
      if(spirit&&spirit[0]===35 && /karpalo|cranber/.test(key))return pack(11,'mix');
      if(spirit&&spirit[0]===35 && /appelsiin|orange|tuoremeh/.test(key))return pack(60,'mix');
      if(spirit && /energiajuom|battery|redbull|monsterenergy/.test(key))return pack(26,'mix');
      if(spirit)return pack(spirit[0],'family');
      const typo=fuzzy(key);
      if(typo)return pack(typo,'typo');
      const tokens=words.split(' ');
      // Find multiword phrases before trying a single ingredient in a longer order.
      for(let span=Math.min(tokens.length-1,5);span>=2;span--){
        for(let i=0;i+span<=tokens.length;i++){
          const id=index.get(tokens.slice(i,i+span).join(''));
          if(id)return pack(id,'word');
        }
      }
      for(const token of tokens.sort((a,b)=>b.length-a.length)){
        if((token.length>=4 || /^(tee|tea|rum|gin|es|ed|ale|ol)$/.test(token)) && index.has(token))return pack(index.get(token),'word');
      }
      for(const [id,re] of families)if(re.test(key))return pack(id,'family');
      for(const symbol of emoji(name))if(index.has(symbol))return pack(index.get(symbol),'word');
      try{scope.JomaJuomaKeruu&&scope.JomaJuomaKeruu.kirjaa(name);}catch(e){} // tuntematon juoma talteen (juomakeruu.js)
      return pack(67,'fallback');
    }
    const catalog=Array.from(asset.values()).sort((a,b)=>a.id-b.id);
    return {matchDrink,catalog,tagCount:index.size};
  }
  scope.JuomaMatcher={create};
})(globalThis);
