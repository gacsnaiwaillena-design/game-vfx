import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const home=fileURLToPath(new URL('../',import.meta.url))
const runtime=path.join(home,'assets/runtime')
const json=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const catalog=json(path.join(home,'references/catalog.json'))
const lookup=id=>catalog.find(r=>r.id===id)
function check(ok,msg){if(!ok)throw Error(msg)}
function number(n,min=-1e6,max=1e6){
 check(Number.isFinite(n)&&n>=min&&n<=max,'数值超出范围 '+n)
 return n
}
function keys(obj,allowed){
 for(const key of Object.keys(obj))check(allowed.split(' ').includes(key),'未知参数 '+key)
}
export function normalize(spec){
 keys(spec,'width height layers')
 const {width=1024,height=648,layers}=spec
 for(const v of [width,height])check(Number.isInteger(v)&&number(v,1,8192),'画布尺寸需为正整数')
 check(Array.isArray(layers)&&layers.length>0,'需要 layers 数组')
 return {width,height,layers:layers.map((l,i)=>{
  keys(l,'id mode tint seed start speed duration x y endX endY angle flip scale opacity blend quality')
  const {id,mode='fusion',tint,seed=42+i,start=0,speed=1,x=width/2,y=height/2,endX=x,endY=y,
   angle=0,flip=false,scale=1,opacity=1,blend='source-over',quality=2}=l
  const row=lookup(id)
  check(row,'未收录 '+id)
  check(mode==='pixel'||mode==='fusion','mode 应为 fusion 或 pixel')
  check(mode!=='fusion'||row.ready,id+' '+row.status+'，请先适配或明确选择 pixel')
  check(tint===undefined||(mode==='fusion'&&typeof tint==='string'&&/^#[a-f0-9]{6}$/i.test(tint)),'仅融合模式支持 #RRGGBB')
  check(Number.isInteger(seed)&&typeof flip==='boolean'&&[1,2].includes(quality),'检查 seed、flip 和 quality')
  check(['source-over','lighter','screen'].includes(blend),'未知混合方式')
  for(const n of [x,y,endX,endY,angle])number(n)
  number(start,0);number(speed,.001,100);number(scale,.001,100);number(opacity,0,1)
  const duration=number(l.duration??row.duration/speed,.000001)
  return {id,mode,tint,seed,start,speed,duration,x,y,endX,endY,angle,flip,scale,opacity,blend,quality}
 })}
}
// Resolve only the static relative imports in the bundled, trusted source tree.
export function plan(spec){
 const recipe=normalize(spec),files=new Set()
 function add(file){
  if(files.has(file))return
  check(!file.startsWith('..')&&!path.isAbsolute(file),'依赖越界')
  files.add(file)
  const src=fs.readFileSync(path.join(runtime,file),'utf8')
  for(const [,dep] of src.matchAll(/(?:\bfrom|\bimport)\s*["'](\.[^"']+\.js)["']/g))
   add(path.posix.join(path.posix.dirname(file),dep))
 }
 const imports=[],mods=[]
 const fusion=recipe.layers.some(l=>l.mode==='fusion')
 add('timeline.js')
 if(fusion){add('engine/engine.js');imports.push("import {createFusion} from './engine/engine.js'")}
 for(const [i,id] of [...new Set(recipe.layers.map(l=>l.id))].entries()){
  const f='src/fx/'+id+'.js'
  add(f);imports.push("import * as m"+i+" from './"+f+"'")
  mods.push(JSON.stringify(id)+':m'+i)
 }
 const entry=[...imports,"import {timeline} from './timeline.js'",
  "export const recipe="+JSON.stringify(recipe,null,2),
  'export function createTimeline(canvas){return timeline(canvas,recipe,{'+mods.join(',')+'},'+(fusion?'createFusion':'undefined')+')}'].join('\n')
 return {files,entry,recipe}
}
function main([op,...args]){
 if(op==='search'){
  const words=args.join(' ').trim().toLowerCase().split(/\s+/)
  const rows=catalog.filter(r=>words.every(w=>[r.id,r.label,r.group,r.feature,r.status,r.name,...(r.tags??[]),r.ready?'融合':''].join(' ').toLowerCase().includes(w)))
  for(const r of rows)console.log([r.group,r.label,r.id,r.feature,r.duration+'s',r.status].join('\t'))
  console.log(rows.length+' 条')
 }else if(op==='info'){
  const r=lookup(args[0]);check(r,'未知 ID')
  console.log(JSON.stringify({...r,source:path.join(runtime,'src/fx',r.id+'.js')},null,2))
 }else if(op==='create'&&args.length===2){
  const {files,entry,recipe}=plan(json(args[0])),out=path.resolve(args[1])
  check(!fs.existsSync(out),'请指定新目录，避免覆盖已有文件')
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.mkdirSync(out)
  for(const file of [...files,'index.html','package.json','LICENSE','NOTICE.md']){
   const dest=path.join(out,file)
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   fs.copyFileSync(path.join(runtime,file),dest)
  }
  fs.writeFileSync(path.join(out,'entry.js'),entry)
  fs.writeFileSync(path.join(out,'recipe.json'),JSON.stringify(recipe,null,2))
  console.log(out,recipe.layers.length+' 层',files.size+' 个依赖文件')
 }else throw Error('node vfx.mjs search [关键词...] | info <id> | create <recipe.json> <新目录>')
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{main(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
}
