import {P,B} from '../src/core/index.js'
const tau=Math.PI*2
// Dispatch before quantization. The geometry sink owns the high-resolution material channels.
export function connect(p,sink){
 const originals={}
 const {path,puff,ring,spark,scale}=sink
 const body='#ff0000',edge='#0000ff',dust='#00ff00'
 const min=.85/scale
 const line=(pts,w,k=1,col=edge)=>path(pts,Math.max(min,w),k,col)
 function wedge(x,y,X,Y,w,k){
  const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)
  if(!len||!w)return
  const u=-dy*w/len,v=dx*w/len
  path([[x+u,y+v],[X,Y],[x-u,y-v]],1,k,body,true)
  line([[x,y],[X,Y]],w*.24,k)
 }
 // Split the ribbon at front/back boundaries before projecting it.
 function strips(s,lo,hi,half,fn){
  if(hi<=lo)return
  const cuts=[lo,hi]
  if(half){
   const a=s.a0+lo*s.dir,b=s.a0+hi*s.dir
   for(let j=Math.floor(Math.min(a,b)/Math.PI)+1;j*Math.PI<Math.max(a,b);j++)
    cuts.push((j*Math.PI-s.a0)/s.dir)
   cuts.sort((u,v)=>u-v)
  }
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i]
   if(half&&Math.sign(Math.sin(s.a0+s.dir*(a+b)/2))!==half)continue
   const n=Math.max(4,Math.ceil((b-a)*s.R*scale/3))
   fn(Array.from({length:n+1},(_,j)=>a+(b-a)*j/n))
  }
 }
 function ribbon(s,lo,hi,half,at,profile,k){
  strips(s,lo,hi,half,us=>{
   const spans=us.map(u=>profile(u))
   const curve=f=>us.map((u,i)=>at(s,spans[i][0]-spans[i][1]*f,u))
   path([...curve(0),...curve(1).reverse()],1,k*.68,body,true)
   for(const [f,width,opacity] of [[0,.58,1],[.1,.28,.9],[.32,.16,.46],[.75,.16,.26],[1,.22,.53]])
    line(curve(f),width,k*opacity)
  })
 }
 const hooks={
  sweep(s,lo,hi,w,age,half,at){
   ribbon(s,lo,hi,half,at,u=>{
    const v=(u-lo)/(hi-lo)
    return [s.R,w*Math.pow(Math.max(0,Math.sin(Math.PI*v**(s.lens?1:2.2))),s.lens?.75:.6)]
   },1-age*.84)
  },
  claw(s,lo,hi,w,close,heat,at){
   ribbon(s,lo,hi,0,at,u=>{
    const width=w*Math.max(0,Math.sin(Math.PI*u/s.span))**1.15*(1-.55*close)
    return [s.R-w/2+width/2,width]
   },.18+heat*.82)
  },
  trail(s,r,lo,hi,alpha,half,at){
   strips(s,lo,hi,half,us=>{
    const k=typeof alpha==='function'?alpha((lo+hi)/2):alpha
    line(us.map(u=>at(s,r,u)),.32,k*.76,body)
   })
  },
  star(x,y,spikes,sc,th,k,heart){
   for(const {a,len,w} of spikes)wedge(x,y,x+Math.cos(a)*len*sc,y+Math.sin(a)*len*sc,w*th,k)
   this.glint(x,y,heart*sc*3,k)
  },
  brokenRing(x,y,r,w,segs,brk,k,sy,maxY){
   for(const part of segs){
    const span=tau/segs.length*(1-part.gap*brk)+.02,rr=r*(1+part.dr*brk)
    let pts=[]
    for(let i=0;i<=24;i++){
     const g=part.a+(i/24-.5)*span,Y=y+Math.sin(g)*rr*sy
     if(Y<maxY)pts.push([x+Math.cos(g)*rr,Y])
     if(Y>=maxY||i===24){
      if(pts.length>1){line(pts,w*(part.w??1),k*.44,body);line(pts,.36,k*.95)}
      pts=[]
     }
    }
   }
  },
  arc(x,y,r,a,b,k){line(Array.from({length:41},(_,i)=>[x+r*Math.cos(a+(b-a)*i/40),y+r*Math.sin(a+(b-a)*i/40)]),.52,k)},
  scar(x,y,heat,k){ring(x,y,3,.84,.52,k*(.15+heat),body);puff(x,y,5,heat)},
  tracer(x,y,g,l,k){wedge(x,y,x-Math.cos(g)*l,y-Math.sin(g)*l,1.15,k);puff(x,y,3,k,edge)},
  glint(x,y,r,k){
   if(r<.4)return
   puff(x,y,r,k*.83,body)
   for(const [a,b] of [[r,0],[0,r*.72]])line([[x-a,y-b],[x+a,y+b]],.41,k)
  },
  particle(q){
   const k=q.life/q.max
   if(q.k===P.GRIT)puff(q.x,q.y,Math.max(.78,q.size),k*.83,dust)
   else if([P.SMOKE,P.DUST,P.VAPOUR].includes(q.k))puff(q.x,q.y,q.size*(2-k),k*.51,dust)
   else spark(q.x,q.y,q.vx,q.vy,Math.min(1,3*k),Math.min(1.22,q.size||1))
  },
  debris(q){
   const d=q.kind===B.DRIP?[0,-1.25]:[Math.cos(q.a)*q.s,Math.sin(q.a)*q.s]
   line([[q.x,q.y],[q.x+d[0],q.y+d[1]]],.84,q.life/.4,body)
  },
  bolt: sink.bolt,
  rods(at,h,active){
   line([[-18,-1.5],[18,-1.5]],3,.48,dust)
   for(const s of [-1,1]){
    const pts=[at(s,0),at(s,60)]
    line(pts,2.2,.79,dust);line(pts,.38,.25)
    for(let j=0;j<4;j++)line([[s*2,-4-j*1.4],[s*7,-4-j*1.4]],.95,.92,dust)
    if(active)puff(...at(s,h),5,.95)
   }
  }
 }
 // Bind only this frame's painter. No global prototype patches.
 const listeners={
  glow(x,y,r,c,k=.5){puff(x,y,r*.75,k*(r<10?.36:.18),body)},
  glowLine(x,y,X,Y,r,c,k=.5){line([[x,y],[X,Y]],r*.22,k,body);line([[x,y],[X,Y]],.25,k)},
  line(x,y,X,Y,c,k=1){line([[x,y],[X,Y]],.48,k*.56,body)},
  circle(x,y,r,c,k=1){puff(x,y,r*1.37,k*.52);if(r<3)puff(x,y,r,k*.39,edge)}
 }
 for(const [name,fn] of Object.entries(listeners)){
  const old=originals[name]=p[name]
  p[name]=function(...args){fn(...args);return old.apply(this,args)}
 }
 const prior=p.fusion
 p.fusion=hooks
 return ()=>{Object.assign(p,originals);p.fusion=prior}
}
