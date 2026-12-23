import {createFrame,clearFrame,createFx,composite} from './src/core/index.js'

function pixel(canvas,mod,seed){
 const {size:[w,h],origin:[x,y]}=mod.meta
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h),frame=createFrame(w,h)
 let fx
 return {render(t){
  if(!fx||fx.t>t)fx=createFx(mod,{x,y,seed})
  if(t>fx.t)fx.update(t-fx.t)
  fx.draw(clearFrame(frame))
  composite(frame,image.data)
  ctx.putImageData(image,0,0)
 }}
}

// A dedicated transparent output canvas. Draw it onto the host scene after render().
export function timeline(canvas,recipe,modules,fusion){
 const {width,height,layers}=recipe
 canvas.width=width;canvas.height=height
 const ctx=canvas.getContext('2d')
 const tracks=layers.map(l=>{
  const image=document.createElement('canvas'),mod=modules[l.id]
  const color=l.tint?.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
  const fx=l.mode==='fusion'?fusion(image,mod,{id:l.id,seed:l.seed,color}):pixel(image,mod,l.seed)
  return {l,image,fx,span:mod.meta.duration}
 })
 const duration=Math.max(...layers.map(l=>l.start+l.duration))
 let closed=false
 function render(seconds){
  if(closed||!Number.isFinite(seconds))throw Error('Invalid time or disposed timeline')
  ctx.clearRect(0,0,width,height)
  for(const {l,image,fx,span} of tracks){
   const elapsed=seconds-l.start
   if(elapsed<0||elapsed>=l.duration)continue
   const u=elapsed/l.duration
   fx.render((elapsed*l.speed)%span,l.quality)
   const k=Math.min(width/image.width,height/image.height)*l.scale
   ctx.save()
   ctx.imageSmoothingEnabled=l.mode==='fusion'
   ctx.translate(l.x+(l.endX-l.x)*u,l.y+(l.endY-l.y)*u)
   ctx.rotate(l.angle*Math.PI/180)
   ctx.scale(l.flip?-k:k,k)
   ctx.globalAlpha=l.opacity
   ctx.globalCompositeOperation=l.blend
   ctx.drawImage(image,-image.width/2,-image.height/2)
   ctx.restore()
  }
  return canvas
 }
 return {duration,render,dispose(){
  if(closed)return
  closed=true
  for(const {fx} of tracks)fx.dispose?.()
  tracks.length=0
 }}
}
