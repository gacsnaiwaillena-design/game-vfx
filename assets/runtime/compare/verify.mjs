import assert from 'node:assert/strict'
import {createFx,createFrame,clearFrame,painterFor} from '../src/core/index.js'
import {pilots} from './presets.js'
import {connect} from './fusion.js'
let frames=0
for(const {id,kind} of pilots){
 const m=await import('../src/fx/'+id+'.js')
 const {size,origin:[x,y],duration}=m.meta
 const pair=[createFrame(...size),createFrame(...size)]
 const p=painterFor(pair[1]),seen=new Set()
 function check(...values){
  for(const v of values.flat(3))if(typeof v==='number')assert.ok(Number.isFinite(v),id)
 }
 const dispose=connect(p,{scale:2,path:check,puff:check,ring:check,spark:check,bolt:check})
 p.detail={bolt:check}
 p.fusion=new Proxy(p.fusion,{get(o,key){seen.add(key);return o[key]}})
 for(const seed of [undefined,7919]){
  const runs=pair.map(()=>createFx(m,{x,y,...(seed?{seed}:{})}))
  for(let j=0;j<=Math.ceil(duration*60);j++){
   const t=Math.min(duration,j/60)
   runs.forEach((r,i)=>{if(t>r.t)r.update(t-r.t);r.draw(clearFrame(pair[i]))})
   for(const key of ['color','light'])assert.ok(Buffer.from(pair[0][key].buffer).equals(Buffer.from(pair[1][key].buffer)),id+' '+key+' '+t)
   frames++
  }
 }
 assert.ok([...seen].some(k=>({6:['sweep','claw'],7:['bolt'],8:['star']})[kind].includes(k)),id)
 dispose()
 console.log(id,...seen)
}
console.log('Matched frames:',frames)
