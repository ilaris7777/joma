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
