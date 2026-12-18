const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const O = require('./omaquu.js');
const host = {u:'__host', id:'__host', host:1};
test('only the host on the selected channel',()=>{
  assert.equal(O.host('#OmaQuu',host),true);
  assert.equal(O.host('nirmo',host),false);
  assert.equal(O.host('omaquu',{...host,u:'omaquu'}),false);
  assert.equal(O.host('omaquu',{...host,id:'fake'}),false);
  assert.equal(O.host('omaquu',{...host,host:false}),false);
  assert.equal(O.create().visit('omaquu',host,{host:false},2),null);
});
test('one result can only animate once, even after a redraw',()=>{
  const {visit}=O.create(), result=Object.freeze({host:true});
  assert.equal(visit('ilaris',host,result,1),null);
  assert.deepEqual(visit('omaquu',host,result,1),[0,1]);
  assert.deepEqual(visit('omaquu',host,result,1),[1]);
  assert.deepEqual(visit('omaquu',host,{host:true,final:true},3),[1,2,3]);
  assert.deepEqual(visit('omaquu',host,{host:true},1),[0,1]);
});
test('bounds, final and malformed data',()=>{
  for(const n of [undefined,null,Infinity,-20,NaN,0])assert.deepEqual(O.steps(n),[0]);
  assert.deepEqual(O.steps(20,2),[18,19,20]);
  assert.deepEqual(O.steps(21,2),[19,20]);
  assert.deepEqual(O.steps(38),[20]);
});
test('21 separate WebP stages, named by percentage',()=>{
  const names=new Set();
  for(let n=0;n<=20;++n){
    const p=O.file(n);
    assert.equal(p,'kuvat/omaquu-'+String(n*5).padStart(3,'0')+'.webp');
    const buf=fs.readFileSync(join(__dirname,p));
    assert.equal(buf.toString('ascii',8,12),'WEBP');
    names.add(require('node:crypto').createHash('sha256').update(buf).digest('hex'));
  }
  assert.equal(names.size,21);
});
