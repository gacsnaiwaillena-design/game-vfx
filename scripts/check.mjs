import assert from 'node:assert/strict'
import fs from 'node:fs'
import {plan} from './vfx.mjs'
import {effects} from '../assets/runtime/src/fx/index.js'
import {createFx,createFrame,clearFrame} from '../assets/runtime/src/core/index.js'
const catalog=JSON.parse(fs.readFileSync(new URL('../references/catalog.json',import.meta.url)))
assert.deepEqual(catalog.map(r=>r.id).sort(),Object.keys(effects).sort())
let count=0
for(const {id,ready,label} of catalog){
 assert.match(label,/\p{Script=Han}/u)
 const mod=effects[id],{size,origin:[x,y],duration}=mod.meta
 const fx=createFx(mod,{x,y,seed:42}),frame=createFrame(...size)
 fx.update(duration*.3)
 fx.draw(clearFrame(frame))
 const pixel=plan({layers:[{id,mode:'pixel'}]})
 assert(!pixel.files.has('engine/shader.js'))
 assert(!pixel.files.has('src/fx/index.js'))
 if(ready){
  assert(plan({layers:[{id}]}).files.has('engine/shader.js'))
  count++
 }else assert.throws(()=>plan({layers:[{id}]}),/适配/)
}
assert.throws(()=>plan({layers:[{id:'../unknown'}]}))
console.log(catalog.length+' pixel, '+count+' fusion plans OK')
