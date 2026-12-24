// A tileable turbulence field shared by smoke, combustion and spectral ribbons.
const N=256,field=new Float32Array(N*N),tau=Math.PI*2
const clamp=v=>Math.max(0,Math.min(1,v))
function sample(a,x,y){
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
 const l=i&255,r=(i+1)&255,b=(j&255)*256,d=((j+1)&255)*256
 return (a[b+l]*(1-u)+a[b+r]*u)*(1-v)+(a[d+l]*(1-u)+a[d+r]*u)*v
}
const seed=Float32Array.from(field,(_,i)=>Math.sin(i*432.746+12)*7891%1)
for(let y=0;y<N;y++)for(let x=0;x<N;x++)
 for(let k=1;k<=32;k*=2){
  const ix=x/k|0,iy=y/k|0,s=N/k,u=x/k-ix,v=y/k-iy
  const at=(i,j)=>seed[i%s+(j%s)*256]
  field[x+y*N]+=((at(ix,iy)*(1-u)+at(ix+1,iy)*u)*(1-v)+(at(ix,iy+1)*(1-u)+at(ix+1,iy+1)*u)*v)*k**.52/7
 }
const palettes=[
 ['321621','b52321','fc5924','ffb537','fff5ba'],
 ['22184c','4d43bb','7166ff','7df3ff','ffffff'],
 ['401c2c','972e27','ee5432','ffb336','fff8bf'],
 ['241859','7835a7','eb49ac','ffa6ca','fff5f0'],
 ['21154c','4934aa','925aff','ffa2ec','fff3c8'],
 ['053648','00887c','19ce96','adffae','ffffeb']
].map(row=>row.map(h=>parseInt(h,16)))
const tones=[[255,77,12],[58,135,255],[255,94,15],[80,211,255],[255,169,55],[35,250,182]]
export function renderer(w,h,id,ox,oy,p,profile){
 const glows=[],segments=[]
 // Observe the actual local-space painter commands before rasterization.
 for(const method of ['glow','line','glowLine']){
  const original=p[method]
  p[method]=function(...args){
   if(method==='glow')glows.push(args)
   else if(id===1)segments.push(args)
   return original.apply(this,args)
  }
 }
 const W=480,H=304,s=W/1.58/h
 const ink=new ImageData(W,H),magic=new ImageData(W,H)
 const table=palettes[id===6?3:id===7?1:id===8?0:id],tone=profile?profile.tint.map(v=>v*255):tones[id],hot=id===0||id===2
 const mask=new Float32Array(w*h),ash=new Float32Array(w*h)
 function read(a,x,y){
  const i=Math.floor(x),j=Math.floor(y)
  if(i<0||i>=w-1||j<0||j>=h-1)return 0
  const n=i+j*w,u=x-i,v=y-j
  return (a[n]*(1-u)+a[n+1]*u)*(1-v)+(a[n+w]*(1-u)+a[n+w+1]*u)*v
 }
 function draw(image,frame,cs,t){
  const src=image.data,A=ink.data,B=magic.data
  A.fill(0);B.fill(0)
  for(let i=0;i<w*h;i++){
   const k=i*4,r=src[k],g=src[k+1],b=src[k+2],a=src[k+3]/255
   mask[i]=a*(hot?r*.6+g*.4:Math.max(r,g,b))/255
   ash[i]=hot?a*clamp((b+g-r*.73)/110)*(1-clamp((r-120)/80)):0
  }
  const zoom=[1.38,1,1.03,1.08,1.38,1.22][id]
  const scale=profile?Math.min(W/w,H/h):s*zoom,base=profile?H/2+(oy-h/2)*scale:[.86,.89,.89,.88,.705,.89][id]*H
  const left=profile?W/2+(ox-w/2)*scale:W/2
  const drift=t*(id===0?128:id===2?42:25)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const x=(i-left)/scale+ox,y=(j-base)/scale+oy,k=(i+j*W)*4
   if(x< -6||x>w+6||y< -6||y>h+6)continue
   const m=read(mask,x,y)
   if(m>.038){
    const rgb=table[Math.min(4,Math.floor(m*5.5))]
    A[k]=rgb>>16;A[k+1]=(rgb>>8)&255;A[k+2]=rgb&255;A[k+3]=255*clamp(m*10)
   }
   if(id===4||id===5)continue
   if(!hot&&m<.003)continue
   const n=sample(field,i*.63,j*.54+drift),z=sample(field,i+18*n,j*.93+drift*1.37)
   if(hot){
    const u=x+(n*7+z*2)/scale,v=y+(z*7+4*n)/scale
    const d=read(mask,u,v),sm=read(ash,u,v)
    if(m+d+sm<.005)continue
    const heat=clamp((.32*m+.68*d)*(1+.37*z+.27*n)+.09*(d-m))
    const soot=clamp(sm*(.8+.42*z)+.15*heat)
    const light=heat**1.25
    B[k]=soot*98+light*465;B[k+1]=soot*90+light*light*305;B[k+2]=soot*89+light**5*198
    B[k+3]=255*clamp(soot+heat*3.5)
   }else{
    const v=clamp(m*(.95+.33*n+.19*z)),core=v**4
    B[k]=tone[0]*v+215*core;B[k+1]=tone[1]*v+163*core;B[k+2]=255*v+110*core;B[k+3]=255*clamp(v*4)
   }
  }
  for(let ix=0;ix<2;ix++){
   const c=cs[ix],a=c.getContext('2d')
   if(c.width!==W||c.height!==H){c.width=W;c.height=H}
   a.putImageData(ix?magic:ink,0,0)
   a.save();a.translate(left,base);a.scale(scale,scale)
   a.globalCompositeOperation='lighter'
   const color='rgb('+tone.join(',')+')'
   function mist(x,y,r,k,col=color){
    if(!(r>0&&k>0))return
    const f=a.createRadialGradient(x,y,0,x,y,r)
    f.addColorStop(0,col);f.addColorStop(1,'transparent')
    a.fillStyle=f;a.globalAlpha=clamp(k);a.fillRect(x-r,y-r,2*r,2*r)
   }
   function stroke(pts,width,alpha,col='#ffebc7',closed=false){
    a.beginPath();for(const [x,y] of pts)a.lineTo(x,y)
    if(closed)a.closePath()
    a.lineWidth=width;a.strokeStyle=col;a.globalAlpha=clamp(alpha);a.stroke()
   }
   function ring(x,y,r,sy,width,alpha,col=color){
    a.beginPath();a.ellipse(x,y,r,r*sy,0,0,tau)
    a.lineWidth=width;a.globalAlpha=clamp(alpha);a.strokeStyle=col;a.stroke()
   }
   function star(x,y,r,k){
    mist(x,y,r*2,k*.55)
    stroke([[x-r,y],[x+r,y]],.21,k,'white')
    stroke([[x,y-r*.7],[x,y+r*.7]],.19,k,'white')
   }
   if(ix){
    for(const [x,y,r,c,k=.5] of glows){
     if(r>3)mist(x,y,r,k*(id===3?.22:hot?.14:.36))
     if(r<8&&k>.18&&id!==1)star(x,y,Math.min(3,r*.4),k)
    }
    let forks=0
    if(id===1)for(const [x,y,X,Y] of segments){
     if(y< -35&&forks<9&&Math.abs(Math.sin(y*21))>.87){
      const dir=Math.cos(y*47)>0?1:-1,arm=[[x,y]]
      for(let b=1;b<=17;b++){
       const dx=dir*(b*2.6+Math.sin(b*7+y)*5+Math.sin(b*34)*2)
       arm.push([x+dx,y+b*2.3+Math.cos(y+b*4)*4])
      }
      stroke(arm,1.7,.17,color);stroke(arm,.52,.82,"#bbddff")
      forks++
     }
     if(y> -8)continue
     const pts=[[x,y],[(x+X)/2+Math.sin(y*21)*.86,(y+Y)/2],[X,Y]]
     stroke(pts,1.8,.3,color);stroke(pts,.49,.92,'#e0faff')
    }
    if(id===3){
     let curve=[]
     function ribbon(){
      if(curve.length<3)return
      const alpha=clamp(curve.at(-1)[4]*6)
      for(let j=0;j<10;j++){
       a.beginPath()
       curve.forEach(([x,y],i)=>{
        const v=i/(curve.length-1),dy=Math.sin(v*Math.PI)*(j-3)*.49
        if(!i)a.moveTo(x,y)
        else if(i===curve.length-1)a.lineTo(x,y)
        else a.quadraticCurveTo(x,y+dy,(x+curve[i+1][0])/2,(y+curve[i+1][1])/2+dy)
       })
       a.lineWidth=j===0?.5:.18;a.strokeStyle=j<2?'white':color;a.globalAlpha=alpha*(1-j*.085);a.stroke()
      }
     }
     for(const point of glows){
      if(point[4]===0){ribbon();curve=[point]}
      else if(curve.length&&point[2]===curve[0][2]&&point[4]>curve.at(-1)[4])curve.push(point)
      else {ribbon();curve=[]}
     }
     ribbon()
    }
    if(id===4){
     const spin=t*tau/16
     a.save();a.scale(1,.37)
     for(const r of [6,8,22,23,26,35,44,46,49]){
      ring(0,0,r,1,1.4,.15);ring(0,0,r,1,.25,.96,'#ffda81')
     }
     for(let j=0;j<128;j++){
      a.save();a.rotate(spin+j*tau/128)
      stroke([[46,0],[j%8?47:51,0]],.23,.85)
      if(j%8===0)stroke([[36,0],[40,-2],[44,0],[40,2]],.3,1,'#fff4ca',true)
      if(j%4===0){
       stroke([[28,-1],[33,0],[29,1],[32,1.9]],.32,.84)
       if(j%12===0)stroke([[29,-2],[30,2]],.3,1)
      }
      a.restore()
     }
     for(let j=0;j<3;j++){
      a.rotate(Math.PI/6)
      stroke(Array.from({length:4},(_,k)=>[22*Math.cos(k*tau/4-spin),22*Math.sin(k*tau/4-spin)]),.29,.96,'#ffda75',true)
     }
     for(const sign of [-1,1])star(sign*46*Math.cos(t*Math.PI),sign*46*Math.sin(t*Math.PI),9,1)
     a.restore()
     for(let j=0;j<24;j++){
      const x=42*Math.sin(j*42),y=13*Math.cos(j*42),q=(j*.618+t/2)%1
      stroke([[x,y],[x,y-45*q]],.18,.32*Math.sin(q*Math.PI))
      star(x,y-45*q,1.4,Math.sin(q*Math.PI))
     }
    }
    if(id===5){
     const hoop=glows.filter(g=>g[2]===8&&g[4]===.32)
     if(hoop.length>=5){
      const y=hoop[0][1],r=Math.abs(hoop[0][0])/.9
      for(let j=0;j<4;j++)ring(0,y+j*.66,r+j*.37,.24,.26,1-j*.22,j?color:'white')
     }
     const q=Math.sin(Math.PI*t/1.9)
     for(let j=1;j<=32;j++){
      const angle=j*tau/32+t*2,x=18*Math.sin(angle),y=4*Math.cos(angle)
      const v=(j*.618+t*.92)%1
      stroke([[x,y],[x*.7,y-v*57]],.18,q*(1-v)*.68)
      star(x*.7,y-v*57,1.9,q*(1-v))
      if(j%2===0){
       a.beginPath();a.moveTo(0,0);a.quadraticCurveTo(x*.5,-9,x*q,y-14*q);a.quadraticCurveTo(x*q,y,0,0)
       a.globalAlpha=q*.62;a.strokeStyle=color;a.lineWidth=.32;a.stroke()
      }
     }
     ring(0,0,22*q,.24,.4,q)
    }
   }
   a.restore()
  }
 }
 draw.begin=()=>{glows.length=segments.length=0}
 draw.lift=()=>glows.find(g=>g[2]===8&&g[4]===.32)?.[1]??100
 return draw
}
