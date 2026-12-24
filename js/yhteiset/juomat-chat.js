/* Baari/chat.js */
// Optional, host-agnostic chat adapter. Feed only moderated commands from the current channel.
(function(scope){
  'use strict';
  function create(){
    const choices=new Map();
    const idOf=id=>String(id??'').trim().toLowerCase();
    function accept(id,text){
      const key=idOf(id);
      if(!key||typeof text!=='string')return false;
      const m=/^!\s*(?:juoma|drink)[\s:]+(.+)$/iu.exec(text.trim());
      if(!m)return false;
      const input=m[1].trim();
      if(/^(?:pois|reset|auto)$/i.test(input)){
        choices.delete(key);
        return true;
      }
      const result=scope.BiisiSeats.matchDrink(input);
      choices.set(key,result.name);
      return true;
    }
    function attach(votes){
      return votes.map(v=>{
        if(!v || typeof v!=='object')return v;
        const name=choices.get(idOf(v.id));
        return name ? {...v,drinkName:name} : v;
      });
    }
    return Object.freeze({accept,attach,clear:()=>choices.clear()});
  }
  scope.JuomaChat={create};
})(globalThis);
