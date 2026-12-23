// One offscreen context, shared across all visible rows.
const surface=document.createElement('canvas')
surface.width=512;surface.height=324
const gl=surface.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false})
const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);
}`
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D source;
uniform vec2 size;
uniform float t;
uniform int fx;
uniform vec3 tintRGB;

float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fbm(vec2 p){
 float a=.54,v=0.;
 for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.63,1.24,-1.24,1.63)*p+4.7;a*=.49;}
 return v;
}
float peak(vec3 a){return max(a.x,max(a.y,a.z));}
// Reconstruct premultiplied emission with a rotated, weighted sampling kernel.
vec3 soft(sampler2D tex,vec2 p,float lod){
 vec2 a=vec2(.83,.34)*exp2(lod)/size;
 vec2 b=vec2(-.34,.83)*exp2(lod)/size;
 vec3 c=textureLod(tex,p,lod).rgb*4.;
 c+=2.*(textureLod(tex,p+a,lod).rgb+textureLod(tex,p-a,lod).rgb+
        textureLod(tex,p+b,lod).rgb+textureLod(tex,p-b,lod).rgb);
 c+=textureLod(tex,p+a+b,lod).rgb+textureLod(tex,p-a-b,lod).rgb+
    textureLod(tex,p+a-b,lod).rgb+textureLod(tex,p-a+b,lod).rgb;
 return c/16.;
}
float density(vec2 p,float l){return peak(soft(source,p,l));}
float line(float x,float w){float aa=max(w,.38*fwidth(x));return w*aa/(aa*aa+x*x);}
float arc(vec2 p,float r,float w){return line(length(p)-r,w);}
float dust(vec2 p,float time){
 p.y+=time;vec2 i=floor(p),f=fract(p)-.5;
 float s=hash(i);
 return smoothstep(.76,1.,s)*exp(-230.*pow(length(f+.28*sin(vec2(s*27.,s*61.))),2.));
}
// A separate path for high-resolution geometry. Neither PixelFX texture is read here.
vec3 material(int id){
 vec2 st=uv*vec2(1.58,1.);
 vec3 src=textureLod(source,uv,0.).rgb;
 float extra=log2(size.x/512.);
 vec3 nearField=soft(source,uv,1.4+extra),farField=soft(source,uv,3.7+extra);
 float core=src.b,halo=nearField.b*1.45+farField.b*2.8;
 vec3 c;
 if(id==0||id==2){
  vec2 q=st*vec2(10.,5.)+vec2(0.,t*(id==0?2.:1.25));
  float a=fbm(q),b=fbm(q*1.7+a*3.);
  float veins=fbm(q*3.4+b*4.);
  vec2 warp=vec2(b-.5,veins-.5)*vec2(.062,.09);
  vec3 fluid=textureLod(source,uv+warp,.4).rgb;
  float heat=(fluid.r*.83+nearField.r*.25+farField.r*.18)*(.39+veins*.96+b*.4);
  float ash=fluid.g*(.28+veins*1.04);
  c=vec3(.25,.235,.24)*ash+vec3(1.,.126,.014)*heat*heat*2.1;
  c+=vec3(1.,.61,.112)*pow(heat,4.)*.7+vec3(.7,.7,.52)*pow(heat,7.)*.28;
  c+=vec3(.74,.125,.008)*max(0.,src.r-nearField.r*.87);
  c+=vec3(1.,.25,.024)*(farField.r*.72+halo*.38)+vec3(1.,.61,.14)*core*2.;
 }else{
  vec3 tint=id==1?vec3(.13,.41,1.):id==3?vec3(.025,.63,.95):id==4?vec3(1.,.42,.075):vec3(.025,.94,.57);
  if(id>=6)tint=tintRGB;
  vec3 white=id==4?vec3(1.,.83,.49):vec3(.69,.98,1.);
  float n=fbm(st*vec2(14.,5.)+vec2(0.,t*1.9));
  float f=fbm(st*30.+n*4.+t);
  float haze=farField.r+farField.b;
  c=tint*(halo*.88+haze*(.47+1.6*n)+src.r*(.44+f*1.55));
  c+=white*(core*2.65+src.r*pow(f,4.)*3.);
  if(id>=6){
   float vapor=src.g*(.45+.95*f);
   vec3 ash=id==7?vec3(.22,.29,.39):vec3(.34,.24,.19);
   float fiber=pow(max(f,0.),3.)*src.r;
   c=ash*vapor+tint*(halo*.95+haze*(.54+n)+src.r*.93+fiber*2.4);
   c+=mix(vec3(1.),tint,.21)*(core*2.35+src.r*src.r*.65);
   if(id==7)c+=tint*(haze*haze*1.8+nearField.r*.35);
   if(id==8)c+=vec3(1.,.53,.13)*(fiber+core*.57);
  }
  if(id==4||id==5){
   float rays=pow(noise(vec2(st.x*120.+n*.55,st.y*2.+t)),5.);
   float pool=soft(source,vec2(uv.x,.75),4.+extra).b;
   c+=tint*rays*pool*3.*smoothstep(.16,.78,uv.y)*(1.-smoothstep(.73,.96,uv.y));
  }
 }
 return c;
}
uniform vec3 dye;
void main(){
 vec3 c=max(material(fx-6),vec3(0.));
 if(dye.r>=0.){
  float value=peak(c);
  c=mix(c,value*mix(dye,vec3(1.),smoothstep(.8,4.,value)*.72),.94);
 }
 vec3 rgb=1.-exp(-c*1.42);
 outColor=vec4(rgb,peak(rgb));
}`
let program,tex
function init(){
 if(!gl)throw Error('WebGL 2 unavailable')
 program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 tex=['source'].map((name,i)=>{
  gl.uniform1i(gl.getUniformLocation(program,name),i)
  gl.activeTexture(gl.TEXTURE0+i)
  const a=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,a)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
  return a
 })
}
init()
surface.onwebglcontextlost=e=>e.preventDefault()
surface.onwebglcontextrestored=init
function resize(w,h){
 if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
 gl.viewport(0,0,w,h)
}
export function finish(canvas,layer,id,t,tint,color){
 gl.uniform3fv(gl.getUniformLocation(program,"dye"),color??[-1,0,0])
 if(!program)return
 resize(layer.width,layer.height)
 if(tint)gl.uniform3fv(gl.getUniformLocation(program,'tintRGB'),tint)
 gl.uniform2f(gl.getUniformLocation(program,'size'),layer.width,layer.height)
 gl.uniform1i(gl.getUniformLocation(program,'fx'),id+6)
 gl.uniform1f(gl.getUniformLocation(program,'t'),t)
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[0])
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.drawArrays(gl.TRIANGLES,0,3)
 if(canvas.width!==surface.width||canvas.height!==surface.height){canvas.width=surface.width;canvas.height=surface.height}
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(surface,0,0)
}


