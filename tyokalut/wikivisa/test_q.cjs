globalThis.WIKI = JSON.parse(require('fs').readFileSync('/tmp/wv/wiki.json','utf8'));
eval(require('fs').readFileSync('/tmp/wvs/wiki_q.js','utf8') + ';globalThis.WQ=WQ;');
const out = [], fails = {};
for (const d of [1,2,3]) { WQ.setDiff(d);
  for (const t of WQ.TOPICS) { WQ.reset(); for (let i = 0; i < 30; i++) { const q = WQ.make(t); if (!q) { fails[t+d]=(fails[t+d]||0)+1; continue; } out.push([d,t,q]); } }
  for (const s of ['suosio','kuka olen','vuosiluku','lause','järjestä','valhe','kartta','zoom','lahimmas','nimittaja','arvaa','kilpa']) for (const t of WQ.TOPICS) { const q = WQ.make(t, s); if (!q) fails[s+t+d]=(fails[s+t+d]||0)+1; else out.push([d,t,q]); }
}
// per-type generation test
for (const ty of WQ.types) { let ok=0, n=0; for (const d of [1,2,3]) { WQ.setDiff(d); for (const tp of ty.topics.concat(['Sekalainen'])) for (let i=0;i<8;i++){ n++; try{ const q=ty.make(tp); if(q) ok++; }catch(e){ console.log('ERR',ty.id,e.message); break;} } } if (ok/n < .6) console.log('weak', ty.id, ok, n); }
console.log('fails', fails);
const by = {}; out.forEach(([d,t,q]) => (by[q.type] ??= []).push(q));
for (const [k, v] of Object.entries(by)) { const q = v[Math.floor(Math.random()*v.length)]; console.log(`[${k}] ${q.text} ${q.sub? "("+q.sub+")":""}\n   ${(q.opts||[]).map((o,i)=>(i===q.correct?'*':'')+o).join(' | ')}  => ${q.ans}\n   ${q.fact||JSON.stringify(q.facts)||''} ${q.clues? q.clues.join(' / '):''}`); }
