import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createFrame,createFx,clearFrame} from '../assets/runtime/src/core/index.js'
import {effects} from '../assets/runtime/src/fx/index.js'
import {pilots} from '../assets/runtime/engine/presets.js'
import {legacy} from '../assets/runtime/engine/legacy.js'
// Headless geometry and simulation test. Real GPU rendering still needs a browser.
let calls=0
const mock=new Proxy({}, {get(_,name){return (...args)=>{
 if(['stroke','fill'].includes(name))calls++
 for(const n of args)if(typeof n==='number')assert(Number.isFinite(n),String(name))
 return String(name).includes('Gradient')?mock:true
}}})
globalThis.document={createElement:()=>({getContext:()=>mock})}
const {createFusion}=await import('../assets/runtime/engine/engine.js')
const rows=JSON.parse(fs.readFileSync(new URL('../references/catalog.json',import.meta.url)))
const md=fs.readFileSync(new URL('../references/catalog.md',import.meta.url),'utf8').split(/\r?\n/)
const ids=rows.filter(r=>r.ready).map(r=>r.id)
assert.deepEqual([...legacy,...pilots.map(r=>r.id)].sort(),ids.sort())
for(const row of rows){
 assert(md.some(line=>line.includes(' | '+row.id+' | ')&&line.endsWith(' | '+row.status)),row.id)
}
for(const id of ids){
 const m=effects[id],{size,origin:[x,y],duration}=m.meta
 const player=createFusion(document.createElement(),m,{id,seed:42})
 const before=calls
 for(const times of [[0,.03,.08,.18,.33,.5,.72,.91,.99],[.08]]){
  const fx=createFx(m,{x,y,seed:42}),f=createFrame(...size)
  for(const u of times){
   const t=u*duration
   if(t>fx.t)fx.update(t-fx.t)
   fx.draw(clearFrame(f))
   const g=player.sample(t)
   for(const k of ['light','color'])assert.deepEqual(g[k],f[k],id+' '+t+' '+k)
   player.present()
  }
 }
 assert(calls>before,'No geometry '+id)
 player.dispose()
 assert.throws(()=>player.sample(0))
}
console.log(ids.length+' fusion simulation and geometry checks passed')

