import {effects} from '../src/fx/index.js'
import {createFx,createFrame,clearFrame,painterFor} from '../src/core/index.js'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {Session} from 'node:inspector/promises'
import {createHash} from 'node:crypto'
process.chdir(new URL('.',import.meta.url).pathname.replace(/^\/(.:)/,'$1').replace(/%[a-f0-9]{2}(?:%[a-f0-9]{2})*/ig,decodeURIComponent))
const paths=readdirSync('../src/fx',{recursive:true}).map(s=>s.replaceAll('\\','/')).filter(s=>/^[^/]+\/[^_].*\.js$/.test(s)).map(s=>s.slice(0,-3))
if(paths.length!==244||Object.keys(effects).length!==244||paths.some(id=>!effects[id]))throw Error('index mismatch')
const session=new Session();session.connect()
await session.post('Profiler.enable')
await session.post('Profiler.startPreciseCoverage',{callCount:true,detailed:false})
const take=async()=> (await session.post('Profiler.takePreciseCoverage')).result
const result=[]
for(const [id,m] of Object.entries(effects)){
 const src=readFileSync('../src/fx/'+id+'.js','utf8')
 const {size,origin:[x,y],duration:d,name,actor,loop}=m.meta
 const f=createFrame(...size),p=painterFor(f),hooks={},deps=[],runs=[],methods={},fn={},shared={}
 for(const [,mod] of src.matchAll(/from\s+["']\.\.\/([^"']+?)\.js["']/g))if(effects[mod])deps.push(mod)
 p.detail=new Proxy({},{get(_,k){return ()=>hooks[k]=(hooks[k]||0)+1}})
 await take()
 for(const seed of [undefined,7919]){
  let visible=0
  const fx=createFx(m,{x,y,...(seed?{seed}:{})})
  const times=[...new Set([...Array.from({length:33},(_,i)=>i*d/32),.016,.04,.08,.12,.24,.48,.76,1.04,1.26].filter(t=>t<=d))].sort((a,b)=>a-b)
  for(const t of times){
   if(t>fx.t)fx.update(t-fx.t)
   fx.draw(clearFrame(f))
   if(f.color.some(Boolean)||f.light.some(Boolean))visible++
  }
  runs.push({seed:seed??'default',frames:times.length,visible})
 }
 for(const {url,functions} of await take()){
  const file=url.split('/src/')[1]
  if(!file)continue
  for(const {functionName:k,ranges} of functions){
   if(!k||!ranges[0].count)continue
   const n=ranges[0].count
   if(file==='core/painter.js')methods[k]=(methods[k]||0)+n
   else if(file==='fx/'+id+'.js')fn[k]=(fn[k]||0)+n
   else if(file.startsWith('fx/')||file==='core/sim.js'){
    const key=file.slice(0,-3)+':'+k
    shared[key]=(shared[key]||0)+n
   }
  }
 }
 const flags=[['逐点遍历',/\.(each|shade)\(/],['缓冲访问',/\bp\.(C\[|L\[|frame\.|get\()/],['坐标取整',/Math\.(round|floor|ceil)\(/],['角色采样',/\b(o|opts)\.actor|shapeOf\(|colorAt\(/],['字形或贴图',/\.(sprite|text|mask|outline)\(|\bGrid\b/],['粒子系统',/new Particles/],['已有采集点',/p\.detail/]].filter(([k,r])=>r.test(src)).map(a=>a[0])
 result.push({id,name,size,d,actor:actor||0,body:!!m.act?.onBody,act:!!m.act,loop,mode:m.create?'create':'draw',deps,flags,hooks,methods,shared,fn,runs,lines:src.trim().split('\n').length,hash:createHash('sha256').update(src).digest('hex')})
 if(result.length%50===0)console.log(result.length)
}
session.disconnect()
writeFileSync('evidence.json',JSON.stringify(result,null,1))
console.log(result.length,result.filter(r=>r.runs.some(a=>!a.visible)).map(r=>r.id))
