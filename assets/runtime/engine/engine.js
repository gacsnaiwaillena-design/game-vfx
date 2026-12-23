import {legacy} from './legacy.js'
import {createFx,createFrame,painterFor,clearFrame} from '../src/core/index.js'
import {detail} from './detail.js'
import {pilots} from './presets.js'

// An independent instance owns a single simulation, painter and material layer.
// Call sample() once, optionally display other styles from frame, then present().
export function createFusion(canvas,mod,{id,profile=pilots.find(r=>r.id===id),legacyIndex=legacy.indexOf(id),color,seed,frame=createFrame(...mod.meta.size)}={}){
 const {duration,origin:[x,y],size:[w,h]}=mod.meta
 const kind=profile?.kind??legacyIndex
 if(!Number.isInteger(kind)||kind<0)throw Error('No fusion preset for '+id)
 const p=painterFor(frame)
 if(p.detail||p.fusion)throw Error('Painter already connected')
 const layer=detail(canvas,kind,h,x,y,profile,p,w,color)
 p.detail=layer
 let fx,time=0,closed=false
 function sample(seconds,zoom=1){
  if(closed)throw Error('Fusion instance disposed')
  if(!Number.isFinite(seconds))throw TypeError('Expected time in seconds')
  time=Math.min(duration,Math.max(0,seconds))
  if(!fx||fx.t>time)fx=createFx(mod,{x,y,...(seed===undefined?{}:{seed})})
  if(time>fx.t)fx.update(time-fx.t)
  layer.begin(zoom===2?2:1)
  fx.draw(clearFrame(frame))
  return frame
 }
 function present(){if(!closed)layer.draw(time)}
 return {frame,sample,present,render(seconds,zoom){sample(seconds,zoom);present()},
  dispose(){if(closed)return;closed=true;layer.disconnect?.();delete p.detail;fx=null}}
}
