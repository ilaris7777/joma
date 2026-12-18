'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create,identity,safe}=require('./putki.js');
const {ask}=require('./malli.cjs');
const {active,classify}=require('./tunnistus.js');
const server=require('./palvelin.cjs');
const a={id:'91',name:'Ilari',answer:'A'}, b={id:'42',name:'Meri',answer:'C'};
test('Counts resolved seats, never table switches, anonymous host misses or duplicate votes',()=>{
  const game=create();
  assert.ok(game.resolve(0,[a,b,a,{id:'__host',name:'Juontaja',answer:'–'}]));
  assert.equal(game.count(a.id),1);
  assert.equal(game.count('__host'),0);
  assert.equal(game.pick(0,0,[a]).name,'Ilari');
  assert.equal(game.pick(0,0,[a,b]),null);
  assert.equal(game.pick(0,1,[a,b]).name,'Meri');
  assert.equal(game.resolve(0,[]),false);
  assert.equal(game.resolve(1,[{...a,name:'Uusi'}]),true);
  assert.equal(game.resolve(0,[b]),false);
  assert.equal(game.count(a.id),2);
  assert.equal(game.count(b.id),0);
  assert.equal(game.pick(1,0,[{...a,name:'Uusi'}]).count,2);
  game.resolve(2,[]);game.resolve(3,[a]);
  assert.equal(game.count(a.id),1);
  assert.equal(create().count(a.id),0);
});
test('Longest visible streak wins, ties rotate, names and opt-outs checked',()=>{
  const g=create();
  g.resolve(0,[a]);g.resolve(1,[b,a]);
  assert.equal(g.pick(1,0,[b,a]).key,a.id);
  g.resolve(2,[a,b]);assert.equal(g.pick(2,0,[a,b],v=>v.id!==a.id).key,b.id);
  g.resolve(3,[a]);assert.equal(g.pick(3,0,[{...a,name:'!injected'}]),null);
  g.resolve(4,[]);g.resolve(5,[a,b]);const first=g.pick(5,0,[a,b]);
  g.resolve(6,[a,b]);assert.notEqual(first.key,g.pick(6,0,[a,b]).key);
});
test('Generation omits identifiers, refuses stale and repeated jokes and retries on another topic',async()=>{
  const g=create(), requests=[];
  const one='Tonttu vaihtoi jo pöytäliinan kartaksi.';
  const two='Pöydälle haettiin omaa postinumeroa.';
  const generate=async request=>{requests.push(request);return [one,one.toUpperCase(),two][requests.length-1]};
  for(let i=0;i<2;i++){
    g.resolve(i,[a]);
    const line=await g.line(g.pick(i,0,[a]),generate);
    assert.equal(line.ai,true);assert.ok(line.text.endsWith(i?two:one));
  }
  assert.equal(requests.length,3);assert.equal(requests[2].count,2);
  assert.deepEqual(requests[2].previous,[one]);assert.notEqual(requests[1].topic,requests[2].topic);
  assert.ok(!JSON.stringify(requests).includes('Ilari'));
  g.resolve(2,[a]);const pending=g.line(g.pick(2,0,[a]),async()=>two);g.resolve(3,[]);
  assert.equal(await pending,null);
  g.resolve(4,[a]);const abort=new AbortController();
  const slow=g.line(g.pick(4,0,[a]),()=>new Promise(()=>{}),abort.signal);abort.abort();assert.equal(await slow,null);
});
test('A 12-question game gets 12 different offline punchlines including after a break',async()=>{
  const g=create(),jokes=new Set();
  for(let i=0;i<13;i++){
    g.resolve(i,i===4?[]:[a]); if(i===4)continue;
    const line=await g.line(g.pick(i,0,[a]),async()=>{if(i%2)throw Error('offline');return 'Juo nyt!'});
    assert.equal(line.ai,false);assert.ok(safe(line.text),line.text);
    jokes.add(line.text.replace(/^Ilari, (?:\d+ putkeen! )?/,''));
  }
  assert.equal(jokes.size,12);
});
test('Identity and targeted chat, with auto and off modes',()=>{
  assert.match(identity,/nirmoAIsketsipukki/);assert.ok(safe(identity));
  assert.ok(active({player:'Nirmo'}));assert.ok(active({channel:'nirmo',connected:true}));
  assert.ok(!active({mode:'nirmo',off:true}));
  for(const text of ['!nirmo kuka olet?','nirmoAIsketsipukki, kuka olet?','@nirmo miten menee?'])
    assert.equal(classify({text}),'direct');
  for(const text of ['!juoma glögi','A','!juotu','@Pena mitä Nirmo sanoi?'])assert.equal(classify({text}),'ignore');
});
test('Server forwards only allowlisted joke fields and never sends chat without opt-in',async()=>{
  const config={NIRMO_CHAT_URL:'http://127.0.0.1:3210/line',NIRMO_MODEL:'mock'};
  let calls=0;
  const send=async(url,params)=>{
    calls++;assert.doesNotMatch(params.body,/Ilari|secret/);
    return {ok:true,json:async()=>({choices:[{message:{content:'Pöytä juuri soitti kotiin.'}}]})};
  };
  assert.equal(await ask({kind:'chat',question:'secret'},null,config,send),null);
  const out=await ask({count:3,topic:'tontut',previous:[],name:'Ilari',question:'secret'},null,config,send);
  assert.equal(out,'Pöytä juuri soitti kotiin.');assert.equal(calls,1);
});
test('Loopback serves the game, denies private files and foreign origins',async t=>{
  const app=server();await new Promise(r=>app.listen(0,'127.0.0.1',r));t.after(()=>app.close());
  const base='http://127.0.0.1:'+app.address().port;
  for(const path of ['/','/nirmo/putki.js','/nirmo/pukki.webp','/baari/02-Tammipöytä.webp'])
    assert.equal((await fetch(base+path)).status,200,path);
  for(const path of ['/.git/config','/nirmo/mallit/secret.onnx','/nirmo/palvelin.cjs','/nirmo/..%2f.git/config'])
    assert.equal((await fetch(base+path)).status,404);
  assert.equal((await fetch(base+'/nirmo/line',{method:'POST',headers:{Origin:'https://example.com'}})).status,403);
});
