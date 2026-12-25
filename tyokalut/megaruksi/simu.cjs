/* Megaruksin tasapainosimulaatio: botit pelaavat pelin oikealla koodilla ilman selainta, kello on keinotekoinen.
   node tyokalut/megaruksi/simu.cjs [matseja=600] [teema] [KANSIO]
   Aikamalli: juontaja (yksi neljästä) siirtää 5–13 s:ssa, katsoja viiveen 8 s jälkeen 5–15 s:ssa. Valintaan vastataan samoin.
   Botti: viiden ruudun ikkunat (hyökkäys + torjunta), ruudun vaikutus karkeasti, kohinaa ja huomaamatta jääviä uhkia. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const M = +process.argv[2] || 600, TEEMA = process.argv[3] || '', ROOT = process.argv[4] || path.join(__dirname, '../..');
let T = 0, tid = 0, ajast = [];
const el = () => { const e = { classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: {}, dataset: {}, children: [], firstChild: { textContent: '', remove() {} }, value: '', checked: true, append() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], setAttribute() {}, addEventListener() {}, focus() {}, offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 }; return e; };
const els = {}, $ = id => els[id] ??= el(); $('setTurn').value = 25; $('setBet').value = 25;
$('choice').querySelector = () => el(); $('next').querySelector = () => el();
const ctx = vm.createContext({ console, Math, JSON, Date, URLSearchParams, encodeURIComponent, encodeURI, location: { search: '?testi' }, localStorage: { getItem: () => null, setItem() {} },
  document: { getElementById: $, createElement: el, querySelector: () => null, head: el(), body: el() }, addEventListener() {}, requestAnimationFrame() {}, clearTimeout() {}, clearInterval() {}, setInterval: () => 0,
  setTimeout: (f, ms) => { ajast.push({ f, t: T + (ms || 0), i: tid++ }); return tid; }, performance: { now: () => T },
  JomaPisteet: { vara: v => v ? v + 2 : 0, viive: () => 8 }, JomaLataa: { poyta() {} }, JomaChat: { STREAMERS: [], clean: String, juotu: () => false, ok() {}, no() {} }, JomaKausi: { lue: () => ({}), kanava: (d, k) => d[k] ??= { all: {}, nights: {}, games: {} }, lisaa() {} }, JomaBaari: { VALMIS: 5, AIKA: 10, drink: () => ({ name: '', file: '' }) } });
ctx.window = ctx;
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/yhteiset/kello.js'), 'utf8'), ctx, { filename: 'kello.js' });
ctx.JomaKello.asetukset = () => ({ vuoro: 20, koko: 0 }); // tasapainomittaus ilman kokonaisajan rajaa
const dir = path.join(ROOT, 'js/megaruksi');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const aja = c => vm.runInContext(c, ctx);
aja(`drawBoard=()=>{};drawTeam=()=>{};buildBoard=()=>{};drawChoice=()=>{};choiceTick=()=>{};turnTick=()=>{};drawAll=()=>{};betTick=()=>{};toast=()=>{};record=()=>{};
  var LOPPU=null; finish=(w,how)=>{S.ended=true;LOPPU={w,how}}; if(typeof viivat==='function'){viivat=()=>{};piirraChatti=()=>{};}
  var VAIK={}; if(typeof vaikutus==='function'){const v0=vaikutus;vaikutus=(k,p,t,c)=>{VAIK[k]=(VAIK[k]||0)+1;if(/, \\+\\d XP$/.test(t))VAIK.ohi=(VAIK.ohi||0)+1;v0(k,p,t,c)}}
  var KAYT={}; {const o0=openChoice;openChoice=c=>{KAYT.ikk=(KAYT.ikk||0)+1;o0(c)}; const u0=useItem;useItem=(T,k,a)=>{const n=T.bag.length;u0(T,k,a);if(T.bag.length<n||S.ended)KAYT[k]=(KAYT[k]||0)+1};}
  var JUOMAT=0; addDrink=()=>{JUOMAT++}; addDrinkQuiet=()=>{};`);
/* botti pelin omassa näkyvyydessä */
aja(`
const BA=[0,1,6,40,400,1e6], BD=[0,.8,5,34,9000,1e5];
function ikkunat(k,o,W){let s=0;const x=k%N,y=Math.floor(k/N),v=3-o;
  for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]])for(let a=-4;a<=0;a++){let c=0,ok=1;for(let i=0;i<5;i++){const X=x+dx*(a+i),Y=y+dy*(a+i);if(X<0||Y<0||X>=N||Y>=N){ok=0;break}const q=Y*N+X;if(q===k)continue;const w=OWN[q];if(w===v||w<0){ok=0;break}if(w===o)c++}if(ok)s+=W[c+1]}
  return s}
let OWN=[];
let CAND=[];const paivita=()=>{OWN=[];const c=new Set();for(let k=0;k<400;k++){OWN[k]=ownerCell(k);if(OWN[k]>0){const x=k%N,y=Math.floor(k/N);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<N&&Y<N)c.add(Y*N+X)}}}CAND=[...c]};
function arvo(k,me){const op=3-me;return ikkunat(k,me,BA)*1.05+ikkunat(k,op,BD)*.9}
const PK={Ko:2,Ki:3,Kr:2,Va:4,Kv:2,To:4,Is:3,Ha:9,Ar:8,Po:4,Ba:3,Ku:4,Rä:4,Kä:4,Li:14,Ja:14,Mg:7,Py:3,Si:9,Ap:5};
function lisaArvo(p,me){let v=0;const c=Array.isArray(p.e)?p.e[Math.max(0,p.q.indexOf(0))]:p.e;v+=PK[c]||0;const t=me-1;
  if(p.aarre)v+=15;
  if(c==='Is'||c==='Kä'||c==='Rä'||c==='To'||c==='Ap'){const l=c==='Is'?(typeof iskulinja==='function'?iskulinja(p,t,1):[neighborDir(p,p.d)].filter(q=>q&&oppMarks([q],t).length)):oppMarks(neighbors(p),t);for(const q of l)v+=pieceLine(q,3-me)*4}
  if(c==='Ha'||c==='Si'){const n=neighborDir(p,p.d);if(n&&isEmpty(n)&&n.kind==='one')v+=Math.min(60,ikkunat(n.cells[0],me,BA)*.5)}
  return v}
function siirto(me,kohina,sokea){paivita();const l=[],cand=CAND.length?CAND:[189,190,209,210,168,231,188,211];
  for(const k of cand){const p=P(k);if(p.kind==='rock')continue;if(p.kind==='split'?p.q.every(o=>o):p.owner)continue;const r=S.reserved.get(p.id);if(r&&r.team!==me-1&&r.until>S.turnNo)continue;
    let v=Math.max(...p.cells.map(c=>arvo(c,me)))*(p.kind==='split'?.35:1);if(v>3000&&v<5e5&&Math.random()<sokea)v*=.004;
    l.push([k,(v+lisaArvo(p,me))*(1+(Math.random()-.5)*kohina)])}
  l.sort((a,b)=>b[1]-a[1]);return l}
const nn=k=>COLS[k%N]+(Math.floor(k/N)+1);
function uhka(o){let b=0,bk=-1;for(const k of CAND){const p=P(k);if(OWN[k]!==0||p.kind==='rock'||p.kind==='split')continue;const r=S.reserved.get(p.id);const v=ikkunat(k,o,[0,1,6,40,400,1e6]);if(v>b){b=v;bk=k}}return[b,bk]}
function paras(o,ig){let b=null,bv=0;for(const p of S.pieces){if((p.kind==='split'?0:p.owner)!==o||protectedP(p,'ability',o))continue;if(ig&&0)continue;const v=ikkunat(p.cells[0],o,BA);if(v>bv){bv=v;b=p}}return[bv,b]}
function BOTTI(){ // palauttaa komentolistan; ensimmäinen toimiva riittää
  const t=curTeam(),me=t+1,op=2-t,TT=S.T[t],m=siirto(me,.35,.12),c=[];paivita();
  const [oma]=uhka(me),[ou,ok]=uhka(op);const a=TT.cls&&TT.lvl>=2;
  if(oma>=1e6)return[nn(m[0][0])];
  if(a){const ult=TT.lvl>=5&&!TT.used.ult,cd=i=>!(TT.cd['a'+i]>0);const [vv,vp]=paras(op);
    if(TT.cls==='velho'&&cd(0)&&vp&&vv>=60&&ou>=300)c.push('kyky '+nn(vp.cells[0]));
    if(TT.cls==='velho'&&ult&&vp&&ou>=700)c.push(('kyky '+nn(vp.cells[0])+' ').repeat(1)+nn(vp.cells[0])+' '+nn(vp.cells[0]));
    if(TT.cls==='varas'&&TT.lvl>=3&&cd(1)&&vp&&(ou>=300||TT.lvl>=4))c.push('kyky '+nn(vp.cells[0]));
    if(TT.cls==='varas'&&ult&&vp&&ou>=700){const o2=S.pieces.filter(p=>p!==vp&&p.owner===op)[0];if(o2)c.push('kyky '+nn(vp.cells[0])+' '+nn(o2.cells[0]))}
    if(TT.cls==='rakentaja'&&cd(0)&&ok>=0&&ou>=300)c.push('kyky '+nn(ok));
    if(TT.cls==='ritari'&&TT.lvl>=3&&cd(1)&&ok>=0&&ou>=300)c.push('kyky '+nn(ok));
    if(TT.cls==='ritari'&&ult&&ou>=700)c.push('kyky');
    if(TT.cls==='rakentaja'&&TT.lvl>=4&&TT.archUsed!==S.turnNo){ // Arkkitehti: irrallinen merkki viereiseen avainruutuun
      let b=null,bv=350;for(const k of CAND){const p=P(k);if(OWN[k]!==0||p.kind!=='one'||!isEmpty(p)||ikkunat(k,me,BA)<350)continue;for(const q of neighbors(p)){if(q.kind!=='one'||q.owner!==me)continue;const c0=q.cells[0];OWN[c0]=0;const v=ikkunat(k,me,BA)-ikkunat(c0,me,BA)*.5;OWN[c0]=me;if(v>bv){bv=v;b=[c0,k]}}}
      if(b)c.push('siirra '+nn(b[0])+' '+nn(b[1]))}
    if(TT.cls==='rakentaja'&&TT.lvl>=3&&cd(1)&&ou<60&&oma>=40){const k1=uhka(me)[1];OWN[k1]=me;const k2=uhka(me)[1];OWN[k1]=0;if(k1>=0&&k2>=0&&P(k1).kind==='one'&&P(k2).kind==='one'&&k1!==k2)c.push('kyky '+nn(k1)+' '+nn(k2))}
  }
  const has=k=>TT.bag.includes(k);
  if(has('peili')&&!TT.mirror)c.push('peili');
  if(has('tupla')&&m.length>1){const e=m.filter(x=>isEmpty(P(x[0])));if(e.length>1&&(oma>=300||TT.bag.length>2)){// kaksi merkkiä samalle suoralle
     let b=null;const k1=uhka(me)[1];OWN[k1]=me;const k2=uhka(me);OWN[k1]=0;if(k2[0]>=1e6&&P(k1)!==P(k2[1]))c.push('tupla '+nn(k1)+' '+nn(k2[1]));else if(TT.bag.length>2&&P(e[0][0])!==P(e[1][0]))c.push('tupla '+nn(e[0][0])+' '+nn(e[1][0]))}}
  if(ou>=700){const [vv,vp]=paras(op);if(vp&&has('varasta'))c.push('varasta '+nn(vp.cells[0]));if(vp&&has('pommi'))c.push('pommi '+nn(vp.cells[0]));if(has('kivi')&&ou<1e6&&ITEMS.kivi.free)c.push('kivi '+nn(ok));if(has('jaadyta')&&oma>=300)c.push('jaadyta')}
  for(const x of m.slice(0,6))c.push(nn(x[0]));return c}
`);
const rnd = (a, b) => a + Math.random() * (b - a), q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
function kulu(ms) { const E = T + ms; for (;;) { ajast.sort((a, b) => a.t - b.t || a.i - b.i); if (!ajast.length || ajast[0].t > E) break; const a = ajast.shift(); T = Math.max(T, a.t); a.f(); } T = E; }
const pelaajat = ['ilaris', 'bb', 'cc', 'dd'], katsojat = Array.from({ length: 20 }, (_, i) => 'k' + i);
const miete = u => (u === 'ilaris' ? rnd(5, 13) : 8 + rnd(5, 15)) * 1000;
const S = aja('S'), R = [], uusi = fs.existsSync(dir + '/5-chat-ja-teemat.js');
let virhe = 0;
aja('S.channel="ilaris"; S.phase="lobby"');
for (let m = 0; m < M; m++) {
  ajast = []; Object.assign(S, { extra: 0, userPortals: [], afterChoices: null, warn: new Map(), drinkers: [] });
  const j = [0, 1, 2, 3].sort(() => Math.random() - .5).map(i => pelaajat[i]);
  S.teams = [[j[0], j[2]], [j[1], j[3]]]; j.forEach(u => S.names.set(u, u)); aja('S.phase="lobby"; toBet()');
  katsojat.forEach((k, i) => { if (Math.random() < .8) S.bets.set(k, { name: k, pick: i % 2 }); });
  if (TEEMA && uusi) aja(`S.teema=TEEMAT.find(t=>t.k===${JSON.stringify(TEEMA)})`);
  aja('KAYT.ikk=0; JUOMAT=0; LOPPU=null'); const t0 = T, e0 = aja('({...VAIK})').ohi || 0, aloitti = m % 2 ^ 0; aja('startMatch()'); const eka = aja('curTeam()');
  let g = 0;
  while (!aja('LOPPU') && g++ < 3000) {
    if (S.choice) { const c = S.choice, v = c.voters ? [...new Set(c.voters)] : []; if (!v.length) { kulu(25000); aja('closeChoice()'); continue; }
      const id = c.id, a = v.map(u => [u, miete(u) + 3000]).sort((x, y) => x[1] - y[1]); let ed = 0; for (const [u, t] of a) { kulu(t - ed); ed = t; if (S.choice?.id === id) aja('onChat')(u, u, String(c.nums[Math.floor(Math.random() * c.nums.length)])); } if (S.choice?.id === id) { kulu(8000); aja('closeChoice()'); } continue; }
    if (S.valissa) { kulu(500); continue; }
    if (uusi) { for (const k of katsojat) if (Math.random() < .12) aja('onChat')(k, k, '!tsemppaa ' + (Math.random() < .5 ? 1 : 2)); if (S.tap) for (const k of katsojat) if (!S.tap.votes.has(k) && Math.random() < .5) aja('onChat')(k, k, String(S.tap.opts[Math.floor(Math.random() * 3)].n)); }
    const u = aja('curPlayer()'), vuoro = S.turnId; kulu(miete(u));
    for (const c of aja('BOTTI()')) { aja('onChat')(u, u, c); if (S.turnId !== vuoro || S.choice || S.valissa || aja('LOPPU')) break; }
    if (S.turnId === vuoro && !S.choice && !S.valissa && !aja('LOPPU')) { virhe++; if (process.env.DBG) console.log('ei siirtoa', aja('BOTTI()').join(' | '), $('feed').innerHTML); aja('endTurn(true)'); }
  }
  const L = aja('LOPPU'); if (!L) { virhe++; if (process.env.DBG) console.log('jumi', S.turnNo, !!S.choice, S.valissa, ajast.length, !!S.afterChoices, S.choiceQ.length); continue; }
  R.push({ teema: S.teema?.n || '', eka, w: L.w, how: L.how, vuorot: S.turnNo + 1, min: (T - t0) / 60000, ikk: aja('KAYT.ikk'), cls: S.T.map(t => t.cls), lvl: S.T.map(t => t.lvl), kivia: S.T.map(t => t.chatMerkit || 0), juo: aja('JUOMAT'), tap: Math.max(0, Math.ceil((S.turnNo - 5) / 8)) });
}
const pros = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '-', ka = f => (R.reduce((s, r) => s + f(r), 0) / R.length).toFixed(2);
console.log('matseja', R.length, 'jumeja', virhe, '| aloittaja voitti', pros(R.filter(r => r.w === r.eka).length, R.length), '| Ristit', pros(R.filter(r => !r.w).length, R.length));
console.log('vuoroja 10/25/50/75/90 %', [.1, .25, .5, .75, .9].map(p => q(R.map(r => r.vuorot), p)).join('/'), '| min', [.1, .25, .5, .75, .9].map(p => q(R.map(r => r.min), p).toFixed(1)).join('/'));
console.log('ikkunoita/matsi', ka(r => r.ikk), '| juomia matsin aikana', ka(r => r.juo), '| chatin merkkejä', ka(r => r.kivia[0] + r.kivia[1]), '| voittajan', ka(r => r.kivia[r.w]), '| taso≥3', pros(R.flatMap(r => r.lvl).filter(l => l >= 3).length, 2 * R.length), 'taso 5', pros(R.flatMap(r => r.lvl).filter(l => l >= 5).length, 2 * R.length));
const luokat = {}; for (const r of R) if (r.cls[0] && r.cls[1] && r.cls[0] !== r.cls[1]) r.cls.forEach((c, t) => { const x = luokat[c] ??= [0, 0]; x[0] += r.w === t; x[1]++; });
console.log('luokat', Object.entries(luokat).map(([k, [a, b]]) => `${k} ${pros(a, b)} (${b})`).join(', '));
const te = {}; for (const r of R) (te[r.teema] ??= []).push(r);
if (Object.keys(te).length > 1) for (const [k, l] of Object.entries(te)) console.log(' ', k.padEnd(16), l.length, 'aloittaja', pros(l.filter(r => r.w === r.eka).length, l.length), 'vuoroja', q(l.map(r => r.vuorot), .5), 'min', q(l.map(r => r.min), .5).toFixed(1), 'ikk', (l.reduce((s, r) => s + r.ikk, 0) / l.length).toFixed(1));
console.log('vaikutukset', JSON.stringify(aja('VAIK')), '\nesineet', JSON.stringify(aja('KAYT')), '| lopputavat', JSON.stringify(R.reduce((o, r) => (o[r.how] = (o[r.how] || 0) + 1, o), {})));
