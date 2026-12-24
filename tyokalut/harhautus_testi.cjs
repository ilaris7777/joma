// Harhautusten rakennetesti: node harhautus_testi.cjs harhautus4.js 6000 (lukee biisit ../data/biisit/*.js:stä). 'attacker acc' = paras vaihtoehtojen rakenteesta päättelevä arvaaja; tavoite noin 0,25.
const fs=require('fs');
require('./lataa.cjs').sivu('biisivisa.html', /data\/(biisit|esittajat|artistialiakset)/); globalThis.SONGS=globalThis.BIISIT.filter(s=>!s.n); // elokuvilla on omat harhautuksensa (elokuvat/testi.cjs)
globalThis.shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
globalThis.rnd = a => a[Math.floor(Math.random() * a.length)];
globalThis.S={};
eval(fs.readFileSync(process.argv[2],'utf8')+';globalThis.pickDecoys=pickDecoys;globalThis.nz=nz;globalThis.mainA=mainA;');
const N=+process.argv[3]||6000, recs=[], shapes={}, codes={}; let t0=Date.now();
const fw=o=>(o.split(' – ').slice(1).join(' – ').toLowerCase().match(/[a-zåäö0-9']{3,}/)||[''])[0];const sig=(opts,i)=>{const lk=opts.filter((o,j)=>j!==i&&fw(o)===fw(opts[i])).length;const [a,t]=opts[i].split(' – ');const sa=opts.filter(o=>nz(o.split(' – ')[0])===nz(a)).length;const st=opts.filter(o=>nz(o.split(' – ').slice(1).join(' – '))===nz(t)).length;return sa+'a'+st+'t'+lk+'w';};
for(let k=0;k<N;k++){ if(k%20==0) S.cuse={}; const s=rnd(SONGS); const d=pickDecoys(s); const c=mainA(s.a)+' – '+s.t; if(d.length!==3) throw 'len';
  const opts=shuffle([c,...d]); if(new Set(opts.map(nz)).size<4) console.log('DUP',opts);
  recs.push({opts,ci:opts.indexOf(c)}); shapes[S.dshape]=(shapes[S.dshape]||0)+1; S.dcodes.forEach(x=>codes[x]=(codes[x]||0)+1);}
console.log('ms/q',(Date.now()-t0)/N);
console.log(shapes); console.log(Object.entries(codes).sort((a,b)=>b[1]-a[1]).map(x=>x.join(':')).join(' '));
const half=N/2, st={};
recs.slice(0,half).forEach(r=>r.opts.forEach((o,i)=>{const g=sig(r.opts,i);(st[g]??={n:0,c:0}).n++; if(i===r.ci) st[g].c++;}));
console.log(Object.entries(st).map(([g,v])=>g+' '+(v.c/v.n).toFixed(3)+' n'+v.n).join('\n'));
let hit=0; recs.slice(half).forEach(r=>{const ps=r.opts.map((o,i)=>(st[sig(r.opts,i)]||{c:1,n:4}).c/(st[sig(r.opts,i)]||{n:4}).n);const mx=Math.max(...ps);const b=r.opts.map((_,i)=>i).filter(i=>ps[i]===mx);const p=b[Math.floor(Math.random()*b.length)];if(p===r.ci)hit++;});
console.log('attacker acc',hit/half);
for(let i=0;i<12;i++){const r=recs[i];console.log(r.opts.map((o,j)=>(j===r.ci?'*':' ')+o).join(' | '));}
