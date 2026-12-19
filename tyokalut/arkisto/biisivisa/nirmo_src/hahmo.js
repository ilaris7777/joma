// Relief geometry in source pixels. The collar blends the neck joint into the ribcage.
window.makeSanta = function makeSanta(gl, program, texture){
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
