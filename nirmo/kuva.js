(function(){
'use strict';
const PINNAT=['nirmo/tunturi.webp','nirmo/pukki.webp'];
// Relief geometry in source pixels. The collar blends the neck joint into the ribcage.
function makeSanta(gl, program, texture){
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
'use strict';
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
 if(!gl)throw Error('WebGL 2 puuttuu. Käytä pysäytyskuvaa.');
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
window.nirmoPortrait=landscape;
})();
