/* Wiki-visa: 7-nirmo.js (pelin osat ladataan järjestyksessä, ks. README "Tiedostorakenne"). */
/* ---------- Nirmo AI -juontaja (Nirmo-Baaripoyta-paketti, Ilari 18.12.) ----------
   Kultamaskinen pukki yläkulmassa: peliselostus ja baaripöydän nimikuittaukset valmiista repliikeistä (ei kielimallia).
   Ääni: paikallinen Piper-palvelu (nirmo/puhe/nirmo_puhe.py, 127.0.0.1:8643). Ilman sitä vain paketin ääninäytteet tai pelkkä teksti.
   Ei koskaan puhetta arvattavan biisin tai äänestyksen päälle. Yksi puhejono pelille. */
const Nirmo = (() => {
  const DATA = globalThis.NIRMO_DATA, LINES = DATA.lines, WAV = DATA.wav;
  { const MUS = /biis|kappale|soi|musa|levy|kuunt|sävel|laulu|genre|rumpu|kitara|basso|nuot|melodi|kertosä|radio|\bdj|bändi|korva|äänilev|kasetti|lirkut|rallat|tanssi|diskos|tahti|keik|\bhit(?:ti|in|it|tiä)|orkest|kuoro|sopraan|kapellim|mikrofon|B-puoli/i, ADD = {"welcome": ["Hyvää iltaa, Oulun joulutunturilta! Tänään ei kuunnella, tänään tiedetään. Wiki-visa alkaa.", "Tervetuloa Wiki-visaan! Mä luin koko Wikipedian viime yönä. No, ainakin sisällysluettelon.", "Hei kaikki, Nirmo täällä. Kultamaski kiiltää ja tietosanakirja on auki.", "Iltaa, tietäjät ja arvaajat! Tontut tarkistivat faktat, mä tarkistan juomat.", "Tervetuloa! Muistakaa: Wikipedia ei valehtele, mutta te saatte yrittää."], "close": ["Yksi ääni ratkaisi! Tiukempaa kuin pukin aikataulu jouluaattona.", "Täpärä! Tieto ja arvaus kävivät melkein tasan.", "Nyt meni hiuksenhienosti. Mä melkein laitoin silmälasit päähän."], "all": ["Kaikki oikein! Tässä chatissa istuu kokonainen tietosanakirja.", "Täysosuma koko joukolle! Baarimikko sai vapaaillan.", "Jokainen tiesi. Ootteko te salaa lukeneet samaa artikkelia?", "Kaikki oikein! Wikipedian toimittajat itkevät ylpeydestä."], "none": ["Ei yhtään oikeaa! Tää fakta oli piilotettu syvälle alaviitteisiin.", "Nolla oikein. Mäkin jouduin tarkistamaan sen kahdesti.", "Kukaan ei tiennyt! Onneksi baaripöytä tietää, mitä tehdä.", "Tyhjä taulu. Petteri-poro olisi arvannut paremmin, ja se lukee vain karttoja."], "streak": ["Kolme oikein putkeen! Chat lukee kuin professori.", "Kolmas oikea peräkkäin. Tunturin kirjastonhoitaja nostaa hattua."], "finish": ["Siinä se oli! Pisteet on laskettu ja lähteet tarkistettu.", "Visa päättyi. Kiitos kaikille, ja muistakaa lukea huomenna yksi artikkeli lisää.", "Se oli tässä! Tietäjät palkittu, janoiset juotettu. Hyvää yötä tunturilta.", "Viimeinen kysymys on kysytty. Kiitos pelaajille, maski kiiltää ylpeydestä."], "named": ["{nimi}, sun vastaus oli hyvä arvaus. Väärä, mutta hyvä.", "{nimi}, lähde puuttuu! Lasi kuitenkin löytyy.", "Kato nyt, {nimi}. Wikipedia oli eri mieltä.", "{nimi}, tieto oli lähellä. Ehkä naapuriartikkelissa.", "{nimi}, tänään opittiin jotain uutta. Kippis sen kunniaksi.", "{nimi}, sä menit oikeaan maanosaan, mutta väärään maahan.", "{nimi}, tämä oli muokkaussota, jonka sä hävisit.", "Hei {nimi}, faktantarkistus on valmis. Tulos: kippis."], "solo": ["Vain yksi erehtyi. Hän saa koko pöydän ja kaikki alaviitteet.", "Yksinäinen arvaaja baarissa. Pidetään hänelle seuraa ajatuksissa."], "general": ["Pieni lukupiiri istahti baariin. Aiheena: miksi vastasin noin?", "Muutama tietäjä eksyi samaan suuntaan. Yhteinen lähde, yhteinen lasi.", "Pöytään kerääntyi pieni toimituskunta. Korjaukset tehdään kippistämällä."], "group": ["Iso porukka baarissa! Tästä tulee pitkä keskustelusivu.", "Koko pöytä täynnä. Kysymys taisi olla vaikeampi kuin näytti.", "Puolet chatista pöydässä! Mä varasin tietosanakirjan, olis pitänyt varata koko kirjasto."]};
    for (const k of Object.keys(LINES)) { LINES[k] = LINES[k].filter(s => !MUS.test(s)).concat(ADD[k] || []); } }
  const TTS = 'http://127.0.0.1:8643';
  const QUIET = new Set(['read', 'vote', 'grace', 'gvote', 'gdone', 'rvote', 'counting']);
  const TABLE = new Set(['named', 'solo', 'general', 'group']);
  const BAG_KEY = 'nirmo_pussit', NONAME_KEY = 'nirmo_einimea', GAP = 6000;
  const BADW = /(vittu|perkel|saatan|helvet|paska|huora|homo|neek|nig+|fag|fuck|shit|cunt|bitch|kyrp|mulk|pillu|kikkel|natsi|nazi|hitler|porn|sex)/i;
  const GL = (() => { const PINNAT = ['nirmo/tausta.webp', 'nirmo/pukki.webp']; 
// Relief geometry in source pixels. The collar blends the neck joint into the ribcage.
const makeSanta = function makeSanta(gl, program, texture){
 const C=208,R=150, verts=[],idx=[];
 const sq=x=>x*x,clip=x=>Math.min(1,Math.max(0,x));
 const smooth=(a,b,x)=>{const u=clip((x-a)/(b-a));return u*u*(3-2*u)};
 const bell=(x,y,w,h)=>Math.exp(-sq(x/w)-sq(y/h));
 function surface(x,y){
   const a=Math.abs(x);
   const face=1-smooth(.91,1.3,sq(x/162)+sq((y-384)/190));
   const muzzle=bell(x,y-470,126,60)*6;
   const nose=bell(x,y-389,23,60)*29+bell(x,y-411,33,24)*33;
   const cheek=bell(a-87,y-392,47,38)*24;
   const brows=bell(a-82,y-292,70,25)*14;
   const sockets=-19*bell(a-72,y-349,55,18);
   const chin=bell(x,y-526,59,46)*10;
   const skull=44+175*Math.sqrt(Math.max(.04,1-sq(x/217)-sq((y-354)/353)));
   const front=skull+(muzzle+nose+cheek+brows+sockets+chin)*face;
   const cap=66+170*Math.sqrt(Math.max(.035,1-sq(x/281)-sq((y-202)/216)));
   const beard=98+144*bell(x,y-663,200,279)+16*bleed(a,y);
   const body=35+65*bell(x,y-848,446,560)+36*bell(a-336,y-607,176,112);
   const hairWeight=smooth(395,605,y)*(1-smooth(695,1010,y))*(1-smooth(163,293,a));
   const mix=(a,b,t)=>a+(b-a)*t;
   const crown=mix(front,cap,1-smooth(194,262,y));
   const hatEnd=1-smooth(.78,1.65,sq((x-338)/120)+sq((y-430)/141));
   const bobble=14+72*Math.sqrt(Math.max(.05,1-sq((x-343)/92)-sq((y-443)/86)));
   let z=mix(crown,beard,smooth(470,622,y));
   const joint=Math.max(1-smooth(518,781,y+a*.28),hairWeight*.89,hatEnd);
   z=mix(body,z,joint);
   z=mix(z,bobble,hatEnd);
   return [z,joint,hairWeight,hatEnd];
 }
 function bleed(a,y){return Math.sin(a*.061+y*.025)*.3+Math.sin(a*.039-y*.015)*.6}
 for(let r=0;r<=R;r++)for(let c=0;c<=C;c++){
   const x=c/C*1536-764, y=r/R*1024;
   const [z,head,beard,hat]=surface(x,y);
   const dx=(surface(x+3,y)[0]-surface(x-3,y)[0])/6;
   const dy=(surface(x,y+3)[0]-surface(x,y-3)[0])/6;
   verts.push(x,y,z,head,beard,hat,-dx,-dy,1);
   if(r<R&&c<C){const a=c+r*(C+1),b=a+C+1;idx.push(a,b,a+1,b,b+1,a+1)}
 }
 const vertex=`#version 300 es
   in vec3 position, weight, normals;
   uniform vec4 jointMotion, stage, cloth;
   out vec2 uv;
   out vec3 norm;
   out vec3 local;
   mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   void main(){
     uv=(position.xy+vec2(764.,0.))/vec2(1536.,1024.);
     float x=position.x,y=position.y;
     float yaw=jointMotion.x, pitch=jointMotion.y, roll=jointMotion.z;
     vec3 p=position-vec3(0.,510.,0.);
     vec3 n=normalize(normals);
     p.yz=rot(-pitch)*p.yz;
     p.xz=rot(-yaw)*p.xz;
     p.xy=rot(roll)*p.xy;
     n.yz=rot(-pitch)*n.yz;
     n.xz=rot(-yaw)*n.xz;
     n.xy=rot(roll)*n.xy;
     vec3 spun=p+vec3(0.,510.,0.);
     p=mix(position,spun,weight.x);
     // A soft pennant tip, spring lag and air drag across the lower beard.
     p.xy+=weight.z*cloth.xy;
     p.x+=weight.y*(cloth.z+1.6*sin(y*.021+stage.w*2.35))*smoothstep(530.,810.,y);
     p.y+=weight.y*(cloth.w+jointMotion.w*1.6)*smoothstep(550.,741.,y);
     p.y+=stage.z*(1.-smoothstep(730.,1050.,y));
     p.x+=stage.z*.21;
     // Off-axis portrait projection, with the input calibrated to the rest pose.
     vec2 corner=vec2(0.,410.);
     float focal=3800.;
     float d=focal-p.z;
     vec2 lens=corner+(p.xy-corner)*(focal-position.z)/d;
     vec2 point=vec2(stage.x,35.)+lens*stage.y;
     gl_Position=vec4((point/vec2(960.,540.)-1.)*vec2(1.,-1.)*d,-p.z*.001*d,d);
     norm=n;local=position;
   }`;
 const frag=`#version 300 es
   precision highp float;
   in vec2 uv;
   in vec3 norm;
   in vec3 local;
   uniform vec4 jointMotion,stage;
   uniform sampler2D hero;
   out vec4 color;
   void main(){
     vec4 raw=texture(hero,uv);
     if(raw.a<.017)discard;
     vec3 c=raw.rgb;
     vec3 n=normalize(norm);
     float sun=dot(n,normalize(vec3(-.69,-.38,.89)));
     float gold=smoothstep(.10,.24,c.r-c.b)*smoothstep(.31,.60,c.r)
             *(1.-smoothstep(141.,161.,abs(local.x)))*smoothstep(228.,267.,local.y)
             *(1.-smoothstep(530.,575.,local.y));
     vec3 spec=reflect(vec3(0.,0.,-1.),n);
     vec3 warm=normalize(vec3(-.65,-.28,1.));
     vec3 ice=normalize(vec3(.71,-.34,.9));
     float glint=pow(max(0.,dot(spec,warm)),36.)*.21;
     float frost=pow(max(0.,dot(spec,ice)),29.)*.18;
     float bar=1.-smoothstep(.01,.13,abs(spec.x-.54));
     float signal=jointMotion.w;
     float pulse=sin(stage.w*3.2)*.012+sin(stage.w*6.2)*.006;
     c*=.992+sun*.029+vec3(.034,.009,-.005)+pulse+gold*(sun*.055+signal*.033);
     c+=gold*(glint*vec3(1.,.79,.39)+frost*vec3(.63,.82,1.)+bar*.041);
     float bounce=(1.-smoothstep(160.,382.,length(local.xy-vec2(-184.,369.))));
     c+=bounce*vec3(1.,.48,.21)*(.02+.032*signal);
     color=vec4(c,smoothstep(.01,.975,raw.a));
   }`;
 const prog=program(vertex,frag);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const v=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 for(const [i,name] of ['position','weight','normals'].entries()){
   const loc=gl.getAttribLocation(prog,name);
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);
 }
 const buf=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
 gl.bindVertexArray(null);
 const uniforms=['jointMotion','stage','cloth'].map(k=>gl.getUniformLocation(prog,k));
 return (jointMotion,stage,cloth)=>{
   gl.useProgram(prog);
   gl.bindVertexArray(vao);gl.bindTexture(gl.TEXTURE_2D,texture);
   [jointMotion,stage,cloth].forEach((a,i)=>gl.uniform4fv(uniforms[i],a));
   gl.enable(gl.DEPTH_TEST);
   gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
   gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
 }
};


const clamp=x=>Math.max(0,Math.min(x,1));
function smooth(a,b,x){const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
const pulse=(t,a,b,r=.36)=>smooth(a,a+r,t)*(1-smooth(b-r,b,t));
const peak=(t,c,r)=>Math.exp(-((t-c)**2)/(r*r));
const {sin,cos}=Math;
const rms=(t)=>((globalThis.PUHE?.envelope[Math.round(t*100)]||0)/255);
function motion(t,live){
  const read=live?live.read:pulse(t,5.04,7.7,.67)+pulse(t,13.7,15.78,.6);
  const a=live?live.level:rms(t);
  const rise=live?a:(a+rms(t-.07)+rms(t-.15)+rms(t-.21))*.25;
  const speak=live?live.level:pulse(t,.38,5.62)+pulse(t,6.85,13.66)+pulse(t,15.41,17.4)+pulse(t,17.98,20.13)+pulse(t,20.68,22.17);
  const laugh=live?0:pulse(t,20.61,22.26,.21);
  const adlib=live?0:peak(t,1.04,.26)+peak(t,2.52,.23)+peak(t,4.27,.4)+peak(t,7.56,.42)+peak(t,9.97,.31)+peak(t,11.12,.2)+peak(t,12.58,.26)+peak(t,15.88,.18)+peak(t,16.76,.25)+peak(t,18.55,.34)+peak(t,19.36,.3);
  const look=.036*sin(1.48*t)+.014*sin(t*3.3)+.27*read+.027*speak*cos(2*t);
  const pitch=.014*sin(t*2.7)+.096*read+.053*adlib+.054*(rise-.45)+laugh*(.071*sin(14*t)-.047);
  const tilt=.018*sin(t*1.6)+.012*sin(t*2.08)+.058*read-.031*speak*cos(t*1.97);
  const breath=5.5*sin(t*1.92)+1.4*cos(t*3.82)-5*rise-3*adlib+laugh*7*sin(14*t);
  const framed=live?0:pulse(t,4.4,22.48,1.9);
  return {joint:[look,pitch,tilt,a],stage:[954-217*framed+9*sin(t*.71),1.225+.009*sin(.45*t)+.024*framed,breath,t],
    cloth:[5*sin(2.4*t-.38)+7*read,3*sin(t*3.48)+4*adlib+7*laugh*cos(t*14.2),3.7*sin(2.03*t)-8*read,3.8*cos(3.13*t)+5*laugh*cos(t*13.9)]};
}
async function landscape(output){
 const canvas=document.createElement('canvas');
 canvas.width=output.width;canvas.height=output.height;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL 2 puuttuu. Käytä MP4-tiedostoa.');
 const shader=(type,source)=>{
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   return s;
 };
 const program=(v,f)=>{
   const p=gl.createProgram();
   gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   return p;
 };
 const tex=await Promise.all(PINNAT.map(async src=>{
   const img=new Image();img.src=src;await img.decode();
   const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
   return texture;
 }));
 const sky=program(`#version 300 es
 out vec2 uv;
 void main(){
   vec2 pos=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
   uv=vec2(.5+pos.x*.5,.5-pos.y*.5); gl_Position=vec4(pos,0.,1.);
 }`,`#version 300 es
 precision highp float; in vec2 uv;
 uniform sampler2D img; uniform float t; out vec4 color;
 void main(){
   float slide=smoothstep(4.4,6.3,t)*(1.-smoothstep(20.58,22.48,t));
   vec2 p=(uv-.5)*(.941-.006*sin(.35*t))+vec2(.48+.042*slide+.003*cos(.64*t),.5+.003*sin(.2*t));
   vec3 c=texture(img,p,.73).rgb;
   float x=p.x,y=p.y;
   float ribbon=.133+.04*sin(8.*x+sin(t*.19))+.02*cos(21.*x+t*.27);
   float valley=1.-smoothstep(.15,.295,y);
   float shimmer=.3+.3*sin(24.*x+.71*t)+.37*cos(t*.5+7.*x)+.08*sin(x*71.+.5*t);
   c+=vec3(.012,.148,.115)*exp(-abs(y-ribbon)*25.)*shimmer*valley;
   c.g+=max(0.,c.g-c.r)*.18*shimmer*valley;
   float flame=.93+.045*sin(t*4.5)+.013*sin(t*9.2);
   float windowGlow=exp(-length((p-vec2(.113,.55))*vec2(8.,6.)));
   c+=vec3(.127,.049,.004)*windowGlow*flame;
   c*=vec3(.89,.94,.98)*(.98-.52*dot(uv-.5,uv-.5));
   color=vec4(c,1.);
 }`);
 const flakes=program(`#version 300 es
 precision highp float;
 uniform float t,layer,width;out float opacity,blur;
 float rand(float x){return fract(sin(x*91.129+12.37)*16214.774);}
 void main(){
   float k=float(gl_VertexID)+layer*3781.;
   float z=rand(k+5.4);
   float fall=(.047+.056*rand(k+2.6))*(.6+z*.55+layer*.95);
   float y=mod(rand(k)*1.12+t*fall,1.12)-.06;
   float x=mod(rand(k+8.)*1.13+.018*t*(1.+z+layer)+.014*sin(t*1.4+k)+.02*sin(y*4.+t*.6),1.13)-.065;
   gl_Position=vec4(x*2.-1.,1.-y*2.,0.,1.);
   float radius=1.65+z*z*3.+layer*(2.+21.*pow(z,6.));
   gl_PointSize=radius*width/1920.;
   opacity=(.31+.45*rand(k+1.))*(1.-layer*.29)*(1.-.55*smoothstep(8.,20.,radius));
   blur=smoothstep(4.,15.,radius);
 }`,`#version 300 es
 precision highp float;
 in float opacity,blur;out vec4 color;
 void main(){
   float r=length(gl_PointCoord-.5)*2.;
   color=vec4(.91,.97,1.,opacity*(1.-smoothstep(.46-.42*blur,1.,r)));
 }`);
 const snow=(t,layer)=>{
   gl.useProgram(flakes);
   gl.uniform1f(gl.getUniformLocation(flakes,'t'),t);
   gl.uniform1f(gl.getUniformLocation(flakes,'width'),canvas.width);
   gl.uniform1f(gl.getUniformLocation(flakes,'layer'),layer);
   gl.drawArrays(gl.POINTS,0,layer?156:1840);
 };
 const santa=makeSanta(gl,program,tex[1]);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 return function frame(t,live){
   gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
   gl.useProgram(sky);gl.bindTexture(gl.TEXTURE_2D,tex[0]);
   gl.uniform1f(gl.getUniformLocation(sky,'t'),t);gl.drawArrays(gl.TRIANGLES,0,3);
   snow(t,0);
   const p=motion(t,live);
   santa(p.joint,p.stage,p.cloth);
   snow(t,1);
   return canvas;
 };
}

 return landscape; })();
  let ui = null, cur = null, queue = [], epoch = 0, lastEnd = 0, voice = null, voiceAt = 0, warned = false;
  let actx = null, gain = null, an = null, abuf = null, scene = null, out = null, rafH = 0, clock = 0, level = 0, hideT = 0;
  const G = { streak: 0, said: new Set(), last: new Map(), round: 0, samples: new Set(), lastRes: -9, resQi: -1 };
  const noName = new Set((() => { try { return JSON.parse(localStorage.getItem(NONAME_KEY) || '[]').map(k => String(k).toLowerCase()); } catch { return []; } })());
  const named = p => ![p.id, p.u].some(k => k != null && noName.has(String(k).toLowerCase())); // !nimi pois -esto, kirjainkoosta riippumatta
  const inGame = () => !$('game').classList.contains('hidden');
  const onNirmo = () => S.channel === 'nirmo' || S.joined === 'nirmo' || !!window.__nirmoTest; // vain kanavalla #nirmo
  const active = () => onNirmo() && !PREFS.nirmoOff;
  const canSpeak = () => active() && inGame() && !QUIET.has(S.phase) && PREFS.nirmoTalk !== false;

  /* repliikit: sekoitettu pussi per tyyppi, muistetaan selaimessa, joten sama lause tulee vasta kun kaikki on käytetty */
  function draw(cat, ok = () => true) {
    const L = LINES[cat]; if (!L?.length) return null;
    let bags = {}; try { bags = JSON.parse(localStorage.getItem(BAG_KEY)) || {}; } catch {}
    let bag = (bags[cat] || []).filter(i => i < L.length);
    if (!bag.some(i => ok(L[i]))) bag = shuffle(L.map((_, i) => i));
    const j = bag.findIndex(i => ok(L[i])); if (j < 0) return null;
    const s = L[bag.splice(j, 1)[0]]; bags[cat] = bag; try { localStorage.setItem(BAG_KEY, JSON.stringify(bags)); } catch {}
    return s;
  }
  const sampleOnly = () => voice === false && !PREFS.nirmoMute;
  function line(cat, name) { // ilman puhepalvelua käytetään valmista ääninäytettä, jos sitä ei ole vielä kuultu tässä pelissä
    const fit = s => !name || s.length - 6 + name.length <= 128;
    const smp = sampleOnly() && LINES[cat].find(s => WAV[s] && fit(s) && !G.samples.has(s));
    if (smp) G.samples.add(smp);
    const s = smp || draw(cat, s => fit(s) && !(sampleOnly() && WAV[s]));
    return s && (name ? s.replace('{nimi}', name) : s);
  }
  function speechName(n) { // vain siisti, lausuttava nimimerkki: Pekka_92 -> Pekka, TuopinTeemu -> Tuopin Teemu
    if (!n || BADW.test(n)) return null;
    const s = String(n).replace(/[_.]+/g, ' ').replace(/\d+/g, ' ').replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').replace(/\s+/g, ' ').trim();
    return /^\p{L}[\p{L}\d -]{0,20}$/u.test(s) && !BADW.test(s) && s.split(' ').some(w => w.length >= 3) ? s.replace(/(^|\s)(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase()) : null; // hevi heikki -> Hevi Heikki
  }

  /* käyttöliittymä */
  function build() {
    if (ui) return ui;
    ui = document.createElement('div'); ui.id = 'nirmo'; ui.hidden = true; ui.dataset.side = 'right';
    ui.innerHTML = '<div class="nm-face"><img src="nirmo/kasvo.webp" alt=""><canvas width="320" height="180" aria-hidden="true"></canvas></div>'
      + '<div class="nm-voice"><b><i class="nm-led"></i>Nirmo AI</b><span class="nm-say"></span></div>'
      + '<button type="button" class="nm-mute" title="Mykistä Nirmo (M)" aria-label="Mykistä Nirmo"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="spk" d="M4 9h4l5-4v14l-5-4H4z"/><path class="on" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/><path class="off" d="M16 9l6 6M22 9l-6 6"/></svg></button>';
    document.body.append(ui);
    ui.querySelector('.nm-mute').onclick = () => mute(!PREFS.nirmoMute);
    syncMute();
    const cv = ui.querySelector('canvas');
    try { out = cv.getContext('2d', { alpha: false }); GL(cv).then(f => { scene = f; ui.classList.add('gl'); loop(); }).catch(() => {}); } catch {}
    return ui;
  }
  function syncMute() { if (!ui) return; const m = !!PREFS.nirmoMute; ui.classList.toggle('muted', m); const b = ui.querySelector('.nm-mute'); b.setAttribute('aria-pressed', m); b.title = m ? 'Nirmon ääni on mykistetty – paina palauttaaksesi (M)' : 'Mykistä Nirmo (M)'; b.setAttribute('aria-label', m ? 'Palauta Nirmon ääni' : 'Mykistä Nirmo'); }
  // puhe loppuu kesken ilman napsahdusta ja musiikki palaa
  function vaiti(it) {
    try { it.src.onended = null; const t = actx.currentTime; gain.gain.setTargetAtTime(0, t, .02); it.src.stop(t + .12); } catch {}
    it.src = null; JomaVol.vaimenna(false);
  }
  function mute(m) { PREFS.nirmoMute = !!m; savePrefs(); syncMute(); if (m && cur?.src) { clearTimeout(cur.timer); vaiti(cur); cur.timer = setTimeout(() => finish(epoch), 2500); } const c = $('nMute'); if (c) c.checked = !!m; }
  function place() {
    if (!ui || ui.hidden) return;
    let side = PREFS.nirmoSide || 'auto';
    if (side === 'auto') side = Bar.visible() ? 'left' : !$('ov').classList.contains('hidden') ? 'right' : 'mid';
    ui.dataset.side = side;
    // kapeammilla näytöillä hahmo pidetään kapeana otsikoiden vieressä; baaripöydässä (video oikealla) otsikko siirtyy hahmon ja videon väliin
    const inBar = Bar.visible(), cap = innerWidth < 1700 && (inBar || !$('ov').classList.contains('hidden')), st = cap && innerWidth <= 1100;
    ui.classList.toggle('cap', cap); ui.classList.toggle('stack', st); document.body.classList.toggle('nm-bar', cap && inBar && side === 'left');
    if (cap) document.body.style.setProperty('--nmw', st ? '214px' : '380px');
    const alla = inBar && side === 'left'; document.body.classList.toggle('nirmo-on', alla); // baarin chat alkaa Nirmon ruudun alta
    if (alla) document.body.style.setProperty('--nmb', Math.round(ui.offsetTop + ui.offsetHeight - $('bar').offsetTop + 10) + 'px');
    if (side === 'mid') { const m = $('media')?.getBoundingClientRect(); const x = m && m.width > 200 ? Math.max(12, m.right - ui.offsetWidth - 16) : innerWidth - ui.offsetWidth - 16; ui.style.left = Math.round(x) + 'px'; }
    else ui.style.left = '';
  }
  function loop() { cancelAnimationFrame(rafH); rafH = requestAnimationFrame(frame); }
  function frame(now) {
    rafH = 0; if (!scene || !ui || ui.hidden || document.hidden) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (now - clock > 40) {
      let lv = 0;
      if (an && cur?.src) { an.getFloatTimeDomainData(abuf); let s = 0; for (let i = 0; i < abuf.length; i++) s += abuf[i] * abuf[i]; lv = Math.min(1, Math.sqrt(s / abuf.length) * 5); }
      else if (cur && !cur.src) lv = .25 + .25 * Math.sin(now / 90); // tekstirepliikki: kevyt nyökkäily
      level += (lv - level) * .45;
      const read = cur ? Math.max(0, 1 - (now - cur.t0) / 650) : 0;
      try { out.drawImage(scene(calm ? 1 : now / 1000, { read: calm ? 0 : read, level: calm ? 0 : level }), 0, 0); } catch { scene = null; ui.classList.remove('gl'); return; }
      clock = now;
    }
    if (!calm || cur) rafH = requestAnimationFrame(frame);
  }
  function bubble(text) { if (!ui) return; clearTimeout(hideT); ui.querySelector('.nm-say').textContent = text; ui.classList.add('talk', 'speaking'); place(); }
  function unbubble(ms = 1400) { if (!ui) return; ui.classList.remove('speaking'); clearTimeout(hideT); hideT = setTimeout(() => { ui.classList.remove('talk'); place(); }, ms); }
  function hl(u, on) { document.querySelectorAll('#bar .jp-seat.nirmo-hl').forEach(li => li.classList.remove('nirmo-hl')); if (on && u) [...document.querySelectorAll('#bar .jp-seat')].find(li => li.dataset.id === String(u))?.classList.add('nirmo-hl'); }
  const seatVisible = u => Bar.visible() && Bar.current().some(p => p.u === u);

  /* ääni */
  function unlock() {
    try {
      actx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (!gain) { gain = actx.createGain(); an = actx.createAnalyser(); an.fftSize = 1024; abuf = new Float32Array(an.fftSize); gain.connect(an); an.connect(actx.destination); }
      gain.gain.value = (PREFS.nirmoVol ?? 85) / 100; if (actx.state === 'suspended') actx.resume();
    } catch {}
  }
  async function check(force) { // onko puhepalvelu käynnissä
    if (!force && voice !== null && Date.now() - voiceAt < 60000) return voice;
    voiceAt = Date.now();
    try { const r = await fetch(TTS + '/tila', { signal: AbortSignal.timeout(2500) }); voice = r.ok; } catch { voice = false; }
    const st = $('nStat'); if (st) st.textContent = voice ? 'Ääni: Nirmon miesääni (Piper) on käytössä ✓' : 'Ääni: puhepalvelu ei ole käynnissä. Nirmo käyttää valmiita ääninäytteitä ja näyttää muut repliikit tekstinä. Asenna ääni kerran: nirmo/puhe/Asenna-aani.bat';
    return voice;
  }
  const spoken = s => { const t = s.replace(/!juoma\b/g, 'huutomerkki juoma'); return t.length <= 130 ? t : s; };
  async function audioFor(text) {
    if (PREFS.nirmoMute) return null;
    if (!actx) unlock();
    if (!actx) return null;
    if (actx.state !== 'running') { await Promise.race([actx.resume().catch(() => {}), new Promise(r => setTimeout(r, 600))]); if (actx.state !== 'running') return null; } // selain ei anna ääntä: repliikki näytetään tekstinä
    if (voice === false && Date.now() - voiceAt > 15000) check(true); // palvelu voi olla taas pystyssä: seuraava repliikki saa äänen
    if (voice !== false) {
      try {
        const r = await fetch(TTS + '/puhu', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: spoken(text), signal: AbortSignal.timeout(9000) });
        if (r.ok) { voice = true; return await actx.decodeAudioData(await r.arrayBuffer()); }
        if (r.status >= 500) throw 0;
      } catch { voice = false; voiceAt = Date.now(); }
    }
    if (WAV[text]) { try { const r = await fetch('nirmo/aani/' + WAV[text] + '.ogg', { signal: AbortSignal.timeout(8000) }); return await actx.decodeAudioData(await r.arrayBuffer()); } catch {} }
    if (!warned && !PREFS.nirmoMute) { warned = true; check(true); }
    return null;
  }

  /* puhejono: pelin julkiset tapahtumat ja pöytäkuittaukset; vanhentuneet hylätään */
  function want(it) {
    if (!active() || PREFS.nirmoTalk === false || !it.text) return false;
    it.at = Date.now(); it.ttl ??= 15000; it.prio ??= 1;
    if (TABLE.has(it.cat)) queue = queue.filter(q => !TABLE.has(q.cat)); // vain uusin pöytä
    queue.push(it); queue.sort((a, b) => b.prio - a.prio || a.at - b.at); queue.length = Math.min(queue.length, 3);
    pump(); return true;
  }
  // vinkit ja tervehdykset eivät ala kysymyksen luvun tai laskennan aikana eivätkä juuri ennen tulosta, jottei tulosreaktio jää niiden alle
  const calm = () => !['read', 'counting', 'judge', 'rvote'].includes(S.phase) && !(S.phase === 'reveal' && G.resQi !== S.qi);
  function pump() {
    if (cur || !canSpeak() || !queue.length) return;
    queue = queue.filter(q => Date.now() - q.at < q.ttl && (!q.u || seatVisible(q.u)) && (!TABLE.has(q.cat) || Bar.visible()));
    if (!queue.length) return;
    const i = queue.findIndex(q => q.prio >= 2 || calm()); if (i < 0) return;
    const gap = queue[i].prio >= 2 ? 1200 : GAP; if (Date.now() - lastEnd < gap) return; // tulos ja pöytä sanotaan aina, muut väljemmin
    speak(queue.splice(i, 1)[0]);
  }
  async function speak(it) {
    const my = ++epoch; cur = it; it.t0 = performance.now(); build(); bubble(it.text); hl(it.u, true); loop();
    const buf = await audioFor(it.text);
    if (my !== epoch) return;
    if (!canSpeak() || (it.u && !seatVisible(it.u)) || (TABLE.has(it.cat) && !Bar.visible())) return finish(my);
    it.t0 = performance.now();
    if (buf && actx) {
      try { const src = actx.createBufferSource(); src.buffer = buf; src.connect(gain); gain.gain.cancelScheduledValues(0); gain.gain.value = (PREFS.nirmoVol ?? 85) / 100; src.onended = () => finish(my); it.src = src; JomaVol.vaimenna(true); src.start(actx.currentTime + .15); /* musiikki ehtii väistyä */ it.timer = setTimeout(() => finish(my), buf.duration * 1000 + 2500); loop(); return; } catch {}
    }
    it.timer = setTimeout(() => finish(my), 1600 + it.text.length * 60);
  }
  function finish(my) {
    if (my !== epoch || !cur) return;
    clearTimeout(cur.timer); if (cur.src) JomaVol.vaimenna(false); cur = null; hl(null); unbubble(); lastEnd = Date.now(); setTimeout(pump, 1300);
  }
  function halt(clear = true) {
    epoch++; if (cur) { clearTimeout(cur.timer); if (cur.src) vaiti(cur); cur = null; lastEnd = Date.now(); }
    hl(null); unbubble(200); if (clear) queue = [];
  }

  /* tila: näkyvyys, paikka, suojatut vaiheet */
  setInterval(() => {
    const show = active() && inGame();
    if (show) build();
    if (ui && ui.hidden === show) { ui.hidden = !show; if (show) { loop(); check(); } }
    if (!show) { document.body.classList.remove('nm-bar', 'nirmo-on'); if (cur || queue.length) halt(); return; }
    if (cur && (QUIET.has(S.phase) || PREFS.nirmoTalk === false)) halt(PREFS.nirmoTalk === false); // jonossa odottavat sanotaan hiljaisen vaiheen jälkeen
    if (cur && TABLE.has(cur.cat) && !Bar.visible()) halt(false);
    if (cur?.u && seatVisible(cur.u) && !document.querySelector('#bar .jp-seat.nirmo-hl')) hl(cur.u, true); // sivun vaihto rakensi paikat uudelleen
    place(); pump();
  }, 250);
  addEventListener('resize', () => place());
  addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !e.target.matches('input,select,textarea') && !document.querySelector('dialog[open]') && active() && inGame()) mute(!PREFS.nirmoMute); });

  /* pelin tapahtumat */
  function gameStart() { halt(); G.streak = 0; G.said = new Set(); G.round = 0; G.samples = new Set(); G.lastRes = -9; G.resQi = -1; if (active()) { unlock(); check(true); want({ cat: 'welcome', text: line('welcome'), prio: 2, ttl: 70000 }); } }
  function tip() { if (active()) want({ cat: 'drinkTip', text: line('drinkTip'), prio: 1, ttl: 30000 }); }
  function newPlayers(names) {
    if (!active() || PREFS.nirmoNames === false) return;
    const n = names.map(speechName).find(Boolean); if (n) want({ cat: 'newPlayer', text: line('newPlayer', n), prio: 1, ttl: 150000 });
  }
  function result() { // julkinen tulos paljastuksen jälkeen: joka kierroksella yksi reaktio
    if (!active()) return;
    G.resQi = S.qi;
    const D = S.drinkers || {}, votes = [...S.votes.values()], n = votes.length, wrong = D.wrong?.length || 0, right = n - wrong; // oikeat peli laskee itse: käy myös vuosiluvuille, järjestykselle ja vapaalle vastaukselle
    let cat, close = false;
    if (S.race) cat = D.host ? 'raceLose' : 'raceWin';
    else if (!n) cat = 'noVotes';
    else {
      let hit = right * 2 > n;
      if ((S.q?.kind || 'abc') === 'abc') { // A–D: oliko oikea vaihtoehto chatin yksinäinen suosikki
        const c = S.opts.map(() => 0); votes.forEach(v => c[v.i]++);
        const sorted = [...c].sort((a, b) => b - a);
        hit = c[S.correct] === sorted[0] && sorted[0] > sorted[1];
        close = n >= 4 && sorted[1] > 0 && sorted[0] - sorted[1] === 1 && right >= sorted[1] && S.qi - G.lastRes > 1; // oikea kärkikaksikossa, ei joka kierros
      }
      G.streak = hit ? G.streak + 1 : 0;
      cat = !wrong ? (D.host ? 'hostOnly' : 'all') : !right ? 'none' : G.streak === 3 ? 'streak' : close ? 'close' : right * 2 > n ? 'most' : 'few';
    }
    if (cat === 'close') G.lastRes = S.qi;
    if (cur && cur.prio < 2) halt(false); // tulos menee vinkin ja tervehdyksen edelle
    want({ cat, text: line(cat), prio: 2, ttl: 12000 });
  }
  function table() { // uusi pöytäsivu näkyviin: yksi kuittaus per pöytä, mieluiten nimellä yhdelle väärin vastanneelle
    if (!active() || !Bar.visible() || Bar.isPreview()) return;
    const key = S.qi + ':' + Bar.page(); if (G.said.has(key)) return; G.said.add(key);
    if (cur && (TABLE.has(cur.cat) || cur.prio < 2)) halt(false);
    G.round++;
    const wrong = new Set((S.drinkers?.wrong || []).map(w => w.u)), seats = Bar.current().filter(p => !p.host && wrong.has(p.u));
    if (!seats.length && !Bar.current().some(p => p.host)) return; // pelkkä juontaja pöydässä: yhden hengen kuittaus
    let it = null;
    if (PREFS.nirmoNames !== false) {
      const c = seats.map(p => ({ p, n: named(p) && speechName(p.name), at: G.last.get(p.u) ?? -99 }))
        .filter(x => x.n && G.round - x.at > 2).sort((a, b) => a.at - b.at || Math.random() - .5)[0];
      if (c) { G.last.set(c.p.u, G.round); it = { cat: 'named', text: line('named', c.n), u: c.p.u }; }
    }
    if (!it) { const cat = seats.length <= 1 ? 'solo' : seats.length >= 4 ? 'group' : 'general'; it = { cat, text: line(cat) }; }
    want(Object.assign(it, { prio: 3, ttl: Math.max(12000, (PREFS.tSecs || 8) * 1000) }));
  }
  function finishGame() { if (active()) { halt(); want({ cat: 'finish', text: line('finish'), prio: 2, ttl: 40000 }); } }
  function nameOpt(id, off) { const k = String(id).toLowerCase(); off ? noName.add(k) : noName.delete(k); try { localStorage.setItem(NONAME_KEY, JSON.stringify([...noName].slice(-500))); } catch {} }
  function hello() { unlock(); if (!actx) return; fetch('nirmo/aani/terve.ogg').then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)).then(buf => { if (PREFS.nirmoMute) return; const s = actx.createBufferSource(); s.buffer = buf; s.connect(gain); s.start(); }).catch(() => {}); }

  /* alkuvalikon valinta, asetukset ja chatin ohje */
  function setupUi() {
    const fc = document.querySelector('.fcards'); if (!fc || $('nirmoCard')) return;
    const b = document.createElement('button'); b.className = 'info nirmo'; b.id = 'nirmoCard'; b.type = 'button';
    b.innerHTML = '<img src="nirmo/kasvo.webp" alt=""><span><small>Suomeksi puhuva AI-juontaja</small><b>Nirmo <em id="nirmoState"></em></b></span><i class="nsw" aria-hidden="true"></i>';
    fc.append(b);
    b.onclick = () => { PREFS.nirmoOff = !PREFS.nirmoOff; savePrefs(); sync(); if (active()) { hello(); check(true); } };
    const help = document.querySelector('.chathelp');
    if (help) { const r = document.createElement('div'); r.className = 'ch-r nm-help'; r.innerHTML = '<code>!nimi pois</code><span>Nirmo ei sano nimeäsi baaripöydässä (!nimi päälle palauttaa)</span>'; help.append(r); }
    const done = $('setDone');
    if (done) {
      const box = document.createElement('div'); box.className = 'pcol pnirmo';
      box.innerHTML = '<h3><img src="nirmo/kasvo.webp" alt="">Nirmo AI</h3><div class="ngrid">'
        + '<label>Nirmo pois <input type="checkbox" id="nOff" role="switch"></label>'
        + '<label>Peliselostus <input type="checkbox" id="nTalk" role="switch"></label>'
        + '<label>Kuittaukset nimellä <input type="checkbox" id="nNames" role="switch"></label>'
        + '<label>Mykistä ääni (M) <input type="checkbox" id="nMute" role="switch"></label>'
        + '<label>Hahmon paikka <select id="nSide"><option value="auto">Automaattinen</option><option value="left">Ylävasen</option><option value="right">Yläoikea</option></select></label>'
        + '<label>Äänenvoimakkuus <input type="range" id="nVol" min="0" max="100" step="5"></label>'
        + '</div><p class="mute" id="nStat">Ääni: tarkistetaan…</p><button type="button" id="nTest">Kokeile Nirmon ääntä</button>';
      done.before(box);
      const P = { nOff: 'nirmoOff', nTalk: 'nirmoTalk', nNames: 'nirmoNames', nMute: 'nirmoMute', nSide: 'nirmoSide', nVol: 'nirmoVol' };
      const def = { nirmoTalk: true, nirmoNames: true, nirmoSide: 'auto', nirmoVol: 85 };
      for (const [id, k] of Object.entries(P)) {
        const el = $(id), v = PREFS[k] ?? def[k];
        if (el.type === 'checkbox') el.checked = !!v; else el.value = String(v);
        el.addEventListener(el.type === 'range' ? 'input' : 'change', () => { PREFS[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; savePrefs(); if (k === 'nirmoVol' && gain) gain.gain.value = PREFS.nirmoVol / 100; if (k === 'nirmoMute') syncMute(); sync(); if (k === 'nirmoOff' && active()) check(true); });
      }
      $('nTest').onclick = async () => { unlock(); const ok = await check(true); const s = ok ? line('welcome') : LINES.hello[0]; const buf = await audioFor(s); if (buf && !PREFS.nirmoMute) { const src = actx.createBufferSource(); src.buffer = buf; src.connect(gain); src.start(); } $('nStat').textContent = (ok ? 'Ääni toimii ✓ ' : 'Puhepalvelu ei käynnissä – soitettiin ääninäyte. ') + '“' + s + '”'; };
      $('setBtn').addEventListener('click', () => { for (const [id, k] of Object.entries(P)) { const el = $(id), v = PREFS[k] ?? def[k]; if (el.type === 'checkbox') el.checked = !!v; else el.value = String(v); } if (active()) check(true); else $('nStat').textContent = 'Ääni tarkistetaan, kun Nirmo on mukana.'; });
    }
    sync();
  }
  function sync() {
    const b = $('nirmoCard'); if (!b) return; const on = active(), here = onNirmo();
    b.hidden = !here; document.querySelectorAll('.pnirmo').forEach(x => x.hidden = !here);
    b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
    $('nirmoState').textContent = PREFS.nirmoOff ? '· pois' : on ? '· mukana' : '';
    document.querySelectorAll('.nm-help').forEach(r => r.hidden = !on);
  }
  setupUi(); setInterval(sync, 1000);
  return { active, kesken: () => !!cur, gameStart, tip, newPlayers, result, table, finishGame, nameOpt, halt, mute, unlock, speechName, check, sync,
    _q: () => ({ cur: cur && { cat: cur.cat, text: cur.text, u: cur.u, audio: !!cur.src }, queue: queue.map(q => q.cat), voice, streak: G.streak }) };
})();

window.__bv = window.__wv = { S, A, PREFS, Bar, drinkChoices, applyTheme, THEMES, onChat, barPreview, Nirmo, $, go, Beat }; // testejä varten

/* ---------- äänet ---------- */
/* Valikkonappi ja pelin vaihto: viimeksi käytetty kanava valmiiksi kenttään, mutta juontaja yhdistää ja valitsee itse (Ilari 2026-12-19: peli ei hyppää valintojen yli). */
if (window.JomaNav) {
  JomaNav.busy = () => !['setup', 'end', 'loop', 'mentions'].includes(S.phase) && $('setup').classList.contains('hidden') && $('connect').classList.contains('hidden');
  const k = (new URLSearchParams(location.search).get('kanava') || (JomaNav.test ? '' : JomaNav.channel())).toLowerCase();
  if (k && !$('channel').value) $('channel').value = k;
}
