// Indexed 3D relief. Forearms stay on the counter. Head, torso, cloth and pompom use distinct weights.
(function (root) {
  'use strict';
  root.OmaquuRig=function(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=576; canvas.className='oq-body'; canvas.setAttribute('aria-hidden','true');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl)return null;
    const program=gl.createProgram();
    function shader(type,src){
      const s=gl.createShader(type);
      gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`#version 300 es
      layout(location=0) in vec2 st;
      uniform vec4 joint;
      uniform vec4 cloth;
      out vec2 uv;
      out float sheen;
      float bell(vec2 p,vec2 c, vec2 r){
        vec2 d=(p-c)/r;return exp(-dot(d,d));
      }
      mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      void main(){
        uv=st;
        float head=1.-smoothstep(.525,.737,st.y);
        float freeArm=1.-smoothstep(.54,.835,st.y);
        float pom=bell(st,vec2(.78,.395),vec2(.115,.17));
        float beard=bell(st,vec2(.53,.60),vec2(.15,.077));
        float z= .06*bell(st,vec2(.50,.75),vec2(.32,.23))
               + .19*bell(st,vec2(.526,.359),vec2(.255,.326))
               + .045*bell(st,vec2(.555,.419),vec2(.052,.073))
               + .055*beard + .048*pom;
        vec3 p=vec3(st,z);
        vec3 neck=vec3(.5,.614,.08);
        vec3 local=p-neck;
        local.xz=rot(joint.x)*local.xz;
        local.yz=rot(joint.y)*local.yz;
        local.xy=rot(joint.z)*local.xy;
        p=mix(p,neck+local,head);
        p.y+=freeArm*joint.w + beard*cloth.z;
        p.x+=cloth.w*freeArm;
        p.xy+=pom*cloth.xy;
        float distance=3.5-p.z, scale=(3.5-z)/distance;
        vec2 screen=(p.xy-.5)*scale*vec2(1.72,-1.72);
        gl_Position=vec4(screen*distance,-p.z*.07,distance);
        sheen=1.+head*(joint.x*(.52-st.x)*1.3+joint.y*.14);
      }`);
    shader(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec2 uv;
      in float sheen;
      uniform sampler2D skin;
      out vec4 color;
      void main(){
        vec4 c=texture(skin,uv);
        color=vec4(c.rgb*sheen,c.a);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const n=94,v=[],ix=[];
    for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
      v.push(x/n,y/n);
      const i=y*(n+1)+x;
      if(x<n&&y<n)ix.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    const joint=gl.getUniformLocation(program,'joint'),cloth=gl.getUniformLocation(program,'cloth');
    let tired=0;
    function set(img,stage){
      tired=stage/20;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    function draw(t,age){
      const {sin,cos,pow,exp}=Math;
      const yaw=.031*sin(t*1.89)+.018*sin(t*.58);
      const swing=(.012+.085*tired*tired)*sin(t*1.48)+.011*cos(t*3.1);
      const nod=pow(Math.max(0,sin(.99*t)),8)*tired;
      const recoil=.075*exp(-age*3.7)*sin(11*age);
      const pitch=.024*sin(2.06*t)-.18*nod+recoil;
      const rise=-.006*sin(t*2.35)+.022*nod;
      gl.uniform4f(joint,yaw,pitch,swing+recoil*.35,rise);
      gl.uniform4f(cloth,-.13*swing+.006*sin(4*t),.004*cos(3.9*t)+.06*recoil,
                   .004*sin(3.9*t)-pitch*.017,.011*tired*cos(1.48*t));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0);
    }
    return {canvas,ready:()=>!gl.isContextLost(),set,draw};
  };
})(globalThis);
