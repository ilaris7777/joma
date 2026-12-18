// Input comes from trusted application state, never from chat text.
(function(scope){
'use strict';
function login(value){
  const s=String(value??'').trim().toLowerCase();
  const url=/^(?:https?:\/\/)?(?:(?:www|m)\.)?twitch\.tv\/([a-z0-9_]+)\/?(?:[?#].*)?$/.exec(s);
  return url?url[1]:s.replace(/^[@#]/,'');
}
function active(s){
  if(s.off)return false;
  return login(s.mode)==='nirmo'||login(s.player)==='nirmo'||
         (s.connected===true&&login(s.channel)==='nirmo');
}
function classify(event,{follow=false}={}){
  if(!event||event.blocked||event.self||event.bot||event.deleted)return 'ignore';
  const t=String(event.text??'').trim().toLowerCase();
  if(!t||t.length>280||!/\p{L}/u.test(t)||/https?:\/\/|www\.|[\u202A-\u202E\u2066-\u2069]/iu.test(t))return 'ignore';
  if(/^[abc][.!]?$/iu.test(t)||/^!(?!nirmo(?:aisketsipukki)?(?:\s|$))/.test(t))return 'ignore';
  if(/^!nirmo(?:aisketsipukki)?\s+\S/.test(t))return 'direct';
  if(t.startsWith('!')||event.replyToOther||/^@(?!nirmo(?:aisketsipukki)?\b)\w+/i.test(t))return 'ignore';
  if(event.replyToHost||/(^|\s)@nirmo(?:aisketsipukki)?\b/.test(t))return 'direct';
  const greeting=/^(?:(?:hei|heippa|moi|terve|huomenta|morjens|moro|no|oi|kuule|haloo|no niin|hyvää iltaa)[,!\s]+)+(?:nirmo(?:aisketsipukki)?|joulupukki|pukki|kultamaski)\b/i;
  const name=/^(?:nirmo(?:aisketsipukki)?|joulupukki|pukki|kultamaski)\b/;
  if(greeting.test(t)|| (name.test(t)&&/^(?:\w+)[,!:]|\?|\b(?:kerro|sano|miten|miksi|mikä|missä|ootko|oletko|onko|paljonko|mitä|arvaa|mitäs)\b/.test(t)))return 'direct';
  if(follow&&/^(?:ja |no |entä|mites|mitäs|miksei|miksi|miten|mitä|kuka|milloin|mistä|minne|missä|onko|saako|paljonko|oikeasti|oliko|saitko)/iu.test(t))return 'follow';
  // A candidate still needs a decision by the server-side model.
  if(/\b(?:nirmo(?:aisketsipukki)?|pukki|joulupukki|kultamaski)\b/.test(t)&&/\?|sinä|sulla|sulle|sä |kerro|sano/.test(t))return 'candidate';
  return 'ignore';
}
const api=Object.freeze({login,active,classify});
scope.NirmoRules=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
