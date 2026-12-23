import {connect} from './fusion.js'
import {P} from '../src/core/index.js'
import {finish} from './shader.js'
const tau=Math.PI*2,cl=x=>Math.min(1,Math.max(0,x))
// The three channels carry warm emission, scattering density, and fine luminous filaments.
export function detail(canvas,id,h,ox,oy,profile,painter,w,color){
 const layer=document.createElement('canvas')
 layer.width=512;layer.height=324
 const a=layer.getContext('2d',{alpha:false})
 const scale=profile?Math.min(324/h,512/w):324/h*[1.35,1,1,1.04,1.31,1.18][id]
 const R='#ff0000',G='#00ff00',B='#0000ff'
 const point=(r,t,sy=1)=>[r*Math.cos(t),r*Math.sin(t)*sy]
 function path(pts,w,k,col=B,fill=false){
  if(!(k>0&&w>0))return
  a.globalAlpha=cl(k);a.beginPath()
  for(const [x,y] of pts)a.lineTo(x,y)
  if(fill){a.fillStyle=col;a.fill()}
  else{a.strokeStyle=col;a.lineWidth=w;a.stroke()}
 }
 function ring(x,y,r,sy,w,k,col=B){
  if(!(r>0&&k>0))return
  a.beginPath();a.ellipse(x,y,r,r*sy,0,0,tau)
  a.globalAlpha=cl(k);a.strokeStyle=col;a.lineWidth=w;a.stroke()
 }
 function puff(x,y,r,k,col=R){
  if(!(r>.04&&k>0))return
  const f=a.createRadialGradient(x,y,0,x,y,r)
  f.addColorStop(0,col);f.addColorStop(1,col+'00')
  a.globalAlpha=cl(k);a.fillStyle=f;a.fillRect(x-r,y-r,2*r,2*r)
 }
 function spark(x,y,vx,vy,k,size){
  const r=Math.max(size,.5)*(id===0?.58:1)
  path([[x,y],[x-vx*.021,y-vy*.021]],Math.max(.83/scale,r*.47),k)
  puff(x,y,1.5*r,k*.78,B)
  if(r>1.15&&id!==0){
   path([[x-2*r,y],[x+2*r,y]],.18,k)
   path([[x,y-1.45*r],[x,y+1.45*r]],.18,k)
  }
 }
 const api={
  begin(zoom=1){
   if(layer.width!==512*zoom){layer.width=512*zoom;layer.height=324*zoom}
   a.setTransform(zoom,0,0,zoom,0,0);a.globalAlpha=1;a.globalCompositeOperation='source-over'
   a.fillStyle='black';a.fillRect(0,0,512,324)
   if(profile){
    a.translate(256+(ox-w/2)*scale,162+(oy-h/2)*scale)
    a.scale(scale,scale)
   }else{
    a.translate(256,[.865,.885,.89,.88,.73,.865][id]*324)
    a.scale(scale,scale);a.translate(id===3?ox-68:0,0)
   }
   a.globalCompositeOperation='lighter';a.lineJoin=a.lineCap='round'
  },
  draw(t){finish(canvas,layer,id,t,profile?.tint,color)},
  tongue(x,y,r,index){puff(x,y,r*2.04,.36/(1+index*.2))},
  fire(x,y,r,k){puff(x,y,r*1.65,k*.68)},
  smoke(x,y,r,k){puff(x,y,r*1.85,k*.31,G)},
  log(x,y,X,Y,r){
   path([[x,y],[X,Y]],r*2,.17,G)
   for(let i=0;i<8;i++){
    const dy=r*(i/4-1)
    path([[x,y+dy],[X,Y+dy]],.4,.04+.12*(i%3),R)
   }
   ring(x,y,r,.87,.48,.42,R)
  },
  spark,
  particles(list){
   for(const q of list){
    if(q.delay>0||q.life<=0)continue
    const k=q.life/q.max,r=q.size
    if(q.k===P.FIRE)puff(q.x,q.y,r*1.65,k*(r<3?1.25:.64))
    else if([P.DUST,P.SMOKE,P.VAPOUR].includes(q.k))puff(q.x,q.y,r*(2-k),k*.42,G)
    else spark(q.x,q.y,q.vx,q.vy,cl(k*3),Math.min(1.3,r))
   }
  },
  plume(x,y,r,fire,glow,fade){
   puff(x,y,r*1.38,.48*fade,G)
   puff(x,y,r*1.14,(fire*.38+glow*.24)*fade)
  },
  blast(t,flashes,rings,rocks){
   if(t<.6)ring(0,0,132*(1-(1-t/.6)**3),.16,1.6,1-t/.6)
   puff(0,-14,70,1-t/.24)
   for(const q of flashes)puff(q.x,q.y,q.r*1.65,q.life/q.max)
   for(const q of rings)ring(q.x,q.y,q.r0+(q.r1-q.r0)*(1-(q.life/q.max)**3),1,1.1,q.life/q.max)
   for(const q of rocks)if(q.heat>0)puff(q.x,q.y,q.s*1.8,q.heat)
  },
  bolt(pts,w,k){
   path(pts,w*3,k*.19,R);path(pts,Math.max(w*.64,.62),k)
   if(w>1)path(pts,.46,k)
  },
  charge(r,sy,k){
   for(const d of [r,r*.83])ring(0,0,d,sy,.86,k)
   for(let i=0;i<12;i++)path([point(r-4,i*tau/12,sy),point(r+4,i*tau/12,sy)],.94,k)
   puff(0,0,13,k*.5)
  },
  slash(s,start,length,width,age,at){
   const curve=f=>Array.from({length:81},(_,j)=>{
    const v=j/80
    return at(s,s.R-f*width*Math.sin(Math.PI*v**2.2)**.6,start+length*v)
   })
   path([...curve(0),...curve(1).reverse()],1,(1-age)*.74,R,true)
   for(let j=0;j<9;j++)path(curve(j*.128),j===0?.47:.15,(1-age)*(1-j*.08))
   const [x,y]=at(s,s.R,start+length)
   spark(x,y,0,0,1-age,3)
  },
  trace(s,length,alpha,at){
   path(Array.from({length:81},(_,j)=>at(s,s.R-.5,s.a0+length*j/80)),.24,alpha)
  },
  circle(r,inner,center,sy,spin,chase){
   a.save();a.scale(1,sy*1.17)
   for(const d of [r+3,r,r-2,inner+4,inner,inner-1,center,center-2])ring(0,0,d,1,.29,.92)
   for(let i=0;i<128;i++){
    const g=spin+i*tau/128
    path([point(r,g),point(r+(i%8?1.6:5),g)],.22,.98)
    if(i%8===4)path([point(r+3,g-.04),point(r+6,g),point(r+3,g+.04)],.3,1)
   }
   for(let j=0;j<3;j++)path(Array.from({length:5},(_,i)=>point(inner,-spin+tau*(i/4+1/8+j/12))),.32,.92)
   for(const g of [chase,chase+Math.PI])puff(...point(r,g),10,.94)
   a.restore()
  },
  glyph(x,y,k,hot){
   a.save();a.translate(x,y*1.17-1);a.scale(.8,.85)
   const glyphs=[[[-2,3],[0,-4],[2,3],[-2,0],[2,0]],[[0,4],[0,-4],[-2,-1],[2,2]],[[0,4],[-2,0],[0,-4],[2,0],[0,4]]]
   path(glyphs[k%3],.38,hot?1:.72);if(hot)puff(0,0,5,.55)
   a.restore()
  },
  petal(x,y,X,Y,w,k){
   const angle=Math.atan2(Y-y,X-x),r=Math.hypot(Y-y,X-x)
   a.save();a.translate(x,y);a.rotate(angle)
   for(const d of [-1,1]){
    a.beginPath();a.moveTo(0,0);a.quadraticCurveTo(r*.36,w*1.9*d,r,0)
    a.strokeStyle=B;a.lineWidth=.28;a.globalAlpha=cl(k);a.stroke()
    a.fillStyle=R;a.globalAlpha=.45*cl(k);a.fill()
   }
   a.restore();spark(X,Y,0,0,k,1.25)
  },
  hoop(y,r,sy){
   for(let j=0;j<3;j++)ring(0,y+j*.71,r+j*.36,sy,.25,1-j*.25)
   for(let i=0;i<24;i++){
    const [x,z]=point(r,i*tau/24,sy)
    path([[x,y+z],[x*.88,z]],.14,.25)
   }
  }
 }
 if(profile)api.disconnect=connect(painter,{path,puff,ring,spark,scale,bolt:api.bolt})
 return api
}
