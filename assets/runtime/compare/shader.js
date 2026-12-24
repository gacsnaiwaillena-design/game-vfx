// One offscreen context, shared across all visible rows.
const surface=document.createElement('canvas')
surface.width=512;surface.height=324
const gl=surface.getContext('webgl2',{alpha:false,antialias:false})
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
uniform sampler2D source,lights;
uniform vec2 size,origin;
uniform float t,lift;
uniform int fx;
uniform vec3 tintRGB;
uniform float fitRatio;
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
void main(){
 if(fx>=6){
  vec3 c=material(fx-6);
  vec3 base=vec3(.026,.031,.049)+vec3(.04,.047,.062)*max(0.,1.-length((uv-.5)*1.8));
  outColor=vec4(base+1.-exp(-c*1.42),1.);return;
 }
 vec2 v=(uv-.5)*vec2(1.58,1);
 float zoom=fitRatio>0.?fitRatio:fx==0?1.32:fx==4?1.22:fx==5?1.16:1.;
 vec2 xy=v*size.y/zoom+size*.5;
 if(fitRatio==0.)xy.y+=size.y*(.5-.5/zoom);
 vec2 q=xy/size,p=xy-origin;
 if(fitRatio>0.&&(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))))q=vec2(0.);
 if(fx==4)p.y+=3.;
 vec3 col=vec3(0);
 float e=density(q,0.),s=density(q,.85),b=density(q,2.15);
 float light=peak(soft(lights,q,1.6));
 float n=fbm(v*8.+vec2(.15,t*1.65));
 float grain=noise(v*245.+n);
 if(fx==0||fx==2){
  float rate=fx==0?2.:.87;
  vec2 flow=v*vec2(13.,6.)+vec2(n*2.,t*rate*2.);
  float f=fbm(flow+n*3.);
  float g=fbm(flow*2.+f*4.);
  vec2 warp=vec2(f-.5,g-.5)*vec2(.049,.068)*size.y/size;
  vec3 src=soft(source,q+warp,.32);
  float fuel=max(0.,src.r-src.b*.65);
  float cloud=clamp((b*.38+s*.25+src.b*.75)*(.35+1.6*g),0.,1.);
  float h=max(0.,fuel*.72+s*.42+b*.16+e*.13+.74*(f+g-1.)*min(1.,b*5.));
  h=min(1.28,h*(.81+.064*grain));
  col=vec3(.16,.15,.18)*cloud+vec3(1.4,.19,.022)*h*h+vec3(.75,.61,.065)*pow(h,4.)+vec3(.24,.36,.22)*pow(h,7.);
  col+=vec3(1.,.22,.03)*(light*.52+max(e-s,0.)*1.5+dust(v*21.+n*.37,t*4.)*b*2.);
 }else if(fx==1||fx==3||fx==-1){
  bool bolt=fx==1;
  vec3 hue=bolt?vec3(.29,.18,1.):vec3(.015,.68,.91);
  if(fx==-1)hue=vec3(1.,.29,.035);
  float f=fbm(v*vec2(27.,14.)+n*4.+t*3.);
  vec2 d=vec2(n-.5,f-.5)*size.y/size;
  float core=density(q+d*.008,0.);
  float mist=density(q+d*.045,1.1);
  float threads=line(fract((bolt?v.x:v.y)*31.+f*2.+t*3.)-.5,.046);
  col=hue*(b*.88+light+mist*(1.+threads*1.8)+core*1.25);
  col+=vec3(.83,.94,1.)*(pow(core,2.)*3.+max(0.,e-s)*1.8);
  if(!bolt)col+=vec3(.11,.8,1.)*threads*mist*2.;
  else col+=vec3(.42,.17,1.)*light*pow(n*1.28,4.);
 }else if(fx==4){
  vec2 z=p*vec2(1.,2.65);
  float r=length(z),a=atan(z.y,z.x),spin=t*.392699;
  float ring=arc(z,46.,.24)+arc(z,43.,.16)+arc(z,24.,.21)+arc(z,7.,.29);
  float theta=a+spin;
  float square=max(abs(cos(theta)),abs(sin(theta)))*r;
  ring+=line(square-16.26,.18)+line(abs(cos(theta))+abs(sin(theta))-22./max(r,.1),.012)*smoothstep(6.,15.,r);
  float k=a-spin;
  ring+=line(sin(k*64.),.15)*smoothstep(43.,44.,r)*(1.-smoothstep(46.,48.,r));
  vec2 rune=vec2(sin(k*12.)*7.,r-34.);
  ring+=line(abs(rune.x)+abs(rune.y)*.6-3.,.24)+line(rune.x,.23)*(1.-smoothstep(3.,6.,abs(rune.y)));
  float chase=pow(abs(cos(a-t*3.14159)),24.);
  float veil=exp(-abs(length(z*vec2(1.,.24))-40.)*.11)*smoothstep(-64.,-5.,p.y)*(1.-smoothstep(-4.,6.,p.y));
  float rays=pow(noise(vec2(p.x*1.3,p.y*.035+t)),5.)*veil;
  col=vec3(.38,.075,1.)*(ring+light*.48+veil*.15+rays*1.2)+vec3(.16,.85,1.)*(ring*(.52+chase*1.6)+rays*.4);
  col+=vec3(1.,.61,.28)*(dust(v*19.,t*3.)*veil*5.+chase*arc(z,46.,1.2)*3.);
 }else{
  float y=p.y-lift;
  float hoop=lift<1.?arc(vec2(p.x,y*3.8),16.+lift*.09,.48):0.;
  float rise=smoothstep(-62.,-15.,p.y)*(1.-smoothstep(0.,8.,p.y));
  float beam=pow(noise(vec2(p.x*.74+n,p.y*.04+t*2.)),4.)*exp(-abs(p.x)*.066)*rise;
  float helix=line(abs(p.x)-abs(16.*sin(p.y*.13+t*6.)),.26)*rise;
  float power=sin(3.14159*t/1.9);
  float energy=hoop+(beam*2.8+helix*.75+arc(p*vec2(1.,4.),21.,.39))*power;
  col=vec3(.12,1.,.56)*(energy+light*.85)+vec3(1.,.83,.32)*(energy*.53+dust(v*19.,t*5.)*rise*power*3.+light*.24);
 }
 float edge=1.-smoothstep(.46,.5,abs(uv.y-.5));
 vec3 bg=vec3(.022,.029,.055)+vec3(.036,.05,.067)*max(0.,1.-length(v)*1.4);
 outColor=vec4(bg+1.-exp(-max(col,vec3(0))*edge*1.45),1.);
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
 tex=['source','lights'].map((name,i)=>{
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
function setup(){
 try{init()}catch(err){console.error(err);program=null;const tag=document.querySelector('#gpu');if(tag)tag.textContent='WebGL 2 未启用'}
}
setup()
surface.onwebglcontextlost=e=>e.preventDefault()
surface.onwebglcontextrestored=setup
function resize(w,h){
 if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
 gl.viewport(0,0,w,h)
}
const emissions=new WeakMap()
export function shade(canvas,img,f,id,t,x,y,lift,profile){
 if(!program)return
 resize(512,324)
 const u=name=>gl.getUniformLocation(program,name)
 gl.uniform1f(u('fitRatio'),profile?Math.min(1,1.58*f.h/f.w):0)
 gl.uniform2f(u('size'),f.w,f.h);gl.uniform2f(u('origin'),x,y)
 gl.uniform1i(u('fx'),id);gl.uniform1f(u('t'),t);gl.uniform1f(u('lift'),lift)
 let data=emissions.get(f)
 if(!data){data=new Uint8Array(img.data.length);emissions.set(f,data)}
 for(let j=0;j<data.length;j+=4){
  const alpha=img.data[j+3]/255
  data[j]=img.data[j]*alpha
  data[j+1]=img.data[j+1]*alpha
  data[j+2]=img.data[j+2]*alpha
  data[j+3]=255
 }
 for(let i=0;i<2;i++){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i])
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,f.w,f.h,0,gl.RGBA,gl.UNSIGNED_BYTE,i?new Uint8Array(f.light.buffer):data)
  gl.generateMipmap(gl.TEXTURE_2D)
 }
 gl.drawArrays(gl.TRIANGLES,0,3)
 if(canvas.width!==surface.width){canvas.width=surface.width;canvas.height=surface.height}
 canvas.getContext('2d').drawImage(surface,0,0)
}



export function finish(canvas,layer,id,t,tint){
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
 if(canvas.width!==surface.width){canvas.width=surface.width;canvas.height=surface.height}
 canvas.getContext('2d').drawImage(surface,0,0)
}

